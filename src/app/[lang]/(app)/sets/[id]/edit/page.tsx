import { notFound } from "next/navigation";
import { SetEditor } from "@/components/set-editor";
import { loadSet } from "@/lib/sets";
import { requireUser } from "@/lib/session";

export default async function EditSetPage({ params }: PageProps<"/[lang]/sets/[id]/edit">) {
  await requireUser();
  const { set, cards, isOwner } = await loadSet(params);
  if (!isOwner) notFound();
  return (
    <SetEditor
      initial={{ id: set.id, title: set.title, description: set.description, visibility: set.visibility, cards }}
    />
  );
}
