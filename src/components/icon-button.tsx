import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type IconButtonProps = {
  label: string;
  icon: LucideIcon;
  variant?: "boxed" | "ghost";
  size?: "md" | "lg";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

export function IconButton({ label, icon: Icon, variant = "boxed", size = "md", disabled, onClick, className }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        size === "lg" ? "size-9" : "size-8",
        variant === "boxed"
          ? "rounded-lg border border-border bg-secondary hover:border-muted-foreground/40 hover:text-foreground"
          : "rounded-compact hover:bg-secondary/60 hover:text-foreground",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}
