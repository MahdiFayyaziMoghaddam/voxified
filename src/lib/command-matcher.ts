import type { VoiceCommand } from "@/types";

/** Lowercases, trims, and collapses internal whitespace so titles and transcripts compare consistently. */
export function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

type CommandFields = { title?: unknown; command?: unknown };

// Commands can come from persisted settings, so read the string fields defensively.
function readCommandText(command: VoiceCommand): { title: string; command: string } {
  const fields = command as unknown as CommandFields;
  return {
    title: typeof fields.title === "string" ? normalizeText(fields.title) : "",
    command: typeof fields.command === "string" ? normalizeText(fields.command) : "",
  };
}

function startsAtWordBoundary(paragraph: string, title: string): boolean {
  if (!paragraph.startsWith(title)) return false;
  if (paragraph.length === title.length) return true;
  return !/[\p{L}\p{N}_]/u.test(paragraph.charAt(title.length));
}

/**
 * Returns the enabled command whose title appears at the start of the paragraph,
 * preferring the longest matching title. Matching is case-insensitive and the
 * title must end on a word boundary.
 */
export function matchCommand(
  paragraphText: string,
  commands: VoiceCommand[],
): VoiceCommand | undefined {
  const paragraph = normalizeText(paragraphText);
  if (!paragraph) return undefined;

  let best: VoiceCommand | undefined;
  let bestLength = 0;

  for (const command of commands) {
    if (!command.enabled) continue;

    const { title, command: shellCommand } = readCommandText(command);
    if (!title || !shellCommand) continue;
    if (title.length <= bestLength) continue;
    if (!startsAtWordBoundary(paragraph, title)) continue;

    best = command;
    bestLength = title.length;
  }

  return best;
}
