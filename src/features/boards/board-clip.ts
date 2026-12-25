import type { Note } from "../notes/types";
import { isTextPlacement } from "./board-utils";
import { boundsOf } from "./snap-guides";
import type { Board, BoardConnection, BoardGroup, BoardPlacement, DrawingPoint } from "./types";

export type BoardClip = {
  placements: BoardPlacement[];
  notes: Note[];
  groups: BoardGroup[];
  connections: BoardConnection[];
};

export function createClip(board: Board, notes: Note[], ids: string[], groupId: string | null): BoardClip {
  const placements = board.placements.filter((item) => ids.includes(item.id));
  const noteIds = new Set(placements.flatMap((item) => "noteId" in item ? [item.noteId] : []));
  return {
    placements,
    notes: notes.filter((note) => noteIds.has(note.id)),
    groups: (board.groups ?? []).filter((group) => (group.members.length > 1 || group.id === groupId) && group.members.every((id) => ids.includes(id))),
    connections: (board.connections ?? []).filter((line) => ids.includes(line.from) && ids.includes(line.to)),
  };
}

export function copyClip(clip: BoardClip, copyId: (id: string) => string, offset: DrawingPoint = { x: 0, y: 0 }): BoardClip {
  const noteIds = new Set(clip.notes.map((note) => note.id));
  return {
    placements: clip.placements.map((item) => ({
      ...item,
      id: copyId(item.id),
      x: item.x + offset.x,
      y: item.y + offset.y,
      ...("noteId" in item && noteIds.has(item.noteId) && { noteId: copyId(item.noteId) }),
      ...("items" in item && { items: item.items.map((task) => ({ ...task, id: copyId(task.id) })) }),
    })),
    notes: clip.notes.map((note) => ({ ...note, id: copyId(note.id) })),
    groups: clip.groups.map((group) => ({ ...group, id: copyId(group.id), members: group.members.map(copyId) })),
    connections: clip.connections.map((line) => ({ ...line, id: copyId(line.id), from: copyId(line.from), to: copyId(line.to) })),
  };
}

export function withClip(board: Board, clip: BoardClip) {
  return {
    placements: [...board.placements, ...clip.placements],
    groups: [...(board.groups ?? []), ...clip.groups],
    connections: [...(board.connections ?? []), ...clip.connections],
  };
}

export function clipCenter({ placements }: BoardClip): DrawingPoint {
  const { x, y, width, height } = boundsOf(placements);
  return { x: x + width / 2, y: y + height / 2 };
}

export function clipText({ placements, notes }: BoardClip) {
  return placements.map((item) => {
    if ("noteId" in item) return notes.find((note) => note.id === item.noteId)?.content ?? "";
    if ("items" in item) return item.items.map((task) => task.text).join("\n");
    return isTextPlacement(item) ? item.text : "";
  }).filter(Boolean).join("\n\n");
}
