import { ProjectSwitcher } from "../search/ProjectSwitcher";
import { isDesktop } from "../../features/storage/desktop-storage";
import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { useAtom } from "jotai";
import { activePanelAtom, sidebarWidthAtom } from "../../store/layout-atoms";
import { ExplorerTree } from "../explorer/ExplorerTree";
import { SearchPanel } from "../search/SearchPanel";
import { themeAtom } from "../../store/theme-atoms";
import { languageAtom } from "../../store/language-atoms";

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
  expand: "M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5ZM8 8h.1M8 12h.1M8 16h.1",
  collapse: "M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5ZM7 7h2v10H7Z",
  sun: "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  moon: "M20.5 15a8.5 8.5 0 1 1-11.5-11.5A8.5 8.5 0 0 0 20.5 15Z",
};

type PanelButtonProps = {
  icon: keyof typeof icons | "EN" | "UA";
  label: string;
  active?: boolean;
  onClick: () => void;
};

function PanelButton({ icon, label, active, onClick }: PanelButtonProps) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} onClick={onClick}
      className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-foreground aria-pressed:bg-surface-active aria-pressed:text-foreground">
      {icon === "EN" || icon === "UA" ? (
        <span aria-hidden="true" className="text-xs font-semibold">{icon}</span>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={icons[icon]} />
        </svg>
      )}
    </button>
  );
}

export function SidePanel() {
  const t = useTranslation();
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const [width, setWidth] = useAtom(sidebarWidthAtom);
  const [theme, setTheme] = useAtom(themeAtom);
  const [language, setLanguage] = useAtom(languageAtom);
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
    <div className="sidebar-reopen absolute left-0 top-0 z-20 rounded-r-lg border border-l-0 border-border bg-surface shadow-sm">
      <PanelButton icon="expand" label={t("Expand")} onClick={() => setActivePanel("vault")} />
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
          <PanelButton icon="collapse" label={t("Collapse")} onClick={() => setActivePanel(null)} />
        </div>
      </nav>
      {activePanel === "vault" && <ExplorerTree />}
      {activePanel === "search" && <SearchPanel inputRef={searchInput} />}
      <footer className="sidebar-controls mt-auto flex shrink-0 items-center justify-end gap-1 border-t border-border p-2">
        {isDesktop && <ProjectSwitcher />}
        <PanelButton
          icon={theme === "dark" ? "moon" : "sun"}
          label={t(theme === "dark" ? "Switch to light" : "Switch to dark")}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        />
        <PanelButton
          icon={language === "uk" ? "UA" : "EN"}
          label={t(language === "uk" ? "Switch to English" : "Switch to Ukrainian")}
          onClick={() => setLanguage(language === "uk" ? "en" : "uk")}
        />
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
