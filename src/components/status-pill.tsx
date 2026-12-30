import { cn } from "@/lib/utils";
import type { MicStatus } from "@/types";

// Only "ready" (Mic Ready) is in the Figma frames; the other states are DESIGN.md §9 proposals.
const STATUS_META: Record<MicStatus, { label: string; className: string; dotClassName: string }> = {
  ready: { label: "Mic Ready", className: "border-success text-success", dotClassName: "bg-success" },
  listening: { label: "Listening", className: "border-brand text-brand-soft", dotClassName: "bg-brand" },
  idle: { label: "Paused", className: "border-border text-muted-foreground", dotClassName: "bg-muted-foreground" },
  error: { label: "Mic Error", className: "border-destructive text-destructive", dotClassName: "bg-destructive" },
};

export type StatusPillProps = {
  status?: MicStatus;
  className?: string;
};

export function StatusPill({ status = "ready", className }: StatusPillProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center gap-1 rounded-full border bg-secondary px-4 text-xs leading-4 font-medium tracking-[0.2px]",
        meta.className,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-2 rounded-full", meta.dotClassName)} />
      {meta.label}
    </span>
  );
}
