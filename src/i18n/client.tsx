"use client";

import { createContext, use, type ReactNode } from "react";
import { DEFAULT_LOCALE, dict, type Locale } from ".";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

// Both dictionaries ship to the client (a few KB), so text with plural/format functions works in Client Components.
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => use(LocaleContext);
export const useT = () => dict(use(LocaleContext));
