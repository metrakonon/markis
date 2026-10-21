import { atom } from "jotai";
import type { Group } from "../features/groups/types";

export const groupsAtom = atom<Group[]>([]);

export const groupsReadyAtom = atom(false);

export const expandedGroupIdsAtom = atom<string[]>([]);

export const createGroupAtom = atom(
  null,
  (get, set, parentGroupId: string | null = null) => {
    if (!get(groupsReadyAtom)) return null;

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

export const removeEmptyGroupAtom = atom(null, (get, set, id: string) => {
  const groups = get(groupsAtom);

  if (groups.some((group) => group.parentGroupId === id)) return;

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
