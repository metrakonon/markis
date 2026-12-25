import { useTranslation } from "../../hooks/use-translation";
import { useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import { useCurrentEditor } from "@tiptap/react";
import { useSetAtom } from "jotai";
import { updateNoteAtom } from "../../store/note-atoms";
import type { Note } from "../../features/notes/types";
import type { NotePlacement } from "../../features/boards/types";
import { BoardNoteEditor, BoardNotePreview } from "./BoardNoteContent";
import { useBoardCardHeight } from "../../hooks/use-board-card-height";
import { BoardResize } from "./BoardResize";
import type { ResizeDirection } from "../../features/boards/board-utils";
import { useBoardRename } from "../../hooks/use-board-rename";
import { BoardHeading } from "./BoardHeading";
import { BoardNoteActions } from "./BoardNoteActions";
import { contrastingThemeStyle, tintedObjectStyle } from "../../themes/apply-theme";

type BoardCardProps = {
  placement: NotePlacement;
  note?: Note;
  connectionPorts: ReactNode;
  selected: boolean;
  highlighted: boolean;
  editing: boolean;
  measuring: boolean;
  zoom: number;
  onEdit: () => void;
  onSelect: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onLeaveGroup?: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: NotePlacement, resize?: ResizeDirection) => void;
  onChange: (placement: NotePlacement) => void;
};

export function BoardCard({ connectionPorts, placement, note, selected, highlighted, editing, measuring, zoom, onEdit, onSelect, onOpen, onRemove, onLeaveGroup, onStart, onChange }: BoardCardProps) {
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const updateNote = useSetAtom(updateNoteAtom);
  const rename = useBoardRename();
  const bodyClick = useRef<{ x: number; y: number } | null>(null);
  const { card, content } = useBoardCardHeight(placement, editing, measuring, onChange);
  return (
    <article
      data-board-placement={placement.id}
      ref={card}
      className={`board-card${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}${editing ? " is-editing" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, ...tintedObjectStyle(placement.color), "--board-control-scale": 1 / zoom } as CSSProperties}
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
        if (!note || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        if (rename.startFromLabel(event)) return;
        if (editing || (event.target instanceof Element && event.target.closest("button"))) return;
        event.preventDefault();
        event.stopPropagation();
        onEdit();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" && note) {
          event.preventDefault();
          onEdit();
        } else if (event.key === "F2" && note) {
          event.preventDefault();
          rename.start();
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
      <BoardHeading
        title={note?.title ?? ""}
        label={t("Title")}
        placeholder={t(note ? "Untitled Note" : "Note unavailable")}
        controlsLabel={t("Note controls")}
        selected={selected}
        renaming={rename.renaming}
        onRename={(title) => { if (note) updateNote(note.id, { title }); }}
        onRenameEnd={rename.end}
        onLeaveGroup={onLeaveGroup}
      >
        <BoardNoteActions
          available={!!note}
          editing={editing}
          color={placement.color}
          onColorChange={(color) => onChange({ ...placement, color })}
          onMove={(event) => onStart(event, placement)}
          onOpen={onOpen}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      </BoardHeading>
      <div
        className="board-card-content"
        style={placement.color ? contrastingThemeStyle(placement.color) : undefined}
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
            {note ? (editing ? <BoardNoteEditor /> : <BoardNotePreview note={note} />) : <p>{t("The original note was deleted.")}</p>}
          </div>
        </div>
      </div>
      <BoardResize placement={placement} onStart={onStart} onChange={onChange} />
      {connectionPorts}
    </article>
  );
}
