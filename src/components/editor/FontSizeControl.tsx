import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import { useAtomValue, useSetAtom } from "jotai";
import { activeEditorNoteIdAtom } from "../../store/editor-atoms";
import { notesAtom, updateNoteAtom } from "../../store/note-atoms";
import { FONT_SIZE_PRESETS, parseFontSize } from "../../features/notes/font-size";
import { writingStyleAtom } from "../../store/writing-style-atoms";

export function FontSizeControl({ editor, bodySize }: { editor: Editor; bodySize: string }) {
  const t = useTranslation();
  const noteId = useAtomValue(activeEditorNoteIdAtom);
  const notes = useAtomValue(notesAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const setWritingStyle = useSetAtom(writingStyleAtom);
  const note = notes.find((note) => note.id === noteId);
  const [target, setTarget] = useState<"title" | "body">("body");
  const [defaultTitleSize, setDefaultTitleSize] = useState(30);
  const title = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const trackFocus = () => {
      const element = document.activeElement;
      if (element instanceof HTMLInputElement && element.dataset.noteTitleId === noteId) {
        title.current = element;
        setDefaultTitleSize(element.closest(".board-card") ? 16 : 30);
        setTarget("title");
      } else if (element && !editor.isDestroyed && editor.view.dom.contains(element)) {
        setTarget("body");
      }
    };
    trackFocus();
    document.addEventListener("focusin", trackFocus);
    return () => document.removeEventListener("focusin", trackFocus);
  }, [editor, noteId]);

  const titleSize = note?.titleFontSize ?? defaultTitleSize;
  const size = target === "title" ? titleSize : Number.parseFloat(bodySize);
  const commit = (value: string) => {
    const next = parseFontSize(value);
    if (next === null) return false;
    if (target === "title" && note) updateNote(note.id, { titleFontSize: next });
    else if (!editor.isDestroyed && editor.isEditable) {
      setWritingStyle((style) => ({ ...style, fontSize: `${next}px` }));
      editor.commands.setFontSize(`${next}px`);
    }
    return true;
  };
  const restoreFocus = () => {
    if (target === "title") title.current?.focus({ preventScroll: true });
    else if (!editor.isDestroyed) editor.commands.focus();
  };

  return (
    <select
      aria-label={t("Font size")}
      title={t(target === "title" ? "Title size" : "Font size")}
      value={size}
      onChange={(event) => {
        if (commit(event.currentTarget.value)) restoreFocus();
      }}
      className="h-8 w-20 cursor-pointer rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:border-primary"
    >
      {FONT_SIZE_PRESETS.map((size) => <option key={size} value={size}>{size} {t("px")}</option>)}
      {!FONT_SIZE_PRESETS.includes(size) && <option value={size}>{size} {t("px")}</option>}
    </select>
  );
}
