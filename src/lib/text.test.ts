import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "../i18n/en.ts";
import { vi } from "../i18n/vi.ts";
import { exportText, parseImport, periodLabel, timeAgo } from "./text.ts";

test("library periods: this week from Monday, last week, then month", () => {
  const now = new Date(2026, 11, 23, 15); // Wednesday
  const p = vi.library.period;
  assert.equal(periodLabel(new Date(2026, 11, 21, 0, 5), now, p), "Tuần này");
  assert.equal(periodLabel(new Date(2026, 11, 20, 23), now, p), "Tuần trước");
  assert.equal(periodLabel(new Date(2026, 11, 14), now, p), "Tuần trước");
  assert.equal(periodLabel(new Date(2026, 11, 13), now, p), "Tháng 12 năm 2026");
  assert.equal(periodLabel(new Date(2026, 11, 13), now, en.library.period), "December 2026");
});

test("time ago reads naturally", () => {
  const now = new Date(2026, 11, 23, 15);
  assert.match(timeAgo(new Date(now.getTime() - 20_000), now, "en"), /now/);
  assert.match(timeAgo(new Date(now.getTime() - 2 * 3600_000), now, "vi"), /2 giờ/);
  assert.match(timeAgo(new Date(now.getTime() - 2 * 3600_000), now, "en"), /2 hours ago/);
});

test("import splits each line once and keeps definitions with the separator inside", () => {
  const cards = parseImport("allocate\tphân bổ\n\nbudget\tngân sách\tdự toán\nlone", { side: "\t", card: "\n" });
  assert.deepEqual(cards, [
    { term: "allocate", definition: "phân bổ" },
    { term: "budget", definition: "ngân sách\tdự toán" },
    { term: "lone", definition: "" },
  ]);
  assert.equal(parseImport("a, b; c, d", { side: ",", card: ";" }).length, 2);
});

test("export is the reverse of import", () => {
  const cards = [
    { term: "allocate", definition: "phân bổ, phân phối" },
    { term: "revenue", definition: "doanh thu" },
  ];
  for (const sep of [{ side: "\t", card: "\n" }, { side: " - ", card: ";" }] as const) {
    assert.deepEqual(parseImport(exportText(cards, sep), sep), cards);
  }
});
