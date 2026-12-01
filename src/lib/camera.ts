type Cam = Pick<MediaDeviceInfo, 'deviceId'>

const usable = (cams: Cam[]) => cams.filter((c) => c.deviceId)

/**
 * Offer "Switch camera" only with 2+ real cameras, not while presenting, and
 * not while your camera is off (switching would light up the new camera).
 */
export function canSwitchCamera(cams: Cam[], isScreenSharing: boolean, isVideoOff: boolean): boolean {
  return !isScreenSharing && !isVideoOff && usable(cams).length >= 2
}

/**
 * Your own camera is shown like a mirror — except the back camera, which
 * should read the right way round. `facing` comes from the store (set when the
 * camera is switched), not from the track: with blur on, the self-view track
 * is a canvas track that reports no facingMode.
 */
export function shouldMirror({
  isLocal,
  isScreen,
  inPiP,
  facing,
}: {
  isLocal: boolean
  isScreen: boolean
  inPiP: boolean
  facing: 'user' | 'environment'
}): boolean {
  return isLocal && !isScreen && !inPiP && facing === 'user'
}

/** The camera after `currentId` in the list (wrapping), or null if there's nothing to switch to. */
export function nextCameraId(cams: Cam[], currentId: string | undefined): string | null {
  const list = usable(cams)
  if (list.length < 2) return null
  const i = list.findIndex((c) => c.deviceId === currentId)
  // Unknown current camera: assume we are on the first (the default) and move on.
  return list[i < 0 ? 1 : (i + 1) % list.length].deviceId
}

export interface TrackLike {
  enabled: boolean
  getSettings(): { deviceId?: string; facingMode?: string }
  stop(): void
}
interface StreamLike<T extends TrackLike> {
  getVideoTracks(): T[]
  removeTrack(track: T): void
  addTrack(track: T): void
}

/**
 * Swap the camera track *inside* `stream` (same stream object, so recording,
 * self-view and stop-on-leave keep working). The old camera is stopped first —
 * many Android phones can't open front and back at once. If the new camera
 * fails, the previous one is reopened so video never stays black, and the
 * error is re-thrown for the caller to report.
 */
export async function replaceCameraTrack<T extends TrackLike>({
  stream,
  targetId,
  acquire,
}: {
  stream: StreamLike<T>
  targetId: string
  acquire: (deviceId: string) => Promise<T>
}): Promise<T> {
  const old = stream.getVideoTracks()[0]
  const previousId = old?.getSettings().deviceId
  const enabled = old?.enabled ?? true
  const put = (track: T) => {
    track.enabled = enabled
    if (old) stream.removeTrack(old)
    stream.addTrack(track)
    return track
  }

  old?.stop()
  try {
    return put(await acquire(targetId))
  } catch (error) {
    if (previousId) put(await acquire(previousId))
    throw error
  }
}
