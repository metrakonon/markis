import type { PointerEvent } from "react";
import type { BoardPlacement } from "../../features/boards/types";
import { changePlacement, type ResizeDirection } from "../../features/boards/board-utils";
import { useTranslation } from "../../hooks/use-translation";

export function BoardResize<T extends BoardPlacement>({ placement, onStart, onChange }: {
  placement: T;
  onStart: (event: PointerEvent<HTMLElement>, placement: T, resize: ResizeDirection) => void;
  onChange: (placement: T) => void;
}) {
  return <BoardResizeHandles
    label={"items" in placement ? "Resize checklist {direction}" : "imageId" in placement ? "Resize image {direction}" : "Resize note {direction}"}
    onStart={(event, direction) => onStart(event, placement, direction)}
    onStep={(direction, dx, dy) => onChange(changePlacement(placement, dx, dy, 1, direction))}
  />;
}

export function BoardResizeHandles({ label, onStart, onStep }: {
  label: "Resize checklist {direction}" | "Resize note {direction}" | "Resize image {direction}" | "Resize group {direction}";
  onStart: (event: PointerEvent<HTMLElement>, direction: ResizeDirection) => void;
  onStep: (direction: ResizeDirection, dx: number, dy: number) => void;
}) {
  const t = useTranslation();
  return (["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const).map((direction) => (
    <button
      key={direction}
      type="button"
      className={`board-note-resize board-note-resize-${direction}`}
      aria-label={t(label, { direction: t({ n: "top", ne: "top right", e: "right", se: "bottom right", s: "bottom", sw: "bottom left", w: "left", nw: "top left" }[direction]) })}
      onPointerDown={(event) => onStart(event, direction)}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const delta = directions[event.key];
        if (!delta) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? 20 : 5;
        onStep(direction, delta[0] * step, delta[1] * step);
      }}
    />
  ));
}
