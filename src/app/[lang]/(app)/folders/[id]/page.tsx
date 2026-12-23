import { Folder } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddSetsButton, FolderMenu } from "@/components/folder-dialogs";
import { ownerLabel, setMeta } from "@/components/set-icon";
import { SetList } from "@/components/set-list";
import { getT } from "@/i18n/server";
import { getFolder, listLibrary } from "@/lib/sets";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).nav.folders };
}

export default async function FolderPage({ params }: PageProps<"/[lang]/folders/[id]">) {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const folder = await getFolder((await params).id, user.id);
  if (!folder) notFound();
  const library = await listLibrary(user.id);
  const owner = (s: { ownerId: string; ownerName: string }) => ownerLabel(t, s, user.id);

  return (
    <div className="mx-auto max-w-5xl pt-4">
      <div className="flex items-start gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-ink">
          <Folder size={28} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-bold">{folder.name}</h1>
          <p className="mt-1 text-sm text-muted">{t.common.sets(folder.sets.length)}</p>
        </div>
        <FolderMenu id={folder.id} name={folder.name} />
      </div>

      <div className="mt-8">
        <SetList
          folderId={folder.id}
          placeholder={t.folderPage.searchPlaceholder}
          items={folder.sets.map((s) => ({ id: s.id, title: s.title, cardCount: s.cardCount, owner: owner(s) }))}
          empty={
            <div className="surface rounded-2xl p-8">
              <p className="font-semibold">{t.folderPage.empty}</p>
              <p className="mt-1 text-muted">{t.folderPage.emptyHint}</p>
            </div>
          }
        />
      </div>

      <div className="fixed inset-x-0 bottom-6 z-20 flex justify-center lg:pl-64">
        <AddSetsButton
          folderId={folder.id}
          selected={folder.sets.map((s) => s.id)}
          options={library.map((s) => ({ id: s.id, label: s.title, detail: setMeta(t, { cardCount: s.cardCount, owner: owner(s) }) }))}
        />
      </div>
    </div>
  );
}
