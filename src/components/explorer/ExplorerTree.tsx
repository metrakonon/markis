import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import {
  activePanelAtom,
  workspaceGroupIdAtom,
  vaultRevealGroupIdAtom,
} from "../../store/layout-atoms";
import { expandedGroupIdsAtom } from "../../store/group-atoms";
import { useExplorer } from "../../hooks/use-explorer";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { ContextMenu } from "../ui/ContextMenu";
import type { ContextMenuAction } from "../ui/ContextMenu";
import { GroupItem } from "./GroupItem";
import { NoteItem } from "./NoteItem";
import { BoardItem } from "./BoardItem";

type BackgroundMenu = {
  x: number;
  y: number;
};

export function ExplorerTree() {
  const activePanel = useAtomValue(activePanelAtom);
  const workspaceGroupId = useAtomValue(workspaceGroupIdAtom);
  const vaultRevealGroupId = useAtomValue(vaultRevealGroupIdAtom);

  const setActivePanel = useSetAtom(activePanelAtom);
  const setWorkspaceGroupId = useSetAtom(workspaceGroupIdAtom);
  const setVaultRevealGroupId = useSetAtom(vaultRevealGroupIdAtom);
  const setExpandedGroupIds = useSetAtom(expandedGroupIdsAtom);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const breadcrumbsRef = useRef<HTMLDivElement>(null);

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
    requestDelete,
    confirmDelete,
    cancelDelete,
  } = useExplorer();

  const isWorkspace = activePanel === "workspace";

  const workspaceGroup = groups.find((group) => group.id === workspaceGroupId);

  const workspaceMissing = isWorkspace && !workspaceGroup;
  const rootId = isWorkspace ? (workspaceGroup?.id ?? null) : null;

  const rootGroups = groups.filter((group) => group.parentGroupId === rootId);

  const rootNotes = notes.filter(
    (note) => (note.parentGroupId ?? null) === rootId,
  );
  const rootBoards = boards.filter((board) => (board.parentGroupId ?? null) === rootId);

  const getGroupPath = (groupId: string) => {
    const path: typeof groups = [];
    const visited = new Set<string>();
    let currentId: string | null = groupId;

    while (currentId !== null && !visited.has(currentId)) {
      visited.add(currentId);

      const group = groups.find((item) => item.id === currentId);
      if (!group) break;

      path.unshift(group);
      currentId = group.parentGroupId;
    }

    return path;
  };

  const workspacePath = workspaceGroup ? getGroupPath(workspaceGroup.id) : [];

  const revealGroupInVault = (groupId: string) => {
    const path = getGroupPath(groupId);
    if (path.length === 0) return;

    setExpandedGroupIds((current) => [
      ...new Set([...current, ...path.map((group) => group.id)]),
    ]);

    setVaultRevealGroupId(groupId);
    setActivePanel("vault");
    closeContextMenu();
    setBackgroundMenu(null);
  };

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

  useEffect(() => {
    if (activePanel !== "workspace") return;

    const breadcrumbs = breadcrumbsRef.current;
    if (!breadcrumbs) return;

    breadcrumbs.scrollLeft = breadcrumbs.scrollWidth;
  }, [activePanel, workspaceGroupId]);

  const handleBackgroundContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (workspaceMissing || editingItem) return;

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
      {
        label: "Set as Workspace",
        onClick: () => actions.focusWorkspace(groupId),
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

  const openVault = () => {
    setActivePanel("vault");
    setBackgroundMenu(null);
  };

  const clearWorkspace = () => {
    setWorkspaceGroupId(null);
    setActivePanel("vault");
  };

  return (
    <div
      onContextMenu={handleBackgroundContextMenu}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {workspaceMissing ? (
        <div className="flex flex-1 flex-col items-start gap-3 p-4">
          <span className="text-sm text-muted">
            {workspaceGroupId
              ? "This workspace is no longer available."
              : "Choose a group in your Vault to set a Workspace."}
          </span>

          <button
            type="button"
            onClick={clearWorkspace}
            className="cursor-pointer rounded-md bg-surface-hover px-3 py-2 text-sm text-foreground hover:bg-primary/20"
          >
            Open Vault
          </button>
        </div>
      ) : (
        <>
          <div
            onDragOver={(event) => actions.dragOver(event, rootId)}
            onDragLeave={(event) => actions.dragLeave(event, rootId)}
            onDrop={(event) => actions.drop(event, rootId)}
            className={`flex min-h-12 shrink-0 items-center gap-2 border-b border-border px-3 ${
              rootHighlighted
                ? "bg-primary/20 ring-1 ring-inset ring-primary"
                : ""
            }`}
          >
            <div
              ref={breadcrumbsRef}
              aria-label="Current navigation path"
              className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap text-xs"
              style={{ scrollbarWidth: "none" }}
            >
              {isWorkspace ? (
                <>
                  <button
                    type="button"
                    title="Open Vault"
                    onClick={openVault}
                    className="shrink-0 cursor-pointer rounded px-1.5 py-1 font-medium text-muted hover:bg-surface-hover hover:text-foreground"
                  >
                    Vault
                  </button>

                  {workspacePath.map((group, index) => {
                    const isCurrent = index === workspacePath.length - 1;

                    return (
                      <div
                        key={group.id}
                        className="flex shrink-0 items-center gap-1"
                      >
                        <span className="text-muted">/</span>

                        <button
                          type="button"
                          title={
                            isCurrent
                              ? `Show ${group.name} in Vault`
                              : `Reveal ${group.name} in Vault`
                          }
                          onClick={() => revealGroupInVault(group.id)}
                          className={`cursor-pointer rounded px-1.5 py-1 hover:bg-surface-hover hover:text-foreground ${
                            isCurrent
                              ? "font-semibold text-foreground"
                              : "text-muted"
                          }`}
                        >
                          {group.name}
                        </button>
                      </div>
                    );
                  })}
                </>
              ) : (
                <span className="shrink-0 px-1 text-xs font-semibold tracking-wide text-foreground">
                  MY VAULT
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                title="New Note"
                aria-label="New Note"
                onClick={() => actions.createNote(rootId)}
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
                  <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M16 5h6M19 2v6" />
                </svg>
              </button>

              <button
                type="button"
                title="New Board"
                aria-label="New Board"
                disabled={!boardsReady}
                onClick={() => actions.createBoard(rootId)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground disabled:cursor-default disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="10" rx="1" />
                  <rect x="14" y="5" width="7" height="6" rx="1" />
                  <rect x="12" y="15" width="8" height="6" rx="1" />
                </svg>
              </button>

              <button
                type="button"
                title="New Group"
                aria-label="New Group"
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
            </div>
          </div>

          <div
            ref={scrollContainerRef}
            className="min-h-0 flex-1 overflow-y-auto px-2 py-2"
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
                workspaceGroupId={workspaceGroupId}
                revealedGroupId={isWorkspace ? null : vaultRevealGroupId}
                showWorkspacePin={!isWorkspace}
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
                editing={
                  editingItem?.type === "note" && editingItem.id === note.id
                }
                dragging={
                  draggedItem?.type === "note" && draggedItem.id === note.id
                }
                actions={actions}
              />
            ))}

            {rootBoards.map((board) => <BoardItem
              key={board.id}
              board={board}
              level={0}
              selected={board.id === selectedBoardId}
              editing={editingItem?.type === "board" && editingItem.id === board.id}
              dragging={draggedItem?.type === "board" && draggedItem.id === board.id}
              actions={actions}
            />)}

            {boardError && <p role="alert" className="px-3 py-2 text-xs text-muted">{boardError}</p>}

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
        </>
      )}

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

      {itemToDelete && (
        <ConfirmDialog
          title={
            itemToDelete.type === "group" ? "Delete group?" : itemToDelete.type === "board" ? "Delete board?" : "Delete note?"
          }
          description={
            itemToDelete.type === "group"
              ? `Delete "${deleteTargetName ?? "this group"}" and its nested groups, notes, and boards? This cannot be undone.`
              : itemToDelete.type === "board"
                ? `Delete "${deleteTargetName || "Untitled Board"}" and its placements? Original notes are kept. This cannot be undone.`
                : `Delete "${deleteTargetName || "Untitled Note"}"? This cannot be undone.`
          }
          confirmLabel={
            itemToDelete.type === "group" ? "Delete group" : itemToDelete.type === "board" ? "Delete board" : "Delete note"
          }
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}
    </div>
  );
}
