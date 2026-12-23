"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dict } from "@/i18n";
import { useT } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { LanguageSwitch } from "./language-switch";

function passwordMessage(t: Dict, code: string | undefined) {
  if (!code) return t.settings.pwErrors.network;
  if (code.includes("INVALID_PASSWORD")) return t.settings.pwErrors.wrong;
  if (code.includes("PASSWORD_TOO_SHORT")) return t.settings.pwErrors.short;
  return t.settings.pwErrors.other;
}

export function SettingsForms({ name, email }: { name: string; email: string }) {
  const t = useT();
  const router = useRouter();
  const [nameMsg, setNameMsg] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<"name" | "password" | null>(null);

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-2xl border-2 border-line p-6">
        <LanguageSwitch />
        <p className="mt-2 text-sm text-muted">{t.settings.languageHint}</p>
      </section>

      <section className="rounded-2xl border-2 border-line p-6">
        <h2 className="text-lg font-bold">{t.settings.profile}</h2>
        {/* method="post" so nothing typed here can end up in the URL if JavaScript has not loaded. */}
        <form
          method="post"
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const next = String(new FormData(e.currentTarget).get("name")).trim();
            if (!next) return setNameMsg(t.settings.nameRequired);
            setPending("name");
            const { error } = await authClient.updateUser({ name: next });
            setPending(null);
            setNameMsg(error ? t.settings.nameError : t.settings.nameSaved);
            if (!error) router.refresh();
          }}
        >
          <label className="block">
            <span className="text-sm font-medium">{t.settings.displayName}</span>
            <input name="name" defaultValue={name} required maxLength={60} autoComplete="name" className="field mt-1" />
          </label>
          <div>
            <span className="text-sm font-medium">{t.settings.email}</span>
            <p className="mt-1 text-muted">{email}</p>
          </div>
          <div className="flex items-center gap-4">
            <button className="btn" disabled={pending === "name"}>
              {pending === "name" ? t.common.saving : t.common.save}
            </button>
            {nameMsg && (
              <p role="status" className="text-sm font-medium">
                {nameMsg}
              </p>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border-2 border-line p-6">
        <h2 className="text-lg font-bold">{t.settings.passwordTitle}</h2>
        <form
          method="post"
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            const newPassword = String(f.get("new"));
            if (newPassword !== String(f.get("confirm")))
              return setPwMsg({ ok: false, text: t.settings.mismatch });
            setPending("password");
            const { error } = await authClient.changePassword({
              currentPassword: String(f.get("current")),
              newPassword,
              revokeOtherSessions: true,
            });
            setPending(null);
            if (error) return setPwMsg({ ok: false, text: passwordMessage(t, error.code) });
            form.reset();
            setPwMsg({ ok: true, text: t.settings.changed });
          }}
        >
          <label className="block">
            <span className="text-sm font-medium">{t.settings.currentPassword}</span>
            <input name="current" type="password" required autoComplete="current-password" className="field mt-1" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.settings.newPassword}</span>
            <input name="new" type="password" required minLength={8} autoComplete="new-password" className="field mt-1" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.settings.confirmPassword}</span>
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field mt-1" />
          </label>
          <div className="flex items-center gap-4">
            <button className="btn" disabled={pending === "password"}>
              {pending === "password" ? t.settings.changing : t.settings.change}
            </button>
            {pwMsg && (
              <p role={pwMsg.ok ? "status" : "alert"} className={`text-sm font-medium ${pwMsg.ok ? "text-pass" : "text-redpen"}`}>
                {pwMsg.text}
              </p>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
