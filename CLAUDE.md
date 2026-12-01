# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Alapon is a serverless, peer-to-peer video meeting app (Google Meet-style) — Vite + React 19 + TypeScript, Tailwind v4, Expressive (Material 3 Expressive, on Base UI), Zustand+immer. There is no backend: Firebase Realtime Database is used **only** for signaling/presence; all media, chat, files, and reactions flow directly between peers over WebRTC (mesh topology).

**Privacy is the product's core constraint.** Features must run on-device (e.g. background blur via MediaPipe in-browser, recording composited locally and downloaded as .webm). Do not add anything that sends user media, chat, or metadata to a third-party service.

## Commands

```bash
pnpm install
cp .env.example .env.local   # fill VITE_FIREBASE_* and optional VITE_TURN_* (Metered.ca)
pnpm dev                     # http://localhost:5173
pnpm build                   # tsc -b && vite build — this is the type check
pnpm lint                    # eslint . (vendored Expressive code is ignored)
pnpm test                    # vitest — pure logic in src/lib/*.test.ts and hooks
pnpm themes                  # regenerate src/themes.css from scripts/gen-themes.ts
```

Verify changes with `pnpm test` + `pnpm build` + `pnpm lint`, check layouts at 360px, 768px and 1280px in all three themes, and for call behavior open the same room URL in two browser windows. Decision logic (stage layout, breakpoints, Esc handling, theme storage, camera switching) is kept in pure `src/lib/*` modules with tests — keep it that way.

## Architecture

**Screens** are driven by `phase` in `src/store/meetingStore.ts` (`idle|prejoin|joining|inmeeting|left`), switched in `App.tsx`. The room ID comes from the URL path (`/abc-defg-hij`); `vercel.json` rewrites all paths to `/` for SPA routing. `localUid` is a fresh `nanoid(10)` per page load.

**Single WebRTC owner.** `useWebRTC` (`src/hooks/useWebRTC.ts`) is called exactly once, in `components/MeetingRoom/index.tsx`, and its returned methods are passed down as props. Calling it elsewhere would create a second competing peer stack. It owns: all `RTCPeerConnection`s, the data channel, screen share, background blur, and it internally calls `useSignaling`, `useActiveSpeaker`, and `useConnectionQuality` (new PCs must be registered with the latter two or they see nothing).

**Signaling (`useSignaling` + `lib/firebase.ts`)**
- Presence at `rooms/{roomId}/participants/{uid}`; `onDisconnect().remove()` is set *before* writing presence. Mute/video/hand child-key writes are gated on `presenceReadyRef` because `firebase-rules.json` rejects child writes before the parent node exists.
- **Lower UID is always the offerer** (`localUid < remoteUid`). This rule governs who calls `initiateCall`, which listeners are set up, who drives renegotiation in `onnegotiationneeded`, and who performs ICE restarts. Answerer-initiated renegotiation is a known gap.
- Signaling slots are `rooms/{roomId}/signaling/{min}_{max}/offer|offerCandidates` and `{max}_{min}/answer|answerCandidates`. Offer/answer listeners are persistent (`onlyOnce: false`) and de-duped by SDP string so renegotiation/ICE-restart offers are delivered; candidates use `onChildAdded`. ICE candidates arriving before a remote description are queued in `candidateQueuesRef`.
- If you change the DB layout, update `firebase-rules.json` too (it is deployed manually to Firebase).

**Data channel protocol.** One ordered channel `'chat'` per peer (created by the offerer). Messages are JSON with a `type` routed in `setupDataChannel`: `chat`, `receipt`, `typing`, `reaction`, `msg-reaction`, `msg-delete` (only honored for the sender's own message), `presenting`, and `file-meta`/`file-chunk`/`file-complete` (base64 16KB chunks, 25MB cap, backpressure on `bufferedAmount`). Unknown types are ignored for forward compatibility — add new features as new `type`s and a `send*` helper that uses `broadcast()`.

**Track swapping.** Screen share and background blur both use `sender.replaceTrack()` on every PC (no renegotiation) and mirror the swap into `localStream` for the self-view. Screen share takes precedence over blur. Blur (`lib/blurProcessor.ts`) lazy-imports `@mediapipe/tasks-vision` and on failure reverts to the raw camera.

**Room cap.** `MAX_PARTICIPANTS` in `lib/constants.ts` (5) is enforced in PreJoin. It's a mesh-bandwidth limit; don't raise it without an SFU.

**E2E frame encryption is implemented but disabled.** The key is derived (PBKDF2 → AES-GCM-256, `lib/crypto.ts`) from the `#key=` URL fragment in PreJoin and stored as `encryptionKey`, but `encodedInsertableStreams` is commented out in `createPeerConnection` because it broke video. Media is still protected by DTLS-SRTP. Don't claim E2E in UI copy without re-enabling it.

## Styling

Follow `DESIGN.md`. UI is built from Expressive components in `src/components/expressive/` (vendored by the Expressive CLI — add more with `npx @grenishrai/expressive add <name>`, don't hand-edit them). Three user-selectable themes (Night default, Daylight, Warm) live in `src/themes.css` (generated) and are switched via `data-theme` on `<html>`; the choice is stored in `localStorage` only.

- Use only semantic utilities: Expressive roles (`bg-surface`, `text-on-surface-variant`, `bg-primary`, `bg-error-container`, …), stage tokens (`bg-stage`, `bg-stage-tile`, `text-on-stage`, `rounded-tile`) and status tokens (`bg-warn`, `bg-good`). Never raw palette classes like `gray-900`.
- Anything on the video stage goes inside `.stage-scope` so it stays dark in every theme.
- Icons: `lucide-react` only. Every control needs a visible focus state (`focus-ring`) and an `aria-label` (plus `aria-pressed` for toggles).
- Responsive behavior comes from `useBreakpoint()` / `useCompactLandscape()` (a sideways phone counts as a phone). Import alias `@/` → `src/`.

## Notes

- README says React 18 and Cloudflare Pages; actual deps are React 19 and the repo ships a `vercel.json`.
- pnpm is the package manager (`pnpm-lock.yaml`); `package-lock.json` is stale.
