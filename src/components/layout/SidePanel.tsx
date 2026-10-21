import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { activePanelAtom } from "../../store/layout-atoms";

const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 180;
const SNAP_THRESHOLD = 20;
const ACTIVITY_BAR_WIDTH = 48;
const MIN_WORKSPACE_WIDTH = 240;

type DragState = {
  startX: number;
  startWidth: number;
  pointerId: number;
};

export function SidePanel() {
  const activePanel = useAtomValue(activePanelAtom);
  const setActivePanel = useSetAtom(activePanelAtom);

  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragState = useRef<DragState | null>(null);

  const getMaxWidth = () =>
    Math.max(
      MIN_WIDTH,
      window.innerWidth - ACTIVITY_BAR_WIDTH - MIN_WORKSPACE_WIDTH,
    );

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    dragState.current = {
      startX: event.clientX,
      startWidth: width,
      pointerId: event.pointerId,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const nextWidth = drag.startWidth + event.clientX - drag.startX;

    setWidth(Math.min(getMaxWidth(), Math.max(0, nextWidth)));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const nextWidth = drag.startWidth + event.clientX - drag.startX;

    dragState.current = null;

    if (nextWidth <= SNAP_THRESHOLD) {
      setActivePanel(null);
    } else {
      setWidth(Math.min(getMaxWidth(), Math.max(MIN_WIDTH, nextWidth)));
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = () => {
    dragState.current = null;

    setWidth((current) =>
      Math.min(getMaxWidth(), Math.max(MIN_WIDTH, current)),
    );
  };

  if (!activePanel) return null;

  return (
    <aside
      aria-label={`${activePanel} panel`}
      style={{ width }}
      className="relative flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-surface"
    >
      <div className="flex h-12 shrink-0 items-center overflow-hidden border-b border-border px-4">
        <h2 className="whitespace-nowrap text-xs font-semibold tracking-wider text-foreground uppercase">
          {activePanel}
        </h2>
      </div>

      {activePanel === "explorer" ? (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
          <span className="whitespace-nowrap text-sm font-medium text-foreground">
            My Library
          </span>

          <p className="text-xs leading-relaxed text-muted">
            Your notes and groups will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
          <p className="text-xs leading-relaxed text-muted">
            Search will become available when we implement notes.
          </p>
        </div>
      )}

      <div
        role="separator"
        aria-label="Resize side panel"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={getMaxWidth()}
        aria-valuenow={Math.round(width)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none select-none hover:bg-primary/30"
      />
    </aside>
  );
}
