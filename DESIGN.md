# Voxified — Design Specification

Source of truth: Figma file **voxified** (`vUNTcZOJVCl0ZQ8gz3fH1w`), page **Page 1** (`0:1`), 4 frames, 1280×1024 each.
Extracted 2026-12-30 via figma-console MCP (structure, fills, strokes, effects, typography, exported vector paths) and the four live screenshots. Implementation status: **spec only — no screens built yet.**

> The Figma file contains no components, variants, variables, styles, hidden layers, image fills or standalone annotation/sticky nodes. Every screen is a hand-built auto-layout frame. Behaviour is encoded only in layer names and UI labels (§7).

---

## 1. Purpose

Voxified is a local, always-listening voice → text desktop app (Tauri). It keeps a microphone hot, turns continuous speech into paragraph "cards" in real time, matches configured trigger phrases (voice commands) inside those paragraphs to run actions (open URL, save note, web search), and keeps a searchable session history with export and retention controls.

Four surfaces:

| Surface | Job |
| --- | --- |
| **Listener Dashboard** | Start/stop continuous listening, watch live paragraph cards fade in, see/manage voice commands. |
| **History** | Search transcripts by date, pick a session, select paragraphs, copy/delete, export. |
| **Voice Command Modal** | Create or edit one command: trigger phrase → action type → destination, with a live "how it will match" preview. |
| **Settings** | Audio/transcription options, command trigger behaviour, data retention + clear history. |

## 2. Design principles

1. **Dark, quiet console.** Near-black violet canvas, one accent hue (violet), emerald reserved for "good/matched/ready", red reserved for destructive. No gradients (none exist in the file), no decorative imagery.
2. **One measurement system.** Content columns are 1024 (Dashboard/History), 768 (Settings), 512 (dialog); everything inside is a 12-col grid or a simple stack. Keep those measures; do not stretch content edge-to-edge.
3. **Violet means active / interactive.** Violet border + deep-violet fill = selected, active, enabled, latest. Neutral `#2c263b` border = resting.
4. **Monospace for machine data.** Timestamps, durations and trigger phrases use Red Hat Mono; UI copy and paragraphs use Inter.
5. **Pills for status, rounded rectangles for containers.** Full radius for nav/pills/switches/orb; 12/16/24px radii for controls/cards/panels.
6. **Calm motion only where the product is live:** the listening orb is the single focal object; the "fade" language in copy (`Fades after 15s`) is real product behaviour, not decoration.

---

## 3. Design tokens

The design is **dark-only**. The existing shadcn neutral theme in `src/index.css` should be re-pointed to these values (apply to `:root`, or force `.dark` on `<html>`).

### 3.1 Colour (hex from Figma)

| Role | Hex | Used for |
| --- | --- | --- |
| Canvas / background | `#0d0b14` | Page background, timeline dot ring, preview box bg, modal shadow colour |
| Surface (card) | `#171321` | Cards, panels, sections, nav pill, dialog |
| Surface raised (input / secondary btn) | `#1e192b` | Inputs, selects, secondary & icon buttons, selected timeline card, session item (selected), active nav item |
| Surface deep accent | `#23005c` | Count badge bg, selected action tile bg, brand mark bg |
| Primary (violet-700) | `#6d28d9` | Primary buttons, switch-on track, orb core, checkbox/selected checkbox |
| Brand / accent border (violet-500) | `#8b5cf6` | Active borders, dot indicators, switch-on border, primary button border, focus/progress dot |
| Brand soft (violet-300) | `#c4b5fd` | Monospace trigger phrases, timestamps, nav active text, icon accents on secondary buttons, badge/status dots on violet |
| Brand tint (violet-100) | `#e9ddff` | Count badge text, selected action label |
| Text primary | `#f5eefc` | Headings, body, input values |
| Text muted | `#aea9b6` | Labels, helper text, placeholders, inactive nav, icons in resting buttons |
| Border | `#2c263b` | 1px resting borders, dividers (header bottom, card top borders, timeline track) |
| Success (emerald-500) | `#10b981` | "Mic Ready" pill, matched-command chip, "→ Saves to …", matched timeline dot |
| Destructive (red-500) | `#ef4444` | "Clear History" button bg |
| Destructive text | `#1c1c1c` | "Clear History" label (dark on red, contrast ≈ 4.8:1) |
| White | `#ffffff` | Primary button label, switch thumb, orb/mic glyph, checkbox tick |
| Chevron stroke (in design) | `#6b7280` | Select caret — off-palette; see §9 |

Opacity / effects actually used:

- Header: `#0d0b14` at 90% + `backdrop-filter: blur(24px)`, 1px bottom border.
- Orb halo: `#8b5cf6` at 5%, 1px `#8b5cf6` border, diameter 128 behind a 96 orb (−16px outset).
- Orb glow: `box-shadow: 0 0 40px #8b5cf6` at 30%.
- Dialog shadow: `box-shadow: 0 0 64px #0d0b14` at 90%.
- Modal backdrop in the design is a stand-in dimmed orb at 25% opacity; real overlay = see §9.

### 3.2 Proposed CSS variables (`src/index.css`)

Keep shadcn's variable names so existing `Button`/`Card` classes pick the theme up; add the violet/success extras. Values are hex — valid inside the current `@theme inline` var() indirection.

```css
:root {
  --radius: 0.75rem;                 /* rounded-lg = 12px */

  --background: #0d0b14;
  --foreground: #f5eefc;
  --card: #171321;
  --card-foreground: #f5eefc;
  --popover: #171321;
  --popover-foreground: #f5eefc;
  --primary: #6d28d9;
  --primary-foreground: #ffffff;
  --secondary: #1e192b;
  --secondary-foreground: #f5eefc;
  --muted: #1e192b;
  --muted-foreground: #aea9b6;
  --accent: #23005c;
  --accent-foreground: #e9ddff;
  --destructive: #ef4444;
  --destructive-foreground: #1c1c1c;
  --border: #2c263b;
  --input: #2c263b;
  --ring: #8b5cf6;

  /* Voxified extras */
  --brand: #8b5cf6;          /* active border, dots, switch-on border */
  --brand-soft: #c4b5fd;     /* mono text, icon accents */
  --brand-tint: #e9ddff;     /* selected tile label */
  --brand-deep: #23005c;
  --success: #10b981;
}
```

Add to the `@theme inline` block:

```css
--color-brand: var(--brand);
--color-brand-soft: var(--brand-soft);
--color-brand-tint: var(--brand-tint);
--color-brand-deep: var(--brand-deep);
--color-destructive-foreground: var(--destructive-foreground);
--color-success: var(--success);
--radius-compact: 0.375rem; /* 6px: inline list icon buttons, checkbox */
--font-sans: "Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif;
--font-mono: "Red Hat Mono", ui-monospace, monospace;
```

