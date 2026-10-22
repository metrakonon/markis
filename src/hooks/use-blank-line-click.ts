import { useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import type { Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import { TextSelection } from "@tiptap/pm/state";

type PendingClick = {
  editor: Editor;
  x: number;
  y: number;
  lineCount: number;
};

export function useBlankLineClick(editor: Editor | null) {
  const pendingClick = useRef<PendingClick | null>(null);

  const cancelClick = () => {
    pendingClick.current = null;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    cancelClick();

    if (
      !editor ||
      editor.isDestroyed ||
      !editor.isEditable ||
      event.button !== 0 ||
      event.shiftKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    const lastBlock = editor.view.dom.lastElementChild;

    if (!(lastBlock instanceof HTMLElement)) return;

    const bottom = lastBlock.getBoundingClientRect().bottom;

    if (event.clientY < bottom) return;

    const styles = window.getComputedStyle(lastBlock);

    const lineHeight =
      Number.parseFloat(styles.lineHeight) ||
      Number.parseFloat(styles.fontSize) * 1.75;

    if (!Number.isFinite(lineHeight) || lineHeight <= 0) return;

    pendingClick.current = {
      editor,
      x: event.clientX,
      y: event.clientY,
      lineCount: Math.floor((event.clientY - bottom) / lineHeight) + 1,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pending = pendingClick.current;

    if (!pending) return;

    const distance = Math.hypot(
      event.clientX - pending.x,
      event.clientY - pending.y,
    );

    if (distance > 5) {
      cancelClick();
    }
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const pending = pendingClick.current;

    cancelClick();

    if (
      !pending ||
      !editor ||
      pending.editor !== editor ||
      editor.isDestroyed ||
      !editor.isEditable ||
      event.button !== 0 ||
      event.shiftKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 5
    ) {
      return;
    }

    const end = editor.state.doc.content.size;

    const marks =
      editor.state.storedMarks ??
      TextSelection.atEnd(editor.state.doc).$from.marks();

    const paragraphs = Array.from({ length: pending.lineCount }, () => ({
      type: "paragraph",
    }));

    event.preventDefault();

    editor
      .chain()
      .command(({ tr }) => {
        closeHistory(tr);
        return true;
      })
      .focus("end")
      .insertContentAt(end, paragraphs)
      .command(({ tr }) => {
        tr.setStoredMarks(marks);
        return true;
      })
      .run();

    editor.view.dispatch(closeHistory(editor.state.tr));
  };

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerCancel: cancelClick,
    onClick: handleClick,
  };
}
