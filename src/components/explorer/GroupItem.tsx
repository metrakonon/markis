import type { Group } from "../../features/groups/types";
import type { Note } from "../../features/notes/types";
import type {
  EditingItem,
  ExplorerActions,
  ExplorerItem,
} from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";
import { NoteItem } from "./NoteItem";

type GroupItemProps = {
  group: Group;
  groups: Group[];
  notes: Note[];
  level: number;
  selectedNoteId: string | null;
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
  level,
  selectedNoteId,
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

  const childGroups = groups.filter((item) => item.parentGroupId === group.id);

  const childNotes = notes.filter((note) => note.parentGroupId === group.id);

  return (
    <div>
      <div
        draggable={!editing}
        onDragStart={(event) => {
          event.stopPropagation();
          actions.dragStart(event, { id: group.id, type: "group" });
        }}
        onDragEnd={actions.dragEnd}
        onDragOver={(event) => actions.dragOver(event, group.id)}
        onDragLeave={(event) => actions.dragLeave(event, group.id)}
        onDrop={(event) => actions.drop(event, group.id)}
        style={{ paddingLeft: level * 14 + 8 }}
        className={`group flex min-w-0 items-center rounded-md transition-colors ${
          dragging
            ? "opacity-40"
            : isDropTarget
              ? "bg-primary/20 ring-1 ring-inset ring-primary"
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

        <span className="mr-2 shrink-0 text-primary">▱</span>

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
              className="min-w-0 flex-1 cursor-grab truncate py-2 text-left text-sm text-foreground active:cursor-grabbing"
            >
              {group.name}
            </button>

            <div className="hidden shrink-0 items-center gap-1 pr-1 group-hover:flex group-focus-within:flex">
              <button
                type="button"
                title="New note"
                aria-label={`New note in ${group.name}`}
                onClick={() => actions.createNote(group.id)}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                +N
              </button>

              <button
                type="button"
                title="New subgroup"
                aria-label={`New subgroup in ${group.name}`}
                onClick={() => actions.createGroup(group.id)}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                +G
              </button>

              <button
                type="button"
                title="Rename group"
                aria-label={`Rename ${group.name}`}
                onClick={() => actions.rename(group.id, "group")}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                ⋯
              </button>

              <button
                type="button"
                title="Delete group"
                aria-label={`Delete ${group.name}`}
                onClick={() => actions.requestDeleteGroup(group.id)}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-red-500/10 hover:text-red-400"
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
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                </svg>
              </button>
            </div>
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
              level={level + 1}
              selectedNoteId={selectedNoteId}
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
        </div>
      )}
    </div>
  );
}
