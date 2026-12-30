import { cn } from "@/lib/utils";

export type SwitchProps = {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
};

export function Switch({ checked, onCheckedChange, label, disabled, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border px-1 py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "justify-end border-brand bg-primary" : "justify-start border-border bg-card",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("block size-4 rounded-full transition-colors", checked ? "bg-white" : "bg-muted-foreground")}
      />
    </button>
  );
}
