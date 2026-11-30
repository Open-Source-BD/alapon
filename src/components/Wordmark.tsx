import { cn } from '@/lib/utils'

// Alapon wordmark: a speech bubble ("alapon" = conversation) in the theme's
// primary color, next to the name. `tone="stage"` is for the always-dark stage.
export function Wordmark({ className, tone = 'surface' }: { className?: string; tone?: 'surface' | 'stage' }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 20 20" className="size-6" aria-hidden>
        <path
          d="M10 1.5a8.5 8.5 0 0 0-7.4 12.7L1.5 18.5l4.4-1.1A8.5 8.5 0 1 0 10 1.5Z"
          className={tone === 'stage' ? 'fill-stage-ring' : 'fill-primary'}
        />
        {[6.5, 10, 13.5].map((cx) => (
          <circle key={cx} cx={cx} cy="10" r="1.3" className={tone === 'stage' ? 'fill-stage' : 'fill-on-primary'} />
        ))}
      </svg>
      <span
        className={cn(
          'text-title-large font-bold tracking-[-0.03em]',
          tone === 'stage' ? 'text-on-stage' : 'text-on-surface',
        )}
      >
        Alapon
      </span>
    </span>
  )
}
