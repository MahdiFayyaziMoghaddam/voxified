export type Screen = "listener" | "history";
export type MicStatus = "ready" | "listening" | "idle" | "error";
export type MicState = "listening" | "idle" | "error";
export type Paragraph = { id: string; time: string; text: string; matchedCommand?: string };
export type VoiceCommand = { id: string; title: string; command: string; enabled: boolean };
