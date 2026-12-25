import { changePlacement, keepsRatio, type ResizeDirection } from "./board-utils";
import type { BoardPlacement } from "./types";

export type SnapFrame = { x: number; y: number; width: number; height: number };
export type SnapGuide = { axis: "x" | "y"; position: number; from: number; to: number };

type Axis = SnapGuide["axis"];
type Line = "start" | "center" | "end";
type SnapLines = Record<Axis, Line[]>;

const SNAP_DISTANCE = 6;
const TOLERANCE = 0.01;
const allLines: SnapLines = { x: ["start", "center", "end"], y: ["start", "center", "end"] };

export function boundsOf(frames: SnapFrame[]): SnapFrame {
  const x = Math.min(...frames.map((frame) => frame.x));
  const y = Math.min(...frames.map((frame) => frame.y));
  return {
    x,
    y,
    width: Math.max(...frames.map((frame) => frame.x + frame.width)) - x,
    height: Math.max(...frames.map((frame) => frame.y + frame.height)) - y,
  };
}

function linePosition(frame: SnapFrame, axis: Axis, line: Line) {
  const start = axis === "x" ? frame.x : frame.y;
  const size = axis === "x" ? frame.width : frame.height;
  return start + (line === "start" ? 0 : line === "center" ? size / 2 : size);
}

function matchingPositions(target: SnapFrame, axis: Axis, line: Line) {
  const lines: Line[] = line === "center" ? ["center"] : ["start", "end"];
  return lines.map((item) => linePosition(target, axis, item));
}

function snapDelta(frame: SnapFrame, targets: SnapFrame[], axis: Axis, lines: Line[], zoom: number) {
  let nearest: number | null = null;
  for (const line of lines) {
    const position = linePosition(frame, axis, line);
    for (const target of targets) {
      for (const match of matchingPositions(target, axis, line)) {
        const delta = match - position;
        if (Math.abs(delta) <= SNAP_DISTANCE / zoom && (nearest === null || Math.abs(delta) < Math.abs(nearest))) nearest = delta;
      }
    }
  }
  return nearest;
}

function guidesFor(frame: SnapFrame, targets: SnapFrame[], lines: SnapLines): SnapGuide[] {
  return (["x", "y"] as const).flatMap((axis) => {
    const cross = axis === "x" ? "y" : "x";
    const guides = lines[axis].flatMap((line) => {
      const position = linePosition(frame, axis, line);
      return targets.flatMap((target) => {
        const match = matchingPositions(target, axis, line).find((item) => Math.abs(item - position) < TOLERANCE);
        if (match === undefined) return [];
        return [{
          line,
          axis,
          position: match,
          from: Math.min(linePosition(frame, cross, "end"), linePosition(target, cross, "end")),
          to: Math.max(linePosition(frame, cross, "start"), linePosition(target, cross, "start")),
        }];
      });
    });
    const edges = guides.filter((guide) => guide.line !== "center");
    const candidates = edges.length ? edges : guides;
    if (!candidates.length) return [];
    const { position, from, to } = candidates.reduce((nearest, guide) => guide.to - guide.from < nearest.to - nearest.from ? guide : nearest);
    return [{ axis, position, from, to }];
  });
}

function resizedLines(direction: ResizeDirection): SnapLines {
  return {
    x: direction.includes("w") ? ["start"] : direction.includes("e") ? ["end"] : [],
    y: direction.includes("n") ? ["start"] : direction.includes("s") ? ["end"] : [],
  };
}

export function snapMove(frame: SnapFrame, targets: SnapFrame[], zoom: number) {
  const dx = snapDelta(frame, targets, "x", allLines.x, zoom) ?? 0;
  const dy = snapDelta(frame, targets, "y", allLines.y, zoom) ?? 0;
  return { dx, dy, guides: guidesFor({ ...frame, x: frame.x + dx, y: frame.y + dy }, targets, allLines) };
}

export function snapEdges(frame: SnapFrame, direction: ResizeDirection, targets: SnapFrame[], zoom: number) {
  const lines = resizedLines(direction);
  return { dx: snapDelta(frame, targets, "x", lines.x, zoom), dy: snapDelta(frame, targets, "y", lines.y, zoom) };
}

export function edgeGuides(frame: SnapFrame, direction: ResizeDirection, targets: SnapFrame[]) {
  return guidesFor(frame, targets, resizedLines(direction));
}

export function snapResize(placement: BoardPlacement, dx: number, dy: number, zoom: number, direction: ResizeDirection, targets: SnapFrame[]) {
  const snap = snapEdges(changePlacement(placement, dx, dy, zoom, direction), direction, targets, zoom);
  let snappedX = dx + (snap.dx ?? 0) * zoom;
  let snappedY = dy + (snap.dy ?? 0) * zoom;
  if (keepsRatio(placement, direction)) {
    const ratio = placement.width / placement.height;
    const signX = direction.includes("w") ? -1 : 1;
    const signY = direction.includes("n") ? -1 : 1;
    const growth = [
      ...(snap.dx === null ? [] : [snap.dx * signX]),
      ...(snap.dy === null ? [] : [snap.dy * signY * ratio]),
    ].sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
    const vertical = direction === "n" || direction === "s";
    const corner = direction.length === 2;
    snappedX = vertical ? dx : dx + signX * growth * (corner ? 1 + 1 / ratio ** 2 : 1) * zoom;
    snappedY = vertical ? dy + signY * growth / ratio * zoom : dy;
  }
  const resized = changePlacement(placement, snappedX, snappedY, zoom, direction);
  return { placement: resized, guides: edgeGuides(resized, direction, targets) };
}
