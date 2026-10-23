import { atom } from "jotai";
import type { BoardPlacement, BoardStroke } from "../features/boards/types";
import { boardAtom, editingPlacementIdAtom, selectedPlacementIdAtom } from "./board-state-atoms";

type BoardContent = { placements: BoardPlacement[]; strokes: BoardStroke[] };
type BoardHistory = { past: BoardContent[]; future: BoardContent[] };
const historiesAtom = atom<Record<string, BoardHistory>>({});
const emptyHistory: BoardHistory = { past: [], future: [] };

export const boardHistoryAtom = atom((get) => {
  const board = get(boardAtom);
  return board ? get(historiesAtom)[board.id] ?? emptyHistory : emptyHistory;
});

export const changeBoardContentAtom = atom(null, (get, set, changes: Partial<BoardContent>) => {
  const board = get(boardAtom);
  if (!board) return;
  const history = get(boardHistoryAtom);
  const current = { placements: board.placements, strokes: board.strokes ?? [] };
  if (Object.entries(changes).every(([key, value]) => current[key as keyof BoardContent] === value)) return;
  set(historiesAtom, { ...get(historiesAtom), [board.id]: { past: [...history.past, current].slice(-100), future: [] } });
  set(boardAtom, { ...board, ...changes });
});

export const travelBoardHistoryAtom = atom(null, (get, set, direction: "undo" | "redo") => {
  const board = get(boardAtom);
  if (!board) return;
  const history = get(boardHistoryAtom);
  const source = direction === "undo" ? history.past : history.future;
  const content = source.at(-1);
  if (!content) return;
  const current = { placements: board.placements, strokes: board.strokes ?? [] };
  const next = direction === "undo"
    ? { past: source.slice(0, -1), future: [...history.future, current] }
    : { past: [...history.past, current], future: source.slice(0, -1) };
  set(historiesAtom, { ...get(historiesAtom), [board.id]: next });
  set(boardAtom, { ...board, ...content });
  if (!content.placements.some((item) => item.id === get(selectedPlacementIdAtom))) set(selectedPlacementIdAtom, null);
  if (!content.placements.some((item) => item.id === get(editingPlacementIdAtom))) set(editingPlacementIdAtom, null);
});

export const clearBoardHistoryAtom = atom(null, (get, set, id: string) => {
  const histories = { ...get(historiesAtom) };
  delete histories[id];
  set(historiesAtom, histories);
});
