// Pure study logic shared by Learn, Test and Match. No imports so `node --test` can run it directly.

export type StudyCard = { id: string; term: string; definition: string };
export type Rng = () => number;
// Which side of the card the learner answers with; the other side is the prompt.
export type Side = "term" | "definition";
export const otherSide = (side: Side): Side => (side === "term" ? "definition" : "term");

export const MASTERED = 2;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Typed answers ignore case, accents' Unicode form, surrounding punctuation and extra spaces.
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,;:!?"'()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrectAnswer(given: string, expected: string): boolean {
  const g = normalizeAnswer(given);
  return g.length > 0 && g === normalizeAnswer(expected);
}

// Learn mastery: right answer moves up one level, wrong answer drops back to new.
export function nextLevel(level: number, correct: boolean): number {
  return correct ? Math.min(level + 1, MASTERED) : 0;
}

// Up to 4 options: the right answer plus distinct wrong ones from the same set.
export function choicesFor(
  card: StudyCard,
  cards: readonly StudyCard[],
  rng: Rng = Math.random,
  answer: Side = "definition",
): string[] {
  const wrong = [...new Set(cards.filter((c) => c.id !== card.id).map((c) => c[answer]))].filter(
    (d) => d !== card[answer],
  );
  return shuffle([card[answer], ...shuffle(wrong, rng).slice(0, 3)], rng);
}

export type Question =
  | { kind: "choice"; card: StudyCard; choices: string[] }
  | { kind: "truefalse"; card: StudyCard; shown: string; isTrue: boolean }
  | { kind: "written"; card: StudyCard };

export type QuestionKind = Question["kind"];
export type TestOptions = { count: number; answer: Side; kinds: QuestionKind[] };

// A test cycles through the chosen kinds; choice and true/false need at least one other answer to show.
// Questions come from `cards`; wrong options come from `pool` (the whole set when testing only starred cards).
export function buildTest(
  cards: readonly StudyCard[],
  options: TestOptions,
  rng: Rng = Math.random,
  pool: readonly StudyCard[] = cards,
): Question[] {
  const { answer } = options;
  const kinds = options.kinds.length ? options.kinds : (["written"] as const);
  const picked = shuffle(cards, rng).slice(0, Math.max(0, Math.min(options.count, cards.length)));
  return picked.map((card, i): Question => {
    const others = pool.filter((c) => c.id !== card.id && c[answer] !== card[answer]);
    const kind = others.length === 0 ? "written" : kinds[i % kinds.length];
    if (kind === "choice") return { kind, card, choices: choicesFor(card, pool, rng, answer) };
    if (kind === "truefalse") {
      const isTrue = rng() < 0.5;
      const shown = isTrue ? card[answer] : others[Math.floor(rng() * others.length)][answer];
      return { kind, card, shown, isTrue };
    }
    return { kind: "written", card };
  });
}

export type Tile = { key: string; cardId: string; text: string };

// Match board: up to `pairs` cards, each split into a term tile and a definition tile.
export function matchTiles(cards: readonly StudyCard[], pairs: number, rng: Rng = Math.random): Tile[] {
  const picked = shuffle(cards, rng).slice(0, pairs);
  return shuffle(
    picked.flatMap((c) => [
      { key: `${c.id}:t`, cardId: c.id, text: c.term },
      { key: `${c.id}:d`, cardId: c.id, text: c.definition },
    ]),
    rng,
  );
}

export const seconds = (ms: number) => (ms / 1000).toFixed(1);

// Deterministic RNG so server and client render the same choice order (no hydration mismatch).
export function seeded(seed: string): Rng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// Learn asks the least-known card next, avoiding the one just asked when another is left.
export function pickNext(
  cards: readonly StudyCard[],
  levels: Record<string, number>,
  lastId: string | null,
): StudyCard | null {
  const open = cards
    .map((c, i) => ({ c, i, level: levels[c.id] ?? 0 }))
    .filter((x) => x.level < MASTERED)
    .sort((a, b) => a.level - b.level || a.i - b.i);
  return (open.find((x) => x.c.id !== lastId) ?? open[0])?.c ?? null;
}

export type DiffChar = { ch: string; ok: boolean };

// Spell feedback: letters both strings share in order (LCS, case-insensitive) are ok; the rest are typos.
export function spellDiff(given: string, expected: string): { given: DiffChar[]; expected: DiffChar[] } {
  const a = [...given.normalize("NFC")];
  const b = [...expected.normalize("NFC")];
  const same = (x: string, y: string) => x.toLowerCase() === y.toLowerCase();
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = same(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ga = a.map((ch) => ({ ch, ok: false }));
  const gb = b.map((ch) => ({ ch, ok: false }));
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (same(a[i], b[j])) {
      ga[i++].ok = true;
      gb[j++].ok = true;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { given: ga, expected: gb };
}

// Speech language from the script the term is written in; Latin text without Vietnamese letters reads as English.
// shortcut: French/Spanish/German terms read as English unless the learner picks the language in Options.
export function guessLang(text: string): string {
  if (/[\u3040-\u30ff]/.test(text)) return "ja-JP";
  if (/[\uac00-\ud7af\u1100-\u11ff]/.test(text)) return "ko-KR";
  if (/[\u4e00-\u9fff]/.test(text)) return "zh-CN";
  if (/[\u0400-\u04ff]/.test(text)) return "ru-RU";
  if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text.normalize("NFC"))) return "vi-VN";
  return "en-US";
}
