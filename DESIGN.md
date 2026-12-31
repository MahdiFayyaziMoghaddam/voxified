# Voxified — Design Specification

Source of truth: **the implemented UI** (`src/`). Visual language derives from the original Figma file **voxified** (`vUNTcZOJVCl0ZQ8gz3fH1w`, page `Page 1` `0:1`: Listener Dashboard `1:2`, History `1:127`, Voice Command Modal `1:254`, Settings `1:311`), revised by later product decisions: Settings is out of scope, history is a flat in-memory feed, and voice commands are `title + PowerShell command`.

---

## 1. Purpose

Voxified is a local, always-listening voice → text desktop app (Tauri + React). It keeps a microphone hot via the browser Web Speech API, splits continuous speech into paragraphs after a 2 s pause, prepends them to a live transcript feed, matches configured voice commands at the start of completed paragraphs and runs the matched PowerShell command through Tauri IPC (`execute_powershell`), and keeps a searchable, exportable history of paragraphs for the current app session.

Current surfaces:

| Surface | Job |
| --- | --- |
| **Listener Dashboard** | Toggle continuous listening, watch the live paragraph feed, manage voice commands (title + PowerShell command). |
| **History** | Search this session's paragraphs by text, export them as plain text. |
| **Voice Command Modal** | Create or edit one command: title (trigger) + PowerShell command. |

Settings (`1:311`) is **out of scope for now** — no tab, no screen; the Figma frame remains a reference for a future round.

## 2. Design principles

1. **Dark, quiet console.** Near-black violet canvas, one accent hue (violet), emerald reserved for "matched/success", red reserved for errors/destructive. No imagery, no gradients.
2. **One measurement system.** Listener column max 1024px, feed/commands/history max 768px, dialog 512px; `px-6 pt-8 pb-16` page padding, 12/16/24/48px stack gaps. Do not stretch edge-to-edge.
3. **Violet means active / live.** Violet border + deep-violet fill = active, selected, live. Neutral `#2c263b` border = resting.
4. **Monospace for machine data.** Timestamps, command text and the command textarea use Red Hat Mono; UI copy and paragraphs use Inter.
5. **Pills for status, rounded rectangles for containers.** Full radius for nav pill, chips, switches, orb; 12/16/24px for controls/cards/dialog.
6. **Motion only where the product is live.** The listening orb is the single focal object, with a CSS equalizer while listening. Everything else is a 150ms colour transition; honour `prefers-reduced-motion`.
7. **Every clickable thing looks clickable.** All interactive controls use `cursor-pointer`; disabled controls use `disabled:cursor-not-allowed disabled:opacity-50`.

---

## 3. Design tokens

Dark-only. Implemented in `src/index.css` (`@theme inline` + `:root`). The shadcn variable names are kept; values are hex.

### 3.1 Colour

| Role | Token | Hex | Used for |
| --- | --- | --- | --- |
| Canvas / background | `--background` | `#0d0b14` | Page background, preview box, modal shadow colour |
| Surface (card) | `--card` | `#171321` | Cards, nav pill, dialog, command rows, history cards |
| Surface raised | `--secondary` | `#1e192b` | Inputs, textarea, secondary/outline buttons, boxed icon buttons, icon-button hover, active nav item |
| Deep accent | `--accent` / `--brand-deep` | `#23005c` | Count badge bg, brand-mark tile bg |
| Primary (violet-700) | `--primary` | `#6d28d9` | Primary buttons, switch-on track, orb core, modal backdrop orb |
| Brand (violet-500) | `--brand` (ring `--ring`) | `#8b5cf6` | Active borders, live dot, switch-on border, focus ring, equalizer bars |
| Brand soft (violet-300) | `--brand-soft` | `#c4b5fd` | Mono timestamps/commands, active nav text, icon accents, orb border, equalizer bars |
| Brand tint (violet-100) | `--brand-tint` | `#e9ddff` | Count badge text |
| Text primary | `--foreground` | `#f5eefc` | Headings, body, values |
| Text muted | `--muted-foreground` | `#aea9b6` | Labels/helper copy, placeholders, inactive nav, resting icons, idle status |
| Border | `--border` | `#2c263b` | 1px borders and dividers |
| Success | `--success` | `#10b981` | "Mic Ready", matched-command chip, "→ Runs in PowerShell", matched dots |
| Destructive | `--destructive` | `#ef4444` | Error orb / error status pill |
| White | `--primary-foreground` | `#ffffff` | Primary button label, switch thumb, orb mic glyph, checkbox tick |

