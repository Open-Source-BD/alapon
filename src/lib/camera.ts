type Cam = Pick<MediaDeviceInfo, 'deviceId'>

const usable = (cams: Cam[]) => cams.filter((c) => c.deviceId)

/** Offer "Switch camera" only with 2+ real cameras and not while presenting. */
export function canSwitchCamera(cams: Cam[], isScreenSharing: boolean): boolean {
  return !isScreenSharing && usable(cams).length >= 2
}

/** The camera after `currentId` in the list (wrapping), or null if there's nothing to switch to. */
export function nextCameraId(cams: Cam[], currentId: string | undefined): string | null {
  const list = usable(cams)
  if (list.length < 2) return null
  const i = list.findIndex((c) => c.deviceId === currentId)
  // Unknown current camera: assume we are on the first (the default) and move on.
  return list[i < 0 ? 1 : (i + 1) % list.length].deviceId
}
