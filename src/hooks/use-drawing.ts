import { useCallback, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { BoardStroke, BoardViewport, DrawingPoint, DrawingTool } from "../features/boards/types";
import { boardPoint } from "../features/boards/board-utils";
import { shapePoints, strokeIntersectsEraser } from "../features/boards/drawing-utils";

type Session = {
  pointerId: number;
  target: SVGSVGElement;
  viewport: BoardViewport;
  previous: DrawingPoint;
  stroke: BoardStroke | null;
  erased: Set<string>;
};

export function useDrawing(strokes: BoardStroke[], viewport: BoardViewport, change: (strokes: BoardStroke[]) => void, surfaceWidth?: number) {
  const session = useRef<Session | null>(null);
  const [draft, setDraft] = useState<BoardStroke | null>(null);
  const [erased, setErased] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<(DrawingPoint & { radius: number }) | null>(null);
  const [busy, setBusy] = useState(false);

  const frameAt = (event: PointerEvent<SVGSVGElement>) => surfaceWidth
    ? { x: 0, y: 0, zoom: event.currentTarget.getBoundingClientRect().width / surfaceWidth }
    : viewport;
  const position = (event: PointerEvent<SVGSVGElement>, frame = frameAt(event)) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return boardPoint(frame, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  };
  const cancel = useCallback(() => {
    const current = session.current;
    session.current = null;
    setDraft(null);
    setErased(new Set());
    setBusy(false);
    if (current?.target.hasPointerCapture(current.pointerId)) current.target.releasePointerCapture(current.pointerId);
  }, []);
  const erase = (current: Session, point: DrawingPoint) => {
    for (const stroke of strokes) {
      if (!current.erased.has(stroke.id) && strokeIntersectsEraser(stroke, current.previous, point, 8 / current.viewport.zoom)) current.erased.add(stroke.id);
    }
    setErased(new Set(current.erased));
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const current = session.current;
    const frame = current?.viewport ?? frameAt(event);
    const point = position(event, frame);
    setCursor({ ...point, radius: 8 / frame.zoom });
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.stroke) {
      if (current.stroke.kind) {
        current.stroke = { ...current.stroke, points: shapePoints(current.stroke.points[0], point, current.stroke.kind, event.shiftKey) };
      } else {
        if (Math.hypot(point.x - current.previous.x, point.y - current.previous.y) < 1 / current.viewport.zoom) return;
        current.stroke = { ...current.stroke, points: [...current.stroke.points, point] };
      }
      setDraft(current.stroke);
    } else erase(current, point);
    current.previous = point;
  };
  const start = (event: PointerEvent<SVGSVGElement>, tool: Exclude<DrawingTool, "select">, color: string, width: number) => {
    if (event.button !== 0 || session.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = position(event);
    const kind = tool === "rectangle" || tool === "line" ? tool : undefined;
    const stroke = tool !== "eraser" ? { id: crypto.randomUUID(), points: kind ? shapePoints(point, point, kind, event.shiftKey) : [point], color, width, kind } : null;
    const current = { pointerId: event.pointerId, target: event.currentTarget, viewport: frameAt(event), previous: point, stroke, erased: new Set<string>() };
    session.current = current;
    setDraft(stroke);
    setCursor({ ...point, radius: 8 / current.viewport.zoom });
    setBusy(true);
    if (tool === "eraser") erase(current, point);
  };
  const finish = (event: PointerEvent<SVGSVGElement>) => {
    if (session.current?.pointerId !== event.pointerId) return;
    move(event);
    const current = session.current;
    if (current.stroke) {
      const stroke = current.stroke;
      const first = stroke.points[0];
      const last = stroke.points[stroke.kind === "rectangle" ? 2 : stroke.points.length - 1];
      const minimum = 2 / current.viewport.zoom;
      const valid = !stroke.kind || (stroke.kind === "rectangle"
        ? Math.abs(last.x - first.x) >= minimum && Math.abs(last.y - first.y) >= minimum
        : Math.hypot(last.x - first.x, last.y - first.y) >= minimum);
      if (valid) change([...strokes, stroke]);
    } else if (current.erased.size) change(strokes.filter((stroke) => !current.erased.has(stroke.id)));
    cancel();
  };

  return { draft, erased, cursor, busy, cancel, start, move, finish, leave: () => setCursor(null) };
}
