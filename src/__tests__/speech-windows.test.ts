// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createSpeechController,
  createWindowsSpeechController,
  isSpeechRecognitionSupported,
  type SpeechControllerCallbacks,
} from "@/lib/speech";

type EventHandler = (event: { payload: unknown }) => void;

const state = vi.hoisted(() => ({
  invoke: vi.fn(),
  isTauri: vi.fn(),
  listen: vi.fn(),
  handlers: new Map<string, EventHandler>(),
  unlisteners: new Map<string, ReturnType<typeof vi.fn>>(),
  failListenFor: null as string | null,
  failInvokeFor: null as string | null,
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: state.invoke,
  isTauri: state.isTauri,
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: state.listen,
}));

function clearWebSpeech() {
  Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, writable: true, value: undefined });
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, writable: true, value: undefined });
}

function setWebSpeech(value: unknown) {
  Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, writable: true, value });
}

function makeCallbacks() {
  const onText = vi.fn();
  const onListeningChange = vi.fn();
  const onError = vi.fn();
  const callbacks: SpeechControllerCallbacks = { onText, onListeningChange, onError };
  return { callbacks, onText, onListeningChange, onError };
}

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function emit(event: "speech-result" | "speech-error", payload: unknown) {
  state.handlers.get(event)?.({ payload });
}

beforeEach(() => {
  clearWebSpeech();
  state.handlers.clear();
  state.unlisteners.clear();
  state.failListenFor = null;
  state.failInvokeFor = null;

  state.isTauri.mockReset();
  state.isTauri.mockReturnValue(true);

  state.invoke.mockReset();
  state.invoke.mockImplementation(async (command: string) => {
    if (command === state.failInvokeFor) throw new Error("invoke failed");
    return undefined;
  });

  state.listen.mockReset();
  state.listen.mockImplementation(async (event: string, handler: EventHandler) => {
    if (event === state.failListenFor) throw new Error("listen failed");
    state.handlers.set(event, handler);
    const off = vi.fn(() => {
      state.handlers.delete(event);
    });
    state.unlisteners.set(event, off);
    return off;
  });
});

afterEach(() => {
  clearWebSpeech();
  vi.restoreAllMocks();
});

describe("speech controller selection", () => {
  it("isSpeechRecognitionSupported is true inside Tauri even without Web Speech", () => {
    state.isTauri.mockReturnValue(true);
    expect(isSpeechRecognitionSupported()).toBe(true);

    state.isTauri.mockReturnValue(false);
    expect(isSpeechRecognitionSupported()).toBe(false);
  });

  it("selects the Windows fallback when no Web Speech constructor exists and running in Tauri", async () => {
    state.isTauri.mockReturnValue(true);
    const { callbacks, onListeningChange } = makeCallbacks();

    const controller = createSpeechController(callbacks);

    expect(controller.supported).toBe(true);
    controller.start();
    await flush();
    expect(state.invoke).toHaveBeenCalledWith("start_speech_listener");
    expect(onListeningChange).toHaveBeenCalledWith(true);
  });

  it("reports unsupported outside Tauri when no Web Speech constructor exists", () => {
    state.isTauri.mockReturnValue(false);
    const { callbacks, onError, onListeningChange } = makeCallbacks();

    const controller = createSpeechController(callbacks);

    expect(controller.supported).toBe(false);
    controller.start();
    expect(onError).toHaveBeenCalledWith("unsupported");
    expect(onListeningChange).not.toHaveBeenCalled();
    expect(state.invoke).not.toHaveBeenCalled();
    expect(state.listen).not.toHaveBeenCalled();
  });

  it("prefers the Web Speech API when a constructor is present, even in Tauri", () => {
    class WebRecognition {
      static started = 0;
      continuous = false;
      interimResults = false;
      lang = "";
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        WebRecognition.started += 1;
      }
      stop() {}
    }
    WebRecognition.started = 0;
    setWebSpeech(WebRecognition);
    state.isTauri.mockReturnValue(true);
    const { callbacks, onListeningChange } = makeCallbacks();

    const controller = createSpeechController(callbacks);
    controller.start();

    expect(controller.supported).toBe(true);
    expect(WebRecognition.started).toBe(1);
    expect(onListeningChange).toHaveBeenCalledWith(true);
    expect(state.listen).not.toHaveBeenCalled();
    expect(state.invoke).not.toHaveBeenCalled();
  });
});

