import { index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const visibility = pgEnum("visibility", ["private", "public"]);

export const studySet = pgTable(
  "study_set",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    visibility: visibility("visibility").notNull().default("private"),
    termLang: text("term_lang"),
    definitionLang: text("definition_lang"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("study_set_owner_idx").on(t.ownerId)],
);

export const card = pgTable(
  "card",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    setId: uuid("set_id")
      .notNull()
      .references(() => studySet.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    term: text("term").notNull(),
    definition: text("definition").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("card_set_position_idx").on(t.setId, t.position)],
);

// Learn mode mastery per user and card: 0 new, 1 familiar (multiple choice right), 2 mastered (typed right).
// shortcut: fixed 3-level mastery, no spaced repetition schedule; upgrade to FSRS when review reminders are added.
export const cardProgress = pgTable(
  "card_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    level: smallint("level").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.userId, t.cardId] })],
);

// Cards a user starred to study on their own ("chỉ học thẻ đã đánh sao").
export const cardStar = pgTable(
  "card_star",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.cardId] }), index("card_star_card_idx").on(t.cardId)],
);

export const studyMode = pgEnum("study_mode", ["test", "match"]);

// One finished test (score = percent) or match game (score = milliseconds).
export const studySession = pgTable(
  "study_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    setId: uuid("set_id")
      .notNull()
      .references(() => studySet.id, { onDelete: "cascade" }),
    mode: studyMode("mode").notNull(),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("study_session_user_set_idx").on(t.userId, t.setId, t.mode)],
);

export const folder = pgTable(
  "folder",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("folder_owner_idx").on(t.ownerId)],
);

export const folderSet = pgTable(
  "folder_set",
  {
    folderId: uuid("folder_id")
      .notNull()
      .references(() => folder.id, { onDelete: "cascade" }),
    setId: uuid("set_id")
      .notNull()
      .references(() => studySet.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.folderId, t.setId] }), index("folder_set_set_idx").on(t.setId)],
);

// Last time a user opened a set (any page of it): drives Recents, Jump back in and other people's sets in the library.
export const setVisit = pgTable(
  "set_visit",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    setId: uuid("set_id")
      .notNull()
      .references(() => studySet.id, { onDelete: "cascade" }),
    visitedAt: timestamp("visited_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.setId] }), index("set_visit_user_time_idx").on(t.userId, t.visitedAt)],
);