Effects in use:

- Header: `bg-background/90 backdrop-blur-[24px]`, 1px bottom border, `sticky top-0 z-20`.
- Listening orb: halo `bg-brand/5 border border-brand` at `-inset-4` (128px behind a 96px orb); glow `shadow-[0_0_40px_rgba(139,92,246,0.3)]`.
- Modal: overlay `bg-background/90`; dialog `shadow-[0_0_64px_rgba(13,11,20,0.9)]`; dimmed backdrop orb `size-28 rounded-full border border-brand bg-primary opacity-25`.
- Prefix/suffix names outside shadcn: `--color-brand`, `--color-brand-soft`, `--color-brand-tint`, `--color-brand-deep`, `--color-success`, `--color-destructive-foreground`, `--radius-compact: 0.375rem`, `--font-sans: "Inter Variable", "Inter", …`, `--font-mono: "Red Hat Mono", …`.

### 3.2 Radius, layout, motion

- Radius with `--radius: 0.75rem`: 12px = `rounded-lg` (controls, buttons, cards, command rows, history cards), 16px = `rounded-2xl` (live transcript cards), 24px = `rounded-3xl` (dialog), full = pills/nav/switch/orb, 6px = `rounded-compact` (inline icon buttons).
- Page shells: shell is `h-screen flex-col overflow-hidden`; header 65px fixed; `<main>` scrolls (`flex-1 overflow-y-auto`). Listener `max-w-[1024px] px-6 pt-8 pb-16 gap-12`; History `max-w-[768px] px-6 pt-8 pb-16 gap-4`.
- Control heights: inputs/select 40, buttons 38, primary "Add Command" 30, icon buttons 32 (36 modal close), switch 44×24, checkbox 18×18.
- Borders: always 1px; `border-brand` when active/selected/live/primary or focused, else `border-border`.
- Focus: `focus-visible:ring-[3px] focus-visible:ring-ring/50` (ring `#8b5cf6` at 50%); inputs also `focus-visible:border-ring`; buttons keep shadcn's `focus-visible:border-ring`.
- Cursor: every interactive element (brand link, nav tabs, orb, primary/outline buttons, icon buttons, switch, modal backdrop, selects) carries `cursor-pointer`; disabled controls use `disabled:cursor-not-allowed` (no `pointer-events-none`, so the cursor applies). Text inputs/textarea keep the native text cursor; the dialog panel resets to `cursor-auto`.

**Equalizer (listening only)** — `src/components/mic-orb.tsx` + `src/index.css`:

- Two pulse rings on the orb edge (`absolute inset-0 rounded-full border border-brand`, classes `orb-ring` / `orb-ring orb-ring-delay`): keyframes `vox-orb-ring` scale 1→1.7, opacity .55→0, 2.2s ease-out infinite, second ring delayed 1.1s.
- 12 radial bars around a 96px orb (at 60–72px from centre, `w-[3px] h-3`, alternating `bg-brand` / `bg-brand-soft`, rotated `i·30°`, stagger `animationDelay: (i % 4) * 0.14s`): keyframes `vox-orb-bar` scaleY .35→1, 0.9s ease-in-out infinite.
- All decorative elements are absolutely positioned inside the 96px wrapper → no layout shift.
- `@media (prefers-reduced-motion: reduce)`: rings stop at opacity .2 (second ring hidden), bars static at scaleY .6.

### 3.3 Typography

Installed via `main.tsx`: `@fontsource-variable/inter` (index.css) and `@fontsource/red-hat-mono` (400, 500). Material Symbols from Figma was dropped; its two glyphs map to lucide `Mic` / `Zap`.

