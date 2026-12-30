import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CommandAction } from "@/types";
import { DESTINATION_OPTIONS } from "@/demo-data";
import { ACTION_META, ACTION_ORDER } from "@/components/action-meta";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/icon-button";
import { SelectField } from "@/components/select-field";

export type VoiceCommandDraft = {
  phrase: string;
  action: CommandAction;
  destination?: string;
};

export type VoiceCommandModalProps = {
  mode?: "create" | "edit";
  initialValue?: Partial<VoiceCommandDraft>;
  onClose?: () => void;
  onSave?: (draft: VoiceCommandDraft) => void;
};

// Only "save-note" has a designed destination. Open URL / Web Search copy is
// proposal copy from DESIGN.md §9.21 (not in Figma) — no destination is implied.
function previewOutcome(action: CommandAction, destination: string) {
  switch (action) {
    case "save-note":
      return `→ Saves to ${destination || "a note"}`;
    case "open-url":
      return "→ Opens URL";
    case "web-search":
      return "→ Searches the web";
  }
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function VoiceCommandModal({ mode = "create", initialValue, onClose, onSave }: VoiceCommandModalProps) {
  const [phrase, setPhrase] = useState(initialValue?.phrase ?? "");
  const [action, setAction] = useState<CommandAction>(initialValue?.action ?? "save-note");
  const [destination, setDestination] = useState(initialValue?.destination ?? DESTINATION_OPTIONS[0]);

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

  const showDestination = action === "save-note";
  const destinationOptions = DESTINATION_OPTIONS.includes(destination)
    ? DESTINATION_OPTIONS
    : [destination, ...DESTINATION_OPTIONS];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = phrase.trim();
    if (!trimmed) return;
    onSave?.({ phrase: trimmed, action, destination: showDestination ? destination : undefined });
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/90 p-4"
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
        className="relative flex max-h-[calc(100dvh-32px)] w-[512px] max-w-[calc(100vw-32px)] flex-col overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-[0_0_64px_rgba(13,11,20,0.9)]"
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
            <label htmlFor="command-trigger-phrase" className="text-sm leading-5 font-medium text-foreground">
              Trigger phrase
            </label>
            <input
              id="command-trigger-phrase"
              ref={inputRef}
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              placeholder="Create note"
              className="h-9 w-full rounded-lg border border-border bg-secondary px-4 py-2 font-mono text-[13px] leading-[18px] font-medium text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1" role="group" aria-labelledby="command-action-type-label">
            <span id="command-action-type-label" className="text-sm leading-5 font-medium text-foreground">
              Action type
            </span>
            <div className="grid grid-cols-3 gap-2">
              {ACTION_ORDER.map((value) => {
                const meta = ACTION_META[value];
                const Icon = meta.icon;
                const isSelected = value === action;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAction(value)}
                    className={cn(
                      "flex h-[54px] flex-col items-start justify-between rounded-lg border p-2 text-left text-xs leading-4 font-medium tracking-[0.2px] transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                      isSelected
                        ? "border-brand bg-brand-deep text-brand-tint [&_svg]:text-brand-soft"
                        : "border-border bg-secondary text-foreground [&_svg]:text-muted-foreground hover:border-muted-foreground/40",
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {showDestination && (
            <SelectField
              label="Destination"
              value={destination}
              options={destinationOptions}
              onValueChange={setDestination}
            />
          )}

          <div className="flex flex-col gap-1 rounded-lg border border-border bg-background px-4 py-2">
            <p className="text-sm leading-[22px] text-foreground">
              &quot;
              <span className="font-mono text-xs leading-4 text-brand-soft">{phrase || "…"}</span> Review Q1
              roadmap&quot;
            </p>
            <p className="text-xs leading-4 font-medium tracking-[0.2px] text-success">
              {previewOutcome(action, destination)}
            </p>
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
              disabled={phrase.trim().length === 0}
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
