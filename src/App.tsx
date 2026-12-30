import { useState } from "react";

import type { AppSettings, MicState, Screen, Session, VoiceCommand } from "@/types";
import { DEMO_COMMANDS, DEMO_SESSIONS, DEMO_SETTINGS, DESTINATION_OPTIONS } from "@/demo-data";
import { AppHeader } from "@/components/app-header";
import { VoiceCommandModal, type VoiceCommandDraft } from "@/components/voice-command-modal";
import { ListenerDashboard } from "@/screens/listener-dashboard";
import { History } from "@/screens/history";
import { Settings } from "@/screens/settings";

type ModalState = { mode: "create" } | { mode: "edit"; command: VoiceCommand } | null;

const NEW_COMMAND_DEFAULTS: VoiceCommandDraft = {
  phrase: "Create note",
  action: "save-note",
  destination: DESTINATION_OPTIONS[0],
};

function copyText(text: string) {
  navigator.clipboard.writeText(text).catch(() => undefined);
}

// Shortcut: plain-text demo export; Builder replaces with the real export format.
function downloadHistory(sessions: Session[]) {
  const text = sessions
    .map(
      (session) =>
        `${session.title} (${session.dateLabel})\n\n${session.paragraphs
          .map((paragraph) => `[${paragraph.time}] ${paragraph.text}`)
          .join("\n\n")}`,
    )
    .join("\n\n---\n\n");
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
  const [sessions, setSessions] = useState<Session[]>(DEMO_SESSIONS);
  const [selectedSessionId, setSelectedSessionId] = useState<string | undefined>(DEMO_SESSIONS[0]?.id);
  const [settings, setSettings] = useState<AppSettings>(DEMO_SETTINGS);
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
    const paragraph = sessions.flatMap((session) => session.paragraphs).find((item) => item.id === id);
    if (paragraph) copyText(paragraph.text);
  };

  const handleCopySelected = (sessionId: string, paragraphIds: string[]) => {
    const session = sessions.find((item) => item.id === sessionId);
    const text = session?.paragraphs
      .filter((paragraph) => paragraphIds.includes(paragraph.id))
      .map((paragraph) => paragraph.text)
      .join("\n\n");
    if (text) copyText(text);
  };

  const handleToggleParagraph = (sessionId: string, paragraphId: string, selected: boolean) => {
    setSessions((current) =>
      current.map((session) =>
        session.id !== sessionId
          ? session
          : {
              ...session,
              paragraphs: session.paragraphs.map((paragraph) =>
                paragraph.id === paragraphId ? { ...paragraph, selected } : paragraph,
              ),
            },
      ),
    );
  };

  const handleDeleteParagraphs = (sessionId: string, paragraphIds: string[]) => {
    if (paragraphIds.length === 0) return;
    setSessions((current) =>
      current.map((session) =>
        session.id !== sessionId
          ? session
          : {
              ...session,
              paragraphCount: Math.max(0, session.paragraphCount - paragraphIds.length),
              paragraphs: session.paragraphs.filter((paragraph) => !paragraphIds.includes(paragraph.id)),
            },
      ),
    );
  };

  const handleClearHistory = () => {
    setSessions([]);
    setSelectedSessionId(undefined);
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
              transcripts={sessions[0]?.paragraphs ?? []}
              commands={commands}
              onAddCommand={() => setModal({ mode: "create" })}
              onEditCommand={(command) => setModal({ mode: "edit", command })}
              onDeleteCommand={handleDeleteCommand}
              onToggleCommand={handleToggleCommand}
              onCopyTranscript={handleCopyTranscript}
            />
          )}
          {screen === "history" && (
            <History
              sessions={sessions}
              selectedSessionId={selectedSessionId}
              onSelectSession={setSelectedSessionId}
              onToggleParagraph={handleToggleParagraph}
              onDeleteParagraph={(sessionId, paragraphId) => handleDeleteParagraphs(sessionId, [paragraphId])}
              onDeleteSelected={handleDeleteParagraphs}
              onCopySelected={handleCopySelected}
              onExport={() => downloadHistory(sessions)}
            />
          )}
          {screen === "settings" && (
            <Settings
              settings={settings}
              onChange={(patch) => setSettings((current) => ({ ...current, ...patch }))}
              onAddCommand={() => setModal({ mode: "create" })}
              onClearHistory={handleClearHistory}
            />
          )}
        </main>
      </div>

      {modal && (
        <VoiceCommandModal
          key={modal.mode === "edit" ? modal.command.id : "create"}
          mode={modal.mode}
          initialValue={
            modal.mode === "edit"
              ? {
                  phrase: modal.command.phrase,
                  action: modal.command.action,
                  destination:
                    modal.command.action === "save-note"
                      ? (modal.command.destination ?? NEW_COMMAND_DEFAULTS.destination)
                      : undefined,
                }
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
