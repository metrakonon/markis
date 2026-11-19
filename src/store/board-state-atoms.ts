import { atom } from "jotai";
import type { Board } from "../features/boards/types";
import { boardsAtom } from "./board-library-atoms";
import { selectedBoardIdAtom } from "./layout-atoms";
import { expandMinimapArea } from "../features/boards/board-utils";

export const updateBoardAtom = atom(null, (get, set, id: string, changes: Partial<Board>) => {
  const current = get(boardsAtom).find((board) => board.id === id);
  if (!current) return;
  const next = { ...current, ...changes };
  const minimapArea = expandMinimapArea(current.minimapArea, next.placements);
  set(boardsAtom, (boards) => boards.map((board) => board.id === id ? { ...next, minimapArea } : board));
  if (changes.placements && id === get(selectedBoardIdAtom)) {
    if (!next.placements.some((item) => item.id === get(selectedPlacementIdAtom))) set(selectedPlacementIdAtom, null);
    if (!next.placements.some((item) => item.id === get(editingPlacementIdAtom))) set(editingPlacementIdAtom, null);
  }
});

export const boardAtom = atom(
  (get): Board | null => get(boardsAtom).find((board) => board.id === get(selectedBoardIdAtom)) ?? null,
  (get, set, update: Board | ((current: Board | null) => Board | null)) => {
    const current = get(boardAtom);
    if (!current) return;
    const next = typeof update === "function" ? update(current) : update;
    if (!next || next.id !== current.id) return;
    set(updateBoardAtom, current.id, next);
  },
);
export const boardErrorAtom = atom("");
export const selectedPlacementIdAtom = atom<string | null>(null);
export const editingPlacementIdAtom = atom<string | null>(null);

