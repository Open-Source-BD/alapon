import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { IconButton } from '@/components/expressive/icon-button'
import { cn } from '@/lib/utils'

/**
 * Mic / camera toggle. "On" is the primary color and "off" the error
 * container; both use the rounded-square (toggled) shape, morphing back to a
 * circle while pressed. `aria-pressed` = the device is OFF (muted / camera off),
 * matching the app's existing semantics.
 */
export function MediaToggle({
  on,
  onToggle,
  icon: Icon,
  offIcon: OffIcon,
  labelOn,
  labelOff,
  size = 'md',
  className,
  ...rest
}: Omit<ComponentProps<'button'>, 'onToggle'> & {
  on: boolean
  onToggle: () => void
  icon: LucideIcon
  offIcon: LucideIcon
  /** Label while ON — describes the action (e.g. "Mute microphone (Ctrl+D)"). */
  labelOn: string
  /** Label while OFF (e.g. "Unmute microphone (Ctrl+D)"). */
  labelOff: string
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <IconButton
      {...rest}
      variant="filled"
      size={size}
      onClick={onToggle}
      aria-pressed={!on}
      aria-label={on ? labelOn : labelOff}
      className={cn(
        size === 'md' ? 'rounded-shape-large' : 'rounded-shape-medium',
        'active:rounded-pill',
        on ? 'bg-primary text-on-primary' : 'bg-error-container text-on-error-container',
        className,
      )}
    >
      {on ? <Icon aria-hidden /> : <OffIcon aria-hidden />}
    </IconButton>
  )
}
