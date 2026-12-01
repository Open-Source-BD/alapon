import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { runViewTransition, type TransitionType } from '@/lib/viewTransition'

/**
 * Returns the value to *display*. While `key(value)` is unchanged the live
 * value passes straight through (so contents stay fresh). When the key
 * changes, the displayed value is swapped inside a View Transition, so the
 * change animates. Several store updates in one tick render once, so they
 * become one transition. `enabled=false` swaps without animating.
 */
export function useTransitionedValue<T>(
  value: T,
  key: (v: T) => string,
  type: TransitionType,
  enabled = true,
): T {
  const [shown, setShown] = useState(value)
  const latest = useRef(value)
  useLayoutEffect(() => {
    latest.current = value
  })

  const nextKey = key(value)
  const shownKey = key(shown)

  useEffect(() => {
    if (nextKey === shownKey) return
    const apply = () => setShown(latest.current)
    if (enabled) runViewTransition(apply, { type })
    else apply()
  }, [nextKey, shownKey, enabled, type])

  return nextKey === shownKey ? value : shown
}
