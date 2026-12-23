import { TestMode } from "@/components/test-mode";
import { TrackVisit } from "@/components/track-visit";
import { bestScore, getStars, loadSet } from "@/lib/sets";

export default async function TestPage({ params }: PageProps<"/[lang]/sets/[id]/test">) {
  const { set, cards, viewer } = await loadSet(params);
  const starred = viewer ? await getStars(viewer.id, cards.map((c) => c.id)) : [];
  const best = viewer ? await bestScore(viewer.id, set.id, "test") : null;
  return (
    <>
      <TrackVisit setId={set.id} />
      <TestMode setId={set.id} title={set.title} cards={cards} starred={starred} signedIn={!!viewer} initialBest={best} />
    </>
  );
}
