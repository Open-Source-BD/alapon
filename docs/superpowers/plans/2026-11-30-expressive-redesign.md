# Expressive Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild every Alapon screen on Expressive (Material 3 Expressive) with three user-selectable themes, real phone/tablet/desktop layouts, and a few mobile UX extensions.

**Architecture:** Expressive's CLI copies components and tokens into the repo; three token sets are scoped under `html[data-theme=…]` and chosen by a persisted store field. Screens are rewritten in place; WebRTC/signaling code is untouched except the final, droppable camera-switch task. Pure decision logic (theme storage, stage layout, Esc guard, camera availability) lives in small `src/lib/*` modules with Vitest tests; everything visual is verified by build + lint + browser at 360/768/1280px in all three themes.

**Tech Stack:** Vite 8, React 19, TypeScript 6, Tailwind v4, Expressive (`@grenishrai/expressive` CLI, Base UI underneath, CSS motion engine), lucide-react, Zustand+immer, Vitest (new, dev-only).

**Spec:** `docs/superpowers/specs/2026-11-30-expressive-redesign-design.md`

## Branching (owner instruction)

Each task is built on its own feature branch. Branches are **stacked**: each one is
created from the previous task's branch so later screens can use earlier foundations.
Nothing merges into `main` until every task is done; then Task 11 merges them into
`main` locally, in order, with `--no-ff`. Never push.

| Task | Branch |
|---|---|
| 0 | `docs/expressive-redesign` (from `main`) |
| 1 | `feat/expressive-foundation` |
| 2 | `feat/prejoin-redesign` |
| 3 | `feat/meeting-chrome` |
| 4 | `feat/stage-layout` |
| 5 | `feat/side-panels` |
| 6 | `feat/feedback-screens` |
| 7 | `feat/mobile-polish` |
| 8 | `feat/wake-lock` |
| 9 | `feat/camera-switch` |
| 10 | `chore/expressive-cleanup` |
| 11 | merge all into `main` |

## Global Constraints

- Privacy: no runtime request to any third-party host (no font CDN, no analytics, no remote theme/registry fetch). Fonts are bundled.
- `useWebRTC` is called only in `src/components/MeetingRoom/index.tsx`; methods flow down as props.
- Icons: `lucide-react` only. No emoji as UI icons (emoji stay as reaction *content*).
- Themes: `night` (default), `daylight`, `warm`. Attribute `data-theme` on `<html>`. `localStorage` key `alapon-theme`.
- Seeds: night dark primary ≈ `#4fd8eb`; daylight light primary ≈ `#415f91`; warm dark primary ≈ `#ffb59e`. Stage (video area) is dark in every theme.
- Corner radius for tiles/preview: `24px`, warm `32px`. Warm uses the cookie shape for avatars; night/daylight use circles (self avatar may use cookie).
- Breakpoints: phone `< 640px`, tablet `640–1023px`, desktop `≥ 1024px`.
- Touch targets ≥ 44px; phone in-call bar = mic, camera, raise hand, more, leave; nothing overflows at 320px.
- Every control: `aria-label`; toggles: `aria-pressed`; visible focus ring. Shortcuts Ctrl/Cmd+D, Ctrl/Cmd+E, hold-Space push-to-talk keep working.
- Never claim end-to-end encryption in UI copy.
- `npm run build` must pass; `npm run lint` must not exceed today's 24 errors (record the baseline in Task 1).
- Copy is user-facing English, sentence case.

## Review Focus

1. **Esc while an overlay is open** must close only the overlay, never leave the call — Task 3 test `shouldLeaveOnEscape`.
2. **Theme stored value is garbage or storage throws** (private mode, old value) → fall back to `night`, no crash, no flash — Task 1 tests on `readStoredTheme`.
3. **Phone with 5 people + someone presenting** → presenter fills stage, other 3 in strip, self PiP; no tile below 44px tall — Task 4 tests on `computeStageLayout`.
4. **Device with one camera / no camera / mid-screen-share** → camera switch hidden or disabled, never black video — Task 9 tests on `canSwitchCamera`.
5. **Wake Lock unsupported or rejected** (iOS Safari < 16.4, low battery) → silently ignored, no toast spam — Task 8 test.

