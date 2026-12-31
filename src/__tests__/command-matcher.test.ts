import { describe, expect, it } from "vitest";

import { matchCommand, normalizeText } from "@/lib/command-matcher";
import type { VoiceCommand } from "@/types";

function command(overrides: Partial<VoiceCommand> & { id: string; title: string }): VoiceCommand {
  return { command: "echo run", enabled: true, ...overrides };
}

const openYouTube = command({ id: "c1", title: "Open YouTube", command: "Start-Process https://youtube.com" });
const openNotepad = command({ id: "c2", title: "Open Notepad", command: "notepad.exe" });

describe("command matcher", () => {
  it("normalizes text by trimming, collapsing whitespace and lowercasing", () => {
    expect(normalizeText("  Open   YouTUBE \t now ")).toBe("open youtube now");
  });

  it("matches a title at the start of the paragraph, case-insensitively", () => {
    const result = matchCommand("OPEN YOUTUBE and play music", [openYouTube]);
    expect(result).toBe(openYouTube);
  });

  it("tolerates extra whitespace around the title and paragraph", () => {
    const spaced = command({ id: "c3", title: "  Open   YouTube  " });
    expect(matchCommand("  open   youtube   now ", [spaced])).toBe(spaced);
  });

  it("allows trailing text after the title", () => {
    const result = matchCommand("open youtube please", [openYouTube]);
    expect(result).toBe(openYouTube);
  });

  it("matches when paragraph equals the title exactly", () => {
    expect(matchCommand("Open YouTube", [openYouTube])).toBe(openYouTube);
  });

  it("does not match a title in the middle of the paragraph", () => {
    expect(matchCommand("please open youtube", [openYouTube])).toBeUndefined();
  });

  it("does not match a title at the end of the paragraph", () => {
    expect(matchCommand("something open youtube", [openYouTube])).toBeUndefined();
  });

  it("ignores disabled commands", () => {
    const disabled = { ...openYouTube, enabled: false };
    expect(matchCommand("open youtube please", [disabled])).toBeUndefined();
  });

  it("ignores commands with an empty title or empty command", () => {
    const noTitle = command({ id: "c4", title: "" });
    const blankTitle = command({ id: "c5", title: "   " });
    const noCommand = command({ id: "c6", title: "Open YouTube", command: "" });
    const blankCommand = command({ id: "c7", title: "Open YouTube", command: "   " });
    expect(matchCommand("open youtube", [noTitle, blankTitle, noCommand, blankCommand])).toBeUndefined();
  });

  it("respects word boundaries for single-word titles", () => {
    const open = command({ id: "c8", title: "Open" });
    expect(matchCommand("OpenAI is great", [open])).toBeUndefined();
    expect(matchCommand("opening a file", [open])).toBeUndefined();
    expect(matchCommand("open the file", [open])).toBe(open);
    expect(matchCommand("Open!", [open])).toBe(open);
  });

  it("respects word boundaries for multi-word titles", () => {
    expect(matchCommand("openyoutube now", [openYouTube])).toBeUndefined();
    expect(matchCommand("open youtube2 now", [openYouTube])).toBeUndefined();
    expect(matchCommand("open youtube now", [openYouTube])).toBe(openYouTube);
  });

  it("prefers the longest matching title", () => {
    const short = command({ id: "c9", title: "Open" });
    const long = command({ id: "c10", title: "Open YouTube" });
    expect(matchCommand("open youtube please", [short, long])).toBe(long);
    expect(matchCommand("open youtube please", [long, short])).toBe(long);
  });

  it("returns the original command object", () => {
    const result = matchCommand("open notepad now", [openYouTube, openNotepad]);
    expect(result).toBe(openNotepad);
  });

  it("returns undefined for an empty or whitespace paragraph", () => {
    expect(matchCommand("", [openYouTube])).toBeUndefined();
    expect(matchCommand("   \n ", [openYouTube])).toBeUndefined();
  });

  it("returns undefined when no commands are provided", () => {
    expect(matchCommand("open youtube", [])).toBeUndefined();
  });

  it("reads non-string title/command fields defensively", () => {
    const malformed = [
      { id: "c11", enabled: true, title: 42, command: "echo run" },
      { id: "c12", enabled: true, title: "Open YouTube", command: null },
    ] as unknown as VoiceCommand[];
    expect(matchCommand("open youtube", malformed)).toBeUndefined();
  });
});
