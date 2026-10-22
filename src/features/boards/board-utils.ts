import type { BoardViewport, BoardPlacement } from "./types";

export function boardPoint(viewport: BoardViewport, point: { x: number; y: number }) {
  return { x: (point.x - viewport.x) / viewport.zoom, y: (point.y - viewport.y) / viewport.zoom };
}

export function wheelZoom(viewport: BoardViewport, delta: number, anchor: { x: number; y: number }) {
  return zoomBoard(viewport, viewport.zoom * Math.exp(-Math.max(-100, Math.min(100, delta)) * 0.002), anchor);
}

export function zoomBoard(viewport: BoardViewport, zoom: number, anchor: { x: number; y: number }): BoardViewport {
  const nextZoom = Math.min(2, Math.max(0.25, zoom));
  const scale = nextZoom / viewport.zoom;
  return {
    x: anchor.x - (anchor.x - viewport.x) * scale,
    y: anchor.y - (anchor.y - viewport.y) * scale,
    zoom: nextZoom,
  };
}

export function changePlacement<T extends BoardPlacement>(placement: T, dx: number, dy: number, zoom: number, resize: boolean): T {
  if (resize && "imageId" in placement) {
    const ratio = placement.width / placement.height;
    const delta = (dx / zoom + dy / zoom / ratio) / (1 + 1 / ratio ** 2);
    const width = Math.max(Math.min(48, placement.width), placement.width + delta);
    return { ...placement, width, height: width / ratio };
  }
  return resize
    ? { ...placement, width: Math.max(200, placement.width + dx / zoom), height: Math.max(140, placement.height + dy / zoom) }
    : { ...placement, x: placement.x + dx / zoom, y: placement.y + dy / zoom };
}
