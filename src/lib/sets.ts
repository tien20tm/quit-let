import { and, asc, count, desc, eq, ilike, inArray, isNotNull, max, min, ne, or, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { card, cardProgress, cardStar, folder, folderSet, setVisit, studySession, studySet, user } from "@/db/schema";
import { getUser } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

const cardCount = sql<number>`(select count(*) from ${card} where ${card.setId} = ${studySet.id})`.mapWith(Number);

// Per-user Learn counts for one set: cards at level 1 (learning) and 2 (mastered).
const levelCount = (userId: string, level: number) =>
  sql<number>`(select count(*) from ${cardProgress} join ${card} on ${card.id} = ${cardProgress.cardId}
    where ${card.setId} = ${studySet.id} and ${cardProgress.userId} = ${userId} and ${cardProgress.level} = ${level})`.mapWith(
    Number,
  );

const setRow = { id: studySet.id, title: studySet.title, ownerId: studySet.ownerId, ownerName: user.name, cardCount };

// The library holds the user's own sets plus public sets they opened.
export function listLibrary(userId: string, limit = 500) {
  const activity = sql`greatest(${setVisit.visitedAt}, case when ${studySet.ownerId} = ${userId} then ${studySet.updatedAt} end)`.mapWith(
    studySet.updatedAt,
  );
  return db
    .select({ ...setRow, activity })
    .from(studySet)
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .leftJoin(setVisit, and(eq(setVisit.setId, studySet.id), eq(setVisit.userId, userId)))
    .where(or(eq(studySet.ownerId, userId), and(isNotNull(setVisit.userId), eq(studySet.visibility, "public"))))
    .orderBy(desc(activity))
    .limit(limit);
}

// Sets opened most recently, with how far the user got in Learn.
export function jumpBackIn(userId: string) {
  return db
    .select({ ...setRow, learning: levelCount(userId, 1), mastered: levelCount(userId, 2) })
    .from(setVisit)
    .innerJoin(studySet, eq(studySet.id, setVisit.setId))
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .where(and(eq(setVisit.userId, userId), or(eq(studySet.ownerId, userId), eq(studySet.visibility, "public"))))
    .orderBy(desc(setVisit.visitedAt))
    .limit(4);
}

// Newest public sets by other people.
export function freshPublicSets(userId: string) {
  return db
    .select(setRow)
    .from(studySet)
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .where(and(eq(studySet.visibility, "public"), ne(studySet.ownerId, userId)))
    .orderBy(desc(studySet.createdAt))
    .limit(6);
}

export function searchSets(query: string, userId: string) {
  const pattern = `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return db
    .select(setRow)
    .from(studySet)
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .where(and(ilike(studySet.title, pattern), or(eq(studySet.visibility, "public"), eq(studySet.ownerId, userId))))
    .orderBy(desc(studySet.updatedAt))
    .limit(30);
}

export function listFolders(userId: string) {
  return db
    .select({ id: folder.id, name: folder.name, setCount: count(folderSet.setId) })
    .from(folder)
    .leftJoin(folderSet, eq(folderSet.folderId, folder.id))
    .where(eq(folder.ownerId, userId))
    .groupBy(folder.id)
    .orderBy(asc(folder.createdAt));
}

// Folders are private to their owner. Sets the viewer can no longer open are left out.
export async function getFolder(id: string, userId: string) {
  if (!isUuid(id)) return null;
  const [row] = await db
    .select({ id: folder.id, name: folder.name })
    .from(folder)
    .where(and(eq(folder.id, id), eq(folder.ownerId, userId)));
  if (!row) return null;
  const sets = await db
    .select(setRow)
    .from(folderSet)
    .innerJoin(studySet, eq(studySet.id, folderSet.setId))
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .where(and(eq(folderSet.folderId, id), or(eq(studySet.ownerId, userId), eq(studySet.visibility, "public"))))
    .orderBy(desc(folderSet.addedAt));
  return { ...row, sets };
}

export async function foldersContaining(setId: string, userId: string) {
  const rows = await db
    .select({ id: folder.id, name: folder.name })
    .from(folderSet)
    .innerJoin(folder, eq(folder.id, folderSet.folderId))
    .where(and(eq(folderSet.setId, setId), eq(folder.ownerId, userId)))
    .orderBy(asc(folder.createdAt));
  return rows;
}

// A set is visible to its owner, and to everyone when public.
export async function getSet(id: string, viewerId: string | null) {
  if (!isUuid(id)) return null;
  const [row] = await db
    .select({ set: studySet, ownerName: user.name })
    .from(studySet)
    .innerJoin(user, eq(user.id, studySet.ownerId))
    .where(eq(studySet.id, id));
  if (!row) return null;
  const isOwner = row.set.ownerId === viewerId;
  if (!isOwner && row.set.visibility !== "public") return null;
  const cards = await db
    .select({ id: card.id, term: card.term, definition: card.definition })
    .from(card)
    .where(eq(card.setId, id))
    .orderBy(asc(card.position));
  return { set: row.set, ownerName: row.ownerName, cards, isOwner };
}

export async function loadSet(params: Promise<{ id: string }>) {
  const { id } = await params;
  const viewer = await getUser();
  const data = await getSet(id, viewer?.id ?? null);
  if (!data) notFound();
  return { ...data, viewer };
}

export async function getLevels(userId: string, cardIds: string[]): Promise<Record<string, number>> {
  if (cardIds.length === 0) return {};
  const rows = await db
    .select({ cardId: cardProgress.cardId, level: cardProgress.level })
    .from(cardProgress)
    .where(and(eq(cardProgress.userId, userId), inArray(cardProgress.cardId, cardIds)));
  return Object.fromEntries(rows.map((r) => [r.cardId, r.level]));
}

export async function getStars(userId: string, cardIds: string[]): Promise<string[]> {
  if (cardIds.length === 0) return [];
  const rows = await db
    .select({ cardId: cardStar.cardId })
    .from(cardStar)
    .where(and(eq(cardStar.userId, userId), inArray(cardStar.cardId, cardIds)));
  return rows.map((r) => r.cardId);
}

// Best match time is the lowest milliseconds; best test is the highest percent.
export async function bestScore(userId: string, setId: string, mode: "test" | "match") {
  const [row] = await db
    .select({ best: mode === "match" ? min(studySession.score) : max(studySession.score) })
    .from(studySession)
    .where(and(eq(studySession.userId, userId), eq(studySession.setId, setId), eq(studySession.mode, mode)));
  return row?.best ?? null;
}
