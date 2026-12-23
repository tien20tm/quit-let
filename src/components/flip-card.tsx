"use client";

import type { ReactNode } from "react";
import { useT } from "@/i18n/client";

// A raised white flashcard. Click or press Space (handled by the parent) to flip.
// `tools` (speaker, star) float over the top-right corner, outside the button so they are not nested in it.
export function FlipCard({
  front,
  back,
  frontLabel,
  backLabel,
  flipped,
  onFlip,
  className = "h-72 sm:h-96",
  tools,
}: {
  front: string;
  back: string;
  frontLabel: string;
  backLabel: string;
  flipped: boolean;
  onFlip: () => void;
  className?: string;
  tools?: ReactNode;
}) {
  const t = useT();
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onFlip}
        aria-label={flipped ? t.card.flipBack(backLabel, back) : t.card.flip(frontLabel, front)}
        className={`flip block w-full text-left ${className}`}
      >
        <div className="flip-inner" data-flipped={flipped}>
          <Face text={front} hint={frontLabel} />
          <Face text={back} hint={backLabel} back />
        </div>
      </button>
      {tools && <div className="absolute top-2 right-2 flex gap-1">{tools}</div>}
    </div>
  );
}

function Face({ text, hint, back = false }: { text: string; hint: string; back?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`flip-face surface flex flex-col rounded-2xl ${back ? "flip-back" : ""}`}
    >
      <span className="pt-4 pl-14 text-sm font-semibold text-muted">{hint}</span>
      <span
        className={`flex flex-1 items-center justify-center overflow-auto px-14 pb-10 text-center break-words whitespace-pre-line ${
          text.length > 120 ? "text-lg" : text.length > 50 ? "text-2xl" : "text-3xl sm:text-4xl"
        }`}
      >
        {text}
      </span>
    </div>
  );
}
