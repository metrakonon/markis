import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";

export function useEditorHistory(editor: Editor | null) {
  const state = useEditorState({ editor, selector: ({ editor }) => ({
    canUndo: Boolean(editor && !editor.isDestroyed && editor.can().undo()),
    canRedo: Boolean(editor && !editor.isDestroyed && editor.can().redo()),
  }) });

  return {
    canUndo: Boolean(state?.canUndo),
    canRedo: Boolean(state?.canRedo),
    travel: (direction: "undo" | "redo") => {
      if (!editor || editor.isDestroyed || !editor.isEditable) return;
      if (direction === "undo") editor.commands.undo();
      else editor.commands.redo();
    },
  };
}
