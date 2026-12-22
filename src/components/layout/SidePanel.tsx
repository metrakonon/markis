import { ProjectSwitcher } from "../search/ProjectSwitcher";
import { isDesktop } from "../../features/storage/desktop-storage";
import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { useAtom } from "jotai";
import { activePanelAtom, sidebarWidthAtom } from "../../store/layout-atoms";
import { ExplorerTree } from "../explorer/ExplorerTree";
import { SearchPanel } from "../search/SearchPanel";
import { AppearancePanel } from "../appearance/AppearancePanel";

const MIN_WIDTH = 180;
const SNAP_THRESHOLD = 20;
const MIN_CONTENT_WIDTH = 240;

type DragState = {
  startX: number;
  startWidth: number;
  pointerId: number;
};

const icons = {
  explorer: "M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21",
  sidebar: "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 4v16",
  appearance: "M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H17a4 4 0 0 0 4-4c0-4-4-8-9-8ZM7 12h.1M10 8h.1M15 8h.1M17 11h.1",
};

type PanelButtonProps = {
  icon: keyof typeof icons;
  label: string;
  active?: boolean;
  onClick: () => void;
};

function PanelButton({ icon, label, active, onClick }: PanelButtonProps) {
  return (
    <button title={label} aria-label={label} aria-pressed={active} onClick={onClick}
      className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground aria-pressed:bg-surface-hover aria-pressed:text-foreground">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={icons[icon]} />
      </svg>
    </button>
  );
}

export function SidePanel() {
  const t = useTranslation();
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const [width, setWidth] = useAtom(sidebarWidthAtom);
  const dragState = useRef<DragState | null>(null);

  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !event.shiftKey || event.altKey || event.code !== "KeyF" || event.isComposing) return;
      if (document.querySelector('dialog[open], [role="alertdialog"], [role="dialog"]:not([popover]), :popover-open')) return;
      event.preventDefault();
      setActivePanel("search");
      searchInput.current?.select();
    };
    window.addEventListener("keydown", openSearch, true);
    return () => window.removeEventListener("keydown", openSearch, true);
  }, [setActivePanel]);

  const getMaxWidth = () =>
    Math.max(
      MIN_WIDTH,
      window.innerWidth - MIN_CONTENT_WIDTH,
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
      setWidth(drag.startWidth);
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

  if (!activePanel) return (
    <div className="sidebar-reopen absolute left-0 top-1/2 z-20 rounded-r-lg border border-l-0 border-border bg-surface shadow-sm">
      <PanelButton icon="sidebar" label={t("Open sidebar")} onClick={() => setActivePanel("vault")} />
    </div>
  );

  return (
    <aside
      aria-label={t("Application navigation")}
      style={{ width }}
      className="app-side-panel relative flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-surface"
    >
      <nav className="sidebar-controls flex shrink-0 items-center gap-1 border-b border-border px-2 py-1.5">
        <PanelButton icon="explorer" label={t("Explorer")} active={activePanel === "vault"} onClick={() => setActivePanel("vault")} />
        <PanelButton icon="search" label={t("Search") + " (Ctrl+Shift+F)"} active={activePanel === "search"} onClick={() => {
          setActivePanel("search");
          searchInput.current?.focus();
        }} />
        <div className="ml-auto">
          <PanelButton icon="sidebar" label={t("Close sidebar")} onClick={() => setActivePanel(null)} />
        </div>
      </nav>
      {activePanel === "vault" && <ExplorerTree />}
      {activePanel === "search" && <SearchPanel inputRef={searchInput} />}
      {activePanel === "appearance" && <AppearancePanel />}
      <footer className="sidebar-controls mt-auto flex shrink-0 items-center justify-end gap-1 border-t border-border p-2">
        {isDesktop && <ProjectSwitcher />}
        <PanelButton icon="appearance" label={t("Appearance")} active={activePanel === "appearance"}
          onClick={() => setActivePanel(activePanel === "appearance" ? "vault" : "appearance")} />
      </footer>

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
