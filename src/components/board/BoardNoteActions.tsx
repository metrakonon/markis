import { useTranslation } from "../../hooks/use-translation";
import type { PointerEvent } from "react";
import { BoardActionIcon } from "./BoardActionIcon";
import { TrashIcon } from "../ui/TrashIcon";
import { BackgroundColorButton } from "../appearance/BackgroundColorButton";

type BoardNoteActionsProps = {
  available: boolean;
  editing: boolean;
  color?: string;
  onColorChange: (color?: string) => void;
  onMove: (event: PointerEvent<HTMLButtonElement>) => void;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
};

export function BoardNoteActions({ available, editing, color, onColorChange, onMove, onOpen, onEdit, onRemove }: BoardNoteActionsProps) {
  const t = useTranslation();

  return (
    <>
      <button type="button" className="board-touch-move" aria-label={t("Move")} onPointerDown={onMove}>
        <BoardActionIcon><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></BoardActionIcon>
      </button>
      {available && <>
        <button type="button" aria-label={t("Open note")} title={t("Open note")} onClick={onOpen}>
          <BoardActionIcon><path d="M14 3h7v7M21 3l-10 10M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" /></BoardActionIcon>
        </button>
        {!editing && <button type="button" aria-label={t("Edit note")} title={t("Edit note")} onClick={onEdit}>
          <BoardActionIcon><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" /></BoardActionIcon>
        </button>}
        <BackgroundColorButton value={color} onChange={onColorChange} onReset={() => onColorChange(undefined)} />
      </>}
      <button type="button" className="board-note-remove" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
    </>
  );
}