| Role | Style | Use |
| --- | --- | --- |
| Page heading (H1) | Inter 600 22/28, −0.25px | Orb status ("Listening...", "Paused", "Microphone unavailable"). History has an `sr-only` h1 |
| Dialog title | Inter 600 22/28, −0.25px | "Add Voice Command" / "Edit Voice Command" |
| Section heading (H2) | Inter 600 18/24, −0.1px | "Voxified", "Live Transcriptions", "Voice Commands" |
| Live paragraph | Inter 400 16/26 | Transcript cards on the Dashboard |
| Body / history paragraph | Inter 400 14/22 | History cards, inputs, button labels |
| Field/row label | Inter 500 14/20 | Modal labels, command title, button labels |
| Micro / eyebrow / chip | Inter 500 12/16, +0.2px | Nav tabs, status pill, matched chip, count badge, preview line |
| Mono data | Red Hat Mono 400 12/16 | Timestamps; matched chip is Inter |
| Mono command | Red Hat Mono 500 13/18 (`font-mono` on the list row / textarea) | Command snippet in rows, command textarea, preview line |

---

## 4. Shared app shell header

`src/components/app-header.tsx`. Present on both screens.

```
header  h=65  sticky top-0 z-20  bg #0d0b14/90  backdrop-blur 24  border-bottom 1px #2c263b
└─ Container  max-w 1024  h=64  px=24  flex row  space-between  items-center
   ├─ Brand button  (click → Listener)  gap 8  cursor-pointer
   │  ├─ Mark 32×32  rounded-lg (12)  bg #23005c  border 1px #8b5cf6  → 5-stroke waveform SVG 20px, stroke #c4b5fd
   │  └─ "Voxified"  Inter 600 18/24 −0.1px  #f5eefc
   ├─ Nav pill  bg #171321  rounded-full  border 1px #2c263b  padding 4  gap 4
   │  └─ "Listener" | "History"  Inter 500 12/16 +0.2px  px-4 py-1.5  rounded-full  cursor-pointer
   │       inactive: border-transparent text #aea9b6  hover:text-foreground
   │       active:   bg #1e192b  border 1px #8b5cf6  text #c4b5fd   aria-current="page"
   └─ Status pill  h 26  bg #1e192b  rounded-full  border 1px  px-4  gap 1
        dot 8×8 rounded-full + label  Inter 500 12/16 +0.2px
```

Status pill states (`StatusPill`, `src/components/status-pill.tsx`), driven by `App`'s `micState`:

| `MicStatus` | Label | Border / text / dot |
| --- | --- | --- |
| `ready` | "Mic Ready" | `border-success text-success` / `bg-success` (Figma state; not currently passed by App) |
| `listening` | "Listening" | `border-brand text-brand-soft` / `bg-brand` |
| `idle` | "Paused" | `border-border text-muted-foreground` / `bg-muted-foreground` |
| `error` | "Mic Error" | `border-destructive text-destructive` / `bg-destructive` |

`AppHeader` props: `active: Screen`, `onNavigate(screen)`, `status?: MicStatus` (default `"ready"`). `Screen = "listener" | "history"`.

---

## 5. Screens

### 5.1 Listener Dashboard (`src/screens/listener-dashboard.tsx`, Figma `1:2`)