describe("Windows SAPI fallback controller", () => {
  it("start registers both listeners, invokes start_speech_listener, then reports listening", async () => {
    const { callbacks, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);

    controller.start();
    await flush();

    expect(state.listen.mock.calls.map((call) => call[0]).sort()).toEqual(["speech-error", "speech-result"]);
    expect(state.invoke).toHaveBeenCalledWith("start_speech_listener");
    expect(onListeningChange).toHaveBeenCalledWith(true);
  });

  it("reports listening only after start_speech_listener resolves", async () => {
    const { callbacks, onListeningChange } = makeCallbacks();
    let resolveInvoke: (() => void) | undefined;
    state.invoke.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveInvoke = resolve;
        }),
    );
    const controller = createWindowsSpeechController(callbacks);

    controller.start();
    await flush();

    expect(state.invoke).toHaveBeenCalledWith("start_speech_listener");
    expect(onListeningChange).not.toHaveBeenCalled();

    resolveInvoke?.();
    await flush();
    expect(onListeningChange).toHaveBeenCalledWith(true);
  });

  it("reports hypotheses as interim text relative to the finalized prefix", async () => {
    const { callbacks, onText } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    emit("speech-result", { text: "hel", is_final: false });
    expect(onText).toHaveBeenLastCalledWith("hel", false);

    // Hypotheses replace each other rather than stacking.
    emit("speech-result", { text: "hello", is_final: false });
    expect(onText).toHaveBeenLastCalledWith("hello", false);
  });

  it("accumulates final results and appends hypotheses to the final prefix", async () => {
    const { callbacks, onText } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    emit("speech-result", { text: "hello ", is_final: true });
    expect(onText).toHaveBeenLastCalledWith("hello ", true);

    emit("speech-result", { text: "wor", is_final: false });
    expect(onText).toHaveBeenLastCalledWith("hello wor", false);

    emit("speech-result", { text: "world", is_final: true });
    expect(onText).toHaveBeenLastCalledWith("hello world", true);

    emit("speech-result", { text: "!", is_final: true });
    expect(onText).toHaveBeenLastCalledWith("hello world!", true);

    emit("speech-result", { text: " more", is_final: false });
    expect(onText).toHaveBeenLastCalledWith("hello world! more", false);
  });

  it("ignores malformed result payloads", async () => {
    const { callbacks, onText } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    emit("speech-result", null);
    emit("speech-result", { text: 42, is_final: true });

    expect(onText).not.toHaveBeenCalled();
  });

  it("unlistens both events, reports audio-capture, and stops listening when start_speech_listener rejects", async () => {
    state.failInvokeFor = "start_speech_listener";
    const { callbacks, onText, onError, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);

    controller.start();
    await flush();

    expect(state.unlisteners.get("speech-result")).toHaveBeenCalledTimes(1);
    expect(state.unlisteners.get("speech-error")).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith("audio-capture");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);
    expect(onListeningChange).not.toHaveBeenCalledWith(true);

    emit("speech-result", { text: "late", is_final: true });
    expect(onText).not.toHaveBeenCalled();
  });

  it("reports audio-capture and unlistens an earlier listener when the second listen rejects", async () => {
    state.failListenFor = "speech-error";
    const { callbacks, onError, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);

    controller.start();
    await flush();

    expect(onError).toHaveBeenCalledWith("audio-capture");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);
    expect(state.invoke).not.toHaveBeenCalledWith("start_speech_listener");
    // The speech-result listener was already registered before the failure.
    expect(state.unlisteners.get("speech-result")).toHaveBeenCalledTimes(1);
  });

  it("speech-error event unlistens, stops the backend, reports service-not-allowed, and drops later events", async () => {
    const { callbacks, onText, onError, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    emit("speech-error", { message: "device lost" });

    expect(state.unlisteners.get("speech-result")).toHaveBeenCalledTimes(1);
    expect(state.unlisteners.get("speech-error")).toHaveBeenCalledTimes(1);
    expect(state.invoke).toHaveBeenCalledWith("stop_speech_listener");
    expect(onError).toHaveBeenCalledWith("service-not-allowed");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    emit("speech-result", { text: "late", is_final: true });
    expect(onText).not.toHaveBeenCalled();
  });

  it("stop unlistens, stops the backend, reports not listening, and ignores later events", async () => {
    const { callbacks, onText, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    controller.stop();

    expect(state.unlisteners.get("speech-result")).toHaveBeenCalledTimes(1);
    expect(state.unlisteners.get("speech-error")).toHaveBeenCalledTimes(1);
    expect(state.invoke).toHaveBeenCalledWith("stop_speech_listener");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    emit("speech-result", { text: "late", is_final: true });
    expect(onText).not.toHaveBeenCalled();
  });

  it("start while already listening is a no-op", async () => {
    const { callbacks } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    state.listen.mockClear();
    state.invoke.mockClear();
    controller.start();
    await flush();

    expect(state.listen).not.toHaveBeenCalled();
    expect(state.invoke).not.toHaveBeenCalled();
  });

  it("dispose stops an active session and blocks later starts", async () => {
    const { callbacks, onListeningChange } = makeCallbacks();
    const controller = createWindowsSpeechController(callbacks);
    controller.start();
    await flush();

    controller.dispose();

    expect(state.unlisteners.get("speech-result")).toHaveBeenCalledTimes(1);
    expect(state.unlisteners.get("speech-error")).toHaveBeenCalledTimes(1);
    expect(state.invoke).toHaveBeenCalledWith("stop_speech_listener");
    expect(onListeningChange).toHaveBeenLastCalledWith(false);

    state.listen.mockClear();
    state.invoke.mockClear();
    controller.start();
    await flush();

    expect(state.listen).not.toHaveBeenCalled();
    expect(state.invoke).not.toHaveBeenCalled();
  });
});
