"use client";

import { Star, Volume2 } from "lucide-react";
import { useState } from "react";
import { setStarred } from "@/app/actions";
import { useT } from "@/i18n/client";
import { speak } from "@/lib/speech";

// Small buttons that sit on a card. They stop the click so a flashcard underneath does not flip.

export function SpeakButton({ text, label, className = "icon-btn" }: { text: string; label?: string; className?: string }) {
  const t = useT();
  label ??= t.card.listen;
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
    >
      <Volume2 size={18} />
    </button>
  );
}

export function StarButton({ on, onToggle, className = "icon-btn" }: { on: boolean; onToggle: (on: boolean) => void; className?: string }) {
  const t = useT();
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={on ? t.card.unstar : t.card.star}
      title={on ? t.card.unstar : t.card.star}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(!on);
      }}
    >
      <Star size={18} className={on ? "fill-star text-text" : ""} />
    </button>
  );
}

// Starred cards, updated on screen at once and saved in the background; a failed save is undone.
export function useStars(initial: readonly string[]) {
  const t = useT();
  const [stars, setStars] = useState(() => new Set(initial));
  const [error, setError] = useState("");
  const apply = (ids: string[], on: boolean) =>
    setStars((s) => {
      const next = new Set(s);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  function star(ids: string[], on: boolean) {
    apply(ids, on);
    setError("");
    setStarred(ids, on)
      .then((ok) => {
        if (!ok) throw new Error("not saved");
      })
      .catch(() => {
        apply(ids, !on);
        setError(t.card.starError);
      });
  }
  return { stars, star, error };
}
