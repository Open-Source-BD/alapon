import { useEffect } from 'react'

interface Sentinel {
  release: () => Promise<void>
}
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } }

/**
 * Keeps the screen on while `active` (during a call), so phones don't dim and
 * lock mid-meeting. Browsers drop the lock when the tab is hidden, so it is
 * re-requested when the page becomes visible again. Unsupported browsers or a
 * refused request (low battery, policy) are silently ignored. On-device only.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    const wakeLock = (navigator as WakeLockNavigator).wakeLock
    if (!active || !wakeLock) return

    let sentinel: Sentinel | null = null
    let disposed = false

    const acquire = () => {
      wakeLock
        .request('screen')
        .then((s) => {
          if (disposed) void s.release().catch(() => {})
          else sentinel = s
        })
        .catch(() => {})
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') acquire()
    }

    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release().catch(() => {})
      sentinel = null
    }
  }, [active])
}
