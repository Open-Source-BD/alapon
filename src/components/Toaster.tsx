import { useEffect } from 'react'
import { CircleCheck, Info, CircleAlert, X } from 'lucide-react'
import { useMeetingStore, type Toast } from '@/store/meetingStore'
import { iconButton } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ICONS = {
  success: CircleCheck,
  info: Info,
  error: CircleAlert,
} as const

const ICON_COLOR = {
  success: 'text-success',
  info: 'text-primary',
  error: 'text-critical',
} as const

function ToastRow({ toast }: { toast: Toast }) {
  const removeToast = useMeetingStore((s) => s.removeToast)
  const Icon = ICONS[toast.type]

  // Auto-dismiss. Errors linger a little longer than success/info.
  useEffect(() => {
    const ms = toast.type === 'error' ? 5000 : 3000
    const id = setTimeout(() => removeToast(toast.id), ms)
    return () => clearTimeout(id)
  }, [toast.id, toast.type, removeToast])

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex items-center gap-3 rounded-full border border-hairline-soft bg-canvas py-1.5 pl-4 pr-1.5 text-sm font-medium text-ink shadow-float"
    >
      <Icon className={cn('h-5 w-5 shrink-0', ICON_COLOR[toast.type])} aria-hidden />
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => removeToast(toast.id)}
        aria-label="Dismiss notification"
        className={iconButton({ tone: 'plain', size: 'sm' })}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useMeetingStore((s) => s.toasts)

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed left-1/2 top-20 z-50 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2"
    >
      {toasts.map((toast) => (
        <ToastRow key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
