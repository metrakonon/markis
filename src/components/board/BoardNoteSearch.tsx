import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Note } from "../../features/notes/types";
import type { Group } from "../../features/groups/types";
import { getGroupPath } from "../../features/search/search-utils";
import { findBoardNotes, NOTE_RESULT_HEIGHT, noteResultWindow } from "../../features/boards/note-picker-utils";

type BoardNoteSearchProps = {
  x: number;
  y: number;
  notes: Note[];
  groups: Group[];
  compact: boolean;
  onAdd: (id: string) => void;
  onClose: () => void;
};

export function BoardNoteSearch({ x, y, notes, groups, compact, onAdd, onClose }: BoardNoteSearchProps) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const matches = useMemo(() => findBoardNotes(notes, query), [notes, query]);
  const resultWindow = noteResultWindow(matches.total, scrollTop);
  const rows = matches.notes.slice(resultWindow.start, resultWindow.end);
  const resultsHeight = Math.min(compact ? 192 : 240, matches.total * NOTE_RESULT_HEIGHT);
  const width = compact ? 240 : 280;
  const height = Math.max(80, resultsHeight + 56);

  useEffect(() => {
    input.current?.focus();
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
    <div
      ref={panel}
      role="dialog"
      aria-label="Existing note"
      className="board-note-search"
      style={{ width: `min(${width}px, calc(100vw - 1rem))`, left: Math.max(8, Math.min(x, window.innerWidth - width - 8)), top: Math.max(8, Math.min(y, window.innerHeight - height - 8)) }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="board-note-search-input">
        <input ref={input} aria-label="Search existing notes" placeholder="Search..." value={query} onChange={(event) => {
          setQuery(event.target.value);
          setScrollTop(0);
          if (results.current) results.current.scrollTop = 0;
        }} />
        <button type="button" aria-label="Close note search" onClick={onClose}>×</button>
      </div>
      <div ref={results} className="board-note-results" style={{ height: resultsHeight || undefined }} onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}>
        <div style={{ paddingTop: resultWindow.paddingTop, paddingBottom: resultWindow.paddingBottom }}>
        {rows.map((note) => <button type="button" key={note.id} onClick={() => onAdd(note.id)}>
          <span>{note.title || "Untitled"}</span>
          <span className="board-note-path">{["Vault", ...getGroupPath(note.parentGroupId ?? null, groups).map((group) => group.name)].join(" / ")}</span>
        </button>)}
        </div>
        {!matches.notes.length && <p>{notes.length ? "No matches." : "No notes yet."}</p>}
      </div>
    </div>, document.body,
  );
}
