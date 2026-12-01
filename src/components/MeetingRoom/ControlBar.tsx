import { useEffect, useRef, useState } from 'react'
import {
  Circle,
  Hand,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  PictureInPicture2,
  Smile,
  Sparkles,
  SwitchCamera,
  Users,
  Video,
  VideoOff,
} from 'lucide-react'
import { useMeetingStore } from '@/store/meetingStore'
import { useMediaStream } from '@/hooks/useMediaStream'
import { useRecording } from '@/hooks/useRecording'
import { useBreakpoint, useCompactLandscape } from '@/hooks/useBreakpoint'
import { REACTION_EMOJIS } from '@/lib/emoji'
import { isOverlayOpen, shouldLeaveOnEscape } from '@/lib/keyboard'
import { canSwitchCamera } from '@/lib/camera'
import { cn } from '@/lib/utils'
import { Button } from '@/components/expressive/button'
import { Toolbar } from '@/components/expressive/toolbar'
import { MediaToggle } from '@/components/MediaToggle'
import { CallButton, WithTooltip } from './CallButton'
import { MoreMenu, type MoreMenuItem } from './MoreMenu'

interface ControlBarProps {
  onLeave: () => void
  onReaction: (emoji: string) => void
  // Screen share is owned by MeetingRoom's useWebRTC instance (it holds the peer
  // senders + data channel). ControlBar just triggers it.
  startScreenShare: () => Promise<void>
  stopScreenShare: () => Promise<void>
  /** Next camera (owned by useWebRTC, which holds the peer senders). */
  switchCamera: () => Promise<void>
  /** "12:03" — time in the meeting, shown bottom-left on desktop. */
  elapsedLabel: string
  roomId: string | null
}