---

### Task 0: Commit spec and plan

**Branch:** `git switch -c docs/expressive-redesign` from `main`.

- [ ] **Step 1:** `git add .gitignore docs/superpowers && git commit -m "docs: Expressive redesign spec and plan"` (body ends with the `Co-Authored-By` line).

---

### Task 1: Expressive foundation, themes, fonts, test runner

**Branch:** `feat/expressive-foundation` from `docs/expressive-redesign`.

**Files:**
- Create: `src/lib/theme.ts`, `src/lib/theme.test.ts`, `src/hooks/useBreakpoint.ts`, `src/components/ThemePicker.tsx`, `vitest.config.ts` (or `test` block in `vite.config.ts`)
- Create (by CLI): `expressive.json`, `src/lib/expressive/**`, Expressive component files, `expressive.css`
- Modify: `src/index.css`, `index.html`, `package.json`, `src/store/meetingStore.ts`, `src/main.tsx`, `src/App.tsx` (loading screen), `src/components/Wordmark.tsx`, `components.json` (delete if superseded)

**Interfaces — Produces:**
- `type ThemeName = 'night' | 'daylight' | 'warm'`; `const THEMES: readonly ThemeName[]`; `const DEFAULT_THEME: ThemeName = 'night'`; `const THEME_STORAGE_KEY = 'alapon-theme'`
- `readStoredTheme(storage?: Pick<Storage,'getItem'>): ThemeName`
- `applyTheme(theme: ThemeName, root?: HTMLElement, storage?: Pick<Storage,'setItem'>): void` — sets `root.dataset.theme`, writes storage, swallows storage errors.
- Store: `theme: ThemeName`, `setTheme(theme: ThemeName): void` (calls `applyTheme`). `reset()` must **not** reset theme.
- `useBreakpoint(): 'phone' | 'tablet' | 'desktop'` (matchMedia on 640/1024).
- `<ThemePicker size?: 'sm' | 'md' />` — Expressive connected button group, three options labelled "Night", "Daylight", "Warm", `aria-label="Appearance"`.
- Tailwind semantic utilities used by later tasks: Expressive's role utilities (`bg-surface`, `text-on-surface`, `bg-primary`, `text-on-primary`, `bg-error-container`, …, whatever the CLI emits) **plus** stage tokens added by this task: `--color-stage`, `--color-stage-tile`, `--color-stage-tile-raised`, `--color-on-stage`, `--color-on-stage-muted`, `--color-stage-ring` → `bg-stage`, `bg-stage-tile`, `text-on-stage`, `ring-stage-ring`, etc. Plus `--radius-tile` (24px / warm 32px) → `rounded-tile`.

- [ ] **Step 1:** `git switch -c feat/expressive-foundation`. Run `npm run lint 2>&1 | tail -3` and note the error count as the baseline in the commit message.
- [ ] **Step 2:** Add Vitest: `npm i -D vitest jsdom`; add `"test": "vitest run"` to scripts; environment `jsdom`, include `src/**/*.test.ts`.
- [ ] **Step 3: Write failing tests** in `src/lib/theme.test.ts`:
  - `readStoredTheme` returns `'night'` when storage is empty, when value is `'neon'`, and when `getItem` throws.
  - returns `'warm'` when stored `'warm'`.
  - `applyTheme('daylight', el, storage)` sets `el.dataset.theme === 'daylight'` and calls `setItem('alapon-theme','daylight')`.
  - `applyTheme` does not throw when `setItem` throws, and still sets the attribute.
