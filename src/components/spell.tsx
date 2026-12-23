"use client";

import { Check, Settings, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useLocale, useT } from "@/i18n/client";
import { speak, stopSpeaking, useVoiceCount } from "@/lib/speech";
import {
  guessLang,
  isCorrectAnswer,
  MASTERED,
  nextLevel,
  pickNext,
  spellDiff,
  type StudyCard,
} from "@/lib/study";
import { StudyBar } from "./study-bar";
import { Modal, Switch } from "./ui";

const ROUND = 7;

// Voice languages; names come from Intl.DisplayNames in the UI language.
const LANGS = [
  "en-US",
  "vi-VN",
  "ja-JP",
  "ko-KR",
  "zh-CN",
  "fr-FR",
  "de-DE",
  "es-ES",
  "ru-RU",
] as const;

type Result = { correct: true } | { correct: false; given: string };

// shortcut: Spell progress lives in this page only (Learn's saved levels are a different skill); persist it if users ask.
export function Spell({
  setId,
  title,
  cards: allCards,
  starred,
}: {
  setId: string;
  title: string;
  cards: StudyCard[];
  starred: string[];
}) {
  const t = useT();
  const locale = useLocale();
  const [onlyStarred, setOnlyStarred] = useState(false);
  const cards = onlyStarred ? allCards.filter((c) => starred.includes(c.id)) : allCards;
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [lastId, setLastId] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [typed, setTyped] = useState("");
  const [miss, setMiss] = useState(0);
  const [round, setRound] = useState<{ term: string; correct: boolean }[]>([]);
  const [checkpoint, setCheckpoint] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [langChoice, setLangChoice] = useState<string>("auto");
  const [heard, setHeard] = useState(false);
  const [options, setOptions] = useState(false);
  const inputId = useId();
  const langId = useId();
  const voiceCount = useVoiceCount();

  const card = pickNext(cards, marks, lastId);
  const lang = card ? (langChoice === "auto" ? guessLang(card.term) : langChoice) : "en-US";
  const steps = cards.reduce((n, c) => n + Math.min(marks[c.id] ?? 0, MASTERED), 0);
  const cardMarks = card ? (marks[card.id] ?? 0) : 0;

  // Read each new card aloud. Browsers allow speech only after the learner has interacted with the page,
  // so on a fresh load the first card stays silent until the speaker button is pressed.
  useEffect(() => {
    if (card && autoplay && !result && !checkpoint) speak(card.term, lang, () => setHeard(true));
  }, [card, turn, autoplay, lang, result, checkpoint]);

  useEffect(() => stopSpeaking, []);

  function check() {
    if (!card || !typed.trim()) return;
    if (result && !result.correct) {
      // After a miss the learner copies the right spelling once before moving on.
      if (isCorrectAnswer(typed, card.term)) advance(card, false);
      else setMiss((m) => m + 1);
      return;
    }
    if (result) return;
    if (isCorrectAnswer(typed, card.term)) {
      setResult({ correct: true });
      const c = card;
      setTimeout(() => advance(c, true), 900);
    } else giveUp(typed);
  }

  function giveUp(given: string) {
    if (!card) return;
    setResult({ correct: false, given });
    setTyped("");
    if (autoplay) speak(card.term, lang, () => setHeard(true));
  }

  function advance(c: StudyCard, correct: boolean) {
    const next = nextLevel(marks[c.id] ?? 0, correct);
    const finished = next >= MASTERED && cards.every((x) => x.id === c.id || (marks[x.id] ?? 0) >= MASTERED);
    const log = [...round, { term: c.term, correct }];
    setMarks((m) => ({ ...m, [c.id]: next }));
    setLastId(c.id);
    setTurn((t) => t + 1);
    setResult(null);
    setTyped("");
    setMiss(0);
    setRound(log);
    if (log.length >= ROUND && !finished) setCheckpoint(true);
  }

  function restart() {
    setMarks({});
    setLastId(null);
    setRound([]);
    setCheckpoint(false);
    setResult(null);
    setTyped("");
    setOptions(false);
  }

  const settings = (
    <button type="button" className="icon-btn" aria-label={t.study.options} onClick={() => setOptions(true)}>
      <Settings size={22} />
    </button>
  );

  return (
    <div className="min-h-dvh">
      <StudyBar
        setId={setId}
        title={title}
        mode="spell"
        progress={steps / (cards.length * MASTERED)}
        center={
          <p className="font-bold tabular-nums">
            <span className="font-normal text-muted">{t.spell.thisRound}</span>
            {round.length}/{ROUND}
          </p>
        }
        right={settings}
      />
      <div className="mx-auto max-w-3xl px-4 pt-6 pb-16">
        {voiceCount === 0 && (
          <p className="mb-4 rounded-xl bg-page px-4 py-3 text-sm text-muted">
            {t.spell.noVoice}
          </p>
        )}

        {!card ? (
          <section className="surface rounded-2xl p-8">
            <h2 className="text-2xl font-bold">{t.spell.allDone(cards.length)}</h2>
            <p className="mt-2 text-muted">{t.spell.allDoneHint(MASTERED)}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={`/sets/${setId}/test`} className="btn">
                {t.home.takeTest}
              </Link>
              <button type="button" className="btn-soft" onClick={restart}>
                {t.spell.restart}
              </button>
            </div>
          </section>
        ) : checkpoint ? (
          <section>
            <h2 className="text-2xl font-bold">{t.spell.roundDone}</h2>
            <p className="mt-2 text-muted">
              {t.spell.percent(Math.round((steps / (cards.length * MASTERED)) * 100))}
            </p>
            <ul className="mt-6 space-y-2">
              {round.map((r, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl bg-page px-4 py-3">
                  {r.correct ? (
                    <Check size={20} className="mt-0.5 shrink-0 text-pass" aria-label={t.study.right} />
                  ) : (
                    <X size={20} className="mt-0.5 shrink-0 text-redpen" aria-label={t.study.wrong} />
                  )}
                  <span className="break-words">{r.term}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              autoFocus
              className="btn mt-6 h-12 px-8"
              onClick={() => {
                setRound([]);
                setCheckpoint(false);
              }}
            >
              {t.spell.nextRound}
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border-2 border-line bg-paper p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="relative">
                <button
                  type="button"
                  className="flex size-14 items-center justify-center rounded-full bg-ink text-white hover:bg-ink-dark"
                  aria-label={t.spell.listen}
                  onClick={() => speak(card.term, lang, () => setHeard(true))}
                >
                  <Volume2 size={26} />
                </button>
                {autoplay && !heard && voiceCount !== 0 && (
                  <p className="absolute top-full left-0 z-10 mt-2 w-48 rounded-lg bg-text px-3 py-2 text-xs text-white">
                    {t.spell.tapToStart}
                  </p>
                )}
              </div>
              <form
                className="min-w-0 flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  check();
                }}
              >
                <label htmlFor={inputId} className="sr-only">
                  {result && !result.correct ? t.spell.retype : t.spell.typeHeard}
                </label>
                <input
                  // Remounting on each miss replays the shake animation; the typed text is state, so it stays.
                  key={`${card.id}:${turn}:${result ? "retry" : "ask"}:${miss}`}
                  id={inputId}
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  readOnly={result?.correct === true}
                  maxLength={1000}
                  // Spell checking and autocorrect would give the answer away.
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="none"
                  autoComplete="off"
                  placeholder={result && !result.correct ? t.spell.retype : t.spell.typePlaceholder}
                  className={`field text-2xl text-text ${miss && result && !result.correct ? "nudge" : ""}`}
                />
                {result?.correct === true && (
                  <p className="mt-3 font-semibold text-pass" aria-live="polite">
                    {t.study.correct}
                  </p>
                )}
              </form>
              <div className="flex gap-1.5 pt-4" aria-label={t.spell.marks(cardMarks, MASTERED)} role="img">
                {Array.from({ length: MASTERED }, (_, i) => (
                  <span
                    key={i}
                    className={`size-3.5 rounded-full border-2 ${i < cardMarks ? "border-pass bg-pass" : "border-line"}`}
                  />
                ))}
              </div>
            </div>

            {result && !result.correct && <Feedback given={result.given} expected={card.term} />}

            <div className="mt-8 border-t border-line pt-5">
              <p className="text-sm font-semibold text-muted">{t.common.definition}</p>
              <p className="mt-2 text-lg break-words whitespace-pre-line">{card.definition}</p>
            </div>

            {!result && (
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-ink-50"
                  onClick={() => giveUp("")}
                >
                  {t.study.dontKnow}
                </button>
              </div>
            )}
          </section>
        )}
        {card && !checkpoint && !result && (
          <p className="mt-3 hidden text-center text-xs text-muted sm:block">{t.spell.enterHint}</p>
        )}
      </div>

      <Modal open={options} onClose={() => setOptions(false)} title={t.study.options}>
        <Switch className="flex justify-between" checked={autoplay} onChange={setAutoplay}>
          {t.spell.autoplay}
        </Switch>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor={langId} className="font-semibold">
            {t.spell.voice}
          </label>
          <select
            id={langId}
            value={langChoice}
            onChange={(e) => setLangChoice(e.target.value)}
            className="field w-auto text-base"
          >
            <option value="auto">{t.spell.auto}</option>
            {LANGS.map((code) => (
              <option key={code} value={code}>
                {new Intl.DisplayNames([locale], { type: "language" }).of(code.split("-")[0])}
              </option>
            ))}
          </select>
        </div>
        {starred.length > 0 && (
          <Switch
            className="mt-5 flex w-full justify-between"
            checked={onlyStarred}
            onChange={(on) => {
              setOnlyStarred(on);
              restart();
            }}
          >
            {t.spell.onlyStarred(starred.length)}
          </Switch>
        )}
        <div className="mt-6 border-t border-line pt-5">
          <button type="button" className="btn-soft" onClick={restart}>
            {t.spell.restart}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Feedback({ given, expected }: { given: string; expected: string }) {
  const t = useT();
  const diff = spellDiff(given, expected);
  return (
    <div className="mt-5 space-y-2" aria-live="polite">
      {given ? (
        <p className="rounded-xl border-2 border-redpen/40 px-4 py-3">
          <span className="block text-xs font-semibold text-redpen">{t.spell.youTyped}</span>
          <span className="text-xl break-words whitespace-pre-wrap">
            {diff.given.map((c, i) => (
              <span key={i} className={c.ok ? "" : "text-redpen line-through decoration-2"}>
                {c.ch}
              </span>
            ))}
          </span>
        </p>
      ) : (
        <p className="text-sm font-semibold text-muted">{t.spell.listenAgain}</p>
      )}
      <p className="rounded-xl border-2 border-pass/50 px-4 py-3">
        <span className="block text-xs font-semibold text-pass">{t.spell.correctSpelling}</span>
        <span className="text-xl break-words whitespace-pre-wrap">
          {diff.expected.map((c, i) => (
            <span key={i} className={c.ok || !given ? "" : "rounded bg-redpen/15 font-bold text-redpen underline"}>
              {c.ch}
            </span>
          ))}
        </span>
      </p>
    </div>
  );
}
