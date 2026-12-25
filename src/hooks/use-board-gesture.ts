import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { BoardViewport, BoardPlacement } from "../features/boards/types";
import type { ResizeDirection } from "../features/boards/board-utils";
import { boardPoint, changePlacement, zoomBoard } from "../features/boards/board-utils";
import { snapMove, snapResize, type SnapFrame, type SnapGuide } from "../features/boards/snap-guides";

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
  members?: string[];
  copyable?: string[];
  selectionStart?: Point;
  resize: ResizeDirection | null;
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

export type GroupMove = { members: string[]; dx: number; dy: number; copy: boolean };

export type SelectionArea = { x: number; y: number; width: number; height: number };

export type SnapScene = { frame: SnapFrame; targets: SnapFrame[] };

type Preview = { guides?: SnapGuide[]; point?: Point; area?: SelectionArea; group?: GroupMove; viewport?: BoardViewport; placement?: BoardPlacement };

export function useBoardGesture(
  viewport: BoardViewport,
  commitViewport: (viewport: BoardViewport) => void,
  commitPlacement: (placement: BoardPlacement, point?: Point) => void,
  commitGroup: (move: GroupMove, point?: Point) => void,
  commitSelection: (area: SelectionArea) => void,
  snapScene: (ids: string[], copy: boolean) => SnapScene | null,
) {
  const gesture = useRef<Gesture | null>(null);
  const pinch = useRef<Pinch | null>(null);
  const latest = useRef<Preview>({});
  const [preview, setPreview] = useState<Preview>({});
  const [panning, setPanning] = useState(false);

  const start = (event: PointerEvent<HTMLElement>, placement?: BoardPlacement, resize: ResizeDirection | null = null, members?: string[], selectionStart?: Point) => {
    if ((event.button !== 0 && (event.button !== 1 || placement)) || gesture.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { target: event.currentTarget, pointerId: event.pointerId, pointerType: event.pointerType, point: pointAt(event), x: event.clientX, y: event.clientY, viewport, placement, resize, members, copyable: members ?? (placement && !resize ? [placement.id] : undefined), selectionStart };
    latest.current = {};
    setPanning(!placement && !members && !selectionStart);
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
    if (current.selectionStart) {
      const { x, y } = current.selectionStart;
      if (!latest.current.area && Math.hypot(dx, dy) < 4) return;
      const endX = x + dx / current.viewport.zoom;
      const endY = y + dy / current.viewport.zoom;
      latest.current = { area: { x: Math.min(x, endX), y: Math.min(y, endY), width: Math.abs(endX - x), height: Math.abs(endY - y) } };
      setPreview(latest.current);
      return;
    }
    if (!latest.current.group && !latest.current.placement && !latest.current.viewport && Math.hypot(dx, dy) < 4) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = current.resize ? undefined : boardPoint(current.viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const copied = event.altKey ? current.copyable : undefined;
    const members = copied ?? current.members;
    const { zoom } = current.viewport;
    const movedIds = members ?? (current.placement && [current.placement.id]);
    const scene = movedIds && !event.ctrlKey && !event.metaKey ? snapScene(movedIds, Boolean(copied)) : null;
    let next: Preview;
    if (current.placement && current.resize) {
      next = scene ? snapResize(current.placement, dx, dy, zoom, current.resize, scene.targets)
        : { placement: changePlacement(current.placement, dx, dy, zoom, current.resize) };
    } else if (movedIds) {
      const snap = scene && snapMove({ ...scene.frame, x: scene.frame.x + dx / zoom, y: scene.frame.y + dy / zoom }, scene.targets, zoom);
      const offset = { dx: dx / zoom + (snap?.dx ?? 0), dy: dy / zoom + (snap?.dy ?? 0) };
      next = {
        point,
        guides: snap?.guides,
        ...(members ? { group: { members, copy: Boolean(copied), ...offset } }
          : current.placement && { placement: { ...current.placement, x: current.placement.x + offset.dx, y: current.placement.y + offset.dy } }),
      };
    } else next = { viewport: { ...current.viewport, x: current.viewport.x + dx, y: current.viewport.y + dy } };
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
    if (latest.current.area) commitSelection(latest.current.area);
    if (latest.current.group) commitGroup(latest.current.group, latest.current.point);
    if (latest.current.placement) commitPlacement(latest.current.placement, latest.current.point);
    cancel();
  };

  const cancelPointer = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId === event.pointerId || pinch.current?.pointerId === event.pointerId) cancel();
  };

  return {
    preview,
    panning,
    start,
    startSelection: (event: PointerEvent<HTMLElement>, origin: Point) => start(event, undefined, null, undefined, origin),
    startPinch,
    cancel,
    handlers: { onPointerMove: move, onPointerUp: finish, onPointerCancel: cancelPointer, onLostPointerCapture: cancelPointer },
  };
}
