import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, localeFromAcceptLanguage, LOCALES } from "@/i18n";

// Every page is served from app/[lang]/...; the URL stays without the language (the setting picks it).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Signed-in visitors skip the landing page. Only checks the cookie exists; /home verifies the session itself.
  if (pathname === "/" && getSessionCookie(request)) return NextResponse.redirect(new URL("/home", request.url));

  // An old link with the language in it (/en/home): drop the prefix, the cookie decides.
  const prefix = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (prefix) return NextResponse.redirect(new URL(pathname.slice(prefix.length + 1) || "/", request.url));

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : localeFromAcceptLanguage(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.rewrite(url);
  if (saved !== locale) response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return response;
}

// Pages only: not the auth API, Next's own files, or anything with a file extension (favicon, images).
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
