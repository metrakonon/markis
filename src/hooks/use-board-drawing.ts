import { useSetAtom } from "jotai";
import type { BoardStroke, BoardViewport } from "../features/boards/types";
import { changeBoardContentAtom } from "../store/board-history-atoms";
import { useDrawing } from "./use-drawing";

export function useBoardDrawing(strokes: BoardStroke[], viewport: BoardViewport) {
  const change = useSetAtom(changeBoardContentAtom);
  return useDrawing(strokes, viewport, (next) => change({ strokes: next }));
}
