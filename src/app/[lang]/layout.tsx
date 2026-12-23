import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { LOCALES } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getT } from "@/i18n/server";
import "../globals.css";

const font = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["vietnamese", "latin"],
});

// One prerendered shell per language. The proxy only ever rewrites to these two.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: { default: "quit-let", template: "%s · quit-let" }, description: t.meta.description };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    // suppressHydrationWarning: browser extensions add classes to <html> before React hydrates.
    <html lang={locale} className={`${font.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full font-sans">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
