import { atom } from "jotai";
import type { Board } from "../features/boards/types";
import { boardsAtom } from "./board-library-atoms";
import { boardAtom, updateBoardAtom } from "./board-state-atoms";
import { recordEditAtom } from "./edit-history-atoms";

type BoardChanges = Partial<Pick<Board, "groups" | "connections" | "placements" | "strokes" | "background" | "title">>;

export const changeBoardContentAtom = atom(null, (get, set, changes: BoardChanges, id = get(boardAtom)?.id) => {
  const board = get(boardsAtom).find((item) => item.id === id);
  if (!board) return;
  const keys = Object.keys(changes) as (keyof BoardChanges)[];
  if (keys.every((key) => board[key] === changes[key])) return;
  const before = Object.fromEntries(keys.map((key) => [key, board[key]])) as BoardChanges;
  set(recordEditAtom, {
    available: (get) => get(boardsAtom).some((item) => item.id === board.id),
    undo: (set) => set(updateBoardAtom, board.id, before),
    redo: (set) => set(updateBoardAtom, board.id, changes),
  });
  set(updateBoardAtom, board.id, changes);
});
