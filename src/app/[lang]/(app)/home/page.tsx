import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ownerLabel, SetIcon, setMeta } from "@/components/set-icon";
import { getT } from "@/i18n/server";
import { freshPublicSets, jumpBackIn, listLibrary } from "@/lib/sets";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).nav.home };
}

export default async function HomePage() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const [jump, recents, fresh] = await Promise.all([
    jumpBackIn(user.id),
    listLibrary(user.id, 6),
    freshPublicSets(user.id),
  ]);
  const owner = (s: { ownerId: string; ownerName: string }) => ownerLabel(t, s, user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-12 pt-4">
      {recents.length === 0 && (
        <section className="surface rounded-2xl p-8">
          <h1 className="text-2xl font-bold">{t.home.welcome(user.name)}</h1>
          <p className="mt-2 max-w-prose text-muted">
            {t.home.welcomeBody}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/sets/new" className="btn">
              <Plus size={18} /> {t.home.createSet}
            </Link>
            <Link href="/search" className="btn-soft">
              {t.home.findPublic}
            </Link>
          </div>
        </section>
      )}

      {jump.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">{t.home.jumpBackIn}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {jump.map((s) => {
              const started = s.learning + s.mastered > 0;
              const done = s.cardCount > 0 && s.mastered === s.cardCount;
              const pct = (n: number) => `${s.cardCount ? (n / s.cardCount) * 100 : 0}%`;
              return (
                <article key={s.id} className="flex flex-col rounded-2xl border-2 border-line p-6">
                  <h3 className="truncate text-lg font-bold">
                    <Link href={`/sets/${s.id}`} className="hover:text-ink">
                      {s.title}
                    </Link>
                  </h3>
                  <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-page" aria-hidden="true">
                    <div className="bg-pass" style={{ width: pct(s.mastered) }} />
                    <div className="bg-ink/35" style={{ width: pct(s.learning) }} />
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {done
                      ? t.home.allMastered(s.cardCount)
                      : started
                        ? t.home.progress(s.mastered, s.cardCount, s.learning)
                        : t.home.notStarted(s.cardCount)}
                  </p>
                  <Link href={`/sets/${s.id}/${done ? "test" : "learn"}`} className="btn mt-5 self-start">
                    {done ? t.home.takeTest : started ? t.home.continue : t.home.start}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {recents.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">{t.home.recents}</h2>
          <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {recents.map((s) => (
              <li key={s.id}>
                <Link href={`/sets/${s.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-page">
                  <SetIcon />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.title}</span>
                    <span className="block text-sm text-muted">{setMeta(t, { cardCount: s.cardCount, owner: owner(s) })}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fresh.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">{t.home.fresh}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fresh.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/sets/${s.id}`}
                  className="flex h-full flex-col rounded-2xl border-2 border-line p-5 hover:border-ink-100 hover:bg-page"
                >
                  <SetIcon />
                  <span className="mt-6 line-clamp-2 font-bold">{s.title}</span>
                  <span className="mt-auto pt-2 text-sm text-muted">{setMeta(t, { cardCount: s.cardCount, owner: owner(s) })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
