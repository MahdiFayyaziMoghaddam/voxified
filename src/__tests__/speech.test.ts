// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createSpeechController,
  isFatalSpeechError,
  isSpeechRecognitionSupported,
  MAX_CONSECUTIVE_ERRORS,
  MAX_RESTART_DELAY_MS,
  RESTART_DELAY_MS,
  type SpeechControllerCallbacks,
} from "@/lib/speech";

type AnyEvent = unknown;

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  continuous = false;
  interimResults = false;
  lang = "";
  onresult: ((event: AnyEvent) => void) | null = null;
  onerror: ((event: AnyEvent) => void) | null = null;
  onend: (() => void) | null = null;
  startCalls = 0;
  stopCalls = 0;
  startError: Error | null = null;

  constructor() {
    FakeRecognition.instances.push(this);
  }

  start() {
    this.startCalls += 1;
    if (this.startError) throw this.startError;
  }

  stop() {
    this.stopCalls += 1;
  }
}

function resultList(items: { text: string; isFinal: boolean }[]) {
  return items.map((item) => Object.assign([{ transcript: item.text }], { isFinal: item.isFinal }));
}

function emitResult(rec: FakeRecognition, items: { text: string; isFinal: boolean }[]) {
  rec.onresult?.({ resultIndex: 0, results: resultList(items) });
}

function emitError(rec: FakeRecognition, error: string) {
  rec.onerror?.({ error });
}

function emitEnd(rec: FakeRecognition) {
  rec.onend?.();
}

function makeCallbacks() {
  const onText = vi.fn();
  const onListeningChange = vi.fn();
  const onError = vi.fn();
  const callbacks: SpeechControllerCallbacks = { onText, onListeningChange, onError };
  return { callbacks, onText, onListeningChange, onError };
}

function setRecognition(value: unknown) {
  Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, writable: true, value });
}

beforeEach(() => {
  FakeRecognition.instances = [];
});

