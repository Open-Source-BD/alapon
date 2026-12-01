import type { ReactNode } from 'react'
import { useMeetingStore, type ConnectionQuality } from '@/store/meetingStore'
import { useBreakpoint, useCompactLandscape } from '@/hooks/useBreakpoint'
import { computeStageLayout } from '@/lib/stageLayout'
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

  const tile = (t: TileData, opts: { compact?: boolean; pinnable?: boolean } = {}) => (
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
    />
  )

  const byUid = new Map(allTiles.map((t) => [t.uid, t]))
  const render = (uid: string, opts: { compact?: boolean; pinnable?: boolean } = {}) => {
    const t = byUid.get(uid)
    return t ? tile(t, opts) : null
  }

  const stage = computeStageLayout({
    breakpoint,
    selfUid: localUid,
    peerUids: peerData.map((p) => p.uid),
    pinnedUid,
    presentingUid,
    layout,
  })

  // Self-view in the corner: portrait on phones, landscape elsewhere.
  const pip = (uid: string | null) =>
    uid && (
      <div
        className={cn(
          'absolute bottom-3 right-3 z-10 overflow-hidden rounded-shape-large shadow-elevation-3 ring-2 ring-stage',
          sideways ? 'h-24 w-36' : isPhone ? 'h-32 w-24' : 'h-28 w-48 lg:h-32 lg:w-56',
        )}
      >
        {render(uid, { compact: true })}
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
