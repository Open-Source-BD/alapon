import { House, RotateCcw } from 'lucide-react'
import { useMeetingStore } from '@/store/meetingStore'
import { Button } from '@/components/expressive/button'
import { Card } from '@/components/expressive/card'
import { Shape } from '@/components/expressive/shape'
import { ThemePicker } from '@/components/ThemePicker'
import { Wordmark } from '@/components/Wordmark'

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${secs}s`
  return `${secs}s`
}

export function PostCallScreen() {
  const joinedAt = useMeetingStore((s) => s.joinedAt)
  const duration = joinedAt ? Math.floor((Date.now() - joinedAt) / 1000) : 0

  return (
    <div className="flex min-h-dvh flex-col bg-surface pb-[env(safe-area-inset-bottom)] text-on-surface">
      <header className="mx-auto flex w-full max-w-[1200px] items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <Wordmark />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card
          variant="filled"
          aria-labelledby="left-title"
          className="w-full max-w-md items-center gap-2 rounded-shape-extra-large p-8 text-center"
        >
          <Shape name="cookie-9" className="mb-4 size-20 text-primary-container" />
          <h1 id="left-title" className="text-headline-medium">
            You left the meeting
          </h1>
          <p className="text-body-large text-on-surface-variant">
            You were in the call for{' '}
            <span className="font-semibold tabular-nums text-on-surface">{formatDuration(duration)}</span>.
          </p>

          <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <Button size="md" icon={<RotateCcw aria-hidden />} onClick={() => window.location.reload()}>
              Rejoin
            </Button>
            <Button
              size="md"
              variant="tonal"
              icon={<House aria-hidden />}
              onClick={() => {
                window.location.href = '/'
              }}
            >
              Back to start
            </Button>
          </div>

          <div className="mt-6 w-full border-t border-outline-variant pt-5">
            <p className="mb-2 text-label-large text-on-surface-variant">Appearance</p>
            <ThemePicker />
          </div>
        </Card>
      </main>
    </div>
  )
}