export function ControlBar({
  onLeave,
  onReaction,
  startScreenShare,
  stopScreenShare,
  switchCamera,
  elapsedLabel,
  roomId,
}: ControlBarProps) {
  const breakpoint = useBreakpoint()
  const isPhone = breakpoint === 'phone'
  const isLandscapeRail = useCompactLandscape()
  const isAudioMuted = useMeetingStore((s) => s.isAudioMuted)
  const isVideoOff = useMeetingStore((s) => s.isVideoOff)
  const isScreenSharing = useMeetingStore((s) => s.isScreenSharing)
  const videoEffect = useMeetingStore((s) => s.videoEffect)
  const setVideoEffect = useMeetingStore((s) => s.setVideoEffect)
  const isHandRaised = useMeetingStore((s) => s.isHandRaised)
  const isChatOpen = useMeetingStore((s) => s.isChatOpen)
  const isParticipantsOpen = useMeetingStore((s) => s.isParticipantsOpen)
  const unreadChatCount = useMeetingStore((s) => s.unreadChatCount)
  const layout = useMeetingStore((s) => s.layout)

  const toggleChat = useMeetingStore((s) => s.toggleChat)
  const toggleParticipants = useMeetingStore((s) => s.toggleParticipants)
  const toggleHandRaise = useMeetingStore((s) => s.toggleHandRaise)
  const setLayout = useMeetingStore((s) => s.setLayout)
  const setPinned = useMeetingStore((s) => s.setPinned)
  const addToast = useMeetingStore((s) => s.addToast)

  const mediaStream = useMediaStream()
  const isRecording = useMeetingStore((s) => s.isRecording)
  const { startRecording, stopRecording } = useRecording()
  const canRecord = typeof MediaRecorder !== 'undefined'
  const [reactionsOpen, setReactionsOpen] = useState(false)
  // Read inside the global keydown handler without re-subscribing it.
  const reactionsOpenRef = useRef(false)
  useEffect(() => {
    reactionsOpenRef.current = reactionsOpen
  }, [reactionsOpen])

  // Gate screen share on actual browser support, not viewport width. getDisplayMedia
  // is absent on iOS Safari and insecure origins (where navigator.mediaDevices itself
  // is undefined), but present on desktop browsers at any window size.
  const canScreenShare = typeof navigator.mediaDevices?.getDisplayMedia === 'function'

  const handleReaction = (emoji: string) => {
    onReaction(emoji)
    setReactionsOpen(false)
  }

  const handleToggleLayout = () => {
    // Grid forces the gallery; auto returns to the spotlight/PiP behavior. Either
    // way, clear any manual pin so the layout choice takes effect.
    setPinned(null)
    setLayout(layout === 'grid' ? 'auto' : 'grid')
  }

  // Keyboard shortcuts + push-to-talk (hold Space to unmute while muted)
  const pttActiveRef = useRef(false)
  useEffect(() => {
    const isTypingTarget = (t: EventTarget | null) => {
      const el = t as HTMLElement | null
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault()
        mediaStream.toggleAudio()
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
        e.preventDefault()
        mediaStream.toggleVideo()
      }
      if (e.key === 'Escape' && reactionsOpenRef.current) {
        setReactionsOpen(false)
        return
      }
      // The docked desktop panel isn't a modal, so it isn't an "overlay" — but
      // Esc should still close it before it ever ends the call.
      const st = useMeetingStore.getState()
      if (e.key === 'Escape' && !isOverlayOpen() && (st.isChatOpen || st.isParticipantsOpen)) {
        if (st.isChatOpen) st.toggleChat()
        if (st.isParticipantsOpen) st.toggleParticipants()
        return
      }
      if (shouldLeaveOnEscape(e, isOverlayOpen())) {
        onLeave()
      }
      // Push-to-talk: hold Space to temporarily unmute (only when muted).
      if (e.code === 'Space' && !e.repeat && !isTypingTarget(e.target)) {
        if (useMeetingStore.getState().isAudioMuted && !pttActiveRef.current) {
          e.preventDefault()
          pttActiveRef.current = true
          mediaStream.toggleAudio() // unmute for the hold
        }
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && pttActiveRef.current) {
        pttActiveRef.current = false
        if (!useMeetingStore.getState().isAudioMuted) mediaStream.toggleAudio() // re-mute
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [mediaStream, onLeave])

  // Browser Picture-in-Picture: pop the largest playing video into a floating window.
  const canPiP =
    typeof document !== 'undefined' && (document as Document).pictureInPictureEnabled
  const handlePiP = async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
        return
      }
      const target = [...document.querySelectorAll('video')]
        .filter((v) => v.videoWidth > 0)
        .sort((a, b) => b.videoWidth * b.videoHeight - a.videoWidth * a.videoHeight)[0]
      if (target) await target.requestPictureInPicture()
      else addToast('No active video to pop out', 'info')
    } catch {
      addToast('Picture-in-picture is not available in this browser', 'error')
    }
  }

  const handleToggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        await stopScreenShare()
      } else {
        await startScreenShare()
      }
    } catch (error) {
      console.error('Screen share error:', error)
      addToast('Could not share your screen. Check browser permissions and try again.', 'error')
    }
  }

  const handleToggleHand = () => {
    const raising = !isHandRaised
    toggleHandRaise()
    addToast(raising ? 'Hand raised' : 'Hand lowered', 'info')
  }

  // Cameras available for "Switch camera" (kept fresh as devices come and go).
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  useEffect(() => {
    const md = navigator.mediaDevices
    if (!md?.enumerateDevices) return
    const refresh = () =>
      md
        .enumerateDevices()
        .then((all) => setCameras(all.filter((d) => d.kind === 'videoinput')))
        .catch(() => {})
    refresh()
    md.addEventListener?.('devicechange', refresh)
    return () => md.removeEventListener?.('devicechange', refresh)
  }, [])

  const handleSwitchCamera = async () => {
    // Blur wraps the camera track; take it off, switch, then put it back on the
    // new camera (its effect only re-runs when videoEffect changes).
    const wasBlurred = useMeetingStore.getState().videoEffect === 'blur'
    try {
      if (wasBlurred) {
        setVideoEffect('none')
        await new Promise((r) => setTimeout(r, 100))
      }
      await switchCamera()
    } catch {
      addToast('Could not switch camera', 'error')
    } finally {
      if (wasBlurred) setVideoEffect('blur')
    }
  }

  const blurLabel = videoEffect === 'blur' ? 'Turn off background blur' : 'Blur background'
  const recordLabel = isRecording ? 'Stop recording' : 'Record meeting'
  const layoutLabel = layout === 'grid' ? 'Switch to spotlight layout' : 'Switch to grid layout'
  const shareLabel = isScreenSharing ? 'Stop sharing screen' : 'Share screen'

  const moreItems: MoreMenuItem[] = [
    ...(isPhone
      ? [
          ...(canScreenShare
            ? [{ key: 'present', label: shareLabel, icon: <MonitorUp aria-hidden />, onSelect: handleToggleScreenShare }]
            : []),
          { key: 'react', label: 'Send a reaction', icon: <Smile aria-hidden />, onSelect: () => setReactionsOpen(true) },
          {
            key: 'chat',
            label: isChatOpen ? 'Close chat' : 'Open chat',
            icon: <MessageSquare aria-hidden />,
            onSelect: toggleChat,
            trailing: unreadChatCount > 0 ? String(unreadChatCount) : undefined,
          },
          {
            key: 'people',
            label: isParticipantsOpen ? 'Close people' : 'Show people',
            icon: <Users aria-hidden />,
            onSelect: toggleParticipants,
          },
        ]
      : []),
    ...(canSwitchCamera(cameras, isScreenSharing, isVideoOff)
      ? [{ key: 'flip', label: 'Switch camera', icon: <SwitchCamera aria-hidden />, onSelect: handleSwitchCamera }]
      : []),
    {
      key: 'blur',
      label: blurLabel,
      icon: <Sparkles aria-hidden />,
      onSelect: () => setVideoEffect(videoEffect === 'blur' ? 'none' : 'blur'),
      supportingText: 'Processed on your device',
    },
    ...(canRecord
      ? [
          {
            key: 'record',
            label: recordLabel,
            icon: <Circle aria-hidden className={cn(isRecording && 'fill-current text-error')} />,
            onSelect: () => (isRecording ? stopRecording() : startRecording()),
            supportingText: isRecording ? undefined : 'Saves to your device',
          },
        ]
      : []),
    { key: 'layout', label: layoutLabel, icon: <LayoutGrid aria-hidden />, onSelect: handleToggleLayout },
    ...(canPiP
      ? [{ key: 'pip', label: 'Pop out video', icon: <PictureInPicture2 aria-hidden />, onSelect: handlePiP }]
      : []),
  ]

  const mic = (
    <WithTooltip label={isAudioMuted ? 'Unmute microphone (Ctrl+D)' : 'Mute microphone (Ctrl+D)'}>
      <MediaToggle
        on={!isAudioMuted}
        onToggle={mediaStream.toggleAudio}
        icon={Mic}
        offIcon={MicOff}
        labelOn="Mute microphone (Ctrl+D)"
        labelOff="Unmute microphone (Ctrl+D)"
        className="max-sm:size-12"
      />
    </WithTooltip>
  )
  const camera = (
    <WithTooltip label={isVideoOff ? 'Turn camera on (Ctrl+E)' : 'Turn camera off (Ctrl+E)'}>
      <MediaToggle
        on={!isVideoOff}
        onToggle={mediaStream.toggleVideo}
        icon={Video}
        offIcon={VideoOff}
        labelOn="Turn camera off (Ctrl+E)"
        labelOff="Turn camera on (Ctrl+E)"
        className="max-sm:size-12"
      />
    </WithTooltip>
  )
  const hand = (
    <CallButton
      label={isHandRaised ? 'Lower hand' : 'Raise hand'}
      tone={isHandRaised ? 'active' : 'neutral'}
      pressed={isHandRaised}
      onClick={handleToggleHand}
      className="max-sm:size-12"
    >
      <Hand aria-hidden />
    </CallButton>
  )
  const leave = (
    <WithTooltip label="Leave meeting (Esc)">
      <Button
        onClick={onLeave}
        aria-label="Leave meeting (Esc)"
        size="md"
        className="bg-error px-5 text-on-error max-sm:h-12 max-sm:px-4 lg:px-6"
        icon={<PhoneOff aria-hidden />}
      >
        <span className="hidden lg:inline">Leave</span>
      </Button>
    </WithTooltip>
  )

  const reactionBar = reactionsOpen && (
    <>
      <div className="fixed inset-0 z-40" onClick={() => setReactionsOpen(false)} aria-hidden />
      <div
        role="menu"
        aria-label="Reactions"
        className="enter-rise fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-pill bg-surface-container-high p-1.5 shadow-elevation-3 sm:bottom-28"
      >
        {REACTION_EMOJIS.map((emoji, i) => (
          <button
            key={emoji}
            autoFocus={i === 0}
            onClick={() => handleReaction(emoji)}
            role="menuitem"
            aria-label={`React with ${emoji}`}
            className="state-layer focus-ring relative flex size-11 items-center justify-center rounded-pill text-2xl transition-transform spring-spatial-fast hover:scale-110"
          >
            {emoji}
          </button>
        ))}
      </div>
    </>
  )

  if (isLandscapeRail) {
    // Phone held sideways: a vertical rail on the right keeps the video tall.
    return (
      <div
        className={cn(
          'stage-scope flex shrink-0 flex-col justify-center py-2 pl-1 pr-[max(0.5rem,env(safe-area-inset-right))]',
          '[&_[data-slot=icon-button]]:size-11 [&_[data-slot=button]]:size-11 [&_[data-slot=button]]:px-0',
        )}
      >
        <div role="toolbar" aria-label="Meeting controls" aria-orientation="vertical" className="flex flex-col items-center gap-2">
          {mic}
          {camera}
          {hand}
          <MoreMenu items={moreItems} badge={isChatOpen ? undefined : unreadChatCount} />
          {leave}
        </div>
        {reactionBar}
      </div>
    )
  }

  if (isPhone) {
    return (
      <div className="stage-scope shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div role="toolbar" aria-label="Meeting controls" className="mx-auto flex max-w-sm items-center justify-between gap-2">
          {mic}
          {camera}
          {hand}
          <MoreMenu items={moreItems} badge={isChatOpen ? undefined : unreadChatCount} className="size-12" />
          {leave}
        </div>
        {reactionBar}
      </div>
    )
  }

  return (
    <div className="stage-scope grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
      <p className="hidden min-w-0 truncate text-body-medium tabular-nums text-on-stage-muted lg:block">
        {elapsedLabel}
        {roomId && <span className="text-on-stage-muted/70"> · {roomId}</span>}
      </p>
      <Toolbar aria-label="Meeting controls" className="col-start-2 h-auto gap-2 p-2 shadow-none">
        {mic}
        {camera}
        {canScreenShare && (
          <CallButton
            label={shareLabel}
            tone={isScreenSharing ? 'active' : 'neutral'}
            pressed={isScreenSharing}
            onClick={handleToggleScreenShare}
          >
            <MonitorUp aria-hidden />
          </CallButton>
        )}
        <CallButton
          label="Send a reaction"
          tone={reactionsOpen ? 'active' : 'neutral'}
          aria-expanded={reactionsOpen}
          aria-haspopup="menu"
          onClick={() => setReactionsOpen((o) => !o)}
        >
          <Smile aria-hidden />
        </CallButton>
        {hand}
        <MoreMenu items={moreItems} />
        {leave}
      </Toolbar>
      <div className="col-start-3 flex justify-end gap-2">
        <CallButton
          label={isParticipantsOpen ? 'Close people' : 'Show people'}
          tone={isParticipantsOpen ? 'active' : 'neutral'}
          pressed={isParticipantsOpen}
          onClick={toggleParticipants}
        >
          <Users aria-hidden />
        </CallButton>
        <CallButton
          label={isChatOpen ? 'Close chat' : 'Open chat'}
          tone={isChatOpen ? 'active' : 'neutral'}
          pressed={isChatOpen}
          badge={isChatOpen ? undefined : unreadChatCount}
          onClick={toggleChat}
        >
          <MessageSquare aria-hidden />
        </CallButton>
      </div>
      {reactionBar}
    </div>
  )
}
