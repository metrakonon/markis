import type { Group } from "../../features/groups/types";
import type { Note } from "../../features/notes/types";
import type {
  EditingItem,
  ExplorerActions,
  ExplorerItem,
} from "../../features/explorer/types";
import { ExplorerRow } from "./ExplorerRow";
import { ExplorerDocuments } from "./ExplorerDocuments";
import { includesItem } from "../../features/explorer/tree-utils";
import type { Board } from "../../features/boards/types";
import type { CSSProperties } from "react";
import { useAtom } from "jotai";
import { vaultCreationGroupIdAtom } from "../../store/group-atoms";

type GroupItemProps = {
  group: Group;
  groups: Group[];
  notes: Note[];
  boards: Board[];
  selectedBoardId: string | null;
  level: number;
  selectedNoteId: string | null;
  revealedGroupId: string | null;
  expandedIds: string[];
  editingItem: EditingItem | null;
  draggedItems: ExplorerItem[];
  selection: ExplorerItem[];
  dropTargetId: string | null;
  actions: ExplorerActions;
};

export function GroupItem({
  group,
  groups,
  notes,
  boards,
  selectedBoardId,
  level,
  selectedNoteId,
  revealedGroupId,
  expandedIds,
  editingItem,
  draggedItems,
  selection,
  dropTargetId,
  actions,
}: GroupItemProps) {
  const [creationGroupId, setCreationGroupId] = useAtom(vaultCreationGroupIdAtom);
  const item: ExplorerItem = { id: group.id, type: "group" };
  const expanded = expandedIds.includes(group.id);

  const childGroups = groups.filter((item) => item.parentGroupId === group.id);

  const childBoards = boards.filter((board) => board.parentGroupId === group.id);
  const childNotes = notes.filter((note) => note.parentGroupId === group.id);

  const selectAndToggle = () => {
    setCreationGroupId(group.id);
    actions.toggleGroup(group.id);
  };

  return (
    <div>
      <ExplorerRow
        item={item}
        title={group.name}
        placeholder="Untitled Group"
        level={level}
        expanded={expanded}
        creationTarget={creationGroupId === group.id}
        dropTarget={dropTargetId === group.id}
        revealed={revealedGroupId === group.id}
        selected={includesItem(selection, item)}
        editing={editingItem !== null && includesItem([editingItem], item)}
        dragging={includesItem(draggedItems, item)}
        actions={actions}
        onOpen={selectAndToggle}
      />

      {expanded && (
        <div className="explorer-children" style={{ "--explorer-guide": `${level * 14 + 14}px` } as CSSProperties}
          onDragOver={(event) => actions.dragOver(event, group.id)}
          onDragLeave={(event) => actions.dragLeave(event, group.id)}
          onDrop={(event) => actions.drop(event, group.id)}>
          {childGroups.map((child) => (
            <GroupItem
              key={child.id}
              group={child}
              groups={groups}
              notes={notes}
              boards={boards}
              selectedBoardId={selectedBoardId}
              level={level + 1}
              selectedNoteId={selectedNoteId}
              revealedGroupId={revealedGroupId}
              expandedIds={expandedIds}
              editingItem={editingItem}
              draggedItems={draggedItems}
              selection={selection}
              dropTargetId={dropTargetId}
              actions={actions}
            />
          ))}

          <ExplorerDocuments
            boards={childBoards}
            notes={childNotes}
            level={level + 1}
            selectedBoardId={selectedBoardId}
            selectedNoteId={selectedNoteId}
            editingItem={editingItem}
            draggedItems={draggedItems}
            selection={selection}
            actions={actions}
          />
        </div>
      )}
    </div>
  );
}
