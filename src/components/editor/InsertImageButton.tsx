import { useTranslation } from "../../hooks/use-translation";
import { trackImageImport } from "../../features/storage/image-imports";
import { isDesktopClosing } from "../../features/storage/desktop-close";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import type { SelectionBookmark, Transaction } from "@tiptap/pm/state";
import { closeHistory } from "@tiptap/pm/history";
import { saveImage, validateImage } from "../../features/images/images-db";
import { insertNoteImages } from "../../features/images/image-row-utils";

export function InsertImageButton({ editor, onPrepare }: { editor: Editor | null; onPrepare?: () => boolean }) {
  const t = useTranslation();
  const currentEditor = useRef(editor);
  const insertionEditor = useRef<Editor | null>(null);

  useLayoutEffect(() => {
    currentEditor.current = editor;
  }, [editor]);
  const input = useRef<HTMLInputElement>(null);
  const bookmark = useRef<SelectionBookmark | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editor) return;
    const mapSelection = ({ transaction }: { transaction: Transaction }) => {
      bookmark.current = bookmark.current?.map(transaction.mapping) ?? null;
    };

    editor.on("transaction", mapSelection);

    return () => {
      bookmark.current = null;
      editor.off("transaction", mapSelection);
    };
  }, [editor]);

  const insertImage = async (file: File) => {
    const editor = insertionEditor.current;
    if (!editor || editor.isDestroyed) return;
    setPending(true);
    setError("");

    try {
      await trackImageImport(async () => {
        await validateImage(file);
        if (editor.isDestroyed || currentEditor.current !== editor || !bookmark.current) return;

        const imageId = await saveImage(file);
        if (editor.isDestroyed || currentEditor.current !== editor || !bookmark.current) return;

        const selection = bookmark.current.resolve(editor.state.doc);
        const marks = editor.state.storedMarks ?? selection.$from.marks();

        const inserted = editor
          .chain()
          .command(({ tr }) => {
            closeHistory(tr);
            tr.setSelection(selection);
            return true;
          })
          .command(({ tr }) => insertNoteImages(tr, [editor.schema.nodes.noteImage.create({ imageId, alt: file.name })]))
          .command(({ tr }) => {
            tr.setStoredMarks(marks);
            return true;
          })
          .focus()
          .run();

        if (!inserted) throw new Error("Could not insert image.");

        editor.view.dispatch(closeHistory(editor.state.tr));
      });
    } catch (cause) {
      if (!editor.isDestroyed) {
        setError(cause instanceof Error ? cause.message : "Could not save image.");
      }
    } finally {
      if (!isDesktopClosing()) bookmark.current = null;
      if (!editor.isDestroyed) setPending(false);
    }
  };

  return (
    <div className="relative flex items-center">
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label={t("Choose image")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void insertImage(file);
        }}
      />
      <button
        type="button"
        aria-label={t("Insert image")}
        title={t("Insert image")}
        disabled={pending}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          const append = onPrepare?.();
          const target = currentEditor.current;
          if (!target || target.isDestroyed || !target.isEditable) return;
          if (append) target.commands.focus("end");
          insertionEditor.current = target;
          bookmark.current = target.state.selection.getBookmark();
          setError("");
          input.current?.click();
        }}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      </button>
      {error && (
        <div
          role="alert"
          className="absolute top-full right-0 z-50 mt-2 w-64 rounded-md border border-border bg-surface p-3 text-sm text-foreground shadow-md"
        >
          {t(error)}
        </div>
      )}
    </div>
  );
}
