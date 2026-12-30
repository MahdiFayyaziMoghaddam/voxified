import { Mic } from "lucide-react";

import { cn } from "@/lib/utils";
import type { MicState } from "@/types";

const ORB_STYLES: Record<MicState, string> = {
  listening: "border-brand-soft bg-primary text-primary-foreground shadow-[0_0_40px_rgba(139,92,246,0.3)]",
  idle: "border-border bg-secondary text-muted-foreground hover:bg-secondary/80",
  error: "border-destructive bg-destructive text-white",
};

// "listening" is from the Figma frame; idle/error labels are DESIGN.md §9 proposals.
export const ORB_LABELS: Record<MicState, string> = {
  listening: "Listening...",
  idle: "Paused",
  error: "Microphone unavailable",
};

export type MicOrbProps = {
  state?: MicState;
  onToggle?: () => void;
};

export function MicOrb({ state = "listening", onToggle }: MicOrbProps) {
  return (
    <div className="relative flex size-24 items-center justify-center">
      {state === "listening" && (
        <span aria-hidden="true" className="absolute -inset-4 rounded-full border border-brand bg-brand/5" />
      )}
      <button
        type="button"
        aria-pressed={state === "listening"}
        aria-label="Toggle continuous listening"
        onClick={onToggle}
        className={cn(
          "relative flex size-24 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          ORB_STYLES[state],
        )}
      >
        <Mic className="size-7" aria-hidden="true" />
      </button>
    </div>
  );
}
