// Decides what the video stage shows. Pure, so it's tested without React.
//
// Tablet/desktop keep the original rules:
//   pin / presenter (unless layout 'grid') → spotlight, everyone else in a strip
//   1 other person (auto)                  → they fill the stage, you're a PiP
//   alone (auto)                           → you fill the stage
//   otherwise                              → gallery grid including you
// Phones always keep you as a corner PiP so others get the narrow screen:
//   1–3 others → one column; 4 → 2×2; pin/presenter → spotlight + strip.

export type Breakpoint = 'phone' | 'tablet' | 'desktop'

export interface StageInput {
  breakpoint: Breakpoint
  selfUid: string
  peerUids: string[]
  pinnedUid: string | null
  presentingUid: string | null
  layout: 'auto' | 'grid'
}

export type StageLayout =
  | { kind: 'solo'; main: string }
  | { kind: 'stack'; tiles: string[]; pip: string }
  | { kind: 'grid'; tiles: string[]; pip: string | null; cols: number }
  | { kind: 'spotlight'; main: string; strip: string[]; pip: string | null }

function desktopCols(n: number): number {
  if (n <= 1) return 1
  if (n <= 4) return 2
  return 3
}

export function computeStageLayout({
  breakpoint,
  selfUid,
  peerUids,
  pinnedUid,
  presentingUid,
  layout,
}: StageInput): StageLayout {
  const everyone = [selfUid, ...peerUids]
  const requested = pinnedUid ?? presentingUid
  const spotlight = layout !== 'grid' && requested && everyone.includes(requested) ? requested : null

  if (breakpoint !== 'phone') {
    if (spotlight) {
      return { kind: 'spotlight', main: spotlight, strip: everyone.filter((u) => u !== spotlight), pip: null }
    }
    if (layout !== 'grid' && peerUids.length === 0) return { kind: 'solo', main: selfUid }
    if (layout !== 'grid' && peerUids.length === 1) {
      return { kind: 'spotlight', main: peerUids[0], strip: [], pip: selfUid }
    }
    return { kind: 'grid', tiles: everyone, pip: null, cols: desktopCols(everyone.length) }
  }

  // Phone
  if (peerUids.length === 0) return { kind: 'solo', main: selfUid }
  if (spotlight) {
    const isSelf = spotlight === selfUid
    return {
      kind: 'spotlight',
      main: spotlight,
      strip: peerUids.filter((u) => u !== spotlight),
      pip: isSelf ? null : selfUid,
    }
  }
  if (layout === 'grid' || peerUids.length >= 4) {
    return { kind: 'grid', tiles: peerUids, pip: selfUid, cols: peerUids.length === 1 ? 1 : 2 }
  }
  return { kind: 'stack', tiles: peerUids, pip: selfUid }
}
