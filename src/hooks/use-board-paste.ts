import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { useSetAtom, useStore } from "jotai";
import { boardPoint } from "../features/boards/board-utils";
import { boardAtom, createBoardNoteAtom, editingPlacementIdAtom } from "../store/board-atoms";

type Point = { x: number; y: number };

const editableSelector = "input, textarea, select, [contenteditable=true], [role=textbox]";
const modalSelector = "dialog[open], [role=dialog]:not(dialog), [role=alertdialog]:not(dialog), [role=menu]";

function clipboardImages(data: DataTransfer) {
  if (data.types.includes("text/rtf")) return [];
  return Array.from(data.files, (file) => file.name === "image.png" ? new File([file], "", { type: file.type }) : file);
}

export function useBoardPaste(surface: RefObject<HTMLDivElement | null>, importFiles: (files: File[], point: Point) => Promise<void>) {
  const store = useStore();
  const createNote = useSetAtom(createBoardNoteAtom);
  const pointer = useRef<Point | null>(null);
  const previous = useRef<Point & { count: number }>(null);

  const pastePoint = () => {
    const board = store.get(boardAtom);
    const element = surface.current;
    if (!board || !element) return null;
    const bounds = element.getBoundingClientRect();
    const hit = pointer.current && document.elementFromPoint(pointer.current.x, pointer.current.y);
    const overBoard = hit && element.contains(hit) && !hit.closest("[data-board-overlay]");
    const { x, y } = boardPoint(board.viewport, overBoard && pointer.current
      ? { x: pointer.current.x - bounds.left, y: pointer.current.y - bounds.top }
      : { x: bounds.width / 2, y: bounds.height / 2 });
    const count = previous.current?.x === x && previous.current.y === y ? previous.current.count + 1 : 0;
    previous.current = { x, y, count };
    return { x: x + count * 24, y: y + count * 24 };
  };

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const { target, clipboardData } = event;
    if (event.defaultPrevented || !clipboardData || !(target instanceof Element)) return;
    if (target !== document.body && !target.closest(".board-view")) return;
    if (target.closest(editableSelector) || document.querySelector(modalSelector) || store.get(editingPlacementIdAtom)) return;

    const images = clipboardImages(clipboardData);
    const text = clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").trim();
    if (!images.length && !text) return;
    const point = pastePoint();
    if (!point) return;
    event.preventDefault();
    if (images.length) void importFiles(images, point);
    else createNote(point, undefined, text);
  });

  useEffect(() => {
    const paste = (event: ClipboardEvent) => handlePaste(event);
    const track = (event: PointerEvent) => { pointer.current = { x: event.clientX, y: event.clientY }; };
    document.addEventListener("paste", paste);
    window.addEventListener("pointermove", track, { passive: true });
    return () => {
      document.removeEventListener("paste", paste);
      window.removeEventListener("pointermove", track);
    };
  }, []);
}
