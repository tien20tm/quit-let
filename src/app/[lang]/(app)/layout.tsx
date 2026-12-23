import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { HeaderActions, SidebarFolders } from "@/components/header-actions";

export default function AppLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <AppShell
      actions={
        <Suspense fallback={<span className="size-10 rounded-full bg-page" />}>
          <HeaderActions />
        </Suspense>
      }
      folders={
        <Suspense fallback={null}>
          <SidebarFolders />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
