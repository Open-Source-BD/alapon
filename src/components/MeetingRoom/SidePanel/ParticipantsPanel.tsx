import { Mic, MicOff, Video, VideoOff, X, Hand, Pin } from 'lucide-react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { SignalBars } from '../SignalBars'
import { iconButton } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function initialsOf(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase() || '?'
  )
}

const STATE_LABEL: Partial<Record<RTCPeerConnectionState, string>> = {
  new: 'Connecting…',
  connecting: 'Connecting…',
  disconnected: 'Reconnecting…',
  failed: 'Connection lost',
  closed: 'Left',
}

interface RowProps {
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
          'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
          isPinned ? 'bg-primary-tint' : 'hover:bg-cloud'
        )}
      >
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
            isSelf ? 'bg-primary text-white' : 'bg-cloud text-ink'
          )}
          aria-hidden
        >
          {initialsOf(name)}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-bold text-ink">{name}</span>
            {isSelf && <span className="shrink-0 text-sm text-steel">(you)</span>}
            {isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Pinned" />}
          </span>
          {status && (
            <span
              className={cn(
                'block text-xs',
                connectionState === 'failed' ? 'text-critical' : 'text-steel'
              )}
            >
              {status}
            </span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2.5">
          {quality && quality !== 'good' && <SignalBars quality={quality} onDark={false} />}
          {isHandRaised && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-warning text-ink" title="Hand raised">
              <Hand className="h-3.5 w-3.5" aria-label="Hand raised" />
            </span>
          )}
          {isAudioMuted ? (
            <MicOff className="h-4 w-4 text-critical" aria-label="Muted" />
          ) : (
            <Mic className="h-4 w-4 text-steel" aria-label="Mic on" />
          )}
          {isVideoOff ? (
            <VideoOff className="h-4 w-4 text-critical" aria-label="Camera off" />
          ) : (
            <Video className="h-4 w-4 text-steel" aria-label="Camera on" />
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
  const toggleParticipants = useMeetingStore((s) => s.toggleParticipants)
  const localUid = useMeetingStore((s) => s.localUid)
  const pinnedUid = useMeetingStore((s) => s.pinnedUid)
  const setPinned = useMeetingStore((s) => s.setPinned)

  // Tap a row to spotlight that person (toggle).
  const spotlight = (uid: string) => setPinned(pinnedUid === uid ? null : uid)
  const peerList = Object.values(peers)

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-canvas">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-hairline-soft px-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
          People
          <span className="rounded-full bg-cloud px-2 py-0.5 text-xs font-bold tabular-nums text-charcoal">
            {1 + peerList.length}
          </span>
        </h2>
        <button
          onClick={toggleParticipants}
          aria-label="Close people panel"
          className={iconButton({ tone: 'plain', size: 'md' })}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <p className="px-3 pb-1 pt-2 text-xs text-steel">Select someone to spotlight them for you.</p>
        <ul className="space-y-0.5">
          <PersonRow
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
          <div className="mx-3 mt-4 rounded-2xl bg-cloud p-5 text-center">
            <p className="text-sm font-bold text-ink">Nobody else is here yet</p>
            <p className="mt-1 text-sm text-steel">Use Invite at the top to copy the meeting link.</p>
          </div>
        )}
      </div>
    </div>
  )
}
