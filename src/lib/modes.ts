import { FileCheck2, Grid2x2, Layers, RefreshCw, SpellCheck } from "lucide-react";

// The ways to study a set, in the order they appear everywhere. Labels: t.modes[slug].
export const MODES = [
  { slug: "flashcards", Icon: Layers },
  { slug: "learn", Icon: RefreshCw },
  { slug: "spell", Icon: SpellCheck },
  { slug: "test", Icon: FileCheck2 },
  { slug: "match", Icon: Grid2x2 },
] as const;

export type ModeSlug = (typeof MODES)[number]["slug"];
