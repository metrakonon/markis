import { atom } from "jotai";
import type { Board, ConnectionSource, DrawingPoint, BoardPlacement, NotePlacement, ImagePlacement } from "../features/boards/types";
import { notesAtom, createNoteAtom, notesReadyAtom, selectedNoteIdAtom } from "./note-atoms";
import { activeDocumentAtom, selectedBoardIdAtom, noteBoardOriginAtom } from "./layout-atoms";
import { boardsAtom, boardsReadyAtom } from "./board-library-atoms";
import { expandedGroupIdsAtom, groupsAtom, groupsReadyAtom } from "./group-atoms";
import { createBoard } from "../features/boards/types";
import { boardAtom, selectedPlacementIdAtom, editingPlacementIdAtom } from "./board-state-atoms";
import { changeBoardContentAtom } from "./board-history-atoms";
import { boardPoint, expandMinimapArea } from "../features/boards/board-utils";
import { nextConnectionColor } from "../features/appearance/color-presets";
import { groupAt, joinGroup, leaveGroup } from "../features/boards/group-utils";

export { boardAtom, boardErrorAtom, selectedPlacementIdAtom, editingPlacementIdAtom } from "./board-state-atoms";

export const selectBoardAtom = atom(null, (get, set, id: string) => {
  const board = get(boardsAtom).find((item) => item.id === id);
  if (!board) return;
  const minimapArea = expandMinimapArea(board.minimapArea, board.placements);
  if (board.minimapArea !== minimapArea) set(boardsAtom, (boards) => boards.map((item) => item.id === id ? { ...item, minimapArea } : item));
  set(noteBoardOriginAtom, null);
  set(selectedBoardIdAtom, id);
  set(selectedPlacementIdAtom, null);
  set(editingPlacementIdAtom, null);
  set(activeDocumentAtom, "board");
});

export const createBoardAtom = atom(null, (get, set, parentGroupId: string | null = null) => {
  if (!get(boardsReadyAtom) || !get(groupsReadyAtom)) return;
  if (parentGroupId !== null && !get(groupsAtom).some((group) => group.id === parentGroupId)) return;
  const board = createBoard(parentGroupId);
  set(boardsAtom, (boards) => [...boards, board]);
  if (parentGroupId !== null) set(expandedGroupIdsAtom, (ids) => [...new Set([...ids, parentGroupId])]);
  set(selectBoardAtom, board.id);
  return board.id;
});

export const renameBoardAtom = atom(null, (_get, set, id: string, title: string) => {
  set(changeBoardContentAtom, { title }, id);
});

export const moveBoardAtom = atom(null, (get, set, id: string, parentGroupId: string | null) => {
  if (parentGroupId !== null && !get(groupsAtom).some((group) => group.id === parentGroupId)) return;
  set(boardsAtom, get(boardsAtom).map((board) => board.id === id ? { ...board, parentGroupId } : board));
  if (parentGroupId !== null) set(expandedGroupIdsAtom, (ids) => [...new Set([...ids, parentGroupId])]);
});

export const deleteBoardAtom = atom(null, (get, set, id: string) => {
  set(boardsAtom, get(boardsAtom).filter((board) => board.id !== id));
  if (get(selectedBoardIdAtom) === id) {
    set(selectedBoardIdAtom, null);
    set(selectedPlacementIdAtom, null);
    set(editingPlacementIdAtom, null);
  }
});
export const boardEditingNoteIdAtom = atom((get) => {
  if (get(activeDocumentAtom) !== "board") return null;
  const placement = get(boardAtom)?.placements.find((item) => item.id === get(editingPlacementIdAtom));
  return placement && "noteId" in placement ? placement.noteId : null;
});

const defaultPlacementWidth = 300;

export const addChecklistAtom = atom(null, (get, set, center: { x: number; y: number }) => {
  const board = get(boardAtom);
  if (!board) return;
  const placement = {
    id: crypto.randomUUID(),
    x: center.x - defaultPlacementWidth / 2,
    y: center.y - 50,
    width: defaultPlacementWidth,
    height: 100,
    autoHeight: true,
    items: [{ id: crypto.randomUUID(), text: "", done: false }],
  };
  set(changeBoardContentAtom, appendPlacement(board, placement, center));
  set(selectedPlacementIdAtom, placement.id);
  set(editingPlacementIdAtom, null);
});

function appendPlacement(board: Board, placement: BoardPlacement, point: DrawingPoint, source?: ConnectionSource) {
  const groups = board.groups ?? [];
  const target = groupAt(groups, board.placements, point);
  return {
    placements: [...board.placements, placement],
    ...(target && { groups: joinGroup(groups, target.id, [placement.id]) }),
    ...(source && { connections: [...(board.connections ?? []), { ...source, id: crypto.randomUUID(), to: placement.id, color: nextConnectionColor(board.connections) }] }),
  };
}

export const addNotePlacementAtom = atom(null, (get, set, noteId: string, center: { x: number; y: number }, source?: ConnectionSource) => {
  const board = get(boardAtom);
  if (!board || (source && !board.placements.some((item) => item.id === source.from)) || !get(notesAtom).some((note) => note.id === noteId)) return;
  const placement: NotePlacement = {
    id: crypto.randomUUID(),
    noteId,
    x: center.x - defaultPlacementWidth / 2,
    y: center.y - 100,
    width: defaultPlacementWidth,
    height: 200,
    autoHeight: true,
  };
  set(changeBoardContentAtom, appendPlacement(board, placement, center, source));
  set(selectedPlacementIdAtom, placement.id);
  set(editingPlacementIdAtom, null);
  return placement.id;
});

