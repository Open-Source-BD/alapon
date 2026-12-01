# Alapon UI/UX redesign on Expressive — design

Date: 2026-11-30 · Status: draft for approval (builder check done)

## Intent and why

The owner's words: the current design "looks slop" and "doesn't cover responsive".
They want the whole UI rebuilt on **Expressive** (https://expressive.grenishrai.pro,
Material 3 Expressive for React 19 + Tailwind v4) so people "feel and get a better
experience", on phones as well as desktop.

They reviewed three visual directions in mockups (phone at 360px + desktop) and
decided to **ship all three as user-selectable themes** rather than pick one.

## Goals

- Every screen rebuilt with Expressive components and tokens: PreJoin (lobby),
  MeetingRoom (top bar, video stage, tiles, control bar, reactions, emoji picker),
  Chat and People panels, Toaster, PostCall screen, loading screen, Wordmark.
- Proper responsive behavior on phone (≥320px), tablet and desktop, matching the
  approved mockups (below).
- Three themes the user can switch at any time, persisted on-device:
  - **A · Night** (default): dark everywhere, cyan-teal seed (≈ `#4fd8eb` primary in dark).
  - **B · Daylight**: light lobby, panels and sheets; the video stage stays dark. Blue seed (≈ `#415f91`).
  - **C · Warm**: dark, coral seed (≈ `#ffb59e` primary in dark), bolder shapes —
    scalloped "cookie" avatars, larger corner radius on tiles (32px vs 24px).
- Icons: **Lucide** (`lucide-react`, already a dependency). No emoji as UI icons.
- Expressive motion: spring transitions, icon buttons that morph round → rounded-square
  when toggled on/pressed. Reduced motion respected.
- Fonts self-hosted (no Google Fonts request).

## Non-goals

- No change to WebRTC, signaling, data-channel protocol, recording, blur, file transfer
  logic, except the optional camera-switch extension below. Store gains only a `theme`
  field (and whatever overlay-open state the Esc guard needs).
- No new features beyond the small UX extensions listed below (no captions, no breakout
  rooms, etc.). Every existing feature keeps working.
- No arbitrary seed-color picker for users — exactly three curated themes.
- No raising `MAX_PARTICIPANTS`.

## Anti-goals (would be a failure even if it "works")

- Anything that sends data off-device (font CDN, analytics, remote theme fetch). The
  Expressive code is copied into the repo; nothing loads from its site at runtime.
- Controls that overflow, overlap or shrink below 44px touch targets on a 320–360px phone.
- Losing accessibility already present: every control keeps `aria-label`, toggles keep
  `aria-pressed`, keyboard shortcuts (Ctrl+D, Ctrl+E, Esc) keep working, visible focus rings.
