import { describe, expect, it } from 'vitest'
import { computeStageLayout, type StageInput } from './stageLayout'

const base = (over: Partial<StageInput>): StageInput => ({
  breakpoint: 'desktop',
  selfUid: 'me',
  peerUids: [],
  pinnedUid: null,
  presentingUid: null,
  layout: 'auto',
  ...over,
})

describe('computeStageLayout — desktop/tablet keep today’s rules', () => {
  it('shows only you when alone', () => {
    expect(computeStageLayout(base({}))).toEqual({ kind: 'solo', main: 'me' })
  })
  it('1:1 puts the other person on stage and you in the corner', () => {
    expect(computeStageLayout(base({ peerUids: ['a'] }))).toEqual({ kind: 'spotlight', main: 'a', strip: [], pip: 'me' })
  })
  it('3 peers is a gallery that includes you, no PiP', () => {
    const l = computeStageLayout(base({ peerUids: ['a', 'b', 'c'] }))
    expect(l).toEqual({ kind: 'grid', tiles: ['me', 'a', 'b', 'c'], pip: null, cols: 2 })
  })
  it('a pin fills the stage with everyone else (you included) in the strip', () => {
    expect(computeStageLayout(base({ peerUids: ['a', 'b'], pinnedUid: 'b' }))).toEqual({
      kind: 'spotlight', main: 'b', strip: ['me', 'a'], pip: null,
    })
  })
  it('a pin wins over the presenter', () => {
    const l = computeStageLayout(base({ peerUids: ['a', 'b'], pinnedUid: 'a', presentingUid: 'b' }))
    expect(l.kind === 'spotlight' && l.main).toBe('a')
  })
  it('grid layout ignores the pin', () => {
    expect(computeStageLayout(base({ peerUids: ['a'], pinnedUid: 'a', layout: 'grid' })).kind).toBe('grid')
  })
  it('a pin on someone who left is ignored', () => {
    expect(computeStageLayout(base({ peerUids: ['a', 'b'], pinnedUid: 'gone' })).kind).toBe('grid')
  })
  it('tablet follows the desktop rules', () => {
    expect(computeStageLayout(base({ breakpoint: 'tablet', peerUids: ['a'] })).kind).toBe('spotlight')
  })
})

describe('computeStageLayout — phone keeps you in the corner', () => {
  const phone = (over: Partial<StageInput>) => base({ breakpoint: 'phone', ...over })
  it('alone: you fill the screen', () => {
    expect(computeStageLayout(phone({}))).toEqual({ kind: 'solo', main: 'me' })
  })
  it('1 peer stacks them alone with you as PiP', () => {
    expect(computeStageLayout(phone({ peerUids: ['a'] }))).toEqual({ kind: 'stack', tiles: ['a'], pip: 'me' })
  })
  it('3 peers stack in one column', () => {
    const l = computeStageLayout(phone({ peerUids: ['a', 'b', 'c'] }))
    expect(l).toEqual({ kind: 'stack', tiles: ['a', 'b', 'c'], pip: 'me' })
  })
  it('4 peers make a 2×2 grid without you', () => {
    expect(computeStageLayout(phone({ peerUids: ['a', 'b', 'c', 'd'] }))).toEqual({
      kind: 'grid', tiles: ['a', 'b', 'c', 'd'], pip: 'me', cols: 2,
    })
  })
  it('a presenter with 4 peers fills the screen, other 3 in the strip, you in the corner', () => {
    expect(computeStageLayout(phone({ peerUids: ['a', 'b', 'c', 'd'], presentingUid: 'c' }))).toEqual({
      kind: 'spotlight', main: 'c', strip: ['a', 'b', 'd'], pip: 'me',
    })
  })
  it('when you present, you fill the screen and there is no PiP', () => {
    expect(computeStageLayout(phone({ peerUids: ['a'], presentingUid: 'me' }))).toEqual({
      kind: 'spotlight', main: 'me', strip: ['a'], pip: null,
    })
  })
  it('grid layout on a phone is a 2-column grid of the others', () => {
    expect(computeStageLayout(phone({ peerUids: ['a', 'b'], layout: 'grid' }))).toEqual({
      kind: 'grid', tiles: ['a', 'b'], pip: 'me', cols: 2,
    })
  })
})
