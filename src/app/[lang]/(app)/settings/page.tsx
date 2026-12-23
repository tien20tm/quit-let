import type { Metadata } from "next";
import { SettingsForms } from "@/components/settings-forms";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).settings.title };
}

export default async function SettingsPage() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  return (
    <div className="mx-auto max-w-2xl pt-4">
      <h1 className="text-3xl font-bold">{t.settings.title}</h1>
      <SettingsForms name={user.name} email={user.email} />
    </div>
  );
}
