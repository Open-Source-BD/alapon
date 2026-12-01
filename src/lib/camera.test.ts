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

import { vi } from 'vitest'
import { replaceCameraTrack, type TrackLike } from './camera'

function fakeTrack(deviceId: string, log: string[]): TrackLike {
  return {
    enabled: true,
    getSettings: () => ({ deviceId }),
    stop: vi.fn(() => log.push(`stop ${deviceId}`)),
  }
}
function fakeStream(tracks: TrackLike[]) {
  return {
    tracks,
    getVideoTracks: () => tracks,
    removeTrack: (t: TrackLike) => tracks.splice(tracks.indexOf(t), 1),
    addTrack: (t: TrackLike) => tracks.push(t),
  }
}

describe('replaceCameraTrack', () => {
  it('stops the old camera before opening the new one (Android can’t hold both)', async () => {
    const log: string[] = []
    const stream = fakeStream([fakeTrack('front', log)])
    await replaceCameraTrack({
      stream,
      targetId: 'back',
      acquire: async (id) => {
        log.push(`open ${id}`)
        return fakeTrack(id, log)
      },
    })
    expect(log).toEqual(['stop front', 'open back'])
  })

  it('swaps the track inside the same stream', async () => {
    const stream = fakeStream([fakeTrack('front', [])])
    const next = await replaceCameraTrack({ stream, targetId: 'back', acquire: async (id) => fakeTrack(id, []) })
    expect(stream.tracks).toEqual([next])
    expect(next.getSettings().deviceId).toBe('back')
  })

  it('keeps the camera off if it was off', async () => {
    const old = fakeTrack('front', [])
    old.enabled = false
    const stream = fakeStream([old])
    const next = await replaceCameraTrack({ stream, targetId: 'back', acquire: async (id) => fakeTrack(id, []) })
    expect(next.enabled).toBe(false)
  })

  it('reopens the previous camera if the new one fails, then reports the error', async () => {
    const stream = fakeStream([fakeTrack('front', [])])
    const acquire = vi.fn(async (id: string) => {
      if (id === 'back') throw new Error('NotReadableError')
      return fakeTrack(id, [])
    })
    await expect(replaceCameraTrack({ stream, targetId: 'back', acquire })).rejects.toThrow('NotReadableError')
    expect(stream.tracks.map((t) => t.getSettings().deviceId)).toEqual(['front'])
  })
})
