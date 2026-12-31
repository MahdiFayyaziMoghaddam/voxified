# Voxified

Local voice-to-text desktop app built with Tauri 2, React 19, TypeScript, Vite, Tailwind CSS v4 and shadcn-style UI. It listens through the browser's Web Speech API, turns speech into paragraph cards after 2 seconds of silence, and runs PowerShell commands when a finished paragraph starts with a configured voice-command title.

## Features

- Continuous speech recognition via the native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), with automatic restart on recoverable errors.
- Paragraph splitting after `2000 ms` of silence (`src/lib/paragraph-splitter.ts`); stopping the mic flushes any pending text.
- Voice commands: each command has a `title` and a PowerShell `command`. When a committed paragraph starts with an enabled command's title (case-insensitive, word-boundary match, longest title wins), the command runs in a new PowerShell window via the Tauri IPC command `execute_powershell`.
- Listener dashboard with mic orb, live transcript card, and create/edit/delete/toggle voice commands.
- History screen: flat feed of captured paragraphs with substring search and plain-text export (`voxified-history.txt`).
- Short two-tone audio blip when listening starts/stops.

## Prerequisites

- **Node.js** and **pnpm** (`pnpm-lock.yaml` is committed).
- **Rust 1.85 or newer** with the MSVC toolchain and Windows build tools (required for `edition = "2024"` in `src-tauri/Cargo.toml`).
- **Windows** to run commands: `execute_powershell` spawns `powershell.exe` on Windows only and returns an error on other platforms.
- Tauri's system prerequisites for your platform (see the Tauri docs).

## Quick start

```bash
pnpm install
pnpm tauri dev      # desktop app (needs Rust + MSVC toolchain)
pnpm dev            # browser-only UI at http://localhost:1420
```

For the browser-only UI, open `http://localhost:1420` in **Chrome** (or another Chromium browser with Web Speech API support). In the plain browser there is no Tauri IPC, so voice commands will be matched but `execute_powershell` will fail.

## Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Start the Vite dev server on `http://localhost:1420` (browser only). |
| `pnpm build` | Type-check (`tsc`) and build the frontend to `dist/`. |
| `pnpm preview` | Preview the production frontend build. |
| `pnpm tauri` | Run the Tauri CLI (e.g. `pnpm tauri dev`, `pnpm tauri build`). |
| `pnpm test` | Run the Vitest suite once (`vitest run`). |

## Voice commands

1. On the Listener screen, click **Add Command**.
2. Enter a **Title** (the phrase you will speak) and a **Command** (PowerShell code), then **Save Command**. Both fields are required; the title is matched case-insensitively and must end on a word boundary.
3. Click the mic orb to start listening and speak a paragraph whose first words are the title. The command does not run on partial speech; it runs when the paragraph is committed (after 2 s of silence, or when you stop listening).
4. Enable/disable, edit, or delete commands from the Voice Commands list. Disabled commands are ignored.

Example command:

- Title: `Open YouTube`
- Command: `Start-Process https://youtube.com`

Saying "Open YouTube" (or a paragraph starting with "Open YouTube") commits a paragraph, marks it with the command chip, and opens a new PowerShell window running `powershell.exe -NoProfile -NoExit -Command "<command>"`.

## Project structure

```
src/
  types/        Shared types (Screen, MicState, Paragraph, VoiceCommand)
  lib/          speech.ts, paragraph-splitter.ts, command-matcher.ts, ipc.ts, sound.ts, utils.ts
  components/   UI components (mic-orb, transcript-card, voice-command-modal, app-header, ...)
  screens/      listener-dashboard.tsx, history.tsx
  __tests__/    Vitest tests
src-tauri/      Rust crate, Tauri config and capabilities
DESIGN.md       Design specification (Figma-derived tokens, screens, component mapping)
```

## Tests

```bash
pnpm test
```

Vitest runs the frontend unit and integration tests in `src/__tests__` (speech controller, paragraph splitter, command matcher, IPC wrapper, modal, history, dashboard/orb, app integration, etc. — 79 test cases). The Rust crate also has two unit tests for `validate_command` (run with `cargo test` in `src-tauri/`).

## Limitations and known issues

- **No persistence.** Paragraphs, history, and voice commands live in memory only and are lost when the window closes or reloads.
- **Web Speech API availability.** Speech recognition depends on the webview providing `SpeechRecognition` / `webkitSpeechRecognition`. It works in Chrome/Chromium browsers, but may be unavailable in Tauri's WebView2; the UI shows an error state if the API is missing.
- **Windows-only command execution.** `execute_powershell` only works on Windows; elsewhere it returns "Launching PowerShell is only supported on Windows."
- **Design features not yet implemented.** The Settings screen is absent; History has no date filters, session grouping, selection, or copy/delete; there is no auto-listen, filler-word cleanup, paragraph fade-out timer, or history retention control, even though some labels (e.g. "Fades after 15s") appear in the UI.
- **Language fixed to `en-US`** in the default speech controller configuration.
- **No dedicated command output/log view.** Command failures are logged only to the browser console.

## Design

See [`DESIGN.md`](./DESIGN.md) for the Figma-derived design specification, tokens, screen layouts, and component mapping.
