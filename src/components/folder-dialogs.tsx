"use client";

import { Check, Ellipsis, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createFolder, deleteFolder, renameFolder, setInFolder } from "@/app/actions";
import { useT } from "@/i18n/client";
import { Menu, Modal } from "./ui";

function NameForm({
  initial = "",
  submitLabel,
  onSubmit,
}: {
  initial?: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<{ error: string } | undefined | void>;
}) {
  const t = useT();
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await onSubmit(name);
          setError(result && "error" in result ? result.error : "");
        });
      }}
    >
      <label className="block">
        <span className="text-sm font-medium">{t.folder.name}</span>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder={t.folder.namePlaceholder}
          className="field mt-1"
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-redpen">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end">
        <button className="btn" disabled={pending || !name.trim()}>
          {pending ? t.common.saving : submitLabel}
        </button>
      </div>
    </form>
  );
}

// "New folder" lives in the sidebar and in the + menu; after creating, it opens the folder.
export function NewFolderButton({ variant }: { variant: "sidebar" | "menu" | "button" }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const t = useT();
  return (
    <>
      {variant === "sidebar" ? (
        <button
          type="button"
          title={t.folder.new}
          onClick={() => setOpen(true)}
          className="flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold text-text hover:bg-page"
        >
          <Plus size={20} className="shrink-0" />
          <span className="truncate group-data-[rail=true]:lg:sr-only">{t.folder.new}</span>
        </button>
      ) : variant === "button" ? (
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          <FolderPlus size={18} /> {t.folder.new}
        </button>
      ) : (
        <button type="button" className="menu-item" onClick={() => setOpen(true)}>
          <FolderPlus size={18} /> {t.nav.newFolder}
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t.folder.createTitle}>
        <NameForm
          submitLabel={t.folder.create}
          onSubmit={async (name) => {
            const result = await createFolder(name);
            if ("error" in result) return result;
            setOpen(false);
            router.push(`/folders/${result.id}`);
          }}
        />
      </Modal>
    </>
  );
}

export function FolderMenu({ id, name }: { id: string; name: string }) {
  const t = useT();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Menu label={t.folder.options} button={<Ellipsis size={22} />} buttonClassName="icon-btn bg-page">
        <button type="button" className="menu-item" onClick={() => setDialog("rename")}>
          <Pencil size={18} /> {t.folder.rename}
        </button>
        <button type="button" className="menu-item text-redpen" onClick={() => setDialog("delete")}>
          <Trash2 size={18} /> {t.folder.delete}
        </button>
      </Menu>
      <Modal open={dialog === "rename"} onClose={() => setDialog(null)} title={t.folder.renameTitle}>
        <NameForm
          initial={name}
          submitLabel={t.common.save}
          onSubmit={async (next) => {
            const result = await renameFolder(id, next);
            if (!result) setDialog(null);
            return result;
          }}
        />
      </Modal>
      <Modal open={dialog === "delete"} onClose={() => setDialog(null)} title={t.folder.deleteTitle}>
        <p className="text-muted">{t.folder.deleteBody}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-soft" onClick={() => setDialog(null)}>
            {t.folder.keep}
          </button>
          <button
            type="button"
            className="btn bg-redpen hover:bg-redpen"
            disabled={pending}
            onClick={() => startTransition(() => deleteFolder(id))}
          >
            {pending ? t.folder.deleting : t.folder.delete}
          </button>
        </div>
      </Modal>
    </>
  );
}

type Option = { id: string; label: string; detail: string };

// A checklist that adds or removes one set/folder pair per click.
export function FolderPicker({
  open,
  onClose,
  title,
  options,
  selected,
  toggle,
  empty,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  options: Option[];
  selected: string[];
  toggle: (id: string, add: boolean) => Promise<void>;
  empty: React.ReactNode;
}) {
  const t = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const chosen = new Set(selected);
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {options.length === 0 ? (
        empty
      ) : (
        <ul className="-mx-2 max-h-96 space-y-1 overflow-y-auto">
          {options.map((o) => {
            const on = chosen.has(o.id);
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy(o.id);
                    await toggle(o.id, !on).finally(() => setBusy(null));
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left ${
                    on ? "border-ink bg-ink-50" : "border-transparent bg-page hover:border-line"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{o.label}</span>
                    <span className="block text-xs text-muted">{o.detail}</span>
                  </span>
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                      on ? "bg-ink text-white" : "border-2 border-line"
                    }`}
                  >
                    {on ? <Check size={16} /> : <Plus size={16} className="text-muted" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-6 flex justify-end">
        <button type="button" className="btn" onClick={onClose}>
          {t.folder.done}
        </button>
      </div>
    </Modal>
  );
}

// Folder page: add sets from the library.
export function AddSetsButton({ folderId, options, selected }: { folderId: string; options: Option[]; selected: string[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn h-12 px-6 shadow-lg" onClick={() => setOpen(true)}>
        <Plus size={20} /> {t.folder.addSets}
      </button>
      <FolderPicker
        open={open}
        onClose={() => setOpen(false)}
        title={t.folder.addSetsTitle}
        options={options}
        selected={selected}
        toggle={(setId, add) => setInFolder(folderId, setId, add)}
        empty={<p className="text-muted">{t.folder.libraryEmpty}</p>}
      />
    </>
  );
}
