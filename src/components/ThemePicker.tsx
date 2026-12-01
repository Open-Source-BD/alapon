import { Flame, Moon, Sun } from 'lucide-react'
import { ConnectedButton, ConnectedButtonGroup } from '@/components/expressive/button-group'
import { useMeetingStore } from '@/store/meetingStore'
import { runViewTransition } from '@/lib/viewTransition'
import { isThemeName, THEME_LABELS, THEMES, type ThemeName } from '@/lib/theme'
import { cn } from '@/lib/utils'

const ICONS: Record<ThemeName, typeof Moon> = { night: Moon, daylight: Sun, warm: Flame }

/** Three-way appearance switch. Choice is saved in this browser only. */
export function ThemePicker({ size = 'md', className }: { size?: 'sm' | 'md'; className?: string }) {
  const theme = useMeetingStore((s) => s.theme)
  const setTheme = useMeetingStore((s) => s.setTheme)

  return (
    <ConnectedButtonGroup
      aria-label="Appearance"
      size="sm"
      fill={size === 'md'}
      value={[theme]}
      onValueChange={(value) => {
        const next = value[0]
        if (isThemeName(next)) runViewTransition(() => setTheme(next), { type: 'theme' })
      }}
      className={className}
    >
      {THEMES.map((name) => {
        const Icon = ICONS[name]
        return (
          <ConnectedButton
            key={name}
            value={name}
            aria-label={`${THEME_LABELS[name]} appearance`}
            icon={<Icon aria-hidden />}
            className={cn('h-11', size === 'sm' && 'px-3')}
          >
            {THEME_LABELS[name]}
          </ConnectedButton>
        )
      })}
    </ConnectedButtonGroup>
  )
}
