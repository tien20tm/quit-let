"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";

// Better Auth error codes we expect, in the learner's language.
function errorKey(code: string | undefined) {
  if (!code) return "network";
  if (code.includes("INVALID_EMAIL_OR_PASSWORD")) return "wrongCredentials";
  if (code.includes("USER_ALREADY_EXISTS")) return "exists";
  if (code.includes("PASSWORD_TOO_SHORT")) return "shortPassword";
  if (code.includes("INVALID_EMAIL")) return "badEmail";
  return "other";
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const t = useT();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signUp = mode === "sign-up";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    setPending(true);
    setError("");
    const { error } = signUp
      ? await authClient.signUp.email({ email, password, name: String(f.get("name")) })
      : await authClient.signIn.email({ email, password });
    setPending(false);
    if (error) return setError(t.auth.errors[errorKey(error.code)]);
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="surface mx-auto max-w-md rounded-2xl p-8">
      <h1 className="text-2xl font-bold">{signUp ? t.auth.signUpTitle : t.auth.signInTitle}</h1>
      {/* method="post": if JavaScript has not loaded, the browser must never put the password in the URL. */}
      <form method="post" onSubmit={onSubmit} className="mt-6 space-y-4">
        {signUp && (
          <label className="block">
            <span className="text-sm font-medium">{t.auth.name}</span>
            <input name="name" required maxLength={60} autoComplete="name" className="field mt-1" />
          </label>
        )}
        <label className="block">
          <span className="text-sm font-medium">{t.auth.email}</span>
          <input name="email" type="email" required autoComplete="email" className="field mt-1" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{t.auth.password}</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={signUp ? "new-password" : "current-password"}
            className="field mt-1"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-redpen">
            {error}
          </p>
        )}
        <button className="btn w-full" disabled={pending}>
          {pending ? t.auth.working : signUp ? t.auth.signUpTitle : t.auth.signInTitle}
        </button>
      </form>
      <p className="mt-6 text-sm text-muted">
        {signUp ? t.auth.haveAccount : t.auth.noAccount}
        <Link href={signUp ? "/sign-in" : "/sign-up"} className="font-semibold text-ink underline">
          {signUp ? t.auth.signInTitle : t.auth.signUpTitle}
        </Link>
      </p>
    </div>
  );
}
