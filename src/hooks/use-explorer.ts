import { useCallback, useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { isMobileLayout } from "../features/layout/mobile-layout";
import { activePanelAtom, activeDocumentAtom, selectedBoardIdAtom } from "../store/layout-atoms";
import { boardsAtom, boardsReadyAtom } from "../store/board-library-atoms";
import { selectBoardAtom, createBoardAtom, renameBoardAtom, moveBoardAtom, deleteBoardAtom, boardErrorAtom } from "../store/board-atoms";
import {
  groupsAtom,
  expandedGroupIdsAtom,
  createGroupAtom,
  renameGroupAtom,
  removeEmptyGroupAtom,
  moveGroupAtom,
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
import { useDeleteItem } from "./use-delete-item";
import { isValidDropDestination } from "../features/explorer/tree-utils";
import { EXPLORER_DRAG_TYPE, NOTE_DRAG_TYPE } from "../features/explorer/drag-data";

export function useExplorer() {
  const groups = useAtomValue(groupsAtom);
  const notes = useAtomValue(notesAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const currentNoteId = useAtomValue(selectedNoteIdAtom);
  const currentBoardId = useAtomValue(selectedBoardIdAtom);
  const selectedNoteId = activeDocument === "note" ? currentNoteId : null;
  const selectedBoardId = activeDocument === "board" ? currentBoardId : null;
  const boards = useAtomValue(boardsAtom);
  const boardsReady = useAtomValue(boardsReadyAtom);
  const boardError = useAtomValue(boardErrorAtom);
  const expandedIds = useAtomValue(expandedGroupIdsAtom);

  const setPanel = useSetAtom(activePanelAtom);
  const selectNote = useSetAtom(selectedNoteIdAtom);
  const createNote = useSetAtom(createNoteAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const moveNote = useSetAtom(moveNoteAtom);
  const deleteNote = useSetAtom(deleteNoteAtom);
  const selectBoard = useSetAtom(selectBoardAtom);
  const createBoard = useSetAtom(createBoardAtom);
  const renameBoard = useSetAtom(renameBoardAtom);
  const moveBoard = useSetAtom(moveBoardAtom);
  const deleteBoard = useSetAtom(deleteBoardAtom);

  const createGroup = useSetAtom(createGroupAtom);
  const renameGroup = useSetAtom(renameGroupAtom);
  const removeEmptyGroup = useSetAtom(removeEmptyGroupAtom);
  const moveGroup = useSetAtom(moveGroupAtom);
  const toggleGroup = useSetAtom(toggleGroupAtom);

  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [draggedItem, setDraggedItem] = useState<ExplorerItem | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootHighlighted, setRootHighlighted] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  const deletion = useDeleteItem();

  const handleCreateGroup = (parentId: string | null) => {
    const id = createGroup(parentId);
    if (!id) return;

    setEditingItem({ id, type: "group", isNew: true });
  };

  const handleCreateNote = (parentId: string | null) => {
    const id = createNote(parentId);
    if (!id) return;

    if (parentId !== null && !expandedIds.includes(parentId)) toggleGroup(parentId);
    setEditingItem({ id, type: "note", isNew: true });
  };

  const handleCreateBoard = (parentId: string | null) => {
    const id = createBoard(parentId);
    if (id) setEditingItem({ id, type: "board", isNew: true });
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
    } else if (editingItem.type === "board") {
      renameBoard(editingItem.id, name || "Untitled Board");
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
      } else if (editingItem.type === "board") {
        deleteBoard(editingItem.id);
      } else {
        deleteNote(editingItem.id);
      }
    }

    setEditingItem(null);
  };

  const handleOpenContextMenu = (
    event: MouseEvent<HTMLElement>,
    item: ExplorerItem,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (editingItem) return;

    const anchor = event.currentTarget.getBoundingClientRect();
    setContextMenu({
      item,
      x: event.type === "click" ? anchor.left : event.clientX,
      y: event.type === "click" ? anchor.bottom : event.clientY,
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
    event.dataTransfer.setData(EXPLORER_DRAG_TYPE, JSON.stringify(item));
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

  const moveItem = (item: ExplorerItem, targetId: string | null) => {
    if (!isValidDropDestination(item, targetId, groups)) return;
    if (item.type === "note") moveNote(item.id, targetId);
    else if (item.type === "board") moveBoard(item.id, targetId);
    else moveGroup(item.id, targetId);
  };

  const handleDrop = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (draggedItem) moveItem(draggedItem, targetId);

    handleDragEnd();
  };

  const actions: ExplorerActions = {
    selectNote: (id) => {
      selectNote(id);
      if (isMobileLayout()) setPanel(null);
    },
    selectBoard: (id) => {
      selectBoard(id);
      if (isMobileLayout()) setPanel(null);
    },
    createBoard: handleCreateBoard,
    createNote: handleCreateNote,
    createGroup: handleCreateGroup,
    rename: handleRename,
    saveName: handleSaveName,
    cancelName: handleCancelName,
    toggleGroup,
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
    boards,
    boardsReady,
    boardError,
    selectedNoteId,
    selectedBoardId,
    expandedIds,
    editingItem,
    draggedItem,
    dropTargetId,
    rootHighlighted,
    contextMenu,
    ...deletion,
    actions,
    closeContextMenu,
    moveItem,
  };
}
