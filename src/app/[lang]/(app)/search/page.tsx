import type { Metadata } from "next";
import Link from "next/link";
import { ownerLabel, SetIcon, setMeta } from "@/components/set-icon";
import { getT } from "@/i18n/server";
import { searchSets } from "@/lib/sets";
import { getUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).search.title };
}

export default async function SearchPage({ searchParams }: PageProps<"/[lang]/search">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const [viewer, t] = await Promise.all([getUser(), getT()]);
  const results = query ? await searchSets(query, viewer?.id ?? "") : [];

  return (
    <div className="mx-auto max-w-5xl pt-4">
      {!query ? (
        <>
          <h1 className="text-3xl font-bold">{t.search.title}</h1>
          <p className="mt-2 text-muted">{t.search.hint}</p>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">{t.search.results(query)}</h1>
          <p className="mt-2 text-muted">
            {results.length ? t.common.sets(results.length) : t.search.none}
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/sets/${s.id}`}
                  className="flex h-full flex-col rounded-2xl border-2 border-line p-5 hover:border-ink-100 hover:bg-page"
                >
                  <SetIcon />
                  <span className="mt-6 line-clamp-2 text-lg font-bold">{s.title}</span>
                  <span className="mt-auto pt-2 text-sm text-muted">
                    {setMeta(t, { cardCount: s.cardCount, owner: ownerLabel(t, s, viewer?.id) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
