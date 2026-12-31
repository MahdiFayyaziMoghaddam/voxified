export const PARAGRAPH_PAUSE_MS = 2000;

export type ParagraphSplitterOptions = {
  pauseMs?: number;
  onParagraph: (text: string) => void;
  /** Clock used when update/tick are called without an explicit timestamp. */
  now?: () => number;
};

export type ParagraphSplitter = {
  /** Records the latest interim/final speech text and restarts the silence timer. */
  update: (text: string, now?: number) => void;
  /** Emits the pending paragraph once pauseMs has passed since the last update. Returns the emitted text. */
  tick: (now?: number) => string | undefined;
  /** Emits any pending paragraph immediately regardless of the silence timer. Returns the emitted text. */
  flush: () => string | undefined;
  /** Drops pending text and clears the silence timer without emitting. */
  reset: () => void;
  /** Drops pending text and ignores all further calls. */
  dispose: () => void;
};

export function createParagraphSplitter(
  options: ParagraphSplitterOptions,
): ParagraphSplitter {
  const pauseMs = options.pauseMs ?? PARAGRAPH_PAUSE_MS;
  const clock = options.now ?? Date.now;

  let pending = "";
  let lastUpdateAt: number | null = null;
  let disposed = false;

  function emit(): string | undefined {
    const text = pending.trim();
    pending = "";
    lastUpdateAt = null;
    if (!text) return undefined;
    options.onParagraph(text);
    return text;
  }

  return {
    update(text, now = clock()) {
      if (disposed) return;
      pending = text;
      lastUpdateAt = now;
    },

    tick(now = clock()) {
      if (disposed || lastUpdateAt === null) return undefined;
      if (now - lastUpdateAt < pauseMs) return undefined;
      return emit();
    },

    flush() {
      if (disposed || lastUpdateAt === null) return undefined;
      return emit();
    },

    reset() {
      if (disposed) return;
      pending = "";
      lastUpdateAt = null;
    },

    dispose() {
      disposed = true;
      pending = "";
      lastUpdateAt = null;
    },
  };
}