```
div  1024 max-w  px-6 pt-8 pb-16  flex col  gap-48px
├─ Section (aria-label "Live microphone control")  flex col items-center  gap-4  py-2
│  ├─ MicOrb  96×96 wrapper
│  │    listening: halo 128 (-inset-4, bg-brand/5, border-brand) + 2 pulse rings + 12 radial bars (see §3.2)
│  │               button 96×96 rounded-full bg #6d28d9 border #c4b5fd glow  Mic 28px white
│  │    idle:      button rounded-full bg #1e192b border #2c263b  Mic muted  (no halo/rings/bars)
│  │    error:     button rounded-full bg #ef4444 border #ef4444  Mic white
│  │    button: cursor-pointer  aria-pressed={listening}  aria-label="Toggle continuous listening"
│  └─ H1 (status)  Inter 600 22/28 −0.25px  #f5eefc   ("Listening..." | "Paused" | "Microphone unavailable")
├─ Section (aria-label "Live transcriptions")  768 max-w centred  flex col  gap-4
│  ├─ Header row  flex items-center gap-2
│  │  ├─ "Live Transcriptions"  Inter 600 18/24 −0.1px
│  │  └─ count badge: rounded-full  bg #23005c  border 1px #8b5cf6  px-2  text 12/16 #e9ddff  (transcripts.length)
│  └─ If empty: dashed 2xl box  "Nothing captured yet"
│     Else list gap-4  → TranscriptCard (min-h 142, bg-card, rounded-2xl, p-6, flex col gap-2)
│        header: dot 8×8 (live: bg-brand · matched: bg-success · settled: bg-muted-foreground)
│                time  mono 12/16 #c4b5fd   + CommandChip when matchedCommand
│                right: boxed IconButton 32 (bg-secondary, border) → Copy, aria-label "Copy paragraph"
│        text:  Inter 400 16/26  #f5eefc
│        live = first card (index 0) → border-brand; other cards border-border
└─ Section (aria-label "Voice commands")  768 max-w centred  border-top 1px  pt-6  gap-4
   ├─ Header row  space-between
   │  ├─ "Voice Commands"  Inter 600 18/24 −0.1px
   │  └─ Button "Add Command"  30px  primary (#6d28d9, border #8b5cf6, rounded-lg)  Plus 16 + label 14/20 white
   └─ If empty: dashed row  "No commands yet — add one to trigger actions from speech"
      Else rows gap-2: min-h 50  bg-card  rounded-lg  border  padding 8×16  space-between
         left (min-w-0 flex-1): title Inter 500 14/20 #f5eefc (shrink-0)
                                command snippet red-hat-mono 13/18 #c4b5fd, single-line truncated (title tooltip = full command)
         right: ghost IconButtons (Pencil "Edit <title>", Trash2 "Delete <title>") + Switch ("Toggle <title> command")
```

- Matched chip (`CommandChip`): pill h 22, `border-success text-success bg-secondary`, `Zap` 12px + name, 12/16 +0.2px.
- The live (interim) paragraph is rendered first, timed from when the preview began (`HH:MM`, stable while it updates), violet border/dot, no matched chip; committed paragraphs sit below it, newest first.

### 5.2 History (`src/screens/history.tsx`, Figma `1:127`)

Flat feed of the current session's paragraphs — no sessions, titles, dates, grouping, selection, checkboxes, per-paragraph delete or copy, or timeline.

```
div  768 max-w  px-6 pt-8 pb-16  flex col  gap-4
├─ h1.sr-only  "History"
├─ Header row  flex  gap-3  (compact)
│  ├─ Search input  flex-1  h-10  bg-card  rounded-lg  border 1px  pl-[41px] pr-4  text 14/22
│  │    Search icon 16px #aea9b6 at left-3  ·  placeholder "Search transcripts..."  ·  aria-label "Search transcripts"
│  └─ Button "Export"  outline  h-38  bg #1e192b  border #2c263b  rounded-lg  px-4  Download 16px #c4b5fd + label 14/20
├─ If paragraphs empty:      dashed 2xl box  "No paragraphs yet"
│  Else if filter hides all: dashed 2xl box  `No paragraphs match "<query>"`
│  Else list gap-3  → card  bg-card  rounded-lg  border 1px  p-4  flex col  gap-2
│        header: time red-hat-mono 12/16 #c4b5fd  + CommandChip when matchedCommand
│        text:   Inter 400 14/22  #f5eefc
```

- Filter is local state: `query.trim().toLowerCase()` substring match over `paragraph.text` (case-insensitive); empty query shows all.
- `History` props: `{ paragraphs: Paragraph[]; onExport: () => void }`.
- Export is the plain-text shortcut in `App`: `voxified-history.txt`, one block `[time] text` per paragraph, blank line between blocks (`Blob` + anchor download).

