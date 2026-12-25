import { useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import type { Note } from "../../features/notes/types";
import { useTranslation } from "../../hooks/use-translation";
import { DocumentPicker } from "../ui/DocumentPicker";

type BoardNoteSearchProps = {
  x: number;
  y: number;
  notes: Note[];
  onAdd: (id: string) => void;
  onClose: () => void;
};

const WIDTH = 288;
const HEIGHT = 324;

export function BoardNoteSearch({ x, y, notes, onAdd, onClose }: BoardNoteSearchProps) {
  const t = useTranslation();
  const panel = useRef<HTMLDivElement>(null);
  const recentNotes = useMemo(() => notes.toSorted((a, b) => b.updatedAt - a.updatedAt), [notes]);

  useEffect(() => {
    const outsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("pointerdown", outsideClick);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outsideClick);
      document.removeEventListener("keydown", escape, true);
    };
  }, [onClose]);

  return createPortal(
    <div ref={panel} role="dialog" aria-label={t("Existing note")} className="popup board-note-search"
      style={{ width: `min(${WIDTH}px, calc(100vw - 1rem))`, left: Math.max(8, Math.min(x, window.innerWidth - WIDTH - 8)), top: Math.max(8, Math.min(y, window.innerHeight - HEIGHT - 8)) }}
      onContextMenu={(event) => event.preventDefault()}>
      <DocumentPicker type="note" documents={recentNotes} label={t("Search existing notes")} emptyText="No notes yet." onChoose={onAdd} />
    </div>, document.body,
  );
}
