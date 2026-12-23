"use client";

import { Check, Settings, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { recordAnswer, resetLearn } from "@/app/actions";
import { useT } from "@/i18n/client";
import {
  choicesFor,
  isCorrectAnswer,
  MASTERED,
  nextLevel,
  otherSide,
  pickNext,
  seeded,
  type Side,
  type StudyCard,
} from "@/lib/study";
import { SpeakButton } from "./card-tools";
import { StudyBar } from "./study-bar";
import { isTextEntry, Modal, Segmented, Switch } from "./ui";

const ROUND = 7;

type Answer = { correct: boolean; given: string };

export function Learn({
  setId,
  title,
  cards,
  initialLevels,
  starred,
  signedIn,
}: {
  setId: string;
  title: string;
  cards: StudyCard[];
  initialLevels: Record<string, number>;
  starred: string[];
  signedIn: boolean;
}) {
  const t = useT();
  const [onlyStarred, setOnlyStarred] = useState(false);
  // Questions come from the deck; wrong options still come from the whole set.
  const deck = onlyStarred ? cards.filter((c) => starred.includes(c.id)) : cards;
  const [levels, setLevels] = useState(initialLevels);
  const [lastId, setLastId] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [typed, setTyped] = useState("");
  const [answerSide, setAnswerSide] = useState<Side>("term");
  const [round, setRound] = useState<{ prompt: string; correct: boolean }[]>([]);
  const [checkpoint, setCheckpoint] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [options, setOptions] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const inputId = useId();

  const card = pickNext(deck, levels, lastId);
  const level = card ? (levels[card.id] ?? 0) : 0;
  const choices = useMemo(
    () => (card ? choicesFor(card, cards, seeded(`${card.id}:${turn}:${answerSide}`), answerSide) : []),
    [card, cards, turn, answerSide],
  );
  const kind = level === 0 && choices.length > 1 ? "choice" : "written";
  const promptSide = otherSide(answerSide);
  const expected = card ? card[answerSide] : "";

  const steps = deck.reduce((n, c) => n + Math.min(levels[c.id] ?? 0, MASTERED), 0);
  const counts = {
    fresh: deck.filter((c) => !(c.id in levels)).length,
    learning: deck.filter((c) => c.id in levels && levels[c.id] < MASTERED).length,
    mastered: deck.filter((c) => levels[c.id] >= MASTERED).length,
  };

  function choose(given: string) {
    if (!card || answer) return;
    const a = { correct: kind === "choice" ? given === expected : isCorrectAnswer(given, expected), given };
    setAnswer(a);
    // Right answers move on by themselves; wrong ones wait so the learner can read the correct answer.
    if (a.correct) {
      const c = card;
      setTimeout(() => advance(c, a), 900);
    }
  }

  function advance(c: StudyCard, a: Answer) {
    const next = nextLevel(levels[c.id] ?? 0, a.correct);
    const finished = next >= MASTERED && deck.every((x) => x.id === c.id || (levels[x.id] ?? 0) >= MASTERED);
    const log = [...round, { prompt: c[promptSide], correct: a.correct }];
    setLevels((ls) => ({ ...ls, [c.id]: next }));
    setLastId(c.id);
    setTurn((t) => t + 1);
    setAnswer(null);
    setTyped("");
    setRound(log);
    if (log.length >= ROUND && !finished) setCheckpoint(true);
    if (signedIn) {
      recordAnswer(c.id, a.correct)
        .then((saved) => setSaveError(saved === null ? t.study.saveError : ""))
        .catch(() => setSaveError(t.study.saveError));
    }
  }

  function continueRound() {
    setRound([]);
    setCheckpoint(false);
  }

  async function restart() {
    if (signedIn) await resetLearn(setId);
    setLevels({});
    setLastId(null);
    setRound([]);
    setCheckpoint(false);
    setAnswer(null);
    setOptions(false);
    setConfirmReset(false);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (options || checkpoint || !card) return;
      if (answer && !answer.correct) {
        // Buttons handle their own Enter/Space; this covers focus anywhere else on the page.
        if ((e.key === "Enter" || e.key === " ") && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          advance(card, answer);
        }
        return;
      }
      if (!answer && kind === "choice" && !isTextEntry(e.target) && /^[1-4]$/.test(e.key)) {
        const c = choices[Number(e.key) - 1];
        if (c) choose(c);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="min-h-dvh">
      <StudyBar
        setId={setId}
        title={title}
        mode="learn"
        right={
          <button type="button" className="icon-btn" aria-label={t.study.options} onClick={() => setOptions(true)}>
            <Settings size={22} />
          </button>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pt-4 pb-16">
        <Segments value={steps / (deck.length * MASTERED)} count={deck.length} />
        {saveError && <p className="mt-2 text-sm text-redpen">{saveError}</p>}
        {!signedIn && (
          <p className="mt-2 text-sm text-muted">
            <Link href="/sign-in" className="font-semibold text-ink underline">
              {t.common.signIn}
            </Link>{" "}
            {t.study.signInRest}
          </p>
        )}

        {!card ? (
          <section className="surface mt-8 rounded-2xl p-8">
            <h2 className="text-2xl font-bold">{t.learn.allMastered(deck.length)}</h2>
            <p className="mt-2 text-muted">{t.learn.allMasteredHint}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={`/sets/${setId}/test`} className="btn">
                {t.home.takeTest}
              </Link>
              <button type="button" className="btn-soft" onClick={restart}>
                {t.learn.restart}
              </button>
            </div>
          </section>
        ) : checkpoint ? (
          <section className="mt-8">
            <h2 className="text-2xl font-bold">{t.learn.progressing}</h2>
            <dl className="mt-6 grid grid-cols-3 gap-3">
              {[
                [t.terms.notStudied, counts.fresh, "text-muted"],
                [t.terms.learning, counts.learning, "text-ink"],
                [t.terms.mastered, counts.mastered, "text-pass"],
              ].map(([label, n, tone]) => (
                <div key={label} className="rounded-2xl border-2 border-line p-4">
                  <dt className={`text-sm font-semibold ${tone}`}>{label}</dt>
                  <dd className="mt-1 text-3xl font-extrabold tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-8 font-semibold">{t.learn.roundCards}</h3>
            <ul className="mt-3 space-y-2">
              {round.map((r, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl bg-page px-4 py-3">
                  {r.correct ? (
                    <Check size={20} className="mt-0.5 shrink-0 text-pass" aria-label={t.study.right} />
                  ) : (
                    <X size={20} className="mt-0.5 shrink-0 text-redpen" aria-label={t.study.wrong} />
                  )}
                  <span className="break-words">{r.prompt}</span>
                </li>
              ))}
            </ul>
            <button type="button" autoFocus className="btn mt-6 h-12 px-8" onClick={continueRound}>
              {t.learn.keepGoing}
            </button>
          </section>
        ) : (
          <>
            <section className="mt-6 rounded-2xl border-2 border-line bg-paper p-6 sm:p-8">
              <div className="-my-2 flex items-center gap-1">
                <p className="text-sm font-semibold text-muted">{t.common[promptSide]}</p>
                <SpeakButton text={card[promptSide]} label={t.learn.listenPrompt} className="icon-btn size-9" />
              </div>
              <p className="mt-4 min-h-20 text-2xl break-words whitespace-pre-line">{card[promptSide]}</p>

              {kind === "choice" ? (
                <>
                  <p className="mt-6 text-sm font-semibold text-muted" aria-live="polite">
                    {!answer
                      ? t.study.choose
                      : answer.correct
                        ? t.study.correct
                        : answer.given
                          ? t.learn.notYet
                          : t.learn.tryLater}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {choices.map((c, i) => {
                      const state = !answer ? "idle" : c === expected ? "right" : c === answer.given ? "wrong" : "dim";
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={!!answer}
                          onClick={() => choose(c)}
                          className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left ${
                            state === "right"
                              ? "border-pass bg-pass/5"
                              : state === "wrong"
                                ? "nudge border-redpen bg-redpen/5"
                                : state === "dim"
                                  ? "border-line opacity-50"
                                  : "border-line hover:border-ink"
                          }`}
                        >
                          <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              state === "right"
                                ? "bg-pass text-white"
                                : state === "wrong"
                                  ? "bg-redpen text-white"
                                  : "bg-page text-muted"
                            }`}
                          >
                            {state === "right" ? <Check size={16} /> : state === "wrong" ? <X size={16} /> : i + 1}
                          </span>
                          <span className="break-words">{c}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <form
                  className="mt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typed.trim()) choose(typed);
                  }}
                >
                  <label htmlFor={inputId} className="block text-sm font-semibold text-muted">
                    {t.study.yourAnswer}
                  </label>
                  <div className="mt-2 flex gap-2">
                      <input
                        id={inputId}
                        autoFocus
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        readOnly={!!answer}
                        placeholder={t.study.typeSide(t.common[answerSide])}
                        className="field text-base text-text"
                      />
                      {!answer && (
                        <button className="btn" disabled={!typed.trim()}>
                          {t.learn.answer}
                        </button>
                      )}
                  </div>
                  {answer && (
                    <div className="mt-4 space-y-2" aria-live="polite">
                      {answer.correct ? (
                        <p className="font-semibold text-pass">{t.study.correct}</p>
                      ) : (
                        <>
                          {answer.given && (
                            <p className="rounded-xl border-2 border-redpen/40 px-4 py-3">
                              <span className="block text-xs font-semibold text-redpen">{t.learn.youAnswered}</span>
                              <span className="break-words">{answer.given}</span>
                            </p>
                          )}
                          <p className="rounded-xl border-2 border-pass/50 px-4 py-3">
                            <span className="block text-xs font-semibold text-pass">{t.study.rightAnswer}</span>
                            <span className="break-words">{expected}</span>
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </form>
              )}

              {!answer && (
                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-ink-50"
                    onClick={() => setAnswer({ correct: false, given: "" })}
                  >
                    {t.study.dontKnow}
                  </button>
                </div>
              )}
            </section>

            {answer && !answer.correct && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-page px-6 py-4">
                <p className="text-sm text-muted">{t.learn.pressEnter}</p>
                <div className="flex gap-2">
                  {kind === "written" && answer.given && (
                    <button type="button" className="btn-soft" onClick={() => advance(card, { ...answer, correct: true })}>
                      {t.learn.iWasRight}
                    </button>
                  )}
                  <button type="button" autoFocus className="btn" onClick={() => advance(card, answer)}>
                    {t.study.continue}
                  </button>
                </div>
              </div>
            )}
            {!answer && kind === "choice" && (
              <p className="mt-3 hidden text-center text-xs text-muted sm:block">{t.learn.keysHint}</p>
            )}
          </>
        )}
      </div>

      <Modal
        open={options}
        onClose={() => {
          setOptions(false);
          setConfirmReset(false);
        }}
        title={t.study.options}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">{t.study.answerWith}</span>
          <Segmented
            label={t.study.answerWith}
            value={answerSide}
            onChange={(v) => {
              setAnswerSide(v);
              setAnswer(null);
              setTyped("");
            }}
            options={[
              { value: "term", label: t.common.term },
              { value: "definition", label: t.common.definition },
            ]}
          />
        </div>
        {starred.length > 0 && (
          <Switch
            className="mt-5 flex w-full justify-between"
            checked={onlyStarred}
            onChange={(on) => {
              setOnlyStarred(on);
              setLastId(null);
              setAnswer(null);
              setTyped("");
              setRound([]);
              setCheckpoint(false);
            }}
          >
            <span className="text-base font-semibold">{t.study.onlyStarred(starred.length)}</span>
          </Switch>
        )}
        <div className="mt-6 border-t border-line pt-5">
          {confirmReset ? (
            <>
              <p className="font-semibold">{t.learn.resetTitle}</p>
              <p className="mt-1 text-sm text-muted">{t.learn.resetBody}</p>
              <div className="mt-4 flex gap-2">
                <button type="button" className="btn-soft" onClick={() => setConfirmReset(false)}>
                  {t.setActions.keep}
                </button>
                <button type="button" className="btn bg-redpen hover:bg-redpen" onClick={restart}>
                  {t.learn.restart}
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="btn-soft" onClick={() => setConfirmReset(true)}>
              {t.learn.restart}
            </button>
          )}
        </div>
      </Modal>
    </div>
  );
}

function Segments({ value, count }: { value: number; count: number }) {
  const t = useT();
  const parts = 6;
  return (
    <div
      className="flex items-center gap-1.5"
      role="progressbar"
      aria-label={t.learn.progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      {Array.from({ length: parts }, (_, i) => {
        const fill = Math.min(Math.max(value * parts - i, 0), 1);
        return (
          <div key={i} className="h-3 flex-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${fill * 100}%` }} />
          </div>
        );
      })}
      <span className="ml-1 flex h-8 min-w-8 items-center justify-center rounded-full bg-page px-2 text-sm font-bold tabular-nums" title={t.learn.cardCount}>
        {count}
      </span>
    </div>
  );
}
