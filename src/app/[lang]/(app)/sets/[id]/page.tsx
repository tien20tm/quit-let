import { Folder } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Flashcards } from "@/components/flashcards";
import { SetActions } from "@/components/set-actions";
import { TermList } from "@/components/term-list";
import { TrackVisit } from "@/components/track-visit";
import { getLocale, getT } from "@/i18n/server";
import { MODES } from "@/lib/modes";
import { foldersContaining, getLevels, getStars, listFolders, loadSet } from "@/lib/sets";
import { timeAgo } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).sets.title };
}

export default async function SetPage({ params }: PageProps<"/[lang]/sets/[id]">) {
  const [{ set, cards, ownerName, isOwner, viewer }, locale] = await Promise.all([loadSet(params), getLocale()]);
  const t = await getT();
  const cardIds = cards.map((c) => c.id);
  const [levels, folders, inFolders, starred] = viewer
    ? await Promise.all([
        getLevels(viewer.id, cardIds),
        listFolders(viewer.id),
        foldersContaining(set.id, viewer.id),
        getStars(viewer.id, cardIds),
      ])
    : [{} as Record<string, number>, [], [], []];

  return (
    <div className="mx-auto max-w-4xl pt-2">
      <TrackVisit setId={set.id} />
      {inFolders[0] && (
        <Link
          href={`/folders/${inFolders[0].id}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
        >
          <Folder size={16} /> {inFolders[0].name}
        </Link>
      )}
      <div className="mt-2 flex items-start gap-4">
        <h1 className="min-w-0 flex-1 text-3xl font-extrabold tracking-tight break-words">{set.title}</h1>
        <SetActions
          setId={set.id}
          title={set.title}
          cards={cards}
          isOwner={isOwner}
          isPublic={set.visibility === "public"}
          signedIn={!!viewer}
          folders={folders}
          inFolders={inFolders.map((f) => f.id)}
        />
      </div>
      {set.description && <p className="mt-3 max-w-prose whitespace-pre-line text-muted">{set.description}</p>}

      <nav aria-label={t.sets.studyModes} className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MODES.map(({ slug, Icon }) => (
          <Link
            key={slug}
            href={`/sets/${set.id}/${slug}`}
            className="flex items-center gap-3 rounded-xl bg-page px-4 py-4 font-semibold shadow-[0_2px_0_var(--color-line)] hover:bg-ink-50"
          >
            <Icon size={22} className="text-ink" /> {t.modes[slug]}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        <Flashcards cards={cards} setId={set.id} variant="embed" />
      </div>

      <div className="mt-10 flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-ink-100 text-lg font-bold text-ink" aria-hidden="true">
          {ownerName.trim().charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-xs text-muted">{t.sets.createdBy}</p>
          <p className="font-semibold">{isOwner ? t.sets.you(ownerName) : ownerName}</p>
          <p className="text-xs text-muted">{t.sets.created(timeAgo(set.createdAt, new Date(), locale))}</p>
        </div>
      </div>

      <TermList
        setId={set.id}
        cards={cards}
        levels={levels}
        starred={starred}
        isOwner={isOwner}
        signedIn={!!viewer}
      />

      {isOwner && (
        <div className="mt-8 flex justify-center">
          <Link href={`/sets/${set.id}/edit`} className="btn h-12 px-8">
            {t.sets.addOrRemove}
          </Link>
        </div>
      )}
    </div>
  );
}
