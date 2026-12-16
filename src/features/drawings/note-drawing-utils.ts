import type { JSONContent } from "@tiptap/core";
import type { BoardStroke } from "../boards/types";

export const NOTE_DRAWING_WIDTH = 640;

export function noteDrawingStrokes(document?: JSONContent): BoardStroke[] {
  return document?.attrs?.drawingStrokes ?? [];
}

export function noteDrawingHeight(strokes: BoardStroke[]) {
  return strokes.reduce((height, stroke) => stroke.points.reduce((extent, point) => Math.max(extent, point.y + stroke.width / 2), height), 0);
}
