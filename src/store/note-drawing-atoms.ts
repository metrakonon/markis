import { atom } from "jotai";
import type { DrawingTool } from "../features/boards/types";

export const noteDrawingToolAtom = atom<DrawingTool>("select");
export const noteDrawingColorAtom = atom("#8b5cf6");
export const noteDrawingWidthAtom = atom(3);
