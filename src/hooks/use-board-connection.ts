import { useState, type PointerEvent } from "react";
import { boardPoint } from "../features/boards/board-utils";
import { connectionSides, placementAnchor } from "../features/boards/connection-geometry";
import type { BoardConnection, ConnectionSource, BoardPlacement, BoardViewport, ConnectionSide, DrawingPoint } from "../features/boards/types";

type Detach = { id: string; reversed: boolean; end: DrawingPoint };
export type ConnectionDrag = {
  pointerId: number;
  origin: DrawingPoint;
  from: string;
  fromSide: ConnectionSide;
  end: DrawingPoint;
  to?: string;
  toSide?: ConnectionSide;
  detach?: Detach;
};
type SurfaceEvent = PointerEvent<HTMLDivElement>;

export function useBoardConnection(placements: BoardPlacement[], wires: BoardConnection[] | undefined, viewport: BoardViewport | undefined, save: (line: BoardConnection) => void, remove: (id: string) => void,
  openMenu: (position: { x: number; y: number; point: DrawingPoint }, source: ConnectionSource) => void) {
  const [drag, setDrag] = useState<ConnectionDrag | null>(null);

  const start = (event: SurfaceEvent, from: string, fromSide: ConnectionSide, detach?: Detach) => {
    const item = placements.find((placement) => placement.id === from);
    if (!item) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ pointerId: event.pointerId, origin: { x: event.clientX, y: event.clientY }, from, fromSide,
      end: detach?.end ?? placementAnchor(item, fromSide), detach });
  };

  const track = (event: SurfaceEvent, finish: boolean) => {
    if (!drag || event.pointerId !== drag.pointerId || !viewport) return;
    const surface = event.currentTarget;
    const bounds = surface.getBoundingClientRect();
    const point = boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const hitId = hit?.closest<HTMLElement>("[data-board-placement]")?.dataset.boardPlacement;
    let socket: { id: string; side: ConnectionSide; point: DrawingPoint } | undefined;
    let closest = 16 / viewport.zoom;
    if (hit && surface.contains(hit) && !hit.closest("[data-board-overlay]")) {
      const occupied = new Set<string>([drag.from]);
      for (const wire of wires ?? []) {
        if (wire.id === drag.detach?.id) continue;
        if (wire.from === drag.from) occupied.add(wire.to);
        if (wire.to === drag.from) occupied.add(wire.from);
      }
      for (const item of placements) {
        if (occupied.has(item.id) || (hitId && hitId !== item.id)) continue;
        for (const side of connectionSides) {
          const anchor = placementAnchor(item, side);
          const distance = Math.hypot(anchor.x - point.x, anchor.y - point.y);
          if (distance > closest) continue;
          closest = distance;
          socket = { id: item.id, side, point: anchor };
        }
      }
    }
    if (!finish) {
      setDrag({ ...drag, end: socket?.point ?? point, to: socket?.id, toSide: socket?.side });
      return;
    }
    setDrag(null);
    if (Math.hypot(event.clientX - drag.origin.x, event.clientY - drag.origin.y) < 4) return;
    if (socket) {
      const id = drag.detach?.id ?? crypto.randomUUID();
      save(drag.detach?.reversed
        ? { id, from: socket.id, fromSide: socket.side, to: drag.from, toSide: drag.fromSide }
        : { id, from: drag.from, fromSide: drag.fromSide, to: socket.id, toSide: socket.side });
    } else if (hit === surface || hit?.matches(".board-group")) {
      if (drag.detach) remove(drag.detach.id);
      else openMenu({ x: event.clientX, y: event.clientY, point }, { from: drag.from, fromSide: drag.fromSide });
    }
  };

  return { drag, start, track, cancel: () => setDrag(null) };
}