- [ ] **Step 4:** `npm test` → FAIL (module missing). Implement `src/lib/theme.ts`. `npm test` → PASS.
- [ ] **Step 5:** Run `npx @grenishrai/expressive init` — answers: CSS file `src/index.css`; motion engine **CSS**; motion scheme **expressive**; color scheme **tonal-spot**; seed per night theme; components/lib paths under `src/components/ui` and `src/lib/expressive` (keep `@/` alias). Inspect every generated file before continuing; confirm nothing fetches from a remote URL at runtime (`grep -rn "https\?://" src/lib/expressive src/components/ui`).
- [ ] **Step 6:** `npx @grenishrai/expressive add button icon-button button-group toolbar bottom-sheet side-sheet text-field select switch tabs chip menu tooltip toast dialog avatar badge loading card list shape`.
- [ ] **Step 7:** Produce three token blocks with the Expressive `theme --seed` command (or its `createTheme()` from `src/lib/expressive`) and place them in `src/index.css` as `html[data-theme="night"]{…}` (dark scheme), `html[data-theme="daylight"]{…}` (light scheme), `html[data-theme="warm"]{…}` (dark scheme). Tune seeds until primaries land near the Global Constraints values. Add the stage tokens and `--radius-tile` per theme (values from the mockup `.superpowers/brainstorm/18073-1796051560/content/phone-desktop-v3.html` lines 6–8: `stage`, `tile`, `tileHi`, `onStage`, `muted`, `ring`). Remove the old Meta-derived `@theme` color block only after Task 10 (keep it now so untouched screens still build).
- [ ] **Step 8:** Fonts: `npm i @fontsource-variable/figtree`; import in `src/main.tsx`; point Expressive's font variable at `"Figtree Variable"`; delete the three Google Fonts `<link>` tags in `index.html`. Add `viewport-fit=cover` to the viewport meta.
- [ ] **Step 9:** No-flash script: inline `<script>` in `index.html` `<head>` that reads `localStorage['alapon-theme']`, validates against the three names, and sets `document.documentElement.dataset.theme` (default `night`), wrapped in try/catch. Also set `<meta name="theme-color">` per theme in `applyTheme` (stage color).
- [ ] **Step 10:** Store `theme`/`setTheme` (initial value `readStoredTheme()`); `useBreakpoint`; `ThemePicker`; restyle App loading screen (`bg-surface`, Expressive `loading` indicator) and `Wordmark` on new tokens.
- [ ] **Step 11:** Verify: `npm test` PASS, `npm run build` PASS, lint ≤ baseline. `npm run dev`, set each theme via devtools `localStorage` + reload, confirm no flash and the loading screen colors change.
- [ ] **Step 12:** Commit `feat: add Expressive foundation, three themes, self-hosted font`.

---

### Task 2: PreJoin redesign

**Branch:** `feat/prejoin-redesign` from `feat/expressive-foundation`.

**Files:** Modify `src/components/PreJoinScreen/index.tsx` (split into `PreJoinScreen/Preview.tsx`, `PreJoinScreen/JoinForm.tsx`, `PreJoinScreen/DeviceSettings.tsx` if it stays over ~250 lines).

**Interfaces — Consumes:** Task 1 `ThemePicker`, `useBreakpoint`, stage tokens, Expressive `IconButton`, `Button`, `TextField`, `Select`, `Avatar`. Existing `useMediaStream` API unchanged.

- [ ] **Step 1:** Rebuild layout per spec "Phone — PreJoin" sketch: phone = single column (header with wordmark + room chip, preview ~3:4 `rounded-tile bg-stage`, overlaid mic/camera/blur icon toggles, "Ready to join?", who-is-here line with avatar stack, name `TextField` label "Your name", full-width filled "Join now" (56px) with `ArrowRight`, text button "Copy invite link" with `Link`). Desktop/tablet ≥ 1024: two columns, preview left, form right.
- [ ] **Step 2:** Device camera/mic `Select`s and `ThemePicker size="sm"` live in a collapsible "Settings" section below the form (collapsed by default on phone, open on desktop). Keep every existing behavior: name validation, room-full (`MAX_PARTICIPANTS`) message, joining state, blur toggle, encryption-key derivation, privacy line "Background blur and recordings are processed on your device."
- [ ] **Step 3:** Verify at 320, 360, 768, 1280 widths × 3 themes: no horizontal scroll, Join button visible without scrolling at 360×740, toggles keep `aria-pressed`. `npm run build`, lint ≤ baseline.
- [ ] **Step 4:** Commit `feat(prejoin): responsive Expressive lobby`.

