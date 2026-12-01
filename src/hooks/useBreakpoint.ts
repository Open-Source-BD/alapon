import { useSyncExternalStore } from 'react'

import type { Breakpoint } from '@/lib/stageLayout'
export type { Breakpoint }

// Phone < 640px, tablet 640–1023px, desktop ≥ 1024px (matches Tailwind sm/lg).
const TABLET = '(min-width: 640px)'
const DESKTOP = '(min-width: 1024px)'

function read(): Breakpoint {
  if (typeof window === 'undefined' || !window.matchMedia) return 'desktop'
  if (window.matchMedia(DESKTOP).matches) return 'desktop'
  if (window.matchMedia(TABLET).matches) return 'tablet'
  return 'phone'
}

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(TABLET), window.matchMedia(DESKTOP)]
  queries.forEach((q) => q.addEventListener('change', onChange))
  return () => queries.forEach((q) => q.removeEventListener('change', onChange))
}

export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(subscribe, read, () => 'desktop')
}
