import { flushSync } from 'react-dom'
import type { Phase } from '@/store/meetingStore'

// Calm motion: the browser's View Transitions animate between two DOM states.
// Timing lives in src/styles/motion.css (Expressive's `standard` scheme).
// Everything here degrades to "apply the update now" — never to an error.

export type TransitionType = 'screen' | 'layout' | 'panel' | 'theme'

interface ViewTransitionLike {
  ready?: Promise<unknown>
  finished?: Promise<unknown>
  updateCallbackDone?: Promise<unknown>
}
type StartViewTransition = (arg: unknown) => ViewTransitionLike

export function shouldAnimate({ supported, reducedMotion }: { supported: boolean; reducedMotion: boolean }): boolean {
  return supported && !reducedMotion
}

function prefersReducedMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

const quiet = (t: ViewTransitionLike | undefined) => {
  // A skipped transition rejects these; the DOM update still happened.
  t?.ready?.catch(() => {})
  t?.finished?.catch(() => {})
  t?.updateCallbackDone?.catch(() => {})
}

/**
 * Apply `update` (a React state change) inside a View Transition when the
 * browser supports it and the person hasn't asked for reduced motion.
 * `flushSync` makes React commit inside the callback so the browser captures
 * the new state.
 */
export function runViewTransition(
  update: () => void,
  { type, doc = globalThis.document }: { type?: TransitionType; doc?: Document } = {},
): void {
  const start = (doc as unknown as { startViewTransition?: StartViewTransition } | undefined)?.startViewTransition
  if (!doc || !shouldAnimate({ supported: typeof start === 'function', reducedMotion: prefersReducedMotion() })) {
    update()
    return
  }
  const run = () => flushSync(update)
  const begin = start!.bind(doc)
  let applied = false
  const once = () => {
    if (!applied) {
      applied = true
      run()
    }
  }
  try {
    // Chrome 125+/Safari 18.2+ accept { update, types }; older versions only a callback.
    quiet(begin(type ? { update: once, types: [type] } : once))
  } catch {
    try {
      quiet(begin(once))
    } catch {
      once()
    }
  }
}

/** Which screen a phase shows — joining doesn't change the screen, so it doesn't animate. */
export function screenOf(phase: Phase): 'lobby' | 'call' | 'left' {
  if (phase === 'inmeeting') return 'call'
  if (phase === 'left') return 'left'
  return 'lobby'
}
