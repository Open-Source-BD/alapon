import { useState, type ReactNode } from 'react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { useBreakpoint, useCompactLandscape } from '@/hooks/useBreakpoint'
import { computeStageLayout, type StageLayout } from '@/lib/stageLayout'
import { layoutKey, retainLeaving, stageAnimates } from '@/lib/stageMotion'
import { useTransitionedValue } from '@/hooks/useTransitionedValue'
import { cn } from '@/lib/utils'
import { VideoTile } from './VideoTile'

interface TileData {
  uid: string
  name: string
  stream: MediaStream | null
  isLocal: boolean
  isAudioMuted: boolean
  isVideoOff: boolean
  isHandRaised: boolean
  connectionState: RTCPeerConnectionState | null
  quality?: ConnectionQuality
}

// Which tiles go where is decided by computeStageLayout (src/lib/stageLayout.ts).
function uidsOf(l: StageLayout): string[] {
  switch (l.kind) {
    case 'solo':
      return [l.main]
    case 'stack':
      return [...l.tiles, l.pip]
    case 'grid':
      return l.pip ? [...l.tiles, l.pip] : l.tiles
    case 'spotlight':
      return [l.main, ...l.strip, ...(l.pip ? [l.pip] : [])]
  }
}

export function VideoGrid() {
  const localUid = useMeetingStore((s) => s.localUid)
  const localName = useMeetingStore((s) => s.localName)
  const localStream = useMeetingStore((s) => s.localStream)
  const isVideoOff = useMeetingStore((s) => s.isVideoOff)
  const isAudioMuted = useMeetingStore((s) => s.isAudioMuted)
  const isHandRaised = useMeetingStore((s) => s.isHandRaised)
  const peers = useMeetingStore((s) => s.peers)
  const activeSpeakerUid = useMeetingStore((s) => s.activeSpeakerUid)
  const pinnedUid = useMeetingStore((s) => s.pinnedUid)
  const presentingUid = useMeetingStore((s) => s.presentingUid)
  const layout = useMeetingStore((s) => s.layout)
  const breakpoint = useBreakpoint()
  const isPhone = breakpoint === 'phone'
  // Sideways phone: stacked tiles go side by side so each stays a usable size.
  const sideways = useCompactLandscape()

  const localData: TileData = {
    uid: localUid,
    name: localName || 'You',
    stream: localStream,
    isLocal: true,
    isAudioMuted,
    isVideoOff,
    isHandRaised,
    connectionState: null,
  }
  const peerData: TileData[] = Object.values(peers).map((p) => ({
    uid: p.uid,
    name: p.name,
    stream: p.stream,
    isLocal: false,
    isAudioMuted: p.isAudioMuted,
    isVideoOff: p.isVideoOff,
    isHandRaised: p.isHandRaised,
    connectionState: p.connectionState,
    quality: p.quality,
  }))
  const allTiles = [localData, ...peerData]

  const tile = (t: TileData, opts: { compact?: boolean; pinnable?: boolean; elevated?: boolean } = {}) => (
    <VideoTile
      key={t.uid}
      uid={t.uid}
      name={t.name}
      stream={t.stream}
      isLocal={t.isLocal}
      isAudioMuted={t.isAudioMuted}
      isVideoOff={t.isVideoOff}
      isHandRaised={t.isHandRaised}
      isActiveSpeaker={activeSpeakerUid === t.uid}
      connectionState={t.connectionState}
      quality={t.quality}
      isScreen={presentingUid === t.uid}
      compact={opts.compact}
      pinnable={opts.pinnable}
      elevated={opts.elevated}
    />
  )

  const liveStage = computeStageLayout({
    breakpoint,
    selfUid: localUid,
    peerUids: peerData.map((p) => p.uid),
    pinnedUid,
    presentingUid,
    layout,
  })
  // People joining/leaving, pins and layout switches animate: the stage shows a
  // transitioned copy of the layout (one frame behind the store), and someone
  // who just left keeps their last tile data so they can fade out.
  const panelOpen = useMeetingStore((s) => s.isChatOpen || s.isParticipantsOpen)
  const stage = useTransitionedValue(liveStage, layoutKey, 'layout', stageAnimates(breakpoint, sideways, panelOpen))
  // Last-known tile data for people who just left, so their tile can fade out.
  // Kept in state (one stable Map for the component's life) rather than a ref:
  // the project's lint rules forbid reading refs during render, and this cache
  // is read while rendering. retainLeaving is idempotent, so a discarded
  // concurrent/StrictMode render can't corrupt it.
  const [leavingCache] = useState(() => new Map<string, TileData>())
  const byUid = retainLeaving(leavingCache, new Map(allTiles.map((t) => [t.uid, t])), uidsOf(stage))
  const render = (uid: string, opts: { compact?: boolean; pinnable?: boolean; elevated?: boolean } = {}) => {
    const t = byUid.get(uid)
    return t ? tile(t, opts) : null
  }


  // Self-view in the corner: portrait on phones, landscape elsewhere.
  const pip = (uid: string | null) =>
    uid && (
      <div
        className={cn(
          // Ring + shadow live on the tile itself so they travel with it in a glide.
          'absolute bottom-3 right-3 z-10',
          sideways ? 'h-24 w-36' : isPhone ? 'h-32 w-24' : 'h-28 w-48 lg:h-32 lg:w-56',
        )}
      >
        {render(uid, { compact: true, elevated: true })}
      </div>
    )

  const frame = (children: ReactNode) => <div className="relative min-h-0 min-w-0 flex-1 p-1.5 sm:p-2">{children}</div>

  switch (stage.kind) {
    case 'solo':
      return frame(render(stage.main))

    case 'stack':
      return frame(
        <div className={cn('relative flex h-full gap-2', sideways ? 'flex-row' : 'flex-col')}>
          {stage.tiles.map((uid) => (
            <div key={uid} className="min-h-0 min-w-0 flex-1">
              {render(uid, { pinnable: true })}
            </div>
          ))}
          {pip(stage.pip)}
        </div>,
      )

    case 'grid':
      return frame(
        <div className="relative h-full">
          <div
            className="grid h-full gap-2"
            style={{
              gridTemplateColumns: `repeat(${stage.cols}, minmax(0, 1fr))`,
              gridAutoRows: 'minmax(0, 1fr)',
            }}
          >
            {stage.tiles.map((uid) => (
              <div key={uid} className="min-h-0">
                {render(uid, { pinnable: true })}
              </div>
            ))}
          </div>
          {pip(stage.pip)}
        </div>,
      )

    case 'spotlight':
      return frame(
        <div className="flex h-full flex-col gap-2">
          <div className="relative min-h-0 flex-1">
            {render(stage.main, { pinnable: true })}
            {pip(stage.pip)}
          </div>
          {stage.strip.length > 0 && (
            <div className="flex h-24 shrink-0 gap-2 overflow-x-auto sm:h-28" aria-label="Other participants">
              {stage.strip.map((uid) => (
                <div key={uid} className="aspect-[4/3] h-full shrink-0">
                  {render(uid, { compact: true, pinnable: true })}
                </div>
              ))}
            </div>
          )}
        </div>,
      )
  }
}
