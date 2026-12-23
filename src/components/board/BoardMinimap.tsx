import { useTranslation } from "../../hooks/use-translation";
import { useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { BoardPlacement, BoardViewport, MinimapArea } from "../../features/boards/types";
import { minimapProjection, minimapViewportAt, visibleBoardArea, type SurfaceSize } from "../../features/boards/board-utils";

type Projection = ReturnType<typeof minimapProjection>;

export function BoardMinimap({ placements, viewport, size, minimapArea, onNavigate }: {
  placements: BoardPlacement[];
  viewport: BoardViewport;
  size: SurfaceSize;
  minimapArea: MinimapArea;
  onNavigate: (viewport: BoardViewport) => void;
}) {
  const t = useTranslation();
  const projection = useMemo(() => minimapProjection(minimapArea), [minimapArea]);
  const [frozen, setFrozen] = useState<Projection | null>(null);
  const session = useRef<{ pointerId: number; projection: Projection } | null>(null);
  const map = frozen ?? projection;
  const area = visibleBoardArea(viewport, size);

  const navigate = (event: PointerEvent<SVGSVGElement>, transform: Projection) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(180, (event.clientX - bounds.left) / bounds.width * 180));
    const y = Math.max(0, Math.min(120, (event.clientY - bounds.top) / bounds.height * 120));
    onNavigate(minimapViewportAt(viewport, size, transform, { x, y }));
  };

  const finish = (event: PointerEvent<SVGSVGElement>) => {
    event.stopPropagation();
    if (session.current?.pointerId !== event.pointerId) return;
    session.current = null;
    setFrozen(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  if (size.width <= 0 || size.height <= 0) return null;

  return (
    <div className="board-minimap" data-board-overlay="true" onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); }}>
      <svg
        viewBox="0 0 180 120"
        role="button"
        tabIndex={0}
        aria-label={t("Navigate board minimap")}
        onPointerDown={(event) => {
          event.stopPropagation();
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          session.current = { pointerId: event.pointerId, projection };
          setFrozen(projection);
          navigate(event, projection);
        }}
        onPointerMove={(event) => {
          event.stopPropagation();
          if (session.current?.pointerId === event.pointerId) navigate(event, session.current.projection);
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={(event) => {
          const directions: Record<string, [number, number]> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
          const direction = directions[event.key];
          if (!direction) return;
          event.preventDefault();
          event.stopPropagation();
          onNavigate({ ...viewport, x: viewport.x + direction[0] * size.width / 4, y: viewport.y + direction[1] * size.height / 4 });
        }}
      >
        {placements.map((placement) => <rect
          key={placement.id}
          x={placement.x * map.scale + map.x}
          y={placement.y * map.scale + map.y}
          width={Math.max(1, placement.width * map.scale)}
          height={Math.max(1, placement.height * map.scale)}
          className={"imageId" in placement ? "minimap-image" : "minimap-note"}
        />)}
        <rect x={area.x * map.scale + map.x} y={area.y * map.scale + map.y} width={area.width * map.scale} height={area.height * map.scale} className="minimap-viewport" />
      </svg>
    </div>
  );
}
