type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionResultListLike = {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
};

type SpeechRecognitionEventLike = {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
};

type SpeechRecognitionErrorEventLike = {
  readonly error: string;
  readonly message?: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

/** Base delay before an automatic restart after a recognition run ends. */
export const RESTART_DELAY_MS = 500;
/** Upper bound for the exponential restart backoff. */
export const MAX_RESTART_DELAY_MS = 4000;
/** Consecutive non-fatal errors after which the controller gives up listening. */
export const MAX_CONSECUTIVE_ERRORS = 5;

export type SpeechControllerCallbacks = {
  onText: (combinedText: string, isFinal: boolean) => void;
  onListeningChange?: (listening: boolean) => void;
  onError?: (message: string) => void;
};

export type SpeechController = {
  readonly supported: boolean;
  start: () => void;
  stop: () => void;
  dispose: () => void;
};

const FATAL_ERRORS = new Set([
  "not-allowed",
  "service-not-allowed",
  "audio-capture",
  "language-not-supported",
]);

/** True when an error code (from onerror or the controller itself) means listening cannot continue. */
export function isFatalSpeechError(error: string): boolean {
  return (
    FATAL_ERRORS.has(error) ||
    error === "unsupported" ||
    error === "start-failed" ||
    error === "restart-failed"
  );
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as unknown as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== undefined;
}

function readTranscript(
  event: SpeechRecognitionEventLike,
): { finalText: string; interimText: string } | null {
  let finalText = "";
  let interimText = "";
  let hasResults = false;

  for (let i = 0; i < event.results.length; i += 1) {
    const result = event.results[i];
    const transcript = result[0]?.transcript ?? "";
    hasResults = true;
    if (result.isFinal) {
      finalText += transcript;
    } else {
      interimText += transcript;
    }
  }

  if (!hasResults) return null;
  return { finalText, interimText };
}

/**
 * Wraps the browser Web Speech API. `onText` receives the accumulated final
 * transcript (carried across automatic restarts for the whole listening
 * session) plus the current interim text of the active run; `isFinal` is true
 * when no interim text remains. Interim text is never carried into a restart.
 * Listening auto-restarts after non-fatal ends/errors using a delayed backoff
 * until stop()/dispose(), or until MAX_CONSECUTIVE_ERRORS is reached.
 */
export function createSpeechController(
  callbacks: SpeechControllerCallbacks,
  language = "en-US",
): SpeechController {
  const Recognition = getSpeechRecognitionConstructor();
  const supported = Recognition !== undefined;

  let recognition: SpeechRecognitionLike | null = null;
  let shouldListen = false;
  let listening = false;
  let disposed = false;
  // Final-only transcript from earlier recognition runs in this listening session.
  let prefix = "";
  // Final-only transcript of the current run (prefix + this run's final results).
  let lastFinal = "";
  let consecutiveErrors = 0;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  function setListening(value: boolean) {
    if (listening === value) return;
    listening = value;
    callbacks.onListeningChange?.(value);
  }

  function clearRestartTimer() {
    if (restartTimer !== null) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
  }

  function tryStartRecognition(): boolean {
    if (!recognition) return false;
    try {
      recognition.start();
      return true;
    } catch {
      return false;
    }
  }

  function detachRecognition() {
    if (!recognition) return;
    const current = recognition;
    recognition = null;
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    try {
      current.stop();
    } catch {
      // Already stopped or never started; nothing else to clean up.
    }
  }

  function handleResult(event: SpeechRecognitionEventLike) {
    if (!shouldListen) return;
    const transcript = readTranscript(event);
    if (!transcript) return;

    consecutiveErrors = 0;
    lastFinal = prefix + transcript.finalText;
    callbacks.onText(lastFinal + transcript.interimText, transcript.interimText.length === 0);
  }

  function stopListening() {
    shouldListen = false;
    clearRestartTimer();
    setListening(false);
  }

  function handleError(event: SpeechRecognitionErrorEventLike) {
    if (!shouldListen) return;
    callbacks.onError?.(event.error);
    if (FATAL_ERRORS.has(event.error)) {
      stopListening();
      return;
    }
    consecutiveErrors += 1;
    if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
      stopListening();
    }
  }

  function scheduleRestart() {
    clearRestartTimer();
    const delay = Math.min(
      RESTART_DELAY_MS * 2 ** Math.min(consecutiveErrors, 3),
      MAX_RESTART_DELAY_MS,
    );

    restartTimer = setTimeout(() => {
      restartTimer = null;
      if (!shouldListen || disposed) return;

      if (tryStartRecognition()) return;

      callbacks.onError?.("restart-failed");
      stopListening();
    }, delay);
  }

  function handleEnd() {
    if (!shouldListen) return;

    // Only finalized text carries over; interim text is dropped on restart.
    prefix = lastFinal;

    scheduleRestart();
  }

  function createRecognition(): SpeechRecognitionLike | null {
    if (!Recognition) return null;
    const instance = new Recognition();
    instance.continuous = true;
    instance.interimResults = true;
    instance.lang = language;
    instance.onresult = handleResult;
    instance.onerror = handleError;
    instance.onend = handleEnd;
    return instance;
  }

  function resetSession() {
    clearRestartTimer();
    prefix = "";
    lastFinal = "";
    consecutiveErrors = 0;
  }

  return {
    supported,

    start() {
      if (disposed) return;
      if (!supported) {
        callbacks.onError?.("unsupported");
        return;
      }
      if (shouldListen) return;

      resetSession();
      detachRecognition();
      recognition = createRecognition();
      shouldListen = true;
      if (!tryStartRecognition()) {
        detachRecognition();
        shouldListen = false;
        callbacks.onError?.("start-failed");
        setListening(false);
        return;
      }
      setListening(true);
    },

    stop() {
      shouldListen = false;
      resetSession();
      detachRecognition();
      setListening(false);
    },

    dispose() {
      disposed = true;
      shouldListen = false;
      resetSession();
      detachRecognition();
      setListening(false);
    },
  };
}
