import type { Editor, JSONContent } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import type { BoardStroke } from "../boards/types";

export const NOTE_DRAWING_WIDTH = 640;

export function noteDrawingStrokes(document?: JSONContent): BoardStroke[] {
  return document?.attrs?.drawingStrokes ?? [];
}

export function noteDrawingHeight(strokes: BoardStroke[]) {
  return strokes.reduce((height, stroke) => stroke.points.reduce((extent, point) => Math.max(extent, point.y + stroke.width / 2), height), 0);
}

export function changeNoteDrawing(editor: Editor, strokes: BoardStroke[]) {
  if (editor.isDestroyed || !editor.isEditable) return;
  editor.view.dispatch(closeHistory(editor.state.tr).setDocAttribute("drawingStrokes", strokes));
  editor.view.dispatch(closeHistory(editor.state.tr));
}
