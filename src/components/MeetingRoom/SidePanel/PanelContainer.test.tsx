import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { useEffect } from 'react'
import { useMeetingStore } from '@/store/meetingStore'
import { PanelContainer } from './PanelContainer'

// A transition's update stays "in progress" for two ticks (so follow-up React
// effects join it); let that window pass between tests.
afterEach(async () => {
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
})


type Doc = { startViewTransition?: unknown }

beforeEach(() => {
  // jsdom is 1024×768 → desktop, so the docked panel (with its transition) is used.
  ;(document as unknown as Doc).startViewTransition = vi.fn((arg: { update: () => void } | (() => void)) => {
    queueMicrotask(() => (typeof arg === 'function' ? arg : arg.update)())
    return { ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() }
  })
  useMeetingStore.setState({ isChatOpen: false, isParticipantsOpen: false })
})
afterEach(() => {
  delete (document as unknown as Doc).startViewTransition
})

describe('PanelContainer (desktop)', () => {
  it('never mounts Chat while closing the People panel (it would send "seen" receipts)', async () => {
    const chatMounted = vi.fn()
    function ChatProbe() {
      useEffect(() => chatMounted(), [])
      return <p>chat</p>
    }
    render(<PanelContainer chat={<ChatProbe />} people={<p>people</p>} />)
    await act(async () => useMeetingStore.getState().toggleParticipants())
    await act(async () => useMeetingStore.getState().toggleParticipants())
    expect(chatMounted).not.toHaveBeenCalled()
  })
})
