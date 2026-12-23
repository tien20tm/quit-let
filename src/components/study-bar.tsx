"use client";

import { ChevronDown, House, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "@/i18n/client";
import { MODES, type ModeSlug } from "@/lib/modes";
import { Menu } from "./ui";

// Full-screen study header: mode switcher, what you are studying, and a way out.
export function StudyBar({
  setId,
  title,
  mode,
  center,
  right,
  progress,
}: {
  setId: string;
  title: string;
  mode: ModeSlug;
  center?: ReactNode;
  right?: ReactNode;
  progress?: number;
}) {
  const t = useT();
  const current = MODES.find((m) => m.slug === mode)!;
  return (
    <header className="sticky top-0 z-30 bg-paper">
      <div className="relative flex h-16 items-center gap-2 px-3 sm:px-6">
        <Menu
          label={t.modes.current(t.modes[mode])}
          align="left"
          buttonClassName="flex h-10 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-page"
          button={
            <>
              <current.Icon size={20} className="text-ink" />
              <span className="hidden sm:inline">{t.modes[mode]}</span>
              <ChevronDown size={18} className="text-muted" />
            </>
          }
        >
          {MODES.filter((m) => m.slug !== mode).map((m) => (
            <Link key={m.slug} href={`/sets/${setId}/${m.slug}`} className="menu-item">
              <m.Icon size={18} className="text-ink" /> {t.modes[m.slug]}
            </Link>
          ))}
          <div className="my-1 h-px bg-line" />
          <Link href={`/sets/${setId}`} className="menu-item">
            <House size={18} /> {t.sets.setPage}
          </Link>
        </Menu>
        <div className="pointer-events-none absolute inset-x-24 text-center sm:inset-x-56">
          {center ?? <p className="truncate font-bold">{title}</p>}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {right}
          <Link href={`/sets/${setId}`} aria-label={t.modes.close} className="icon-btn">
            <X size={22} />
          </Link>
        </div>
      </div>
      {progress !== undefined && (
        <div className="h-1 bg-line" aria-hidden="true">
          <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </header>
  );
}
