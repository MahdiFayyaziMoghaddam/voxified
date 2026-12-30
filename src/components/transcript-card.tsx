import { Copy } from "lucide-react";

import { cn } from "@/lib/utils";
import { IconButton } from "@/components/icon-button";
import { CommandChip } from "@/components/command-chip";

export type TranscriptCardProps = {
  time: string;
  text: string;
  matchedCommand?: string;
  /** Latest / live capture: violet border and dot. Otherwise the card is settled. */
  live?: boolean;
  onCopy?: () => void;
  className?: string;
};

export function TranscriptCard({ time, text, matchedCommand, live, onCopy, className }: TranscriptCardProps) {
  return (
    <article
      className={cn(
        "flex min-h-[142px] w-full flex-col gap-2 rounded-2xl border bg-card p-6",
        live ? "border-brand" : "border-border",
        className,
      )}
    >
      <header className="flex min-h-8 items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              live ? "bg-brand" : matchedCommand ? "bg-success" : "bg-muted-foreground",
            )}
          />
          <time className="font-mono text-xs leading-4 text-brand-soft">{time}</time>
          {matchedCommand && <CommandChip name={matchedCommand} />}
        </div>
        <IconButton label="Copy paragraph" icon={Copy} onClick={onCopy} />
      </header>
      <p className="text-base leading-[26px] text-foreground">{text}</p>
    </article>
  );
}
