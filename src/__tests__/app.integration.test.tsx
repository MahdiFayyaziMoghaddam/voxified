// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SpeechControllerCallbacks } from "@/lib/speech";
import { executeCommand } from "@/lib/ipc";
import { playToggleSound } from "@/lib/sound";
import App from "@/App";

const harness = vi.hoisted(() => ({
  callbacks: null as null | SpeechControllerCallbacks,
  start: vi.fn(),
  stop: vi.fn(),
  dispose: vi.fn(),
  mode: "listen" as "listen" | "unsupported",
}));

vi.mock("@/lib/speech", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/speech")>();
  return {
    ...actual,
    createSpeechController: vi.fn((callbacks: SpeechControllerCallbacks) => {
      harness.callbacks = callbacks;
      return {
        supported: true,
        start: () => {
          harness.start();
          if (harness.mode === "unsupported") {
            callbacks.onError?.("unsupported");
          } else {
            callbacks.onListeningChange?.(true);
          }
        },
        stop: () => {
          harness.stop();
          callbacks.onListeningChange?.(false);
        },
        dispose: () => {
          harness.dispose();
        },
      };
    }),
  };
});

vi.mock("@/lib/ipc", () => ({
  executeCommand: vi.fn(async () => undefined),
}));

vi.mock("@/lib/sound", () => ({
  playToggleSound: vi.fn(),
}));

