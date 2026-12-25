import type { RefObject } from "react";
import { DEFAULT_BOARD_ZOOM, MAX_BOARD_ZOOM, MIN_BOARD_ZOOM, nextBoardZoom } from "../../features/boards/board-utils";
import { useBoardZoom } from "../../hooks/use-board-zoom";
import { useTranslation } from "../../hooks/use-translation";
import { BoardActionIcon } from "./BoardActionIcon";

export function BoardZoom({ surface, zoom }: { surface: RefObject<HTMLDivElement | null>; zoom: number }) {
  const t = useTranslation();
  const { zoomTo, fit } = useBoardZoom(surface);

  return (
    <div className="board-zoom board-floating-panel" data-board-overlay onPointerDown={(event) => event.stopPropagation()} role="group" aria-label={t("Board zoom")}>
      <button type="button" aria-label={t("Zoom out")} title={t("Zoom out")} disabled={zoom <= MIN_BOARD_ZOOM} onClick={() => zoomTo((current) => nextBoardZoom(current, "out"))}>
        <BoardActionIcon><path d="M6 12h12" /></BoardActionIcon>
      </button>
      <button type="button" className="board-zoom-value" title={t("Reset zoom to 100%")} onClick={() => zoomTo(() => DEFAULT_BOARD_ZOOM)}>
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" aria-label={t("Zoom in")} title={t("Zoom in")} disabled={zoom >= MAX_BOARD_ZOOM} onClick={() => zoomTo((current) => nextBoardZoom(current, "in"))}>
        <BoardActionIcon><path d="M12 6v12M6 12h12" /></BoardActionIcon>
      </button>
      <span className="board-controls-divider" aria-hidden="true" />
      <button type="button" aria-label={t("Fit to board")} title={t("Fit to board")} onClick={fit}>
        <BoardActionIcon><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" /></BoardActionIcon>
      </button>
    </div>
  );
}
