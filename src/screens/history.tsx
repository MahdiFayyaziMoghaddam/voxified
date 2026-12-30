import { useState } from "react";
import { Copy, Download, Search, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Session } from "@/types";
import { DATE_FILTER_OPTIONS } from "@/demo-data";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/icon-button";
import { ParagraphCard } from "@/components/paragraph-card";
import { SelectField } from "@/components/select-field";

export type HistoryProps = {
  sessions: Session[];
  selectedSessionId?: string;
  onSelectSession?: (id: string) => void;
  onToggleParagraph?: (sessionId: string, paragraphId: string, selected: boolean) => void;
  onDeleteParagraph?: (sessionId: string, paragraphId: string) => void;
  onCopySelected?: (sessionId: string, paragraphIds: string[]) => void;
  onDeleteSelected?: (sessionId: string, paragraphIds: string[]) => void;
  onExport?: () => void;
};

export function History({
  sessions,
  selectedSessionId,
  onSelectSession,
  onToggleParagraph,
  onDeleteParagraph,
  onCopySelected,
  onDeleteSelected,
  onExport,
}: HistoryProps) {
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("All dates");

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSessions = sessions.filter((session) => {
    const matchesDate = dateFilter === "All dates" || session.dateLabel.startsWith(dateFilter);
    const matchesQuery =
      normalizedQuery.length === 0 ||
      session.title.toLowerCase().includes(normalizedQuery) ||
      session.paragraphs.some((paragraph) => paragraph.text.toLowerCase().includes(normalizedQuery));
    return matchesDate && matchesQuery;
  });

  const activeSession = filteredSessions.find((session) => session.id === selectedSessionId) ?? filteredSessions[0];
  const selectedIds = activeSession?.paragraphs.filter((p) => p.selected).map((p) => p.id) ?? [];

  const groupOrder: string[] = [];
  for (const session of filteredSessions) {
    if (!groupOrder.includes(session.dateLabel)) groupOrder.push(session.dateLabel);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1024px] flex-col gap-6 px-6 pt-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.4px] text-foreground">History</h1>
        <Button
          type="button"
          variant="outline"
          onClick={onExport}
          className="h-[38px] gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm leading-5 font-medium text-foreground shadow-none hover:bg-secondary/80 has-[>svg]:px-4"
        >
          <Download className="size-4 text-brand-soft" aria-hidden="true" />
          Export
        </Button>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="relative col-span-8">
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
        <SelectField
          className="col-span-4"
          ariaLabel="Filter by date"
          value={dateFilter}
          options={DATE_FILTER_OPTIONS}
          onValueChange={setDateFilter}
          selectClassName="bg-card"
        />
      </div>

      {filteredSessions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          {sessions.length === 0
            ? "No sessions yet"
            : normalizedQuery.length > 0
              ? `No transcripts match "${query.trim()}"`
              : "No sessions match this date filter"}
        </p>
      ) : (
        <div className="grid grid-cols-12 items-start gap-6">
          <aside aria-label="Listening sessions" className="col-span-4 flex flex-col gap-4">
            {groupOrder.map((dateLabel) => (
              <div key={dateLabel} className="flex flex-col gap-2">
                <span className="text-xs leading-4 font-medium tracking-[0.2px] text-muted-foreground">{dateLabel}</span>
                {filteredSessions
                  .filter((session) => session.dateLabel === dateLabel)
                  .map((session) => {
                    const isSelected = session.id === activeSession?.id;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectSession?.(session.id)}
                        className={cn(
                          "flex w-full flex-col gap-1 rounded-lg border p-4 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                          isSelected
                            ? "border-brand bg-secondary"
                            : "border-border bg-card hover:border-muted-foreground/40",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-base leading-[22px] font-medium text-foreground">{session.title}</span>
                          <span
                            className={cn(
                              "font-mono text-xs leading-4 whitespace-nowrap",
                              isSelected ? "text-brand-soft" : "text-muted-foreground",
                            )}
                          >
                            {session.duration}
                          </span>
                        </span>
                        <span className="text-sm leading-[22px] text-muted-foreground">
                          {session.paragraphCount} paragraphs
                        </span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </aside>

          <section
            aria-label="Session transcription timeline"
            className="col-span-8 flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-card p-6"
          >
            {activeSession ? (
              <>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="text-lg leading-6 font-semibold tracking-[-0.1px] text-foreground">
                      {activeSession.title}
                    </h2>
                    <span className="text-xs leading-4 font-medium tracking-[0.2px] text-muted-foreground">
                      {activeSession.meta}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={selectedIds.length === 0}
                      onClick={() => onCopySelected?.(activeSession.id, selectedIds)}
                      className="h-[26px] gap-1 rounded-lg border border-border bg-secondary px-4 py-1 text-xs leading-4 font-medium tracking-[0.2px] text-foreground shadow-none hover:bg-secondary/80 has-[>svg]:px-4"
                    >
                      <Copy className="size-3.5 text-brand-soft" aria-hidden="true" />
                      Copy selected ({selectedIds.length})
                    </Button>
                    <IconButton
                      label="Delete selected"
                      icon={Trash2}
                      disabled={selectedIds.length === 0}
                      onClick={() => onDeleteSelected?.(activeSession.id, selectedIds)}
                    />
                  </div>
                </header>

                {activeSession.paragraphs.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No paragraphs in this session</p>
                ) : (
                  <div className="flex flex-col gap-4 border-l border-border pb-6 pl-6">
                    {activeSession.paragraphs.map((paragraph, index) => (
                      <ParagraphCard
                        key={paragraph.id}
                        index={index}
                        time={paragraph.time}
                        text={paragraph.text}
                        matchedCommand={paragraph.matchedCommand}
                        selected={paragraph.selected}
                        onSelectedChange={(selected) =>
                          onToggleParagraph?.(activeSession.id, paragraph.id, selected)
                        }
                        onDelete={() => onDeleteParagraph?.(activeSession.id, paragraph.id)}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">Select a session to view its transcript</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
