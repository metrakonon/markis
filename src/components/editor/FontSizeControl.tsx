import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Editor } from "@tiptap/core";
import { useAtomValue, useSetAtom } from "jotai";
import { activeEditorNoteIdAtom } from "../../store/editor-atoms";
import { notesAtom, updateNoteAtom } from "../../store/note-atoms";
import { FONT_SIZE_PRESETS, parseFontSize } from "../../features/notes/font-size";
import { writingStyleAtom } from "../../store/writing-style-atoms";
import { ToolbarPopover } from "./ToolbarPopover";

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
  const sizes = FONT_SIZE_PRESETS.includes(size)
    ? FONT_SIZE_PRESETS
    : [...FONT_SIZE_PRESETS, size].sort((a, b) => a - b);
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

  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    let next: number | undefined;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    if (event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = options.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    options[next]?.focus({ preventScroll: true });
    options[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <ToolbarPopover
      label="Font size"
      title={target === "title" ? "Title size" : "Font size"}
      role="listbox"
      width={80}
      className="flex h-8 w-20 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-background px-2 text-xs text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
      trigger={
        <>
          <span>{size} {t("px")}</span>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3 w-3 shrink-0" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </>
      }
    >
      {(close) => (
        <div onKeyDown={navigate} className="max-h-64 overflow-y-auto">
          {sizes.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === size}
              tabIndex={-1}
              className={`block w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-xs hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${option === size ? "bg-primary/10 text-primary" : "text-foreground"}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (!commit(String(option))) return;
                close();
                restoreFocus();
              }}
            >
              {option} {t("px")}
            </button>
          ))}
        </div>
      )}
    </ToolbarPopover>
  );
}
