import { useEffect, useId, useRef, useState } from 'react'
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  RefreshCw,
  Link2,
  Check,
  Waypoints,
  UserRound,
  HardDrive,
  ChevronDown,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import { get, child } from 'firebase/database'
import { useMeetingStore } from '@/store/meetingStore'
import { useMediaStream } from '@/hooks/useMediaStream'
import { deriveRoomKey } from '@/lib/crypto'
import { roomRef } from '@/lib/firebase'
import { MAX_PARTICIPANTS } from '@/lib/constants'
import { button, iconButton } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Wordmark } from '@/components/Wordmark'

interface PreJoinScreenProps {
  roomId?: string
}

function generateRoomCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz'
  const segment = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * 26)]).join('')
  return `${segment(3)}-${segment(4)}-${segment(3)}`
}

function initialsOf(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase() || ''
  )
}

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-canvas px-3 text-base text-ink placeholder:text-steel transition-colors focus:border-focus focus:outline-none focus:shadow-[inset_0_0_0_1px_var(--color-focus)] aria-[invalid=true]:border-critical'

function DeviceSelect({
  label,
  value,
  devices,
  fallback,
  onChange,
}: {
  label: string
  value: string
  devices: MediaDeviceInfo[]
  fallback: string
  onChange: (id: string) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-charcoal">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, 'appearance-none truncate pr-9 text-sm')}
        >
          {devices.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || fallback}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
        />
      </div>
    </div>
  )
}

