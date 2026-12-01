import { describe, expect, it } from 'vitest'
import { classifyViewport, isCompactLandscape } from './viewport'

describe('classifyViewport', () => {
  it('portrait phone', () => expect(classifyViewport(360, 740)).toBe('phone'))
  it('small portrait phone', () => expect(classifyViewport(320, 568)).toBe('phone'))
  it('tablet portrait', () => expect(classifyViewport(768, 1024)).toBe('tablet'))
  it('desktop', () => expect(classifyViewport(1280, 800)).toBe('desktop'))
  it('a phone turned sideways is still a phone, even though it is wide', () => {
    expect(classifyViewport(844, 390)).toBe('phone')
  })
  it('a short but wide desktop window above 500px tall stays desktop', () => {
    expect(classifyViewport(1280, 600)).toBe('desktop')
  })
})

describe('isCompactLandscape', () => {
  it('true for a sideways phone', () => expect(isCompactLandscape(844, 390)).toBe(true))
  it('false for a portrait phone', () => expect(isCompactLandscape(390, 844)).toBe(false))
  it('false for a tablet in landscape', () => expect(isCompactLandscape(1024, 768)).toBe(false))
})
