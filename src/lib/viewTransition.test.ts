import { describe, expect, it, vi } from 'vitest'
import { runViewTransition, screenOf, shouldAnimate } from './viewTransition'

const settled = () => ({
  ready: Promise.resolve(),
  finished: Promise.resolve(),
  updateCallbackDone: Promise.resolve(),
  skipTransition: () => {},
})

describe('shouldAnimate', () => {
  it('animates when supported and motion is allowed', () => {
    expect(shouldAnimate({ supported: true, reducedMotion: false })).toBe(true)
  })
  it('does not animate with reduced motion', () => {
    expect(shouldAnimate({ supported: true, reducedMotion: true })).toBe(false)
  })
  it('does not animate without browser support', () => {
    expect(shouldAnimate({ supported: false, reducedMotion: false })).toBe(false)
  })
})

describe('runViewTransition', () => {
  it('applies the update right away when the browser has no View Transitions', () => {
    const update = vi.fn()
    runViewTransition(update, { doc: {} as Document })
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('runs the update inside a transition and tags its type', () => {
    const update = vi.fn()
    let types: string[] | undefined
    const doc = {
      startViewTransition: vi.fn((arg: { update: () => void; types?: string[] }) => {
        types = arg.types
        arg.update()
        return settled()
      }),
    } as unknown as Document
    runViewTransition(update, { type: 'layout', doc })
    expect(update).toHaveBeenCalledTimes(1)
    expect(types).toEqual(['layout'])
  })

  it('falls back to the callback form on browsers without transition types', () => {
    const update = vi.fn()
    const doc = {
      startViewTransition: vi.fn((arg: unknown) => {
        if (typeof arg !== 'function') throw new TypeError('expected a function')
        ;(arg as () => void)()
        return settled()
      }),
    } as unknown as Document
    runViewTransition(update, { type: 'panel', doc })
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('applies the update even if the transition is skipped', async () => {
    const update = vi.fn()
    const doc = {
      startViewTransition: vi.fn((arg: { update: () => void } | (() => void)) => {
        ;(typeof arg === 'function' ? arg : arg.update)()
        const skipped = () => Promise.reject(new DOMException('Skipped', 'AbortError'))
        return { ready: skipped(), finished: skipped(), updateCallbackDone: Promise.resolve(), skipTransition: () => {} }
      }),
    } as unknown as Document
    runViewTransition(update, { doc })
    await new Promise((r) => setTimeout(r, 0))
    expect(update).toHaveBeenCalledTimes(1)
  })
})

describe('screenOf', () => {
  it('treats the lobby states as one screen', () => {
    expect(screenOf('idle')).toBe('lobby')
    expect(screenOf('prejoin')).toBe('lobby')
    expect(screenOf('joining')).toBe('lobby')
  })
  it('maps the call and the post-call screen', () => {
    expect(screenOf('inmeeting')).toBe('call')
    expect(screenOf('left')).toBe('left')
  })
})
