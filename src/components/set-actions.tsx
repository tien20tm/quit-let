"use client";

import { Copy, CopyPlus, Download, Ellipsis, FolderPlus, Pencil, Printer, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { copySet, deleteSet, setInFolder } from "@/app/actions";
import { useT } from "@/i18n/client";
import { exportText, type ImportSeparators } from "@/lib/text";
import { FolderPicker, NewFolderButton } from "./folder-dialogs";
import { Menu, Modal, Segmented } from "./ui";

export function SetActions({
  setId,
  title,
  cards,
  isOwner,
  isPublic,
  signedIn,
  folders,
  inFolders,
}: {
  setId: string;
  title: string;
  cards: { term: string; definition: string }[];
  isOwner: boolean;
  isPublic: boolean;
  signedIn: boolean;
  folders: { id: string; name: string; setCount: number }[];
  inFolders: string[];
}) {
  const t = useT();
  const [dialog, setDialog] = useState<"share" | "folder" | "delete" | "export" | null>(null);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [sep, setSep] = useState<ImportSeparators>({ side: "\t", card: "\n" });
  const [pending, startTransition] = useTransition();
  const [copying, startCopy] = useTransition();
  const exported = exportText(cards, sep);
  const ring = "icon-btn border-2 border-line text-text";

  return (
    <div className="flex shrink-0 items-center gap-2">
      {signedIn && (
        <button type="button" className={ring} aria-label={t.setActions.addToFolder} title={t.setActions.addToFolder} onClick={() => setDialog("folder")}>
          <FolderPlus size={20} />
        </button>
      )}
      <button
        type="button"
        className={ring}
        aria-label={t.setActions.share}
        title={t.setActions.share}
        onClick={() => {
          setUrl(`${window.location.origin}/sets/${setId}`);
          setCopied(false);
          setDialog("share");
        }}
      >
        <Share2 size={20} />
      </button>
      <Menu label={t.setActions.more} button={<Ellipsis size={20} />} buttonClassName={ring}>
        {isOwner && (
          <Link href={`/sets/${setId}/edit`} className="menu-item">
            <Pencil size={18} /> {t.setActions.edit}
          </Link>
        )}
        {signedIn && (
          <button type="button" className="menu-item" disabled={copying} onClick={() => startCopy(() => copySet(setId))}>
            <CopyPlus size={18} /> {copying ? t.setActions.copying : t.setActions.makeCopy}
          </button>
        )}
        <Link href={`/sets/${setId}/print`} className="menu-item">
          <Printer size={18} /> {t.setActions.print}
        </Link>
        <button
          type="button"
          className="menu-item"
          onClick={() => {
            setCopied(false);
            setDialog("export");
          }}
        >
          <Download size={18} /> {t.setActions.export}
        </button>
        {isOwner && (
          <>
            <div className="my-1 h-px bg-line" />
            <button type="button" className="menu-item text-redpen" onClick={() => setDialog("delete")}>
              <Trash2 size={18} /> {t.setActions.delete}
            </button>
          </>
        )}
      </Menu>

      <Modal open={dialog === "share"} onClose={() => setDialog(null)} title={t.setActions.shareTitle}>
        {!isPublic && (
          <p className="mb-4 rounded-xl bg-page p-4 text-sm">
            {t.setActions.privateNote}
            {isOwner && (
              <>
                {" "}
                <Link href={`/sets/${setId}/edit`} className="font-semibold text-ink underline">
                  {t.setActions.makePublic}
                </Link>
              </>
            )}
          </p>
        )}
        <div className="flex gap-2">
          <input readOnly value={url} aria-label={t.setActions.link} className="field" onFocus={(e) => e.target.select()} />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false));
            }}
          >
            <Copy size={18} /> {copied ? t.common.copied : t.common.copy}
          </button>
        </div>
      </Modal>

      <Modal open={dialog === "export"} onClose={() => setDialog(null)} title={t.setActions.exportTitle}>
        <p className="text-sm text-muted">{t.setActions.exportHint}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">{t.sep.side}</span>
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
          <span className="font-semibold">{t.sep.card}</span>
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
        <textarea
          readOnly
          value={exported}
          aria-label={t.setActions.exportText}
          rows={8}
          className="field mt-5 font-mono text-sm"
          onFocus={(e) => e.target.select()}
        />
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            className="btn"
            onClick={() => navigator.clipboard.writeText(exported).then(() => setCopied(true), () => setCopied(false))}
          >
            <Copy size={18} /> {copied ? t.common.copied : t.setActions.copyText}
          </button>
        </div>
      </Modal>

      {signedIn && (
        <FolderPicker
          open={dialog === "folder"}
          onClose={() => setDialog(null)}
          title={t.setActions.addToFolder}
          options={folders.map((f) => ({ id: f.id, label: f.name, detail: t.common.sets(f.setCount) }))}
          selected={inFolders}
          toggle={(folderId, add) => setInFolder(folderId, setId, add)}
          empty={
            <div>
              <p className="mb-4 text-muted">{t.setActions.noFolders}</p>
              <NewFolderButton variant="button" />
            </div>
          }
        />
      )}

      {isOwner && (
        <Modal open={dialog === "delete"} onClose={() => setDialog(null)} title={t.setActions.deleteTitle}>
          <p className="text-muted">
            {t.setActions.deleteBody(title)}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn-soft" onClick={() => setDialog(null)}>
              {t.setActions.keep}
            </button>
            <button
              type="button"
              className="btn bg-redpen hover:bg-redpen"
              disabled={pending}
              onClick={() => startTransition(() => deleteSet(setId))}
            >
              {pending ? t.setActions.deleting : t.setActions.deleteForever}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
