// Pure text helpers for lists and the set editor. No imports so `node --test` can run them directly.

const DAY = 86_400_000;

export type PeriodLabels = { thisWeek: string; lastWeek: string; month: (month: number, year: number) => string };

// Library groups: this week (from Monday), last week, then by month. Words come from the UI dictionary.
export function periodLabel(date: Date, now: Date, labels: PeriodLabels): string {
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  if (date >= startOfWeek) return labels.thisWeek;
  if (date.getTime() >= startOfWeek.getTime() - 7 * DAY) return labels.lastWeek;
  return labels.month(date.getMonth() + 1, date.getFullYear());
}

export function timeAgo(date: Date, now: Date, locale: string): string {
  const s = Math.max(0, (now.getTime() - date.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (s < 60) return rtf.format(0, "second");
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  if (s < 30 * 86400) return rtf.format(-Math.floor(s / 86400), "day");
  return new Intl.DateTimeFormat(locale).format(date);
}

export type ImportSeparators = { side: "\t" | "," | " - "; card: "\n" | ";" };

// The reverse of parseImport, for copying a set into a spreadsheet, notes, or another app.
export function exportText(cards: readonly { term: string; definition: string }[], sep: ImportSeparators): string {
  return cards.map((c) => c.term + sep.side + c.definition).join(sep.card);
}

// Pasted text from a spreadsheet or notes: one card per line (or ;), term and definition split once.
export function parseImport(text: string, sep: ImportSeparators): { term: string; definition: string }[] {
  return text
    .split(sep.card)
    .map((line) => {
      const at = line.indexOf(sep.side);
      if (at < 0) return { term: line.trim(), definition: "" };
      return { term: line.slice(0, at).trim(), definition: line.slice(at + sep.side.length).trim() };
    })
    .filter((c) => c.term || c.definition);
}
