import { useState } from "react";

import type { MicState, Paragraph, Screen, VoiceCommand } from "@/types";
import { DEMO_COMMANDS, DEMO_PARAGRAPHS } from "@/demo-data";
import { AppHeader } from "@/components/app-header";
import { VoiceCommandModal, type VoiceCommandDraft } from "@/components/voice-command-modal";
import { ListenerDashboard } from "@/screens/listener-dashboard";
import { History } from "@/screens/history";

type ModalState = { mode: "create" } | { mode: "edit"; command: VoiceCommand } | null;

const NEW_COMMAND_DEFAULTS: VoiceCommandDraft = { title: "", command: "" };

function copyText(text: string) {
  navigator.clipboard.writeText(text).catch(() => undefined);
}

// Shortcut: plain-text demo export; Builder replaces with the real export format.
function downloadHistory(paragraphs: Paragraph[]) {
  const text = paragraphs.map((paragraph) => `[${paragraph.time}] ${paragraph.text}`).join("\n\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "voxified-history.txt";
  link.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [screen, setScreen] = useState<Screen>("listener");
  const [micState, setMicState] = useState<MicState>("listening");
  const [commands, setCommands] = useState<VoiceCommand[]>(DEMO_COMMANDS);
  const [paragraphs] = useState<Paragraph[]>(DEMO_PARAGRAPHS);
  const [modal, setModal] = useState<ModalState>(null);

  const handleToggleMic = () => setMicState((current) => (current === "listening" ? "idle" : "listening"));

  const handleSaveCommand = (draft: VoiceCommandDraft) => {
    if (modal?.mode === "edit") {
      setCommands((current) =>
        current.map((command) => (command.id === modal.command.id ? { ...command, ...draft } : command)),
      );
    } else {
      setCommands((current) => [...current, { id: crypto.randomUUID(), enabled: true, ...draft }]);
    }
    setModal(null);
  };

  const handleToggleCommand = (id: string, enabled: boolean) => {
    setCommands((current) => current.map((command) => (command.id === id ? { ...command, enabled } : command)));
  };

  const handleDeleteCommand = (id: string) => {
    setCommands((current) => current.filter((command) => command.id !== id));
  };

  const handleCopyTranscript = (id: string) => {
    const paragraph = paragraphs.find((item) => item.id === id);
    if (paragraph) copyText(paragraph.text);
  };

  return (
    <>
      <div
        aria-hidden={modal ? true : undefined}
        inert={modal ? true : undefined}
        className="flex h-screen flex-col overflow-hidden bg-background text-foreground"
      >
        <AppHeader active={screen} onNavigate={setScreen} status={micState} />

        <main className="flex-1 overflow-y-auto">
          {screen === "listener" && (
            <ListenerDashboard
              micState={micState}
              onToggleMic={handleToggleMic}
              transcripts={paragraphs}
              commands={commands}
              onAddCommand={() => setModal({ mode: "create" })}
              onEditCommand={(command) => setModal({ mode: "edit", command })}
              onDeleteCommand={handleDeleteCommand}
              onToggleCommand={handleToggleCommand}
              onCopyTranscript={handleCopyTranscript}
            />
          )}
          {screen === "history" && (
            <History paragraphs={paragraphs} onExport={() => downloadHistory(paragraphs)} />
          )}
        </main>
      </div>

      {modal && (
        <VoiceCommandModal
          key={modal.mode === "edit" ? modal.command.id : "create"}
          mode={modal.mode}
          initialValue={
            modal.mode === "edit"
              ? { title: modal.command.title, command: modal.command.command }
              : NEW_COMMAND_DEFAULTS
          }
          onClose={() => setModal(null)}
          onSave={handleSaveCommand}
        />
      )}
    </>
  );
}

export default App;