### 5.3 Voice Command Modal (`src/components/voice-command-modal.tsx`, Figma `1:254`)

```
div  fixed inset-0 z-50  flex centre  p-4  bg-background/90  cursor-pointer
├─ Dimmed orb  aria-hidden  absolute  size-28  rounded-full  border-brand  bg-primary  opacity-25  → Mic 40px white
└─ Dialog  role="dialog" aria-modal="true"  max-h calc(100dvh-32px)  w-[512px] max-w-[calc(100vw-32px)]
   bg-card  rounded-3xl  border 1px  p-6  shadow 0 0 64px #0d0b14/90  cursor-auto  flex col  overflow-y-auto
   ├─ Header  space-between  border-bottom  pb-4
   │  ├─ "Add Voice Command" | "Edit Voice Command"  Inter 600 22/28 −0.25px
   │  └─ boxed IconButton 36×36 (lg) → X, aria-label "Close modal"
   ├─ Form  py-6  flex col  gap-4
   │  ├─ Label "Title" 14/20 + input h-9  bg #1e192b  rounded-lg  border  px-4  text 14/22  (placeholder "Open YouTube")
   │  ├─ Label "Command" 14/20 + textarea rows 3  min-h 84  bg #1e192b  rounded-lg  border  px-4 py-2
   │  │    font-mono 13/18  resize-y  spellCheck=false  (placeholder "Start-Process https://youtube.com")
   │  ├─ Preview box  bg #0d0b14  rounded-lg  border  px-4 py-2
   │  │    "→ Runs in PowerShell"  Inter 500 12/16 +0.2px  #10b981
   │  └─ Footer  border-top  pt-4  justify-end  gap-2
   │       Cancel  outline  h-38 "Cancel"  ·  primary h-38 "Save Command"  (disabled until both fields non-empty after trim)
```

- `VoiceCommandDraft = { title: string; command: string }`; submit trims both.
- Save is disabled (with `disabled:opacity-50 disabled:cursor-not-allowed`) until `title.trim()` and `command.trim()` are both non-empty.
- Edit mode: same dialog with title "Edit Voice Command", pre-filled title/command.
- Modal behaviour: mount focuses the Title input; `Escape` closes; backdrop `mousedown` on the overlay closes; `Tab`/`Shift+Tab` are trapped inside the dialog (focusable query); on unmount focus returns to the previously focused element (if still connected). While open, `App` marks the shell wrapper `inert` + `aria-hidden`.

### 5.4 Settings — out of scope for now

No Settings tab or screen. Figma frame `1:311` (audio options, retention, clear history) is the reference if this returns. No settings state or controls exist in the app.

---

## 6. Component inventory (implemented)

| Component | File | Notes |
| --- | --- | --- |
| `AppHeader` | `src/components/app-header.tsx` | Brand link, 2-tab nav pill, `StatusPill`. Props `{ active, onNavigate, status? }`. |
| `StatusPill` | `src/components/status-pill.tsx` | `{ status?: MicStatus }`; four label/colour states (§4). |
| `MicOrb` | `src/components/mic-orb.tsx` | `{ state?: MicState, onToggle? }`; halo + pulse rings + 12 equalizer bars when listening; exports `ORB_LABELS`. |
| `TranscriptCard` | `src/components/transcript-card.tsx` | `{ time, text, matchedCommand?, live?, onCopy?, className? }`; min-h 142, violet border when live; dot colour live/match/settled; boxed Copy icon button. |
| `CommandChip` | `src/components/command-chip.tsx` | `{ name, className? }`; pill with `Zap`. |
| `IconButton` | `src/components/icon-button.tsx` | `{ label, icon, variant?: "boxed" \| "ghost", size?: "md" \| "lg", disabled?, onClick? }`; boxed = 32/36 bg-secondary bordered, ghost = transparent 32; cursor-pointer / disabled cursor-not-allowed. |
| `Switch` | `src/components/switch.tsx` | `<button role="switch" aria-checked>`; ON `bg-primary border-brand` + white thumb, OFF `bg-card border-border` + muted thumb; `disabled:cursor-not-allowed`. |
| `Button` (shadcn) | `src/components/ui/button.tsx` | Base has `cursor-pointer` and `disabled:cursor-not-allowed`; primary/outline/destructive variants styled per screen via className. |
| `VoiceCommandModal` | `src/components/voice-command-modal.tsx` | Props `{ mode?: "create" \| "edit", initialValue?, onClose?, onSave? }`; exports `VoiceCommandDraft`. Focus trap/restore, Esc + backdrop close. |
| `ListenerDashboard` | `src/screens/listener-dashboard.tsx` | Props `{ micState?, onToggleMic?, transcripts?, commands?, onAddCommand?, onEditCommand?, onDeleteCommand?, onToggleCommand?, onCopyTranscript? }`. |
| `History` | `src/screens/history.tsx` | Props `{ paragraphs, onExport }`; local search state. |
| `App` | `src/App.tsx` | Owns screen, `micState`, paragraphs, commands, modal, speech controller/splitter wiring. |

