"use client";

import { Globe } from "lucide-react";
import { useId, useTransition } from "react";
import { setLanguage } from "@/app/actions";
import { LOCALES, type Locale } from "@/i18n";
import { useLocale, useT } from "@/i18n/client";

// Saves the choice in a cookie, then reloads so every page (and the router cache) comes back in the new language.
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const id = useId();
  const [pending, startTransition] = useTransition();
  return (
    <div className={compact ? "relative flex items-center" : "flex flex-wrap items-center justify-between gap-3"}>
      <label htmlFor={id} className={compact ? "sr-only" : "font-semibold"}>
        {t.language.label}
      </label>
      {compact && <Globe size={16} aria-hidden="true" className="pointer-events-none absolute left-3 text-muted" />}
      <select
        id={id}
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as Locale;
          startTransition(async () => {
            await setLanguage(next);
            window.location.reload();
          });
        }}
        className={compact ? "h-10 rounded-full bg-page pr-3 pl-9 text-sm font-semibold" : "field w-auto font-semibold"}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {t.language[l]}
          </option>
        ))}
      </select>
    </div>
  );
}
