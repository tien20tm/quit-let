"use client";

import { Pencil, Star } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { useLocale, useT } from "@/i18n/client";
import { MASTERED, type StudyCard } from "@/lib/study";
import { SpeakButton, StarButton, useStars } from "./card-tools";

type Sort = "progress" | "original" | "alpha";

// The set page's card list: star, listen, sort, and hide definitions to quiz yourself.
export function TermList({
  setId,
  cards,
  levels,
  starred,
  isOwner,
  signedIn,
}: {
  setId: string;
  cards: StudyCard[];
  levels: Record<string, number>;
  starred: string[];
  isOwner: boolean;
  signedIn: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const studied = Object.keys(levels).length > 0;
  const [sort, setSort] = useState<Sort>(studied ? "progress" : "original");
  const [hidden, setHidden] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const { stars, star, error } = useStars(starred);
  const sortId = useId();

  // Same buckets as Learn: a card with any answer recorded is being learned until it reaches mastered.
  const groups =
    sort === "progress"
      ? [
          { name: t.terms.learning, tone: "text-ink", note: t.terms.learningNote, cards: cards.filter((c) => c.id in levels && levels[c.id] < MASTERED) },
          { name: t.terms.mastered, tone: "text-pass", note: t.terms.masteredNote, cards: cards.filter((c) => levels[c.id] >= MASTERED) },
          { name: t.terms.notStudied, tone: "text-muted", note: t.terms.notStudiedNote, cards: cards.filter((c) => !(c.id in levels)) },
        ].filter((g) => g.cards.length > 0)
      : [{ name: "", tone: "", note: "", cards: sort === "alpha" ? [...cards].sort((a, b) => a.term.localeCompare(b.term, locale)) : cards }];

  const row = (c: StudyCard) => {
    const showDef = !hidden || revealed.includes(c.id);
    return (
      <li
        key={c.id}
        className="grid gap-2 rounded-xl bg-paper px-5 py-4 shadow-[0_1px_4px_rgba(40,46,62,0.08)] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:gap-0"
      >
        <span className="break-words whitespace-pre-line sm:border-r-2 sm:border-line sm:pr-6">{c.term}</span>
        {showDef ? (
          <span className="break-words whitespace-pre-line sm:pl-6">{c.definition}</span>
        ) : (
          <button
            type="button"
            className="mx-0 rounded-lg bg-page px-3 py-1 text-left text-sm font-semibold text-muted hover:bg-ink-50 sm:mx-6"
            onClick={() => setRevealed((r) => [...r, c.id])}
          >
            {t.terms.reveal}
          </button>
        )}
        <span className="-my-2 -mr-3 flex items-start justify-end gap-0.5 sm:pl-3">
          {signedIn && <StarButton on={stars.has(c.id)} onToggle={(on) => star([c.id], on)} className="icon-btn size-9" />}
          <SpeakButton text={c.term} label={t.terms.listenTo(c.term.slice(0, 60))} className="icon-btn size-9" />
          {isOwner && (
            <Link href={`/sets/${setId}/edit`} aria-label={t.terms.editCard(c.term.slice(0, 60))} className="icon-btn size-9">
              <Pencil size={16} />
            </Link>
          )}
        </span>
      </li>
    );
  };

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-bold">{t.terms.heading(cards.length)}</h2>
        <button
          type="button"
          aria-pressed={hidden}
          className={hidden ? "btn" : "btn-soft"}
          onClick={() => {
            setHidden(!hidden);
            setRevealed([]);
          }}
        >
          {hidden ? t.terms.show : t.terms.hide}
        </button>
        <label htmlFor={sortId} className="sr-only">
          {t.terms.sort}
        </label>
        <select id={sortId} value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto font-semibold">
          {studied && <option value="progress">{t.terms.byProgress}</option>}
          <option value="original">{t.terms.original}</option>
          <option value="alpha">{t.terms.alpha}</option>
        </select>
      </div>
      {error && <p className="mt-3 text-sm text-redpen">{error}</p>}

      {groups.map((g) => {
        const ids = g.cards.map((c) => c.id);
        const allStarred = ids.every((id) => stars.has(id));
        return g.name ? (
          <div key={g.name} className="mt-6 rounded-2xl bg-page p-4 sm:p-5">
            <div className="flex flex-wrap items-start gap-2">
              <div className="mr-auto">
                <h3 className={`text-lg font-bold ${g.tone}`}>
                  {g.name} ({g.cards.length})
                </h3>
                <p className="mt-1 text-sm text-muted">{g.note}</p>
              </div>
              {signedIn && (
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted hover:bg-paper hover:text-text"
                  onClick={() => star(ids, !allStarred)}
                >
                  <Star size={16} className={allStarred ? "fill-star text-text" : ""} />
                  {allStarred ? t.terms.unstarAll(ids.length) : t.terms.starAll(ids.length)}
                </button>
              )}
            </div>
            <ul className="mt-4 space-y-3">{g.cards.map(row)}</ul>
          </div>
        ) : (
          <ul key="all" className="mt-4 space-y-3">
            {g.cards.map(row)}
          </ul>
        );
      })}
    </section>
  );
}