export function PreJoinScreen({ roomId: initialRoomId }: PreJoinScreenProps) {
  const [name, setName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('') // form/setup errors
  const [mediaError, setMediaError] = useState('') // camera/mic errors (overlay)
  const [copied, setCopied] = useState(false)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [selectedMic, setSelectedMic] = useState('')

  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaStream = useMediaStream()
  const nameId = useId()
  const errorId = useId()

  const setLocalName = useMeetingStore((s) => s.setLocalName)
  const setRoomId = useMeetingStore((s) => s.setRoomId)
  const setPhase = useMeetingStore((s) => s.setPhase)
  const setEncryptionKey = useMeetingStore((s) => s.setEncryptionKey)
  const setIsEncrypted = useMeetingStore((s) => s.setIsEncrypted)
  const cameraOff = useMeetingStore((s) => s.isVideoOff)
  const micMuted = useMeetingStore((s) => s.isAudioMuted)
  const localStream = useMeetingStore((s) => s.localStream)

  const startMedia = async () => {
    setMediaError('')
    try {
      await mediaStream.startMedia()
    } catch (err) {
      setMediaError('Camera and microphone are blocked. Allow access in your browser settings, then try again.')
      console.error(err)
    }
  }

  // Acquire camera/mic once on mount. mediaStream is a fresh object every render,
  // so depending on it would re-run this effect constantly. startMedia is also
  // idempotent as a second guard.
  useEffect(() => {
    startMedia()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (videoRef.current && localStream) {
      videoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Populate device lists once we have a stream (labels are only available after
  // permission is granted).
  useEffect(() => {
    if (!localStream) return
    let cancelled = false
    mediaStream.getDevices().then(({ audioInputs, videoInputs }) => {
      if (cancelled) return
      setCameras(videoInputs)
      setMics(audioInputs)
      const activeVideo = localStream.getVideoTracks()[0]?.getSettings().deviceId
      const activeAudio = localStream.getAudioTracks()[0]?.getSettings().deviceId
      setSelectedCamera(activeVideo || videoInputs[0]?.deviceId || '')
      setSelectedMic(activeAudio || audioInputs[0]?.deviceId || '')
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localStream])

  const handleCameraChange = async (deviceId: string) => {
    setSelectedCamera(deviceId)
    try {
      await mediaStream.switchDevices({ videoDeviceId: deviceId, audioDeviceId: selectedMic || undefined })
    } catch {
      setMediaError('Could not switch camera. Pick another one or check that no other app is using it.')
    }
  }

  const handleMicChange = async (deviceId: string) => {
    setSelectedMic(deviceId)
    try {
      await mediaStream.switchDevices({ audioDeviceId: deviceId, videoDeviceId: selectedCamera || undefined })
    } catch {
      setMediaError('Could not switch microphone. Pick another one or check that no other app is using it.')
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy the link. Copy it from the address bar instead.')
    }
  }

  const handleJoin = async (isCreating: boolean) => {
    if (!name.trim()) {
      setError('Enter your name so others know who joined.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const roomIdToUse = isCreating ? generateRoomCode() : initialRoomId
      if (!roomIdToUse) {
        setError('This meeting link is not valid. Check the link and try again.')
        return
      }

      // Soft capacity cap: don't let people walk into a full mesh room (it would
      // degrade the call for everyone). Best-effort — a race for the last slot can
      // let two through; that's acceptable for a graceful cap. Creating is always ok.
      if (!isCreating) {
        const snap = await get(child(roomRef(roomIdToUse), 'participants'))
        const count = snap.exists() ? Object.keys(snap.val()).length : 0
        if (count >= MAX_PARTICIPANTS) {
          setError(
            `This meeting is full (${MAX_PARTICIPANTS} people max for call quality). Ask the host to start a new one.`
          )
          return
        }
      }

      const hashKey = new URLSearchParams(window.location.hash.slice(1)).get('key') ?? ''
      const passphrase = isCreating ? nanoid(20) : hashKey
      if (passphrase) {
        const key = await deriveRoomKey(passphrase, roomIdToUse)
        setEncryptionKey(key)
        setIsEncrypted(true)

        if (isCreating) {
          window.history.replaceState({}, '', `/${roomIdToUse}#key=${passphrase}`)
        }
      }

      setLocalName(name)
      setRoomId(roomIdToUse)
      setPhase('joining')

      setTimeout(() => {
        setPhase('inmeeting')
      }, 500)
    } catch (err) {
      setError('Could not set up the meeting. Check your connection and try again.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const isJoining = !!initialRoomId
  const initials = initialsOf(name)
  const submit = () => handleJoin(!isJoining)

  return (
    <div className="flex min-h-screen flex-col bg-cloud">
      <header className="sticky top-0 z-10 border-b border-hairline-soft bg-canvas">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-8">
          <Wordmark />
          <p className="hidden text-sm text-steel sm:block">
            Up to {MAX_PARTICIPANTS} people, connected directly
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8 lg:py-12">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          {/* Preview — the camera is the hero, framed like a photo card. */}
          <section aria-label="Camera preview" className="flex flex-col gap-4">
            <div className="relative aspect-video overflow-hidden rounded-3xl bg-stage sm:rounded-[32px]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                aria-label="Your camera preview"
                className={cn('h-full w-full scale-x-[-1] object-cover', cameraOff && 'invisible')}
              />

              {cameraOff && !mediaError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-stage-raised text-2xl font-semibold text-white sm:h-24 sm:w-24 sm:text-3xl">
                    {initials || <UserRound className="h-9 w-9 text-stage-muted" aria-hidden />}
                  </div>
                  <p className="text-sm text-stage-muted">Your camera is off</p>
                </div>
              )}

              {/* Non-destructive error overlay with retry — keeps the layout. */}
              {mediaError && (
                <div
                  role="alert"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-stage px-6 text-center"
                >
                  <p className="max-w-sm text-sm text-white">{mediaError}</p>
                  <button onClick={startMedia} className={button({ variant: 'ink', size: 'sm' })}>
                    <RefreshCw className="h-4 w-4" aria-hidden /> Try again
                  </button>
                </div>
              )}

              {name.trim() && !cameraOff && (
                <span className="absolute left-4 top-4 max-w-[60%] truncate rounded-full bg-ink/55 px-3 py-1 text-sm font-medium text-white backdrop-blur">
                  {name.trim()}
                </span>
              )}

              <div
                role="toolbar"
                aria-label="Preview controls"
                className="absolute inset-x-0 bottom-4 flex justify-center gap-3"
              >
                <button
                  onClick={mediaStream.toggleAudio}
                  aria-pressed={micMuted}
                  aria-label={micMuted ? 'Turn on microphone' : 'Turn off microphone'}
                  title={micMuted ? 'Turn on microphone' : 'Turn off microphone'}
                  className={iconButton({ tone: micMuted ? 'critical' : 'overlay', size: 'lg' })}
                >
                  {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                <button
                  onClick={mediaStream.toggleVideo}
                  aria-pressed={cameraOff}
                  aria-label={cameraOff ? 'Turn on camera' : 'Turn off camera'}
                  title={cameraOff ? 'Turn on camera' : 'Turn off camera'}
                  className={iconButton({ tone: cameraOff ? 'critical' : 'overlay', size: 'lg' })}
                >
                  {cameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {(cameras.length > 1 || mics.length > 1) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {cameras.length > 1 && (
                  <DeviceSelect
                    label="Camera"
                    value={selectedCamera}
                    devices={cameras}
                    fallback="Camera"
                    onChange={handleCameraChange}
                  />
                )}
                {mics.length > 1 && (
                  <DeviceSelect
                    label="Microphone"
                    value={selectedMic}
                    devices={mics}
                    fallback="Microphone"
                    onChange={handleMicChange}
                  />
                )}
              </div>
            )}
          </section>

          {/* Join rail */}
          <section
            aria-labelledby="prejoin-title"
            className="rounded-2xl border border-hairline-soft bg-canvas p-6 shadow-raised sm:p-8 lg:sticky lg:top-24"
          >
            <h1 id="prejoin-title" className="text-[28px] font-medium leading-[1.21] text-ink sm:text-4xl sm:leading-[1.28]">
              {isJoining ? 'Ready to join?' : 'Start a meeting'}
            </h1>
            <p className="mt-2 text-base leading-normal text-charcoal">
              {isJoining
                ? 'Check your camera and microphone, then join.'
                : 'You get a link to share. Calls go straight between devices.'}
            </p>

            <form
              className="mt-6"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
              noValidate
            >
              <label htmlFor={nameId} className="mb-1.5 block text-sm font-semibold text-charcoal">
                Your name
              </label>
              <input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="How others will see you"
                autoComplete="name"
                maxLength={64}
                required
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                className={inputClass}
              />
              {error && (
                <p id={errorId} role="alert" className="mt-2 text-sm text-critical">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading || !name.trim()}
                className={cn(button({ variant: 'primary', size: 'lg' }), 'mt-5 w-full')}
              >
                {isLoading
                  ? isJoining
                    ? 'Joining…'
                    : 'Starting…'
                  : isJoining
                    ? 'Join meeting'
                    : 'Start meeting'}
              </button>
            </form>

            {isJoining && (
              <div className="mt-6">
                <p className="mb-1.5 text-sm font-semibold text-charcoal">Meeting code</p>
                <div className="flex items-center gap-2">
                  <span className="flex h-11 min-w-0 flex-1 items-center rounded-lg bg-cloud px-3 text-sm font-medium tabular-nums text-ink">
                    <span className="truncate">{initialRoomId}</span>
                  </span>
                  <button
                    onClick={handleCopyLink}
                    aria-live="polite"
                    className={button({ variant: 'ghost', size: 'md' })}
                  >
                    {copied ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
                    {copied ? 'Copied' : 'Copy link'}
                  </button>
                </div>
              </div>
            )}

            <ul className="mt-8 space-y-4 border-t border-hairline-soft pt-6">
              <li className="flex gap-3">
                <Waypoints className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden />
                <div>
                  <p className="text-sm font-bold text-ink">Direct between devices</p>
                  <p className="text-sm text-steel">Audio, video and chat go peer to peer, encrypted in transit.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden />
                <div>
                  <p className="text-sm font-bold text-ink">No account</p>
                  <p className="text-sm text-steel">Anyone with the link can join with just a name.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden />
                <div>
                  <p className="text-sm font-bold text-ink">Stays on your device</p>
                  <p className="text-sm text-steel">Background blur and recordings are processed locally.</p>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  )
}
