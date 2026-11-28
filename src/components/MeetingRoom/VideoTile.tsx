import { useEffect, useRef, useState } from 'react'
import { MicOff, Loader2, Hand, Pin, PinOff, MonitorUp } from 'lucide-react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { SignalBars } from './SignalBars'
import { cn } from '@/lib/utils'
import { iconButton } from '@/components/ui/button'

interface VideoTileProps {
  name: string
  stream: MediaStream | null
  isLocal: boolean
  isAudioMuted: boolean
  isVideoOff: boolean
  isActiveSpeaker: boolean
  isHandRaised?: boolean
  connectionState?: RTCPeerConnectionState | null
  /** Picture-in-picture mode: smaller chrome for the pinned self-view. */
  compact?: boolean
  /** uid this tile represents — enables the pin control. */
  uid?: string
  pinnable?: boolean
  /** Remote connection quality (omit for the local tile). */
  quality?: ConnectionQuality
  /** This tile is showing a shared screen — letterbox it and don't mirror. */
  isScreen?: boolean
}

export function VideoTile({
  name,
  stream,
  isLocal,
  isAudioMuted,
  isVideoOff,
  isActiveSpeaker,
  isHandRaised,
  connectionState,
  compact,
  uid,
  pinnable,
  quality,
  isScreen,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const pinnedUid = useMeetingStore((s) => s.pinnedUid)
  const setPinned = useMeetingStore((s) => s.setPinned)
  const isPinned = !!uid && pinnedUid === uid
  const showPin = pinnable && !compact && !!uid
  // Whole-tile tap toggles spotlight (Meet-style), reachable on touch. Works for the
  // stage, filmstrip and gallery tiles — not the self PiP (which passes no `pinnable`).
  const canSpotlight = pinnable && !!uid
  const toggleSpotlight = () => setPinned(isPinned ? null : uid!)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  // While this video is in Picture-in-Picture, drop the mirror transform — the browser
  // renders its "Playing in Video Popout" placeholder inside the element, and a mirrored
  // element flips that text backwards.
  const [inPiP, setInPiP] = useState(false)
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    const onEnter = () => setInPiP(true)
    const onLeave = () => setInPiP(false)
    v.addEventListener('enterpictureinpicture', onEnter)
    v.addEventListener('leavepictureinpicture', onLeave)
    return () => {
      v.removeEventListener('enterpictureinpicture', onEnter)
      v.removeEventListener('leavepictureinpicture', onLeave)
    }
  }, [])

  // Generate initials avatar
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()

  // Remote peers only. 'completed' is an ICE state, not a peer-connection state,
  // so it is intentionally absent here.
  const isConnecting =
    !isLocal && (connectionState === 'new' || connectionState === 'connecting')
  const isReconnecting =
    !isLocal &&
    (connectionState === 'disconnected' || connectionState === 'failed')

  const displayName = isLocal ? `${name} (you)` : name

  return (
    <div
      onClick={canSpotlight ? toggleSpotlight : undefined}
      title={canSpotlight ? (isPinned ? `Unpin ${name}` : `Spotlight ${name}`) : undefined}
      role="group"
      aria-label={`${displayName}${isAudioMuted ? ', muted' : ''}${isVideoOff ? ', camera off' : ''}${isActiveSpeaker ? ', speaking' : ''}`}
      className={cn(
        'group relative h-full w-full overflow-hidden bg-stage-raised',
        compact ? 'rounded-2xl' : 'rounded-2xl sm:rounded-3xl',
        canSpotlight && 'cursor-pointer',
        isActiveSpeaker && 'ring-[3px] ring-inset ring-primary-soft'
      )}
    >
      {/* Keep the media element mounted whenever a stream exists so its AUDIO
          keeps playing even when the camera is off. Previously the <video> was
          only rendered when video was on, so a peer with their camera off was
          inaudible ("no real voice"). Local is always muted to avoid hearing
          yourself (echo). Hidden visually (not unmounted) when video is off. */}
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={cn(
            'h-full w-full',
            // Screens are letterboxed (object-contain) and never mirrored; camera
            // tiles fill (object-cover) and the local camera is mirrored.
            isScreen ? 'bg-stage object-contain' : 'object-cover',
            isLocal && !isScreen && !inPiP && 'scale-x-[-1]',
            // A shared screen stays visible even if the camera was off.
            isVideoOff && !isScreen && 'hidden'
          )}
        />
      )}

      {((isVideoOff && !isScreen) || !stream) && (
        <div className="absolute inset-0 flex items-center justify-center bg-stage-raised">
          <div className="text-center">
            {isConnecting ? (
              <div className="flex flex-col items-center gap-3" role="status">
                <Loader2 className={cn('animate-spin text-primary-soft', compact ? 'h-6 w-6' : 'h-10 w-10')} aria-hidden />
                {!compact && <p className="text-sm text-stage-muted">Connecting…</p>}
              </div>
            ) : isReconnecting ? (
              <div className="flex flex-col items-center gap-3" role="status">
                <Loader2 className={cn('animate-spin text-warning', compact ? 'h-6 w-6' : 'h-10 w-10')} aria-hidden />
                {!compact && <p className="text-sm text-warning">Reconnecting…</p>}
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    'mx-auto flex items-center justify-center rounded-full bg-primary',
                    compact ? 'h-12 w-12' : 'mb-3 h-20 w-20 sm:h-24 sm:w-24'
                  )}
                >
                  <span className={cn('font-semibold text-white', compact ? 'text-base' : 'text-2xl sm:text-3xl')}>
                    {initials}
                  </span>
                </div>
                {!compact && (
                  <p className="text-sm text-stage-muted">
                    {isVideoOff ? 'Camera off' : 'Waiting for video…'}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Top-left badges: presenting and raised hand */}
      <div className={cn('absolute flex items-center gap-1.5', compact ? 'left-1.5 top-1.5' : 'left-3 top-3')}>
        {isScreen && !compact && (
          <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-ink">
            <MonitorUp className="h-3.5 w-3.5" aria-hidden />
            Presenting
          </span>
        )}
        {isHandRaised && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full bg-warning text-xs font-bold text-ink',
              compact ? 'p-1' : 'px-2.5 py-1'
            )}
          >
            <Hand className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden />
            {!compact && 'Hand raised'}
          </span>
        )}
      </div>

      {/* Pin / spotlight control (shows on hover; always tappable on touch) */}
      {showPin && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            toggleSpotlight()
          }}
          aria-label={isPinned ? `Unpin ${name}` : `Pin ${name} to spotlight`}
          aria-pressed={isPinned}
          className={cn(
            iconButton({ tone: 'overlay', size: 'sm' }),
            'absolute right-3 top-3 transition-opacity',
            isPinned ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100'
          )}
        >
          {isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
        </button>
      )}

      {/* Name chip */}
      <div
        className={cn(
          'absolute flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-ink/55 text-white backdrop-blur',
          compact ? 'bottom-1.5 left-1.5 py-0.5 pl-2 pr-1' : 'bottom-3 left-3 py-1 pl-3 pr-1.5'
        )}
      >
        <span className={cn('truncate font-semibold', compact ? 'text-xs' : 'text-sm')}>{displayName}</span>
        {!isLocal && quality && quality !== 'good' && <SignalBars quality={quality} className="mx-0.5" />}
        {isAudioMuted ? (
          <span
            className={cn('flex shrink-0 items-center justify-center rounded-full bg-critical', compact ? 'h-4 w-4' : 'h-6 w-6')}
            aria-hidden
          >
            <MicOff className={compact ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
          </span>
        ) : (
          <span className={compact ? 'w-0.5' : 'w-1'} aria-hidden />
        )}
      </div>
    </div>
  )
}
