import { useId } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectFieldProps = {
  label?: string;
  ariaLabel?: string;
  value: string;
  options: readonly string[];
  onValueChange?: (value: string) => void;
  className?: string;
  selectClassName?: string;
};

// Native <select> styled to the design: accessible, dark options, no Radix Select installed yet.
export function SelectField({
  label,
  ariaLabel,
  value,
  options,
  onValueChange,
  className,
  selectClassName,
}: SelectFieldProps) {
  const id = useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      {label && (
        <label htmlFor={id} className="text-sm leading-5 font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          aria-label={label ? undefined : ariaLabel}
          value={value}
          onChange={(event) => onValueChange?.(event.target.value)}
          className={cn(
            "h-10 w-full appearance-none rounded-lg border border-border bg-secondary pr-10 pl-4 text-sm leading-[22px] text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
            selectClassName,
          )}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    </div>
  );
}
