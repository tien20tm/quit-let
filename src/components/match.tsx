"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveResult } from "@/app/actions";
import { useT } from "@/i18n/client";
import { matchTiles, seconds, type StudyCard, type Tile } from "@/lib/study";
import { StudyBar } from "./study-bar";

const PAIRS = 6;
const PENALTY_MS = 1000;

export function Match({
  setId,
  title,
  cards,
  signedIn,
  initialBest,
}: {
  setId: string;
  title: string;
  cards: StudyCard[];
  signedIn: boolean;
  initialBest: number | null;
}) {
  const t = useT();
  const formatMs = (ms: number) => t.match.time(seconds(ms));
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Tile | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [doneMs, setDoneMs] = useState<number | null>(null);
  const [best, setBest] = useState(initialBest);
  const startAt = useRef(0);
  const running = tiles !== null && doneMs === null;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(performance.now() - startAt.current), 100);
    return () => clearInterval(t);
  }, [running]);

  function start(at: number) {
    setTiles(matchTiles(cards, PAIRS));
    setMatched(new Set());
    setSelected(null);
    setWrong([]);
    setMisses(0);
    setDoneMs(null);
    setElapsed(0);
    startAt.current = at;
  }

  // `at` is the click's event.timeStamp, on the same clock as performance.now().
  async function pick(tile: Tile, at: number) {
    if (!tiles || matched.has(tile.cardId) || wrong.length) return;
    if (!selected) return setSelected(tile);
    if (selected.key === tile.key) return setSelected(null);
    if (selected.cardId !== tile.cardId) {
      setWrong([selected.key, tile.key]);
      setMisses((m) => m + 1);
      setSelected(null);
      setTimeout(() => setWrong([]), 450);
      return;
    }
    const now = new Set(matched).add(tile.cardId);
    setMatched(now);
    setSelected(null);
    if (now.size * 2 === tiles.length) {
      const ms = Math.round(at - startAt.current) + misses * PENALTY_MS;
      setDoneMs(ms);
      if (signedIn) {
        const saved = await saveResult(setId, "match", ms).catch(() => null);
        if (saved !== null) setBest(saved);
      }
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <StudyBar setId={setId} title={title} mode="match" />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">
        {!tiles ? (
          <section className="m-auto max-w-md text-center">
            <MatchArt />
            <h2 className="mt-8 text-2xl font-bold">{t.match.ready}</h2>
            <p className="mt-3 text-muted">
              {t.match.rules}
            </p>
            {best !== null && <p className="mt-2 text-sm font-semibold">{t.match.best(formatMs(best))}</p>}
            <button type="button" className="btn mt-8 h-14 w-full max-w-xs text-lg" onClick={(e) => start(e.timeStamp)}>
              {t.match.start}
            </button>
          </section>
        ) : doneMs !== null ? (
          <section className="m-auto max-w-md text-center">
            <p className="text-sm font-semibold text-muted">{t.match.yourTime}</p>
            <p className="mt-2 text-5xl font-extrabold tabular-nums">{formatMs(doneMs)}</p>
            {misses > 0 && <p className="mt-2 text-sm text-muted">{t.match.penalty(misses)}</p>}
            {best !== null && (
              <p className="mt-4 font-semibold">
                {best === doneMs ? t.match.newBest : t.match.best(formatMs(best))}
              </p>
            )}
            <div className="mt-8 flex justify-center gap-2">
              <button type="button" autoFocus className="btn h-12 px-8" onClick={(e) => start(e.timeStamp)}>
                {t.match.again}
              </button>
              <Link href={`/sets/${setId}`} className="btn-soft h-12 px-6">
                {t.sets.backToSet}
              </Link>
            </div>
          </section>
        ) : (
          <>
            <p className="text-center text-3xl font-bold tabular-nums" aria-live="off">
              {formatMs(elapsed + misses * PENALTY_MS)}
            </p>
            <p className="h-5 text-center text-sm font-semibold text-redpen" aria-live="polite">
              {wrong.length ? t.match.plusOne : ""}
            </p>
            <div className="mt-4 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {tiles.map((tile) => {
                const done = matched.has(tile.cardId);
                const isWrong = wrong.includes(tile.key);
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={(e) => pick(tile, e.timeStamp)}
                    disabled={done}
                    aria-pressed={selected?.key === tile.key}
                    className={`min-h-32 rounded-2xl border-2 bg-paper p-4 text-center text-lg break-words shadow-[0_2px_6px_rgba(40,46,62,0.08)] transition-opacity ${
                      done
                        ? "invisible"
                        : isWrong
                          ? "nudge border-redpen text-redpen"
                          : selected?.key === tile.key
                            ? "border-ink bg-ink-50"
                            : "border-transparent hover:border-ink-100"
                    }`}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Four tiles, one pair already matched.
function MatchArt() {
  return (
    <svg viewBox="0 0 160 140" className="mx-auto h-36" aria-hidden="true">
      <g transform="rotate(-8 80 70)">
        <rect x="22" y="18" width="52" height="46" rx="8" fill="#ffffff" stroke="#4255ff" strokeWidth="3" />
        <path d="M22 34h52M22 48h52" stroke="#d9dde8" strokeWidth="2" />
        <path d="M36 42l9 8 16-17" fill="none" stroke="#12805c" strokeWidth="4" strokeLinecap="round" />
        <rect x="84" y="18" width="52" height="46" rx="8" fill="#dbdfff" />
        <rect x="22" y="74" width="52" height="46" rx="8" fill="#dbdfff" />
        <rect x="84" y="74" width="52" height="46" rx="8" fill="#ffffff" stroke="#4255ff" strokeWidth="3" />
        <path d="M96 92h28M96 102h18" stroke="#d9dde8" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