afterEach(() => {
  setRecognition(undefined);
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, writable: true, value: undefined });
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("web speech API controller", () => {
  it("isSpeechRecognitionSupported reflects constructor presence", () => {
    setRecognition(undefined);
    expect(isSpeechRecognitionSupported()).toBe(false);

    setRecognition(FakeRecognition);
    expect(isSpeechRecognitionSupported()).toBe(true);
  });

  it("isFatalSpeechError classifies fatal vs recoverable errors", () => {
    for (const fatal of [
      "not-allowed",
      "service-not-allowed",
      "audio-capture",
      "language-not-supported",
      "unsupported",
      "start-failed",
      "restart-failed",
    ]) {
      expect(isFatalSpeechError(fatal)).toBe(true);
    }
    for (const recoverable of ["no-speech", "network", "aborted", "bad-grammar", ""]) {
      expect(isFatalSpeechError(recoverable)).toBe(false);
    }
  });

  it("exports restart tuning constants", () => {
    expect(RESTART_DELAY_MS).toBe(500);
    expect(MAX_RESTART_DELAY_MS).toBe(4000);
    expect(MAX_CONSECUTIVE_ERRORS).toBe(5);
  });

  it("start configures recognition and begins listening", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);

    expect(controller.supported).toBe(true);
    controller.start();

    const recognition = FakeRecognition.instances[0];
    expect(recognition).toBeDefined();
    expect(recognition.continuous).toBe(true);
    expect(recognition.interimResults).toBe(true);
    expect(recognition.lang).toBe("en-US");
    expect(recognition.startCalls).toBe(1);
    expect(onListeningChange).toHaveBeenCalledWith(true);
  });

  it("passes a custom language to recognition", () => {
    setRecognition(FakeRecognition);
    const { callbacks } = makeCallbacks();
    const controller = createSpeechController(callbacks, "fa-IR");
    controller.start();
    expect(FakeRecognition.instances[0].lang).toBe("fa-IR");
  });

  it("onresult combines final and interim transcripts and reports isFinal", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onText } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitResult(recognition, [
      { text: "hello ", isFinal: true },
      { text: "wor", isFinal: false },
    ]);
    expect(onText).toHaveBeenLastCalledWith("hello wor", false);

    emitResult(recognition, [{ text: "hello world", isFinal: true }]);
    expect(onText).toHaveBeenLastCalledWith("hello world", true);
  });

  it("ignores empty result sets", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onText } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();

    FakeRecognition.instances[0].onresult?.({ resultIndex: 0, results: [] });

    expect(onText).not.toHaveBeenCalled();
  });

  it("stop detaches handlers, stops the instance, and ignores stale callbacks", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onText, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];
    const staleOnEnd = recognition.onend;
    const staleOnResult = recognition.onresult;
    const staleOnError = recognition.onerror;

    controller.stop();

    expect(recognition.stopCalls).toBe(1);
    expect(recognition.onresult).toBeNull();
    expect(recognition.onerror).toBeNull();
    expect(recognition.onend).toBeNull();
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    staleOnResult?.({ resultIndex: 0, results: resultList([{ text: "stale", isFinal: true }]) });
    staleOnError?.({ error: "no-speech" });
    staleOnEnd?.();

    expect(onText).not.toHaveBeenCalled();
    expect(recognition.startCalls).toBe(1);
  });

  it("start after stop creates a new instance and resets the accumulated transcript", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onText } = makeCallbacks();
    const controller = createSpeechController(callbacks);

    controller.start();
    const first = FakeRecognition.instances[0];
    emitResult(first, [{ text: "old text", isFinal: true }]);
    controller.stop();

    controller.start();
    expect(FakeRecognition.instances).toHaveLength(2);
    const second = FakeRecognition.instances[1];
    expect(second).not.toBe(first);
    expect(first.startCalls).toBe(1);
    expect(first.stopCalls).toBe(1);
    expect(second.startCalls).toBe(1);

    emitResult(second, [{ text: "new text", isFinal: true }]);
    expect(onText).toHaveBeenLastCalledWith("new text", true);
  });

  it("reports unsupported when the API is missing", () => {
    setRecognition(undefined);
    const { callbacks, onError, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);

    expect(controller.supported).toBe(false);
    expect(() => controller.start()).not.toThrow();
    expect(onError).toHaveBeenCalledWith("unsupported");
    expect(onListeningChange).not.toHaveBeenCalled();
    expect(FakeRecognition.instances).toHaveLength(0);
  });

  it("fatal error stops listening and subsequent onend does nothing", () => {
    setRecognition(FakeRecognition);
    const { callbacks, onError, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitError(recognition, "not-allowed");

    expect(onError).toHaveBeenCalledWith("not-allowed");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    emitEnd(recognition);
    expect(recognition.startCalls).toBe(1);
  });

  it("dispose detaches, stops, cancels pending restarts, and ignores later start", async () => {
    vi.useFakeTimers();
    setRecognition(FakeRecognition);
    const { callbacks, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitEnd(recognition); // schedules a restart timer
    controller.dispose();

    expect(recognition.stopCalls).toBe(1);
    expect(recognition.onend).toBeNull();
    expect(recognition.onresult).toBeNull();
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS * 4);
    expect(recognition.startCalls).toBe(1);

    controller.start();
    expect(FakeRecognition.instances).toHaveLength(1);
    expect(recognition.startCalls).toBe(1);
  });
});

