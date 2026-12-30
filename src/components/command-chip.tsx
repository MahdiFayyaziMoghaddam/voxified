import { Zap } from "lucide-react";

import { cn } from "@/lib/utils";

export type CommandChipProps = {
  name: string;
  /** Matched chips sit on selected (raised) history cards: fill switches to the page background. */
  onRaised?: boolean;
  className?: string;
};

export function CommandChip({ name, onRaised, className }: CommandChipProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1 rounded-full border border-success px-2 text-xs leading-4 font-medium tracking-[0.2px] text-success",
        onRaised ? "bg-card" : "bg-secondary",
        className,
      )}
    >
      <Zap className="size-3" aria-hidden="true" />
      {name}
    </span>
  );
}
