import { useEffect } from "react";
import { useSetAtom } from "jotai";
import { endTypingGroupAtom, travelEditHistoryAtom } from "../store/edit-history-atoms";

function usesNativeHistory(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  const field = target.closest("input, textarea, select, [contenteditable=true]");
  return Boolean(field && !field.matches("[data-note-title-id], .markis-editor"));
}

export function useEditHistoryShortcuts() {
  const travel = useSetAtom(travelEditHistoryAtom);
  const endTyping = useSetAtom(endTypingGroupAtom);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      if (usesNativeHistory(event.target) || document.querySelector('[role="alertdialog"]')) return;
      event.preventDefault();
      travel(key === "y" || event.shiftKey ? "redo" : "undo");
    };
    const onEditorKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest(".markis-editor, [data-note-title-id]")) {
        onKeyDown(event);
      }
    };
    const onBeforeInput = (event: InputEvent) => {
      if (event.defaultPrevented || !event.cancelable || usesNativeHistory(event.target)) return;
      if (event.inputType !== "historyUndo" && event.inputType !== "historyRedo") return;
      event.preventDefault();
      travel(event.inputType === "historyUndo" ? "undo" : "redo");
    };
    window.addEventListener("keydown", onEditorKeyDown, true);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("beforeinput", onBeforeInput, true);
    document.addEventListener("pointerdown", endTyping, true);
    document.addEventListener("focusin", endTyping, true);
    return () => {
      window.removeEventListener("keydown", onEditorKeyDown, true);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("beforeinput", onBeforeInput, true);
      document.removeEventListener("pointerdown", endTyping, true);
      document.removeEventListener("focusin", endTyping, true);
    };
  }, [endTyping, travel]);
}
