// User-selectable appearance. The choice lives only in this browser
// (localStorage) — never sent anywhere. index.html applies it before first
// paint with an inline copy of readStoredTheme's logic; keep the two in sync.

export type ThemeName = 'night' | 'daylight' | 'warm'

export const THEMES: readonly ThemeName[] = ['night', 'daylight', 'warm']
export const DEFAULT_THEME: ThemeName = 'night'
export const THEME_STORAGE_KEY = 'alapon-theme'

export const THEME_LABELS: Record<ThemeName, string> = {
  night: 'Night',
  daylight: 'Daylight',
  warm: 'Warm',
}

// Browser chrome color (mobile address bar) per theme — matches the stage.
const THEME_COLOR: Record<ThemeName, string> = {
  night: '#0e1415',
  daylight: '#111318',
  warm: '#1a1110',
}

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

// Reading window.localStorage itself can throw (storage blocked), so it's only
// ever touched inside a try.
export function readStoredTheme(storage?: Pick<Storage, 'getItem'>): ThemeName {
  try {
    const value = (storage ?? globalThis.localStorage)?.getItem(THEME_STORAGE_KEY)
    return isThemeName(value) ? value : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function applyTheme(
  theme: ThemeName,
  root: HTMLElement = document.documentElement,
  storage?: Pick<Storage, 'setItem'>,
): void {
  root.dataset.theme = theme
  const meta = root.ownerDocument?.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', THEME_COLOR[theme])
  try {
    ;(storage ?? globalThis.localStorage)?.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Private mode / quota — the theme still applies for this session.
  }
}
