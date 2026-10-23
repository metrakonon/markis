import type { PointerEvent } from "react";
import type { Note } from "../../features/notes/types";
import type { NotePlacement } from "../../features/boards/types";
import { BoardNoteEditor, BoardNotePreview } from "./BoardNoteContent";
import { NoteDrawing } from "../editor/NoteDrawing";
import { noteDrawingHeight, noteDrawingStrokes } from "../../features/drawings/note-drawing-utils";
import { useBoardCardHeight } from "../../hooks/use-board-card-height";
import { TrashIcon } from "../ui/TrashIcon";

type BoardCardProps = {
  placement: NotePlacement;
  note?: Note;
  selected: boolean;
  editing: boolean;
  measuring: boolean;
  onEdit: () => void;
  onDone: () => void;
  onSelect: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: NotePlacement, resize?: boolean) => void;
  onChange: (placement: NotePlacement) => void;
};

export function BoardCard({ placement, note, selected, editing, measuring, onEdit, onDone, onSelect, onOpen, onRemove, onStart, onChange }: BoardCardProps) {
  const drawingExtent = noteDrawingHeight(noteDrawingStrokes(note?.richContent));
  const { card, content } = useBoardCardHeight(placement, editing, measuring, onChange, drawingExtent);
  return (
    <article
      ref={card}
      className={`board-card${selected ? " is-selected" : ""}${editing ? " is-editing" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height }}
      tabIndex={0}
      aria-label={note?.title || (note ? "Untitled" : "Note unavailable")}
      onFocus={onSelect}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        if (!editing) {
          event.currentTarget.focus({ preventScroll: true });
          onStart(event, placement);
        }
      }}
      onDoubleClick={(event) => {
        if (!note || editing || (event.target instanceof Element && event.target.closest("button"))) return;
        onEdit();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" && note) {
          event.preventDefault();
          onEdit();
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          onRemove();
        } else {
          const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
          const direction = directions[event.key];
          if (!direction) return;
          event.preventDefault();
          const step = event.shiftKey ? 20 : 5;
          onChange({ ...placement, x: placement.x + direction[0] * step, y: placement.y + direction[1] * step });
        }
      }}
    >
      <div
        className="board-card-content"
        data-board-editor={editing ? "true" : undefined}
      >
        <div ref={content} className="board-card-document">
          <div className="board-card-note">
            {!(editing && note) && <h2
              className="board-card-titlebar"
              style={{ textAlign: note?.titleAlignment ?? "center" }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                onSelect();
                onDone();
                event.currentTarget.closest<HTMLElement>(".board-card")?.focus({ preventScroll: true });
                onStart(event, placement);
              }}
              onDoubleClick={() => { if (note) onEdit(); }}
            >{note?.title || (note ? "Untitled" : "Note unavailable")}</h2>}
            {note ? (editing ? <BoardNoteEditor note={note} /> : <BoardNotePreview note={note} />) : <p>The original note was deleted.</p>}
          </div>
          {note && <NoteDrawing key={note.id} note={note} editable={editing} />}
        </div>
      </div>
      {selected && (
        <div className="board-card-actions" onPointerDown={(event) => event.stopPropagation()}>
          {note && <button type="button" onClick={onOpen}>Open note</button>}
          {note && <button type="button" onClick={editing ? onDone : onEdit}>{editing ? "Done" : "Edit"}</button>}
          {placement.autoHeight === false && <button type="button" onClick={() => onChange({ ...placement, autoHeight: true })}>Fit content</button>}
          <button type="button" aria-label="Remove from board" title="Remove from board" onClick={onRemove}><TrashIcon /></button>
        </div>
      )}
      {selected && (
        <button
          type="button"
          className="board-card-resize"
          aria-label="Resize card"
          title="Resize card"
          onPointerDown={(event) => onStart(event, placement, true)}
          onKeyDown={(event) => {
            const directions: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
            const direction = directions[event.key];
            if (!direction) return;
            event.preventDefault();
            event.stopPropagation();
            onChange({ ...placement, width: Math.max(200, placement.width + direction[0]), height: Math.max(88, placement.height + direction[1]), autoHeight: false });
          }}
        />
      )}
    </article>
  );
}
