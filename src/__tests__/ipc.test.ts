import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(async () => undefined),
}));

import { invoke } from "@tauri-apps/api/core";
import { executeCommand } from "@/lib/ipc";

const invokeMock = vi.mocked(invoke);

beforeEach(() => {
  invokeMock.mockClear();
});

describe("PowerShell IPC", () => {
  it("trims the command and invokes execute_powershell", async () => {
    await executeCommand("  notepad.exe ");

    expect(invokeMock).toHaveBeenCalledTimes(1);
    expect(invokeMock).toHaveBeenCalledWith("execute_powershell", { command: "notepad.exe" });
  });

  it("rejects an empty command without calling invoke", async () => {
    await expect(executeCommand("")).rejects.toThrow(/empty/i);
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only command without calling invoke", async () => {
    await expect(executeCommand("   \t\n ")).rejects.toThrow(/empty/i);
    expect(invokeMock).not.toHaveBeenCalled();
  });
});
