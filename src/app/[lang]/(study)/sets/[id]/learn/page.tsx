import { Learn } from "@/components/learn";
import { TrackVisit } from "@/components/track-visit";
import { getLevels, getStars, loadSet } from "@/lib/sets";

export default async function LearnPage({ params }: PageProps<"/[lang]/sets/[id]/learn">) {
  const { set, cards, viewer } = await loadSet(params);
  const starred = viewer ? await getStars(viewer.id, cards.map((c) => c.id)) : [];
  const levels = viewer ? await getLevels(viewer.id, cards.map((c) => c.id)) : {};
  return (
    <>
      <TrackVisit setId={set.id} />
      <Learn setId={set.id} title={set.title} cards={cards} starred={starred} initialLevels={levels} signedIn={!!viewer} />
    </>
  );
}
