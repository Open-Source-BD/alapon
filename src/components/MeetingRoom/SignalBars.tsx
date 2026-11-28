import { type ConnectionQuality } from '@/store/meetingStore'
import { cn } from '@/lib/utils'

// Three-bar signal-strength indicator driven by connection quality.
// good = 3 green bars, fair = 2 amber, poor = 1 red.
export function SignalBars({
  quality,
  className,
  onDark = true,
}: {
  quality: ConnectionQuality
  className?: string
  /** true over video, false on light panels */
  onDark?: boolean
}) {
  const level = quality === 'good' ? 3 : quality === 'fair' ? 2 : 1
  const color =
    quality === 'good' ? 'bg-success' : quality === 'fair' ? 'bg-warning' : 'bg-critical'

  return (
    <div
      className={cn('flex items-end gap-0.5', className)}
      title={`Connection: ${quality}`}
      aria-label={`Connection quality: ${quality}`}
      role="img"
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn('w-1 rounded-sm', i < level ? color : onDark ? 'bg-white/25' : 'bg-hairline')}
          style={{ height: `${(i + 1) * 4}px` }}
        />
      ))}
    </div>
  )
}
