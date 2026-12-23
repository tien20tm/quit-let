import Link from "next/link";
import { Flashcards } from "@/components/flashcards";
import { getT } from "@/i18n/server";

export default async function Home() {
  const t = await getT();
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_28rem] lg:items-center">
      <section>
        <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
          {t.landing.title}
        </h1>
        <p className="mt-4 max-w-prose text-lg text-muted">
          {t.landing.lead}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/sign-up" className="btn">
            {t.landing.cta}
          </Link>
          <Link href="/sign-in" className="btn-quiet">
            {t.common.signIn}
          </Link>
        </div>
        <dl className="mt-12 grid max-w-xl gap-4 sm:grid-cols-2">
          {t.landing.modes.map(([name, text]) => (
            <div key={name} className="border-l-2 border-ink pl-3">
              <dt className="font-bold">{name}</dt>
              <dd className="text-sm text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-label={t.landing.tryIt}>
        <Flashcards cards={t.landing.demo} variant="demo" />
      </section>
    </div>
  );
}
