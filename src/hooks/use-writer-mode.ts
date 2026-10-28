import { useEffect } from "react";
import { useAtom, useAtomValue } from "jotai";
import { activeDocumentAtom, selectedBoardIdAtom, writerChromeVisibleAtom, writerModeAtom } from "../store/layout-atoms";
import { boardsAtom } from "../store/board-library-atoms";
import { notesAtom, selectedNoteIdAtom } from "../store/note-atoms";

const IDLE_DELAY = 2000;
const CHROME = '[data-writer-chrome], [data-writer-overlay], [role="dialog"], [role="alertdialog"], [role="menu"]';
const OVERLAYS = '[data-writer-overlay], [role="dialog"], [role="alertdialog"], [role="menu"]';

export function useWriterMode() {
  const [enabled, setEnabled] = useAtom(writerModeAtom);
  const documentType = useAtomValue(activeDocumentAtom);
  const noteId = useAtomValue(selectedNoteIdAtom);
  const notes = useAtomValue(notesAtom);
  const boardId = useAtomValue(selectedBoardIdAtom);
  const boards = useAtomValue(boardsAtom);
  const [visible, setVisible] = useAtom(writerChromeVisibleAtom);
  const eligible = documentType === "note"
    ? notes.some((note) => note.id === noteId)
    : boards.some((board) => board.id === boardId);
  const active = enabled && eligible;

  useEffect(() => {
    if (enabled && !eligible) setEnabled(false);
  }, [enabled, eligible, setEnabled]);

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof window.setTimeout>;
    let pointer: { x: number; y: number } | null = null;
    let pressed = false;
    const inChrome = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest(CHROME));
    const hasOverlay = () => Boolean(document.querySelector(OVERLAYS));
    const keepVisible = () => pressed || hasOverlay() || inChrome(document.activeElement);
    const scheduleHide = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (keepVisible()) {
          setVisible(true);
          scheduleHide();
        } else setVisible(false);
      }, IDLE_DELAY);
    };
    const reveal = () => { setVisible(true); scheduleHide(); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (pointer?.x === event.clientX && pointer.y === event.clientY) return;
      pointer = { x: event.clientX, y: event.clientY };
      reveal();
    };
    const press = () => { pressed = true; reveal(); };
    const release = () => { pressed = false; scheduleHide(); };
    const focus = (event: FocusEvent) => {
      if (inChrome(event.target)) reveal();
      else scheduleHide();
    };
    const input = (event: InputEvent) => {
      if (inChrome(event.target) || hasOverlay()) return;
      window.clearTimeout(timer);
      setVisible(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Tab") reveal();
      else if (event.key === "Escape" && !hasOverlay()) setEnabled(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || hasOverlay()) return;
      if (inChrome(event.target) && event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setEnabled(false);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerdown", press);
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", scheduleHide);
    document.addEventListener("beforeinput", input);
    document.addEventListener("keydown", key);
    document.addEventListener("keydown", escape, true);
    window.addEventListener("blur", release);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", scheduleHide);
      document.removeEventListener("beforeinput", input);
      document.removeEventListener("keydown", key);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("blur", release);
    };
  }, [active, setEnabled, setVisible]);

  return { active, visible: !active || visible };
}
