import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { getT } from "@/i18n/server";
import { loadSet } from "@/lib/sets";

// A plain two-column sheet of the set; the buttons disappear on paper.
export default async function PrintPage({ params }: PageProps<"/[lang]/sets/[id]/print">) {
  const [{ set, cards }, t] = await Promise.all([loadSet(params), getT()]);
  return (
    <div className="mx-auto max-w-4xl px-6 py-8 print:max-w-none print:p-0">
      <div className="mb-8 flex items-center gap-3 print:hidden">
        <Link href={`/sets/${set.id}`} className="btn-soft">
          <ArrowLeft size={18} /> {t.sets.backToSet}
        </Link>
        <PrintButton />
      </div>
      <h1 className="text-2xl font-extrabold">{set.title}</h1>
      <p className="mt-1 text-sm text-muted">{t.common.cards(cards.length)}</p>
      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-text">
            <th className="w-10 py-2 pr-3 text-sm font-semibold text-muted">#</th>
            <th className="w-2/5 py-2 pr-4 font-semibold">{t.common.term}</th>
            <th className="py-2 font-semibold">{t.common.definition}</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((c, i) => (
            <tr key={c.id} className="break-inside-avoid border-b border-line align-top">
              <td className="py-2.5 pr-3 text-sm text-muted tabular-nums">{i + 1}</td>
              <td className="py-2.5 pr-4 break-words whitespace-pre-line">{c.term}</td>
              <td className="py-2.5 break-words whitespace-pre-line">{c.definition}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