---

### Task 3: Meeting chrome — top bar, control bar, More menu, Esc guard

**Branch:** `feat/meeting-chrome` from `feat/prejoin-redesign`.

**Files:**
- Create: `src/lib/keyboard.ts`, `src/lib/keyboard.test.ts`, `src/components/MeetingRoom/MoreMenu.tsx`, `src/components/MeetingRoom/TopBar.tsx`
- Modify: `src/components/MeetingRoom/index.tsx` (layout shell only — leave the `useWebRTC` call and its destructuring exactly as is), `src/components/MeetingRoom/ControlBar.tsx`

**Interfaces — Produces:**
- `shouldLeaveOnEscape(e: Pick<KeyboardEvent,'key'|'defaultPrevented'>, overlayOpen: boolean): boolean`
- `isOverlayOpen(doc?: Document): boolean` — true if any element matching `[role="dialog"], [role="menu"], [role="listbox"]` is in the document and visible (Base UI popups use these roles).
- `<MoreMenu items=… />` — Expressive `menu`; exposes all overflow actions with Lucide icons and existing labels.

- [ ] **Step 1: Failing tests** in `keyboard.test.ts`: `shouldLeaveOnEscape({key:'Escape',defaultPrevented:false}, false) === true`; `…, true) === false`; `{key:'Escape',defaultPrevented:true}, false) === false`; `{key:'Enter'…}` false. `isOverlayOpen` true with a `<div role="dialog">` appended, false on empty body.
- [ ] **Step 2:** `npm test` FAIL → implement → PASS.
- [ ] **Step 3:** In ControlBar's keydown handler replace `if (e.key === 'Escape') onLeave()` with `if (shouldLeaveOnEscape(e, isOverlayOpen())) onLeave()`. Register the listener on `window` in the **bubble** phase so Base UI's own Esc handling runs first.
- [ ] **Step 4:** TopBar: wordmark left; chip right with `ShieldCheck` + "Peer-to-peer · {roomId}" + copy button (`Copy` → `Check` on success, existing copy logic); elapsed time; recording indicator. On phone: only the room chip (code + copy).
- [ ] **Step 5:** ControlBar as Expressive floating `toolbar`:
  - Desktop/tablet: left `time · code`; center mic, camera, present, react (emoji popover), hand, more, leave; right People and Chat icon buttons with unread `badge` on Chat.
  - Phone: mic, camera, hand, more, leave only.
  - Toggle styling: mic on / camera on = filled primary toggled shape; muted / camera off = error-container toggled shape; leave = wide error pill (`PhoneOff`). Keep every existing `aria-label`/shortcut text in tooltips (Expressive `tooltip`, desktop only).
- [ ] **Step 6:** MoreMenu contents (all breakpoints; phone gets the extra rows): Present (phone only), React (phone only), Background blur, Record meeting (saves to your device), Grid/Spotlight layout, Pop out video (if supported), People, Chat (with unread count, phone only), Appearance → `ThemePicker`.
- [ ] **Step 7:** Verify: `npm test`, `npm run build`, lint. Two windows on one room: every control works; Esc with More menu open closes the menu and stays in call; Esc with nothing open leaves. 360/768/1280 × 3 themes, no overflow.
- [ ] **Step 8:** Commit `feat(meeting): Expressive top bar, control bar, More menu, safe Esc`.

---

### Task 4: Stage layout and tiles

**Branch:** `feat/stage-layout` from `feat/meeting-chrome`.

**Files:**
- Create: `src/lib/stageLayout.ts`, `src/lib/stageLayout.test.ts`
- Modify: `src/components/MeetingRoom/VideoGrid.tsx`, `VideoTile.tsx`, `ReactionsOverlay.tsx`, `SignalBars.tsx`

