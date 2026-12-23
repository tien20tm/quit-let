"use client";

import { ArrowLeftRight, ChevronDown, ClipboardPaste, Globe, Lock, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveSet } from "@/app/actions";
import { useT } from "@/i18n/client";
import { parseImport, type ImportSeparators } from "@/lib/text";
import { Menu, Modal, Segmented } from "./ui";

type Row = { key: string; id?: string; term: string; definition: string };
type Initial = {
  id: string;
  title: string;
  description: string;
  visibility: "private" | "public";
  cards: { id: string; term: string; definition: string }[];
};

const blank = (): Row => ({ key: crypto.randomUUID(), term: "", definition: "" });

export function SetEditor({ initial }: { initial?: Initial }) {
  const t = useT();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [visibility, setVisibility] = useState(initial?.visibility ?? "private");
  const [rows, setRows] = useState<Row[]>(() =>
    initial
      ? initial.cards.map((c) => ({ key: c.id, ...c }))
      : [
          { key: "new-a", term: "", definition: "" },
          { key: "new-b", term: "", definition: "" },
        ],
  );
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const focusKey = useRef<string | null>(null);
  const termRefs = useRef(new Map<string, HTMLTextAreaElement>());

  useEffect(() => {
    if (focusKey.current) termRefs.current.get(focusKey.current)?.focus();
    focusKey.current = null;
  }, [rows.length]);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function addRow() {
    const row = blank();
    focusKey.current = row.key;
    setRows((rs) => [...rs, row]);
  }

  function onSave() {
    setError("");
    startTransition(async () => {
      const result = await saveSet({
        id: initial?.id,
        title,
        description,
        visibility,
        cards: rows.map(({ id, term, definition }) => ({ id, term, definition })),
      });
      if (result?.error) setError(result.error);
    });
  }

  const saveLabel = pending ? t.editor.saving : initial ? t.editor.done : t.editor.create;
  const isPublic = visibility === "public";

  return (
    <div className="mx-auto max-w-5xl pt-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {initial && (
            <Link href={`/sets/${initial.id}`} className="text-sm font-semibold text-muted hover:text-ink">
              {t.editor.back}
            </Link>
          )}
          <h1 className="text-2xl font-bold">{initial ? t.editor.editTitle : t.editor.newTitle}</h1>
        </div>
        <button type="button" className="btn px-6" onClick={onSave} disabled={pending}>
          {saveLabel}
        </button>
      </div>

      <div className="mt-4">
        <Menu
          label={t.editor.visibility(isPublic ? t.editor.everyone : t.editor.onlyMeLower)}
          align="left"
          buttonClassName="inline-flex items-center gap-2 rounded-full bg-page px-3 py-1.5 text-sm font-semibold hover:bg-ink-50"
          button={
            <>
              {isPublic ? <Globe size={16} /> : <Lock size={16} />}
              {isPublic ? t.editor.public : t.editor.onlyMe}
              <ChevronDown size={16} className="text-muted" />
            </>
          }
        >
          {(
            [
              ["private", Lock, t.editor.onlyMe, t.editor.onlyMeNote],
              ["public", Globe, t.editor.public, t.editor.publicNote],
            ] as const
          ).map(([value, Icon, label, note]) => (
            <button
              key={value}
              type="button"
              aria-pressed={visibility === value}
              className={`menu-item items-start ${visibility === value ? "bg-ink-50" : ""}`}
              onClick={() => setVisibility(value)}
            >
              <Icon size={18} className="mt-0.5 shrink-0" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-xs text-muted">{note}</span>
              </span>
            </button>
          ))}
        </Menu>
      </div>

      <div className="mt-6 space-y-3">
        <label className="block">
          <span className="sr-only">{t.editor.title}</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder={t.editor.titlePlaceholder}
            className="field py-3.5 text-lg font-semibold"
          />
        </label>
        <label className="block">
          <span className="sr-only">{t.editor.description}</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={2}
            placeholder={t.editor.descriptionPlaceholder}
            className="field [field-sizing:content]"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-soft" onClick={() => setImporting(true)}>
          <ClipboardPaste size={18} /> {t.editor.import}
        </button>
        <button
          type="button"
          className="icon-btn ml-auto bg-page"
          aria-label={t.editor.swapAll}
          title={t.editor.swap}
          onClick={() => setRows((rs) => rs.map((r) => ({ ...r, term: r.definition, definition: r.term })))}
        >
          <ArrowLeftRight size={20} />
        </button>
      </div>

      <ol className="mt-4 space-y-4">
        {rows.map((row, i) => (
          <li key={row.key} className="rounded-2xl bg-paper p-5 shadow-[0_2px_10px_rgba(40,46,62,0.08)]">
            <div className="flex items-center justify-between text-muted">
              <span className="font-bold tabular-nums">{i + 1}</span>
              <button
                type="button"
                className="icon-btn size-9 hover:text-redpen"
                onClick={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
                disabled={rows.length <= 2}
                aria-label={t.editor.deleteCard(i + 1)}
                title={t.editor.deleteCardShort}
              >
                <Trash2 size={18} />
              </button>
            </div>
            <div className="mt-2 grid gap-5 sm:grid-cols-2">
              <label className="block">
                <textarea
                  ref={(el) => {
                    if (el) termRefs.current.set(row.key, el);
                    else termRefs.current.delete(row.key);
                  }}
                  value={row.term}
                  onChange={(e) => update(row.key, { term: e.target.value })}
                  rows={1}
                  maxLength={1000}
                  placeholder={t.editor.termPlaceholder}
                  className="field resize-none [field-sizing:content]"
                />
                <span className="mt-1.5 block text-xs font-semibold text-muted">{t.common.term}</span>
              </label>
              <label className="block">
                <textarea
                  value={row.definition}
                  onChange={(e) => update(row.key, { definition: e.target.value })}
                  onKeyDown={(e) => {
                    // Tab on the last definition starts a new card, like filling a notebook line by line.
                    if (e.key === "Tab" && !e.shiftKey && i === rows.length - 1) {
                      e.preventDefault();
                      addRow();
                    }
                  }}
                  rows={1}
                  maxLength={1000}
                  placeholder={t.editor.definitionPlaceholder}
                  className="field resize-none [field-sizing:content]"
                />
                <span className="mt-1.5 block text-xs font-semibold text-muted">{t.common.definition}</span>
              </label>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex justify-center">
        <button type="button" className="btn-soft h-14 px-10" onClick={addRow}>
          <Plus size={20} /> {t.editor.addCard}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">{t.editor.tip}</p>

      {error && (
        <p role="alert" className="mt-6 font-medium text-redpen">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end">
        <button type="button" className="btn h-12 px-8" onClick={onSave} disabled={pending}>
          {saveLabel}
        </button>
      </div>

      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        onImport={(cards) => {
          setRows((rs) => [
            ...rs.filter((r) => r.term.trim() || r.definition.trim()),
            ...cards.map((c) => ({ ...blank(), ...c })),
          ]);
          setImporting(false);
        }}
      />
    </div>
  );
}

function ImportDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (cards: { term: string; definition: string }[]) => void;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const [sep, setSep] = useState<ImportSeparators>({ side: "\t", card: "\n" });
  const cards = parseImport(text, sep);
  return (
    <Modal open={open} onClose={onClose} title={t.editor.importTitle}>
      <p className="text-sm text-muted">
        {t.editor.importHint}
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        aria-label={t.editor.importText}
        placeholder={t.editor.importPlaceholder}
        className="field mt-4 font-mono text-sm"
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold">{t.sep.side}</span>
        <Segmented
          label={t.sep.side}
          value={sep.side}
          onChange={(side) => setSep({ ...sep, side })}
          options={[
            { value: "\t", label: t.sep.tab },
            { value: ",", label: t.sep.comma },
            { value: " - ", label: t.sep.dash },
          ]}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold">{t.sep.card}</span>
        <Segmented
          label={t.sep.card}
          value={sep.card}
          onChange={(card) => setSep({ ...sep, card })}
          options={[
            { value: "\n", label: t.sep.newline },
            { value: ";", label: t.sep.semicolon },
          ]}
        />
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-sm text-muted">{cards.length ? t.editor.willAdd(cards.length) : t.editor.nothingYet}</span>
        <button
          type="button"
          className="btn"
          disabled={cards.length === 0}
          onClick={() => {
            onImport(cards);
            setText("");
          }}
        >
          {t.editor.importN(cards.length)}
        </button>
      </div>
    </Modal>
  );
}
