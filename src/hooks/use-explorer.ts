import { useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { activePanelAtom, workspaceGroupIdAtom } from "../store/layout-atoms";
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
  ContextMenuState,
  EditingItem,
  ExplorerActions,
  ExplorerItem,
  ExplorerItemType,
} from "../features/explorer/types";
import { isValidDropDestination } from "../features/explorer/tree-utils";
import { NOTE_DRAG_TYPE } from "../features/explorer/drag-data";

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

  const setWorkspaceGroupId = useSetAtom(workspaceGroupIdAtom);
  const setActivePanel = useSetAtom(activePanelAtom);

  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [draggedItem, setDraggedItem] = useState<ExplorerItem | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootHighlighted, setRootHighlighted] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [itemToDelete, setItemToDelete] = useState<ExplorerItem | null>(null);

  const deleteTargetName =
    itemToDelete?.type === "group"
      ? groups.find((group) => group.id === itemToDelete.id)?.name
      : notes.find((note) => note.id === itemToDelete?.id)?.title;

  const handleCreateGroup = (parentId: string | null) => {
    const id = createGroup(parentId);
    if (!id) return;

    setEditingItem({ id, type: "group", isNew: true });
  };

  const handleCreateNote = (parentId: string | null) => {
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

  const handleFocusWorkspace = (id: string) => {
    setWorkspaceGroupId(id);
    setActivePanel("workspace");
  };

  const handleOpenContextMenu = (
    event: MouseEvent<HTMLElement>,
    item: ExplorerItem,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (editingItem) return;

    setContextMenu({
      item,
      x: event.clientX,
      y: event.clientY,
    });
  };

  const handleDragStart = (
    event: DragEvent<HTMLDivElement>,
    item: ExplorerItem,
  ) => {
    if (editingItem) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = item.type === "note" ? "copyMove" : "move";
    if (item.type === "note") event.dataTransfer.setData(NOTE_DRAG_TYPE, item.id);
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

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;

    if (itemToDelete.type === "group") {
      deleteGroupTree(itemToDelete.id);
    } else {
      deleteNote(itemToDelete.id);
    }

    setItemToDelete(null);
  };

  const actions: ExplorerActions = {
    selectNote,
    createNote: handleCreateNote,
    createGroup: handleCreateGroup,
    rename: handleRename,
    saveName: handleSaveName,
    cancelName: handleCancelName,
    toggleGroup,
    focusWorkspace: handleFocusWorkspace,
    openContextMenu: handleOpenContextMenu,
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
    contextMenu,
    itemToDelete,
    deleteTargetName,
    actions,
    closeContextMenu: () => setContextMenu(null),
    requestDelete: setItemToDelete,
    confirmDelete: handleConfirmDelete,
    cancelDelete: () => setItemToDelete(null),
  };
}
