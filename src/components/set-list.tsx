"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { setInFolder } from "@/app/actions";
import { useT } from "@/i18n/client";
import { setMeta } from "./set-icon";

export type SetItem = { id: string; title: string; cardCount: number; owner: string; group?: string };

// Library and folder lists: filter by title as you type, grouped by period when groups are given.
export function SetList({
  items,
  folderId,
  placeholder,
  empty,
}: {
  items: SetItem[];
  folderId?: string;
  placeholder: string;
  empty: React.ReactNode;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("vi");
  const shown = q ? items.filter((s) => s.title.toLocaleLowerCase("vi").includes(q)) : items;
  const groups = Map.groupBy(shown, (s) => s.group ?? "");

  if (items.length === 0) return <>{empty}</>;
  return (
    <div>
      <label className="relative ml-auto block w-full sm:max-w-sm">
        <span className="sr-only">{placeholder}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="field pr-10"
        />
        <Search size={18} aria-hidden="true" className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted" />
      </label>
      {shown.length === 0 && <p className="mt-8 text-muted">{t.library.noMatch(query.trim())}</p>}
      {[...groups].map(([group, sets]) => (
        <section key={group} className="mt-6">
          {group && (
            <h2 className="mb-3 flex items-center gap-4 text-sm font-semibold">
              {group}
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
            </h2>
          )}
          <ul className="space-y-3">
            {sets.map((s) => (
              <li key={s.id} className="relative">
                <Link
                  href={`/sets/${s.id}`}
                  className="flex items-center gap-4 rounded-xl bg-page px-5 py-4 pr-16 hover:bg-ink-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-muted">{setMeta(t, s)}</span>
                    <span className="mt-0.5 block truncate text-lg font-bold">{s.title}</span>
                  </span>
                </Link>
                {folderId && (
                  <button
                    type="button"
                    aria-label={t.library.removeFromFolder(s.title)}
                    title={t.library.removeShort}
                    onClick={() => setInFolder(folderId, s.id, false)}
                    className="icon-btn absolute top-1/2 right-3 -translate-y-1/2"
                  >
                    <X size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
