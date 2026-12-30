import { cn } from "@/lib/utils";
import type { MicStatus, Screen } from "@/types";
import { StatusPill } from "@/components/status-pill";

const TABS: { value: Screen; label: string }[] = [
  { value: "listener", label: "Listener" },
  { value: "history", label: "History" },
  { value: "settings", label: "Settings" },
];

// Waveform mark from Figma (node 1:8): five rounded vertical strokes.
function BrandMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-lg border border-brand bg-brand-deep">
      <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden="true">
        <g stroke="var(--brand-soft)" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7.5v5" />
          <path d="M7 5v10" />
          <path d="M10 3.5v13" />
          <path d="M13 5v10" />
          <path d="M16 7.5v5" />
        </g>
      </svg>
    </span>
  );
}

export type AppHeaderProps = {
  active: Screen;
  onNavigate: (screen: Screen) => void;
  status?: MicStatus;
};

export function AppHeader({ active, onNavigate, status = "ready" }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 h-[65px] shrink-0 border-b border-border bg-background/90 backdrop-blur-[24px]">
      <div className="mx-auto flex h-16 w-full max-w-[1024px] items-center justify-between px-6">
        <button
          type="button"
          onClick={() => onNavigate("listener")}
          className="flex items-center gap-2 rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <BrandMark />
          <span className="text-lg leading-6 font-semibold tracking-[-0.1px] text-foreground">Voxified</span>
        </button>

        <nav aria-label="Primary" className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
          {TABS.map((tab) => {
            const isActive = tab.value === active;
            return (
              <button
                key={tab.value}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigate(tab.value)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-xs leading-4 font-medium tracking-[0.2px] transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  isActive
                    ? "border-brand bg-secondary text-brand-soft"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <StatusPill status={status} />
      </div>
    </header>
  );
}
