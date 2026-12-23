"use server";

import { and, asc, eq, inArray, notInArray, or } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { card, cardProgress, cardStar, folder, folderSet, setVisit, studySession, studySet } from "@/db/schema";
import { bestScore, isUuid } from "@/lib/sets";
import { getUser, requireUser } from "@/lib/session";
import { type Dict, isLocale, LOCALE_COOKIE } from "@/i18n";
import { getActionT } from "@/i18n/server";
import { nextLevel } from "@/lib/study";

const LIMITS = { title: 200, description: 2000, side: 1000, cards: 1000 };

type CardInput = { id?: string; term: string; definition: string };
type SetInput = {
  id?: string;
  title: string;
  description: string;
  visibility: "private" | "public";
  cards: CardInput[];
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// Server actions are public endpoints: check every field, whatever the editor sent.
function parseSetInput(raw: unknown, t: Dict): SetInput | { error: string } {
  const e = t.errors;
  const r = (raw ?? {}) as Record<string, unknown>;
  const title = str(r.title);
  const description = str(r.description);
  if (!title) return { error: e.titleRequired };
  if (title.length > LIMITS.title) return { error: e.titleTooLong(LIMITS.title) };
  if (description.length > LIMITS.description) return { error: e.descriptionTooLong(LIMITS.description) };
  if (r.id !== undefined && !isUuid(r.id)) return { error: e.badSet };
  if (!Array.isArray(r.cards)) return { error: e.badCards };
  if (r.cards.length > LIMITS.cards) return { error: e.tooManyCards(LIMITS.cards) };

  const cards: CardInput[] = [];
  for (const [i, c] of (r.cards as Record<string, unknown>[]).entries()) {
    const term = str(c?.term);
    const definition = str(c?.definition);
    if (!term && !definition) continue;
    if (!term || !definition) return { error: e.cardIncomplete(i + 1) };
    if (term.length > LIMITS.side || definition.length > LIMITS.side) return { error: e.cardTooLong(i + 1, LIMITS.side) };
    cards.push({ id: isUuid(c?.id) ? c.id : undefined, term, definition });
  }
  if (cards.length < 2) return { error: e.minCards };

  return {
    id: r.id as string | undefined,
    title,
    description,
    visibility: r.visibility === "public" ? "public" : "private",
    cards,
  };
}

export async function saveSet(raw: unknown): Promise<{ error: string }> {
  const viewer = await requireUser();
  const input = parseSetInput(raw, await getActionT());
  if ("error" in input) return input;

  const fields = { title: input.title, description: input.description, visibility: input.visibility };
  const setId = await db.transaction(async (tx) => {
    let id = input.id;
    if (id) {
      const updated = await tx
        .update(studySet)
        .set(fields)
        .where(and(eq(studySet.id, id), eq(studySet.ownerId, viewer.id)))
        .returning({ id: studySet.id });
      if (updated.length === 0) return null;
    } else {
      [{ id }] = await tx
        .insert(studySet)
        .values({ ...fields, ownerId: viewer.id })
        .returning({ id: studySet.id });
    }

    // Keep ids of cards that stay, so Learn progress survives edits; ids from other sets are ignored.
    const existing = new Set(
      (await tx.select({ id: card.id }).from(card).where(eq(card.setId, id!))).map((c) => c.id),
    );
    const kept = input.cards.flatMap((c) => (c.id && existing.has(c.id) ? [c.id] : []));
    await tx
      .delete(card)
      .where(kept.length ? and(eq(card.setId, id!), notInArray(card.id, kept)) : eq(card.setId, id!));

    const fresh: (typeof card.$inferInsert)[] = [];
    for (const [position, c] of input.cards.entries()) {
      if (c.id && existing.has(c.id)) {
        // shortcut: one UPDATE per kept card; batch it if sets with hundreds of cards feel slow to save.
        await tx.update(card).set({ term: c.term, definition: c.definition, position }).where(eq(card.id, c.id));
      } else {
        fresh.push({ setId: id!, term: c.term, definition: c.definition, position });
      }
    }
    if (fresh.length) await tx.insert(card).values(fresh);
    return id!;
  });

  if (!setId) return { error: (await getActionT()).errors.notOwner };
  redirect(`/sets/${setId}`);
}

export async function deleteSet(id: string) {
  const viewer = await requireUser();
  if (!isUuid(id)) return;
  await db.delete(studySet).where(and(eq(studySet.id, id), eq(studySet.ownerId, viewer.id)));
  redirect("/library");
}

// Sets a signed-in user may study: their own, or public ones.
const studiable = (setId: string, userId: string) =>
  and(eq(studySet.id, setId), or(eq(studySet.ownerId, userId), eq(studySet.visibility, "public")));

// shortcut: the language lives in a cookie per browser, not on the account; store it on the user if people ask.
export async function setLanguage(locale: unknown) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

// Copy of a set the user may study, owned by them and private until they share it.
export async function copySet(setId: string) {
  const viewer = await requireUser();
  if (!isUuid(setId)) return;
  const [source] = await db.select().from(studySet).where(studiable(setId, viewer.id));
  if (!source) return;
  const cards = await db
    .select({ term: card.term, definition: card.definition, position: card.position })
    .from(card)
    .where(eq(card.setId, setId))
    .orderBy(asc(card.position));
  const suffix = (await getActionT()).sets.copySuffix;
  const id = await db.transaction(async (tx) => {
    const [{ id }] = await tx
      .insert(studySet)
      .values({
        ownerId: viewer.id,
        title: source.title.slice(0, LIMITS.title - suffix.length) + suffix,
        description: source.description,
        visibility: "private",
      })
      .returning({ id: studySet.id });
    if (cards.length) await tx.insert(card).values(cards.map((c) => ({ ...c, setId: id })));
    return id;
  });
  redirect(`/sets/${id}/edit`);
}

// Star or unstar cards in one go (one card, or a whole group from the set page).
export async function setStarred(cardIds: unknown, starred: boolean): Promise<boolean> {
  const viewer = await requireUser();
  if (!Array.isArray(cardIds) || cardIds.length === 0 || cardIds.length > LIMITS.cards || !cardIds.every(isUuid))
    return false;
  const ids = [...new Set(cardIds)];
  const allowed = await db
    .select({ id: card.id })
    .from(card)
    .innerJoin(studySet, eq(studySet.id, card.setId))
    .where(and(inArray(card.id, ids), or(eq(studySet.ownerId, viewer.id), eq(studySet.visibility, "public"))));
  if (allowed.length !== ids.length) return false;
  if (starred === true)
    await db
      .insert(cardStar)
      .values(ids.map((cardId) => ({ userId: viewer.id, cardId })))
      .onConflictDoNothing();
  else await db.delete(cardStar).where(and(eq(cardStar.userId, viewer.id), inArray(cardStar.cardId, ids)));
  return true;
}

// Called from the page after it renders (not during render), so link prefetches never count as visits.
export async function markVisited(setId: string) {
  const viewer = await getUser();
  if (!viewer || !isUuid(setId)) return;
  const [allowed] = await db.select({ id: studySet.id }).from(studySet).where(studiable(setId, viewer.id));
  if (!allowed) return;
  const visitedAt = new Date();
  await db
    .insert(setVisit)
    .values({ userId: viewer.id, setId, visitedAt })
    .onConflictDoUpdate({ target: [setVisit.userId, setVisit.setId], set: { visitedAt } });
}

async function folderName(raw: unknown): Promise<string | { error: string }> {
  const name = str(raw);
  const e = (await getActionT()).errors;
  if (!name) return { error: e.folderNameRequired };
  if (name.length > 100) return { error: e.folderNameTooLong(100) };
  return name;
}

export async function createFolder(raw: unknown): Promise<{ id: string } | { error: string }> {
  const viewer = await requireUser();
  const name = await folderName(raw);
  if (typeof name !== "string") return name;
  const [row] = await db.insert(folder).values({ ownerId: viewer.id, name }).returning({ id: folder.id });
  refresh();
  return row;
}

export async function renameFolder(id: string, raw: unknown): Promise<{ error: string } | undefined> {
  const viewer = await requireUser();
  const name = await folderName(raw);
  if (typeof name !== "string") return name;
  if (!isUuid(id)) return { error: (await getActionT()).errors.badFolder };
  await db.update(folder).set({ name }).where(and(eq(folder.id, id), eq(folder.ownerId, viewer.id)));
  refresh();
}

export async function deleteFolder(id: string) {
  const viewer = await requireUser();
  if (isUuid(id)) await db.delete(folder).where(and(eq(folder.id, id), eq(folder.ownerId, viewer.id)));
  redirect("/library?tab=folders");
}

// Adds or removes one set. The folder must be the user's; the set must be one they may study.
export async function setInFolder(folderId: string, setId: string, inFolder: boolean) {
  const viewer = await requireUser();
  if (!isUuid(folderId) || !isUuid(setId)) return;
  const [owned] = await db
    .select({ id: folder.id })
    .from(folder)
    .where(and(eq(folder.id, folderId), eq(folder.ownerId, viewer.id)));
  if (!owned) return;
  if (!inFolder) {
    await db.delete(folderSet).where(and(eq(folderSet.folderId, folderId), eq(folderSet.setId, setId)));
  } else {
    const [allowed] = await db.select({ id: studySet.id }).from(studySet).where(studiable(setId, viewer.id));
    if (allowed) await db.insert(folderSet).values({ folderId, setId }).onConflictDoNothing();
  }
  refresh();
}

// The card must belong to a set this user may study: their own, or a public one.
async function studiableCard(cardId: string, userId: string) {
  if (!isUuid(cardId)) return null;
  const [row] = await db
    .select({ setId: card.setId })
    .from(card)
    .innerJoin(studySet, eq(studySet.id, card.setId))
    .where(and(eq(card.id, cardId), or(eq(studySet.ownerId, userId), eq(studySet.visibility, "public"))));
  return row ?? null;
}

export async function recordAnswer(cardId: string, correct: boolean): Promise<number | null> {
  const viewer = await requireUser();
  if (!(await studiableCard(cardId, viewer.id))) return null;
  const [current] = await db
    .select({ level: cardProgress.level })
    .from(cardProgress)
    .where(and(eq(cardProgress.userId, viewer.id), eq(cardProgress.cardId, cardId)));
  const level = nextLevel(current?.level ?? 0, correct === true);
  await db
    .insert(cardProgress)
    .values({ userId: viewer.id, cardId, level })
    .onConflictDoUpdate({ target: [cardProgress.userId, cardProgress.cardId], set: { level } });
  return level;
}

export async function resetLearn(setId: string) {
  const viewer = await requireUser();
  if (!isUuid(setId)) return;
  const cardIds = db.select({ id: card.id }).from(card).where(eq(card.setId, setId));
  await db.delete(cardProgress).where(and(eq(cardProgress.userId, viewer.id), inArray(cardProgress.cardId, cardIds)));
}

// Test score is a percent (0-100); match score is milliseconds. Returns the user's best after saving.
export async function saveResult(setId: string, mode: "test" | "match", score: number): Promise<number | null> {
  const viewer = await requireUser();
  if (!isUuid(setId) || (mode !== "test" && mode !== "match") || !Number.isInteger(score)) return null;
  if (mode === "test" ? score < 0 || score > 100 : score < 500 || score > 3_600_000) return null;
  const [allowed] = await db.select({ id: studySet.id }).from(studySet).where(studiable(setId, viewer.id));
  if (!allowed) return null;
  await db.insert(studySession).values({ userId: viewer.id, setId, mode, score });
  return bestScore(viewer.id, setId, mode);
}
