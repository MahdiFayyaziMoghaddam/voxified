import { Plus } from "lucide-react";

import type { AppSettings } from "@/types";
import {
  FADE_OUT_OPTIONS,
  LANGUAGE_OPTIONS,
  MICROPHONE_OPTIONS,
  RETENTION_OPTIONS,
  SPLIT_PAUSE_OPTIONS,
} from "@/demo-data";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/select-field";
import { Switch } from "@/components/switch";

export type SettingsProps = {
  settings: AppSettings;
  onChange?: (patch: Partial<AppSettings>) => void;
  onAddCommand?: () => void;
  onClearHistory?: () => void;
};

const PANEL = "flex flex-col gap-4 rounded-2xl border border-border bg-card p-6";
const PANEL_TITLE = "text-lg leading-6 font-semibold tracking-[-0.1px] text-foreground";
const ROW_LABEL = "text-base leading-[22px] font-medium text-foreground";
const TOGGLE_ROW = "flex items-center justify-between gap-4 border-t border-border pt-2";

export function Settings({ settings, onChange, onAddCommand, onClearHistory }: SettingsProps) {
  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-6 px-6 pt-8 pb-16">
      <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.4px] text-foreground">Settings</h1>

      <section aria-labelledby="settings-audio" className={PANEL}>
        <h2 id="settings-audio" className={PANEL_TITLE}>
          Audio &amp; Transcription
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <SelectField
            label="Microphone"
            value={settings.microphone}
            options={MICROPHONE_OPTIONS}
            onValueChange={(microphone) => onChange?.({ microphone })}
          />
          <SelectField
            label="Language"
            value={settings.language}
            options={LANGUAGE_OPTIONS}
            onValueChange={(language) => onChange?.({ language })}
          />
          <SelectField
            label="Paragraph split pause"
            value={settings.splitPause}
            options={SPLIT_PAUSE_OPTIONS}
            onValueChange={(splitPause) => onChange?.({ splitPause })}
          />
          <SelectField
            label="Live card fade-out"
            value={settings.fadeOut}
            options={FADE_OUT_OPTIONS}
            onValueChange={(fadeOut) => onChange?.({ fadeOut })}
          />
        </div>
        <div className={TOGGLE_ROW}>
          <span className={ROW_LABEL}>Auto-listen on launch</span>
          <Switch
            label="Auto-listen on launch"
            checked={settings.autoListen}
            onCheckedChange={(autoListen) => onChange?.({ autoListen })}
          />
        </div>
        <div className={TOGGLE_ROW}>
          <span className={ROW_LABEL}>Clean filler words</span>
          <Switch
            label="Clean filler words"
            checked={settings.cleanFillers}
            onCheckedChange={(cleanFillers) => onChange?.({ cleanFillers })}
          />
        </div>
      </section>

      <section aria-labelledby="settings-commands" className={PANEL}>
        <div className="flex items-center justify-between gap-4">
          <h2 id="settings-commands" className={PANEL_TITLE}>
            Voice Commands
          </h2>
          <Button
            type="button"
            onClick={onAddCommand}
            className="h-[30px] gap-2 rounded-lg border border-brand bg-primary px-4 py-1 text-sm leading-5 font-medium text-primary-foreground shadow-none hover:bg-primary/90 has-[>svg]:px-4"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add voice command
          </Button>
        </div>
        <div className={TOGGLE_ROW}>
          <span className={ROW_LABEL}>Trigger only on completed paragraphs</span>
          <Switch
            label="Trigger only on completed paragraphs"
            checked={settings.triggerOnCompleted}
            onCheckedChange={(triggerOnCompleted) => onChange?.({ triggerOnCompleted })}
          />
        </div>
      </section>

      <section aria-labelledby="settings-retention" className={PANEL}>
        <h2 id="settings-retention" className={PANEL_TITLE}>
          Data Retention
        </h2>
        <SelectField
          label="History retention"
          value={settings.retention}
          options={RETENTION_OPTIONS}
          onValueChange={(retention) => onChange?.({ retention })}
        />
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <span className={ROW_LABEL}>Clear all transcription history</span>
          <Button
            type="button"
            variant="destructive"
            onClick={onClearHistory}
            className="h-9 rounded-lg bg-destructive px-4 py-2 text-sm leading-5 font-medium text-destructive-foreground shadow-none hover:bg-destructive/90 dark:bg-destructive"
          >
            Clear History
          </Button>
        </div>
      </section>
    </div>
  );
}
