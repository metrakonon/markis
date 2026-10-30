import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

export type BoardNoteFocus = { type: "title" } | { type: "body"; x: number; y: number };

export function focusBoardNote(editor: Editor, title: HTMLInputElement | null, target: BoardNoteFocus | null) {
  if (editor.isDestroyed || !editor.isEditable) return;
  if (target?.type === "title") {
    title?.focus({ preventScroll: true });
    return;
  }
  const position = target?.type === "body" ? editor.view.posAtCoords({ left: target.x, top: target.y })?.pos : undefined;
  editor.commands.setTextSelection(position ?? TextSelection.atEnd(editor.state.doc).from);
  editor.view.focus();
}
