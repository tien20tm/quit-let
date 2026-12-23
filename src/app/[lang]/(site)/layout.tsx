import Link from "next/link";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n/server";

export default async function SiteLayout({ children }: LayoutProps<"/[lang]">) {
  const t = await getT();
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
            <Logo />
            quit-let
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitch compact />
            <Link href="/sign-in" className="btn-soft">
              {t.common.signIn}
            </Link>
            <Link href="/sign-up" className="btn">
              {t.common.signUp}
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
    </div>
  );
}
