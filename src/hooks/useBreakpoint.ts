import { useSyncExternalStore } from 'react'
import type { Breakpoint } from '@/lib/stageLayout'
import { classifyViewport, isCompactLandscape } from '@/lib/viewport'

export type { Breakpoint }

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  window.addEventListener('orientationchange', onChange)
  return () => {
    window.removeEventListener('resize', onChange)
    window.removeEventListener('orientationchange', onChange)
  }
}

/** 'phone' | 'tablet' | 'desktop' — a sideways phone counts as 'phone'. */
export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(
    subscribe,
    () => classifyViewport(window.innerWidth, window.innerHeight),
    () => 'desktop',
  )
}

/** True for a phone held sideways: controls move to a vertical rail. */
export function useCompactLandscape(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isCompactLandscape(window.innerWidth, window.innerHeight),
    () => false,
  )
}
