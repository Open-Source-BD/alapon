import { describe, expect, it } from 'vitest'
import { canSwitchCamera, nextCameraId } from './camera'

const cams = (n: number) => Array.from({ length: n }, (_, i) => ({ deviceId: `cam${i}` }))

describe('canSwitchCamera', () => {
  it('no cameras → no', () => expect(canSwitchCamera(cams(0), false)).toBe(false))
  it('one camera → no', () => expect(canSwitchCamera(cams(1), false)).toBe(false))
  it('two cameras → yes', () => expect(canSwitchCamera(cams(2), false)).toBe(true))
  it('two cameras while sharing the screen → no', () => expect(canSwitchCamera(cams(2), true)).toBe(false))
  it('ignores entries without a device id (permission not granted yet)', () => {
    expect(canSwitchCamera([{ deviceId: '' }, { deviceId: '' }], false)).toBe(false)
  })
})

describe('nextCameraId', () => {
  it('moves to the next camera', () => expect(nextCameraId(cams(2), 'cam0')).toBe('cam1'))
  it('wraps around', () => expect(nextCameraId(cams(3), 'cam2')).toBe('cam0'))
  it('starts at the second camera when the current one is unknown', () => {
    expect(nextCameraId(cams(2), undefined)).toBe('cam1')
  })
  it('returns null with fewer than two cameras', () => expect(nextCameraId(cams(1), 'cam0')).toBeNull())
})
