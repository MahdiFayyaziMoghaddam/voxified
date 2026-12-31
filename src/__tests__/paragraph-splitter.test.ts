import { describe, expect, it, vi } from "vitest";

import { createParagraphSplitter, PARAGRAPH_PAUSE_MS } from "@/lib/paragraph-splitter";

function setup(options: { pauseMs?: number; now?: () => number } = {}) {
  const onParagraph = vi.fn();
  const splitter = createParagraphSplitter({ onParagraph, ...options });
  return { splitter, onParagraph };
}

describe("paragraph splitter", () => {
  it("uses a 2000ms default pause", () => {
    expect(PARAGRAPH_PAUSE_MS).toBe(2000);
  });

  it("keeps pending text before 2000ms and emits exactly at 2000ms", () => {
    const { splitter, onParagraph } = setup();

    splitter.update("hello world", 1000);
    expect(splitter.tick(2999)).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();

    expect(splitter.tick(3000)).toBe("hello world");
    expect(onParagraph).toHaveBeenCalledTimes(1);
    expect(onParagraph).toHaveBeenCalledWith("hello world");

    expect(splitter.tick(4000)).toBeUndefined();
    expect(onParagraph).toHaveBeenCalledTimes(1);
  });

  it("resets the timer on each new update", () => {
    const { splitter, onParagraph } = setup();

    splitter.update("first", 0);
    expect(splitter.tick(1500)).toBeUndefined();

    splitter.update("first second", 1500);
    expect(splitter.tick(3000)).toBeUndefined();

    expect(splitter.tick(3500)).toBe("first second");
    expect(onParagraph).toHaveBeenCalledTimes(1);
  });

  it("emits nothing for empty or whitespace-only pending text", () => {
    const { splitter, onParagraph } = setup();

    splitter.update("   \n\t ", 0);
    expect(splitter.tick(5000)).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();
  });

  it("tick before any update does nothing", () => {
    const { splitter, onParagraph } = setup();
    expect(splitter.tick(10_000)).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();
  });

  it("flush emits pending text immediately", () => {
    const { splitter, onParagraph } = setup();

    splitter.update(" pending text ", 0);
    expect(splitter.flush()).toBe("pending text");
    expect(onParagraph).toHaveBeenCalledWith("pending text");

    expect(splitter.flush()).toBeUndefined();
    expect(onParagraph).toHaveBeenCalledTimes(1);
  });

  it("flush with no pending text does nothing", () => {
    const { splitter, onParagraph } = setup();
    expect(splitter.flush()).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();
  });

  it("reset drops pending text without emitting and timer restarts on next update", () => {
    const { splitter, onParagraph } = setup();

    splitter.update("discard me", 0);
    splitter.reset();

    expect(splitter.tick(10_000)).toBeUndefined();
    expect(splitter.flush()).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();

    splitter.update("keep me", 10_000);
    expect(splitter.tick(12_000)).toBe("keep me");
    expect(onParagraph).toHaveBeenCalledWith("keep me");
  });

  it("reset is a no-op after dispose", () => {
    const { splitter, onParagraph } = setup();
    splitter.dispose();
    expect(() => splitter.reset()).not.toThrow();
    splitter.update("ignored", 0);
    expect(splitter.flush()).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();
  });

  it("dispose makes all later calls no-ops", () => {
    const { splitter, onParagraph } = setup();

    splitter.update("dropped", 0);
    splitter.dispose();

    splitter.update("after dispose", 100);
    expect(splitter.tick(100_000)).toBeUndefined();
    expect(splitter.flush()).toBeUndefined();
    expect(onParagraph).not.toHaveBeenCalled();
  });

  it("uses the injected clock when no timestamp is given", () => {
    let time = 0;
    const { splitter, onParagraph } = setup({ now: () => time });

    splitter.update("clocked");
    time = 1999;
    expect(splitter.tick()).toBeUndefined();

    time = 2000;
    expect(splitter.tick()).toBe("clocked");
    expect(onParagraph).toHaveBeenCalledWith("clocked");
  });
});
