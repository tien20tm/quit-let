"use client";

import { ArrowLeft, ArrowRight, Check, Maximize2, Pause, Play, Settings, Shuffle, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { speak, stopSpeaking } from "@/lib/speech";
import { useT } from "@/i18n/client";
import { otherSide, shuffle, type Side, type StudyCard } from "@/lib/study";
import { SpeakButton, StarButton, useStars } from "./card-tools";
import { FlipCard } from "./flip-card";
import { StudyBar } from "./study-bar";
import { isTextEntry, Menu, Switch } from "./ui";

// embed: on the set page. full: the Flashcards mode page. demo: landing page, no links.
export function Flashcards({
  cards,
  setId = "",
  title = "",
  variant,
  starred = [],
  signedIn = false,
}: {
  cards: StudyCard[];
  setId?: string;
  title?: string;
  variant: "embed" | "full" | "demo";
  starred?: string[];
  signedIn?: boolean;
}) {
  const t = useT();
  const [order, setOrder] = useState(cards);
  const [shuffled, setShuffled] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState<Side>("term");
  const [playing, setPlaying] = useState(false);
  // Track progress: sort each card into "know" or "still learning". shortcut: kept in the page only, not saved.
  const [tracking, setTracking] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  const [learning, setLearning] = useState<string[]>([]);
  const { stars, star, error } = useStars(starred);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [autoRead, setAutoRead] = useState(false);
  const full = variant === "full";
  const card = order[index];
  const visibleText = card ? (flipped ? card[otherSide(front)] : card[front]) : "";
  const deck = (only: boolean) => (only ? cards.filter((c) => stars.has(c.id)) : cards);
  const done = tracking && index >= order.length;

  function restart(next: StudyCard[]) {
    setOrder(next);
    setIndex(0);
    setFlipped(false);
    setKnown([]);
    setLearning([]);
    setPlaying(false);
  }
  const go = (delta: number) => {
    setFlipped(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), order.length - 1));
  };
  function sort(knowIt: boolean) {
    if (!card) return;
    (knowIt ? setKnown : setLearning)((ids) => [...ids, card.id]);
    setFlipped(false);
    setIndex((i) => i + 1);
  }
  function undo() {
    const prev = order[index - 1];
    if (!prev) return;
    setKnown((ids) => ids.filter((id) => id !== prev.id));
    setLearning((ids) => ids.filter((id) => id !== prev.id));
    setFlipped(false);
    setIndex(index - 1);
  }
  function toggleShuffle() {
    setShuffled(!shuffled);
    restart(shuffled ? deck(onlyStarred) : shuffle(deck(onlyStarred)));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTextEntry(e.target) || done) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const forward = e.key === "ArrowRight";
        if (tracking) sort(forward);
        else go(forward ? 1 : -1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Autoplay: show the front, flip after a pause, then move on.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (!flipped) return setFlipped(true);
      if (index >= order.length - 1) return setPlaying(false);
      setFlipped(false);
      setIndex((i) => i + 1);
    }, 2500);
    return () => clearTimeout(t);
  }, [playing, flipped, index, order.length]);

  // "Đọc to": read whichever side is showing whenever it changes.
  useEffect(() => {
    if (autoRead && visibleText) speak(visibleText);
  }, [autoRead, visibleText]);
  useEffect(() => stopSpeaking, []);

  if (!card && !done) return null;

  const flip = card && (
    <FlipCard
      front={card[front]}
      back={card[otherSide(front)]}
      frontLabel={t.common[front]}
      backLabel={t.common[otherSide(front)]}
      flipped={flipped}
      onFlip={() => setFlipped((f) => !f)}
      className={full ? "h-[min(60dvh,34rem)]" : "h-72 sm:h-[26rem]"}
      tools={
        <>
          <SpeakButton text={visibleText} label={t.flash.listenVisible} />
          {/* Starring lives in full mode; the set page has its own stars in the term list. */}
          {full && signedIn && <StarButton on={stars.has(card.id)} onToggle={(on) => star([card.id], on)} />}
        </>
      }
    />
  );
  const round = "flex h-12 w-16 items-center justify-center rounded-full bg-page text-text hover:bg-ink-50 disabled:opacity-40";
  const shuffleButton = (
    <button
      type="button"
      aria-pressed={shuffled}
      aria-label={t.flash.shuffle}
      title={t.flash.shuffleShort}
      onClick={toggleShuffle}
      className={`icon-btn ${shuffled ? "bg-ink-50 text-ink" : ""}`}
    >
      <Shuffle size={20} />
    </button>
  );
  const arrows = (
    <div className="flex items-center gap-4">
      <button type="button" className={round} onClick={() => go(-1)} disabled={index === 0} aria-label={t.flash.prev}>
        <ArrowLeft size={22} />
      </button>
      {!full && (
        <span className="min-w-16 text-center font-semibold tabular-nums" aria-live="polite">
          {index + 1} / {order.length}
        </span>
      )}
      <button
        type="button"
        className={round}
        onClick={() => go(1)}
        disabled={index === order.length - 1}
        aria-label={t.flash.next}
      >
        <ArrowRight size={22} />
      </button>
    </div>
  );

  if (!full) {
    return (
      <div>
        {flip}
        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div>{shuffleButton}</div>
          {arrows}
          <div className="flex justify-end">
            {variant === "embed" && (
              <Link href={`/sets/${setId}/flashcards`} aria-label={t.flash.fullscreen} title={t.flash.fullscreenShort} className="icon-btn">
                <Maximize2 size={20} />
              </Link>
            )}
          </div>
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="h-full bg-ink transition-[width]" style={{ width: `${((index + 1) / order.length) * 100}%` }} />
        </div>
        {variant === "embed" && (
          <p className="mt-2 hidden text-xs text-muted sm:block">{t.flash.keysHint}</p>
        )}
      </div>
    );
  }

  const position = Math.min(index + 1, order.length);
  return (
    <div className="flex min-h-dvh flex-col">
      <StudyBar
        setId={setId}
        title={title}
        mode="flashcards"
        progress={(done ? order.length : index) / order.length}
        center={
          <>
            <p className="font-bold tabular-nums">
              {position} / {order.length}
            </p>
            <p className="truncate text-xs font-medium text-muted">{title}</p>
          </>
        }
        right={
          <Menu label={t.study.options} button={<Settings size={22} />}>
            {signedIn && (
              <div className="px-3 py-2">
                <Switch
                  className="flex w-full justify-between"
                  checked={onlyStarred}
                  onChange={(on) => {
                    if (on && stars.size === 0) return;
                    setOnlyStarred(on);
                    restart(shuffled ? shuffle(deck(on)) : deck(on));
                  }}
                >
                  <span className={`whitespace-nowrap ${stars.size === 0 ? "text-muted" : ""}`}>{t.study.onlyStarred(stars.size)}</span>
                </Switch>
              </div>
            )}
            <div className="px-3 py-2">
              <Switch className="flex w-full justify-between" checked={autoRead} onChange={setAutoRead}>
                <span className="whitespace-nowrap">{t.flash.readAloud}</span>
              </Switch>
            </div>
            <div className="my-1 h-px bg-line" />
            <button type="button" className="menu-item" onClick={() => setFront(otherSide(front))}>
              {t.flash.front(t.common[otherSide(front)])}
            </button>
            <button type="button" className="menu-item" onClick={() => restart(shuffled ? shuffle(deck(onlyStarred)) : deck(onlyStarred))}>
              {t.flash.restartFirst}
            </button>
          </Menu>
        }
      />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-8">
        {done ? (
          <section className="mx-auto w-full max-w-2xl py-8">
            <h2 className="text-3xl font-bold">
              {learning.length === 0 ? t.flash.allKnown : t.flash.roundDone}
            </h2>
            <dl className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border-2 border-pass/30 p-5">
                <dt className="text-sm font-semibold text-pass">{t.flash.know}</dt>
                <dd className="mt-1 text-4xl font-extrabold tabular-nums">{known.length}</dd>
              </div>
              <div className="rounded-2xl border-2 border-redpen/30 p-5">
                <dt className="text-sm font-semibold text-redpen">{t.flash.learning}</dt>
                <dd className="mt-1 text-4xl font-extrabold tabular-nums">{learning.length}</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              {learning.length > 0 && (
                <button
                  type="button"
                  autoFocus
                  className="btn"
                  onClick={() => restart(order.filter((c) => learning.includes(c.id)))}
                >
                  {t.flash.reviewLearning(learning.length)}
                </button>
              )}
              <button type="button" className="btn-soft" onClick={() => restart(shuffled ? shuffle(deck(onlyStarred)) : deck(onlyStarred))}>
                {t.flash.restartAll}
              </button>
              <Link href={`/sets/${setId}/learn`} className="btn-soft">
                {t.flash.useLearn}
              </Link>
            </div>
          </section>
        ) : (
          <>
            {error && <p className="mb-3 text-sm text-redpen">{error}</p>}
            {tracking && (
              <div className="mb-3 flex justify-between text-sm font-bold tabular-nums">
                <span className="rounded-full border-2 border-redpen/30 px-3 py-1 text-redpen">{t.flash.learningCount(learning.length)}</span>
                <span className="rounded-full border-2 border-pass/30 px-3 py-1 text-pass">{t.flash.knowCount(known.length)}</span>
              </div>
            )}
            {flip}
            <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div>
                <Switch
                  checked={tracking}
                  onChange={(on) => {
                    setTracking(on);
                    restart(order);
                  }}
                >
                  <span className="hidden text-ink sm:inline">{t.flash.track}</span>
                  <span className="sr-only sm:hidden">{t.flash.track}</span>
                </Switch>
              </div>
              {tracking ? (
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => sort(false)}
                    aria-label={t.flash.markLearning}
                    title={t.flash.markLearningShort}
                    className="flex h-12 w-16 items-center justify-center rounded-full border-2 border-redpen/40 text-redpen hover:bg-redpen/5"
                  >
                    <X size={24} />
                  </button>
                  <button
                    type="button"
                    onClick={() => sort(true)}
                    aria-label={t.flash.markKnow}
                    title={t.flash.markKnowShort}
                    className="flex h-12 w-16 items-center justify-center rounded-full border-2 border-pass/40 text-pass hover:bg-pass/5"
                  >
                    <Check size={24} />
                  </button>
                </div>
              ) : (
                arrows
              )}
              <div className="flex justify-end gap-1">
                {tracking ? (
                  <button type="button" className="icon-btn" onClick={undo} disabled={index === 0} aria-label={t.flash.undo} title={t.flash.undoShort}>
                    <Undo2 size={20} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`icon-btn ${playing ? "bg-ink-50 text-ink" : ""}`}
                    aria-pressed={playing}
                    aria-label={playing ? t.flash.stopAuto : t.flash.startAuto}
                    title={t.flash.autoShort}
                    onClick={() => setPlaying(!playing)}
                  >
                    {playing ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                )}
                {shuffleButton}
              </div>
            </div>
            <p className="mt-4 hidden text-center text-xs text-muted sm:block">
              {tracking ? t.flash.trackHint : t.flash.keysHint}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
