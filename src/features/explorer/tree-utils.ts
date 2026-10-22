import type { Group } from "../groups/types";
import type { ExplorerItem } from "./types";

export function isValidDropDestination(
  item: ExplorerItem,
  targetId: string | null,
  groups: Group[],
): boolean {
  if (item.type !== "group") {
    return targetId === null || groups.some((group) => group.id === targetId);
  }

  if (item.id === targetId) return false;

  const movingGroup = groups.find((group) => group.id === item.id);

  if (!movingGroup || movingGroup.parentGroupId === targetId) {
    return false;
  }

  let currentId = targetId;
  const visited = new Set<string>();

  while (currentId !== null) {
    if (currentId === item.id || visited.has(currentId)) {
      return false;
    }

    visited.add(currentId);

    const parent = groups.find((group) => group.id === currentId);

    if (!parent) return false;

    currentId = parent.parentGroupId;
  }

  return true;
}
