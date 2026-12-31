import { Zap } from "lucide-react";

import { cn } from "@/lib/utils";

export type CommandChipProps = {
  name: string;
  className?: string;
};

export function CommandChip({ name, className }: CommandChipProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1 rounded-full border border-success bg-secondary px-2 text-xs leading-4 font-medium tracking-[0.2px] text-success",
        className,
      )}
    >
      <Zap className="size-3" aria-hidden="true" />
      {name}
    </span>
  );
}
