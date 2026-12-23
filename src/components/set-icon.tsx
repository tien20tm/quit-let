import { Layers } from "lucide-react";
import type { Dict } from "@/i18n";

// Shared by server pages and the client list, so it must stay free of "use client".
export function SetIcon() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink">
      <Layers size={20} />
    </span>
  );
}

export const setMeta = (t: Dict, s: { cardCount: number; owner: string }) => t.sets.meta(t.common.cards(s.cardCount), s.owner);
export const ownerLabel = (t: Dict, s: { ownerId: string; ownerName: string }, viewerId: string | undefined) =>
  s.ownerId === viewerId ? t.sets.yours : t.sets.by(s.ownerName);
