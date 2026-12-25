import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { useSetAtom, useStore } from "jotai";
import { boardPoint } from "../features/boards/board-utils";
import { clipCenter, clipText, type BoardClip } from "../features/boards/board-clip";
import { copiedClipAtom } from "../store/board-clip-atoms";
import { boardAtom, createBoardNoteAtom, editingPlacementIdAtom } from "../store/board-atoms";

type Point = { x: number; y: number };

const clipType = "application/x-markis-board";
const editableSelector = "input:not([type=checkbox]), textarea, select, [contenteditable=true], [role=textbox]";
const modalSelector = "dialog[open], [role=dialog]:not(dialog), [role=alertdialog]:not(dialog), [role=menu]";

function clipboardImages(data: DataTransfer) {
  if (data.types.includes("text/rtf")) return [];
  return Array.from(data.files, (file) => file.name === "image.png" ? new File([file], "", { type: file.type }) : file);
}

type BoardClipboardOptions = {
  importFiles: (files: File[], point: Point) => Promise<void>;
  selectedClip: () => BoardClip | null;
  insertCopies: (clip: BoardClip, offset: Point, point: Point) => void;
  duplicate: (clip: BoardClip) => void;
};

export function useBoardClipboard(surface: RefObject<HTMLDivElement | null>, { importFiles, selectedClip, insertCopies, duplicate }: BoardClipboardOptions) {
  const store = useStore();
  const createNote = useSetAtom(createBoardNoteAtom);
  const pointer = useRef<Point | null>(null);
  const previous = useRef<Point & { count: number }>(null);
  const middleClicked = useRef(false);

  const acceptsShortcut = (target: EventTarget | null) => target instanceof Element &&
    (target === document.body || Boolean(target.closest(".board-view"))) &&
    !target.closest(editableSelector) && !document.querySelector(modalSelector) && !store.get(editingPlacementIdAtom);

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

  const handleCopy = useEffectEvent((event: ClipboardEvent) => {
    const focused = document.activeElement;
    if (event.defaultPrevented || !event.clipboardData || !acceptsShortcut(focused)) return;
    if (focused === document.body && !window.getSelection()?.isCollapsed) return;
    const clip = selectedClip();
    if (!clip) return;
    event.preventDefault();
    const id = crypto.randomUUID();
    store.set(copiedClipAtom, { id, clip });
    event.clipboardData.setData(clipType, id);
    event.clipboardData.setData("text/plain", clipText(clip));
  });

  const handleDuplicate = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "KeyD" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    if (event.defaultPrevented || event.isComposing || !acceptsShortcut(event.target)) return;
    const clip = selectedClip();
    if (!clip) return;
    event.preventDefault();
    if (event.repeat) return;
    duplicate(clip);
  });

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const { target, clipboardData } = event;
    if (event.defaultPrevented || !clipboardData || !acceptsShortcut(target)) return;

    const copied = store.get(copiedClipAtom);
    if (copied && clipboardData.getData(clipType) === copied.id) {
      const point = pastePoint();
      if (!point) return;
      event.preventDefault();
      const center = clipCenter(copied.clip);
      insertCopies(copied.clip, { x: point.x - center.x, y: point.y - center.y }, point);
      return;
    }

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
    const copy = (event: ClipboardEvent) => handleCopy(event);
    const paste = (event: ClipboardEvent) => handlePaste(event);
    const pressKey = (event: KeyboardEvent) => handleDuplicate(event);
    const trackPress = (event: PointerEvent) => {
      middleClicked.current = event.button === 1 && event.target instanceof Node && Boolean(surface.current?.contains(event.target));
    };
    const clearPress = () => { middleClicked.current = false; };
    const blockMiddleClickPaste = (event: ClipboardEvent) => {
      if (!middleClicked.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const track = (event: PointerEvent) => { pointer.current = { x: event.clientX, y: event.clientY }; };
    document.addEventListener("copy", copy);
    document.addEventListener("paste", paste);
    document.addEventListener("keydown", pressKey);
    window.addEventListener("pointermove", track, { passive: true });
    window.addEventListener("pointerdown", trackPress, true);
    window.addEventListener("keydown", clearPress, true);
    window.addEventListener("paste", blockMiddleClickPaste, true);
    return () => {
      document.removeEventListener("copy", copy);
      document.removeEventListener("paste", paste);
      document.removeEventListener("keydown", pressKey);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", trackPress, true);
      window.removeEventListener("keydown", clearPress, true);
      window.removeEventListener("paste", blockMiddleClickPaste, true);
    };
  }, [surface]);
}
