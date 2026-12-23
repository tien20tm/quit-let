"use client";

import { Check, Settings, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { saveResult } from "@/app/actions";
import { useT } from "@/i18n/client";
import {
  buildTest,
  isCorrectAnswer,
  otherSide,
  type Question,
  type QuestionKind,
  type Side,
  type StudyCard,
  type TestOptions,
} from "@/lib/study";
import { StudyBar } from "./study-bar";
import { Modal, Segmented, Switch } from "./ui";

const KINDS: QuestionKind[] = ["truefalse", "choice", "written"];

// An empty string means "I don't know": answered, but wrong.
function isRight(q: Question, given: string | undefined, side: Side) {
  if (!given) return false;
  if (q.kind === "choice") return given === q.card[side];
  if (q.kind === "truefalse") return (given === "true") === q.isTrue;
  return isCorrectAnswer(given, q.card[side]);
}

export function TestMode({
  setId,
  title,
  cards,
  starred,
  signedIn,
  initialBest,
}: {
  setId: string;
  title: string;
  cards: StudyCard[];
  starred: string[];
  signedIn: boolean;
  initialBest: number | null;
}) {
  const t = useT();
  const [onlyStarred, setOnlyStarred] = useState(false);
  const deck = onlyStarred ? cards.filter((c) => starred.includes(c.id)) : cards;
  const [settings, setSettings] = useState<TestOptions>({
    count: Math.min(20, cards.length),
    answer: "term",
    kinds: KINDS,
  });
  const [setupOpen, setSetupOpen] = useState(true);
  const [test, setTest] = useState<{ side: Side; questions: Question[] } | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [best, setBest] = useState(initialBest);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  function start() {
    const count = Math.min(Math.max(1, Math.round(settings.count) || 1), deck.length);
    setTest({ side: settings.answer, questions: buildTest(deck, { ...settings, count }, Math.random, cards) });
    setAnswers({});
    setSubmitted(false);
    setSetupOpen(false);
    window.scrollTo({ top: 0 });
  }

  function answer(i: number, value: string, moveOn: boolean) {
    setAnswers((a) => ({ ...a, [i]: value }));
    const next = items.current[i + 1];
    if (moveOn && next) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      next.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
    }
  }

  async function submit() {
    if (!test) return;
    setSubmitted(true);
    window.scrollTo({ top: 0 });
    const right = test.questions.filter((q, i) => isRight(q, answers[i], test.side)).length;
    if (signedIn) {
      const saved = await saveResult(setId, "test", Math.round((right / test.questions.length) * 100)).catch(() => null);
      if (saved !== null) setBest(saved);
    }
  }

  const questions = test?.questions ?? [];
  const side = test?.side ?? settings.answer;
  const answered = Object.keys(answers).length;
  const right = test ? questions.filter((q, i) => isRight(q, answers[i], side)).length : 0;

  return (
    <div className="min-h-dvh bg-page">
      <StudyBar
        setId={setId}
        title={title}
        mode="test"
        progress={test && !submitted ? answered / questions.length : undefined}
        center={
          test ? (
            <>
              <p className="font-bold tabular-nums">
                {answered} / {questions.length}
              </p>
              <p className="truncate text-xs font-medium text-muted">{title}</p>
            </>
          ) : undefined
        }
        right={
          <button type="button" className="icon-btn" aria-label={t.test.setup} onClick={() => setSetupOpen(true)}>
            <Settings size={22} />
          </button>
        }
      />

      <div className="mx-auto max-w-3xl px-4 py-8">
        {!test && !setupOpen && (
          <div className="py-16 text-center">
            <p className="text-lg font-semibold">{t.test.setupPrompt}</p>
            <button type="button" className="btn mt-4" onClick={() => setSetupOpen(true)}>
              {t.test.setupShort}
            </button>
          </div>
        )}

        {test && submitted && (
          <section className="mb-8 flex flex-wrap items-center gap-6 rounded-2xl bg-paper p-6 sm:p-8">
            <span className="score-ring flex h-28 w-28 shrink-0 items-center justify-center text-3xl font-extrabold tabular-nums">
              {right}/{questions.length}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-bold">{t.test.score(Math.round((right / questions.length) * 100))}</h2>
              <p className="mt-1 text-muted">
                {t.test.tally(right, questions.length - right)}
                {best !== null && t.test.best(best)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="btn" onClick={start}>
                  {t.test.newTest}
                </button>
                <button type="button" className="btn-soft" onClick={() => setSetupOpen(true)}>
                  {t.test.changeSettings}
                </button>
                <Link href={`/sets/${setId}/learn`} className="btn-soft">
                  {t.test.useLearn}
                </Link>
              </div>
            </div>
          </section>
        )}

        {test && (
          <ol className="space-y-6">
            {questions.map((q, i) => {
              const given = answers[i];
              const ok = isRight(q, given, side);
              const mark = (value: string) =>
                !submitted
                  ? given === value
                    ? "border-ink bg-ink-50"
                    : "border-line hover:border-ink"
                  : (q.kind === "choice" ? value === q.card[side] : q.kind === "truefalse" && (value === "true") === q.isTrue)
                    ? "border-pass bg-pass/5"
                    : given === value
                      ? "border-redpen bg-redpen/5"
                      : "border-line opacity-60";
              return (
                <li
                  key={i}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  className="scroll-mt-24 rounded-2xl bg-paper p-6 shadow-[0_2px_8px_rgba(40,46,62,0.06)] sm:p-8"
                >
                  <div className="flex items-center justify-between gap-4 text-sm font-semibold text-muted">
                    <span>{t.common[otherSide(side)]}</span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {submitted &&
                        (ok ? (
                          <Check size={20} className="text-pass" aria-label={t.study.right} />
                        ) : (
                          <X size={20} className="text-redpen" aria-label={t.study.wrong} />
                        ))}
                      {i + 1} / {questions.length}
                    </span>
                  </div>
                  <p className="mt-4 text-xl break-words whitespace-pre-line">{q.card[otherSide(side)]}</p>

                  {q.kind === "truefalse" && (
                    <p className="mt-4 border-t-2 border-line pt-4 text-xl break-words whitespace-pre-line">
                      <span className="mb-1 block text-sm font-semibold text-muted">{t.common[side]}</span>
                      {q.shown}
                    </p>
                  )}

                  {q.kind === "written" ? (
                    <label className="mt-8 block text-sm font-semibold text-muted">
                      {t.study.yourAnswer}
                      <input
                        value={given ?? ""}
                        onChange={(e) => answer(i, e.target.value, false)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") answer(i, e.currentTarget.value, true);
                        }}
                        readOnly={submitted}
                        placeholder={t.study.typeSide(t.common[side])}
                        className="field mt-2 text-base font-normal text-text"
                      />
                    </label>
                  ) : (
                    <>
                      <p className="mt-8 text-sm font-semibold text-muted">
                        {q.kind === "choice" ? t.study.choose : t.test.trueOrFalse}
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {(q.kind === "choice"
                          ? q.choices.map((c) => ({ value: c, label: c }))
                          : [
                              { value: "true", label: t.test.true },
                              { value: "false", label: t.test.false },
                            ]
                        ).map((o) => (
                          <button
                            key={o.value}
                            type="button"
                            disabled={submitted}
                            aria-pressed={given === o.value}
                            onClick={() => answer(i, o.value, true)}
                            className={`rounded-xl border-2 px-4 py-3.5 text-left break-words ${mark(o.value)}`}
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {!submitted && (
                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-ink-50"
                        onClick={() => answer(i, "", true)}
                      >
                        {given === "" ? t.test.skipped : t.study.dontKnow}
                      </button>
                    </div>
                  )}
                  {submitted && !ok && (
                    <p className="mt-4 rounded-xl border-2 border-pass/50 px-4 py-3">
                      <span className="block text-xs font-semibold text-pass">{t.study.rightAnswer}</span>
                      <span className="break-words">
                        {q.kind === "truefalse" ? (q.isTrue ? t.test.true : t.test.falseFix(t.common[side], q.card[side])) : q.card[side]}
                      </span>
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {test && !submitted && (
          <section className="mt-12 text-center">
            <h2 className="text-2xl font-bold">{t.test.ready}</h2>
            {answered < questions.length && (
              <p className="mt-2 text-muted">{t.test.unanswered(questions.length - answered)}</p>
            )}
            <button type="button" className="btn mt-6 h-12 px-10" onClick={submit}>
              {t.test.submit}
            </button>
          </section>
        )}
      </div>

      <Modal open={setupOpen} onClose={() => setSetupOpen(false)} title={t.test.setup}>
        <div className="space-y-5">
          <label className="flex items-center justify-between gap-4">
            <span className="font-semibold">
              {t.test.questions} <span className="font-normal text-muted">{t.test.max(deck.length)}</span>
            </span>
            <input
              type="number"
              min={1}
              max={deck.length}
              value={settings.count}
              onChange={(e) => setSettings({ ...settings, count: e.target.valueAsNumber })}
              className="field w-24 text-center"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold">{t.study.answerWith}</span>
            <Segmented
              label={t.study.answerWith}
              value={settings.answer}
              onChange={(answer) => setSettings({ ...settings, answer })}
              options={[
                { value: "term", label: t.common.term },
                { value: "definition", label: t.common.definition },
              ]}
            />
          </div>
          {starred.length > 0 && (
            <Switch
              className="flex w-full justify-between"
              checked={onlyStarred}
              onChange={(on) => {
                setOnlyStarred(on);
                const size = on ? cards.filter((c) => starred.includes(c.id)).length : cards.length;
                setSettings({ ...settings, count: Math.min(on ? size : 20, size) });
              }}
            >
              <span className="text-base font-semibold">{t.test.onlyStarred(starred.length)}</span>
            </Switch>
          )}
          <div className="space-y-4 border-t border-line pt-5">
            {KINDS.map((kind) => (
              <Switch
                key={kind}
                className="flex w-full justify-between"
                checked={settings.kinds.includes(kind)}
                onChange={(on) =>
                  setSettings({
                    ...settings,
                    kinds: on ? KINDS.filter((k) => k === kind || settings.kinds.includes(k)) : settings.kinds.filter((k) => k !== kind),
                  })
                }
              >
                <span className="text-base">{t.test.kinds[kind]}</span>
              </Switch>
            ))}
          </div>
        </div>
        {settings.kinds.length === 0 && (
          <p role="alert" className="mt-4 text-sm font-medium text-redpen">
            {t.test.pickKind}
          </p>
        )}
        <div className="mt-8 flex justify-end">
          <button type="button" className="btn h-12 px-8" disabled={settings.kinds.length === 0} onClick={start}>
            {t.test.start}
          </button>
        </div>
      </Modal>
    </div>
  );
}