**Interfaces — Produces:**
```ts
type StageLayout =
  | { kind: 'solo'; main: string }                                   // only you
  | { kind: 'stack'; tiles: string[]; pip: string }                 // phone, 1–3 others
  | { kind: 'grid'; tiles: string[]; pip: string | null; cols: number }
  | { kind: 'spotlight'; main: string; strip: string[]; pip: string | null }
computeStageLayout(input: {
  breakpoint: 'phone' | 'tablet' | 'desktop'
  selfUid: string; peerUids: string[]
  pinnedUid: string | null; presentingUid: string | null
  layout: 'auto' | 'grid'
}): StageLayout
```
Rules: desktop/tablet reproduce today's `VideoGrid` behavior exactly (auto 1:1 → `spotlight` main=peer, strip=[], pip=self; grid/2+ peers → `grid` with self as a tile, pip=null; pin/presenter → `spotlight` with self in strip, pip=null). Phone: self is always `pip` (except `solo`); 1–3 others → `stack`; 4 others → `grid` cols 2; pinned/presenting → `spotlight` main=that uid, strip=other peers, pip=self; layout `'grid'` on phone → `grid` cols 2 with pip self.

- [ ] **Step 1: Failing tests:** solo; desktop 1 peer; desktop 3 peers grid includes self, `pip===null`; desktop pinned; phone 1 peer → `stack` `[a]` pip self; phone 3 peers → `stack` length 3; phone 4 peers → `grid` cols 2, tiles exclude self; phone presenting with 4 peers → `spotlight` strip length 3, pip self; pin wins over presenter; `layout:'grid'` ignores pin on desktop (today's behavior).
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** `VideoGrid` renders from `computeStageLayout` + `useBreakpoint`. PiP: 92×128 phone (portrait), 200×112 desktop, `rounded-2xl`, bottom-right above the control bar, respects safe-area inset.
- [ ] **Step 4:** `VideoTile`: `bg-stage-tile rounded-tile`; speaking → inset 3px `stage-ring`; name pill bottom-left (primary-filled when speaking, `AudioLines` icon; `MicOff` when muted); raised hand badge top-left (`Hand`, warning-colored container); signal bars kept; avatar when video off = Expressive `avatar` (cookie in warm). Keep pin button and self-view mirroring/PiP un-mirror behavior.
- [ ] **Step 5:** Reactions overlay on stage tokens; keep `reaction-float` keyframes.
- [ ] **Step 6:** Verify tests/build/lint; 2–3 browser windows at 360 and 1280: 1, 2, 3 people; pin; screen share.
- [ ] **Step 7:** Commit `feat(stage): responsive stage layout and Expressive tiles`.

---

### Task 5: Chat and People panels

**Branch:** `feat/side-panels` from `feat/stage-layout`.

**Files:**
- Create: `src/components/MeetingRoom/SidePanel/PanelContainer.tsx`
- Modify: `SidePanel/ChatPanel.tsx`, `SidePanel/ParticipantsPanel.tsx`, `EmojiPicker.tsx`, `MeetingRoom/index.tsx` (panel placement only), `src/store/meetingStore.ts` only if a single `activePanel: 'chat' | 'people' | null` is needed for tabs (keep `isChatOpen`/`isParticipantsOpen`/`toggle*` working for existing callers).

**Interfaces — Produces:** `<PanelContainer open onOpenChange tab onTabChange>` → phone: Expressive `bottom-sheet` (~72% height, drag handle, swipe to dismiss); tablet: `side-sheet` from right over stage; desktop: docked 340px panel inside the stage row (`bg-surface rounded-tile`). Header "Messages"/"People" with close `X`; Expressive `tabs` "Chat" | "People · {n}".

- [ ] **Step 1:** Build `PanelContainer`; wire open state to existing store toggles; Esc/scrim/swipe close it.
- [ ] **Step 2:** ChatPanel restyle: bubbles (others `surface-container-high`, mine `primary-container`), sender + time, receipts, typing indicator, message reactions, delete own message, file attach (`Paperclip`) with progress (Expressive `progress`), composer pill with filled `SendHorizontal` button. Every existing data-channel feature keeps working; no protocol change.
- [ ] **Step 3:** ParticipantsPanel restyle with Expressive `list` + `avatar`; mic/camera/hand state icons; pin action.
- [ ] **Step 4:** EmojiPicker on tokens inside an Expressive popover/menu surface.
- [ ] **Step 5:** Verify build/lint; two windows: send text, emoji reaction, file, delete; open/close at 360 (swipe down), 800, 1280 in 3 themes; daylight sheet text readable.
- [ ] **Step 6:** Commit `feat(panels): chat and people as sheet/side-sheet/docked panel`.

---

### Task 6: Toasts and post-call screen

**Branch:** `feat/feedback-screens` from `feat/side-panels`.

**Files:** Modify `src/components/Toaster.tsx`, `src/components/PostCallScreen.tsx`.

- [ ] **Step 1:** Toaster renders store `toasts` through Expressive `toast` (keep `addToast(message, type)` API and auto-dismiss); position bottom-center above the control bar on phone (respect safe area), bottom-left on desktop.
- [ ] **Step 2:** PostCall: centered Expressive `card` — "You left the meeting", duration if known, filled "Rejoin" (reload) and tonal "Return to home" (`/`), small `ThemePicker`.
- [ ] **Step 3:** Verify build/lint; trigger copy-link, join/leave toasts, leave the call; 360/1280 × 3 themes.
- [ ] **Step 4:** Commit `feat: Expressive toasts and post-call screen`.

---

### Task 7: Mobile polish — safe areas, dynamic height, landscape, More badge

**Branch:** `feat/mobile-polish` from `feat/feedback-screens`.

**Files:** Modify `src/components/MeetingRoom/index.tsx`, `ControlBar.tsx`, `TopBar.tsx`, `VideoGrid.tsx`, `PreJoinScreen/*`, `src/index.css`.

- [ ] **Step 1:** Meeting root uses `h-dvh`; top bar padding `env(safe-area-inset-top)`, control bar `env(safe-area-inset-bottom)`, sides `env(safe-area-inset-left/right)`.
- [ ] **Step 2:** Phone landscape (`max-height: 500px` and landscape orientation): control bar becomes a vertical rail on the right (Expressive toolbar vertical), stage fills the rest; panel opens as side-sheet instead of bottom sheet.
- [ ] **Step 3:** Phone More button shows Expressive `badge` with `unreadChatCount` when > 0 and chat is closed.
- [ ] **Step 4:** Verify in devtools device mode: iPhone SE (375×667), iPhone 14 Pro (393×852, notch), Pixel 7 landscape; nothing under notch/home bar; build/lint.
- [ ] **Step 5:** Commit `feat(mobile): safe areas, landscape rail, unread badge on More`.

---

### Task 8: Keep screen awake during calls

**Branch:** `feat/wake-lock` from `feat/mobile-polish`.

**Files:** Create `src/hooks/useWakeLock.ts`, `src/hooks/useWakeLock.test.ts`; modify `src/components/MeetingRoom/index.tsx` (one call).

**Interfaces:** `useWakeLock(active: boolean): void` — requests `navigator.wakeLock.request('screen')` when `active`, re-requests on `visibilitychange` → visible, releases on inactive/unmount; does nothing if `'wakeLock' in navigator` is false; swallows rejections (no toast).

- [ ] **Step 1: Failing tests** (renderHook from `@testing-library/react`, add as dev dep): no `navigator.wakeLock` → no throw; with a mock, `request` called once when active, `release` called on unmount; rejected `request` → no throw.
- [ ] **Step 2:** FAIL → implement → PASS. Call `useWakeLock(phase === 'inmeeting')` in MeetingRoom.
- [ ] **Step 3:** Verify tests/build/lint. Commit `feat: keep screen awake during calls`.

---

### Task 9: Front/back camera switch (droppable)

**Branch:** `feat/camera-switch` from `feat/wake-lock`.

**Files:** Create `src/lib/camera.ts`, `src/lib/camera.test.ts`; modify `src/hooks/useMediaStream.ts`, `src/components/MeetingRoom/MoreMenu.tsx`.

**Interfaces:**
- `canSwitchCamera(videoInputs: Pick<MediaDeviceInfo,'deviceId'>[], isScreenSharing: boolean): boolean` — true only when ≥ 2 inputs and not screen sharing.
- `useMediaStream().flipCamera(): Promise<void>` — gets a new **video-only** track with `facingMode` toggled (`'user'` ↔ `'environment'`), builds a new `MediaStream` from the existing audio track(s) + new video track, preserves `track.enabled` from `isVideoOff`, stops the old video track, `setLocalStream(newStream)`. useWebRTC's existing localStream effect replaces the sender track on every peer (no change to useWebRTC expected).

- [ ] **Step 1: Failing tests** for `canSwitchCamera`: 0 inputs false; 1 false; 2 true; 2 while sharing false.
- [ ] **Step 2:** FAIL → implement → PASS. Implement `flipCamera`.
- [ ] **Step 3:** Check that blur re-applies after a flip: read the blur effect in `useWebRTC.ts` (~line 196). If its deps don't include `localStream`, the flip must turn blur off and on again (`setVideoEffect('none')` then `'blur'`) — do that in the MoreMenu handler, not in useWebRTC. Self-view mirroring: mirror only when facing `'user'`.
- [ ] **Step 4:** MoreMenu shows "Switch camera" (`SwitchCamera` icon) only when `canSwitchCamera(...)`; devices read via existing `getDevices()` on menu open.
- [ ] **Step 5:** Verify tests/build/lint; on a real phone (or Chrome devtools with two virtual cameras): flip while in a call with a second window — remote sees the new camera, audio uninterrupted; flip with blur on keeps blur; option hidden while sharing.
- [ ] **Step 6:** Commit `feat(mobile): switch between front and back camera`.

---

### Task 10: Cleanup and docs

**Branch:** `chore/expressive-cleanup` from `feat/camera-switch`.

**Files:** Modify `package.json`, `src/index.css`, `DESIGN.md`, `CLAUDE.md`; delete `src/components/ui/button.ts` (old CVA), `tailwind.config.ts` and `components.json` if unused by Tailwind v4/Expressive, `src/assets/react.svg`, `src/assets/vite.svg` if unreferenced.

- [ ] **Step 1:** `grep -rn "@radix-ui\|components/ui/button'\|bg-cloud\|text-ink\|text-steel\|bg-canvas\|hairline\|bg-primary-tint" src` → zero hits (fix stragglers). Then `npm uninstall @radix-ui/react-tooltip @radix-ui/react-dropdown-menu class-variance-authority` (keep CVA if Expressive components import it).
- [ ] **Step 2:** Delete the old Meta-derived `@theme` color block from `src/index.css`.
- [ ] **Step 3:** Rewrite `DESIGN.md`: Expressive foundation, the three themes and seeds, stage tokens, breakpoints and per-breakpoint layouts, icon rules (Lucide), a11y rules. Update `CLAUDE.md` "Styling" section to point at it and list the theme mechanism; add `npm test` to Commands and drop "There is no test suite".
- [ ] **Step 4:** Verify `npm test`, `npm run build`, lint ≤ baseline; full smoke test: two windows, all three themes, 360 and 1280.
- [ ] **Step 5:** Commit `chore: remove old design system, document Expressive themes`.

---

### Task 11: Merge into main locally

- [ ] **Step 1:** `git switch main`, then for each branch in table order: `git merge --no-ff <branch> -m "Merge <branch>"`. (Stacked branches → each merge is a fast-forwardable superset; `--no-ff` keeps one merge commit per feature for history.)
- [ ] **Step 2:** On `main`: `npm test`, `npm run build`, lint ≤ baseline.
- [ ] **Step 3:** Do not push. Report branch list and final `git log --oneline --graph -15`.
