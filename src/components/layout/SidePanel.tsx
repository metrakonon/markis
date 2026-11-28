import { useTranslation } from "../../hooks/use-translation";
import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useAtom } from "jotai";
import { activePanelAtom } from "../../store/layout-atoms";
import { SearchPanel } from "../search/SearchPanel";
import { AppearancePanel } from "../appearance/AppearancePanel";

const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 180;
const SNAP_THRESHOLD = 20;
const ACTIVITY_BAR_WIDTH = 48;
const MIN_CONTENT_WIDTH = 240;

type DragState = {
  startX: number;
  startWidth: number;
  pointerId: number;
};

export function SidePanel() {
  const t = useTranslation();
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragState = useRef<DragState | null>(null);

  const getMaxWidth = () =>
    Math.max(
      MIN_WIDTH,
      window.innerWidth - ACTIVITY_BAR_WIDTH - MIN_CONTENT_WIDTH,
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
      aria-label={t(activePanel === "appearance" ? "Appearance panel" : "Vault panel")}
      style={{ width }}
      className="app-side-panel relative flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-surface"
    >
      <div className="app-panel-heading">
        <span>{t(activePanel === "appearance" ? "Appearance" : "Vault")}</span>
        <button type="button" onClick={() => setActivePanel(null)} aria-label={t("Close")} className="h-11 w-11 rounded-md hover:bg-surface-hover">×</button>
      </div>
      {activePanel === "appearance" ? <AppearancePanel /> : <SearchPanel />}

      <div
        role="separator"
        aria-label={t("Resize side panel")}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={getMaxWidth()}
        aria-valuenow={Math.round(width)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="app-side-resize absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none select-none hover:bg-primary/30"
      />
    </aside>
  );
}
