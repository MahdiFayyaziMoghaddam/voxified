// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { VoiceCommandModal } from "@/components/voice-command-modal";

afterEach(cleanup);

describe("voice command modal", () => {
  it("renders title and command fields with create heading", () => {
    render(<VoiceCommandModal />);
    expect(screen.getByRole("heading", { name: "Add Voice Command" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(screen.getByLabelText("Command")).toBeInTheDocument();
  });

  it("keeps Save disabled until both fields have non-whitespace content", () => {
    render(<VoiceCommandModal />);
    const save = screen.getByRole("button", { name: "Save Command" });
    const title = screen.getByLabelText("Title");
    const command = screen.getByLabelText("Command");

    expect(save).toBeDisabled();

    fireEvent.change(title, { target: { value: "Open YouTube" } });
    expect(save).toBeDisabled();

    fireEvent.change(title, { target: { value: "   " } });
    fireEvent.change(command, { target: { value: "notepad.exe" } });
    expect(save).toBeDisabled();

    fireEvent.change(title, { target: { value: "Open YouTube" } });
    expect(save).toBeEnabled();
  });

  it("saves trimmed title and command values", () => {
    const onSave = vi.fn();
    render(<VoiceCommandModal onSave={onSave} />);

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "  Open YouTube  " } });
    fireEvent.change(screen.getByLabelText("Command"), { target: { value: "  Start-Process https://youtube.com  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save Command" }));

    expect(onSave).toHaveBeenCalledWith({
      title: "Open YouTube",
      command: "Start-Process https://youtube.com",
    });
  });

  it("prefills values in edit mode and saves edits", () => {
    const onSave = vi.fn();
    render(
      <VoiceCommandModal
        mode="edit"
        initialValue={{ title: "Open Notepad", command: "notepad.exe" }}
        onSave={onSave}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit Voice Command" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Open Notepad");
    expect(screen.getByLabelText("Command")).toHaveValue("notepad.exe");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Open Notes" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Command" }));

    expect(onSave).toHaveBeenCalledWith({ title: "Open Notes", command: "notepad.exe" });
  });

  it("calls onClose from Cancel and Escape", () => {
    const onClose = vi.fn();
    render(<VoiceCommandModal onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
