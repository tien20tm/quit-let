import { Spell } from "@/components/spell";
import { TrackVisit } from "@/components/track-visit";
import { getStars, loadSet } from "@/lib/sets";

export default async function SpellPage({ params }: PageProps<"/[lang]/sets/[id]/spell">) {
  const { set, cards, viewer } = await loadSet(params);
  const starred = viewer ? await getStars(viewer.id, cards.map((c) => c.id)) : [];
  return (
    <>
      <TrackVisit setId={set.id} />
      <Spell setId={set.id} title={set.title} cards={cards} starred={starred} />
    </>
  );
}
