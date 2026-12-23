import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).auth.signInTitle };
}

export default function SignInPage() {
  return <AuthForm mode="sign-in" />;
}
