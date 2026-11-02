import { useTranslation } from "../../hooks/use-translation";
import type { Board } from "../../features/boards/types";
import type { Note } from "../../features/notes/types";
import type { EditingItem, ExplorerActions, ExplorerItem } from "../../features/explorer/types";
import { BoardItem } from "./BoardItem";
import { NoteItem } from "./NoteItem";

type ExplorerDocumentsProps = {
  boards: Board[];
  notes: Note[];
  level: number;
  selectedBoardId: string | null;
  selectedNoteId: string | null;
  editingItem: EditingItem | null;
  draggedItem: ExplorerItem | null;
  actions: ExplorerActions;
};

export function ExplorerDocuments({ boards, notes, level, selectedBoardId, selectedNoteId, editingItem, draggedItem, actions }: ExplorerDocumentsProps) {
  const t = useTranslation();
  const showLabels = boards.length > 0 && notes.length > 0;
  const labelStyle = { paddingLeft: level * 14 + 12 };

  return <>
    {showLabels && <div style={labelStyle} className="pt-3 pb-1 text-xs font-medium text-muted">{t("Boards")}</div>}
    {boards.map((board) => <BoardItem
      key={board.id}
      board={board}
      level={level}
      selected={board.id === selectedBoardId}
      editing={editingItem?.type === "board" && editingItem.id === board.id}
      dragging={draggedItem?.type === "board" && draggedItem.id === board.id}
      actions={actions}
    />)}
    {showLabels && <div style={labelStyle} className="pt-3 pb-1 text-xs font-medium text-muted">{t("Notes")}</div>}
    {notes.map((note) => <NoteItem
      key={note.id}
      note={note}
      level={level}
      selected={note.id === selectedNoteId}
      editing={editingItem?.type === "note" && editingItem.id === note.id}
      dragging={draggedItem?.type === "note" && draggedItem.id === note.id}
      actions={actions}
    />)}
  </>;
}
