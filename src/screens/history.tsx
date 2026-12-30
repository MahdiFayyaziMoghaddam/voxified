import { useState } from "react";
import { Download, Search } from "lucide-react";

import type { Paragraph } from "@/types";
import { Button } from "@/components/ui/button";
import { CommandChip } from "@/components/command-chip";

export type HistoryProps = {
  paragraphs: Paragraph[];
  onExport: () => void;
};

export function History({ paragraphs, onExport }: HistoryProps) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const visible = normalized
    ? paragraphs.filter((paragraph) => paragraph.text.toLowerCase().includes(normalized))
    : paragraphs;

  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-4 px-6 pt-8 pb-16">
      <h1 className="sr-only">History</h1>
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            aria-label="Search transcripts"
            placeholder="Search transcripts..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-card pr-4 pl-[41px] text-sm leading-[22px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onExport}
          className="h-[38px] shrink-0 gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm leading-5 font-medium text-foreground shadow-none hover:bg-secondary/80 has-[>svg]:px-4"
        >
          <Download className="size-4 text-brand-soft" aria-hidden="true" />
          Export
        </Button>
      </div>

      {paragraphs.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          No paragraphs yet
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          No paragraphs match &quot;{query.trim()}&quot;
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((paragraph) => (
            <article
              key={paragraph.id}
              className="flex w-full flex-col gap-2 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <time className="font-mono text-xs leading-4 text-brand-soft">{paragraph.time}</time>
                {paragraph.matchedCommand && <CommandChip name={paragraph.matchedCommand} />}
              </div>
              <p className="text-sm leading-[22px] text-foreground">{paragraph.text}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
