import { atom } from "jotai";
import type { Board, BoardPlacement, NotePlacement, ImagePlacement } from "../features/boards/types";
import { notesAtom, createNoteAtom, notesReadyAtom } from "./note-atoms";
import { activeDocumentAtom, selectedBoardIdAtom } from "./layout-atoms";
import { boardsAtom, boardsReadyAtom } from "./board-library-atoms";
import { expandedGroupIdsAtom, groupsAtom, groupsReadyAtom } from "./group-atoms";
import { createBoard } from "../features/boards/types";
import { expandMinimapArea } from "../features/boards/board-utils";

export const boardAtom = atom(
  (get): Board | null => get(boardsAtom).find((board) => board.id === get(selectedBoardIdAtom)) ?? null,
  (get, set, update: Board | ((current: Board | null) => Board | null)) => {
    const current = get(boardAtom);
    if (!current) return;
    const next = typeof update === "function" ? update(current) : update;
    if (!next || next.id !== current.id) return;
    const minimapArea = expandMinimapArea(current.minimapArea, next.placements);
    set(boardsAtom, (boards) => boards.map((board) => board.id === current.id ? { ...next, minimapArea } : board));
  },
);
export const boardErrorAtom = atom("");
export const selectedPlacementIdAtom = atom<string | null>(null);
export const editingPlacementIdAtom = atom<string | null>(null);

export const selectBoardAtom = atom(null, (get, set, id: string) => {
  const board = get(boardsAtom).find((item) => item.id === id);
  if (!board) return;
  const minimapArea = expandMinimapArea(board.minimapArea, board.placements);
  if (board.minimapArea !== minimapArea) set(boardsAtom, (boards) => boards.map((item) => item.id === id ? { ...item, minimapArea } : item));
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

export const renameBoardAtom = atom(null, (get, set, id: string, title: string) => {
  set(boardsAtom, get(boardsAtom).map((board) => board.id === id ? { ...board, title } : board));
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

export const addNotePlacementAtom = atom(null, (get, set, noteId: string, center: { x: number; y: number }) => {
  const board = get(boardAtom);
  if (!board || !get(notesAtom).some((note) => note.id === noteId)) return;
  const placement: NotePlacement = {
    id: crypto.randomUUID(),
    noteId,
    x: center.x - 140,
    y: center.y - 100,
    width: 280,
    height: 200,
    autoHeight: true,
  };
  set(boardAtom, { ...board, placements: [...board.placements, placement] });
  set(selectedPlacementIdAtom, placement.id);
  set(editingPlacementIdAtom, null);
  return placement.id;
});

export const createBoardNoteAtom = atom(null, (get, set, center: { x: number; y: number }) => {
  if (!get(boardAtom) || !get(notesReadyAtom)) return;
  const noteId = set(createNoteAtom);
  if (!noteId) return;
  const placementId = set(addNotePlacementAtom, noteId, center);
  set(activeDocumentAtom, "board");
  if (placementId) set(editingPlacementIdAtom, placementId);
});

export const addImagePlacementAtom = atom(null, (get, set, image: { imageId: string; alt: string; width: number; height: number }, center: { x: number; y: number }) => {
  const board = get(boardAtom);
  if (!board) return;
  const scale = Math.min(1, 360 / image.width, 280 / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const placement: ImagePlacement = {
    id: crypto.randomUUID(),
    imageId: image.imageId,
    alt: image.alt,
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
  };
  set(boardAtom, { ...board, placements: [...board.placements, placement] });
  set(selectedPlacementIdAtom, placement.id);
  set(editingPlacementIdAtom, null);
});

export const updatePlacementAtom = atom(null, (get, set, placement: BoardPlacement) => {
  const board = get(boardAtom);
  if (!board) return;
  set(boardAtom, { ...board, placements: board.placements.map((item) => item.id === placement.id ? placement : item) });
});

export const removePlacementAtom = atom(null, (get, set, id: string) => {
  const board = get(boardAtom);
  if (!board) return;
  set(boardAtom, { ...board, placements: board.placements.filter((item) => item.id !== id) });
  if (get(selectedPlacementIdAtom) === id) set(selectedPlacementIdAtom, null);
  if (get(editingPlacementIdAtom) === id) set(editingPlacementIdAtom, null);
});