Icons (`lucide-react`): `Mic` (orb, modal context), `Copy`, `Zap`, `Plus`, `Pencil`, `Trash2`, `Download`, `Search`, `X`. Brand waveform is an inline 5-stroke SVG (`#c4b5fd`).

Types live in `src/types/index.ts`:

```ts
export type Screen = "listener" | "history";
export type MicStatus = "ready" | "listening" | "idle" | "error";
export type MicState = "listening" | "idle" | "error";
export type Paragraph = { id: string; time: string; text: string; matchedCommand?: string };
export type VoiceCommand = { id: string; title: string; command: string; enabled: boolean };
```

Demo data was removed; the app starts with `micState = "idle"`, `paragraphs = []`, `commands = []`.

---

## 7. Behaviour notes

**Speech & paragraphs** (`src/lib/speech.ts`, `src/lib/paragraph-splitter.ts`, `src/lib/sound.ts`, `src/App.tsx`)

- Speech uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `continuous = true`, `interimResults = true`, language `en-US`). The final transcript accumulates across auto-restarts for the whole listening session; interim text is shown live as the first card only.
- Only **final** speech results feed the paragraph splitter (`onText(combined, isFinal)` → splitter only when `isFinal`); interim results just update the live card, so commands/paragraphs never commit on interim text.
- `PARAGRAPH_PAUSE_MS = 2000`: a paragraph is emitted when 2 s pass since the last final transcript update (200 ms tick interval while listening). Stopping listening flushes any pending text immediately.
- Emitted paragraphs are appended newest-first to `paragraphs`; the interim text is cleared. Starting a new listening session resets the transcript offset and pending text. Timestamps are `HH:MM` via `toLocaleTimeString`.
- Speech errors in `{ not-allowed, service-not-allowed, audio-capture, language-not-supported }` are fatal → `micState = "error"`; unsupported or start/restart failures also map to error. Non-fatal ends/errors auto-restart after a backoff (`RESTART_DELAY_MS = 500`, doubling up to `MAX_RESTART_DELAY_MS = 4000`) and give up listening after `MAX_CONSECUTIVE_ERRORS = 5` consecutive non-fatal errors.
- A short two-tone WebAudio blip plays on the user's toggle intent, before start/stop takes effect (`playToggleSound`, 660/880 Hz, best-effort).

**Voice command matching & execution** (`src/lib/command-matcher.ts`, `src/lib/ipc.ts`)

- After a paragraph is emitted, `matchCommand(text, commands)` checks commands in order: only `enabled` commands with non-empty normalized title and command are considered; matching is case-insensitive on trimmed/collapsed-whitespace text; the command **title must appear at the start of the paragraph**, followed by a word boundary (or end of text); the **longest matching title wins**.
- On a match, the paragraph stores `matchedCommand = command.title` and `executeCommand(command.command)` invokes Tauri's `execute_powershell` with the literal trimmed command (runs in a new PowerShell window). Execution failures are logged to the console only.
- Saving a command adds it enabled; editing keeps its id/enabled flag; Deleting removes it immediately.
- Commands are matched only against completed (emitted) paragraphs, never the interim live text.

