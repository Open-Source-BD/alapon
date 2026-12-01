import { useId, useState } from 'react'
import { ChevronDown, Settings2 } from 'lucide-react'
import { Select } from '@/components/expressive/select'
import { ThemePicker } from '@/components/ThemePicker'
import { cn } from '@/lib/utils'

/** Collapsible "Settings": camera/mic pickers and appearance. */
export function DeviceSettings({
  defaultOpen,
  cameras,
  mics,
  selectedCamera,
  selectedMic,
  onCameraChange,
  onMicChange,
}: {
  defaultOpen: boolean
  cameras: MediaDeviceInfo[]
  mics: MediaDeviceInfo[]
  selectedCamera: string
  selectedMic: string
  onCameraChange: (id: string) => void
  onMicChange: (id: string) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  const items = (list: MediaDeviceInfo[], fallback: string) =>
    list.map((d, i) => ({ value: d.deviceId, label: d.label || `${fallback} ${i + 1}` }))

  return (
    <div className="rounded-shape-large bg-surface-container-low">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="state-layer focus-ring relative flex min-h-12 w-full items-center gap-3 rounded-shape-large px-4 text-left text-title-small text-on-surface"
      >
        <Settings2 className="size-5 text-on-surface-variant" aria-hidden />
        <span className="flex-1">Settings</span>
        <ChevronDown
          aria-hidden
          className={cn('size-5 text-on-surface-variant transition-transform spring-spatial-fast', open && 'rotate-180')}
        />
      </button>
      <div id={panelId} className="reveal" data-open={open ? '' : undefined} inert={!open}>
        <div>
          <div className="space-y-4 px-4 pb-4">
            {cameras.length > 0 && (
              <Select
                label="Camera"
                items={items(cameras, 'Camera')}
                value={selectedCamera}
                onValueChange={(v) => typeof v === 'string' && onCameraChange(v)}
              />
            )}
            {mics.length > 0 && (
              <Select
                label="Microphone"
                items={items(mics, 'Microphone')}
                value={selectedMic}
                onValueChange={(v) => typeof v === 'string' && onMicChange(v)}
              />
            )}
            <div>
              <p className="mb-2 text-label-large text-on-surface-variant">Appearance</p>
              <ThemePicker />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
