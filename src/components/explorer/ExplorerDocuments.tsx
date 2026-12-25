import { useTranslation } from "../../hooks/use-translation";
import type { Board } from "../../features/boards/types";
import type { Note } from "../../features/notes/types";
import type { EditingItem, ExplorerActions, ExplorerItem } from "../../features/explorer/types";
import { includesItem } from "../../features/explorer/tree-utils";
import { ExplorerRow } from "./ExplorerRow";

type ExplorerDocumentsProps = {
  boards: Board[];
  notes: Note[];
  level: number;
  selectedBoardId: string | null;
  selectedNoteId: string | null;
  editingItem: EditingItem | null;
  draggedItems: ExplorerItem[];
  selection: ExplorerItem[];
  actions: ExplorerActions;
};

export function ExplorerDocuments({ boards, notes, level, selectedBoardId, selectedNoteId, editingItem, draggedItems, selection, actions }: ExplorerDocumentsProps) {
  const t = useTranslation();
  const showLabels = boards.length > 0 && notes.length > 0;
  const labelStyle = { paddingLeft: level * 14 + 24 };

  return <>
    {showLabels && <div style={labelStyle} className="explorer-section-label">{t("Boards")}</div>}
    {boards.map((board) => {
      const item: ExplorerItem = { id: board.id, type: "board" };
      return <ExplorerRow
        key={board.id}
        item={item}
        title={board.title}
        placeholder="Untitled Board"
        level={level}
        open={board.id === selectedBoardId}
        selected={includesItem(selection, item)}
        editing={editingItem !== null && includesItem([editingItem], item)}
        dragging={includesItem(draggedItems, item)}
        actions={actions}
        onOpen={() => actions.selectBoard(board.id)}
      />;
    })}
    {showLabels && <div style={labelStyle} className="explorer-section-label">{t("Notes")}</div>}
    {notes.map((note) => {
      const item: ExplorerItem = { id: note.id, type: "note" };
      return <ExplorerRow
        key={note.id}
        item={item}
        title={note.title}
        placeholder="Untitled Note"
        level={level}
        open={note.id === selectedNoteId}
        selected={includesItem(selection, item)}
        editing={editingItem !== null && includesItem([editingItem], item)}
        dragging={includesItem(draggedItems, item)}
        actions={actions}
        onOpen={() => actions.selectNote(note.id)}
      />;
    })}
  </>;
}
