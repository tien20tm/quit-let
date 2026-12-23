import { Folder } from "lucide-react";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { listFolders } from "@/lib/sets";
import { getUser } from "@/lib/session";
import { NavLink } from "./app-shell";
import { NewFolderButton } from "./folder-dialogs";
import { AccountMenu, CreateMenu } from "./header-menus";

export async function HeaderActions() {
  const [user, t] = await Promise.all([getUser(), getT()]);
  if (!user)
    return (
      <>
        <Link href="/sign-in" className="btn-soft hidden sm:inline-flex">
          {t.common.signIn}
        </Link>
        <Link href="/sign-up" className="btn">
          {t.common.signUp}
        </Link>
      </>
    );
  return (
    <>
      <CreateMenu />
      <AccountMenu name={user.name} email={user.email} />
    </>
  );
}

export async function SidebarFolders() {
  const [user, t] = await Promise.all([getUser(), getT()]);
  if (!user) return null;
  const folders = await listFolders(user.id);
  return (
    <nav aria-label={t.nav.folders} className="space-y-1 py-3">
      <p className="px-3.5 pb-1 text-xs font-semibold text-muted group-data-[rail=true]:lg:sr-only">{t.nav.yourFolders}</p>
      {folders.map((f) => (
        <NavLink key={f.id} href={`/folders/${f.id}`} icon={<Folder size={20} />}>
          {f.name}
        </NavLink>
      ))}
      <NewFolderButton variant="sidebar" />
    </nav>
  );
}
