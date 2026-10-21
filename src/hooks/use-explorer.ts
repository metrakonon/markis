import { useState } from "react";
import type { DragEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import {
  groupsAtom,
  expandedGroupIdsAtom,
  createGroupAtom,
  renameGroupAtom,
  removeEmptyGroupAtom,
  moveGroupAtom,
  deleteGroupTreeAtom,
  toggleGroupAtom,
} from "../store/group-atoms";
import {
  notesAtom,
  selectedNoteIdAtom,
  createNoteAtom,
  updateNoteAtom,
  moveNoteAtom,
  deleteNoteAtom,
} from "../store/note-atoms";
import type {
  EditingItem,
  ExplorerActions,
  ExplorerItem,
  ExplorerItemType,
} from "../features/explorer/types";
import { isValidDropDestination } from "../features/explorer/tree-utils";

export function useExplorer() {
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
  const deleteGroupTree = useSetAtom(deleteGroupTreeAtom);
  const toggleGroup = useSetAtom(toggleGroupAtom);

  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [draggedItem, setDraggedItem] = useState<ExplorerItem | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootHighlighted, setRootHighlighted] = useState(false);
  const [groupToDeleteId, setGroupToDeleteId] = useState<string | null>(null);

  const groupToDelete =
    groups.find((group) => group.id === groupToDeleteId) ?? null;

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

  const handleRename = (id: string, type: ExplorerItemType) => {
    setEditingItem({ id, type, isNew: false });
  };

  const handleSaveName = (name: string) => {
    if (!editingItem) return;

    if (editingItem.type === "group") {
      const group = groups.find((item) => item.id === editingItem.id);

      if (group) {
        renameGroup(group.id, name || group.name);
      }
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
    item: ExplorerItem,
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

    if (!isValidDropDestination(draggedItem, targetId, groups)) {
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

    if (draggedItem && isValidDropDestination(draggedItem, targetId, groups)) {
      if (draggedItem.type === "note") {
        moveNote(draggedItem.id, targetId);
      } else {
        moveGroup(draggedItem.id, targetId);
      }
    }

    handleDragEnd();
  };

  const handleConfirmDeleteGroup = () => {
    if (!groupToDeleteId) return;

    deleteGroupTree(groupToDeleteId);
    setGroupToDeleteId(null);
  };

  const actions: ExplorerActions = {
    selectNote,
    createNote: handleCreateNote,
    createGroup: handleCreateGroup,
    rename: handleRename,
    saveName: handleSaveName,
    cancelName: handleCancelName,
    toggleGroup,
    requestDeleteGroup: setGroupToDeleteId,
    dragStart: handleDragStart,
    dragEnd: handleDragEnd,
    dragOver: handleDragOver,
    dragLeave: handleDragLeave,
    drop: handleDrop,
  };

  return {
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
    confirmDeleteGroup: handleConfirmDeleteGroup,
    cancelDeleteGroup: () => setGroupToDeleteId(null),
  };
}
