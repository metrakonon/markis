import type { Group } from "../../features/groups/types";
import type { Note } from "../../features/notes/types";
import type {
  EditingItem,
  ExplorerActions,
  ExplorerItem,
} from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";
import { NoteItem } from "./NoteItem";
import { BoardItem } from "./BoardItem";
import type { Board } from "../../features/boards/types";

type GroupItemProps = {
  group: Group;
  groups: Group[];
  notes: Note[];
  boards: Board[];
  selectedBoardId: string | null;
  level: number;
  selectedNoteId: string | null;
  workspaceGroupId: string | null;
  revealedGroupId: string | null;
  showWorkspacePin: boolean;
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
  workspaceGroupId,
  revealedGroupId,
  showWorkspacePin,
  expandedIds,
  editingItem,
  draggedItem,
  dropTargetId,
  actions,
}: GroupItemProps) {
  const expanded = expandedIds.includes(group.id);
  const editing = editingItem?.type === "group" && editingItem.id === group.id;
  const dragging = draggedItem?.type === "group" && draggedItem.id === group.id;
  const isDropTarget = dropTargetId === group.id;
  const isWorkspace = workspaceGroupId === group.id;
  const isRevealed = revealedGroupId === group.id;

  const childGroups = groups.filter((item) => item.parentGroupId === group.id);

  const childNotes = notes.filter((note) => note.parentGroupId === group.id);

  return (
    <div>
      <div
        data-explorer-group-id={group.id}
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
        style={{ paddingLeft: level * 14 + 8 }}
        className={`group flex min-w-0 items-center rounded-md transition-colors ${
          dragging
            ? "opacity-40"
            : isDropTarget
              ? "bg-primary/20 ring-1 ring-inset ring-primary"
              : isRevealed
                ? "bg-primary/15 ring-1 ring-inset ring-primary/40"
                : isWorkspace
                  ? "bg-primary/10"
                  : "hover:bg-surface-hover"
        } ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
      >
        <button
          type="button"
          onClick={() => actions.toggleGroup(group.id)}
          aria-expanded={expanded}
          aria-label={
            expanded ? `Collapse ${group.name}` : `Expand ${group.name}`
          }
          className="flex h-8 w-4 shrink-0 cursor-pointer items-center justify-center text-xs text-muted"
        >
          {expanded ? "⌄" : "›"}
        </button>

        <span
          className={`mr-2 shrink-0 ${
            isWorkspace ? "text-primary" : "text-muted"
          }`}
        >
          ▱
        </span>

        {editing ? (
          <div className="flex min-w-0 flex-1 py-1 pr-2">
            <InlineNameInput
              initialValue={group.name}
              onSave={actions.saveName}
              onCancel={actions.cancelName}
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => actions.toggleGroup(group.id)}
              onDoubleClick={() => actions.rename(group.id, "group")}
              onKeyDown={(event) => {
                if (event.key === "F2") {
                  event.preventDefault();
                  actions.rename(group.id, "group");
                }
              }}
              title={group.name}
              className={`min-w-0 flex-1 cursor-grab truncate py-2 text-left text-sm text-foreground active:cursor-grabbing ${
                isWorkspace ? "font-medium" : ""
              }`}
            >
              {group.name}
            </button>

            {showWorkspacePin &&
              (isWorkspace ? (
                <span
                  title="Current Workspace"
                  className="mr-2 shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                >
                  Current
                </span>
              ) : (
                <button
                  type="button"
                  title="Set as Workspace"
                  aria-label={`Set ${group.name} as Workspace`}
                  draggable={false}
                  onClick={(event) => {
                    event.stopPropagation();
                    actions.focusWorkspace(group.id);
                  }}
                  className="mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted opacity-0 transition-opacity hover:bg-background hover:text-primary focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M8 3h8" />
                    <path d="M9 3v6l-3 4v2h12v-2l-3-4V3" />
                    <path d="M12 15v6" />
                  </svg>
                </button>
              ))}
          </>
        )}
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
              workspaceGroupId={workspaceGroupId}
              revealedGroupId={revealedGroupId}
              showWorkspacePin={showWorkspacePin}
              expandedIds={expandedIds}
              editingItem={editingItem}
              draggedItem={draggedItem}
              dropTargetId={dropTargetId}
              actions={actions}
            />
          ))}

          {childNotes.map((note) => (
            <NoteItem
              key={note.id}
              note={note}
              level={level + 1}
              selected={note.id === selectedNoteId}
              editing={
                editingItem?.type === "note" && editingItem.id === note.id
              }
              dragging={
                draggedItem?.type === "note" && draggedItem.id === note.id
              }
              actions={actions}
            />
          ))}
          {boards.filter((board) => board.parentGroupId === group.id).map((board) => <BoardItem
            key={board.id}
            board={board}
            level={level + 1}
            selected={board.id === selectedBoardId}
            editing={editingItem?.type === "board" && editingItem.id === board.id}
            dragging={draggedItem?.type === "board" && draggedItem.id === board.id}
            actions={actions}
          />)}
        </div>
      )}
    </div>
  );
}
