export type Screen = "listener" | "history" | "settings";
export type MicStatus = "ready" | "listening" | "idle" | "error";
export type MicState = "listening" | "idle" | "error";
export type CommandAction = "open-url" | "save-note" | "web-search";

export type TranscriptCard = {
  id: string;
  time: string;
  text: string;
  matchedCommand?: string;
};

export type VoiceCommand = {
  id: string;
  phrase: string;
  action: CommandAction;
  destination?: string;
  enabled: boolean;
};

export type SessionParagraph = {
  id: string;
  time: string;
  text: string;
  matchedCommand?: string;
  selected: boolean;
};

export type Session = {
  id: string;
  title: string;
  day: string; // "Today" | "Yesterday" — drives the date filter
  dateLabel: string; // "Today · Dec 26"
  meta: string; // "Dec 26 · 11:28 AM – 11:42 AM"
  duration: string;
  paragraphCount: number;
  paragraphs: SessionParagraph[];
};

export type AppSettings = {
  microphone: string;
  language: string;
  splitPause: string;
  fadeOut: string;
  autoListen: boolean;
  cleanFillers: boolean;
  triggerOnCompleted: boolean;
  retention: string;
};
