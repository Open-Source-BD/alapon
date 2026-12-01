import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AudioLines, Hand, MicOff, MonitorUp, Pin, PinOff } from 'lucide-react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { IconButton } from '@/components/expressive/icon-button'
import { Loading } from '@/components/expressive/loading'
import { PersonAvatar } from '@/components/PersonAvatar'
import { SignalBars } from './SignalBars'
import { cn } from '@/lib/utils'
import { shouldMirror } from '@/lib/camera'
import { tileTransitionName } from '@/lib/stageMotion'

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
  /** Floating self-view: ring + shadow on the tile, so they move with it. */
  elevated?: boolean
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
  elevated,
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

  // Remote peers only. 'completed' is an ICE state, not a peer-connection state,
  // so it is intentionally absent here.
  const isConnecting =
    !isLocal && (connectionState === 'new' || connectionState === 'connecting')
  const isReconnecting =
    !isLocal &&
    (connectionState === 'disconnected' || connectionState === 'failed')

  const displayName = isLocal ? `${name} (you)` : name
  // Mirror the local camera like a mirror — except the back camera, which
  // should read the right way round.
  const facing = useMeetingStore((s) => s.localCameraFacing)
  const mirror = shouldMirror({ isLocal, isScreen: !!isScreen, inPiP, facing })

  return (
    <div
      onClick={canSpotlight ? toggleSpotlight : undefined}
      title={canSpotlight ? (isPinned ? `Unpin ${name}` : `Spotlight ${name}`) : undefined}
      role="group"
      // Lets the tile glide between layouts and fade in/out (src/styles/motion.css).
      style={uid ? ({ viewTransitionName: tileTransitionName(uid), viewTransitionClass: 'tile', viewTransitionGroup: 'nearest' } as CSSProperties) : undefined}
      aria-label={`${displayName}${isAudioMuted ? ', muted' : ''}${isVideoOff ? ', camera off' : ''}${isActiveSpeaker ? ', speaking' : ''}`}
      className={cn(
        'group relative isolate h-full w-full overflow-hidden bg-stage-tile',
        compact ? 'rounded-shape-large' : 'rounded-tile',
        elevated && 'shadow-elevation-3 ring-2 ring-stage',
        canSpotlight && 'cursor-pointer',
        'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:transition-shadow after:spring-effects-fast',
        isActiveSpeaker && 'after:shadow-[inset_0_0_0_3px_var(--app-stage-ring)]'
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
            mirror && 'scale-x-[-1]',
            // A shared screen stays visible even if the camera was off.
            isVideoOff && !isScreen && 'hidden'
          )}
        />
      )}

      {((isVideoOff && !isScreen) || !stream) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-stage-tile">
          {isConnecting || isReconnecting ? (
            <div className="flex flex-col items-center gap-3" role="status">
              <Loading variant="morph" size={compact ? 28 : 48} aria-hidden />
              {!compact && (
                <p className={cn('text-body-medium', isReconnecting ? 'text-warn' : 'text-on-stage-muted')}>
                  {isReconnecting ? 'Reconnecting…' : 'Connecting…'}
                </p>
              )}
            </div>
          ) : (
            <>
              <PersonAvatar
                name={name}
                seed={uid}
                self={isLocal}
                size={compact ? 'md' : 'xl'}
                className={cn(!compact && 'max-sm:size-20 max-sm:text-headline-medium')}
              />
              {!compact && (
                <p className="text-body-medium text-on-stage-muted">{isVideoOff ? 'Camera off' : 'Waiting for video…'}</p>
              )}
            </>
          )}
        </div>
      )}

      {/* Top-left badges: presenting and raised hand */}
      <div className={cn('absolute flex items-center gap-1.5', compact ? 'left-1.5 top-1.5' : 'left-3 top-3')}>
        {isScreen && !compact && (
          <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container px-2.5 py-1 text-label-medium text-on-primary-container">
            <MonitorUp className="h-3.5 w-3.5" aria-hidden />
            Presenting
          </span>
        )}
        {isHandRaised && (
          <span
            className={cn(
              'enter-pop inline-flex items-center gap-1 rounded-shape-medium bg-warn text-label-medium text-on-warn',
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
        <IconButton
          onClick={(e) => {
            e.stopPropagation()
            toggleSpotlight()
          }}
          aria-label={isPinned ? `Unpin ${name}` : `Pin ${name} to spotlight`}
          aria-pressed={isPinned}
          size="sm"
          className={cn(
            'absolute right-2 top-2 bg-scrim/40 text-on-stage backdrop-blur-sm transition-opacity',
            isPinned ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100'
          )}
        >
          {isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
        </IconButton>
      )}

      {/* Name pill — primary-filled while speaking */}
      <div
        className={cn(
          'absolute flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-pill transition-colors spring-effects-fast',
          isActiveSpeaker ? 'bg-stage-ring text-stage' : 'bg-scrim/50 text-on-stage backdrop-blur-sm',
          compact ? 'bottom-1.5 left-1.5 py-0.5 pl-2 pr-1.5' : 'bottom-2.5 left-2.5 py-1 pl-3 pr-2'
        )}
      >
        {isActiveSpeaker && !isAudioMuted && <AudioLines className="size-3.5 shrink-0" aria-hidden />}
        <span className={cn('truncate', compact ? 'text-label-small' : 'text-label-large')}>{displayName}</span>
        {!isLocal && quality && quality !== 'good' && <SignalBars quality={quality} className="mx-0.5" />}
        {isAudioMuted && <MicOff className={cn('shrink-0 text-error', compact ? 'size-3' : 'size-3.5')} aria-hidden />}
      </div>
    </div>
  )
}
