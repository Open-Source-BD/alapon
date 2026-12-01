import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { useMeetingStore } from '@/store/meetingStore'
import { useWebRTC } from '@/hooks/useWebRTC'
import { useMediaStream } from '@/hooks/useMediaStream'
import { VideoGrid } from './VideoGrid'
import { ControlBar } from './ControlBar'
import { ChatPanel } from './SidePanel/ChatPanel'
import { ParticipantsPanel } from './SidePanel/ParticipantsPanel'
import { PanelContainer } from './SidePanel/PanelContainer'
import { ReactionsOverlay } from './ReactionsOverlay'
import { Toaster } from '../Toaster'
import { MAX_PARTICIPANTS } from '@/lib/constants'
import { useMutedSpeakingWarning } from '@/hooks/useMutedSpeakingWarning'
import { useWakeLock } from '@/hooks/useWakeLock'
import { runViewTransition } from '@/lib/viewTransition'
import { IconButton } from '@/components/expressive/icon-button'
import { TopBar } from './TopBar'
import { useCompactLandscape } from '@/hooks/useBreakpoint'
import { cn } from '@/lib/utils'

export function MeetingRoom() {
  const roomId = useMeetingStore((s) => s.roomId)
  const phase = useMeetingStore((s) => s.phase)
  const peers = useMeetingStore((s) => s.peers)
  const localUid = useMeetingStore((s) => s.localUid)
  const presentingUid = useMeetingStore((s) => s.presentingUid)
  const isRecording = useMeetingStore((s) => s.isRecording)
  const signalingError = useMeetingStore((s) => s.signalingError)
  const setSignalingError = useMeetingStore((s) => s.setSignalingError)
  const addToast = useMeetingStore((s) => s.addToast)

  const setPhase = useMeetingStore((s) => s.setPhase)
  const setJoinedAt = useMeetingStore((s) => s.setJoinedAt)
  const reset = useMeetingStore((s) => s.reset)

  // useWebRTC is the single owner of peer connections, signaling, and the chat
  // data channel. It also drives active-speaker detection internally. Anything
  // that needs to send chat (ChatPanel) gets it from here via props — calling
  // useWebRTC again would spin up a second, competing WebRTC stack.
  const {
    sendChatMessage,
    sendReaction,
    sendTyping,
    sendMessageReaction,
    sendMessageDelete,
    sendReceipt,
    sendFile,
    startScreenShare,
    stopScreenShare,
    switchCamera,
  } = useWebRTC(roomId)
  const mediaStream = useMediaStream()
  const isLandscapeRail = useCompactLandscape()
  useMutedSpeakingWarning()
  useWakeLock(phase === 'inmeeting')
  const [linkCopied, setLinkCopied] = useState(false)

  const participantCount = 1 + Object.keys(peers).length
  const nearFullToastedRef = useRef(false)

  const joinedAt = useMeetingStore((s) => s.joinedAt)
  const [nowTick, setNowTick] = useState(() => Date.now())

  useEffect(() => {
    if (phase !== 'inmeeting') {
      return
    }

    useMeetingStore.getState().setJoinedAt(Date.now())
  }, [phase])

  // Meeting-duration timer: re-render once a second while in the meeting.
  useEffect(() => {
    if (phase !== 'inmeeting') return
    const id = setInterval(() => setNowTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase])

  const elapsed = joinedAt ? Math.max(0, Math.floor((nowTick - joinedAt) / 1000)) : 0
  const elapsedLabel = (() => {
    const h = Math.floor(elapsed / 3600)
    const m = Math.floor((elapsed % 3600) / 60)
    const s = elapsed % 60
    const pad = (n: number) => String(n).padStart(2, '0')
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
  })()

  // One-time heads-up when the room is one slot from full.
  useEffect(() => {
    if (participantCount >= MAX_PARTICIPANTS - 1 && !nearFullToastedRef.current) {
      nearFullToastedRef.current = true
      addToast(`Meeting is almost full: ${participantCount} of ${MAX_PARTICIPANTS} people`, 'info')
    }
  }, [participantCount, addToast])

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setLinkCopied(true)
      addToast('Invite link copied', 'success')
      setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      addToast('Could not copy the link. Copy it from the address bar instead.', 'error')
    }
  }

  const handleLeave = async () => {
    try {
      // Preserve joinedAt so PostCallScreen can show the real call duration:
      // reset() wipes it (and would reset phase to 'idle', hiding PostCallScreen
      // entirely), so capture it first and restore phase/joinedAt afterward.
      const joinedAt = useMeetingStore.getState().joinedAt
      // One "screen" transition for the whole leave: the old snapshot is the
      // live call (not an already-emptied one), and the stage/panel updates
      // triggered by reset() land inside it instead of starting their own.
      runViewTransition(
        () => {
          mediaStream.stopMedia()
          reset()
          setJoinedAt(joinedAt)
          // PostCallScreen stays up until the person picks Rejoin or Back to start.
          setPhase('left')
        },
        { type: 'screen' },
      )
    } catch (error) {
      console.error('Failed to leave meeting:', error)
    }
  }

  const presentingLabel = presentingUid
    ? presentingUid === localUid
      ? 'You are presenting'
      : `${peers[presentingUid]?.name || 'Someone'} is presenting`
    : null

  return (
    <div
      className={cn(
        'flex h-dvh overflow-hidden bg-stage pl-[env(safe-area-inset-left)] text-on-stage',
        isLandscapeRail ? 'flex-row' : 'flex-col pr-[env(safe-area-inset-right)]',
      )}
    >
      <Toaster />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">

      <TopBar
        roomId={roomId}
        participantCount={participantCount}
        presentingLabel={presentingLabel}
        isRecording={isRecording}
        linkCopied={linkCopied}
        onCopyInvite={handleCopyInvite}
      />

      {/* Body: dark video stage, with the panel docked right (desktop) or as a
          bottom sheet (mobile). */}
      <div className="relative flex min-h-0 flex-1 gap-3 px-2 sm:px-4">
        <main className="stage-scope flex min-w-0 flex-1 flex-col" aria-label="Meeting stage">
          {signalingError && (
            <div
              role="alert"
              className="mb-2 flex items-center justify-between gap-3 rounded-shape-large bg-error-container py-1.5 pl-4 pr-1.5 text-body-medium text-on-error-container"
            >
              <span>{signalingError}</span>
              <IconButton aria-label="Dismiss" size="sm" onClick={() => setSignalingError(null)}>
                <X aria-hidden />
              </IconButton>
            </div>
          )}
          <div
            className="relative flex min-h-0 flex-1 overflow-hidden rounded-tile"
            // Tiles nest inside this group during a transition, so a gliding
            // tile is clipped to the stage like it is normally.
            style={{ viewTransitionName: 'stage' } as CSSProperties}
          >
            <VideoGrid />
            <ReactionsOverlay />
          </div>
        </main>

        <PanelContainer
          chat={
            <ChatPanel
              sendChatMessage={sendChatMessage}
              sendTyping={sendTyping}
              sendMessageReaction={sendMessageReaction}
              sendMessageDelete={sendMessageDelete}
              sendReceipt={sendReceipt}
              sendFile={sendFile}
            />
          }
          people={<ParticipantsPanel />}
        />
      </div>
      </div>

      <ControlBar
        onLeave={handleLeave}
        onReaction={sendReaction}
        startScreenShare={startScreenShare}
        stopScreenShare={stopScreenShare}
        switchCamera={switchCamera}
        elapsedLabel={elapsedLabel}
        roomId={roomId}
      />
    </div>
  )
}
