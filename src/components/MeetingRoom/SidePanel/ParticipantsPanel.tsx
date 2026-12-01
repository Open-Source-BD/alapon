import { Mic, MicOff, Video, VideoOff, Hand, Pin } from 'lucide-react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { PersonAvatar } from '@/components/PersonAvatar'
import { SignalBars } from '../SignalBars'
import { cn } from '@/lib/utils'

const STATE_LABEL: Partial<Record<RTCPeerConnectionState, string>> = {
  new: 'Connecting…',
  connecting: 'Connecting…',
  disconnected: 'Reconnecting…',
  failed: 'Connection lost',
  closed: 'Left',
}

interface RowProps {
  uid: string
  name: string
  isSelf?: boolean
  isAudioMuted: boolean
  isVideoOff: boolean
  isHandRaised: boolean
  isPinned: boolean
  connectionState?: RTCPeerConnectionState | null
  quality?: ConnectionQuality
  onSpotlight: () => void
}

function PersonRow({
  uid,
  name,
  isSelf,
  isAudioMuted,
  isVideoOff,
  isHandRaised,
  isPinned,
  connectionState,
  quality,
  onSpotlight,
}: RowProps) {
  const status = connectionState ? STATE_LABEL[connectionState] : undefined
  return (
    <li>
      <button
        onClick={onSpotlight}
        aria-pressed={isPinned}
        aria-label={`${isPinned ? 'Unpin' : 'Spotlight'} ${isSelf ? 'yourself' : name}`}
        className={cn(
          'state-layer focus-ring relative flex min-h-14 w-full items-center gap-3 rounded-shape-large px-3 py-2 text-left transition-[border-radius,background-color] spring-spatial-fast',
          isPinned && 'rounded-shape-extra-large bg-secondary-container text-on-secondary-container'
        )}
      >
        <PersonAvatar name={name} seed={uid} self={isSelf} aria-hidden />

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-title-small text-on-surface">{name}</span>
            {isSelf && <span className="shrink-0 text-body-medium text-on-surface-variant">(you)</span>}
            {isPinned && <Pin className="size-3.5 shrink-0 text-primary" aria-label="Pinned" />}
          </span>
          {status && (
            <span
              className={cn(
                'block text-body-small',
                connectionState === 'failed' ? 'text-error' : 'text-on-surface-variant'
              )}
            >
              {status}
            </span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2.5">
          {quality && quality !== 'good' && <SignalBars quality={quality} onDark={false} />}
          {isHandRaised && (
            <span className="enter-pop flex size-7 items-center justify-center rounded-shape-small bg-warn text-on-warn" title="Hand raised">
              <Hand className="size-3.5" aria-label="Hand raised" />
            </span>
          )}
          {isAudioMuted ? (
            <MicOff className="size-4 text-error" aria-label="Muted" />
          ) : (
            <Mic className="size-4 text-on-surface-variant" aria-label="Mic on" />
          )}
          {isVideoOff ? (
            <VideoOff className="size-4 text-error" aria-label="Camera off" />
          ) : (
            <Video className="size-4 text-on-surface-variant" aria-label="Camera on" />
          )}
        </span>
      </button>
    </li>
  )
}

export function ParticipantsPanel() {
  const localName = useMeetingStore((s) => s.localName)
  const isAudioMuted = useMeetingStore((s) => s.isAudioMuted)
  const isVideoOff = useMeetingStore((s) => s.isVideoOff)
  const isHandRaised = useMeetingStore((s) => s.isHandRaised)
  const peers = useMeetingStore((s) => s.peers)
  const localUid = useMeetingStore((s) => s.localUid)
  const pinnedUid = useMeetingStore((s) => s.pinnedUid)
  const setPinned = useMeetingStore((s) => s.setPinned)

  // Tap a row to spotlight that person (toggle).
  const spotlight = (uid: string) => setPinned(pinnedUid === uid ? null : uid)
  const peerList = Object.values(peers)

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto p-2">
        <p className="px-3 pb-1 pt-2 text-body-small text-on-surface-variant">Select someone to spotlight them for you.</p>
        <ul className="space-y-0.5">
          <PersonRow
            uid={localUid}
            name={localName || 'You'}
            isSelf
            isAudioMuted={isAudioMuted}
            isVideoOff={isVideoOff}
            isHandRaised={isHandRaised}
            isPinned={pinnedUid === localUid}
            onSpotlight={() => spotlight(localUid)}
          />
          {peerList.map((peer) => (
            <PersonRow
              key={peer.uid}
              uid={peer.uid}
              name={peer.name}
              isAudioMuted={peer.isAudioMuted}
              isVideoOff={peer.isVideoOff}
              isHandRaised={peer.isHandRaised}
              isPinned={pinnedUid === peer.uid}
              connectionState={peer.connectionState}
              quality={peer.quality}
              onSpotlight={() => spotlight(peer.uid)}
            />
          ))}
        </ul>

        {peerList.length === 0 && (
          <div className="mx-3 mt-4 rounded-shape-large bg-surface-container-high p-5 text-center">
            <p className="text-title-small text-on-surface">Nobody else is here yet</p>
            <p className="mt-1 text-body-medium text-on-surface-variant">Tap the meeting code at the top to copy the invite link.</p>
          </div>
        )}
      </div>
    </div>
  )
}
