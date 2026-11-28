import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { BoardViewport, BoardPlacement } from "../features/boards/types";
import type { ResizeDirection } from "../features/boards/board-utils";
import { changePlacement, zoomBoard } from "../features/boards/board-utils";

type Point = { x: number; y: number };

type Gesture = {
  target: HTMLElement;
  pointerId: number;
  pointerType: string;
  point: Point;
  x: number;
  y: number;
  viewport: BoardViewport;
  placement?: BoardPlacement;
  resize: boolean | ResizeDirection;
};

type Pinch = {
  target: HTMLElement;
  pointerId: number;
  point: Point;
  center: Point;
  distance: number;
  viewport: BoardViewport;
  origin: Point;
};

const pointAt = (event: PointerEvent<HTMLElement>): Point => ({ x: event.clientX, y: event.clientY });
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distanceBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

type Preview = { viewport?: BoardViewport; placement?: BoardPlacement };

export function useBoardGesture(
  viewport: BoardViewport,
  commitViewport: (viewport: BoardViewport) => void,
  commitPlacement: (placement: BoardPlacement) => void,
) {
  const gesture = useRef<Gesture | null>(null);
  const pinch = useRef<Pinch | null>(null);
  const latest = useRef<Preview>({});
  const [preview, setPreview] = useState<Preview>({});
  const [panning, setPanning] = useState(false);

  const start = (event: PointerEvent<HTMLElement>, placement?: BoardPlacement, resize: boolean | ResizeDirection = false) => {
    if ((event.button !== 0 && (event.button !== 1 || placement)) || gesture.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { target: event.currentTarget, pointerId: event.pointerId, pointerType: event.pointerType, point: pointAt(event), x: event.clientX, y: event.clientY, viewport, placement, resize };
    latest.current = {};
    setPanning(!placement);
  };

  const startPinch = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current || current.pointerType !== "touch" || event.pointerType !== "touch" || current.pointerId === event.pointerId) return false;
    event.preventDefault();
    event.stopPropagation();
    if (pinch.current) return true;

    const target = event.currentTarget;
    const bounds = target.getBoundingClientRect();
    const point = pointAt(event);
    pinch.current = {
      target,
      pointerId: event.pointerId,
      point,
      center: midpoint(current.point, point),
      distance: Math.max(1, distanceBetween(current.point, point)),
      viewport: latest.current.viewport ?? current.viewport,
      origin: { x: bounds.left, y: bounds.top },
    };
    target.setPointerCapture(event.pointerId);
    latest.current = { viewport: pinch.current.viewport };
    setPreview(latest.current);
    setPanning(true);
    return true;
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current) return;
    const activePinch = pinch.current;
    if (event.pointerId === current.pointerId) current.point = pointAt(event);
    else if (activePinch?.pointerId === event.pointerId) activePinch.point = pointAt(event);
    else return;

    if (activePinch) {
      const center = midpoint(current.point, activePinch.point);
      const zoom = activePinch.viewport.zoom * distanceBetween(current.point, activePinch.point) / activePinch.distance;
      const next = zoomBoard(activePinch.viewport, zoom, {
        x: activePinch.center.x - activePinch.origin.x,
        y: activePinch.center.y - activePinch.origin.y,
      });
      latest.current = { viewport: {
        ...next,
        x: next.x + center.x - activePinch.center.x,
        y: next.y + center.y - activePinch.center.y,
      } };
      setPreview(latest.current);
      return;
    }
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
    const activePinch = pinch.current;
    gesture.current = null;
    pinch.current = null;
    if (activePinch?.target.hasPointerCapture(activePinch.pointerId)) activePinch.target.releasePointerCapture(activePinch.pointerId);
    if (current?.target.hasPointerCapture(current.pointerId)) current.target.releasePointerCapture(current.pointerId);
    latest.current = {};
    setPreview({});
    setPanning(false);
  };

  const finish = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId !== event.pointerId && pinch.current?.pointerId !== event.pointerId) return;
    if (latest.current.viewport) commitViewport(latest.current.viewport);
    if (latest.current.placement) commitPlacement(latest.current.placement);
    cancel();
  };

  const cancelPointer = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId === event.pointerId || pinch.current?.pointerId === event.pointerId) cancel();
  };

  return {
    preview,
    panning,
    start,
    startPinch,
    cancel,
    handlers: { onPointerMove: move, onPointerUp: finish, onPointerCancel: cancelPointer, onLostPointerCapture: cancelPointer },
  };
}
