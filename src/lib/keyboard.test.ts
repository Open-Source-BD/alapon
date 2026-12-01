import { afterEach, describe, expect, it } from 'vitest'
import { isOverlayOpen, shouldLeaveOnEscape } from './keyboard'

describe('shouldLeaveOnEscape', () => {
  it('leaves on Escape when nothing is open', () => {
    expect(shouldLeaveOnEscape({ key: 'Escape', defaultPrevented: false }, false)).toBe(true)
  })
  it('does not leave while an overlay is open', () => {
    expect(shouldLeaveOnEscape({ key: 'Escape', defaultPrevented: false }, true)).toBe(false)
  })
  it('does not leave when something already handled the Escape', () => {
    expect(shouldLeaveOnEscape({ key: 'Escape', defaultPrevented: true }, false)).toBe(false)
  })
  it('ignores other keys', () => {
    expect(shouldLeaveOnEscape({ key: 'Enter', defaultPrevented: false }, false)).toBe(false)
  })
})

describe('isOverlayOpen', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })
  it('is false on an empty page', () => {
    expect(isOverlayOpen(document)).toBe(false)
  })
  it('is true when a dialog is open', () => {
    document.body.innerHTML = '<div role="dialog">Chat</div>'
    expect(isOverlayOpen(document)).toBe(true)
  })
  it('is true when a menu is open', () => {
    document.body.innerHTML = '<div role="menu"></div>'
    expect(isOverlayOpen(document)).toBe(true)
  })
  it('ignores hidden overlays', () => {
    document.body.innerHTML = '<div role="dialog" hidden></div>'
    expect(isOverlayOpen(document)).toBe(false)
  })
  it('ignores the docked desktop panel, which is not modal', () => {
    document.body.innerHTML = '<aside role="complementary"></aside>'
    expect(isOverlayOpen(document)).toBe(false)
  })
})

describe('isOverlayOpen and toasts', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })
  it('does not count a visible toast as an open overlay', () => {
    document.body.innerHTML = '<div role="dialog" data-slot="toast">Hand raised</div>'
    expect(isOverlayOpen(document)).toBe(false)
  })
  it('does not count an error toast (alertdialog) either', () => {
    document.body.innerHTML = '<div role="alertdialog" data-slot="toast">Could not share</div>'
    expect(isOverlayOpen(document)).toBe(false)
  })
})
