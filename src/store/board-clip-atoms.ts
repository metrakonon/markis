import { atom } from "jotai";
import { copyClip, withClip, type BoardClip } from "../features/boards/board-clip";
import { groupDropTarget, joinGroup } from "../features/boards/group-utils";
import type { DrawingPoint } from "../features/boards/types";
import { changeBoardContentAtom } from "./board-history-atoms";
import { boardAtom } from "./board-state-atoms";
import { notesAtom, notesReadyAtom } from "./note-atoms";

export const copiedClipAtom = atom<{ id: string; clip: BoardClip } | null>(null);

export const insertClipAtom = atom(null, (get, set, clip: BoardClip, offset: DrawingPoint, point: DrawingPoint) => {
  const board = get(boardAtom);
  if (!board || !clip.placements.length || !get(notesReadyAtom)) return null;
  const ids = new Map<string, string>();
  const copies = copyClip(clip, (id) => {
    const copy = ids.get(id) ?? crypto.randomUUID();
    ids.set(id, copy);
    return copy;
  }, offset);
  const content = withClip(board, copies);
  const members = copies.placements.map((item) => item.id);
  const target = groupDropTarget(content.groups, content.placements, members, point);
  const now = Date.now();
  if (copies.notes.length) set(notesAtom, (notes) => [
    ...copies.notes.map((note) => ({ ...note, parentGroupId: board.parentGroupId, createdAt: now, updatedAt: now })),
    ...notes,
  ]);
  set(changeBoardContentAtom, target ? { ...content, groups: joinGroup(content.groups, target.id, members) } : content);
  return copies;
});
