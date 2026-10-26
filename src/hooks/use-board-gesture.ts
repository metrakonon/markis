import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { BoardViewport, BoardPlacement } from "../features/boards/types";
import type { ResizeDirection } from "../features/boards/board-utils";
import { changePlacement } from "../features/boards/board-utils";

type Gesture = {
  target: HTMLElement;
  pointerId: number;
  x: number;
  y: number;
  viewport: BoardViewport;
  placement?: BoardPlacement;
  resize: boolean | ResizeDirection;
};

type Preview = { viewport?: BoardViewport; placement?: BoardPlacement };

export function useBoardGesture(
  viewport: BoardViewport,
  commitViewport: (viewport: BoardViewport) => void,
  commitPlacement: (placement: BoardPlacement) => void,
) {
  const gesture = useRef<Gesture | null>(null);
  const latest = useRef<Preview>({});
  const [preview, setPreview] = useState<Preview>({});
  const [panning, setPanning] = useState(false);

  const start = (event: PointerEvent<HTMLElement>, placement?: BoardPlacement, resize: boolean | ResizeDirection = false) => {
    if ((event.button !== 0 && (event.button !== 1 || placement)) || gesture.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { target: event.currentTarget, pointerId: event.pointerId, x: event.clientX, y: event.clientY, viewport, placement, resize };
    latest.current = {};
    setPanning(!placement);
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!latest.current.placement && !latest.current.viewport && Math.hypot(dx, dy) < 4) return;
    const next: Preview = current.placement
      ? { placement: changePlacement(current.placement, dx, dy, current.viewport.zoom, current.resize) }
      : { viewport: { ...current.viewport, x: current.viewport.x + dx, y: current.viewport.y + dy } };
    latest.current = next;
    setPreview(next);
  };

  const cancel = () => {
    const current = gesture.current;
    gesture.current = null;
    if (current?.target.hasPointerCapture(current.pointerId)) current.target.releasePointerCapture(current.pointerId);
    latest.current = {};
    setPreview({});
    setPanning(false);
  };

  const finish = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId !== event.pointerId) return;
    if (latest.current.viewport) commitViewport(latest.current.viewport);
    if (latest.current.placement) commitPlacement(latest.current.placement);
    cancel();
  };

  return {
    preview,
    panning,
    start,
    handlers: { onPointerMove: move, onPointerUp: finish, onPointerCancel: cancel, onLostPointerCapture: cancel },
  };
}
