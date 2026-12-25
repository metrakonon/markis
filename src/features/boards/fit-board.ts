import { DEFAULT_BOARD_ZOOM, MIN_BOARD_ZOOM, type SurfaceSize } from "./board-utils";
import { curvePoint, placedConnection } from "./connection-geometry";
import { groupFrame } from "./group-utils";
import type { Board, BoardViewport } from "./types";

const TITLE_HEIGHT = 32;
const CURVE_STEPS = 32;
const INSETS = { top: 80, right: 48, bottom: 80, left: 48 };

export function contentBounds(board: Board) {
  const byId = new Map(board.placements.map((item) => [item.id, item]));
  const frames = [
    ...board.placements.map(({ x, y, width, height }) => ({ x, y: y - TITLE_HEIGHT, width, height: height + TITLE_HEIGHT })),
    ...(board.groups ?? []).flatMap((group) => {
      const members = board.placements.filter((item) => group.members.includes(item.id));
      return members.length ? [groupFrame(members, group.margins)] : [];
    }),
    ...(board.connections ?? []).flatMap((line) => {
      const from = byId.get(line.from);
      const to = byId.get(line.to);
      if (!from || !to) return [];
      const { curve } = placedConnection(line, from, to);
      return Array.from({ length: CURVE_STEPS + 1 }, (_, index) => ({ ...curvePoint(curve, index / CURVE_STEPS), width: 0, height: 0 }));
    }),
    ...board.strokes.flatMap((stroke) => stroke.points.map(({ x, y }) => ({ x: x - stroke.width / 2, y: y - stroke.width / 2, width: stroke.width, height: stroke.width }))),
  ];
  if (!frames.length) return null;
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const { x, y, width, height } of frames) {
    bounds.left = Math.min(bounds.left, x);
    bounds.top = Math.min(bounds.top, y);
    bounds.right = Math.max(bounds.right, x + width);
    bounds.bottom = Math.max(bounds.bottom, y + height);
  }
  return bounds;
}

export function fitBoard(board: Board, size: SurfaceSize): BoardViewport {
  const bounds = contentBounds(board);
  if (!bounds) return { x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM };
  const width = Math.max(1, size.width - INSETS.left - INSETS.right);
  const height = Math.max(1, size.height - INSETS.top - INSETS.bottom);
  const zoom = Math.max(MIN_BOARD_ZOOM, Math.min(
    DEFAULT_BOARD_ZOOM,
    width / Math.max(1, bounds.right - bounds.left),
    height / Math.max(1, bounds.bottom - bounds.top),
  ));
  return {
    x: INSETS.left + width / 2 - (bounds.left + bounds.right) / 2 * zoom,
    y: INSETS.top + height / 2 - (bounds.top + bounds.bottom) / 2 * zoom,
    zoom,
  };
}
