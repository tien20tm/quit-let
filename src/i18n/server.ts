import { cookies } from "next/headers";
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, dict, isLocale, LOCALE_COOKIE, type Locale } from ".";

// Server Components: the locale is the [lang] root param the proxy rewrote the URL to.
export async function getLocale(): Promise<Locale> {
  const l = await lang();
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

export async function getT() {
  return dict(await getLocale());
}

// Server Actions cannot read root params, so they read the cookie the proxy keeps in step.
export async function getActionT() {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  return dict(isLocale(c) ? c : DEFAULT_LOCALE);
}
