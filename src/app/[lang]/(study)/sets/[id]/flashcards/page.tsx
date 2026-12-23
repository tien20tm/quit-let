import { Flashcards } from "@/components/flashcards";
import { TrackVisit } from "@/components/track-visit";
import { getStars, loadSet } from "@/lib/sets";

export default async function FlashcardsPage({ params }: PageProps<"/[lang]/sets/[id]/flashcards">) {
  const { set, cards, viewer } = await loadSet(params);
  const starred = viewer ? await getStars(viewer.id, cards.map((c) => c.id)) : [];
  return (
    <>
      <TrackVisit setId={set.id} />
      <Flashcards cards={cards} setId={set.id} title={set.title} variant="full" starred={starred} signedIn={!!viewer} />
    </>
  );
}
