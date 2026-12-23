import { en } from "./en";
import { vi } from "./vi";

export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "vi";
// Set from Settings (or the first visit's browser language); the proxy reads it on every request.
export const LOCALE_COOKIE = "lang";
export type Dict = typeof vi;

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
export const dict = (locale: Locale): Dict => (locale === "en" ? en : vi);

// First visit without a cookie: English browsers get English, everyone else Vietnamese.
export function localeFromAcceptLanguage(header: string | null): Locale {
  const first = header?.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en") ? "en" : DEFAULT_LOCALE;
}
