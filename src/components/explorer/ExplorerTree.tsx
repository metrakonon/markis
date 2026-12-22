import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { expandedGroupIdsAtom, vaultCreationGroupIdAtom } from "../../store/group-atoms";
import {
  activePanelAtom,
  vaultRevealGroupIdAtom,
} from "../../store/layout-atoms";
import { useExplorer } from "../../hooks/use-explorer";
import { DeleteItemDialog } from "../ui/DeleteItemDialog";
import { ContextMenu } from "../ui/ContextMenu";
import type { ContextMenuAction } from "../ui/ContextMenu";
import type { ExplorerItem } from "../../features/explorer/types";
import { AddToBoardDialog } from "./AddToBoardDialog";
import { MoveItemDialog } from "./MoveItemDialog";
import { GroupItem } from "./GroupItem";
import { ExplorerDocuments } from "./ExplorerDocuments";
import { DocumentIcon } from "../ui/DocumentIcon";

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

  const [boardNoteId, setBoardNoteId] = useState<string | null>(null);
  const [movingItem, setMovingItem] = useState<ExplorerItem | null>(null);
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
    draggedItem,
    dropTargetId,
    rootHighlighted,
    contextMenu,
    itemToDelete,
    deleteTargetName,
    actions,
    closeContextMenu,
    moveItem,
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

  const itemMenuActions: ContextMenuAction[] = [];

  if (contextMenu?.item.type === "group") {
    const groupId = contextMenu.item.id;

    itemMenuActions.push(
      {
        label: "New Note",
        onClick: () => actions.createNote(groupId),
      },
      {
        label: "New Board",
        onClick: () => actions.createBoard(groupId),
      },
      {
        label: "New Group",
        onClick: () => actions.createGroup(groupId),
      },
      {
        label: "Rename",
        separator: true,
        onClick: () => actions.rename(groupId, "group"),
      },
      ...(boardsReady ? [{
        label: "Delete Group",
        separator: true,
        danger: true,
        onClick: () => requestDelete({ id: groupId, type: "group" }),
      }] : []),
    );
  } else if (contextMenu?.item.type === "note") {
    const noteId = contextMenu.item.id;

    if (boardsReady) itemMenuActions.push({
      label: "Add to board",
      onClick: () => setBoardNoteId(noteId),
    });

    itemMenuActions.push(
      {
        label: "Rename",
        onClick: () => actions.rename(noteId, "note"),
      },
      {
        label: "Delete Note",
        separator: true,
        danger: true,
        onClick: () => requestDelete({ id: noteId, type: "note" }),
      },
    );
  } else if (contextMenu?.item.type === "board") {
    const boardId = contextMenu.item.id;
    itemMenuActions.push(
      { label: "Rename", onClick: () => actions.rename(boardId, "board") },
      { label: "Delete Board", separator: true, danger: true, onClick: () => requestDelete({ id: boardId, type: "board" }) },
    );
  }

  if (contextMenu) {
    const item = contextMenu.item;
    const deleteIndex = itemMenuActions.findIndex((action) => action.danger);
    itemMenuActions.splice(deleteIndex < 0 ? itemMenuActions.length : deleteIndex, 0, {
      label: "Move",
      onClick: () => setMovingItem(item),
    });
  }

  const backgroundMenuActions: ContextMenuAction[] = [
    {
      label: "New Note",
      onClick: () => actions.createNote(rootId),
    },
    {
      label: "New Board",
      onClick: () => actions.createBoard(rootId),
    },
    {
      label: "New Group",
      onClick: () => actions.createGroup(rootId),
    },
  ];

  return (
    <div
      onContextMenu={handleBackgroundContextMenu}
      className="explorer-tree flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div
        onDragOver={(event) => actions.dragOver(event, rootId)}
        onDragLeave={(event) => actions.dragLeave(event, rootId)}
        onDrop={(event) => actions.drop(event, rootId)}
        className={`flex min-h-10 shrink-0 items-center justify-center ${
          rootHighlighted
            ? "bg-primary/20 ring-1 ring-inset ring-primary"
            : ""
        }`}
      >
        <div className="explorer-create flex items-center gap-1" role="group" aria-label={t("Explorer")}>
          <button
            type="button"
            title={t("New Note")}
            aria-label={t("New Note")}
            onClick={() => actions.createNote(creationParentId)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground"
          >
            <DocumentIcon type="note" create className="size-[18px]" />
          </button>

          <button
            type="button"
            title={t("New Board")}
            aria-label={t("New Board")}
            disabled={!boardsReady}
            onClick={() => actions.createBoard(creationParentId)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground disabled:cursor-default disabled:opacity-40"
          >
            <DocumentIcon type="board" create className="size-[18px]" />
          </button>

          <button
            type="button"
            title={t("New Group")}
            aria-label={t("New Group")}
            onClick={() => actions.createGroup(rootId)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2" />
              <path d="M3 11h11M3 11v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
              <path d="M19 10v8M15 14h8" />
            </svg>
          </button>
          <button type="button" title={t("Collapse all")} aria-label={t("Collapse all")}
            className="grid size-7 place-items-center rounded text-muted hover:bg-surface-hover hover:text-foreground"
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
        onClick={event => {
          if (event.target === event.currentTarget) setCreationGroupId(null);
        }}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-2"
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
            draggedItem={draggedItem}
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
          draggedItem={draggedItem}
          actions={actions}
        />

        {boardError && <p role="alert" className="px-3 py-2 text-xs text-muted">{t(boardError)}</p>}

        {rootGroups.length === 0 && rootNotes.length === 0 && rootBoards.length === 0 && (
          <div className="px-3 py-3 text-xs text-muted">#notehere</div>
        )}

        <div
          onDragOver={(event) => actions.dragOver(event, rootId)}
          onDragLeave={(event) => actions.dragLeave(event, rootId)}
          onDrop={(event) => actions.drop(event, rootId)}
          className={`mt-2 min-h-12 rounded-md ${
            rootHighlighted ? "bg-primary/10" : ""
          }`}
        />
      </div>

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

      {boardNoteId && <AddToBoardDialog noteId={boardNoteId} onClose={() => setBoardNoteId(null)} />}
      {movingItem && <MoveItemDialog item={movingItem} groups={groups}
        currentParentId={(movingItem.type === "group" ? groups : movingItem.type === "note" ? notes : boards).find(({ id }) => id === movingItem.id)?.parentGroupId ?? null}
        onClose={() => setMovingItem(null)}
        onMove={(parentId) => { moveItem(movingItem, parentId); setMovingItem(null); }}
      />}
      <DeleteItemDialog item={itemToDelete} name={deleteTargetName} onConfirm={confirmDelete} onCancel={cancelDelete} />
    </div>
  );
}
