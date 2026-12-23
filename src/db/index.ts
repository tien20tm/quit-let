import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one pool across Next.js dev hot reloads.
const g = globalThis as unknown as { pg?: postgres.Sql };
// prepare: false so it also works behind Supabase's transaction pooler (port 6543), which has no prepared statements.
const client = (g.pg ??= postgres(url, { prepare: false }));

export const db = drizzle(client, { schema });
