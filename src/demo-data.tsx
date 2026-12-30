import type { Paragraph, VoiceCommand } from "@/types";

// Verbatim demo content from the Figma frames (DESIGN.md).§5 Builder deletes this in the next phase.

export const DEMO_PARAGRAPHS: Paragraph[] = [
	{
		id: "p-1",
		time: "11:42:18 AM",
		text: "Let's finalize the WebSocket reconnect backoff before Friday's release and verify that mobile Safari keeps the audio worklet alive during background tab switches."
	},
	{
		id: "p-2",
		time: "11:42:04 AM",
		matchedCommand: "Create note",
		text: "Create note Compare whisper-large-v3-turbo latency against our streaming endpoint on 30-second audio chunks."
	},
	{
		id: "p-3",
		time: "11:41:30 AM",
		text: "Remind me to send the revised onboarding deck to the design team before Thursday."
	},
	{
		id: "p-4",
		time: "11:40:58 AM",
		text: "Order a replacement USB-C cable and a spare pop filter for the field kit."
	}
];

export const DEMO_COMMANDS: VoiceCommand[] = [
	{ id: "cmd-1", title: "Open YouTube", command: "Start-Process https://youtube.com", enabled: true },
	{ id: "cmd-2", title: "Open Notepad", command: "notepad.exe", enabled: true },
	{
		id: "cmd-3",
		title: "Save note",
		command: 'Add-Content -Path "$HOME\\scratchpad.txt" -Value $note',
		enabled: true
	}
];
