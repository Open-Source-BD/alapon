import type { Breakpoint } from './stageLayout'

// Phone < 640px wide, tablet 640–1023px, desktop ≥ 1024px — except a phone
// turned sideways (short and wide), which is still a phone: it gets the phone
// stage rules and a vertical control rail.
const COMPACT_HEIGHT = 500

export function isCompactLandscape(width: number, height: number): boolean {
  return width > height && height <= COMPACT_HEIGHT
}

export function classifyViewport(width: number, height: number): Breakpoint {
  if (isCompactLandscape(width, height)) return 'phone'
  if (width < 640) return 'phone'
  if (width < 1024) return 'tablet'
  return 'desktop'
}
