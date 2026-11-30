import { Avatar, type AvatarProps } from '@/components/expressive/avatar'
import { useMeetingStore } from '@/store/meetingStore'

const COLORS = ['primary', 'secondary', 'tertiary'] as const

/** Stable color per person so the same name keeps the same avatar color. */
function colorFor(seed: string): (typeof COLORS)[number] {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return COLORS[Math.abs(h) % COLORS.length]
}

/**
 * A participant's initials avatar. Warm theme uses the scalloped cookie shape
 * for everyone; Night/Daylight use circles. `self` is always a cookie so you
 * can spot yourself at a glance.
 */
export function PersonAvatar({
  name,
  seed,
  self = false,
  ...props
}: { name: string; seed?: string; self?: boolean } & Omit<AvatarProps, 'alt' | 'shape' | 'color'>) {
  const theme = useMeetingStore((s) => s.theme)
  const shape = self || theme === 'warm' ? 'cookie-9' : 'circle'
  return <Avatar alt={name || 'Guest'} shape={shape} color={colorFor(seed ?? name)} {...props} />
}
