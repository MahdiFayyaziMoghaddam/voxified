import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/icon-button";

export type VoiceCommandDraft = {
  title: string;
  command: string;
};

export type VoiceCommandModalProps = {
  mode?: "create" | "edit";
  initialValue?: Partial<VoiceCommandDraft>;
  onClose?: () => void;
  onSave?: (draft: VoiceCommandDraft) => void;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function VoiceCommandModal({ mode = "create", initialValue, onClose, onSave }: VoiceCommandModalProps) {
  const [title, setTitle] = useState(initialValue?.title ?? "");
  const [command, setCommand] = useState(initialValue?.command ?? "");

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, []);

  const canSave = title.trim().length > 0 && command.trim().length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;
    onSave?.({ title: title.trim(), command: command.trim() });
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-y-auto bg-background/90 p-4"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute flex size-28 items-center justify-center rounded-full border border-brand bg-primary opacity-25"
      >
        <Mic className="size-10 text-white" />
      </div>

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-command-modal-title"
        className="relative flex max-h-[calc(100dvh-32px)] w-[512px] max-w-[calc(100vw-32px)] cursor-auto flex-col overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-[0_0_64px_rgba(13,11,20,0.9)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border pb-4">
          <h2
            id="voice-command-modal-title"
            className="text-[22px] leading-7 font-semibold tracking-[-0.25px] text-foreground"
          >
            {mode === "edit" ? "Edit Voice Command" : "Add Voice Command"}
          </h2>
          <IconButton label="Close modal" icon={X} size="lg" onClick={onClose} />
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-6">
          <div className="flex flex-col gap-1">
            <label htmlFor="command-title" className="text-sm leading-5 font-medium text-foreground">
              Title
            </label>
            <input
              id="command-title"
              ref={inputRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Open YouTube"
              className="h-9 w-full rounded-lg border border-border bg-secondary px-4 py-2 text-sm leading-[22px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="command-script" className="text-sm leading-5 font-medium text-foreground">
              Command
            </label>
            <textarea
              id="command-script"
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="Start-Process https://youtube.com"
              rows={3}
              spellCheck={false}
              className="min-h-[84px] w-full resize-y rounded-lg border border-border bg-secondary px-4 py-2 font-mono text-[13px] leading-[18px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            />
          </div>

          <div className="rounded-lg border border-border bg-background px-4 py-2">
            <p className="text-xs leading-4 font-medium tracking-[0.2px] text-success">→ Runs in PowerShell</p>
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-[38px] rounded-lg border border-border bg-secondary px-4 py-2 text-sm leading-5 font-medium text-foreground shadow-none hover:bg-secondary/80"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSave}
              className="h-[38px] rounded-lg border border-brand bg-primary px-6 py-2 text-sm leading-5 font-medium text-primary-foreground shadow-none hover:bg-primary/90"
            >
              Save Command
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
