import { describe, expect, it } from "vitest";

import type { MicState, MicStatus, Paragraph, Screen, VoiceCommand } from "@/types";

const sourceFiles = import.meta.glob("/src/**/*.{ts,tsx}");

describe("types module", () => {
  it("exports runtime module from @/types", async () => {
    const mod = await import("@/types");
    expect(mod).toBeTruthy();
  });

  it("Paragraph and VoiceCommand shapes are usable", () => {
    const screen: Screen = "history";
    const micState: MicState = "listening";
    const micStatus: MicStatus = "ready";
    const paragraph: Paragraph = { id: "p-1", time: "11:42:18 AM", text: "Hello world" };
    const command: VoiceCommand = {
      id: "cmd-1",
      title: "Open YouTube",
      command: "Start-Process https://youtube.com",
      enabled: true,
    };

    expect(screen).toBe("history");
    expect(micState).toBe("listening");
    expect(micStatus).toBe("ready");
    expect(paragraph).toMatchObject({ id: "p-1", text: "Hello world" });
    expect(command).toMatchObject({ title: "Open YouTube", command: "Start-Process https://youtube.com" });
  });

  it("types live in src/types/index.ts and legacy src/types.tsx is gone", () => {
    expect(Object.keys(sourceFiles)).toContain("/src/types/index.ts");
    expect(Object.keys(sourceFiles)).not.toContain("/src/types.tsx");
  });

  it("legacy src/demo-data.tsx is gone", () => {
    expect(Object.keys(sourceFiles)).not.toContain("/src/demo-data.tsx");
  });
});