Radius usage with `--radius: 0.75rem` — the 12px control/card radius from Figma maps to `rounded-lg`, the 16px card/panel radius to `rounded-2xl` (or `rounded-xl`, both 16px), the 24px dialog to `rounded-3xl`, pills/switches/orb to `rounded-full`, and the 6px inline-icon/checkbox radius to `rounded-compact`. Sections below name the utility so code and spec agree. (`tw-animate-css` already imported for motion.)

### 3.3 Typography

Fonts in Figma: **Inter**, **Red Hat Mono**, **Material Symbols Outlined** (only for two glyphs: `mic`, `bolt`). None are installed in the repo yet — see §9.

| Token | Family / weight | Size / line-height | Tracking | Use |
| --- | --- | --- | --- | --- |
| Page title (H1) | Inter Semi Bold 600 | 28 / 36 | −0.4px | "History", "Settings" |
| Dialog title | Inter Semi Bold 600 | 22 / 28 | −0.25px | "Add Voice Command", "Listening…" |
| Section heading (H2) | Inter Semi Bold 600 | 18 / 24 | −0.1px | "Voxified", "Live Transcriptions", "Voice Commands", "Morning Architecture Sync", settings section headings |
| Body large (live paragraph) | Inter Regular 400 | 16 / 26 | 0 | Live transcript card text |
| Body (history/modal) | Inter Regular 400 | 14 / 22 | 0 | History paragraph text, select values, action labels, session subtitle |
| Body small | Inter Regular 400 | 14 / auto | 0 | Search placeholder (rendered 17px high) |
| Label | Inter Medium 500 | 14 / 20 | 0 | Buttons, field labels, tab-like labels |
| Toggle label | Inter Medium 500 | 16 / 22 | 0 | "Auto-listen on launch", "Clean filler words", "Trigger only on completed paragraphs" |
| Micro / eyebrow | Inter Medium 500 | 12 / 16 | +0.2px | Nav items, "Mic Ready", chips ("Create note"), badge text, "Fades after 15s", "Today · Dec 26", "Dec 26 · 11:28 AM – 11:42 AM", "Copy selected (2)", "14m 22s" (durations are mono) |
| Action-tile label | Inter Medium 500 | 12 / 16 | +0.2px | "Open URL", "Save Note", "Web Search" tiles |
| Mono data | Red Hat Mono Regular 400 | 12 / 16 | 0 | Timestamps, durations |
| Mono trigger (list) | Red Hat Mono Medium 500 | 13 / 18 | 0 | `"Open YouTube"`, `"Create note"`, `"Search for"`, input value `Create note` |
| Mono trigger (inline preview) | Red Hat Mono Regular 400 | 12 / 16 | 0 | `Create note` inside the live match preview |

Glyph substitutes: `mic` (28px / 40px) → `lucide-react` `<Mic />`; `bolt` (12px) → `<Zap />`.

### 3.4 Spacing, layout, borders, motion