**History**

- Paragraphs live in React state only for the current app session — never persisted; closing the app clears them. History shows committed paragraphs only (no interim card).
- Search is local to the History screen; Export downloads all paragraphs (regardless of the active filter) as plain text.

**Clipboard & export**

- Copy (Dashboard paragraph cards) uses `navigator.clipboard.writeText`; failures are swallowed. Export uses a `Blob` + `<a download="voxified-history.txt">`; marked as a shortcut in `App`.

**Keyboard & focus**

- Modal: focus moves to Title on mount, Tab traps, Esc/backdrop close, focus restores to trigger; background shell is `inert` + `aria-hidden` while open.
- All icon-only buttons carry `aria-label`s; switches use `role="switch"` + `aria-checked` and labels "Toggle <title> command"; nav uses `aria-current="page"`; the orb has `aria-pressed` and "Toggle continuous listening"; sections have `aria-label`s.

---

## 8. Assets & node IDs

- No raster assets. Brand mark = inline SVG (Figma waveform nodes `1:8` / `1:133` / `1:317`), favicon = the same waveform on a `#23005c` tile as an inline data URI in `index.html` (`<title>Voxified</title>`).
- Icons are lucide-react components (Material Symbols from Figma dropped).
- Figma frame node IDs (reference only; session-specific): Listener Dashboard `1:2`, History `1:127`, Voice Command Modal `1:254`, Settings `1:311` (not implemented).

---

## 9. Gaps & proposals

Remaining gaps / deliberate shortcuts in the current implementation:

1. **Card fade-out after 15 s (from the original Figma design) is not implemented.** Transcript cards never auto-expire; the in-memory list grows for the whole session.
2. **Web Speech API availability.** `src/lib/speech.ts` depends on the browser WebView's `SpeechRecognition` / `webkitSpeechRecognition`. On a Tauri WebView2 runtime where that API is missing (or the network/OS speech service unavailable), it reports `unsupported` and the app lands in the `error` state ("Microphone unavailable" / "Mic Error"); there is no separate "browser unsupported" message or retry guidance beyond clicking the orb again.
3. **No persistence.** Commands and history are in-memory only; there is no storage/IPC persistence and no Settings screen (audio options, retention, clear history are out of scope). Closing the app loses everything.
4. **`Mic Ready` status is unreachable.** `StatusPill` still defines `ready` (default prop of `AppHeader`/`StatusPill`), but `App` passes `MicState` only, so the pill shows "Paused" at launch, "Listening", or "Mic Error". A "ready but not listening" distinction would need a fourth state or a mapping change.
5. **Interim paragraph details.** The live card never shows a matched chip (matching happens on commit only).
6. **Command execution feedback.** Failed `execute_powershell` calls only `console.warn`; no toast/inline error. Delete command is immediate with no confirmation or undo.
7. **Hover/active states.** Hover is minimal (secondary buttons `hover:bg-secondary/80`, primary `hover:bg-primary/90`, icons/links `hover:text-foreground`, icon buttons `hover:bg-secondary/60`); no pressed/active styles, no hover tooltips on icon buttons (labels are `aria-label` only), and Switch has no disabled usage yet.
8. **Clipboard secure-context.** `navigator.clipboard` needs a secure/Tauri origin; failures are silently ignored (no copied confirmation).
9. **Export is a shortcut.** Plain-text `voxified-history.txt` only (no format choice, exports even when empty — produces an empty file), and the "Shortcut" comment in `App` flags the intended replacement.
10. **Responsive.** Desktop-oriented fixed measures (1024/768 columns, header `max-w-[1024px]`); no mobile layout beyond min-width/wrap/truncate behaviour; long commands truncate in rows.
11. **Search is simple substring.** History search matches paragraph text only (not timestamps or command names), and there is no history grouping by date/session.
