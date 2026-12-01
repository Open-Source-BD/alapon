import type { ReactNode } from 'react'
import { EllipsisVertical, Palette } from 'lucide-react'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from '@/components/expressive/menu'
import { IconButton } from '@/components/expressive/icon-button'
import { useMeetingStore } from '@/store/meetingStore'
import { runViewTransition } from '@/lib/viewTransition'
import { isThemeName, THEME_LABELS, THEMES } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { WithTooltip } from './CallButton'

export interface MoreMenuItem {
  key: string
  label: string
  icon: ReactNode
  onSelect: () => void
  /** Second line, e.g. "Saves to your device". */
  supportingText?: string
  /** Right-aligned hint, e.g. an unread count. */
  trailing?: ReactNode
}

/**
 * The in-call overflow menu. Callers pass the actions that don't fit on the
 * bar at the current breakpoint; Appearance is always last.
 */
export function MoreMenu({
  items,
  badge,
  className,
}: {
  items: MoreMenuItem[]
  /** Unread count shown on the trigger (phone, when chat lives in here). */
  badge?: number
  className?: string
}) {
  const theme = useMeetingStore((s) => s.theme)
  const setTheme = useMeetingStore((s) => s.setTheme)

  return (
    <Menu>
      <WithTooltip label="More options">
        <MenuTrigger
          render={
            <IconButton
              aria-label={badge ? `More options, ${badge} unread messages` : 'More options'}
              variant="filled"
              size="md"
              className={cn('relative bg-surface-container-highest text-on-surface active:rounded-shape-medium', className)}
            />
          }
        >
          <EllipsisVertical aria-hidden />
          {badge !== undefined && badge > 0 && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-pill bg-error px-1 text-label-small text-on-error ring-2 ring-stage"
            >
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </MenuTrigger>
      </WithTooltip>
      <MenuContent side="top" align="end" sideOffset={8} className="min-w-64">
        {items.map((item) => (
          <MenuItem
            key={item.key}
            icon={item.icon}
            supportingText={item.supportingText}
            trailing={item.trailing}
            onClick={item.onSelect}
          >
            {item.label}
          </MenuItem>
        ))}
        {items.length > 0 && <MenuSeparator />}
        <MenuSubmenu>
          <MenuSubmenuTrigger icon={<Palette aria-hidden />}>Appearance</MenuSubmenuTrigger>
          <MenuContent>
            <MenuRadioGroup
              value={theme}
              onValueChange={(value) => {
                if (isThemeName(value)) runViewTransition(() => setTheme(value), { type: 'theme' })
              }}
            >
              {THEMES.map((name) => (
                <MenuRadioItem key={name} value={name}>
                  {THEME_LABELS[name]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </MenuSubmenu>
      </MenuContent>
    </Menu>
  )
}
