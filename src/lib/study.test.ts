import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTest,
  choicesFor,
  guessLang,
  isCorrectAnswer,
  matchTiles,
  nextLevel,
  pickNext,
  seeded,
  shuffle,
  spellDiff,
} from "./study.ts";

const cards = [
  { id: "1", term: "allocate", definition: "phân bổ" },
  { id: "2", term: "revenue", definition: "doanh thu" },
  { id: "3", term: "invoice", definition: "hoá đơn" },
  { id: "4", term: "deadline", definition: "hạn chót" },
  { id: "5", term: "budget", definition: "ngân sách" },
];

test("typed answers ignore case, spacing, punctuation and Unicode form", () => {
  assert.ok(isCorrectAnswer("  Phân   bổ. ", "phân bổ"));
  assert.ok(isCorrectAnswer("phân bổ".normalize("NFD"), "phân bổ"));
  assert.ok(!isCorrectAnswer("phân", "phân bổ"));
  assert.ok(!isCorrectAnswer("   ", ""));
});

test("learn levels climb to mastered and reset on a miss", () => {
  assert.equal(nextLevel(0, true), 1);
  assert.equal(nextLevel(1, true), 2);
  assert.equal(nextLevel(2, true), 2);
  assert.equal(nextLevel(2, false), 0);
});

test("choices hold the right answer once and no duplicates", () => {
  const c = choicesFor(cards[0], cards);
  assert.equal(c.length, 4);
  assert.equal(c.filter((x) => x === "phân bổ").length, 1);
  assert.equal(new Set(c).size, 4);
  assert.deepEqual(choicesFor(cards[0], [cards[0]]), ["phân bổ"]);
  const terms = choicesFor(cards[0], cards, Math.random, "term");
  assert.ok(terms.includes("allocate") && terms.every((t) => cards.some((c) => c.term === t)));
});

test("test has the requested size and kinds, and falls back to written for one card", () => {
  const all = ["choice", "truefalse", "written"] as const;
  const q = buildTest(cards, { count: 3, answer: "definition", kinds: [...all] });
  assert.equal(q.length, 3);
  assert.deepEqual(new Set(q.map((x) => x.kind)), new Set(all));
  for (const x of q) if (x.kind === "truefalse") assert.equal(x.isTrue, x.shown === x.card.definition);
  const byTerm = buildTest(cards, { count: 5, answer: "term", kinds: ["truefalse"] });
  assert.ok(byTerm.every((x) => x.kind === "truefalse" && x.isTrue === (x.shown === x.card.term)));
  assert.equal(buildTest(cards, { count: 99, answer: "term", kinds: ["choice"] }).length, cards.length);
  assert.deepEqual(buildTest([cards[0]], { count: 5, answer: "term", kinds: ["choice"] }).map((x) => x.kind), ["written"]);
});

test("match board has two tiles per picked card", () => {
  const tiles = matchTiles(cards, 3);
  assert.equal(tiles.length, 6);
  const byCard = Map.groupBy(tiles, (t) => t.cardId);
  assert.equal(byCard.size, 3);
  for (const pair of byCard.values()) assert.equal(pair.length, 2);
});

test("shuffle keeps every item", () => {
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test("seeded rng repeats for the same seed and stays in [0, 1)", () => {
  const a = seeded("card-1:0");
  const b = seeded("card-1:0");
  const xs = Array.from({ length: 50 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.deepEqual(choicesFor(cards[0], cards, seeded("x")), choicesFor(cards[0], cards, seeded("x")));
});

test("learn picks the least-known card, skips the last one, and ends when all are mastered", () => {
  assert.equal(pickNext(cards, { "1": 1 }, null)?.id, "2");
  assert.equal(pickNext(cards, {}, "1")?.id, "2");
  assert.equal(pickNext([cards[0]], {}, "1")?.id, "1");
  assert.equal(pickNext(cards, Object.fromEntries(cards.map((c) => [c.id, 2])), null), null);
});

test("spell diff marks wrong, missing and extra letters", () => {
  const show = (cs: { ch: string; ok: boolean }[]) => cs.map((c) => (c.ok ? c.ch : `[${c.ch}]`)).join("");
  const d = spellDiff("recieve", "receive");
  assert.equal(show(d.expected).replace(/[^\[]/g, "").length, 1);
  assert.equal(show(d.given).replace(/[^\[]/g, "").length, 1);
  assert.equal(show(spellDiff("Budjet", "budget").expected), "bud[g]et");
  const missed = spellDiff("alocate", "allocate").expected.filter((c) => !c.ok);
  assert.deepEqual(missed.map((c) => c.ch), ["l"]);
  assert.equal(show(spellDiff("", "ok").expected), "[o][k]");
  assert.ok(spellDiff("phân bổ".normalize("NFD"), "phân bổ").given.every((c) => c.ok));
});

test("a starred-only test still draws wrong options from the whole set", () => {
  const starred = cards.slice(0, 1);
  const q = buildTest(starred, { count: 5, answer: "definition", kinds: ["choice"] }, seeded("s"), cards);
  assert.equal(q.length, 1);
  assert.equal(q[0].kind, "choice");
  assert.equal(q[0].kind === "choice" && q[0].choices.length, 4);
});

test("speech language follows the term's script", () => {
  assert.equal(guessLang("allocate"), "en-US");
  assert.equal(guessLang("quang hợp"), "vi-VN");
  assert.equal(guessLang("ありがとう"), "ja-JP");
  assert.equal(guessLang("감사합니다"), "ko-KR");
  assert.equal(guessLang("谢谢"), "zh-CN");
});
