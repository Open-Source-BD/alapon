import { useMeetingStore } from '@/store/meetingStore'
import { button } from '@/components/ui/button'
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
    <div className="flex min-h-screen flex-col bg-cloud">
      <header className="border-b border-hairline-soft bg-canvas">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center px-4 sm:px-8">
          <Wordmark />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <section
          aria-labelledby="left-title"
          className="w-full max-w-md rounded-2xl border border-hairline-soft bg-canvas p-8 text-center shadow-raised"
        >
          <h1 id="left-title" className="text-[28px] font-medium leading-[1.21] text-ink">
            You left the meeting
          </h1>
          <p className="mt-2 text-base text-charcoal">
            You were in the call for <span className="font-semibold text-ink tabular-nums">{formatDuration(duration)}</span>.
          </p>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <button onClick={() => { window.location.href = '/' }} className={button({ variant: 'secondary' })}>
              Back to start
            </button>
            <button onClick={() => { window.location.reload() }} className={button({ variant: 'ink' })}>
              Rejoin
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
