import type { BoardStroke, DrawingPoint } from "./types";

export function drawingPath(stroke: BoardStroke) {
  if (!stroke.kind) return strokePath(stroke.points);
  return stroke.points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ") + (stroke.kind === "rectangle" ? " Z" : "");
}

function strokePath(points: DrawingPoint[]) {
  if (!points.length) return "";
  const first = points[0];
  if (points.length === 1) return `M ${first.x} ${first.y} l 0.01 0`;
  let path = `M ${first.x} ${first.y}`;
  for (let index = 1; index < points.length - 1; index++) {
    const point = points[index];
    const next = points[index + 1];
    path += ` Q ${point.x} ${point.y} ${(point.x + next.x) / 2} ${(point.y + next.y) / 2}`;
  }
  const last = points[points.length - 1];
  return `${path} L ${last.x} ${last.y}`;
}

function pointSegmentDistance(point: DrawingPoint, start: DrawingPoint, end: DrawingPoint) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length)) : 0;
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

function segmentsDistance(a: DrawingPoint, b: DrawingPoint, c: DrawingPoint, d: DrawingPoint) {
  const cross = (p: DrawingPoint, q: DrawingPoint, r: DrawingPoint) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d), pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

export function strokeIntersectsEraser(stroke: BoardStroke, from: DrawingPoint, to: DrawingPoint, radius: number) {
  if (!stroke.points.length) return false;
  const threshold = radius + stroke.width / 2;
  let start = stroke.points[0];
  if (pointSegmentDistance(start, from, to) <= threshold) return true;
  if (stroke.kind) {
    return stroke.points.some((point, index) => index > 0 && segmentsDistance(stroke.points[index - 1], point, from, to) <= threshold);
  }
  for (let index = 1; index < stroke.points.length - 1; index++) {
    const control = stroke.points[index];
    const next = stroke.points[index + 1];
    const end = { x: (control.x + next.x) / 2, y: (control.y + next.y) / 2 };
    const steps = Math.max(2, Math.ceil((Math.hypot(control.x - start.x, control.y - start.y) + Math.hypot(end.x - control.x, end.y - control.y)) / 4));
    let previous = start;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const point = {
        x: (1 - t) ** 2 * start.x + 2 * (1 - t) * t * control.x + t ** 2 * end.x,
        y: (1 - t) ** 2 * start.y + 2 * (1 - t) * t * control.y + t ** 2 * end.y,
      };
      if (segmentsDistance(previous, point, from, to) <= threshold) return true;
      previous = point;
    }
    start = end;
  }
  return segmentsDistance(start, stroke.points.at(-1)!, from, to) <= threshold;
}
