import { useEffect, useRef } from 'react'
import { Mic, MicOff, RefreshCw, Video, VideoOff } from 'lucide-react'
import { Button } from '@/components/expressive/button'
import { MediaToggle } from '@/components/MediaToggle'
import { PersonAvatar } from '@/components/PersonAvatar'
import { cn } from '@/lib/utils'

/** Camera preview card: mirrored self-view, mic/camera toggles over it. */
export function Preview({
  stream,
  name,
  micOn,
  cameraOn,
  error,
  onToggleMic,
  onToggleCamera,
  onRetry,
}: {
  stream: MediaStream | null
  name: string
  micOn: boolean
  cameraOn: boolean
  error: string
  onToggleMic: () => void
  onToggleCamera: () => void
  onRetry: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream
  }, [stream])

  const trimmed = name.trim()

  return (
    <section
      aria-label="Camera preview"
      className={cn(
        'stage-scope relative isolate overflow-hidden rounded-tile bg-stage text-on-stage',
        // Portrait on phones (fills the screen width), landscape from tablet up.
        'h-[min(42dvh,24rem)] w-full sm:h-auto sm:aspect-video',
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="Your camera preview"
        className={cn('size-full scale-x-[-1] object-cover', !cameraOn && 'invisible')}
      />

      {!cameraOn && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <PersonAvatar name={trimmed || 'You'} self size="xl" />
          <p className="text-body-medium text-on-stage-muted">Your camera is off</p>
        </div>
      )}

      {error && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-stage px-6 text-center">
          <p className="max-w-sm text-body-medium text-on-stage">{error}</p>
          <Button variant="tonal" size="sm" icon={<RefreshCw aria-hidden />} onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}

      <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-pill bg-scrim/45 px-3 py-1 text-label-large text-on-stage backdrop-blur-sm">
        {trimmed || 'You'}
      </span>

      <div
        role="toolbar"
        aria-label="Preview controls"
        className="absolute inset-x-0 bottom-4 flex justify-center gap-3"
      >
        <MediaToggle
          on={micOn}
          onToggle={onToggleMic}
          icon={Mic}
          offIcon={MicOff}
          labelOn="Turn off microphone"
          labelOff="Turn on microphone"
        />
        <MediaToggle
          on={cameraOn}
          onToggle={onToggleCamera}
          icon={Video}
          offIcon={VideoOff}
          labelOn="Turn off camera"
          labelOff="Turn on camera"
        />
      </div>
    </section>
  )
}
