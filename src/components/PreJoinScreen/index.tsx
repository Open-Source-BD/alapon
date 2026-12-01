import { useEffect, useState } from 'react'
import { ArrowRight, Check, HardDrive, Link2, ShieldCheck, UserRound } from 'lucide-react'
import { nanoid } from 'nanoid'
import { get, child } from 'firebase/database'
import { useMeetingStore } from '@/store/meetingStore'
import { useMediaStream } from '@/hooks/useMediaStream'
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { useRoomPreview } from '@/hooks/useRoomPreview'
import { deriveRoomKey } from '@/lib/crypto'
import { roomRef } from '@/lib/firebase'
import { MAX_PARTICIPANTS } from '@/lib/constants'
import { describePresence } from '@/lib/presence'
import { Button } from '@/components/expressive/button'
import { TextField } from '@/components/expressive/text-field'
import { AvatarGroup } from '@/components/expressive/avatar'
import { PersonAvatar } from '@/components/PersonAvatar'
import { Wordmark } from '@/components/Wordmark'
import { Preview } from './Preview'
import { DeviceSettings } from './DeviceSettings'

interface PreJoinScreenProps {
  roomId?: string
}

function generateRoomCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz'
  const segment = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * 26)]).join('')
  return `${segment(3)}-${segment(4)}-${segment(3)}`
}

export function PreJoinScreen({ roomId: initialRoomId }: PreJoinScreenProps) {
  const [name, setName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('') // form/setup errors
  const [mediaError, setMediaError] = useState('') // camera/mic errors (overlay)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [selectedMic, setSelectedMic] = useState('')

  const mediaStream = useMediaStream()
  const breakpoint = useBreakpoint()
  const presentNames = useRoomPreview(initialRoomId)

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
      setCopyError('')
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopyError('Could not copy the link. Copy it from the address bar instead.')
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
  const submit = () => handleJoin(!isJoining)
  const joinLabel = isLoading
    ? isJoining
      ? 'Joining…'
      : 'Starting…'
    : isJoining
      ? 'Join now'
      : 'Start meeting'

  return (
    <div className="flex min-h-dvh flex-col bg-surface pb-[env(safe-area-inset-bottom)] text-on-surface">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-8 sm:pt-6">
        <Wordmark />
        {isJoining ? (
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-pill border border-outline-variant px-3 py-1.5 text-label-large text-on-surface-variant">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            <span className="truncate tabular-nums">{initialRoomId}</span>
          </span>
        ) : (
          <span className="hidden text-body-medium text-on-surface-variant sm:block">
            Up to {MAX_PARTICIPANTS} people, connected directly
          </span>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 content-start gap-5 px-4 py-3 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10 lg:py-10">
        <div className="flex flex-col gap-4">
          <Preview
            stream={localStream}
            name={name}
            micOn={!micMuted}
            cameraOn={!cameraOff}
            error={mediaError}
            onToggleMic={mediaStream.toggleAudio}
            onToggleCamera={mediaStream.toggleVideo}
            onRetry={startMedia}
          />
          {breakpoint === 'desktop' && (
            <DeviceSettings
              defaultOpen
              cameras={cameras}
              mics={mics}
              selectedCamera={selectedCamera}
              selectedMic={selectedMic}
              onCameraChange={handleCameraChange}
              onMicChange={handleMicChange}
            />
          )}
        </div>

        <section aria-labelledby="prejoin-title" className="flex flex-col gap-5 lg:sticky lg:top-10 lg:rounded-shape-extra-large lg:bg-surface-container-low lg:p-8">
          <div>
            <h1 id="prejoin-title" className="text-headline-medium text-on-surface sm:text-headline-large">
              {isJoining ? 'Ready to join?' : 'Start a meeting'}
            </h1>
            {isJoining && presentNames ? (
              <div className="mt-2 flex items-center gap-2 text-body-medium text-on-surface-variant">
                {presentNames.length > 0 && (
                  <AvatarGroup size="xs" max={3}>
                    {presentNames.map((n, i) => (
                      <PersonAvatar key={i} name={n} size="xs" />
                    ))}
                  </AvatarGroup>
                )}
                <span>{describePresence(presentNames)}</span>
              </div>
            ) : (
              <p className="mt-2 text-body-medium text-on-surface-variant">
                {isJoining
                  ? 'Check your camera and microphone, then join.'
                  : 'You get a link to share. Calls go straight between devices.'}
              </p>
            )}
          </div>

          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            noValidate
          >
            <TextField
              label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={64}
              required
              invalid={!!error}
              errorText={error}
              supportingText="How others will see you"
            />
            <Button
              type="submit"
              size="md"
              disabled={isLoading || !name.trim()}
              className="w-full"
            >
              {joinLabel}
              {!isLoading && <ArrowRight aria-hidden />}
            </Button>
            {isJoining && (
              <Button
                type="button"
                variant="text"
                size="sm"
                onClick={handleCopyLink}
                aria-live="polite"
                icon={copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
                className="self-center"
              >
                {copied ? 'Link copied' : 'Copy invite link'}
              </Button>
            )}
            {copyError && (
              <p role="alert" className="text-center text-body-small text-error">
                {copyError}
              </p>
            )}
          </form>

          {breakpoint !== 'desktop' && (
            <DeviceSettings
              defaultOpen={false}
              cameras={cameras}
              mics={mics}
              selectedCamera={selectedCamera}
              selectedMic={selectedMic}
              onCameraChange={handleCameraChange}
              onMicChange={handleMicChange}
            />
          )}

          <ul className="flex flex-col gap-3 border-t border-outline-variant pt-5 text-body-small text-on-surface-variant">
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>
                <b className="font-semibold text-on-surface">Direct between devices.</b> Audio, video and chat go peer to
                peer, encrypted in transit.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>
                <b className="font-semibold text-on-surface">No account.</b> Anyone with the link can join with just a name.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <HardDrive className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>
                <b className="font-semibold text-on-surface">Stays on your device.</b> Background blur and recordings are
                processed on your device.
              </span>
            </li>
          </ul>
        </section>
      </main>
    </div>
  )
}
