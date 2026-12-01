import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useTransitionedValue } from './useTransitionedValue'

// A transition's update stays "in progress" for two ticks (so follow-up React
// effects join it); let that window pass between tests.
afterEach(async () => {
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
})


type Doc = { startViewTransition?: unknown }
let starts: ReturnType<typeof vi.fn>

beforeEach(() => {
  starts = vi.fn((arg: { update: () => void } | (() => void)) => {
    // Real browsers run the update after capturing the old state (async).
    queueMicrotask(() => (typeof arg === 'function' ? arg : arg.update)())
    return { ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() }
  })
  ;(document as unknown as Doc).startViewTransition = starts
})
afterEach(() => {
  delete (document as unknown as Doc).startViewTransition
})

const byKey = (v: { k: string }) => v.k

describe('useTransitionedValue', () => {
  it('shows the first value without a transition', () => {
    const { result } = renderHook(() => useTransitionedValue({ k: 'a' }, byKey, 'layout'))
    expect(result.current.k).toBe('a')
    expect(starts).not.toHaveBeenCalled()
  })

  it('passes through a new object with the same key, no transition', () => {
    const { result, rerender } = renderHook(({ v }) => useTransitionedValue(v, byKey, 'layout'), {
      initialProps: { v: { k: 'a', n: 1 } },
    })
    rerender({ v: { k: 'a', n: 2 } })
    expect(result.current).toEqual({ k: 'a', n: 2 })
    expect(starts).not.toHaveBeenCalled()
  })

  it('animates a key change once and then shows the new value', async () => {
    const { result, rerender } = renderHook(({ v }) => useTransitionedValue(v, byKey, 'layout'), {
      initialProps: { v: { k: 'a' } },
    })
    await act(async () => rerender({ v: { k: 'b' } }))
    expect(starts).toHaveBeenCalledTimes(1)
    expect(result.current.k).toBe('b')
  })

  it('coalesces several changes in one render into one transition', async () => {
    const { result, rerender } = renderHook(({ v }) => useTransitionedValue(v, byKey, 'layout'), {
      initialProps: { v: { k: 'a' } },
    })
    await act(async () => {
      rerender({ v: { k: 'b' } })
      rerender({ v: { k: 'c' } })
    })
    expect(result.current.k).toBe('c')
    expect(starts).toHaveBeenCalledTimes(1)
    await act(async () => rerender({ v: { k: 'c' } }))
    expect(result.current.k).toBe('c')
  })

  it('skips the transition when disabled', async () => {
    const { result, rerender } = renderHook(({ v, on }) => useTransitionedValue(v, byKey, 'panel', on), {
      initialProps: { v: { k: 'a' }, on: false },
    })
    await act(async () => rerender({ v: { k: 'b' }, on: false }))
    expect(starts).not.toHaveBeenCalled()
    expect(result.current.k).toBe('b')
  })
})
