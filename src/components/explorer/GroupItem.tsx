import { useTranslation } from "../../hooks/use-translation";
import type { Group } from "../../features/groups/types";
import type { Note } from "../../features/notes/types";
import type {
  EditingItem,
  ExplorerActions,
  ExplorerItem,
} from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";
import { ExplorerItemMenuButton } from "./ExplorerItemMenuButton";
import { DocumentIcon } from "../ui/DocumentIcon";
import { ExplorerDocuments } from "./ExplorerDocuments";
import type { Board } from "../../features/boards/types";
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
  draggedItem: ExplorerItem | null;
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
  draggedItem,
  dropTargetId,
  actions,
}: GroupItemProps) {
  const t = useTranslation();
  const [creationGroupId, setCreationGroupId] = useAtom(vaultCreationGroupIdAtom);
  const isCreationGroup = creationGroupId === group.id;
  const expanded = expandedIds.includes(group.id);
  const editing = editingItem?.type === "group" && editingItem.id === group.id;
  const dragging = draggedItem?.type === "group" && draggedItem.id === group.id;
  const isDropTarget = dropTargetId === group.id;
  const isRevealed = revealedGroupId === group.id;

  const childGroups = groups.filter((item) => item.parentGroupId === group.id);

  const childBoards = boards.filter((board) => board.parentGroupId === group.id);
  const childNotes = notes.filter((note) => note.parentGroupId === group.id);

  const selectAndToggle = () => {
    setCreationGroupId(group.id);
    actions.toggleGroup(group.id);
  };

  return (
    <div>
      <div
        data-explorer-group-id={group.id}
        data-delete-type="group"
        data-delete-id={group.id}
        draggable={!editing}
        onDragStart={(event) => {
          event.stopPropagation();
          actions.dragStart(event, { id: group.id, type: "group" });
        }}
        onDragEnd={actions.dragEnd}
        onDragOver={(event) => actions.dragOver(event, group.id)}
        onDragLeave={(event) => actions.dragLeave(event, group.id)}
        onDrop={(event) => actions.drop(event, group.id)}
        onContextMenu={(event) =>
          actions.openContextMenu(event, { id: group.id, type: "group" })
        }
        style={{ "--explorer-indent": `${level * 14 + 8}px` } as React.CSSProperties}
        className={`explorer-row group flex min-w-0 items-center rounded-md transition-colors ${
          dragging
            ? "opacity-40"
            : isDropTarget
              ? "bg-primary/20 ring-1 ring-inset ring-primary"
              : isCreationGroup || isRevealed
                ? "bg-primary/15 ring-1 ring-inset ring-primary/40"
                : "hover:bg-surface-hover"
        } ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
      >
        <button
          type="button"
          onClick={selectAndToggle}
          aria-expanded={expanded}
          aria-label={
            t(expanded ? "Collapse {name}" : "Expand {name}", { name: group.name })
          }
          className="flex h-8 w-4 shrink-0 cursor-pointer items-center justify-center text-xs text-muted"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`h-3 w-3${expanded ? " rotate-90" : ""}`} aria-hidden="true">
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>

        <DocumentIcon type="group" expanded={expanded} className="mr-2 h-4 w-4 shrink-0 text-muted" />

        {editing ? (
          <div className="flex min-w-0 flex-1 py-1 pr-2">
            <InlineNameInput
              initialValue={group.name}
              onSave={actions.saveName}
              onCancel={actions.cancelName}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={selectAndToggle}
            aria-pressed={isCreationGroup}
            onDoubleClick={() => actions.rename(group.id, "group")}
            onKeyDown={(event) => {
              if (event.key === "F2") {
                event.preventDefault();
                actions.rename(group.id, "group");
              }
            }}
            title={group.name}
            className="min-w-0 flex-1 cursor-grab truncate py-2 text-left text-sm text-foreground active:cursor-grabbing"
          >
            {group.name}
          </button>
        )}
      {!editing && <ExplorerItemMenuButton item={{ id: group.id, type: "group" }} onOpen={actions.openContextMenu} />}
      </div>

      {expanded && (
        <div>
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
              draggedItem={draggedItem}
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
            draggedItem={draggedItem}
            actions={actions}
          />
        </div>
      )}
    </div>
  );
}
