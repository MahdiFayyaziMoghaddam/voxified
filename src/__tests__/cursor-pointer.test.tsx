// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Copy } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";

import { AppHeader } from "@/components/app-header";
import { IconButton } from "@/components/icon-button";
import { MicOrb } from "@/components/mic-orb";
import { Switch } from "@/components/switch";
import { VoiceCommandModal } from "@/components/voice-command-modal";
import { ListenerDashboard } from "@/screens/listener-dashboard";

afterEach(cleanup);

describe("cursor-pointer on interactive elements", () => {
  it("AppHeader brand button and tabs are clickable with cursor-pointer", () => {
    render(<AppHeader active="listener" onNavigate={() => {}} />);
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass("cursor-pointer");
    }
    expect(screen.getByRole("button", { name: /voxified/i })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "Listener" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "History" })).toHaveClass("cursor-pointer");
  });

  it("AppHeader has no Settings tab", () => {
    render(<AppHeader active="listener" onNavigate={() => {}} />);
    expect(screen.queryByRole("button", { name: /settings/i })).not.toBeInTheDocument();
  });

  it("MicOrb button has cursor-pointer", () => {
    render(<MicOrb state="listening" />);
    expect(screen.getByRole("button", { name: /continuous listening/i })).toHaveClass("cursor-pointer");
  });

  it("Switch has cursor-pointer", () => {
    render(<Switch label="Enable command" checked />);
    expect(screen.getByRole("switch", { name: "Enable command" })).toHaveClass("cursor-pointer");
  });

  it("IconButton has cursor-pointer", () => {
    render(<IconButton label="Copy paragraph" icon={Copy} />);
    expect(screen.getByRole("button", { name: "Copy paragraph" })).toHaveClass("cursor-pointer");
  });

  it("shadcn Button in ListenerDashboard carries cursor-pointer", () => {
    render(<ListenerDashboard micState="idle" commands={[]} transcripts={[]} />);
    expect(screen.getByRole("button", { name: /add command/i })).toHaveClass("cursor-pointer");
  });

  it("VoiceCommandModal buttons carry cursor-pointer", () => {
    render(<VoiceCommandModal />);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "Save Command" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "Close modal" })).toHaveClass("cursor-pointer");
  });
});
