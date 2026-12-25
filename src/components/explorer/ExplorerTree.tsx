import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { expandedGroupIdsAtom, vaultCreationGroupIdAtom } from "../../store/group-atoms";
import {
  activePanelAtom,
  vaultRevealGroupIdAtom,
} from "../../store/layout-atoms";
import { useExplorer } from "../../hooks/use-explorer";
import { DeleteItemsDialog } from "../ui/DeleteItemsDialog";
import { ContextMenu } from "../ui/ContextMenu";
import type { ContextMenuAction } from "../ui/ContextMenu";
import { DeleteDropZone } from "./DeleteDropZone";
import { AddToBoardDialog } from "./AddToBoardDialog";
import { MoveItemsDialog } from "./MoveItemsDialog";
import { navigateTree } from "../../features/explorer/tree-keyboard";
import type { ExplorerItem } from "../../features/explorer/types";
import { GroupItem } from "./GroupItem";
import { ExplorerDocuments } from "./ExplorerDocuments";
import { DocumentIcon } from "../ui/DocumentIcon";
import { MenuIcon } from "../ui/MenuIcon";
import { TrashIcon } from "../ui/TrashIcon";

type BackgroundMenu = {
  x: number;
  y: number;
};

export function ExplorerTree() {
  const t = useTranslation();
  const activePanel = useAtomValue(activePanelAtom);
  const setExpanded = useSetAtom(expandedGroupIdsAtom);
  const vaultRevealGroupId = useAtomValue(vaultRevealGroupIdAtom);
  const [creationParentId, setCreationGroupId] = useAtom(vaultCreationGroupIdAtom);

  const [boardNoteIds, setBoardNoteIds] = useState<string[]>([]);
  const [itemsToMove, setItemsToMove] = useState<ExplorerItem[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [backgroundMenu, setBackgroundMenu] = useState<BackgroundMenu | null>(
    null,
  );

  const {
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
    itemsToDelete,
    deleteTargetName,
    actions,
    closeContextMenu,
    groupItems,
    moveItems,
    moveTargets,
    requestDelete,
    confirmDelete,
    cancelDelete,
  } = useExplorer();

  const rootId = null;

  const rootGroups = groups.filter((group) => group.parentGroupId === rootId);

  const rootNotes = notes.filter(
    (note) => note.parentGroupId === rootId,
  );
  const rootBoards = boards.filter((board) => board.parentGroupId === rootId);

  useEffect(() => {
    if (activePanel !== "vault" || !vaultRevealGroupId) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    const target = Array.from(
      container.querySelectorAll<HTMLElement>("[data-explorer-group-id]"),
    ).find((element) => element.dataset.explorerGroupId === vaultRevealGroupId);

    if (!target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();

    const scrollOffset =
      targetRect.top -
      containerRect.top -
      container.clientHeight / 2 +
      targetRect.height / 2;

    container.scrollTo({
      top: container.scrollTop + scrollOffset,
      behavior: "smooth",
    });
  }, [activePanel, vaultRevealGroupId]);

  const handleBackgroundContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (editingItem) return;

    closeContextMenu();

    setBackgroundMenu({
      x: event.clientX,
      y: event.clientY,
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !(event.target instanceof Element) || !event.currentTarget.contains(event.target) || event.target.closest("input")) return;
    if (event.code === "KeyA" && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      selectAll();
    } else if (selection.length && event.key === "Escape") {
      event.preventDefault();
      clearSelection();
    } else if (selection.length && event.key === "Delete" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      requestDelete(selection);
    } else if (scrollContainerRef.current?.contains(event.target) && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
      && navigateTree(scrollContainerRef.current, event.target, event.key, actions.toggleGroup)) {
      event.preventDefault();
    }
  };

  const menuItems = contextMenu?.items ?? [];
  const menuItem = menuItems.length === 1 ? menuItems[0] : undefined;
  const itemMenuActions: ContextMenuAction[] = [];
  const moveActions: ContextMenuAction[] = moveTargets(menuItems).length
    ? [{ label: "Move", icon: <MenuIcon name="move" />, onClick: () => setItemsToMove(menuItems) }] : [];

  if (menuItems.length > 1) {
    const noteIds = menuItems.filter(({ type }) => type === "note").map(({ id }) => id);
    itemMenuActions.push(
      ...(boardsReady && noteIds.length ? [{ label: "Add to board", icon: <DocumentIcon type="board" create />, onClick: () => setBoardNoteIds(noteIds) }] : []),
      { label: "New group from selection", icon: <DocumentIcon type="group" create />, onClick: () => groupItems(menuItems) },
      ...moveActions,
      ...(boardsReady ? [{ label: "Delete", icon: <TrashIcon />, shortcut: "Del", separator: true, danger: true, onClick: () => requestDelete(menuItems) }] : []),
    );
  } else if (menuItem?.type === "group") {
    const groupId = menuItem.id;

    itemMenuActions.push(
      {
        label: "New Note",
        icon: <DocumentIcon type="note" create />,
        onClick: () => actions.createNote(groupId),
      },
      {
        label: "New Board",
        icon: <DocumentIcon type="board" create />,
        onClick: () => actions.createBoard(groupId),
      },
      {
        label: "New Group",
        icon: <DocumentIcon type="group" create />,
        onClick: () => actions.createGroup(groupId),
      },
      {
        label: "Rename",
        icon: <MenuIcon name="rename" />,
        shortcut: "F2",
        separator: true,
        onClick: () => actions.rename(groupId, "group"),
      },
      ...moveActions,
      ...(boardsReady ? [{
        label: "Delete",
        icon: <TrashIcon />,
        shortcut: "Del",
        separator: true,
        danger: true,
        onClick: () => requestDelete([menuItem]),
      }] : []),
    );
  } else if (menuItem?.type === "note") {
    const noteId = menuItem.id;

    if (boardsReady) itemMenuActions.push({
      label: "Add to board",
      icon: <DocumentIcon type="board" create />,
      onClick: () => setBoardNoteIds([noteId]),
    });

    itemMenuActions.push(
      {
        label: "Rename",
        icon: <MenuIcon name="rename" />,
        shortcut: "F2",
        onClick: () => actions.rename(noteId, "note"),
      },
      ...moveActions,
      {
        label: "Delete",
        icon: <TrashIcon />,
        shortcut: "Del",
        separator: true,
        danger: true,
        onClick: () => requestDelete([menuItem]),
      },
    );
  } else if (menuItem?.type === "board") {
    const boardId = menuItem.id;
    itemMenuActions.push(
      { label: "Rename", icon: <MenuIcon name="rename" />, shortcut: "F2", onClick: () => actions.rename(boardId, "board") },
      ...moveActions,
      { label: "Delete", icon: <TrashIcon />, shortcut: "Del", separator: true, danger: true, onClick: () => requestDelete([menuItem]) },
    );
  }

  const backgroundMenuActions: ContextMenuAction[] = [
    {
      label: "New Note",
      icon: <DocumentIcon type="note" create />,
      onClick: () => actions.createNote(rootId),
    },
    {
      label: "New Board",
      icon: <DocumentIcon type="board" create />,
      onClick: () => actions.createBoard(rootId),
    },
    {
      label: "New Group",
      icon: <DocumentIcon type="group" create />,
      onClick: () => actions.createGroup(rootId),
    },
  ];

  return (
    <div
      onContextMenu={handleBackgroundContextMenu}
      onKeyDown={handleKeyDown}
      className="explorer-tree flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex min-h-10 shrink-0 items-center justify-center">
        <div className="explorer-create" role="group" aria-label={t("Explorer")}>
          <button
            type="button"
            title={t("New Note")}
            aria-label={t("New Note")}
            onClick={() => actions.createNote(creationParentId)}
          >
            <DocumentIcon type="note" create className="size-[18px]" />
          </button>

          <button
            type="button"
            title={t("New Board")}
            aria-label={t("New Board")}
            disabled={!boardsReady}
            onClick={() => actions.createBoard(creationParentId)}
          >
            <DocumentIcon type="board" create className="size-[18px]" />
          </button>

          <button
            type="button"
            title={t("New Group")}
            aria-label={t("New Group")}
            onClick={() => actions.createGroup(rootId)}
          >
            <DocumentIcon type="group" create className="size-[18px]" />
          </button>
          <button type="button" title={t("Collapse all")} aria-label={t("Collapse all")}
            onClick={() => {
              setExpanded([]);
              setCreationGroupId(null);
            }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6-6 6 6M6 15l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        data-drop-target={rootHighlighted || undefined}
        onDragOver={(event) => actions.dragOver(event, rootId)}
        onDragLeave={(event) => actions.dragLeave(event, rootId)}
        onDrop={(event) => actions.drop(event, rootId)}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          setCreationGroupId(null);
          clearSelection();
        }}
        tabIndex={-1}
        className="explorer-list min-h-0 flex-1 overflow-y-auto px-2 pb-12 outline-none"
      >
        {rootGroups.map((group) => (
          <GroupItem
            key={group.id}
            group={group}
            groups={groups}
            notes={notes}
            boards={boards}
            selectedBoardId={selectedBoardId}
            level={0}
            selectedNoteId={selectedNoteId}
            revealedGroupId={vaultRevealGroupId}
            expandedIds={expandedIds}
            editingItem={editingItem}
            draggedItems={draggedItems}
            selection={selection}
            dropTargetId={dropTargetId}
            actions={actions}
          />
        ))}

        <ExplorerDocuments
          boards={rootBoards}
          notes={rootNotes}
          level={0}
          selectedBoardId={selectedBoardId}
          selectedNoteId={selectedNoteId}
          editingItem={editingItem}
          draggedItems={draggedItems}
          selection={selection}
          actions={actions}
        />

        {boardError && <p role="alert" className="px-3 py-2 text-xs text-muted">{t(boardError)}</p>}
      </div>

      {draggedItems.length > 0 && boardsReady && <DeleteDropZone onDelete={() => {
        requestDelete(draggedItems);
        actions.dragEnd();
      }} />}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={itemMenuActions}
          onClose={closeContextMenu}
        />
      )}

      {backgroundMenu && (
        <ContextMenu
          x={backgroundMenu.x}
          y={backgroundMenu.y}
          items={backgroundMenuActions}
          onClose={() => setBackgroundMenu(null)}
        />
      )}

      {boardNoteIds.length > 0 && <AddToBoardDialog noteIds={boardNoteIds} onClose={() => setBoardNoteIds([])} />}
      {itemsToMove.length > 0 && <MoveItemsDialog groups={groups} targets={moveTargets(itemsToMove)} onMove={(targetId) => moveItems(itemsToMove, targetId)} onClose={() => setItemsToMove([])} />}
      <DeleteItemsDialog items={itemsToDelete} name={deleteTargetName} onConfirm={confirmDelete} onCancel={cancelDelete} />
    </div>
  );
}
