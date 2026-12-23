import { Folder, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NewFolderButton } from "@/components/folder-dialogs";
import { ownerLabel } from "@/components/set-icon";
import { SetList } from "@/components/set-list";
import { getT } from "@/i18n/server";
import { listFolders, listLibrary } from "@/lib/sets";
import { requireUser } from "@/lib/session";
import { periodLabel } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).nav.library };
}

export default async function LibraryPage({ searchParams }: PageProps<"/[lang]/library">) {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const showFolders = (await searchParams).tab === "folders";
  const tabs = [
    { href: "/library", label: t.library.sets, on: !showFolders },
    { href: "/library?tab=folders", label: t.library.folders, on: showFolders },
  ];

  return (
    <div className="mx-auto max-w-5xl pt-4">
      <h1 className="text-3xl font-bold">{t.library.title}</h1>
      <nav aria-label={t.library.tabsLabel} className="mt-6 flex gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.on ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              tab.on ? "border-2 border-text" : "border-2 border-transparent bg-page hover:bg-ink-50"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className="mt-8">{showFolders ? <Folders userId={user.id} /> : <Sets userId={user.id} />}</div>
    </div>
  );
}

async function Sets({ userId }: { userId: string }) {
  const [sets, t] = await Promise.all([listLibrary(userId), getT()]);
  const now = new Date();
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-page px-6 py-4">
        <p className="font-semibold">{t.library.createBanner}</p>
        <Link href="/sets/new" className="btn">
          <Plus size={18} /> {t.library.create}
        </Link>
      </div>
      <SetList
        placeholder={t.library.searchPlaceholder}
        items={sets.map((s) => ({
          id: s.id,
          title: s.title,
          cardCount: s.cardCount,
          owner: ownerLabel(t, s, userId),
          group: periodLabel(s.activity, now, t.library.period),
        }))}
        empty={<p className="text-muted">{t.library.empty}</p>}
      />
    </>
  );
}

async function Folders({ userId }: { userId: string }) {
  const [folders, t] = await Promise.all([listFolders(userId), getT()]);
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-page px-6 py-4">
        <p className="font-semibold">{t.library.folderBanner}</p>
        <NewFolderButton variant="button" />
      </div>
      {folders.length === 0 ? (
        <p className="text-muted">{t.library.noFolders}</p>
      ) : (
        <ul className="space-y-3">
          {folders.map((f) => (
            <li key={f.id}>
              <Link href={`/folders/${f.id}`} className="flex items-center gap-4 rounded-xl bg-page px-5 py-4 hover:bg-ink-50">
                <Folder size={22} className="shrink-0 text-ink" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-bold">{f.name}</span>
                  <span className="block text-xs font-medium text-muted">{t.common.sets(f.setCount)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
