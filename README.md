# Voxified

Local voice-to-text desktop app built with Tauri 2, React 19, TypeScript, Vite, Tailwind CSS v4 and shadcn-style UI. It transcribes speech through the browser's native Web Speech API or, when that is unavailable in Tauri's WebView2, a free offline fallback built on the Windows speech recognizer, turns speech into paragraph cards after 2 seconds of silence, and runs PowerShell commands when a finished paragraph starts with a configured voice-command title.

## Features

- Continuous speech recognition with two backends (`src/lib/speech.ts`):
  - **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`) when the runtime exposes it (Chrome, `pnpm dev`), with automatic restart on recoverable errors and live interim results.
  - **Windows offline fallback** when the API is absent (Tauri WebView2): the Rust command `start_speech_listener` spawns `powershell.exe` 5.1 running a SAPI `System.Speech.Recognition` dictation listener and emits `speech-result` / `speech-error` events; `stop_speech_listener` kills it.
- Paragraph splitting after `2000 ms` of silence (`src/lib/paragraph-splitter.ts`); stopping the mic flushes any pending text.
- Voice commands: each command has a `title` and a PowerShell `command`. When a committed paragraph starts with an enabled command's title (case-insensitive, word-boundary match, longest title wins), the command runs in a new PowerShell window via the Tauri IPC command `execute_powershell`.
- Listener dashboard with mic orb, live transcript card, and create/edit/delete/toggle voice commands.
- History screen: flat feed of captured paragraphs with substring search and plain-text export (`voxified-history.txt`).
- Short two-tone audio blip when listening starts/stops.

## Prerequisites

- **Node.js** and **pnpm** (`pnpm-lock.yaml` is committed).
- **Rust 1.85 or newer** with the MSVC toolchain and Windows build tools (required for `edition = "2024"` in `src-tauri/Cargo.toml`).
- **Windows** to run commands and for the speech fallback: `execute_powershell` and the speech listener spawn `powershell.exe` on Windows only and return an error on other platforms.
- For the speech fallback (Tauri WebView2), a **Windows speech recognizer / language** installed in Windows Settings (Speech). Without it the listener exits with an error and the UI reports `service-not-allowed`.
- Tauri's system prerequisites for your platform (see the Tauri docs).

## Quick start

```bash
pnpm install
pnpm tauri dev      # desktop app (needs Rust + MSVC toolchain)
pnpm dev            # browser-only UI at http://localhost:1420
```

For the browser-only UI, open `http://localhost:1420` in **Chrome** (or another Chromium browser with Web Speech API support). In the plain browser there is no Tauri IPC, so voice commands will be matched but `execute_powershell` will fail, and the Windows offline speech fallback is unavailable. In `pnpm tauri dev`, WebView2 has no Web Speech API, so the app uses the Windows offline fallback instead.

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
src-tauri/      Rust crate, Tauri config and capabilities; IPC commands `execute_powershell`, `start_speech_listener`, `stop_speech_listener` (src/lib.rs)
DESIGN.md       Design specification (Figma-derived tokens, screens, component mapping)
```

## Tests

```bash
pnpm test
```

Vitest runs the frontend unit and integration tests in `src/__tests__` (12 test files: speech controller, Windows speech fallback, paragraph splitter, command matcher, IPC wrapper, modal, history, dashboard/orb, sound, types, cursor pointer, app integration — 107 test cases). The Rust crate also has three unit tests (`validate_command`, `parse_speech_line`; run with `cargo test` in `src-tauri/`).

## Limitations and known issues

- **No persistence.** Paragraphs, history, and voice commands live in memory only and are lost when the window closes or reloads.
- **Speech recognition backends.** If the runtime provides `SpeechRecognition` / `webkitSpeechRecognition` (Chrome/Chromium, `pnpm dev`), `src/lib/speech.ts` uses it. Otherwise, inside Tauri only, it falls back to the Windows speech recognizer (SAPI `System.Speech.Recognition` via `powershell.exe` 5.1, driven by `start_speech_listener` / `stop_speech_listener` and `speech-result` / `speech-error` events). No runtime at all shows an unsupported error. The fallback is Windows-only and requires a Windows speech recognizer/language to be installed; if missing, the listener exits with an error and the UI shows `service-not-allowed`.
- **Fallback transcript behavior.** Recognizer hypotheses appear as the live preview and final results are accumulated into the committed text; there is no guarantee about word-level timing or stable interim text.
- **Windows-only command execution.** `execute_powershell` only works on Windows; elsewhere it returns "Launching PowerShell is only supported on Windows."
- **Design features not yet implemented.** The Settings screen is absent; History has no date filters, session grouping, selection, or copy/delete; there is no auto-listen, filler-word cleanup, paragraph fade-out timer, or history retention control, even though some labels (e.g. "Fades after 15s") appear in the UI.
- **Language fixed to `en-US`** for the Web Speech backend (`createSpeechController` default). The Windows fallback uses whatever language the installed recognizer defaults to.
- **No dedicated command output/log view.** Command failures are logged only to the browser console.

## Design

See [`DESIGN.md`](./DESIGN.md) for the Figma-derived design specification, tokens, screen layouts, and component mapping.
