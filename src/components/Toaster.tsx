import { useEffect, type ReactNode } from 'react'
import { useMeetingStore } from '@/store/meetingStore'
import { ToastProvider, useToast } from '@/components/expressive/toast'
import { useBreakpoint } from '@/hooks/useBreakpoint'

/**
 * App-wide toast host (Expressive toasts). Sits above the in-call control bar:
 * bottom-center on phones, bottom-left on larger screens.
 */
export function ToastHost({ children }: { children: ReactNode }) {
  const breakpoint = useBreakpoint()
  return (
    <ToastProvider
      position={breakpoint === 'phone' ? 'bottom-center' : 'bottom-left'}
      limit={3}
      timeout={3500}
      className="bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:bottom-28"
    >
      {children}
    </ToastProvider>
  )
}

/**
 * Bridges the store's addToast(message, type) API to Expressive toasts, so
 * existing callers don't change. Each store toast is shown once, then removed
 * from the store (Expressive owns timing and dismissal from there).
 */
export function Toaster() {
  const toasts = useMeetingStore((s) => s.toasts)
  const removeToast = useMeetingStore((s) => s.removeToast)
  const toast = useToast()

  useEffect(() => {
    for (const t of toasts) {
      toast.show({ title: t.message, type: t.type, timeout: t.type === 'error' ? 6000 : 3500 })
      removeToast(t.id)
    }
  }, [toasts, toast, removeToast])

  return null
}
