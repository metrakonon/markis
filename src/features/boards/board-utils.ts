import type { BoardViewport, BoardPlacement, MinimapArea, TextPlacement } from "./types";

export const DEFAULT_BOARD_ZOOM = 1;
export const MIN_BOARD_ZOOM = 0.15;
export const MAX_BOARD_ZOOM = 2;
const BOARD_ZOOM_STEPS = [MIN_BOARD_ZOOM, 0.2, 0.25, 0.35, 0.5, 0.75, DEFAULT_BOARD_ZOOM, 1.5, MAX_BOARD_ZOOM];

export function nextBoardZoom(zoom: number, direction: "in" | "out"): number {
  return direction === "in"
    ? BOARD_ZOOM_STEPS.find((step) => step > zoom + 0.000001) ?? MAX_BOARD_ZOOM
    : BOARD_ZOOM_STEPS.findLast((step) => step < zoom - 0.000001) ?? MIN_BOARD_ZOOM;
}

export function boardPoint(viewport: BoardViewport, point: { x: number; y: number }) {
  return { x: (point.x - viewport.x) / viewport.zoom, y: (point.y - viewport.y) / viewport.zoom };
}

export function wheelZoom(viewport: BoardViewport, delta: number, anchor: { x: number; y: number }) {
  return zoomBoard(viewport, viewport.zoom * Math.exp(-Math.max(-100, Math.min(100, delta)) * 0.002), anchor);
}

export function zoomBoard(viewport: BoardViewport, zoom: number, anchor: { x: number; y: number }): BoardViewport {
  const nextZoom = Math.min(MAX_BOARD_ZOOM, Math.max(MIN_BOARD_ZOOM, zoom));
  const scale = nextZoom / viewport.zoom;
  return {
    x: anchor.x - (anchor.x - viewport.x) * scale,
    y: anchor.y - (anchor.y - viewport.y) * scale,
    zoom: nextZoom,
  };
}

export type ResizeDirection = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

export const textSizes = [
  { label: "S", name: "Small", value: 24 },
  { label: "M", name: "Medium", value: 40 },
  { label: "L", name: "Large", value: 64 },
  { label: "XL", name: "Extra large", value: 96 },
] as const;

export const DEFAULT_TEXT_SIZE = 40;
const MIN_TEXT_SIZE = 12;
const MIN_SCALED_WIDTH = 48;

export function isTextPlacement(placement: BoardPlacement): placement is TextPlacement {
  return "fontSize" in placement;
}

export function keepsRatio(placement: BoardPlacement, direction: ResizeDirection) {
  return "imageId" in placement || (isTextPlacement(placement) && direction.length === 2);
}

export function changePlacement<T extends BoardPlacement>(placement: T, dx: number, dy: number, zoom: number, direction: ResizeDirection | null): T {
  if (!direction) return { ...placement, x: placement.x + dx / zoom, y: placement.y + dy / zoom };
  const west = direction.includes("w");
  const north = direction.includes("n");
  if (keepsRatio(placement, direction)) {
    const horizontal = west || direction.includes("e");
    const vertical = north || direction.includes("s");
    const ratio = placement.width / placement.height;
    const growX = (west ? -dx : dx) / zoom;
    const growY = (north ? -dy : dy) / zoom;
    const delta = !vertical ? growX : !horizontal ? growY * ratio : (growX + growY / ratio) / (1 + 1 / ratio ** 2);
    const minimum = isTextPlacement(placement) ? placement.width * MIN_TEXT_SIZE / placement.fontSize : MIN_SCALED_WIDTH;
    const width = Math.max(Math.min(minimum, placement.width), placement.width + delta);
    const height = width / ratio;
    return {
      ...placement,
      x: placement.x + (placement.width - width) * (west ? 1 : horizontal ? 0 : 0.5),
      y: placement.y + (placement.height - height) * (north ? 1 : vertical ? 0 : 0.5),
      width,
      height,
      ...(isTextPlacement(placement) && { fontSize: placement.fontSize * width / placement.width }),
    };
  }
  if (isTextPlacement(placement)) {
    const width = Math.max(MIN_SCALED_WIDTH, placement.width + (west ? -dx : dx) / zoom);
    return { ...placement, x: west ? placement.x + placement.width - width : placement.x, width, autoWidth: false };
  }
  const width = Math.max(200, placement.width + (west ? -dx : direction.includes("e") ? dx : 0) / zoom);
  const height = Math.max(88, placement.height + (north ? -dy : direction.includes("s") ? dy : 0) / zoom);
  return {
    ...placement,
    x: west ? placement.x + placement.width - width : placement.x,
    y: north ? placement.y + placement.height - height : placement.y,
    width,
    height,
    autoHeight: false,
  };
}

