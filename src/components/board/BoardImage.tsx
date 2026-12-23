import { useTranslation } from "../../hooks/use-translation";
import type { CSSProperties, PointerEvent } from "react";
import type { BoardPlacement, ImagePlacement } from "../../features/boards/types";
import { changePlacement } from "../../features/boards/board-utils";
import { useStoredImage } from "../../hooks/use-stored-image";
import { TrashIcon } from "../ui/TrashIcon";

type BoardImageProps = {
  placement: ImagePlacement;
  selected: boolean;
  zoom: number;
  onSelect: () => void;
  onRemove: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: BoardPlacement, resize?: boolean) => void;
  onChange: (placement: BoardPlacement) => void;
};

export function BoardImage({ placement, selected, zoom, onSelect, onRemove, onStart, onChange }: BoardImageProps) {
  const t = useTranslation();
  const { source, failed, markFailed } = useStoredImage(placement.imageId);

  return (
    <figure
      className={`board-image${selected ? " is-selected" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, "--board-control-scale": 1 / zoom } as CSSProperties}
      tabIndex={0}
      aria-label={placement.alt || t("Image")}
      onFocus={onSelect}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        event.currentTarget.focus({ preventScroll: true });
        onStart(event, placement);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          onRemove();
          return;
        }
        const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const direction = directions[event.key];
        if (!direction) return;
        event.preventDefault();
        const step = event.shiftKey ? 20 : 5;
        onChange(changePlacement(placement, direction[0] * step, direction[1] * step, 1, false));
      }}
    >
      {source && !failed ? <img src={source} alt={placement.alt} draggable={false} onError={markFailed} /> : <span role="status">{failed ? t("Image unavailable") : t("Loading image…")}</span>}
      {selected && <>
        <div className="board-placement-actions" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
        </div>
        <button
          type="button"
          className="board-note-resize board-note-resize-se"
          aria-label={t("Resize image")}
          title={t("Resize image")}
          onPointerDown={(event) => onStart(event, placement, true)}
          onKeyDown={(event) => {
            const directions: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
            const direction = directions[event.key];
            if (!direction) return;
            event.preventDefault();
            event.stopPropagation();
            onChange(changePlacement(placement, direction[0], direction[1], 1, true));
          }}
        />
      </>}
    </figure>
  );
}
