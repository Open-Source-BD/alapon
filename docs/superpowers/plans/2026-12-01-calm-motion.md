# Calm Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every visible state change in Alapon moves with Expressive's Calm (`standard`) timing instead of snapping.

**Architecture:** The store is untouched. UI parts display a "transitioned" copy of the state they show (`useTransitionedValue`), updated inside the browser's View Transition (`runViewTransition` → `flushSync`), so several store calls in one tick become one animation. Animations are CSS on `::view-transition-*` pseudo-elements plus `@starting-style` for small enters; Expressive's own components follow via `data-motion="standard"`.

**Tech Stack:** React 19 (`flushSync` from `react-dom`), View Transitions API, CSS `@starting-style`, Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-01-calm-motion-design.md`

## Branching (owner instruction)

One branch per task, stacked; merge all into `main` locally with `--no-ff` at the end. Never push.

| Task | Branch |
|---|---|
| 0 | `docs/calm-motion` (from `main`) |
| 1 | `feat/motion-foundation` |
| 2 | `feat/motion-screens` |
| 3 | `feat/motion-stage` |
| 4 | `feat/motion-panel` |
| 5 | `feat/motion-details` |
| 6 | merge into `main` |

## Global Constraints

- Timing: only `--ex-motion-standard-*` CSS variables (spatial default ≈317ms, spatial fast ≈224ms, effects default ≈231ms, effects fast ≈150ms). No hard-coded ms or cubic-beziers.
- No bounce, no travel > 24px, total stagger ≤ 100ms.
- `prefers-reduced-motion: reduce` → View Transitions run as ≤100ms opacity only; `@starting-style` enters disabled.
- No View Transition support → update applied immediately, no error.
- `view-transition-name` values unique on the page at all times.
- No store behavior change; no WebRTC/signaling change; no new dependency.
- `pnpm test`, `pnpm build` pass; `pnpm lint` ≤ 24 problems.

## Review Focus

1. **Burst of changes** (two people join in the same second; leave = `reset` + `setPhase`) → one transition per render, final state always correct — Task 1 test "coalesces several changes in one render".
2. **A transition is skipped or rejected** (another starts, tab hidden) → displayed value still ends at the latest store value — Task 1 test "applies the update even if the transition is skipped".
3. **Someone leaves while displayed** → their tile animates out instead of vanishing first; no crash on a missing peer — Task 3 test on `retainLeaving`.
4. **Phone/tablet chat open** → no page-wide transition (sheet animates itself) — Task 4 check `panelTransitionKey` returns null below desktop.
5. **Browser without `types` support** (Chrome 111–124 accept only a callback) → still animates or applies, never throws — Task 1 test "falls back to callback form".

---

### Task 0: Commit spec and plan
- [ ] `git switch -c docs/calm-motion`; `git add docs/superpowers && git commit -m "docs: calm motion spec and plan"` (with Co-Authored-By line).

### Task 1: Motion foundation

**Branch:** `feat/motion-foundation`

**Files:** Create `src/lib/viewTransition.ts`, `src/lib/viewTransition.test.ts`, `src/hooks/useTransitionedValue.ts`, `src/hooks/useTransitionedValue.test.tsx`, `src/styles/motion.css`. Modify `index.html` (`data-motion="standard"` on `<html>`), `expressive.json` (`"motionScheme": "standard"`), `src/index.css` (`@import "./styles/motion.css";` after themes).

**Interfaces — Produces:**
- `type TransitionType = 'screen' | 'layout' | 'panel' | 'theme'`
- `shouldAnimate(o: { supported: boolean; reducedMotion: boolean }): boolean`
- `runViewTransition(update: () => void, opts?: { type?: TransitionType; doc?: Document }): void` — uses `doc.startViewTransition({ update: () => flushSync(update), types: [type] })` when `types` is supported, else `doc.startViewTransition(() => flushSync(update))`; catches any thrown error and calls `update()`; attaches `.catch(() => {})` to `ready`/`finished`/`updateCallbackDone` promises.
- `useTransitionedValue<T>(value: T, key: (v: T) => string, type: TransitionType, enabled = true): T`

- [ ] **Step 1: Failing tests** `viewTransition.test.ts`:
  - `shouldAnimate({supported:true, reducedMotion:false})` → true; reducedMotion true → false; supported false → false.
  - with no `startViewTransition` on a fake doc → `update` called synchronously once.
  - with a fake `startViewTransition` that records its arg and calls `arg.update()` → update called once, `types` equals `['layout']`.
  - "falls back to callback form": fake that throws `TypeError` when given an object, works with a function → update called exactly once.
  - "applies the update even if the transition is skipped": fake whose returned `finished`/`ready` reject → no unhandled rejection, update applied.
- [ ] **Step 2:** `pnpm test` → FAIL (module missing). Implement. → PASS. (Reduced motion via `matchMedia('(prefers-reduced-motion: reduce)')`, guarded for jsdom.)
- [ ] **Step 3: Failing tests** `useTransitionedValue.test.tsx` (renderHook, fake `document.startViewTransition` that calls the update synchronously and counts calls):
  - initial render returns the value, no transition.
  - value with same key but new object → returned immediately, no transition.
  - key change → one transition, returned value is the new one after it.
  - "coalesces several changes in one render": rerender with key A→C (skipping B) inside one `act` → exactly one transition.
  - `enabled=false` → new value returned with no transition.
- [ ] **Step 4:** FAIL → implement (store displayed value in state; `useLayoutEffect` comparing `key(value)` to `key(displayed)`; when different call `runViewTransition(() => setDisplayed(value), {type})`; same key → keep in sync without transition) → PASS.
- [ ] **Step 5:** `motion.css`: default group/old/new timing from Calm vars; reduced-motion block; `@keyframes` `vt-enter` (opacity 0, scale .92), `vt-exit` (opacity 0, scale .96), `vt-fade-in`, `vt-fade-out`, `vt-scale-in` (scale .98). Root (`::view-transition-old(root)`/`new(root)`) default = plain crossfade with effects default.
- [ ] **Step 6:** Set `data-motion="standard"`; confirm in browser that a menu/sheet opens with Calm timing (computed `--ex-spring-spatial-default-duration` ≈ 317ms on `<html>`).
- [ ] **Step 7:** `pnpm test`, `pnpm build`, `pnpm lint`. Commit `feat(motion): Calm scheme, view-transition helper and hook`.

### Task 2: Screens and theme

**Branch:** `feat/motion-screens`

**Files:** Modify `src/App.tsx`, `src/components/ThemePicker.tsx`, `src/components/MeetingRoom/MoreMenu.tsx` (Appearance radio), `src/components/PostCallScreen.tsx`/screen roots only if a wrapper is needed, `src/styles/motion.css`.

**Interfaces — Consumes:** Task 1 `useTransitionedValue`, `runViewTransition`.

- [ ] **Step 1:** In `App.tsx` render from `const shownPhase = useTransitionedValue(phase, (p) => screenOf(p), 'screen')` where `screenOf` maps `idle|prejoin|joining → 'lobby'`, `inmeeting → 'call'`, `left → 'left'` (so prejoin↔joining doesn't animate). Export `screenOf` from `src/lib/viewTransition.ts` and unit-test the mapping.
- [ ] **Step 2:** CSS for `:active-view-transition-type(screen)`: old root `vt-fade-out` effects-fast; new root `vt-fade-in` + `vt-scale-in` effects-default, delayed by effects-fast × 0.5.
- [ ] **Step 3:** Theme: callers call `runViewTransition(() => setTheme(t), { type: 'theme' })` (ThemePicker + MoreMenu). CSS for `theme` type: root crossfade effects default, no transform.
- [ ] **Step 4:** Browser check: lobby → (setup script) call → leave; theme switch on post-call. Record a short frame capture (screenshots at 0/100/250ms) to confirm intermediate frames exist. `pnpm test/build/lint`. Commit `feat(motion): fade-through between screens, theme crossfade`.

### Task 3: Stage (tiles)

**Branch:** `feat/motion-stage`

**Files:** Create `src/lib/stageMotion.ts`, `src/lib/stageMotion.test.ts`. Modify `src/components/MeetingRoom/VideoGrid.tsx`, `VideoTile.tsx`, `src/styles/motion.css`.

**Interfaces — Produces:**
- `tileTransitionName(uid: string): string` → `'tile-' + uid` with chars outside `[A-Za-z0-9_-]` replaced by `_`.
- `layoutKey(l: StageLayout): string` — kind + ordered uid lists (+ cols/pip), stable.
- `retainLeaving<T>(cache: Map<string,T>, live: Map<string,T>, shownUids: string[]): Map<string,T>` — returns data for every shown uid: live if present, else last cached; updates cache with live.

- [ ] **Step 1: Failing tests** `stageMotion.test.ts`: name sanitizing (`'a-b_c'` kept, `'x.y z'` → `'tile-x_y_z'`); `layoutKey` equal for same layout, different when a uid is added, when pin changes, when kind changes; `retainLeaving` keeps a removed uid's last data while still shown and drops it once not shown.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** `VideoGrid`: `const shown = useTransitionedValue(stage, layoutKey, 'layout')`; render `shown`; tile data via `retainLeaving` (cache in a ref). `VideoTile` root gets `style={{ viewTransitionName: tileTransitionName(uid), viewTransitionClass: 'tile' }}` (only when `uid` set).
- [ ] **Step 4:** CSS: `::view-transition-group(.tile)` spatial default; `::view-transition-new(.tile):only-child` `vt-enter` spatial default; `::view-transition-old(.tile):only-child` `vt-exit` effects fast.
- [ ] **Step 5:** Browser check with the fake call: add a peer, remove a peer, pin, toggle grid, start presenting — frames at 0/150/300ms show motion; final layout correct; Review Focus 1–3 (two `addPeer` in one tick → final 2 tiles added, one transition). `pnpm test/build/lint`. Commit `feat(motion): tiles glide, enter and leave`.

### Task 4: Desktop chat panel

**Branch:** `feat/motion-panel`

**Files:** Modify `src/components/MeetingRoom/SidePanel/PanelContainer.tsx`, `src/lib/stageMotion.ts` (+test), `src/styles/motion.css`.

**Interfaces — Produces:** `panelTransitionKey(breakpoint: Breakpoint, sideways: boolean, open: boolean, tab: 'chat'|'people'): string | null` — `null` unless desktop and not sideways; else `${open}:${tab}`.

- [ ] **Step 1: Failing tests:** desktop open chat → `'true:chat'`; phone → `null`; tablet → `null`; sideways → `null`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** PanelContainer docked branch renders from `useTransitionedValue({open, tab}, …, 'panel', enabled = key !== null)`; aside gets `viewTransitionName: 'side-panel'`. Stage tiles already named → they glide to make room.
- [ ] **Step 4:** CSS: `::view-transition-new(side-panel):only-child` slide in 24px from right + fade (spatial default); `old(side-panel):only-child` reverse (effects fast); tab switch = crossfade.
- [ ] **Step 5:** Browser check at 1280: open/close chat, switch tab; at 360/800: sheet opens with no page transition (`document.getAnimations()` on `::view-transition` = none). Commit `feat(motion): desktop chat panel slides in`.

### Task 5: Small enters

**Branch:** `feat/motion-details`

**Files:** Modify `src/styles/motion.css`, `ControlBar.tsx` (reaction bar class), `VideoTile.tsx` + `ParticipantsPanel.tsx` (hand badge class), `ChatPanel.tsx` (bubble class), `PreJoinScreen/DeviceSettings.tsx`.

- [ ] **Step 1:** Utility classes in `motion.css`: `.enter-rise` (opacity 0→1, translateY 8px→0, effects default, via `@starting-style`), `.enter-pop` (opacity + scale .8→1). Disabled under reduced motion.
- [ ] **Step 2:** Apply: reaction bar `.enter-rise`; hand badges `.enter-pop`; chat bubbles `.enter-rise` only for messages that arrive while the panel is open (bubble mounted after first panel render — track with a ref of initial message ids).
- [ ] **Step 3:** DeviceSettings: replace `hidden` with a `grid-template-rows: 0fr ↔ 1fr` + opacity transition (spatial default), keep `aria-expanded`; collapsed content `inert`.
- [ ] **Step 4:** Browser check each; reduced-motion emulation (`page.emulateMedia({reducedMotion:'reduce'})`) shows no movement. `pnpm test/build/lint`. Commit `feat(motion): small elements fade and rise in`.

### Task 6: Merge
- [ ] Final whole-branch review (fresh reviewer), fix Critical/Important with tests.
- [ ] `git switch main`; merge each branch in table order with `--no-ff`; `pnpm test`, `pnpm build`, `pnpm lint` on `main`. Do not push.
