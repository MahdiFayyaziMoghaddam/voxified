// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeParam {
  values: number[] = [];
  setValueAtTime = vi.fn((value: number) => {
    this.values.push(value);
  });
  exponentialRampToValueAtTime = vi.fn();
}

class FakeOscillator {
  type = "sine";
  frequency = new FakeParam();
  connect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class FakeGain {
  gain = new FakeParam();
  connect = vi.fn();
}

let oscillators: FakeOscillator[] = [];
let gains: FakeGain[] = [];

class FakeAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => undefined);
  createOscillator = vi.fn(() => {
    const osc = new FakeOscillator();
    oscillators.push(osc);
    return osc as unknown as OscillatorNode;
  });
  createGain = vi.fn(() => {
    const gain = new FakeGain();
    gains.push(gain);
    return gain as unknown as GainNode;
  });
}

function setAudioContext(value: unknown) {
  Object.defineProperty(window, "AudioContext", { configurable: true, writable: true, value });
}

function clearAudioContext() {
  Object.defineProperty(window, "AudioContext", { configurable: true, writable: true, value: undefined });
  Object.defineProperty(window, "webkitAudioContext", { configurable: true, writable: true, value: undefined });
}

async function loadPlayToggleSound() {
  vi.resetModules();
  const mod = await import("@/lib/sound");
  return mod.playToggleSound;
}

beforeEach(() => {
  oscillators = [];
  gains = [];
});

afterEach(() => {
  clearAudioContext();
  vi.resetModules();
});

describe("playToggleSound", () => {
  it("creates two oscillators with rising tones when listening turns on", async () => {
    setAudioContext(FakeAudioContext);
    const playToggleSound = await loadPlayToggleSound();

    playToggleSound(true);

    expect(oscillators).toHaveLength(2);
    expect(gains).toHaveLength(2);
    const frequencies = oscillators.map((osc) => osc.frequency.values[0]);
    expect(frequencies).toEqual([660, 880]);
    expect(oscillators[0].start).toHaveBeenCalledTimes(1);
    expect(oscillators[0].stop).toHaveBeenCalledTimes(1);
  });

  it("uses falling tones when listening turns off", async () => {
    setAudioContext(FakeAudioContext);
    const playToggleSound = await loadPlayToggleSound();

    playToggleSound(false);

    const frequencies = oscillators.map((osc) => osc.frequency.values[0]);
    expect(frequencies).toEqual([880, 660]);
  });

  it("frequencies differ between on and off", async () => {
    setAudioContext(FakeAudioContext);
    const playToggleSound = await loadPlayToggleSound();

    playToggleSound(true);
    const on = oscillators.map((osc) => osc.frequency.values[0]);
    oscillators = [];
    playToggleSound(false);
    const off = oscillators.map((osc) => osc.frequency.values[0]);

    expect(on).not.toEqual(off);
  });

  it("resumes a suspended context", async () => {
    const resume = vi.fn(async () => undefined);
    class SuspendedAudioContext extends FakeAudioContext {
      state: AudioContextState = "suspended";
      override resume = resume;
    }
    setAudioContext(SuspendedAudioContext);
    const playToggleSound = await loadPlayToggleSound();

    playToggleSound(true);

    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("does not throw when AudioContext is missing", async () => {
    clearAudioContext();
    const playToggleSound = await loadPlayToggleSound();

    expect(() => playToggleSound(true)).not.toThrow();
    expect(() => playToggleSound(false)).not.toThrow();
  });
});
