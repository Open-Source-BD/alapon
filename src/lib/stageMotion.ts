import type { StageLayout } from './stageLayout'

/** One stable, valid `view-transition-name` per person, so their tile can glide. */
export function tileTransitionName(uid: string): string {
  return 'tile-' + uid.replace(/[^A-Za-z0-9_-]/g, '_')
}

/** Changes whenever what the stage shows changes (who, where, which layout). */
export function layoutKey(l: StageLayout): string {
  switch (l.kind) {
    case 'solo':
      return `solo:${l.main}`
    case 'stack':
      return `stack:${l.tiles.join(',')}|pip:${l.pip}`
    case 'grid':
      return `grid${l.cols}:${l.tiles.join(',')}|pip:${l.pip ?? ''}`
    case 'spotlight':
      return `spot:${l.main}|${l.strip.join(',')}|pip:${l.pip ?? ''}`
  }
}

/**
 * Tile data for every uid on screen. Someone who just left is still shown for
 * one transition (so their tile can fade out) — use their last known data
 * until they're no longer displayed. Mutates `cache` to remember the latest.
 */
export function retainLeaving<T>(cache: Map<string, T>, live: Map<string, T>, shownUids: string[]): Map<string, T> {
  for (const [uid, data] of live) cache.set(uid, data)
  const shown = new Set(shownUids)
  for (const uid of [...cache.keys()]) if (!shown.has(uid) && !live.has(uid)) cache.delete(uid)
  const out = new Map<string, T>()
  for (const uid of shownUids) {
    const data = live.get(uid) ?? cache.get(uid)
    if (data !== undefined) out.set(uid, data)
  }
  return out
}

/**
 * Key for the docked chat/people panel's transition, or null when it shouldn't
 * use a page transition: below desktop the panel is a sheet that animates
 * itself, and a page-wide transition would freeze the videos on top of it.
 */
export function panelTransitionKey(
  breakpoint: 'phone' | 'tablet' | 'desktop',
  sideways: boolean,
  open: boolean,
  tab: 'chat' | 'people',
): string | null {
  if (breakpoint !== 'desktop' || sideways) return null
  return `${open}:${tab}`
}

/**
 * Whether stage changes (joins, leaves, pins) may use a page transition. Not
 * while a phone/tablet sheet covers the stage: named tiles are painted above
 * the page snapshot, so they'd flash over the open sheet.
 */
export function stageAnimates(breakpoint: 'phone' | 'tablet' | 'desktop', sideways: boolean, panelOpen: boolean): boolean {
  if (!panelOpen) return true
  return breakpoint === 'desktop' && !sideways
}
