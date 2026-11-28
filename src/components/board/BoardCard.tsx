import { useTranslation } from "../../hooks/use-translation";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useCurrentEditor } from "@tiptap/react";
import type { Note } from "../../features/notes/types";
import type { NotePlacement } from "../../features/boards/types";
import { BoardNoteEditor, BoardNotePreview } from "./BoardNoteContent";
import { NoteDrawing } from "../editor/NoteDrawing";
import { noteDrawingHeight, noteDrawingStrokes } from "../../features/drawings/note-drawing-utils";
import { useBoardCardHeight } from "../../hooks/use-board-card-height";
import { changePlacement, type ResizeDirection } from "../../features/boards/board-utils";
import { BoardNoteActions } from "./BoardNoteActions";
import type { BoardNoteFocus } from "../../features/boards/note-focus";

type BoardCardProps = {
  placement: NotePlacement;
  note?: Note;
  selected: boolean;
  editing: boolean;
  measuring: boolean;
  zoom: number;
  onEdit: () => void;
  onDone: () => void;
  onSelect: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: NotePlacement, resize?: boolean | ResizeDirection) => void;
  onChange: (placement: NotePlacement) => void;
};

export function BoardCard({ placement, note, selected, editing, measuring, zoom, onEdit, onDone, onSelect, onOpen, onRemove, onStart, onChange }: BoardCardProps) {
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const bodyClick = useRef<{ x: number; y: number } | null>(null);
  const [initialFocus, setInitialFocus] = useState<BoardNoteFocus | null>(null);
  const startEditing = (target: BoardNoteFocus | null = null) => {
    setInitialFocus(target);
    onEdit();
  };
  const drawingExtent = noteDrawingHeight(noteDrawingStrokes(note?.richContent));
  const { card, content } = useBoardCardHeight(placement, editing, measuring, onChange, drawingExtent);
  return (
    <article
      ref={card}
      className={`board-card${selected ? " is-selected" : ""}${editing ? " is-editing" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, "--board-control-scale": 1 / zoom, "--board-note-title-size": `${note?.titleFontSize ?? 16}px` } as CSSProperties}
      tabIndex={0}
      aria-label={note?.title || t(note ? "Untitled" : "Note unavailable")}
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
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        event.stopPropagation();
        startEditing(event.target instanceof Element && event.target.closest(".board-card-titlebar")
          ? { type: "title" }
          : { type: "body", x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" && note) {
          event.preventDefault();
          startEditing();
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
        onPointerDown={(event) => {
          bodyClick.current = null;
          if (!editing || !editor || editor.isDestroyed || !editor.isEditable || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          if (!(event.target instanceof Element) || event.target.closest("input, textarea, select, button, a, [contenteditable], svg")) return;
          if (editor.view.dom.contains(event.target)) return;
          bodyClick.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          if (bodyClick.current && Math.hypot(event.clientX - bodyClick.current.x, event.clientY - bodyClick.current.y) > 5) bodyClick.current = null;
        }}
        onPointerCancel={() => { bodyClick.current = null; }}
        onClick={(event) => {
          const start = bodyClick.current;
          bodyClick.current = null;
          if (!start || !editing || !editor || editor.isDestroyed || !editor.isEditable || event.defaultPrevented || event.detail !== 1 || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          if (!(event.target instanceof Element) || event.target.closest("input, textarea, select, button, a, [contenteditable], svg")) return;
          if (editor.view.dom.contains(event.target) || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
          event.preventDefault();
          editor.commands.focus("end", { scrollIntoView: false });
        }}
      >
        <div ref={content} className="board-card-document">
          <div className="board-card-note">
            {!(editing && note) && <h2
              className="board-card-titlebar"
              style={{ textAlign: note?.titleAlignment }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                onSelect();
                onDone();
                event.currentTarget.closest<HTMLElement>(".board-card")?.focus({ preventScroll: true });
                onStart(event, placement);
              }}
            >{note?.title || t(note ? "Untitled" : "Note unavailable")}</h2>}
            {note ? (editing ? <BoardNoteEditor note={note} initialFocus={initialFocus} /> : <BoardNotePreview note={note} />) : <p>{t("The original note was deleted.")}</p>}
          </div>
          {note && <NoteDrawing key={note.id} note={note} editable={editing} />}
        </div>
      </div>
      {selected && <BoardNoteActions
        available={!!note}
        editing={editing}
        onMove={(event) => onStart(event, placement)}
        onOpen={onOpen}
        onEdit={editing ? onDone : () => startEditing()}
        onRemove={onRemove}
      />}
      {selected && (["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          className={`board-note-resize board-note-resize-${direction}`}
          aria-label={t("Resize note {direction}", { direction: t({ n: "top", ne: "top right", e: "right", se: "bottom right", s: "bottom", sw: "bottom left", w: "left", nw: "top left" }[direction]) })}
          onPointerDown={(event) => onStart(event, placement, direction)}
          onDoubleClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
            const delta = directions[event.key];
            if (!delta) return;
            event.preventDefault();
            event.stopPropagation();
            const step = event.shiftKey ? 20 : 5;
            onChange(changePlacement(placement, delta[0] * step, delta[1] * step, 1, direction));
          }}
        />
      ))}
    </article>
  );
}
