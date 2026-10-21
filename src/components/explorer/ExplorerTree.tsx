import { useEffect, useRef, useState } from "react";
import type { DragEvent, KeyboardEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { Group } from "../../features/groups/types";
import type { Note } from "../../features/notes/types";
import {
  groupsAtom,
  expandedGroupIdsAtom,
  createGroupAtom,
  renameGroupAtom,
  removeEmptyGroupAtom,
  moveGroupAtom,
  toggleGroupAtom,
} from "../../store/group-atoms";
import {
  notesAtom,
  selectedNoteIdAtom,
  createNoteAtom,
  updateNoteAtom,
  moveNoteAtom,
  deleteNoteAtom,
} from "../../store/note-atoms";

type ItemType = "note" | "group";

type EditingItem = {
  id: string;
  type: ItemType;
  isNew: boolean;
};

type DraggedItem = {
  id: string;
  type: ItemType;
};

type InlineNameInputProps = {
  initialValue: string;
  onSave: (value: string) => void;
  onCancel: () => void;
};

function InlineNameInput({
  initialValue,
  onSave,
  onCancel,
}: InlineNameInputProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const save = () => {
    if (finishedRef.current) return;

    finishedRef.current = true;
    onSave(value.trim());
  };

  const cancel = () => {
    if (finishedRef.current) return;

    finishedRef.current = true;
    onCancel();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={save}
      onClick={(event) => event.stopPropagation()}
      className="min-w-0 flex-1 rounded-sm border border-primary bg-background px-1 py-0.5 text-sm text-foreground outline-none"
    />
  );
}

type ExplorerActions = {
  onSelectNote: (id: string) => void;
  onCreateNote: (parentId: string) => void;
  onCreateGroup: (parentId: string) => void;
  onRename: (id: string, type: ItemType) => void;
  onSaveName: (name: string) => void;
  onCancelName: () => void;
  onToggleGroup: (id: string) => void;
  onDragStart: (event: DragEvent<HTMLDivElement>, item: DraggedItem) => void;
  onDragEnd: () => void;
  onDragOver: (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => void;
  onDragLeave: (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => void;
  onDrop: (event: DragEvent<HTMLDivElement>, targetId: string | null) => void;
};

type NoteItemProps = {
  note: Note;
  level: number;
  selected: boolean;
  editing: boolean;
  dragging: boolean;
  actions: ExplorerActions;
};

function NoteItem({
  note,
  level,
  selected,
  editing,
  dragging,
  actions,
}: NoteItemProps) {
  return (
    <div
      draggable={!editing}
      onDragStart={(event) =>
        actions.onDragStart(event, { id: note.id, type: "note" })
      }
      onDragEnd={actions.onDragEnd}
      style={{ paddingLeft: level * 14 + 8 }}
      className={`flex min-w-0 items-center rounded-md ${
        dragging
          ? "opacity-40"
          : selected
            ? "bg-surface-hover"
            : "hover:bg-surface-hover"
      } ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      <span className="w-4 shrink-0 text-center text-xs text-muted">▤</span>

      {editing ? (
        <div className="flex min-w-0 flex-1 py-1 pr-2">
          <InlineNameInput
            initialValue={note.title}
            onSave={actions.onSaveName}
            onCancel={actions.onCancelName}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => actions.onSelectNote(note.id)}
          onDoubleClick={() => actions.onRename(note.id, "note")}
          onKeyDown={(event) => {
            if (event.key === "F2") {
              event.preventDefault();
              actions.onRename(note.id, "note");
            }
          }}
          title={note.title || "Untitled Note"}
          className={`min-w-0 flex-1 cursor-grab truncate px-2 py-2 text-left text-sm active:cursor-grabbing ${
            selected ? "text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {note.title.trim() || "Untitled Note"}
        </button>
      )}
    </div>
  );
}

type GroupItemProps = {
  group: Group;
  groups: Group[];
  notes: Note[];
  level: number;
  selectedNoteId: string | null;
  expandedIds: string[];
  editingItem: EditingItem | null;
  draggedItem: DraggedItem | null;
  dropTargetId: string | null;
  actions: ExplorerActions;
};

function GroupItem({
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
          actions.onDragStart(event, { id: group.id, type: "group" });
        }}
        onDragEnd={actions.onDragEnd}
        onDragOver={(event) => actions.onDragOver(event, group.id)}
        onDragLeave={(event) => actions.onDragLeave(event, group.id)}
        onDrop={(event) => actions.onDrop(event, group.id)}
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
          onClick={() => actions.onToggleGroup(group.id)}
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
              onSave={actions.onSaveName}
              onCancel={actions.onCancelName}
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => actions.onToggleGroup(group.id)}
              onDoubleClick={() => actions.onRename(group.id, "group")}
              onKeyDown={(event) => {
                if (event.key === "F2") {
                  event.preventDefault();
                  actions.onRename(group.id, "group");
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
                onClick={() => actions.onCreateNote(group.id)}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                +N
              </button>

              <button
                type="button"
                title="New subgroup"
                aria-label={`New subgroup in ${group.name}`}
                onClick={() => actions.onCreateGroup(group.id)}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                +G
              </button>

              <button
                type="button"
                title="Rename group"
                aria-label={`Rename ${group.name}`}
                onClick={() => actions.onRename(group.id, "group")}
                className="cursor-pointer rounded px-1.5 py-1 text-xs text-muted hover:bg-background hover:text-foreground"
              >
                ⋯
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

export function ExplorerTree() {
  const groups = useAtomValue(groupsAtom);
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const expandedIds = useAtomValue(expandedGroupIdsAtom);

  const selectNote = useSetAtom(selectedNoteIdAtom);
  const createNote = useSetAtom(createNoteAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const moveNote = useSetAtom(moveNoteAtom);
  const deleteNote = useSetAtom(deleteNoteAtom);

  const createGroup = useSetAtom(createGroupAtom);
  const renameGroup = useSetAtom(renameGroupAtom);
  const removeEmptyGroup = useSetAtom(removeEmptyGroupAtom);
  const moveGroup = useSetAtom(moveGroupAtom);
  const toggleGroup = useSetAtom(toggleGroupAtom);

  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [draggedItem, setDraggedItem] = useState<DraggedItem | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootHighlighted, setRootHighlighted] = useState(false);

  const isValidDestination = (item: DraggedItem, targetId: string | null) => {
    if (item.type === "note") {
      return targetId === null || groups.some((group) => group.id === targetId);
    }

    if (item.id === targetId) return false;

    const movingGroup = groups.find((group) => group.id === item.id);

    if (!movingGroup || movingGroup.parentGroupId === targetId) {
      return false;
    }

    let currentId = targetId;
    const visited = new Set<string>();

    while (currentId !== null) {
      if (currentId === item.id || visited.has(currentId)) {
        return false;
      }

      visited.add(currentId);

      const parent = groups.find((group) => group.id === currentId);

      if (!parent) return false;

      currentId = parent.parentGroupId;
    }

    return true;
  };

  const handleCreateGroup = (parentId: string | null) => {
    const id = createGroup(parentId);

    if (!id) return;

    setEditingItem({ id, type: "group", isNew: true });
  };

  const handleCreateNote = (parentId: string) => {
    const id = createNote(parentId);

    if (!id) return;

    setEditingItem({ id, type: "note", isNew: true });
  };

  const handleRename = (id: string, type: ItemType) => {
    setEditingItem({ id, type, isNew: false });
  };

  const handleSaveName = (name: string) => {
    if (!editingItem) return;

    if (editingItem.type === "group") {
      const group = groups.find((item) => item.id === editingItem.id);

      if (group) renameGroup(group.id, name || group.name);
    } else {
      const note = notes.find((item) => item.id === editingItem.id);

      if (note) {
        updateNote(note.id, { title: name || "Untitled Note" });
      }
    }

    setEditingItem(null);
  };

  const handleCancelName = () => {
    if (!editingItem) return;

    if (editingItem.isNew) {
      if (editingItem.type === "group") {
        removeEmptyGroup(editingItem.id);
      } else {
        deleteNote(editingItem.id);
      }
    }

    setEditingItem(null);
  };

  const handleDragStart = (
    event: DragEvent<HTMLDivElement>,
    item: DraggedItem,
  ) => {
    if (editingItem) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);

    setDraggedItem(item);
    setDropTargetId(null);
    setRootHighlighted(false);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDropTargetId(null);
    setRootHighlighted(false);
  };

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    if (!draggedItem) return;

    event.stopPropagation();

    if (!isValidDestination(draggedItem, targetId)) {
      event.dataTransfer.dropEffect = "none";
      setDropTargetId(null);
      setRootHighlighted(false);
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    if (targetId === null) {
      setRootHighlighted(true);
      setDropTargetId(null);
    } else {
      setDropTargetId((current) => (current === targetId ? current : targetId));
      setRootHighlighted(false);
    }
  };

  const handleDragLeave = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    event.stopPropagation();

    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }

    if (targetId === null) {
      setRootHighlighted(false);
    } else {
      setDropTargetId((current) => (current === targetId ? null : current));
    }
  };

  const handleDrop = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (draggedItem && isValidDestination(draggedItem, targetId)) {
      if (draggedItem.type === "note") {
        moveNote(draggedItem.id, targetId);
      } else {
        moveGroup(draggedItem.id, targetId);
      }
    }

    handleDragEnd();
  };

  const actions: ExplorerActions = {
    onSelectNote: selectNote,
    onCreateNote: handleCreateNote,
    onCreateGroup: handleCreateGroup,
    onRename: handleRename,
    onSaveName: handleSaveName,
    onCancelName: handleCancelName,
    onToggleGroup: toggleGroup,
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd,
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  };

  const rootGroups = groups.filter((group) => group.parentGroupId === null);

  const rootNotes = notes.filter((note) => !note.parentGroupId);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        onDragOver={(event) => handleDragOver(event, null)}
        onDragLeave={(event) => handleDragLeave(event, null)}
        onDrop={(event) => handleDrop(event, null)}
        className={`flex shrink-0 items-center justify-between gap-2 px-4 py-3 ${
          rootHighlighted ? "bg-primary/20 ring-1 ring-inset ring-primary" : ""
        }`}
      >
        <span className="text-xs font-medium text-muted">MY LIBRARY</span>

        <button
          type="button"
          onClick={() => handleCreateGroup(null)}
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
          onDragOver={(event) => handleDragOver(event, null)}
          onDragLeave={(event) => handleDragLeave(event, null)}
          onDrop={(event) => handleDrop(event, null)}
          className={`mt-2 min-h-12 rounded-md ${
            rootHighlighted ? "bg-primary/10" : ""
          }`}
        />
      </div>
    </div>
  );
}
