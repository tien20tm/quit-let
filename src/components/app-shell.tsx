"use client";

import { FolderOpen, House, Menu as MenuIcon, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { Logo } from "./logo";

// Top bar + left sidebar. On wide screens the sidebar folds to an icon rail; on narrow ones it is a drawer.
export function AppShell({
  folders,
  actions,
  children,
}: {
  folders: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const [rail, setRail] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const toggle = () =>
    window.matchMedia("(min-width: 1024px)").matches ? setRail((r) => !r) : setDrawer((d) => !d);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-2 bg-paper/95 px-3 backdrop-blur sm:gap-4 sm:px-4">
        <button type="button" onClick={toggle} aria-label={t.nav.toggleMenu} className="icon-btn text-text">
          <MenuIcon size={22} />
        </button>
        <Link href="/home" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
          <Logo />
          <span className="hidden md:inline">quit-let</span>
        </Link>
        <Form action="/search" role="search" className="mx-auto w-full max-w-xl min-w-0">
          <label className="relative block">
            <span className="sr-only">{t.nav.search}</span>
            <Search
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
            />
            <input
              name="q"
              type="search"
              placeholder={t.nav.searchPlaceholder}
              className="h-10 w-full rounded-full bg-page pr-4 pl-10 text-sm outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-ink"
            />
          </label>
        </Form>
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </header>

      <div className="flex">
        {drawer && (
          <button
            type="button"
            aria-label={t.nav.closeMenu}
            onClick={() => setDrawer(false)}
            className="fixed inset-0 top-16 z-20 bg-text/30 lg:hidden"
          />
        )}
        <aside
          data-rail={rail}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setDrawer(false);
          }}
          className={`group fixed top-16 bottom-0 left-0 z-30 w-64 shrink-0 overflow-y-auto bg-paper px-3 pb-6 transition-transform lg:sticky lg:h-[calc(100dvh-4rem)] lg:translate-x-0 lg:transition-none ${
            drawer ? "translate-x-0 shadow-xl" : "-translate-x-full"
          } ${rail ? "lg:w-[76px]" : "lg:w-64"}`}
        >
          <nav aria-label={t.nav.main} className="space-y-1 border-b border-line py-3">
            <NavLink href="/home" icon={<House size={20} />}>
              {t.nav.home}
            </NavLink>
            <NavLink href="/library" icon={<FolderOpen size={20} />}>
              {t.nav.library}
            </NavLink>
          </nav>
          {folders}
        </aside>
        <main className="min-w-0 flex-1 px-4 pt-4 pb-20 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

export function NavLink({ href, icon, children }: { href: string; icon: ReactNode; children: string }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      title={children}
      aria-current={active ? "page" : undefined}
      className={`flex h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold ${
        active ? "bg-ink-50 text-ink" : "text-text hover:bg-page"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="truncate group-data-[rail=true]:lg:sr-only">{children}</span>
    </Link>
  );
}
