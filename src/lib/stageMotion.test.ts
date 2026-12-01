import { describe, expect, it } from 'vitest'
import { layoutKey, retainLeaving, tileTransitionName } from './stageMotion'
import type { StageLayout } from './stageLayout'

describe('tileTransitionName', () => {
  it('keeps safe characters', () => expect(tileTransitionName('a-b_c9')).toBe('tile-a-b_c9'))
  it('replaces anything else so the name is a valid CSS ident', () => {
    expect(tileTransitionName('x.y z')).toBe('tile-x_y_z')
  })
})

describe('layoutKey', () => {
  const grid: StageLayout = { kind: 'grid', tiles: ['me', 'a'], pip: null, cols: 2 }
  it('is the same for the same layout', () => {
    expect(layoutKey(grid)).toBe(layoutKey({ kind: 'grid', tiles: ['me', 'a'], pip: null, cols: 2 }))
  })
  it('changes when someone joins', () => {
    expect(layoutKey(grid)).not.toBe(layoutKey({ ...grid, tiles: ['me', 'a', 'b'] }))
  })
  it('changes when the layout kind changes', () => {
    expect(layoutKey(grid)).not.toBe(layoutKey({ kind: 'spotlight', main: 'a', strip: ['me'], pip: null }))
  })
  it('changes when the spotlighted person changes', () => {
    expect(layoutKey({ kind: 'spotlight', main: 'a', strip: ['b'], pip: 'me' })).not.toBe(
      layoutKey({ kind: 'spotlight', main: 'b', strip: ['a'], pip: 'me' }),
    )
  })
})

describe('retainLeaving', () => {
  it('uses live data for people still here', () => {
    const cache = new Map<string, number>()
    const out = retainLeaving(cache, new Map([['a', 1]]), ['a'])
    expect(out.get('a')).toBe(1)
  })
  it('keeps the last data for someone who left but is still shown', () => {
    const cache = new Map<string, number>()
    retainLeaving(cache, new Map([['a', 1], ['b', 2]]), ['a', 'b'])
    const out = retainLeaving(cache, new Map([['a', 1]]), ['a', 'b'])
    expect(out.get('b')).toBe(2)
  })
  it('forgets them once they are no longer shown', () => {
    const cache = new Map<string, number>()
    retainLeaving(cache, new Map([['a', 1], ['b', 2]]), ['a', 'b'])
    retainLeaving(cache, new Map([['a', 1]]), ['a', 'b'])
    const out = retainLeaving(cache, new Map([['a', 1]]), ['a'])
    expect(out.has('b')).toBe(false)
    expect(cache.has('b')).toBe(false)
  })
})

import { panelTransitionKey } from './stageMotion'

describe('panelTransitionKey', () => {
  it('animates the docked panel on desktop', () => {
    expect(panelTransitionKey('desktop', false, true, 'chat')).toBe('true:chat')
  })
  it('changes when switching tabs', () => {
    expect(panelTransitionKey('desktop', false, true, 'people')).not.toBe(panelTransitionKey('desktop', false, true, 'chat'))
  })
  it('never animates on phones — the bottom sheet animates itself', () => {
    expect(panelTransitionKey('phone', false, true, 'chat')).toBeNull()
  })
  it('never animates on tablets — the side sheet animates itself', () => {
    expect(panelTransitionKey('tablet', false, true, 'chat')).toBeNull()
  })
  it('never animates on a sideways phone', () => {
    expect(panelTransitionKey('phone', true, true, 'chat')).toBeNull()
  })
})

import { stageAnimates } from './stageMotion'

describe('stageAnimates', () => {
  it('animates the stage on desktop, panel or not', () => {
    expect(stageAnimates('desktop', false, true)).toBe(true)
  })
  it('animates on phones while nothing covers the stage', () => {
    expect(stageAnimates('phone', false, false)).toBe(true)
  })
  it('does not animate on phones while the chat sheet is open (tiles would paint over it)', () => {
    expect(stageAnimates('phone', false, true)).toBe(false)
  })
  it('does not animate on tablets while the side sheet is open', () => {
    expect(stageAnimates('tablet', false, true)).toBe(false)
  })
  it('does not animate on a sideways phone with the side sheet open', () => {
    expect(stageAnimates('phone', true, true)).toBe(false)
  })
})
