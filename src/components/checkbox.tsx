import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type CheckboxProps = {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
};

export function Checkbox({ checked, onCheckedChange, label, disabled, className }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        "inline-flex size-[18px] shrink-0 items-center justify-center rounded-compact border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        checked ? "border-brand bg-primary text-white" : "border-border bg-transparent hover:border-muted-foreground",
        className,
      )}
    >
      {checked && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
    </button>
  );
}
