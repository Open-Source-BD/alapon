// Firebase settings the app can't start without (TURN settings are optional).
// Checked in main.tsx *before* the app is imported, because src/lib/firebase.ts
// connects at import time and throws when the database URL is missing.
export const REQUIRED_FIREBASE_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const

export function missingFirebaseConfig(env: Record<string, unknown>): string[] {
  return REQUIRED_FIREBASE_KEYS.filter((key) => {
    const value = env[key]
    return typeof value !== 'string' || value.trim() === ''
  })
}
