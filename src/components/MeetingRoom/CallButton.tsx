import type { ComponentProps, ReactElement } from 'react'
import { IconButton } from '@/components/expressive/icon-button'
import { Tooltip } from '@/components/expressive/tooltip'
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { cn } from '@/lib/utils'

type Tone = 'neutral' | 'active' | 'danger'

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-container-highest text-on-surface',
  // Toggled on: primary + rounded-square (Expressive selected shape).
  active: 'bg-primary text-on-primary rounded-shape-large',
  // Recording etc.
  danger: 'bg-error-container text-on-error-container rounded-shape-large',
}

/** Wraps any control in a tooltip on pointer devices (desktop); none on phones. */
export function WithTooltip({ label, children }: { label: string; children: ReactElement }) {
  const breakpoint = useBreakpoint()
  if (breakpoint === 'phone') return children
  return (
    <Tooltip content={label} side="top">
      {children}
    </Tooltip>
  )
}

/**
 * Round in-call icon button (48px+). `pressed` sets aria-pressed for toggles;
 * `tone` picks the colors; `badge` shows an unread count.
 */
export function CallButton({
  label,
  tone = 'neutral',
  pressed,
  badge,
  className,
  children,
  ...rest
}: Omit<ComponentProps<'button'>, 'aria-label'> & {
  label: string
  tone?: Tone
  pressed?: boolean
  badge?: number
}) {
  return (
    <WithTooltip label={label}>
      <IconButton
        {...rest}
        aria-label={label}
        aria-pressed={pressed}
        variant="filled"
        size="md"
        className={cn('relative active:rounded-shape-medium', TONES[tone], className)}
      >
        {children}
        {badge !== undefined && badge > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-pill bg-error px-1 text-label-small text-on-error ring-2 ring-stage"
            aria-label={`${badge} unread`}
          >
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </IconButton>
    </WithTooltip>
  )
}