- A theme that is unreadable somewhere (e.g. B's light sheet text on dark stage colors).

## Constraints

- Stack: Vite + React 19 + TS + Tailwind v4 (`@import "tailwindcss"` in `src/index.css`) —
  meets Expressive's requirements.
- `useWebRTC` is called once in `MeetingRoom/index.tsx`; the redesign must not move or
  duplicate it. Props flow stays the same.
- Verification is `npm run build` + `npm run lint` (24 pre-existing lint errors exist;
  don't add new ones) + two browser windows on one room URL, checked at 360px, 768px
  and 1280px widths in all three themes.
- `CLAUDE.md`'s "Styling" section and `DESIGN.md` are rewritten to describe the new
  system (semantic Expressive tokens, three themes, Lucide), replacing "Midnight Signal"
  and the Meta-derived tokens currently in `src/index.css`.

## Approaches considered

1. **Full Expressive adoption (chosen).** Run the Expressive CLI, add the needed
   components, generate one token set per theme, rebuild every screen. Gains a11y and
   motion from the library and one consistent system; costs a full UI rewrite (~2.5k
   lines) and adds Base UI as a dependency.
2. Expressive tokens + motion only, restyle existing hand-built components. Fewer new
   deps, but loses the library's keyboard/screen-reader handling and only half-uses it.
3. Lobby first, meeting room later. Lower risk per step, but the app looks like two
   products in between.

Owner picked approach 1.

## Decided design

### Setup
- `npx @grenishrai/expressive init` with CSS motion engine (no Motion/GSAP dependency),
  expressive motion scheme. Components copied into `src/components/ui/` (exact folder is
  the CLI's/builder's call), tokens into `src/lib/expressive/`.
- Components to add (minimum): `button`, `icon-button`, `toolbar`, `bottom-sheet`,
  `side-sheet` (or a docked panel built from tokens), `text-field`, `select`, `switch`,
  `tabs`, `chip`, `menu`, `tooltip`, `snackbar` or `toast`, `dialog`, `avatar`, `badge`,
  `loading`, `card`, `list`, `button-group` (theme switcher), `theme-provider`.
- Remove `@radix-ui/react-tooltip`, `@radix-ui/react-dropdown-menu`, the CVA
  `components/ui/button.ts`, and the old `@theme` tokens once nothing uses them.
- Fonts: self-host via an npm font package (e.g. `@fontsource-variable/figtree`);
  remove the Google Fonts `<link>`s from `index.html`.

### Themes
- Three token sets, each generated from its seed. A and C use the dark scheme; B uses
  the light scheme for surfaces plus a fixed dark "stage" token set.
- Applied via an attribute on `<html>` (e.g. `data-theme="night|daylight|warm"`), set
  before first paint (inline script in `index.html` reading `localStorage`) to avoid a
  flash. Stored in `localStorage` key `alapon-theme`; also mirrored in the Zustand store.
- Stage tokens (video background, tile, on-stage text, speaking ring) exist in every
  theme so the video stage is always dark.
- Theme picker = a 3-option connected button group, placed in:
  - PreJoin, below the join form (small, secondary).
  - In-call "More" menu → "Appearance" with the same three options.

### Responsive layouts (from approved mockups)
Breakpoints: phone `< 640px`, tablet `640–1023px`, desktop `≥ 1024px`.

**Phone — PreJoin**
```
 alapon            [🔒 abc-defg-hij]
┌───────────────────────────────┐
│ You                           │   camera preview, ~3:4, rounded
│            (S)                │
│     [mic] [cam] [blur]        │   toggles overlaid at bottom
└───────────────────────────────┘
 Ready to join?
 (R)(N) Rafi and Nadia are in the call
 Your name  [ Shaon            ]
 [        Join now  →          ]   full width, 56px
      🔗 Copy invite link
 (device selects + theme picker below, collapsed)
```
Desktop PreJoin: two columns (preview left, form right), same content.

**Phone — In call (3 people)**
```
 [abc-defg-hij  ⧉]
┌───────────────────────────────┐
│  Rafi (speaking ring)         │
├───────────────────────────────┤
│  Nadia            ┌────┐      │   your self-view = PiP in corner
│                   │You │      │
└───────────────────┴────┴──────┘
 [mic] [cam] [hand] [⋮]  [ leave ]   5 controls, 48px, leave wider
```
- Overflow actions (present, react, blur, record, layout, pop-out, people, chat,
  appearance) move into the "More" menu / sheet on phone.
- Chat and People open as a **bottom sheet** (~72% height, drag handle, Chat | People tabs).

**Desktop — In call**
- Top bar: wordmark left; room chip right ("Peer-to-peer · code" + copy).
- Stage: existing layout rules kept (auto 1:1 with self PiP, grid, spotlight/pin with
  filmstrip, presenter spotlight).
- Chat/People dock as a 340px right panel (stage shrinks), with Chat | People tabs.
- Bottom bar: time + code left; centered floating toolbar (mic, cam, present, react,
  hand, more, leave); People and Chat toggles right with unread badge.

**Tablet:** desktop layout; the panel overlays the stage as a side sheet instead of
docking. Control bar shows mic, cam, present, react, hand, more, leave.

### Phone stage layout (owner decided)
- On phones (`< 640px`) your self-view is always a corner PiP (draggable to any corner is
  builder's call). Others: 1 → fills stage; 2–3 → stacked in one column; 4 → 2×2 grid.
- Pin / presenter spotlight on phones: spotlighted tile fills the stage, others in a
  horizontal strip above the control bar; self stays PiP.
- Tablet/desktop keep today's `VideoGrid` rules.
- The phone top bar shows only the room chip (no switch-camera button — see extensions).

### Small UX extensions (owner allowed extending missing features of this kind)
Kept to on-device, UI-level gaps that a mobile-ready meeting app is expected to have:
- **Safe areas:** respect `env(safe-area-inset-*)` (notch, home indicator); use `100dvh`
  so mobile browser chrome doesn't hide the control bar. `viewport-fit=cover` in `index.html`.
- **Landscape phone:** stage beside a vertical control rail instead of bottom bar.
- **Keep screen awake** during a call via the Screen Wake Lock API (silently skipped if
  unsupported); released on leave.
- **Unread badge** on the phone "More" button when chat is behind it.
- **Swipe to dismiss** chat/people sheet (Expressive bottom-sheet behavior).
- **Front/back camera switch on phones** — shown in the More menu only when the device
  reports 2+ cameras. Uses the existing `replaceTrack` path (same as blur/screen share);
  blur re-applies on the new track; disabled while screen sharing. This is the one
  extension that touches media code; it ships as its own last step so it can be dropped
  without affecting the redesign.

### Keyboard (my call — builder check)
- Esc closes the topmost open overlay (menu, sheet, dialog, select, emoji picker) and
  stops there. Only when nothing is open does Esc leave the call (today's behavior).
  Implement as a guard in the ControlBar keydown handler (e.g. ignore if the event was
  already handled / `defaultPrevented`, or if an overlay is open per store state).
- Room chip uses a neutral icon (e.g. `ShieldCheck` with "Peer-to-peer" text or `Link2`)
  — never a claim of end-to-end encryption (frame E2E is disabled; see CLAUDE.md).

### Components and states
- Icon buttons: round at rest; "on" toggles (mic on) use primary color + rounded-square
  shape; "off" states (muted, camera off) use error-container + rounded-square; leave is a
  wide pill in error color. Press morphs shape (Expressive behavior).
- Tiles: `--radius` 24px (C: 32px), speaking = inset primary ring, name pill bottom-left
  (primary-filled when speaking), raised hand badge top-left, mic-off icon in name pill,
  signal bars kept.
- Avatars: Expressive `avatar`; C uses the cookie shape for everyone, A/B use circles
  (self avatar may use cookie in all themes, as in the mockups — builder's call).
- Toasts: Expressive snackbar/toast, bottom-center, above the control bar.
- Reactions overlay and emoji picker restyled on tokens; float animation kept.
- PostCall: centered card with Rejoin (filled) and Home (tonal).

## Left to the builder

- Exact Expressive component variants, file locations, and how CLI output is organized.
- Whether tablet panel is `side-sheet` or a docked panel at narrower width.
- Exact token values beyond the seeds (generated by Expressive).
- Breaking work into commits/PRs.

## References
- Mockups: `.superpowers/brainstorm/18073-1796051560/content/phone-desktop-v3.html`
  (gitignored; local only). Generator: approved screenshots reflect it.
- Expressive registry: https://expressive.grenishrai.pro/r/index.json