export function withPlacementFrame(placement: BoardPlacement, frame: BoardPlacement): BoardPlacement {
  const { x, y, width, height } = frame;
  return {
    ...placement, x, y, width, height,
    ...("autoHeight" in frame && { autoHeight: frame.autoHeight }),
    ...(isTextPlacement(frame) && { fontSize: frame.fontSize, autoWidth: frame.autoWidth }),
  };
}

export type SurfaceSize = { width: number; height: number };

export function visibleBoardArea(viewport: BoardViewport, size: SurfaceSize) {
  return { x: -viewport.x / viewport.zoom, y: -viewport.y / viewport.zoom, width: size.width / viewport.zoom, height: size.height / viewport.zoom };
}

export function isPlacementVisible(placement: Pick<BoardPlacement, "x" | "y" | "width" | "height">, viewport: BoardViewport, size: SurfaceSize, margin = 200) {
  const area = visibleBoardArea(viewport, size);
  const padding = margin / viewport.zoom;
  return placement.x + placement.width >= area.x - padding && placement.x <= area.x + area.width + padding &&
    placement.y + placement.height >= area.y - padding && placement.y <= area.y + area.height + padding;
}

export const DEFAULT_MINIMAP_AREA: MinimapArea = { x: -1024, y: -1024, width: 4096, height: 3072 };

export function expandMinimapArea(current: MinimapArea, placements: BoardPlacement[]): MinimapArea {
  const area = current;
  let left = area.x;
  let top = area.y;
  let right = area.x + area.width;
  let bottom = area.y + area.height;
  const step = 2048;
  const padding = 512;
  for (const placement of placements) {
    if (placement.x < left) left -= Math.ceil((left - placement.x + padding) / step) * step;
    if (placement.y < top) top -= Math.ceil((top - placement.y + padding) / step) * step;
    if (placement.x + placement.width > right) right += Math.ceil((placement.x + placement.width - right + padding) / step) * step;
    if (placement.y + placement.height > bottom) bottom += Math.ceil((placement.y + placement.height - bottom + padding) / step) * step;
  }
  if (left === area.x && top === area.y && right === area.x + area.width && bottom === area.y + area.height) return area;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function minimapProjection(area: MinimapArea) {
  const scale = Math.min(164 / area.width, 104 / area.height);
  return { scale, x: (180 - area.width * scale) / 2 - area.x * scale, y: (120 - area.height * scale) / 2 - area.y * scale };
}

export function compactCardHeight(contentHeight: number, frameHeight: number) {
  return Math.min(420, Math.max(88, Math.ceil(contentHeight + frameHeight)));
}

export function minimapViewportAt(viewport: BoardViewport, size: SurfaceSize, projection: ReturnType<typeof minimapProjection>, point: { x: number; y: number }): BoardViewport {
  return {
    ...viewport,
    x: size.width / 2 - (point.x - projection.x) / projection.scale * viewport.zoom,
    y: size.height / 2 - (point.y - projection.y) / projection.scale * viewport.zoom,
  };
}
