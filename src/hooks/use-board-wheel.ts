import { useEffect } from "react";
import type { RefObject } from "react";
import { useStore } from "jotai";
import { boardAtom } from "../store/board-atoms";
import { wheelZoom } from "../features/boards/board-utils";

export function useBoardWheel(surface: RefObject<HTMLDivElement | null>, ready: boolean) {
  const store = useStore();

  useEffect(() => {
    const element = surface.current;
    if (!ready || !element) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-board-overlay]")) return;
      if (event.target instanceof Element && event.target.closest('[data-board-editor="true"]') && !event.ctrlKey) return;
      const board = store.get(boardAtom);
      if (!board) return;
      event.preventDefault();
      const bounds = element.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1);
      store.set(boardAtom, {
        ...board,
        viewport: wheelZoom(board.viewport, delta, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }),
      });
    };

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [surface, ready, store]);
}
