import type { AppSettings, Session, TranscriptCard, VoiceCommand } from "@/types";

// Verbatim demo content from the Figma frames (DESIGN.md §5).

export const DEMO_TRANSCRIPTS: TranscriptCard[] = [
  {
    id: "live-1",
    time: "11:42:18 AM",
    text: "Let's finalize the WebSocket reconnect backoff before Friday's release and verify that mobile Safari keeps the audio worklet alive during background tab switches.",
  },
  {
    id: "live-2",
    time: "11:42:04 AM",
    matchedCommand: "Create note",
    text: "Create note Compare whisper-large-v3-turbo latency against our streaming endpoint on 30-second audio chunks.",
  },
];

export const DEMO_COMMANDS: VoiceCommand[] = [
  { id: "cmd-1", phrase: "Open YouTube", action: "open-url", enabled: true },
  { id: "cmd-2", phrase: "Create note", action: "save-note", destination: "Daily Scratchpad", enabled: true },
  { id: "cmd-3", phrase: "Search for", action: "web-search", enabled: true },
];

export const DEMO_SESSIONS: Session[] = [
  {
    id: "ses-1",
    title: "Morning Architecture Sync",
    day: "Today",
    dateLabel: "Today · Dec 26",
    meta: "Dec 26 · 11:28 AM – 11:42 AM",
    duration: "14m 22s",
    paragraphCount: 18,
    paragraphs: [
      {
        id: "p-1",
        time: "11:42:18 AM",
        text: "Let's finalize the WebSocket reconnect backoff before Friday's release and verify that mobile Safari keeps the audio worklet alive during background tab switches.",
        selected: true,
      },
      {
        id: "p-2",
        time: "11:42:04 AM",
        matchedCommand: "Create note",
        text: "Create note Compare whisper-large-v3-turbo latency against our streaming endpoint on 30-second audio chunks.",
        selected: true,
      },
    ],
  },
  {
    id: "ses-2",
    title: "Quick Voice Note",
    day: "Yesterday",
    dateLabel: "Yesterday · Dec 25",
    meta: "Dec 25 · 04:10 PM – 04:12 PM",
    duration: "02m 08s",
    paragraphCount: 4,
    // Contents of this session are not shown in Figma — demo filler only.
    paragraphs: [
      {
        id: "p-3",
        time: "04:10:52 PM",
        text: "Remind me to send the revised onboarding deck to the design team before Thursday.",
        selected: false,
      },
      {
        id: "p-4",
        time: "04:11:30 PM",
        text: "Order a replacement USB-C cable and a spare pop filter for the field kit.",
        selected: false,
      },
    ],
  },
];

export const DEMO_SETTINGS: AppSettings = {
  microphone: "Shure MV7 USB Podcast Mic",
  language: "English (US)",
  splitPause: "1.2 seconds",
  fadeOut: "15 seconds",
  autoListen: true,
  cleanFillers: true,
  triggerOnCompleted: true,
  retention: "Keep forever",
};

// Dropdown option lists are not in the Figma frames (only the selected value is).
// Demo options only — Builder replaces with real data.
export const MICROPHONE_OPTIONS = ["Shure MV7 USB Podcast Mic", "Built-in Microphone"];
export const LANGUAGE_OPTIONS = ["English (US)", "English (UK)"];
export const SPLIT_PAUSE_OPTIONS = ["0.8 seconds", "1.2 seconds", "2.0 seconds"];
export const FADE_OUT_OPTIONS = ["10 seconds", "15 seconds", "30 seconds"];
export const RETENTION_OPTIONS = ["Keep forever", "30 days", "7 days"];
export const DESTINATION_OPTIONS = ["Daily Scratchpad"];
export const DATE_FILTER_OPTIONS = ["All dates", "Today", "Yesterday"];
