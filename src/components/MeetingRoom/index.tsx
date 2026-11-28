import { useEffect, useRef, useState } from 'react'
import { Lock, Link2, Check, Users, MonitorUp, Clock } from 'lucide-react'
import { useMeetingStore } from '@/store/meetingStore'
import { useWebRTC } from '@/hooks/useWebRTC'
import { useMediaStream } from '@/hooks/useMediaStream'
import { VideoGrid } from './VideoGrid'
import { ControlBar } from './ControlBar'
import { ChatPanel } from './SidePanel/ChatPanel'
import { ParticipantsPanel } from './SidePanel/ParticipantsPanel'
import { ReactionsOverlay } from './ReactionsOverlay'
import { Toaster } from '../Toaster'
import { MAX_PARTICIPANTS } from '@/lib/constants'
import { useMutedSpeakingWarning } from '@/hooks/useMutedSpeakingWarning'
import { button } from '@/components/ui/button'
import { Wordmark } from '@/components/Wordmark'
import { cn } from '@/lib/utils'

export function MeetingRoom() {
  const roomId = useMeetingStore((s) => s.roomId)
  const isChatOpen = useMeetingStore((s) => s.isChatOpen)
  const isParticipantsOpen = useMeetingStore((s) => s.isParticipantsOpen)
  const phase = useMeetingStore((s) => s.phase)
  const isEncrypted = useMeetingStore((s) => s.isEncrypted)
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
  } = useWebRTC(roomId)
  const mediaStream = useMediaStream()
  useMutedSpeakingWarning()
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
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
      mediaStream.stopMedia()
      reset()
      setJoinedAt(joinedAt)
      setPhase('left')

      leaveTimeoutRef.current = setTimeout(() => {
        window.location.href = '/'
      }, 1000)
    } catch (error) {
      console.error('Failed to leave meeting:', error)
    }
  }

  useEffect(() => {
    return () => {
      if (leaveTimeoutRef.current) {
        clearTimeout(leaveTimeoutRef.current)
      }
    }
  }, [])

  const isPanelOpen = isChatOpen || isParticipantsOpen

  const chip =
    'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline-soft bg-canvas px-3 text-sm font-medium text-charcoal'

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-cloud text-ink">
      <Toaster />

      {/* Top bar — identity, meeting status, and the invite action (always
          visible, including on mobile). */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-3 sm:h-16 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Wordmark className="mr-1 sm:mr-3 [&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
          <span className={chip} aria-label={`${participantCount} of ${MAX_PARTICIPANTS} people in this meeting`}>
            <Users className="h-4 w-4" aria-hidden />
            <span className="tabular-nums">
              {participantCount} of {MAX_PARTICIPANTS}
            </span>
          </span>
          <span className={cn(chip, 'hidden sm:inline-flex')} aria-label={`Meeting time ${elapsedLabel}`}>
            <Clock className="h-4 w-4" aria-hidden />
            <span className="tabular-nums">{elapsedLabel}</span>
          </span>
          {isEncrypted && (
            <span className={cn(chip, 'hidden md:inline-flex')} title="Media is encrypted in transit (DTLS-SRTP)">
              <Lock className="h-4 w-4 text-success" aria-hidden />
              Encrypted
            </span>
          )}
          {presentingUid && (
            <span className="hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary-tint px-3 text-sm font-semibold text-primary-deep lg:inline-flex">
              <MonitorUp className="h-4 w-4" aria-hidden />
              {presentingUid === localUid
                ? 'You are presenting'
                : `${peers[presentingUid]?.name || 'Someone'} is presenting`}
            </span>
          )}
          {isRecording && (
            <span
              role="status"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-critical-tint px-3 text-sm font-semibold text-critical"
            >
              <span className="h-2 w-2 rounded-full bg-critical motion-safe:animate-pulse" aria-hidden />
              Recording
            </span>
          )}
        </div>
        <button
          onClick={handleCopyInvite}
          aria-label="Copy invite link"
          className={button({ variant: 'ink', size: 'sm' })}
        >
          {linkCopied ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
          <span>{linkCopied ? 'Copied' : 'Invite'}</span>
        </button>
      </header>

      {/* Body: dark video stage, with the panel docked right (desktop) or as a
          bottom sheet (mobile). */}
      <div className="relative flex min-h-0 flex-1 gap-3 px-2 sm:px-4">
        <main className="flex min-w-0 flex-1 flex-col" aria-label="Meeting stage">
          {signalingError && (
            <div
              role="alert"
              className="mb-2 flex items-center justify-between gap-4 rounded-2xl bg-critical-tint px-4 py-2.5 text-sm font-medium text-critical"
            >
              <span>{signalingError}</span>
              <button
                onClick={() => setSignalingError(null)}
                className={button({ variant: 'ghost', size: 'sm' })}
              >
                Dismiss
              </button>
            </div>
          )}
          <div className="relative flex min-h-0 flex-1 overflow-hidden rounded-3xl bg-stage sm:rounded-[32px]">
            <VideoGrid />
            <ReactionsOverlay />
          </div>
        </main>

        {isPanelOpen && (
          <aside
            aria-label={isChatOpen ? 'Chat' : 'People'}
            className="absolute inset-x-0 bottom-0 z-30 flex h-[72%] overflow-hidden rounded-t-3xl bg-canvas shadow-float
                       sm:static sm:h-auto sm:w-[360px] sm:rounded-3xl sm:border sm:border-hairline-soft sm:shadow-none"
          >
            {isChatOpen ? (
              <ChatPanel
                sendChatMessage={sendChatMessage}
                sendTyping={sendTyping}
                sendMessageReaction={sendMessageReaction}
                sendMessageDelete={sendMessageDelete}
                sendReceipt={sendReceipt}
                sendFile={sendFile}
              />
            ) : (
              <ParticipantsPanel />
            )}
          </aside>
        )}
      </div>

      <ControlBar
        onLeave={handleLeave}
        onReaction={sendReaction}
        startScreenShare={startScreenShare}
        stopScreenShare={stopScreenShare}
      />
    </div>
  )
}
