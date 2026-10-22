import { atom } from "jotai";
import type { Group } from "../features/groups/types";
import { notesAtom, selectedNoteIdAtom } from "./note-atoms";
import { boardsAtom, boardsReadyAtom } from "./board-library-atoms";
import { selectedBoardIdAtom } from "./layout-atoms";

export const groupsAtom = atom<Group[]>([]);

export const groupsReadyAtom = atom(false);

export const expandedGroupIdsAtom = atom<string[]>([]);

export const createGroupAtom = atom(
  null,
  (get, set, parentGroupId: string | null = null) => {
    if (!get(groupsReadyAtom)) return null;

    if (
      parentGroupId !== null &&
      !get(groupsAtom).some((group) => group.id === parentGroupId)
    ) {
      return null;
    }

    const now = Date.now();

    const group: Group = {
      id: crypto.randomUUID(),
      name: "New Group",
      parentGroupId,
      createdAt: now,
      updatedAt: now,
    };

    set(groupsAtom, (groups) => [...groups, group]);

    set(expandedGroupIdsAtom, (ids) => [
      ...new Set([...ids, group.id, ...(parentGroupId ? [parentGroupId] : [])]),
    ]);

    return group.id;
  },
);

export const renameGroupAtom = atom(
  null,
  (get, set, id: string, name: string) => {
    set(
      groupsAtom,
      get(groupsAtom).map((group) =>
        group.id === id ? { ...group, name, updatedAt: Date.now() } : group,
      ),
    );
  },
);

export const moveGroupAtom = atom(
  null,
  (get, set, groupId: string, parentGroupId: string | null) => {
    const groups = get(groupsAtom);
    const movingGroup = groups.find((group) => group.id === groupId);

    if (!movingGroup || groupId === parentGroupId) return false;

    if (movingGroup.parentGroupId === parentGroupId) return false;

    let currentId = parentGroupId;
    const visited = new Set<string>();

    while (currentId !== null) {
      if (currentId === groupId || visited.has(currentId)) {
        return false;
      }

      visited.add(currentId);

      const parent = groups.find((group) => group.id === currentId);

      if (!parent) return false;

      currentId = parent.parentGroupId;
    }

    set(
      groupsAtom,
      groups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              parentGroupId,
              updatedAt: Date.now(),
            }
          : group,
      ),
    );

    if (parentGroupId !== null) {
      set(expandedGroupIdsAtom, (ids) =>
        ids.includes(parentGroupId) ? ids : [...ids, parentGroupId],
      );
    }

    return true;
  },
);

export const deleteGroupTreeAtom = atom(null, (get, set, groupId: string) => {
  if (!get(boardsReadyAtom)) return;
  const groups = get(groupsAtom);

  if (!groups.some((group) => group.id === groupId)) return;

  const deletedIds = new Set<string>([groupId]);
  const pending = [groupId];

  while (pending.length > 0) {
    const parentId = pending.pop();

    for (const group of groups) {
      if (group.parentGroupId === parentId && !deletedIds.has(group.id)) {
        deletedIds.add(group.id);
        pending.push(group.id);
      }
    }
  }

  const remainingNotes = get(notesAtom).filter(
    (note) => !note.parentGroupId || !deletedIds.has(note.parentGroupId),
  );

  set(
    groupsAtom,
    groups.filter((group) => !deletedIds.has(group.id)),
  );

  set(notesAtom, remainingNotes);

  const remainingBoards = get(boardsAtom).filter((board) => !board.parentGroupId || !deletedIds.has(board.parentGroupId));
  set(boardsAtom, remainingBoards);
  if (!remainingBoards.some((board) => board.id === get(selectedBoardIdAtom))) set(selectedBoardIdAtom, null);

  set(
    expandedGroupIdsAtom,
    get(expandedGroupIdsAtom).filter((id) => !deletedIds.has(id)),
  );

  const selectedNoteId = get(selectedNoteIdAtom);

  if (
    selectedNoteId &&
    !remainingNotes.some((note) => note.id === selectedNoteId)
  ) {
    set(selectedNoteIdAtom, null);
  }
});

export const removeEmptyGroupAtom = atom(null, (get, set, id: string) => {
  const groups = get(groupsAtom);

  if (groups.some((group) => group.parentGroupId === id)) return;

  if (get(notesAtom).some((note) => note.parentGroupId === id)) return;
  if (get(boardsAtom).some((board) => board.parentGroupId === id)) return;

  set(
    groupsAtom,
    groups.filter((group) => group.id !== id),
  );

  set(
    expandedGroupIdsAtom,
    get(expandedGroupIdsAtom).filter((groupId) => groupId !== id),
  );
});

export const toggleGroupAtom = atom(null, (get, set, id: string) => {
  const expandedIds = get(expandedGroupIdsAtom);

  set(
    expandedGroupIdsAtom,
    expandedIds.includes(id)
      ? expandedIds.filter((groupId) => groupId !== id)
      : [...expandedIds, id],
  );
});
