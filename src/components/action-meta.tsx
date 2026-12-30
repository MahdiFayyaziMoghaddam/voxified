import { ExternalLink, FilePlus2, Globe, type LucideIcon } from "lucide-react";

import type { CommandAction } from "@/types";

export const ACTION_META: Record<CommandAction, { label: string; icon: LucideIcon }> = {
  "open-url": { label: "Open URL", icon: ExternalLink },
  "save-note": { label: "Save Note", icon: FilePlus2 },
  "web-search": { label: "Web Search", icon: Globe },
};

export const ACTION_ORDER: CommandAction[] = ["open-url", "save-note", "web-search"];