const pendingPlacementAtom = atom<{ boardId: string; noteId: string } | null>(null);

export const addNoteToBoardAtom = atom(null, (get, set, noteId: string, destination: string | null) => {
  const note = get(notesAtom).find((item) => item.id === noteId);
  if (!note || !get(boardsReadyAtom)) return;
  const boardId = destination ?? set(createBoardAtom, note.parentGroupId);
  if (!boardId) return;
  if (destination) set(selectBoardAtom, boardId);
  if (get(boardAtom)?.id !== boardId) return;
  set(pendingPlacementAtom, { boardId, noteId });
});

export const pendingBoardNoteAtom = atom(
  (get) => get(pendingPlacementAtom),
  (get, set, width: number, height: number) => {
    const pending = get(pendingPlacementAtom);
    const board = get(boardAtom);
    if (!pending || pending.boardId !== board?.id || !width || !height) return;
    set(pendingPlacementAtom, null);
    const center = boardPoint(board.viewport, { x: width / 2, y: height / 2 });
    set(addNotePlacementAtom, pending.noteId, center);
  },
);

export const createBoardNoteAtom = atom(null, (get, set, center: { x: number; y: number }, source?: ConnectionSource, content?: string) => {
  const board = get(boardAtom);
  if (!board || (source && !board.placements.some((item) => item.id === source.from)) || !get(notesReadyAtom)) return;
  const noteId = set(createNoteAtom, board.parentGroupId, content);
  if (!noteId) return;
  const placementId = set(addNotePlacementAtom, noteId, center, source);
  set(activeDocumentAtom, "board");
  if (placementId && !content) set(editingPlacementIdAtom, placementId);
});

export const addImagePlacementAtom = atom(null, (get, set, image: { imageId: string; title: string; width: number; height: number }, center: { x: number; y: number }, source?: ConnectionSource) => {
  const board = get(boardAtom);
  if (!board || (source && !board.placements.some((item) => item.id === source.from))) return;
  const scale = Math.min(1, defaultPlacementWidth / image.width, defaultPlacementWidth / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const placement: ImagePlacement = {
    id: crypto.randomUUID(),
    imageId: image.imageId,
    title: image.title,
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
  };
  set(changeBoardContentAtom, appendPlacement(board, placement, center, source));
  set(selectedPlacementIdAtom, placement.id);
  set(editingPlacementIdAtom, null);
});

export const updatePlacementAtom = atom(null, (get, set, placement: BoardPlacement) => {
  const board = get(boardAtom);
  if (!board) return;
  const previous = board.placements.find((item) => item.id === placement.id);
  if (!previous || Object.entries(placement).every(([key, value]) => previous[key as keyof BoardPlacement] === value)) return;
  const placements = board.placements.map((item) => item.id === placement.id ? placement : item);
  const automaticHeight = "autoHeight" in placement && "autoHeight" in previous && placement.autoHeight && previous.autoHeight &&
    Object.entries(placement).every(([key, value]) => key === "height" || previous[key as keyof BoardPlacement] === value);
  if (automaticHeight) set(boardAtom, { ...board, placements });
  else set(changeBoardContentAtom, { placements });
});

export const removeBoardItemsAtom = atom(null, (get, set, ids: string[], lineIds: string[] = []) => {
  const board = get(boardAtom);
  if (!board) return;
  const removed = new Set(ids);
  const placements = board.placements.filter((item) => !removed.has(item.id));
  const removedLines = new Set(lineIds);
  const connections = board.connections?.filter((line) => !removedLines.has(line.id) && !removed.has(line.from) && !removed.has(line.to));
  if (placements.length === board.placements.length) {
    if (connections?.length !== board.connections?.length) set(changeBoardContentAtom, { connections });
    return;
  }
  set(changeBoardContentAtom, {
    placements,
    connections,
    groups: board.groups?.map((group) => ({ ...group, members: group.members.filter((member) => !removed.has(member)) }))
      .filter((group) => group.members.length > 0),
  });
});

export const removeFromGroupAtom = atom(null, (get, set, id: string) => {
  const board = get(boardAtom);
  const changes = board && leaveGroup(board.groups ?? [], board.placements, id);
  if (changes) set(changeBoardContentAtom, changes);
});

export const openBoardNoteAtom = atom(null, (get, set, placementId: string) => {
  const board = get(boardAtom);
  const placement = board?.placements.find((item) => item.id === placementId);
  if (!board || !placement || !("noteId" in placement) || !get(notesAtom).some((note) => note.id === placement.noteId)) return;
  set(selectedNoteIdAtom, placement.noteId);
  set(noteBoardOriginAtom, { boardId: board.id, placementId, noteId: placement.noteId });
  set(editingPlacementIdAtom, null);
});

export const noteOriginBoardAtom = atom((get) => {
  const origin = get(noteBoardOriginAtom);
  if (!origin || get(selectedNoteIdAtom) !== origin.noteId) return null;
  return get(boardsAtom).find((board) => board.id === origin.boardId && board.placements.some((placement) =>
    placement.id === origin.placementId && "noteId" in placement && placement.noteId === origin.noteId,
  )) ?? null;
});

export const returnToBoardAtom = atom(null, (get, set) => {
  const origin = get(noteBoardOriginAtom);
  const board = get(noteOriginBoardAtom);
  if (!origin || !board) return;
  set(selectBoardAtom, board.id);
  set(selectedPlacementIdAtom, origin.placementId);
});
