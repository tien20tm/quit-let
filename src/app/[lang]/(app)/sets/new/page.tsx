import type { Metadata } from "next";
import { SetEditor } from "@/components/set-editor";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).sets.newTitle };
}

export default async function NewSetPage() {
  await requireUser();
  return <SetEditor />;
}
