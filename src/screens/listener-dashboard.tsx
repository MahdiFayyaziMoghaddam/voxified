import { Pencil, Plus, Trash2 } from "lucide-react";

import type { MicState, TranscriptCard as Transcript, VoiceCommand } from "@/types";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/icon-button";
import { MicOrb, ORB_LABELS } from "@/components/mic-orb";
import { Switch } from "@/components/switch";
import { TranscriptCard } from "@/components/transcript-card";
import { ACTION_META } from "@/components/action-meta";

export type ListenerDashboardProps = {
  micState?: MicState;
  onToggleMic?: () => void;
  transcripts?: Transcript[];
  commands?: VoiceCommand[];
  onAddCommand?: () => void;
  onEditCommand?: (command: VoiceCommand) => void;
  onDeleteCommand?: (id: string) => void;
  onToggleCommand?: (id: string, enabled: boolean) => void;
  onCopyTranscript?: (id: string) => void;
};

export function ListenerDashboard({
  micState = "listening",
  onToggleMic,
  transcripts = [],
  commands = [],
  onAddCommand,
  onEditCommand,
  onDeleteCommand,
  onToggleCommand,
  onCopyTranscript,
}: ListenerDashboardProps) {
  return (
    <div className="mx-auto flex w-full max-w-[1024px] flex-col gap-12 px-6 pt-8 pb-16">
      <section aria-label="Live microphone control" className="flex flex-col items-center gap-4 py-2">
        <MicOrb state={micState} onToggle={onToggleMic} />
        <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.25px] text-foreground">
          {ORB_LABELS[micState]}
        </h1>
      </section>

      <section aria-label="Live transcriptions" className="mx-auto flex w-full max-w-[768px] flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg leading-6 font-semibold tracking-[-0.1px] text-foreground">Live Transcriptions</h2>
            <span className="inline-flex h-[22px] min-w-[26px] items-center justify-center rounded-full border border-brand bg-brand-deep px-2 text-xs leading-4 text-brand-tint">
              {transcripts.length}
            </span>
          </div>
          <span className="text-xs leading-4 font-medium tracking-[0.2px] text-muted-foreground">Fades after 15s</span>
        </div>
        {transcripts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            Nothing captured yet
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {transcripts.map((card, index) => (
              <TranscriptCard
                key={card.id}
                time={card.time}
                text={card.text}
                matchedCommand={card.matchedCommand}
                live={index === 0}
                onCopy={() => onCopyTranscript?.(card.id)}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-label="Voice commands" className="mx-auto flex w-full max-w-[768px] flex-col gap-4 border-t border-border pt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg leading-6 font-semibold tracking-[-0.1px] text-foreground">Voice Commands</h2>
          <Button
            type="button"
            onClick={onAddCommand}
            className="h-[30px] gap-2 rounded-lg border border-brand bg-primary px-4 py-1 text-sm leading-5 font-medium text-primary-foreground shadow-none hover:bg-primary/90 has-[>svg]:px-4"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add Command
          </Button>
        </div>
        {commands.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            No commands yet — add one to trigger actions from speech
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {commands.map((command) => (
              <div
                key={command.id}
                className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-mono text-[13px] leading-[18px] font-medium text-brand-soft">
                    &quot;{command.phrase}&quot;
                  </span>
                  <span className="text-sm leading-[22px] text-muted-foreground">
                    {ACTION_META[command.action].label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <IconButton
                    label={`Edit ${command.phrase}`}
                    icon={Pencil}
                    variant="ghost"
                    onClick={() => onEditCommand?.(command)}
                  />
                  <IconButton
                    label={`Delete ${command.phrase}`}
                    icon={Trash2}
                    variant="ghost"
                    onClick={() => onDeleteCommand?.(command.id)}
                  />
                  <Switch
                    label={`Toggle ${command.phrase} command`}
                    checked={command.enabled}
                    onCheckedChange={(enabled) => onToggleCommand?.(command.id, enabled)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
