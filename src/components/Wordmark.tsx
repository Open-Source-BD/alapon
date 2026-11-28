import { cn } from '@/lib/utils'

// Alapon wordmark: a cobalt speech bubble ("alapon" = conversation) next to the
// name set in Figtree.
export function Wordmark({ className, tone = 'ink' }: { className?: string; tone?: 'ink' | 'white' }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <path
          d="M10 1.5a8.5 8.5 0 0 0-7.4 12.7L1.5 18.5l4.4-1.1A8.5 8.5 0 1 0 10 1.5Z"
          fill="var(--color-primary)"
        />
        <circle cx="6.5" cy="10" r="1.3" fill="#fff" />
        <circle cx="10" cy="10" r="1.3" fill="#fff" />
        <circle cx="13.5" cy="10" r="1.3" fill="#fff" />
      </svg>
      <span className={cn('text-xl font-semibold tracking-[-0.02em]', tone === 'ink' ? 'text-ink' : 'text-white')}>
        Alapon
      </span>
    </span>
  )
}
