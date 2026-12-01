import { describe, expect, it } from 'vitest'
import { missingFirebaseConfig, REQUIRED_FIREBASE_KEYS } from './config'

const full = Object.fromEntries(REQUIRED_FIREBASE_KEYS.map((k) => [k, 'x']))

describe('missingFirebaseConfig', () => {
  it('is empty when every required value is set', () => {
    expect(missingFirebaseConfig(full)).toEqual([])
  })
  it('lists every key when no env file exists', () => {
    expect(missingFirebaseConfig({})).toEqual([...REQUIRED_FIREBASE_KEYS])
  })
  it('treats blank values as missing', () => {
    expect(missingFirebaseConfig({ ...full, VITE_FIREBASE_DATABASE_URL: '  ' })).toEqual(['VITE_FIREBASE_DATABASE_URL'])
  })
  it('does not require the optional TURN settings', () => {
    expect(REQUIRED_FIREBASE_KEYS).not.toContain('VITE_TURN_USERNAME')
  })
})
