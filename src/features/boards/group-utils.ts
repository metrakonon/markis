import type { BoardGroup, BoardPlacement, DrawingPoint, GroupMargins } from "./types";

export const defaultGroupMargins: GroupMargins = { top: 0, right: 0, bottom: 0, left: 0 };

export function groupFrame(members: BoardPlacement[], margins: GroupMargins = defaultGroupMargins) {
  const x = Math.min(...members.map((item) => item.x)) - 16 - margins.left;
  const y = Math.min(...members.map((item) => item.y)) - 72 - margins.top;
  return {
    x,
    y,
    width: Math.max(...members.map((item) => item.x + item.width)) + 16 + margins.right - x,
    height: Math.max(...members.map((item) => item.y + item.height)) + 16 + margins.bottom - y,
  };
}

function membersOf(group: BoardGroup, placements: BoardPlacement[]) {
  return placements.filter((item) => group.members.includes(item.id));
}

export function groupAt(groups: BoardGroup[], placements: BoardPlacement[], point: DrawingPoint) {
  return groups.findLast((group) => {
    const members = membersOf(group, placements);
    if (!members.length) return false;
    const frame = groupFrame(members, group.margins);
    return point.x >= frame.x && point.x <= frame.x + frame.width && point.y >= frame.y && point.y <= frame.y + frame.height;
  });
}

function looseItems(groups: BoardGroup[], ids: string[]) {
  return ids.filter((id) => !groups.some((group) => group.members.includes(id)));
}

export function groupDropTarget(groups: BoardGroup[], placements: BoardPlacement[], ids: string[], point: DrawingPoint) {
  if (!looseItems(groups, ids).length) return undefined;
  return groupAt(groups.filter((group) => !group.members.some((id) => ids.includes(id))), placements, point);
}

export function joinGroup(groups: BoardGroup[], groupId: string, ids: string[]) {
  const loose = looseItems(groups, ids);
  return groups.map((group) => group.id === groupId ? { ...group, members: [...group.members, ...loose] } : group);
}

export function leaveGroup(groups: BoardGroup[], placements: BoardPlacement[], id: string) {
  const group = groups.find((item) => item.members.includes(id));
  if (!group) return null;
  const members = group.members.filter((member) => member !== id);
  const remaining = placements.filter((item) => members.includes(item.id));
  if (!remaining.length) return { groups: groups.filter((item) => item.id !== group.id), placements };
  const frame = groupFrame(remaining, group.margins);
  const right = frame.x + frame.width;
  return {
    groups: groups.map((item) => item.id === group.id ? { ...item, members } : item),
    placements: placements.map((item) => {
      const overlaps = item.x < right && item.x + item.width > frame.x && item.y < frame.y + frame.height && item.y + item.height > frame.y;
      return item.id === id && overlaps ? { ...item, x: right + 24 } : item;
    }),
  };
}