beforeEach(() => {
  vi.useFakeTimers();
  harness.callbacks = null;
  harness.mode = "listen";
  harness.start.mockClear();
  harness.stop.mockClear();
  harness.dispose.mockClear();
  vi.mocked(executeCommand).mockClear();
  vi.mocked(playToggleSound).mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function clickMic() {
  fireEvent.click(screen.getByRole("button", { name: /toggle continuous listening/i }));
}

function speak(text: string, isFinal = true) {
  act(() => {
    harness.callbacks!.onText(text, isFinal);
  });
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function addCommand(title: string, command: string) {
  fireEvent.click(screen.getByRole("button", { name: /add command/i }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("Command"), { target: { value: command } });
  fireEvent.click(screen.getByRole("button", { name: "Save Command" }));
}

describe("App orchestration", () => {
  it("toggles listening via the mic orb and drives status + toggle sound", () => {
    render(<App />);
    // App starts idle: status pill and orb both read "Paused".
    expect(screen.getAllByText("Paused")).toHaveLength(2);
    expect(screen.queryByText("Listening...")).not.toBeInTheDocument();

    clickMic();

    expect(harness.start).toHaveBeenCalledTimes(1);
    expect(playToggleSound).toHaveBeenCalledWith(true);
    expect(screen.getByText("Listening")).toBeInTheDocument();
    expect(screen.getByText("Listening...")).toBeInTheDocument();

    clickMic();

    expect(harness.stop).toHaveBeenCalledTimes(1);
    expect(playToggleSound).toHaveBeenLastCalledWith(false);
    expect(screen.getAllByText("Paused")).toHaveLength(2);
  });

  it("commits finalized speech after the 2s pause and shows it in History", async () => {
    render(<App />);
    clickMic();

    speak("hello world", true);
    expect(screen.getByText("hello world")).toBeInTheDocument();

    await advance(1900);
    expect(screen.getAllByText("hello world")).toHaveLength(1);
    expect(executeCommand).not.toHaveBeenCalled();

    await advance(100);
    // Live card cleared: the text is now the committed paragraph only.
    expect(screen.getAllByText("hello world")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("hello world")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: /search transcripts/i })).toBeInTheDocument();
  });

  it("triggers a command whose title starts the paragraph and marks the paragraph", async () => {
    render(<App />);
    addCommand("Open Notepad", "notepad.exe");
    expect(screen.getByText("Open Notepad")).toBeInTheDocument();

    clickMic();
    speak("open notepad now", true);
    await advance(2000);

    expect(executeCommand).toHaveBeenCalledTimes(1);
    expect(executeCommand).toHaveBeenCalledWith("notepad.exe");

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("open notepad now")).toBeInTheDocument();
    // CommandChip carries the matched command title in History.
    expect(screen.getByText("Open Notepad")).toBeInTheDocument();
  });

  it("does not trigger a command when the title appears mid-sentence", async () => {
    render(<App />);
    addCommand("notepad", "notepad.exe");

    clickMic();
    speak("please open notepad", true);
    await advance(2000);

    expect(executeCommand).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("please open notepad")).toBeInTheDocument();
  });

  it("puts the orb/header into error state when the mic reports unsupported", () => {
    harness.mode = "unsupported";
    render(<App />);

    clickMic();

    expect(screen.getByText("Mic Error")).toBeInTheDocument();
    expect(screen.getByText("Microphone unavailable")).toBeInTheDocument();
    // Toggle intent plays the on-sound once; the error transition plays no stop sound.
    expect(playToggleSound).toHaveBeenCalledTimes(1);
    expect(playToggleSound).toHaveBeenCalledWith(true);
  });

  it("splits two consecutive finalized utterances into two paragraphs without duplication or loss", async () => {
    render(<App />);
    clickMic();

    speak("first one", true);
    await advance(2000);

    // The speech controller reports accumulated session text; "second one" is the new suffix.
    speak("first onesecond one", true);
    await advance(2000);

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(2);
    expect(articles[0].querySelector("p")).toHaveTextContent(/^second one$/);
    expect(articles[1].querySelector("p")).toHaveTextContent(/^first one$/);
    expect(screen.queryByText("first onesecond one")).not.toBeInTheDocument();
  });

  it("never commits or triggers commands on interim-only speech", async () => {
    render(<App />);
    addCommand("Open Notepad", "notepad.exe");
    clickMic();

    // Interim text shows a live preview only, even across the 2s pause.
    speak("open notepad now", false);
    expect(screen.getByText("open notepad now")).toBeInTheDocument();
    await advance(3000);

    expect(executeCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("No paragraphs yet")).toBeInTheDocument();
    expect(screen.queryByText("open notepad now")).not.toBeInTheDocument();

    // Once the same utterance is finalized it commits once and triggers the command once.
    speak("open notepad now", true);
    await advance(2000);

    expect(executeCommand).toHaveBeenCalledTimes(1);
    expect(executeCommand).toHaveBeenCalledWith("notepad.exe");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("open notepad now")).toBeInTheDocument();
    expect(screen.getByText("Open Notepad")).toBeInTheDocument();
  });

  it("flushes pending finalized text when the mic is stopped and leaves no live preview", async () => {
    render(<App />);
    clickMic();

    speak("pending final text", true);
    await advance(500);
    expect(screen.getAllByText("pending final text")).toHaveLength(1);

    clickMic();

    expect(harness.stop).toHaveBeenCalledTimes(1);
    expect(playToggleSound).toHaveBeenLastCalledWith(false);
    expect(screen.getAllByText("pending final text")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("pending final text")).toBeInTheDocument();
  });

  it("never triggers a disabled command", async () => {
    render(<App />);
    addCommand("Open Notepad", "notepad.exe");
    const toggle = screen.getByRole("switch", { name: "Toggle Open Notepad command" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");

    clickMic();
    speak("open notepad now", true);
    await advance(2000);

    expect(executeCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("open notepad now")).toBeInTheDocument();
    expect(screen.queryByText("Open Notepad")).not.toBeInTheDocument();
  });

  it("fatal mid-session error sets error state, drops pending text, and plays no stop sound", async () => {
    render(<App />);
    clickMic();
    speak("will be dropped", true);

    act(() => {
      harness.callbacks!.onError?.("not-allowed");
      harness.callbacks!.onListeningChange?.(false);
    });

    expect(screen.getByText("Mic Error")).toBeInTheDocument();
    expect(screen.getByText("Microphone unavailable")).toBeInTheDocument();
    expect(playToggleSound).toHaveBeenCalledTimes(1);
    expect(playToggleSound).toHaveBeenCalledWith(true);

    await advance(3000);
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("No paragraphs yet")).toBeInTheDocument();
  });

  it("keeps paragraphs in memory only: remounting starts with empty history", async () => {
    const first = render(<App />);
    clickMic();
    speak("remember me", true);
    await advance(2000);

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText("remember me")).toBeInTheDocument();

    first.unmount();
    expect(harness.dispose).toHaveBeenCalled();

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "History" }));

    expect(screen.getByText("No paragraphs yet")).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });
});
