import { useEffect, useRef, useState } from "react";

import type { MicState, Paragraph, Screen, VoiceCommand } from "@/types";
import { matchCommand } from "@/lib/command-matcher";
import { executeCommand } from "@/lib/ipc";
import {
  createParagraphSplitter,
  PARAGRAPH_PAUSE_MS,
  type ParagraphSplitter,
} from "@/lib/paragraph-splitter";
import { playToggleSound } from "@/lib/sound";
import {
  createSpeechController,
  isFatalSpeechError,
  type SpeechController,
} from "@/lib/speech";
import { AppHeader } from "@/components/app-header";
import { VoiceCommandModal, type VoiceCommandDraft } from "@/components/voice-command-modal";
import { ListenerDashboard } from "@/screens/listener-dashboard";
import { History } from "@/screens/history";

type ModalState = { mode: "create" } | { mode: "edit"; command: VoiceCommand } | null;

const NEW_COMMAND_DEFAULTS: VoiceCommandDraft = { title: "", command: "" };
const LIVE_PARAGRAPH_ID = "live-paragraph";
const SPLITTER_TICK_MS = 200;

function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function copyText(text: string) {
  navigator.clipboard.writeText(text).catch(() => undefined);
}

// Shortcut: plain-text export only; upgrade to a structured format if history needs richer export.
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
  const [micState, setMicState] = useState<MicState>("idle");
  const [paragraphs, setParagraphs] = useState<Paragraph[]>([]);
  const [commands, setCommands] = useState<VoiceCommand[]>([]);
  const [modal, setModal] = useState<ModalState>(null);
  const [liveText, setLiveText] = useState("");

  const commandsRef = useRef(commands);
  const activeRef = useRef(true);
  // Characters of the session transcript already committed to paragraphs.
  const offsetRef = useRef(0);
  // Raw text of the latest finalized (not interim) speech handed to the splitter.
  const pendingRawRef = useRef("");
  // When the current live preview began, so its timestamp stays stable while it updates.
  const liveStartedAtRef = useRef<number | null>(null);
  const controllerRef = useRef<SpeechController | null>(null);
  const splitterRef = useRef<ParagraphSplitter | null>(null);

  useEffect(() => {
    commandsRef.current = commands;
  }, [commands]);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      controllerRef.current?.dispose();
      splitterRef.current?.dispose();
    };
  }, []);

  if (!splitterRef.current) {
    splitterRef.current = createParagraphSplitter({
      pauseMs: PARAGRAPH_PAUSE_MS,
      onParagraph: (text) => {
        offsetRef.current += pendingRawRef.current.length;
        pendingRawRef.current = "";
        liveStartedAtRef.current = null;
        setLiveText("");

        const match = matchCommand(text, commandsRef.current);
        const paragraph: Paragraph = {
          id: crypto.randomUUID(),
          time: formatTime(new Date()),
          text,
          ...(match ? { matchedCommand: match.title } : {}),
        };
        setParagraphs((current) => [paragraph, ...current]);

        if (match) {
          executeCommand(match.command).catch((error: unknown) => {
            console.warn("Command execution failed:", error);
          });
        }
      },
    });
  }

  function getController(): SpeechController {
    if (!controllerRef.current) {
      controllerRef.current = createSpeechController({
        onText: (combinedText, isFinal) => {
          if (!activeRef.current) return;
          const currentText = combinedText.slice(offsetRef.current);
          const preview = currentText.trim();

          if (preview) {
            if (liveStartedAtRef.current === null) liveStartedAtRef.current = Date.now();
          } else {
            liveStartedAtRef.current = null;
          }
          setLiveText(preview);

          // Only finalized speech feeds the splitter so commands never fire on interim text.
          if (isFinal) {
            pendingRawRef.current = currentText;
            splitterRef.current?.update(currentText, Date.now());
          }
        },
        onListeningChange: (listening) => {
          if (!activeRef.current) return;
          setMicState((current) => {
            if (listening) return "listening";
            return current === "error" ? "error" : "idle";
          });
        },
        onError: (message) => {
          if (!activeRef.current || !isFatalSpeechError(message)) return;
          offsetRef.current = 0;
          pendingRawRef.current = "";
          splitterRef.current?.reset();
          liveStartedAtRef.current = null;
          setLiveText("");
          setMicState("error");
        },
      });
    }
    return controllerRef.current;
  }

  useEffect(() => {
    if (micState !== "listening") return;
    const interval = window.setInterval(() => {
      splitterRef.current?.tick(Date.now());
    }, SPLITTER_TICK_MS);
    return () => window.clearInterval(interval);
  }, [micState]);

  const handleToggleMic = () => {
    const controller = getController();
    if (micState === "listening") {
      playToggleSound(false);
      controller.stop();
      splitterRef.current?.flush();
      liveStartedAtRef.current = null;
      setLiveText("");
      return;
    }

    // Fresh session: the transcript restarts from zero, so drop any stale pending text.
    playToggleSound(true);
    offsetRef.current = 0;
    pendingRawRef.current = "";
    splitterRef.current?.reset();
    liveStartedAtRef.current = null;
    setLiveText("");
    controller.start();
  };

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
    if (id === LIVE_PARAGRAPH_ID) {
      if (liveText) copyText(liveText);
      return;
    }
    const paragraph = paragraphs.find((item) => item.id === id);
    if (paragraph) copyText(paragraph.text);
  };

  const liveParagraph: Paragraph | null =
    liveText && liveStartedAtRef.current !== null
      ? { id: LIVE_PARAGRAPH_ID, time: formatTime(new Date(liveStartedAtRef.current)), text: liveText }
      : null;
  const transcripts = liveParagraph ? [liveParagraph, ...paragraphs] : paragraphs;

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
              transcripts={transcripts}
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
