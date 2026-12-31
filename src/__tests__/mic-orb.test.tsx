// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { MicOrb, ORB_LABELS } from "@/components/mic-orb";

afterEach(cleanup);

function renderOrb(state: "listening" | "idle" | "error") {
  const { container } = render(<MicOrb state={state} />);
  return {
    rings: container.querySelectorAll(".orb-ring"),
    bars: container.querySelectorAll(".orb-bar"),
  };
}

describe("MicOrb equalizer", () => {
  it("renders rings and 12 equalizer bars while listening", () => {
    const { rings, bars } = renderOrb("listening");
    expect(rings.length).toBeGreaterThan(0);
    expect(bars.length).toBe(12);
  });

  it("does not render equalizer when idle", () => {
    const { rings, bars } = renderOrb("idle");
    expect(rings.length).toBe(0);
    expect(bars.length).toBe(0);
  });

  it("does not render equalizer on error", () => {
    const { rings, bars } = renderOrb("error");
    expect(rings.length).toBe(0);
    expect(bars.length).toBe(0);
  });

  it("exposes labels per state", () => {
    expect(ORB_LABELS.listening).toMatch(/listening/i);
    expect(ORB_LABELS.idle).toMatch(/paused/i);
    expect(ORB_LABELS.error).toMatch(/microphone unavailable/i);
  });
});
