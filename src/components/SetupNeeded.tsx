import { Settings2 } from 'lucide-react'
import { Card } from '@/components/expressive/card'
import { Wordmark } from '@/components/Wordmark'

/**
 * Shown instead of the app when the Firebase settings are missing, so a fresh
 * checkout gets instructions rather than a blank page. Never reached in a
 * configured deployment.
 */
export function SetupNeeded({ missing }: { missing: string[] }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface">
      <header className="mx-auto flex w-full max-w-[1200px] items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <Wordmark />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card variant="filled" aria-labelledby="setup-title" className="w-full max-w-lg gap-4 rounded-shape-extra-large p-8">
          <span className="flex size-12 items-center justify-center rounded-shape-large bg-primary-container text-on-primary-container">
            <Settings2 className="size-6" aria-hidden />
          </span>
          <h1 id="setup-title" className="text-headline-small">
            Firebase isn’t configured
          </h1>
          <p className="text-body-medium text-on-surface-variant">
            Alapon uses Firebase only to connect people (signaling). These settings are missing:
          </p>
          <ul className="flex flex-col gap-1 rounded-shape-medium bg-surface-container-high p-3 font-mono text-body-small">
            {missing.map((key) => (
              <li key={key}>{key}</li>
            ))}
          </ul>
          <ol className="list-decimal space-y-1 pl-5 text-body-medium text-on-surface-variant">
            <li>
              Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env.local</code>.
            </li>
            <li>Fill in the values from your Firebase project’s web app settings.</li>
            <li>Restart the dev server (env files are read at startup).</li>
          </ol>
        </Card>
      </main>
    </div>
  )
}
