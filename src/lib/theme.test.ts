import { describe, expect, it, vi } from 'vitest'
import { applyTheme, readStoredTheme, THEME_STORAGE_KEY } from './theme'

const store = (value: string | null) => ({ getItem: vi.fn(() => value) })

describe('readStoredTheme', () => {
  it('defaults to night when nothing is stored', () => {
    expect(readStoredTheme(store(null))).toBe('night')
  })
  it('defaults to night for an unknown value', () => {
    expect(readStoredTheme(store('neon'))).toBe('night')
  })
  it('defaults to night when storage throws', () => {
    const throwing = { getItem: () => { throw new Error('denied') } }
    expect(readStoredTheme(throwing)).toBe('night')
  })
  it('returns a stored valid theme', () => {
    expect(readStoredTheme(store('warm'))).toBe('warm')
  })
})

describe('applyTheme', () => {
  it('sets the attribute and persists the choice', () => {
    const el = document.createElement('html')
    const storage = { setItem: vi.fn() }
    applyTheme('daylight', el, storage)
    expect(el.dataset.theme).toBe('daylight')
    expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'daylight')
  })
  it('still sets the attribute when storage throws', () => {
    const el = document.createElement('html')
    const storage = { setItem: () => { throw new Error('quota') } }
    expect(() => applyTheme('warm', el, storage)).not.toThrow()
    expect(el.dataset.theme).toBe('warm')
  })
})
