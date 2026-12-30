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

const EQ_BARS = 12;

export type MicOrbProps = {
  state?: MicState;
  onToggle?: () => void;
};

export function MicOrb({ state = "listening", onToggle }: MicOrbProps) {
  const listening = state === "listening";
  return (
    <div className="relative flex size-24 items-center justify-center">
      {listening && (
        <>
          <span aria-hidden="true" className="absolute -inset-4 rounded-full border border-brand bg-brand/5" />
          <span aria-hidden="true" className="orb-ring absolute inset-0 rounded-full border border-brand" />
          <span
            aria-hidden="true"
            className="orb-ring orb-ring-delay absolute inset-0 rounded-full border border-brand"
          />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {Array.from({ length: EQ_BARS }, (_, index) => (
              <span
                key={index}
                className="absolute top-1/2 left-1/2 size-0"
                style={{ transform: `rotate(${(index * 360) / EQ_BARS}deg)` }}
              >
                <span
                  className={cn(
                    "orb-bar absolute -top-[72px] left-[-1.5px] block h-3 w-[3px] rounded-full",
                    index % 2 === 0 ? "bg-brand" : "bg-brand-soft",
                  )}
                  style={{ animationDelay: `${(index % 4) * 0.14}s` }}
                />
              </span>
            ))}
          </span>
        </>
      )}
      <button
        type="button"
        aria-pressed={listening}
        aria-label="Toggle continuous listening"
        onClick={onToggle}
        className={cn(
          "relative flex size-24 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          ORB_STYLES[state],
        )}
      >
        <Mic className="size-7" aria-hidden="true" />
      </button>
    </div>
  );
}
