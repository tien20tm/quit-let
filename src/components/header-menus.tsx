"use client";

import { Layers, LogOut, Plus, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { NewFolderButton } from "./folder-dialogs";
import { Menu } from "./ui";

export function CreateMenu() {
  const t = useT();
  return (
    <Menu label={t.nav.create} button={<Plus size={22} />} buttonClassName="icon-btn bg-ink text-white hover:bg-ink-dark hover:text-white">
      <Link href="/sets/new" className="menu-item">
        <Layers size={18} /> {t.nav.newSet}
      </Link>
      <NewFolderButton variant="menu" />
    </Menu>
  );
}

export function AccountMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const t = useT();
  return (
    <Menu
      label={t.nav.account}
      button={<span aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "?"}</span>}
      buttonClassName="flex size-10 items-center justify-center rounded-full bg-ink-100 font-bold text-ink hover:ring-2 hover:ring-ink-100"
    >
      <div className="border-b border-line px-3 pt-2 pb-3">
        <p className="truncate font-semibold">{name}</p>
        <p className="truncate text-sm text-muted">{email}</p>
      </div>
      <div className="pt-1.5">
        <Link href="/settings" className="menu-item">
          <Settings size={18} /> {t.nav.settings}
        </Link>
        <button
          type="button"
          className="menu-item"
          onClick={async () => {
            await authClient.signOut();
            router.push("/");
            router.refresh();
          }}
        >
          <LogOut size={18} /> {t.common.signOut}
        </button>
      </div>
    </Menu>
  );
}
