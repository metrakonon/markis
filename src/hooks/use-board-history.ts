import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { useAtomValue, useSetAtom } from "jotai";
import { editingPlacementIdAtom } from "../store/board-state-atoms";
import { boardHistoryAtom, travelBoardHistoryAtom } from "../store/board-history-atoms";

export function useBoardHistory() {
  const { editor } = useCurrentEditor();
  const editing = useAtomValue(editingPlacementIdAtom);
  const history = useAtomValue(boardHistoryAtom);
  const travel = useSetAtom(travelBoardHistoryAtom);
  const editorHistory = useEditorState({
    editor,
    selector: ({ editor }) => ({
      undo: Boolean(editor && !editor.isDestroyed && editor.can().undo()),
      redo: Boolean(editor && !editor.isDestroyed && editor.can().redo()),
    }),
  });
  const editingNote = Boolean(editing && editor?.isEditable && !editor.isDestroyed);

  return {
    canUndo: editingNote ? Boolean(editorHistory?.undo) : history.past.length > 0,
    canRedo: editingNote ? Boolean(editorHistory?.redo) : history.future.length > 0,
    travel: (direction: "undo" | "redo") => {
      if (editingNote && editor) {
        const chain = editor.chain().focus();
        if (direction === "undo") chain.undo().run();
        else chain.redo().run();
      } else travel(direction);
    },
  };
}
