import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { ResizeDirection } from "../../features/boards/board-utils";
import { changeCropArea, cropImage, wholeImageFrame } from "../../features/boards/image-crop";
import type { SnapFrame } from "../../features/boards/snap-guides";
import type { ImagePlacement } from "../../features/boards/types";
import { useTranslation } from "../../hooks/use-translation";
import { MenuIcon } from "../ui/MenuIcon";
import { BoardPlacementActions } from "./BoardPlacementActions";
import { BoardResizeHandles } from "./BoardResize";

type BoardImageCropProps = {
  placement: ImagePlacement;
  source: string;
  zoom: number;
  onChange: (placement: ImagePlacement) => void;
  onEnd: () => void;
};

type CropDrag = { pointerId: number; x: number; y: number; area: SnapFrame; direction: ResizeDirection | null };

export function BoardImageCrop({ placement, source, zoom, onChange, onEnd }: BoardImageCropProps) {
  const t = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<CropDrag | null>(null);
  const finished = useRef(false);
  const [image] = useState(() => wholeImageFrame(placement));
  const [initialArea] = useState<SnapFrame>(() => ({ x: placement.x, y: placement.y, width: placement.width, height: placement.height }));
  const [area, setArea] = useState(initialArea);
  const left = area.x - image.x;
  const top = area.y - image.y;
  const right = image.width - left - area.width;
  const bottom = image.height - top - area.height;

  useLayoutEffect(() => container.current?.focus({ preventScroll: true }), []);

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const changed = (["x", "y", "width", "height"] as const).some((key) => Math.abs(area[key] - initialArea[key]) > 0.01);
    if (save && changed) onChange(cropImage(placement, image, area));
    onEnd();
  };

  const finishAndFocus = (save: boolean) => {
    const parent = container.current?.parentElement;
    finish(save);
    parent?.focus({ preventScroll: true });
  };

  const start = (event: PointerEvent<HTMLElement>, direction: ResizeDirection | null) => {
    event.stopPropagation();
    if (event.button !== 0 || drag.current) return;
    container.current?.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, area, direction };
  };

  const stop = (event: PointerEvent<HTMLElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  return (
    <div ref={container} className="board-image-crop" tabIndex={-1} role="group" aria-label={t("Crop image")} data-board-overlay
      style={{ left: image.x - placement.x, top: image.y - placement.y, width: image.width, height: image.height }}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) finish(true);
      }}
      onDoubleClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => {
        const current = drag.current;
        if (current?.pointerId !== event.pointerId) return;
        setArea(changeCropArea(current.area, image, (event.clientX - current.x) / zoom, (event.clientY - current.y) / zoom, current.direction));
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          event.preventDefault();
          finishAndFocus(false);
          return;
        }
        if (event.target instanceof Element && event.target.closest(".board-placement-actions")) return;
        if (event.key === "Enter") {
          event.preventDefault();
          finishAndFocus(true);
          return;
        }
        const step = event.shiftKey ? 20 : 5;
        const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!delta) return;
        event.preventDefault();
        setArea(changeCropArea(area, image, delta[0], delta[1], null));
      }}>
      <img src={source} alt="" draggable={false} className="board-crop-hidden" />
      <img src={source} alt={placement.title} draggable={false} style={{ clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px)` }} />
      <div className="board-crop-area" style={{ left, top, width: area.width, height: area.height }} onPointerDown={(event) => start(event, null)}>
        <BoardResizeHandles label="Crop image {direction}" onStart={start}
          onStep={(direction, dx, dy) => setArea(changeCropArea(area, image, dx, dy, direction))} />
        <BoardPlacementActions label={t("Crop image")}>
          <button type="button" aria-label={t("Reset crop")} title={t("Reset crop")} onClick={() => setArea(image)}><MenuIcon name="reset" /></button>
          <button type="button" aria-label={t("Done")} title={t("Done")} onClick={() => finishAndFocus(true)}><MenuIcon name="done" /></button>
        </BoardPlacementActions>
      </div>
    </div>
  );
}
