import { useEffect, useRef, type RefObject } from "react";
import { useStore } from "jotai";
import { boardPoint, zoomBoard } from "../features/boards/board-utils";
import { fitBoard } from "../features/boards/fit-board";
import type { Board, BoardViewport } from "../features/boards/types";
import { boardAtom } from "../store/board-state-atoms";

const DURATION = 150;

type Glide = { frame: number; boardId: string; target: BoardViewport; viewport: BoardViewport };

export function useBoardZoom(surface: RefObject<HTMLDivElement | null>) {
  const store = useStore();
  const glide = useRef<Glide | null>(null);

  useEffect(() => () => {
    if (glide.current) window.cancelAnimationFrame(glide.current.frame);
  }, []);

  const moveTo = (createTarget: (board: Board, size: { width: number; height: number }, viewport: BoardViewport) => BoardViewport) => {
    const board = store.get(boardAtom);
    const size = surface.current?.getBoundingClientRect();
    if (!board || !size) return;
    const active = glide.current;
    if (active) window.cancelAnimationFrame(active.frame);
    glide.current = null;
    const from = board.viewport;
    const continuing = active?.boardId === board.id && active.viewport === from;
    const target = createTarget(board, size, continuing ? active.target : from);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      store.set(boardAtom, { ...board, viewport: target });
      return;
    }

    const middle = { x: size.width / 2, y: size.height / 2 };
    const start = boardPoint(from, middle);
    const end = boardPoint(target, middle);
    const began = performance.now();
    const run: Glide = { frame: 0, boardId: board.id, target, viewport: from };
    const step = (now: number) => {
      const current = store.get(boardAtom);
      if (!current || current.id !== run.boardId || current.viewport !== run.viewport) {
        glide.current = null;
        return;
      }
      const progress = Math.min(1, Math.max(0, (now - began) / DURATION));
      const eased = 1 - (1 - progress) ** 3;
      const zoom = from.zoom * (target.zoom / from.zoom) ** eased;
      run.viewport = progress === 1 ? target : {
        x: middle.x - (start.x + (end.x - start.x) * eased) * zoom,
        y: middle.y - (start.y + (end.y - start.y) * eased) * zoom,
        zoom,
      };
      store.set(boardAtom, { ...current, viewport: run.viewport });
      if (progress === 1) glide.current = null;
      else run.frame = window.requestAnimationFrame(step);
    };
    glide.current = run;
    run.frame = window.requestAnimationFrame(step);
  };

  return {
    zoomTo: (nextZoom: (zoom: number) => number) => moveTo((_board, size, viewport) =>
      zoomBoard(viewport, nextZoom(viewport.zoom), { x: size.width / 2, y: size.height / 2 })),
    fit: () => moveTo((board, size) => fitBoard(board, size)),
  };
}
