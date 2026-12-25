import type { Board } from "../boards/types";
import type { Group } from "../groups/types";
import type { Note } from "../notes/types";
import { getGroupPath } from "../search/search-utils";
import type { ExplorerItem } from "./types";

export function includesItem(items: ExplorerItem[], { id, type }: ExplorerItem) {
  return items.some((item) => item.id === id && item.type === type);
}

export function visibleItems(groups: Group[], boards: Board[], notes: Note[], expandedIds: string[], parentId: string | null = null): ExplorerItem[] {
  return [
    ...groups.filter((group) => group.parentGroupId === parentId).flatMap((group): ExplorerItem[] => [
      { id: group.id, type: "group" },
      ...(expandedIds.includes(group.id) ? visibleItems(groups, boards, notes, expandedIds, group.id) : []),
    ]),
    ...boards.filter((board) => board.parentGroupId === parentId).map(({ id }): ExplorerItem => ({ id, type: "board" })),
    ...notes.filter((note) => note.parentGroupId === parentId).map(({ id }): ExplorerItem => ({ id, type: "note" })),
  ];
}

export function parentOf(item: ExplorerItem, groups: Group[], boards: Board[], notes: Note[]) {
  const siblings = item.type === "group" ? groups : item.type === "board" ? boards : notes;
  return siblings.find(({ id }) => id === item.id)?.parentGroupId ?? null;
}

export function outermostItems(items: ExplorerItem[], groups: Group[], boards: Board[], notes: Note[]) {
  return items.filter((item) => !getGroupPath(parentOf(item, groups, boards, notes), groups)
    .some(({ id }) => includesItem(items, { id, type: "group" })));
}

export function canMoveItems(items: ExplorerItem[], targetId: string | null, groups: Group[]) {
  const path = getGroupPath(targetId, groups);
  if (targetId !== null && !path.length) return false;
  if (path.some(({ id }) => includesItem(items, { id, type: "group" }))) return false;
  return items.some((item) => item.type !== "group" || groups.some((group) => group.id === item.id && group.parentGroupId !== targetId));
}