- Screen: 1280×1024 reference; header 65px; content vertically scrolls naturally (design's odd bottom paddings 90 / 150 / 392 are frame-fillers — use `pb-10`-ish, content-driven).
- Horizontal gutters: 128px (Dashboard/History main column = 1024), 256px (Settings main = 768).
- Grid: 12 columns, 16px gap in History filter row (8 / 4 cols), 24px gap in History body (4 / 8 cols). Settings form rows: 2 equal columns, 16px gap.
- Stack gaps: 4px label→control and inside chips; 8px header rows, card gap in stacks, button rows; 16px section inner gap; 24px between page blocks and section padding; 48px between Dashboard sections.
- Component paddings: card 24; small card 16; command row 8×16; control height 40 (36 for modal text input, 38 for buttons, 30 for "Add Command"/date-nav active pill, 32 for icon buttons, 26 for "Copy selected", 24 for switch 44×24).
- Borders: always 1px inside. `#8b5cf6` if the element is active/selected/primary/on, else `#2c263b`. Dividers are section-level borders implemented as bottom/top/left strokes, not separate elements (Figma frames named `VerticalBorder`, `HorizontalBorder`, `Header`, `Label`, `Footer`).
- Focus: not designed → use `--ring` (`#8b5cf6`) 3px ring, visible only on `:focus-visible`.
- Motion: not designed. Suggest ≤150ms ease for hover/press, 200–300ms for card enter/fade, honour `prefers-reduced-motion`.

---

## 4. Shared app shell header

Repeated verbatim in all three full screens (Dashboard `1:3`, History `1:128`, Settings `1:312`).

```
header  h=65  fill #0d0b14/90  backdrop-blur 24  border-bottom 1px #2c263b
└─ Container  1024 wide centred  h=64  px=24  flex row  space-between  items-center
   ├─ Brand link  (gap 8)
   │  ├─ Mark 32×32  rounded-lg(12)  bg #23005c  border 1px #8b5cf6  → waveform vector 20px stroke #c4b5fd
   │  └─ "Voxified"  Inter 600 18/24 −0.1px  #f5eefc
   ├─ Nav pill  255×40  bg #171321  rounded-full  border 1px #2c263b  padding 4  gap 4
   │  ├─ "Listener" | "History" | "Settings"   Inter 500 12/16 +0.2px   padding 6×16  rounded-full
   │  │    inactive: text #aea9b6, no bg, 28px tall
   │  │    active:   bg #1e192b  border 1px #8b5cf6  text #c4b5fd  30px tall
   └─ Status pill  h=26  bg #1e192b  rounded-full  border 1px #10b981  padding 4×16  gap 4
      ├─ dot 8×8 #10b981 rounded-full
      └─ "Mic Ready"  Inter 500 12/16 +0.2px  #10b981
```

Active tab per screen: Listener / History / Settings respectively.

---

## 5. Screens

### 5.1 Listener Dashboard — `1:2` (1280×1024)

Fill: `#0d0b14` (a `#ffffff` base fill is under it — ignore). Structure:

```
Frame 1280×1024  bg #0d0b14
├─ Shared App Shell Header (1:3)                         see §4, active = Listener
└─ Main:margin  px=128
   └─ Main  1024 wide  padding 32 24 90 24  flex col  gap 48
      ├─ Section – Live microphone control (1:24)  flex col  items-center  gap 16  py 8
      │  ├─ Orb wrapper 96×96 (margin 4 top/bottom)
      │  │  ├─ Halo 128×128 at (−16,−16)  rounded-full  bg #8b5cf6/5%  border 1px #8b5cf6
      │  │  └─ Button – Toggle continuous listening (1:28)  96×96  rounded-full  bg #6d28d9  border 1px #c4b5fd
      │  │        shadow 0 0 40px #8b5cf6/30%   icon Mic 28px #ffffff
      │  └─ Heading 1 – Status (1:31): "Listening..."   Inter 600 22/28 −0.25px  #f5eefc
      ├─ Section – Live Transcriptions Stream (1:33)  768 wide centred  flex col  gap 16
      │  ├─ Header row  space-between
      │  │  ├─ "Live Transcriptions"  Inter 600 18/24 −0.1px  #f5eefc
      │  │  │  + count badge 26×22  rounded-full  bg #23005c  border 1px #8b5cf6  px 8  text "2" 12/16 #e9ddff
      │  │  └─ "Fades after 15s"   Inter 500 12/16 +0.2px  #aea9b6
      │  └─ List  gap 16   (cards are 768 wide, radius 16, padding 24, gap 8, min-h 142)
      │     ├─ Paragraph Card 1 (1:44)  bg #171321  border 1px #8b5cf6  (latest / live)
      │     │  ├─ Header row (h 32) space-between items-center
      │     │  │  ├─ dot 8×8 #8b5cf6 + "11:42:18 AM"  Red Hat Mono 400 12/16  #c4b5fd
      │     │  │  └─ IconButton 32×32 rounded-lg bg #1e192b border 1px #2c263b → Copy 16px #aea9b6
      │     │  └─ Text  Inter 400 16/26  #f5eefc   (verbatim below)
      │     └─ Paragraph Card 2 · Matched Command (1:55)  bg #171321  border 1px #2c263b
      │        ├─ Header row
      │        │  ├─ dot 8×8 #10b981 + "11:42:04 AM" (same mono style)
      │        │  │  + Command chip: pill  h 22  bg #1e192b  border 1px #10b981  padding 2×8  gap 4
      │        │  │      Zap 12px #10b981 + "Create note"  Inter 500 12/16 +0.2px  #10b981
      │        │  └─ IconButton 32×32 (as above) → Copy 16px #aea9b6
      │        └─ Text  Inter 400 16/26  #f5eefc
      └─ Voice Commands Section (1:72)  768 wide centred  border-top 1px #2c263b  padding-top 24  flex col  gap 16
         ├─ Header row  space-between items-center
         │  ├─ "Voice Commands"  Inter 600 18/24 −0.1px  #f5eefc
         │  └─ Button "Add Command"  157×30  bg #6d28d9  border 1px #8b5cf6  rounded-lg  padding 4×16  gap 8
         │        Plus 16px #ffffff + label Inter 500 14/20 #ffffff
         └─ List  gap 8
            └─ Command row ×3  768×50  bg #171321  rounded-lg  border 1px #2c263b  padding 8×16  space-between items-center
               ├─ Left group  gap 8  wrap
               │  ├─ trigger  Red Hat Mono 500 13/18  #c4b5fd   (includes literal double quotes)
               │  └─ action   Inter 400 14/22  #aea9b6
               └─ Right group  gap 8  (h 32)
                  ├─ Edit button 32×32 rounded-[6px] (transparent) → Pencil 16px #aea9b6
                  ├─ Delete button 32×32 rounded-[6px] (transparent) → Trash2 16px #aea9b6
                  └─ Switch 44×24 rounded-full  ON: bg #6d28d9 border 1px #8b5cf6 thumb 16×16 #ffffff at right (inset 4)
```

**Copy (verbatim)**

- Title: `Listening...` (three ASCII periods in Figma; layer name says `Listening…`-style status)
- `Live Transcriptions` · badge `2` · `Fades after 15s`
- Card 1 timestamp `11:42:18 AM`; text:
  `Let's finalize the WebSocket reconnect backoff before Friday's release and verify that mobile Safari keeps the audio worklet alive during background tab switches.`
- Card 2 timestamp `11:42:04 AM`; chip `Create note`; text:
  `Create note Compare whisper-large-v3-turbo latency against our streaming endpoint on 30-second audio chunks.`
  (The leading `Create note ` is a separate styled segment in Figma — text node has a mixed style; treat as the matched trigger phrase. The hyphen in `30-second` sits where the design wraps the line.)
- `Voice Commands` · `Add Command`
- Rows: `"Open YouTube"` → `Open URL` · `"Create note"` → `Save Note` · `"Search for"` → `Web Search`. All three switches ON.

**States present / implied**

- Orb: only the **listening** state is drawn (violet fill, halo, glow, Mic white, heading `Listening...`). Layer names encode the contract: `Floating Microphone Orb (click to toggle)`, `Button - Toggle continuous listening`, `Heading 1 - Status → Listening...`.
- Paragraph card: **latest/matched** (`#8b5cf6` border, violet dot) vs **settled** (`#2c263b` border); **matched command** adds the emerald dot + command chip. Layer `Fades after 15s` + Settings `Live card fade-out: 15 seconds` = live cards expire after 15 s.
- Command row: edit, delete, toggle ON.
- Count badge reflects number of live cards (`2`).

---

### 5.2 History — `1:127` (1280×1024)

```
Frame 1280×1024  bg #0d0b14
├─ Shared App Shell Header (1:128)                         active = History
└─ Main:margin px=128
   └─ Main 1024 wide  padding 32 24 (bottom = content) 24  flex col  gap 24
      ├─ Page Title & Export (1:149)  row space-between items-center wrap gap 16
      │  ├─ "History"  Inter 600 28/36 −0.4px  #f5eefc
      │  └─ Button "Export"  102×38  bg #1e192b  border 1px #2c263b  rounded-lg  padding 8×16  gap 8
      │        Download 16px #c4b5fd + "Export"  Inter 500 14/20  #f5eefc
      ├─ Search & Date Filter (1:157)  12-col grid, 16px gap, h 40
      │  ├─ Input – Search transcripts (1:164)  cols 1–8 (728 wide)  h 40  bg #171321  rounded-lg  border 1px #2c263b
      │  │     Search 16px #aea9b6 at left (12,12)  ·  placeholder "Search transcripts..."  Inter 400 14/auto  #aea9b6  · text inset 41px
      │  └─ Options – Filter by date (1:158)  cols 9–12 (232 wide)  h 40  bg #171321  rounded-lg  border 1px #2c263b  padding 8×16
      │        "All dates"  Inter 400 14/22  #f5eefc   ·   ChevronDown 10px path in 21px box, stroke #6b7280 (see §9)
      └─ Two-Column Sessions + Timeline (1:172)  12-col grid, 24px gap
         ├─ Aside – Listening sessions (1:173)  cols 1–4 (309 wide)  flex col  gap 16
         │  ├─ Group "Today · Dec 26"  Inter 500 12/16 +0.2px  #aea9b6, then gap 8:
         │  │  └─ Session (selected)  309×82  bg #1e192b  border 1px #8b5cf6  rounded-lg  padding 16  gap 4
         │  │     ├─ row space-between: "Morning Architecture Sync" Inter 500 16/22 #f5eefc  ·  "14m 22s" Red Hat Mono 400 12/16 #c4b5fd
         │  │     └─ "18 paragraphs"  Inter 400 14/22  #aea9b6
         │  └─ Group "Yesterday · Dec 25"  same label style, then:
         │     └─ Session (resting)  309×82  bg #171321  border 1px #2c263b  rounded-lg  padding 16
         │        ├─ "Quick Voice Note"  ·  "02m 08s" Red Hat Mono 400 12/16 #aea9b6
         │        └─ "4 paragraphs"
         └─ Section – Session transcription timeline (1:196)  cols 5–12 (643 wide)
              bg #171321  rounded-2xl(16)  border 1px #2c263b  padding 24  flex col  gap 24
            ├─ Header (1:197)  row space-between items-center wrap  padding-bottom 16  border-bottom 1px #2c263b
            │  ├─ title block (gap 4): "Morning Architecture Sync" Inter 600 18/24 #f5eefc
            │  │                        "Dec 26 · 11:28 AM – 11:42 AM" Inter 500 12/16 +0.2px #aea9b6
            │  └─ actions row gap 8:
            │     ├─ Button "Copy selected (2)" 157×26  bg #1e192b  border 1px #2c263b  rounded-lg  padding 4×16  gap 4
            │     │     Copy 14px #c4b5fd + label Inter 500 12/16 +0.2px #f5eefc
            │     └─ IconButton "Delete selected" 32×32  bg #1e192b  border 1px #2c263b  rounded-lg  → Trash2 16px #aea9b6
            ├─ VerticalBorder (1:212)  border-left 1px #2c263b  padding-left 25  padding-bottom 24  flex col  gap 16
            │  ├─ Paragraph card (selected)  568 wide  bg #1e192b  rounded-lg  border 1px #8b5cf6  padding 16  gap 8
            │  │  ├─ header row: Checkbox 18×18 rounded-[6px] bg #6d28d9 + Check 16px white  ·  "11:42:18 AM" mono #c4b5fd
            │  │  │               right: Copy 32×32 icon btn (transparent, rounded-[6px]) + Trash2 32×32, icons #aea9b6
            │  │  └─ text  Inter 400 14/22  #f5eefc
            │  │     + timeline node: 10×10 dot at x = −28 (i.e. on the 1px border line), y 21, bg #8b5cf6, ring 2px #0d0b14
            │  └─ Paragraph card (selected, matched)  same box, border #8b5cf6
            │     ├─ header: Checkbox (checked) · "11:42:04 AM" · chip `⚡ Create note`
            │     │           chip: pill, bg #171321, border 1px #10b981, padding 2×8, Zap 12px #10b981 + "Create note" 12/16 +0.2px #10b981
            │     │           right: Copy + Trash2 icon buttons
            │     ├─ text  Inter 400 14/22  #f5eefc
            │     └─ timeline node: 10×10 dot bg #10b981, ring 2px #0d0b14
```

**Copy (verbatim)**

- `History` · `Export` · `Search transcripts...` · `All dates`
- `Today · Dec 26` · `Morning Architecture Sync` · `14m 22s` · `18 paragraphs`
- `Yesterday · Dec 25` · `Quick Voice Note` · `02m 08s` · `4 paragraphs`
- Timeline header: `Morning Architecture Sync` · `Dec 26 · 11:28 AM – 11:42 AM` · `Copy selected (2)`
- Paragraph 1: `11:42:18 AM` · `Let's finalize the WebSocket reconnect backoff before Friday's release and verify that mobile Safari keeps the audio worklet alive during background tab switches.`
- Paragraph 2: `11:42:04 AM` · chip `Create note` · `Create note Compare whisper-large-v3-turbo latency against our streaming endpoint on 30-second audio chunks.`
- (Times use `–` en dash between start/end; `·` middle dot in group labels and date/meta; hyphen `-` in `whisper-large-v3-turbo`, `30-second`.)

**States present / implied**

- Session item: **selected** (`#1e192b` + violet border) / **resting** (`#171321` + neutral border).
- Paragraph card: **selected** (violet border, `#1e192b` bg, checked checkbox) / resting (not drawn → proposal: `#171321` bg, `#2c263b` border, empty checkbox); **matched-command** chip; **timeline dot** emerald vs violet.
- Selection is multi-select: "Copy selected (2)", "Delete selected" reflect selection count.
- Search field with filters (date dropdown "All dates").
- Both cards in the mock are checked, so both dots appear; dots sit on the left rule.

---

### 5.3 Voice Command Modal — `1:254` (1280×1024, dialog state)

The frame is a 1280×1024 dashboard backdrop with the dialog centred. The only backdrop content drawn is a dimmed violet orb (112×112, `#6d28d9`, border `#8b5cf6`, `Mic` 40px, whole context layer at 25% opacity, node `1:255`/`1:256`) — a placeholder for "the app behind the modal".

```
Frame 1280×1024  bg #0d0b14  (flex centre)
├─ Dimmed Background Context (1:255)  opacity .25 — orb 112×112 + Mic 40px white
└─ Dialog – Centered Modal Overlay (1:259)  512 wide, h≈516  bg #171321  rounded-3xl(24)  border 1px #2c263b
   padding 24   shadow 0 0 64px #0d0b14/90%
   ├─ Header (1:260)  row space-between items-center  padding-bottom 16  border-bottom 1px #2c263b
   │  ├─ "Add Voice Command"  Inter 600 22/28 −0.25px  #f5eefc
   │  └─ IconButton "Close modal" 36×36  bg #1e192b  border 1px #2c263b  rounded-lg  → X 16px #aea9b6
   ├─ Form (1:266)  padding 24 0 24 0  flex col  gap 16
   │  ├─ Trigger phrase field
   │  │  ├─ label "Trigger phrase"  Inter 500 14/20  #f5eefc      (gap 4)
   │  │  └─ Input 462×36  bg #1e192b  rounded-lg  border 1px #2c263b  padding 8×16
   │  │        value "Create note"  Red Hat Mono 500 13/18  #f5eefc
   │  ├─ Action Type Selector (1:273)  flex col  gap 4
   │  │  ├─ label "Action type"  Inter 500 14/20  #f5eefc
   │  │  └─ 3 tiles, each 149×54, gap 8, rounded-lg, flex-col items-start justify-between, padding 8
   │  │     tile = icon 16px top-left + label Inter 500 12/16 +0.2px
   │  │     ├─ "Open URL"    resting: bg #1e192b border #2c263b, icon #aea9b6, text #f5eefc, ExternalLink
   │  │     ├─ "Save Note"   SELECTED: bg #23005c border #8b5cf6, icon #c4b5fd, text #e9ddff, FilePlus2 (note-add glyph)
   │  │     └─ "Web Search"  resting: as Open URL, Globe/Search glyph
   │  ├─ Destination field   (gap 4)
   │  │  ├─ label "Destination"  Inter 500 14/20  #f5eefc
   │  │  └─ Select 462×40  bg #1e192b  rounded-lg  border 1px #2c263b  padding 8×16
   │  │        value "Daily Scratchpad"  Inter 400 14/22  #f5eefc  ·  ChevronDown right (stroke #6b7280)
   │  └─ Live Match Preview (1:297)  462×60  bg #0d0b14  rounded-lg  border 1px #2c263b  padding 8×16  gap 4
   │     ├─ line 1:  `"` Inter 400 14/22 #f5eefc · `Create note` Red Hat Mono 400 12/16 #c4b5fd · ` Review Q1 roadmap"` Inter 400 14/22 #f5eefc
   │     └─ line 2:  "→ Saves to Daily Scratchpad"  Inter 500 12/16 +0.2px  #10b981
   └─ Footer (1:304)  row justify-end items-center  gap 8  padding-top 16  border-top 1px #2c263b
      ├─ Button "Cancel"        80×38   bg #1e192b  border 1px #2c263b  rounded-lg  padding 8×16  Inter 500 14/20 #f5eefc
      └─ Button "Save Command"  155×38  bg #6d28d9  border 1px #8b5cf6  rounded-lg  padding 8×24  Inter 500 14/20 #ffffff
```

**Copy (verbatim)**

- `Add Voice Command` · `Trigger phrase` · `Create note` · `Action type` · `Open URL` · `Save Note` · `Web Search` · `Destination` · `Daily Scratchpad`
- Preview line 1: `"Create note Review Q1 roadmap"` (the phrase `Create note` is violet monospace inside the quotes)
- Preview line 2: `→ Saves to Daily Scratchpad`
- `Cancel` · `Save Command`
- Layer names: `Link - Close modal`, `Label - Trigger Phrase Input`, `Action Type Selector`, `Label - Destination`, `Live Match Preview`, `Dialog - Centered Modal Overlay`.

**States present / implied**

- Action tile: **selected** (violet) vs **resting**; 3 fixed types: Open URL, Save Note, Web Search.
- Live preview reacts to the trigger phrase + selected action + destination: quotes the trigger phrase in mono, follows it with a sample spoken remainder (`Review Q1 roadmap`), and the second line states where the result lands (`→ Saves to Daily Scratchpad`).
- Trigger input is monospace (typed phrase is data, not prose).
- Save is primary; Cancel and X dismiss.
- Title is "Add Voice Command" — the same layout is the obvious host for **Edit** (Dashboard pencil / History) with title "Edit Voice Command" (proposal).

---

### 5.4 Settings — `1:311` (1280×1024)

```
Frame 1280×1024  bg #0d0b14
├─ Shared App Shell Header (1:312)                         active = Settings
└─ Main:margin px=256
   └─ Main 768 wide  padding 32 24 (bottom content) 24  flex col  gap 24
      ├─ "Settings"  Inter 600 28/36 −0.4px  #f5eefc
      ├─ Section 1: Audio & Transcription (1:335)  720 wide  bg #171321  rounded-2xl(16)  border 1px #2c263b  padding 24  gap 16
      │  ├─ "Audio & Transcription"  Inter 600 18/24 −0.1px  #f5eefc
      │  ├─ Row (2 equal cols 327, gap 16) — selects: h 40, bg #1e192b, rounded-lg, border 1px #2c263b, padding 8×16,
      │  │        label Inter 500 14/20 #f5eefc (gap 4), value Inter 400 14/22 #f5eefc, ChevronDown right (#6b7280)
      │  │  ├─ "Microphone"        → "Shure MV7 USB Podcast Mic"
      │  │  └─ "Language"          → "English (US)"
      │  ├─ Row (2 equal cols) —
      │  │  ├─ "Paragraph split pause" → "1.2 seconds"
      │  │  └─ "Live card fade-out"    → "15 seconds"
      │  ├─ Toggle row  border-top 1px #2c263b  padding-top 8  space-between items-center
      │  │     "Auto-listen on launch"  Inter 500 16/22 #f5eefc   · Switch ON
      │  └─ Toggle row  border-top 1px #2c263b  padding-top 8
      │        "Clean filler words"     Inter 500 16/22 #f5eefc   · Switch ON
      ├─ Section 2: Voice Commands (1:382)  720 wide  same panel style  padding 24  gap 16
      │  ├─ "Voice Commands"  Inter 600 18/24  #f5eefc
      │  └─ row space-between: "Trigger only on completed paragraphs"  Inter 500 16/22 #f5eefc  · Switch ON
      └─ Section 3: Data Retention (1:390)  720 wide  same panel style  padding 24  gap 16
         ├─ "Data Retention"  Inter 600 18/24  #f5eefc
         ├─ Field: "History retention"  Inter 500 14/20 #f5eefc  → Select (full 670 wide) "Keep forever"
         └─ Row  border-top 1px #2c263b  padding-top 16  space-between items-center
               "Clear all transcription history"  Inter 500 16/22 #f5eefc
               Button "Clear History"  120×36  bg #ef4444  rounded-lg  no border  padding 8×16  Inter 500 14/20  #1c1c1c
```

**Copy (verbatim)**

- `Settings`
- `Audio & Transcription` · `Microphone` · `Shure MV7 USB Podcast Mic` · `Language` · `English (US)` · `Paragraph split pause` · `1.2 seconds` · `Live card fade-out` · `15 seconds` · `Auto-listen on launch` · `Clean filler words`
- `Voice Commands` · `Trigger only on completed paragraphs`
- `Data Retention` · `History retention` · `Keep forever` · `Clear all transcription history` · `Clear History`
- Panel names: `Section 1: Audio & Transcription`, `Section 2: Voice Commands`, `Section 3: Data Retention`.

**States present / implied**

- All four switches are ON; select controls show a single value each; "Clear History" is the only destructive control in the product.
- Each dropdown clearly implies option sets (devices, languages, pause seconds, fade seconds, retention periods) — the lists themselves are not designed (§9).

---

## 6. Component inventory → shadcn/ui mapping

Existing repo primitives: `Button` (`src/components/ui/button.tsx`), `Card` (`card.tsx`), `cn` util, Tailwind v4 tokens, lucide-react, `tw-animate-css`, Radix Slot. New primitives needed below are shadcn `new-york` components (add per component; no new libraries beyond what shadcn pulls in).

| Design element | Where | Base | Styling deltas (with tokens from §3) | Proposed API |
| --- | --- | --- | --- | --- |
| App shell header | all screens | custom `AppHeader` (uses `Button`/link) | §4 layout; `bg-background/90 backdrop-blur-xl border-b border-border` | `<AppHeader active="listener" \| "history" \| "settings" status="ready" />` — nav item is `aria-current="page"` link or button; status from Builder's mic state. |
| Brand mark | header | inline SVG (custom waveform, 20px, stroke `brand-soft`) or lucide `AudioLines` | 32×32 `rounded-lg bg-brand-deep border border-brand` (12px radius) | part of `AppHeader`. |
| Nav pill + items | header | custom inside `AppHeader` | pill: `bg-card border border-border rounded-full p-1 gap-1`; item `px-4 py-1.5 rounded-full text-xs font-medium tracking-[0.2px]`; active `bg-secondary border border-brand text-brand-soft` | `items` array; routing owned by Builder. |
| Status pill | header | `Badge` (custom variants) | `rounded-full border px-4 py-1 h-[26px] gap-1 text-xs font-medium tracking-[0.2px] bg-secondary border-success text-success` + 8px dot | `<StatusPill status="ready" \| "listening" \| "error" \| "idle" />` — only `ready` designed. |
| Buttons – primary | Add Command, Save Command | `Button` variant `default` | `bg-primary text-primary-foreground border border-brand rounded-lg font-medium`; sizes: `sm` = h-30 `px-4 py-1 gap-2 text-sm` (Add Command, 30px); `default` = h-38 `px-6 py-2` (Save Command); (hover/active not designed). | Keep `Button` defaults; restyle tokens. |
| Buttons – secondary/outline | Export, Cancel | `Button` variant `outline` | `bg-secondary text-secondary-foreground border border-border rounded-lg h-[38px] px-4 gap-2 shadow-none` | as above. |
| Buttons – destructive | Clear History | `Button` variant `destructive` | `bg-destructive text-destructive-foreground rounded-lg h-9 px-4 border-0` | as above. |
| Icon buttons | copy, delete, edit, close, delete-selected | `Button` `size="icon"` | Two skins: **boxed** 32×32 (36 for close) `bg-secondary border border-border rounded-lg`; **inline** 32×32 `bg-transparent rounded-[6px]` (list rows, history paragraphs) — icon 16px `text-muted-foreground` (or `text-brand-soft` for Export/Copy-selected accents). | `size="icon"` + `variant="secondary"` / `variant="ghost"`; add `aria-label` from Figma node names (`Copy paragraph`, `Delete paragraph`, `Edit <phrase>`, `Delete <phrase>`, `Close modal`, `Delete selected`). |
| Small composite button ("Copy selected (2)") | History | `Button` variant `outline` `size="sm"` | h-26 `rounded-lg px-4 py-1 gap-1 text-xs` + `<Copy className="size-3.5 text-brand-soft" />` | label depends on count. |
| Card | history paragraph, live transcript, sections, panels | `Card` | Override `Card` defaults: `bg-card border border-border rounded-2xl gap-0 py-0 shadow-none`; live/paragraph cards use `rounded-2xl p-6 gap-2`; history paragraphs & command rows `rounded-lg p-4 gap-2`; settings sections `rounded-2xl p-6 gap-4`. Variant via `className` or a small `Panel` wrapper — do not fork Card. | `Card` as is. |
| Session list item | History aside | `Button variant="outline"` or `button` with Card styles | 82px tall, `rounded-lg p-4 gap-1`, selected `bg-secondary border-brand`, else `bg-card border-border`; `aria-pressed`/selected state | `SessionItem { title, duration, paragraphs, selected }`. |
| Count badge / command chip / status pill | Dashboard, History | `Badge` | count: `rounded-full bg-brand-deep border border-brand text-brand-tint px-2 h-[22px]`; matched-command chip: `rounded-full bg-secondary (or bg-card on selected cards) border border-success text-success px-2 h-[22px] gap-1 text-xs font-medium` + `<Zap className="size-3" />` | `<CommandChip name="Create note" />`. |
| Input | Search transcripts, Trigger phrase, Command rows | `Input` (shadcn, add) | `h-10 bg-card (history) / bg-secondary (modal) border border-border rounded-lg px-4 text-sm placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50`; search has left icon (`pl-[41px]`); modal input `h-9 font-mono text-[13px]`, value colour `text-foreground`. | `Input` with optional leading icon. |
| Select / combobox | Date filter, Destination, Microphone, Language, Paragraph split pause, Live card fade-out, History retention | `Select` (shadcn) if lists are short and fixed; `Combobox` (Popover + Command) when devices/languages need search | Trigger: `h-10 bg-secondary (date filter: bg-card) border border-border rounded-lg px-4 text-sm data-[state=open]:border-brand`; content: `bg-card border-border rounded-lg`; chevron `text-muted-foreground`. | `SelectField { label?, value, onValueChange, options }`; the 4 Settings selects share it. |
| Switch | 3 command toggles, 3 settings toggles | `Switch` (shadcn/Radix) | `h-6 w-11 rounded-full border border-border bg-card data-[state=checked]:bg-primary data-[state=checked]:border-brand`; thumb `size-4 bg-white translate-x-[20px]` checked / translate-x-[2px] resting. | existing Radix switch; `aria-label` from row label. |
| Checkbox | History paragraph select | `Checkbox` (shadcn/Radix) | `size-[18px] rounded-[6px] border border-border bg-transparent data-[state=checked]:bg-primary data-[state=checked]:border-brand` + white `Check` 12px | `aria-label="Select paragraph <n>"`. |
| Voice command dialog | Add/Edit command | `Dialog` (shadcn/Radix) | Overlay `bg-background/80`(+backdrop-blur optional); Content `w-[512px] max-w-[calc(100vw-32px)] bg-card border border-border rounded-3xl p-6 shadow-[0_0_64px_rgba(13,11,20,0.9)] gap-0`; header `pb-4 border-b`; form `py-6 gap-4`; footer `pt-4 border-t justify-end gap-2`. Close button boxed 36×36. | Props `{ open, onOpenChange, mode: "create" \| "edit", initialValue?: { phrase, action: "open-url" \| "save-note" \| "web-search", destination }, onSubmit }`. Logic = Builder. |
| Action type tiles | Modal | `ToggleGroup type="single"` (Radix, shadcn) or 3 radio-like buttons with `role="radiogroup"` | tile `h-[54px] w-[149px] flex-1 min-w-0 rounded-lg border p-2 flex flex-col items-start justify-between text-xs font-medium tracking-[0.2px]`; resting `bg-secondary border-border`; checked `bg-brand-deep border-brand text-brand-tint` + icon `text-brand-soft` | `ActionTypePicker`; icons: `ExternalLink`, `FilePlus2`, `Globe`/`Search`. |
| Live match preview | Modal | plain panel | `bg-background border border-border rounded-lg px-4 py-2 gap-1 text-sm`; line 1 mixes quotes (sans), phrase (`font-mono text-xs text-brand-soft`), sample (`sans`); line 2 `text-xs font-medium tracking-[0.2px] text-success` | Render from `phrase`, `action`, `destination` — Builder supplies the formatted template `"<phrase> Review Q1 roadmap"` and `→ Saves to <destination>`. |
| Listening orb | Dashboard | custom `MicToggleButton` | halo: absolute `size-32 rounded-full bg-brand/5 border border-brand` centred; button `size-24 rounded-full bg-primary border border-brand-soft shadow-[0_0_40px_rgba(139,92,246,0.3)] flex items-center justify-center` + `<Mic className="size-7 text-primary-foreground" />` | `state: "listening" \| "idle"` (only listening drawn); button `aria-pressed`, label "Toggle continuous listening". |
| Live transcript card | Dashboard | `Card` + `CommandChip` + icon button | `min-h-[142px]`; leading dot 8px with `bg-brand` (live) or `bg-success` (matched); timestamp `font-mono text-xs text-brand-soft`. | `TranscriptCard { time, text, matchedCommand?, live?, onCopy }`. |
| Command row | Dashboard | flex row inside Card style | see §5.1; trigger `font-mono text-[13px] font-medium text-brand-soft whitespace-nowrap`; action `text-sm text-muted-foreground`; row wraps left group on narrow widths. | `VoiceCommandRow { phrase, actionLabel, enabled, onEdit, onDelete, onToggle }`. |
| Timeline dot + rule | History | CSS pseudo/border | container `border-l border-border pl-[25px]`; dot `size-2.5 rounded-full ring-2 ring-background absolute -left-[5.5px] top-[21px]` colour `bg-brand`/`bg-success` | `variant: "default" \| "matched"`. |
| Section block | Settings, History timeline | `Card` | `rounded-2xl bg-card border border-border p-6 gap-4`; bordered rows inside: `border-t border-border pt-2` (toggle rows) / `pt-4` (clear-history row). | — |
| Text helpers | all | Tailwind classes | `h1: text-[28px] leading-9 font-semibold tracking-[-0.4px]`; `h2: text-lg/tight font-semibold tracking-[-0.1px]`; `dialog title: text-[22px] leading-7 font-semibold tracking-[-0.25px]`; `eyebrow: text-xs leading-4 font-medium tracking-[0.2px] text-muted-foreground`; `mono: font-mono text-xs`; `label: text-sm font-medium leading-5`; `row-label: text-base font-medium leading-[22px]`. | — |

Icons (all `lucide-react`, stroke icons):

| Use | Icon | Design node(s) |
| --- | --- | --- |
| Brand waveform | custom SVG (recommended) or `AudioLines` | `1:8` (also `1:133`, `1:317`) |
| Microphone orb / dialog context | `Mic` | `1:30` (28px), `1:258` (40px) — Material "mic" glyph |
| Copy paragraph / Copy selected | `Copy` | `1:52`, `1:68`, `1:206`, `1:247` |
| Add command | `Plus` | `1:78` |
| Edit | `Pencil` | `1:91` |
| Delete (rows / selected / paragraph) | `Trash2` | `1:94`, `1:211`, `1:250` |
| Export | `Download` | `1:154` |
| Search | `Search` | `1:171` |
| Checkbox tick | `Check` | `1:218` |
| Close modal | `X` | `1:265` |
| Open URL | `ExternalLink` | `1:279` |
| Save Note | `FilePlus2` (Material "note_add") | `1:283` |
| Web Search | `Globe` (+ small search) — Material "travel_explore" | `1:287` |
| Select caret | `ChevronDown` | `1:160`, `1:294`, `1:344`, … |
| Matched-command bolt | `Zap` | `1:63`, `1:241` — Material "bolt" glyph |

---

## 7. Behaviour notes & annotations (verbatim)

**There are no standalone annotation/note nodes, stickies, comments or frame descriptions in the Figma file.** The behavioural requirements are encoded in UI labels and layer names. Complete list:

UI labels that state behaviour

- `Fades after 15s` — live paragraph cards on the Dashboard fade out after 15 seconds (mirrors Settings `Live card fade-out` / `15 seconds`).
- `Trigger only on completed paragraphs` — Settings switch (ON) controlling whether voice commands fire mid-paragraph or only once a paragraph is completed.
- `Auto-listen on launch` — Settings switch (ON).
- `Clean filler words` — Settings switch (ON).
- `Paragraph split pause` · `1.2 seconds` — silence duration that ends a paragraph and starts a new card.
- `Live card fade-out` · `15 seconds`.
- `History retention` · `Keep forever`; `Clear all transcription history` · `Clear History` (destructive).
- `Trigger phrase` → `Action type` (`Open URL` / `Save Note` / `Web Search`) → `Destination` → preview `"Create note Review Q1 roadmap"` / `→ Saves to Daily Scratchpad` → `Save Command`.
- `Copy selected (2)` / (icon) delete selected — multi-select copy/delete in a session timeline.
- `Listening...` — heading under the orb in the listening state.
- `Mic Ready` — header status pill; `Fades after 15s`; `→ Saves to Daily Scratchpad`.

Layer names that state behaviour / interaction

- `Floating Microphone Orb (click to toggle)`
- `Button - Toggle continuous listening`
- `Heading 1 - Status → Listening...`
- `Section - Live microphone control`
- `Section - Live Transcriptions Stream`
- `Article - Paragraph Card 1`
- `Article - Paragraph Card 2 (Matched Command)`
- `Button - Copy paragraph`
- `Copy selected (2)` (button with `Container`)
- `Button - Delete selected`
- `Button - Delete paragraph`
- `Input - Select paragraph 1`, `Input - Select paragraph 2`
- `Input - Search transcripts`
- `Options - Filter by date`
- `Aside - Listening sessions`
- `Section - Session transcription timeline`
- `Button - Delete Open YouTube`, `Button - Delete Create note`, `Button - Delete Search for`
- `Link - Edit Open YouTube`, `Link - Edit Create note`, `Link - Edit Search for`
- `Switch - Toggle Open YouTube command`, `Switch - Toggle Create note command`, `Switch - Toggle Search for command`
- `Switch - Auto-listen on launch`, `Switch - Clean filler words`, `Switch - Trigger only on completed paragraphs`
- `Dialog - Centered Modal Overlay`
- `Dimmed Background Context`
- `Link - Close modal`
- `Label - Trigger Phrase Input`, `Action Type Selector`, `Label - Destination`
- `Live Match Preview`
- `Shared App Shell Header`
- `Main:margin` (layout wrapper for the page gutters)
- `VerticalBorder`, `HorizontalBorder`, `Header`, `Footer`, `Label` (1px side-stroke dividers)
- `Background+Border`, `Overlay+Border`, `Background` (Figma token-ish names for fills/borders)
- `Section 1: Audio & Transcription`, `Section 2: Voice Commands`, `Section 3: Data Retention`

---

## 8. Assets & node IDs

No image fills, no exported bitmaps, no icon library components exist in the file. Everything is vector paths or text glyphs. Reference node IDs (session-specific; re-query if the session changes):

| Item | Node IDs | Export needed? |
| --- | --- | --- |
| Brand waveform (custom 20px, 5 strokes, `#c4b5fd`) | `1:7` / `1:8` (× `1:132`/`1:133`, `1:316`/`1:317`) | Optional: export `1:8` as SVG before redrawing; or use lucide `AudioLines`. |
| Listening orb composite | `1:25`–`1:28` | No — reproduce with CSS. |
| Mic glyph (Material Symbols text) | `1:30`, `1:258` | No — replace with lucide `Mic`. |
| Bolt glyph (Material Symbols text) | `1:63`, `1:241` | No — replace with lucide `Zap`. |
| All UI icons (Copy, Plus, Pencil, Trash2, Download, Search, Check, X, ExternalLink, FilePlus2, Globe, ChevronDown) | `1:52`, `1:68`, `1:78`, `1:91`, `1:94`, `1:154`, `1:171`, `1:206`, `1:211`, `1:218`, `1:247`, `1:250`, `1:265`, `1:279`, `1:283`, `1:287`, `1:160` | No — lucide equivalents. |
| Screens | Dashboard `1:2` · History `1:127` · Voice Command Modal `1:254` · Settings `1:311` | Reference only. |

---

## 9. Gaps & proposals

Everything in this section is a **proposal** (not in the Figma file) unless marked as a defect.

Defects / off-system values in the file

1. **Chevron colour `#6b7280`** is off-palette. Proposal: render carets in `text-muted-foreground` (`#aea9b6`); keep 1.5px stroke.
2. **Checkbox stroke `#000000`** on the History select boxes is an artefact. Proposal: `border-border` resting, `border-brand` checked.
3. **Session/command wrappers use fixed heights** (82, 50, 54) and some odd padding (`Action type` tiles carry 79px right padding; `Main` bottom paddings 90/150/392 are frame-fillers). Proposal: use `min-h` and content-driven padding (given above).
4. **MIXED font on matched paragraphs**: the leading `Create note ` inside the paragraph text is a different style segment. Proposal: keep the paragraph a single 16/26 (live) or 14/22 (history) run, optionally wrapping the trigger phrase in `<span className="font-medium">`; do not colour it (the mock reads as plain `#f5eefc`).
5. **No focus/hover/active/disabled states** are specified anywhere. Proposal: hover = `bg-secondary`→`bg-secondary/80` or lighten border to `#3a3350`; active = same + `scale-[0.99]`; focus-visible = `ring-[3px] ring-ring/50 border-ring`; disabled = `opacity-50 pointer-events-none`; all transitions 150ms, reduced-motion aware.

Missing states (proposal only — no invented copy beyond what's listed)

6. **Orb / status pill states.** Only listening + Mic Ready are drawn. Proposal for Builder-owned states:
   - `idle`: orb `bg-secondary border-border`, icon `text-muted-foreground`, no halo/glow; heading `Paused`; pill `bg-secondary border-border text-muted-foreground`, dot muted.
   - `listening`: as designed; pill `bg-brand-deep border-brand text-brand-soft`, dot `bg-brand`, label `Listening`.
   - `error` (mic permission/device lost): orb `bg-destructive border-destructive`, icon white, no glow; heading `Microphone unavailable`; pill `bg-secondary border-destructive text-destructive`, dot `bg-destructive`, label `Mic Error`.
   - `loading`/starting: orb at 60% opacity with a pulse; heading `Starting microphone...`.
7. **Switch OFF** state: `bg-card border-border`, thumb `bg-muted-foreground` translated left. Disabled: 50% opacity.
8. **Paragraph card resting state in History** (unchecked, not selected): `bg-card border-border`, empty checkbox `border-border`.
9. **Empty states**: Dashboard with 0 live cards (hide list + count badge `0`, show a quiet single line under the header — suggested copy `Nothing captured yet`); History with 0 sessions (suggested `No sessions yet`); History search with no matches (suggested `No transcripts match "…"`); Dashboard with 0 voice commands (suggested `No commands yet — add one to trigger actions from speech`). These strings are proposals, not Figma copy.
10. **Destructive confirmation**: "Clear History" and delete-command/delete-paragraph are immediate in the design. Proposal: confirm dialog (same Dialog shell) before "Clear History" (`Clear all history?` / `Cancel` / `Clear History`). Command delete can be immediate with Undo toast, or same confirm — Builder's call.
11. **Loading/streaming cue**: no waveform or interim-text indicator is designed; the only "activity" clue is the violet-bordered latest card and the orb. Proposal: breathe the halo (opacity 5%→10% over 2s, disabled under reduced-motion) and keep the latest card violet until the next paragraph starts or the fade timer ends. Do not add a fake waveform unless asked.
12. **Auto-fade timing**: `Fades after 15s` + Settings `15 seconds`. Proposal: the card fades (opacity 1→0 over ~300ms) and is removed from the live list only after the fade; if it matched a command, the chip/dot state travels with it. History is the durable store.

Responsive (only 1280×1024 is designed)

13. Breakpoints proposal: keep the 1024/768 content measures intact ≥1280; 1024–1279: gutters 48px (header too); <1024: gutters 16px, History body grid collapses to one column (sessions list above timeline, horizontal scroll for session cards optional), Settings two-column select rows collapse to one column, filter row stacks search above date select (search full width), header nav centred with smaller gap; modal `w-[512px] max-w-[calc(100vw-32px)]`, form scrolls inside `max-h-[calc(100dvh-96px)]`. Command rows keep left group wrapping (already `wrap` in Figma). Min supported: 640px.
14. Settings on small heights: page scrolls; no sticky header required, but the header is already translucent-blurred so `sticky top-0 z-10` is a cheap fit.

Fonts

15. **Not installed in the repo**: Inter, Red Hat Mono, Material Symbols Outlined. Proposal: add `@fontsource-variable/inter` and `@fontsource/red-hat-mono` (or a Google Fonts `<link>` in `index.html`); set `--font-sans`/`--font-mono` in `@theme inline`. Drop Material Symbols entirely — replace the two glyph uses with lucide `Mic` / `Zap` (shapes are near-identical; `Zap` bolt is the closest lucide match to Material `bolt`).
16. `index.html` still has the stock title `Tauri + React + Typescript` and `vite.svg` favicon — replace when implementation starts (`Voxified` title; favicon = brand waveform SVG on `#23005c` tile). Awaiting Builder's routing ownership for the HTML `<title>`.

Product/UX questions for Builder (no design decision taken here)

17. The nav pill is drawn as a segmented-control/pill, not tabs with panels: it reads as top-level navigation (Listener / History / Settings). Whether it is a router, local state, or Tauri window views is Builder's call. The modal is a true `Dialog` (focus trap, Esc closes, backdrop click closes or not — proposal: Esc and X close, backdrop click closes, focus returns to the trigger button).
18. **Edit command** reuses the Add dialog: title `Edit Voice Command`, primary action `Save Command`, pre-filled phrase/action/destination (proposal; text not in Figma).
19. Data shapes implied by the design (for Builder's contract, not invented capability):
    - `VoiceCommand { id, phrase, action: "open-url" | "save-note" | "web-search", destination?, enabled }` — `destination` only relevant for `save-note` (and any URL template for `open-url` is **not** designed; the Destination field disappears or changes per action type — not shown, flag for Builder).
    - `TranscriptParagraph { id, time: "h:mm:ss AM", text, matchedCommand?: { name }, live: boolean }`.
    - `Session { id, title, dateLabel, timeRange, duration, paragraphCount, paragraphs }`.
    - `Settings { microphone, language, splitPause, fadeOut, autoListen, cleanFillers, triggerOnCompleted, retention }`.
    - `MicState = "ready" | "listening" | "error" | "idle"`.
20. Copy that is data, not UI: timestamps (`11:42:18 AM`), durations (`14m 22s`, `02m 08s`), counts (`2`, `18 paragraphs`, `4 paragraphs`, `Copy selected (2)`), device/language names, `Today · Dec 26` / `Yesterday · Dec 25` — all placeholders from the mock, to be generated at runtime (duration format `MMm SSs` with zero-padded minutes under 10 as shown: `02m 08s`).
21. "Live match preview" second line is a static template in the mock (`→ Saves to Daily Scratchpad`). For Open URL it would read `→ Opens <destination/URL>` and for Web Search `→ Searches the web` — **not designed**; Builder must confirm copy with the user before building those variants.
