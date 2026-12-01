import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree'
import './index.css'
import { missingFirebaseConfig } from './lib/config'
import { SetupNeeded } from './components/SetupNeeded'

const root = createRoot(document.getElementById('root')!)
const missing = missingFirebaseConfig(import.meta.env)

if (missing.length > 0) {
  // The app imports src/lib/firebase.ts, which throws without these settings —
  // show setup instructions instead of a blank page.
  root.render(
    <StrictMode>
      <SetupNeeded missing={missing} />
    </StrictMode>,
  )
} else {
  const { default: App } = await import('./App.tsx')
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
