import type { BoardConnection, BoardPlacement, ConnectionSide } from "./types";

export const connectionSides = ["top", "right", "bottom", "left"] as const;
export type BoardPoint = { x: number; y: number };

export function placementAnchor(item: BoardPlacement, side?: ConnectionSide): BoardPoint {
  return {
    x: item.x + item.width * (side === "left" ? 0 : side === "right" ? 1 : 0.5),
    y: item.y + item.height * (side === "top" ? 0 : side === "bottom" ? 1 : 0.5),
  };
}

export type Curve = readonly [BoardPoint, BoardPoint, BoardPoint, BoardPoint];
type Area = BoardPoint & { width: number; height: number };

function facingSide(start: BoardPoint, end: BoardPoint): ConnectionSide {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

export function connectionCurve(start: BoardPoint, end: BoardPoint, fromSide = facingSide(start, end), toSide = facingSide(end, start)): Curve {
  const reach = Math.min(240, Math.max(24, Math.hypot(end.x - start.x, end.y - start.y) * 0.45));
  const control = (point: BoardPoint, side: ConnectionSide) => ({
    x: point.x + (side === "left" ? -reach : side === "right" ? reach : 0),
    y: point.y + (side === "top" ? -reach : side === "bottom" ? reach : 0),
  });
  const first = control(start, fromSide);
  const last = control(end, toSide);
  const horizontal = first.y === start.y && last.y === end.y;
  const vertical = first.x === start.x && last.x === end.x;
  if (horizontal || vertical) {
    const axis = horizontal ? "y" : "x";
    const bow = Math.max(0, reach * 0.3 - Math.abs(end[axis] - start[axis]) / 2);
    first[axis] -= bow;
    last[axis] -= bow;
  }
  return [start, first, last, end];
}

export function placedConnection(line: BoardConnection, from: BoardPlacement, to: BoardPlacement) {
  const fromCenter = placementAnchor(from);
  const toCenter = placementAnchor(to);
  const fromSide = line.fromSide ?? facingSide(fromCenter, toCenter);
  const toSide = line.toSide ?? facingSide(toCenter, fromCenter);
  const curve = connectionCurve(placementAnchor(from, fromSide), placementAnchor(to, toSide), fromSide, toSide);
  return { fromSide, toSide, curve };
}

export function connectionEnds(placements: BoardPlacement[], connections: BoardConnection[] = []) {
  const byId = new Map(placements.map((item) => [item.id, item]));
  return connections.flatMap((wire) => {
    const from = byId.get(wire.from);
    const to = byId.get(wire.to);
    if (!from || !to) return [];
    const { fromSide, toSide, curve } = placedConnection(wire, from, to);
    return [
      { wire, placement: wire.from, side: fromSide, point: curve[0], fixed: wire.to, fixedSide: toSide, reversed: true },
      { wire, placement: wire.to, side: toSide, point: curve[3], fixed: wire.from, fixedSide: fromSide, reversed: false },
    ];
  });
}

export function curvePath([start, first, last, end]: Curve) {
  return `M ${start.x} ${start.y} C ${first.x} ${first.y} ${last.x} ${last.y} ${end.x} ${end.y}`;
}

function pointToward(from: BoardPoint, to: BoardPoint, distance: number): BoardPoint {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: from.x + (to.x - from.x) / length * distance, y: from.y + (to.y - from.y) / length * distance };
}

export function connectionShape([from, first, last, to]: Curve) {
  const tip = pointToward(to, last, 3);
  const base = pointToward(tip, last, 7);
  const spread = { x: (base.y - tip.y) * 0.65, y: (tip.x - base.x) * 0.65 };
  return {
    path: curvePath([from, first, last, tip]),
    arrow: `M ${base.x + spread.x} ${base.y + spread.y} L ${tip.x} ${tip.y} L ${base.x - spread.x} ${base.y - spread.y}`,
  };
}

export function curvePoint([a, b, c, d]: Curve, t: number): BoardPoint {
  const u = 1 - t;
  const at = (axis: "x" | "y") => u ** 3 * a[axis] + 3 * u ** 2 * t * b[axis] + 3 * u * t ** 2 * c[axis] + t ** 3 * d[axis];
  return { x: at("x"), y: at("y") };
}

export function connectionControlsPosition(curve: Curve, zoom: number): BoardPoint & { placement: "above" | "beside" } {
  const halfWidth = 52 / zoom;
  const halfHeight = 28 / zoom;
  const middle = curvePoint(curve, 0.5);
  const points = Array.from({ length: 65 }, (_, index) => curvePoint(curve, index / 64));
  const top = Math.min(...points.filter((point) => Math.abs(point.x - middle.x) <= halfWidth).map((point) => point.y));
  const right = Math.max(...points.filter((point) => Math.abs(point.y - middle.y) <= halfHeight).map((point) => point.x));
  return middle.y - top <= right - middle.x
    ? { x: middle.x, y: top, placement: "above" }
    : { x: right, y: middle.y, placement: "beside" };
}

function midpoint(a: BoardPoint, b: BoardPoint) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function curveIntersectsArea(curve: Curve, area: Area): boolean {
  const [a, b, c, d] = curve;
  const left = Math.min(a.x, b.x, c.x, d.x);
  const top = Math.min(a.y, b.y, c.y, d.y);
  const right = Math.max(a.x, b.x, c.x, d.x);
  const bottom = Math.max(a.y, b.y, c.y, d.y);
  if (right < area.x || bottom < area.y || left > area.x + area.width || top > area.y + area.height) return false;
  if (left >= area.x && top >= area.y && right <= area.x + area.width && bottom <= area.y + area.height) return true;
  if (right - left < 0.25 && bottom - top < 0.25) return true;
  const ab = midpoint(a, b);
  const bc = midpoint(b, c);
  const cd = midpoint(c, d);
  const abc = midpoint(ab, bc);
  const bcd = midpoint(bc, cd);
  const middle = midpoint(abc, bcd);
  return curveIntersectsArea([a, ab, abc, middle], area) || curveIntersectsArea([middle, bcd, cd, d], area);
}
