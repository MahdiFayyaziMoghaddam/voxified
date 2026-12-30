import { Copy, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/checkbox";
import { CommandChip } from "@/components/command-chip";
import { IconButton } from "@/components/icon-button";

export type ParagraphCardProps = {
  time: string;
  text: string;
  matchedCommand?: string;
  index: number;
  selected: boolean;
  onSelectedChange?: (selected: boolean) => void;
  onCopy?: () => void;
  onDelete?: () => void;
};

export function ParagraphCard({
  time,
  text,
  matchedCommand,
  index,
  selected,
  onSelectedChange,
  onCopy,
  onDelete,
}: ParagraphCardProps) {
  return (
    <article
      className={cn(
        "relative flex w-full flex-col gap-2 rounded-lg border p-4",
        selected ? "border-brand bg-secondary" : "border-border bg-card",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-[21px] -left-[30px] size-2.5 rounded-full ring-2 ring-background",
          matchedCommand ? "bg-success" : "bg-brand",
        )}
      />
      <header className="flex min-h-8 items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Checkbox
            label={`Select paragraph ${index + 1}`}
            checked={selected}
            onCheckedChange={onSelectedChange}
          />
          <time className="font-mono text-xs leading-4 text-brand-soft">{time}</time>
          {matchedCommand && <CommandChip name={matchedCommand} onRaised={selected} />}
        </div>
        <div className="flex items-center gap-1">
          <IconButton label="Copy paragraph" icon={Copy} variant="ghost" onClick={onCopy} />
          <IconButton label="Delete paragraph" icon={Trash2} variant="ghost" onClick={onDelete} />
        </div>
      </header>
      <p className="text-sm leading-[22px] text-foreground">{text}</p>
    </article>
  );
}
