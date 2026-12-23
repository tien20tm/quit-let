import { Match } from "@/components/match";
import { TrackVisit } from "@/components/track-visit";
import { bestScore, loadSet } from "@/lib/sets";

export default async function MatchPage({ params }: PageProps<"/[lang]/sets/[id]/match">) {
  const { set, cards, viewer } = await loadSet(params);
  const best = viewer ? await bestScore(viewer.id, set.id, "match") : null;
  return (
    <>
      <TrackVisit setId={set.id} />
      <Match setId={set.id} title={set.title} cards={cards} signedIn={!!viewer} initialBest={best} />
    </>
  );
}
