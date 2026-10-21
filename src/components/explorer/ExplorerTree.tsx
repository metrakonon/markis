import { useExplorer } from "../../hooks/use-explorer";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { GroupItem } from "./GroupItem";
import { NoteItem } from "./NoteItem";

export function ExplorerTree() {
  const {
    groups,
    notes,
    selectedNoteId,
    expandedIds,
    editingItem,
    draggedItem,
    dropTargetId,
    rootHighlighted,
    groupToDelete,
    actions,
    confirmDeleteGroup,
    cancelDeleteGroup,
  } = useExplorer();

  const rootGroups = groups.filter((group) => group.parentGroupId === null);

  const rootNotes = notes.filter((note) => !note.parentGroupId);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        onDragOver={(event) => actions.dragOver(event, null)}
        onDragLeave={(event) => actions.dragLeave(event, null)}
        onDrop={(event) => actions.drop(event, null)}
        className={`flex shrink-0 items-center justify-between gap-2 px-4 py-3 ${
          rootHighlighted ? "bg-primary/20 ring-1 ring-inset ring-primary" : ""
        }`}
      >
        <span className="text-xs font-medium text-muted">MY LIBRARY</span>

        <button
          type="button"
          onClick={() => actions.createGroup(null)}
          title="New group"
          className="cursor-pointer rounded-md px-2 py-1 text-sm text-muted hover:bg-surface-hover hover:text-foreground"
        >
          + Group
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {rootGroups.map((group) => (
          <GroupItem
            key={group.id}
            group={group}
            groups={groups}
            notes={notes}
            level={0}
            selectedNoteId={selectedNoteId}
            expandedIds={expandedIds}
            editingItem={editingItem}
            draggedItem={draggedItem}
            dropTargetId={dropTargetId}
            actions={actions}
          />
        ))}

        {rootNotes.map((note) => (
          <NoteItem
            key={note.id}
            note={note}
            level={0}
            selected={note.id === selectedNoteId}
            editing={editingItem?.type === "note" && editingItem.id === note.id}
            dragging={
              draggedItem?.type === "note" && draggedItem.id === note.id
            }
            actions={actions}
          />
        ))}

        {rootGroups.length === 0 && rootNotes.length === 0 && (
          <div className="px-3 py-3 text-xs text-muted">#notehere</div>
        )}

        <div
          onDragOver={(event) => actions.dragOver(event, null)}
          onDragLeave={(event) => actions.dragLeave(event, null)}
          onDrop={(event) => actions.drop(event, null)}
          className={`mt-2 min-h-12 rounded-md ${
            rootHighlighted ? "bg-primary/10" : ""
          }`}
        />
      </div>

      {groupToDelete && (
        <ConfirmDialog
          title="Delete group?"
          description={`Delete "${groupToDelete.name}" and everything inside it, including nested groups and notes? This action cannot be undone.`}
          confirmLabel="Delete group"
          onConfirm={confirmDeleteGroup}
          onCancel={cancelDeleteGroup}
        />
      )}
    </div>
  );
}
