import { atom } from "jotai";
import type { Board } from "../features/boards/types";

export const boardsAtom = atom<Board[]>([]);
export const boardsReadyAtom = atom(false);
