import { invoke } from "@tauri-apps/api/core";

/** Runs a command in a new PowerShell window through the Tauri `execute_powershell` command. */
export async function executeCommand(command: string): Promise<void> {
  const trimmed = command.trim();
  if (!trimmed) {
    throw new Error("Command cannot be empty.");
  }
  await invoke("execute_powershell", { command: trimmed });
}
