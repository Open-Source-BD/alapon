import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useWakeLock } from './useWakeLock'

const original = Object.getOwnPropertyDescriptor(navigator, 'wakeLock')

function mockWakeLock(request: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: vi.fn(request) } })
  return (navigator as unknown as { wakeLock: { request: ReturnType<typeof vi.fn> } }).wakeLock
}

afterEach(() => {
  if (original) Object.defineProperty(navigator, 'wakeLock', original)
  else delete (navigator as unknown as Record<string, unknown>).wakeLock
})

describe('useWakeLock', () => {
  it('does nothing when the browser has no Wake Lock API', () => {
    delete (navigator as unknown as Record<string, unknown>).wakeLock
    expect(() => renderHook(() => useWakeLock(true)).unmount()).not.toThrow()
  })

  it('requests a screen lock while active and releases it on unmount', async () => {
    const release = vi.fn(() => Promise.resolve())
    const wl = mockWakeLock(() => Promise.resolve({ release, addEventListener: vi.fn() }))
    const { unmount } = renderHook(() => useWakeLock(true))
    await waitFor(() => expect(wl.request).toHaveBeenCalledWith('screen'))
    unmount()
    await waitFor(() => expect(release).toHaveBeenCalledTimes(1))
  })

  it('does not request while inactive', () => {
    const wl = mockWakeLock(() => Promise.resolve({ release: vi.fn(), addEventListener: vi.fn() }))
    renderHook(() => useWakeLock(false))
    expect(wl.request).not.toHaveBeenCalled()
  })

  it('swallows a rejected request (e.g. low battery)', async () => {
    const wl = mockWakeLock(() => Promise.reject(new Error('NotAllowedError')))
    const { unmount } = renderHook(() => useWakeLock(true))
    await waitFor(() => expect(wl.request).toHaveBeenCalled())
    expect(() => unmount()).not.toThrow()
  })
})
