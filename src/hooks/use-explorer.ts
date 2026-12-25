import { useCallback, useMemo, useState } from "react";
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
import { useDeleteItems } from "./use-delete-items";
import { useExplorerSelection } from "./use-explorer-selection";
import { useTranslation } from "./use-translation";
import { canMoveItems, outermostItems, parentOf, visibleItems } from "../features/explorer/tree-utils";
import { EXPLORER_DRAG_TYPE, NOTE_DRAG_TYPE, showDragCount } from "../features/explorer/drag-data";

export function useExplorer() {
  const t = useTranslation();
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
  const [draggedItems, setDraggedItems] = useState<ExplorerItem[]>([]);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootHighlighted, setRootHighlighted] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  const deletion = useDeleteItems();
  const visible = useMemo(() => visibleItems(groups, boards, notes, expandedIds), [groups, boards, notes, expandedIds]);
  const { selection, click: selectItem, clear: clearSelection, selectAll, itemsAt } = useExplorerSelection(visible,
    selectedNoteId ? { id: selectedNoteId, type: "note" } : selectedBoardId ? { id: selectedBoardId, type: "board" } : null);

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
      items: itemsAt(item),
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

    const items = itemsAt(item);
    const noteIds = items.filter(({ type }) => type === "note").map(({ id }) => id);
    event.dataTransfer.effectAllowed = noteIds.length ? "copyMove" : "move";
    event.dataTransfer.setData(EXPLORER_DRAG_TYPE, JSON.stringify(items));
    if (noteIds.length) event.dataTransfer.setData(NOTE_DRAG_TYPE, JSON.stringify(noteIds));
    if (items.length > 1) showDragCount(event.dataTransfer, t("{count} items", { count: items.length }));

    setDraggedItems(items);
    setDropTargetId(null);
    setRootHighlighted(false);
  };

  const handleDragEnd = () => {
    setDraggedItems([]);
    setDropTargetId(null);
    setRootHighlighted(false);
  };

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    if (!draggedItems.length) return;

    event.stopPropagation();

    if (!canMoveItems(draggedItems, targetId, groups)) {
      event.dataTransfer.dropEffect = "none";
      setDropTargetId(null);
      setRootHighlighted(false);
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    if (targetId === null) {
      setRootHighlighted(draggedItems.some((item) => parentOf(item, groups, boards, notes) !== null));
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

  const relocate = (items: ExplorerItem[], targetId: string | null) => {
    for (const { id, type } of outermostItems(items, groups, boards, notes)) {
      if (type === "note") moveNote(id, targetId);
      else if (type === "board") moveBoard(id, targetId);
      else moveGroup(id, targetId);
    }
  };

  const moveItems = (items: ExplorerItem[], targetId: string | null) => {
    if (canMoveItems(items, targetId, groups)) relocate(items, targetId);
  };

  const moveTargets = (items: ExplorerItem[]) => {
    const outermost = outermostItems(items, groups, boards, notes);
    return [null, ...groups.map((group) => group.id)].filter((targetId) => canMoveItems(items, targetId, groups)
      && outermost.some((item) => parentOf(item, groups, boards, notes) !== targetId));
  };

  const commonParent = (items: ExplorerItem[]) => {
    const parents = new Set(outermostItems(items, groups, boards, notes).map((item) => parentOf(item, groups, boards, notes)));
    return parents.size === 1 ? [...parents][0] : undefined;
  };

  const groupItems = (items: ExplorerItem[]) => {
    const id = createGroup(commonParent(items) ?? null);
    if (!id) return;
    relocate(items, id);
    clearSelection();
    setEditingItem({ id, type: "group", isNew: true });
  };

  const handleDrop = (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (draggedItems.length) moveItems(draggedItems, targetId);

    handleDragEnd();
  };

  const actions: ExplorerActions = {
    select: selectItem,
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
    draggedItems,
    selection,
    clearSelection,
    selectAll,
    dropTargetId,
    rootHighlighted,
    contextMenu,
    ...deletion,
    actions,
    closeContextMenu,
    groupItems,
    moveItems,
    moveTargets,
  };
}
