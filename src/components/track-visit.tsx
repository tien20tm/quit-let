"use client";

import { useEffect } from "react";
import { markVisited } from "@/app/actions";

// Records "opened this set" once the page is on screen, for Recents and the library.
export function TrackVisit({ setId }: { setId: string }) {
  useEffect(() => {
    markVisited(setId).catch(() => {});
  }, [setId]);
  return null;
}