describe("web speech API async restarts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setRecognition(FakeRecognition);
  });

  it("restarts asynchronously after RESTART_DELAY_MS on a clean run end", async () => {
    const { callbacks, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS - 1);
    expect(recognition.startCalls).toBe(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(2);
    // Listening never dropped during the async restart.
    expect(onListeningChange).toHaveBeenCalledTimes(1);
    expect(onListeningChange).toHaveBeenCalledWith(true);
  });

  it("keeps listening after a non-fatal error and restarts with backoff", async () => {
    const { callbacks, onError, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitError(recognition, "no-speech");
    expect(onError).toHaveBeenCalledWith("no-speech");
    expect(onListeningChange).not.toHaveBeenCalledWith(false);

    emitEnd(recognition);
    // 1 consecutive error → 500 * 2^1 = 1000ms.
    await vi.advanceTimersByTimeAsync(999);
    expect(recognition.startCalls).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(2);
  });

  it("reports restart-failed and stops when the delayed restart throws", async () => {
    const { callbacks, onError, onListeningChange } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    recognition.startError = new Error("boom");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS);

    expect(onError).toHaveBeenCalledWith("restart-failed");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);
    expect(recognition.startCalls).toBe(2);

    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS * 4);
    expect(recognition.startCalls).toBe(2);
  });

  it("carries final text across empty runs without losing earlier final text", async () => {
    const { callbacks, onText } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    // Run 1: final "hello world".
    emitResult(recognition, [{ text: "hello world", isFinal: true }]);
    expect(onText).toHaveBeenLastCalledWith("hello world", true);
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS);

    // Run 2: ends without any result.
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS);

    // Run 3: final "open notepad" is appended to the carried prefix.
    emitResult(recognition, [{ text: "open notepad", isFinal: true }]);
    expect(onText).toHaveBeenLastCalledWith("hello worldopen notepad", true);
    expect(recognition.startCalls).toBe(3);
    for (const [combined] of onText.mock.calls) {
      if (combined.includes("open notepad")) {
        expect(combined).toContain("hello world");
        expect(combined.endsWith("open notepad")).toBe(true);
      }
    }
  });

  it("does not carry interim text into a restart or duplicate it", async () => {
    const { callbacks, onText } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitResult(recognition, [{ text: "hel", isFinal: false }]);
    expect(onText).toHaveBeenLastCalledWith("hel", false);

    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(RESTART_DELAY_MS);

    emitResult(recognition, [{ text: "hello", isFinal: false }]);
    expect(onText).toHaveBeenLastCalledWith("hello", false);

    emitResult(recognition, [{ text: "hello", isFinal: true }]);
    expect(onText).toHaveBeenLastCalledWith("hello", true);

    for (const [combined] of onText.mock.calls) {
      expect(combined).not.toContain("helhel");
    }
  });

  it("applies exponential backoff: 1000ms after 1 error, 2000ms after 2, capped at 4000ms", async () => {
    const { callbacks } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    // Error 1 → 500 * 2^1 = 1000ms.
    emitError(recognition, "no-speech");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(999);
    expect(recognition.startCalls).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(2);

    // Error 2 → 500 * 2^2 = 2000ms.
    emitError(recognition, "no-speech");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(1999);
    expect(recognition.startCalls).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(3);

    // Error 3 → 500 * 2^3 = 4000ms.
    emitError(recognition, "no-speech");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(3999);
    expect(recognition.startCalls).toBe(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(4);

    // Error 4 → capped at 4000ms (not 8000).
    emitError(recognition, "no-speech");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(4000);
    expect(recognition.startCalls).toBe(5);
  });

  it("a result resets the consecutive error counter", async () => {
    const { callbacks } = makeCallbacks();
    const controller = createSpeechController(callbacks);
    controller.start();
    const recognition = FakeRecognition.instances[0];

    emitError(recognition, "no-speech");
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(1000);
    expect(recognition.startCalls).toBe(2);

    emitResult(recognition, [{ text: "ok", isFinal: true }]);
    emitEnd(recognition);
    // Counter reset → back to the base 500ms delay.
    await vi.advanceTimersByTimeAsync(499);
    expect(recognition.startCalls).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(recognition.startCalls).toBe(3);
  });

  it("gives up after MAX_CONSECUTIVE_ERRORS: onError then onListeningChange(false), no restart", async () => {
    const events: string[] = [];
    const controller = createSpeechController({
      onText: () => {},
      onListeningChange: (value) => events.push(`listening:${value}`),
      onError: (message) => events.push(`error:${message}`),
    });
    controller.start();
    const recognition = FakeRecognition.instances[0];

    // Errors 1–4: each followed by onend and a delayed restart.
    const delays = [1000, 2000, 4000, 4000];
    for (const [index, delay] of delays.entries()) {
      emitError(recognition, "no-speech");
      emitEnd(recognition);
      await vi.advanceTimersByTimeAsync(delay);
      expect(recognition.startCalls).toBe(index + 2);
    }

    // Error 5 hits MAX_CONSECUTIVE_ERRORS → stop listening immediately.
    emitError(recognition, "no-speech");

    expect(recognition.startCalls).toBe(5);
    expect(events[events.length - 2]).toBe("error:no-speech");
    expect(events[events.length - 1]).toBe("listening:false");

    // Subsequent onend is a no-op; no further restarts are scheduled.
    emitEnd(recognition);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(recognition.startCalls).toBe(5);
  });
});
