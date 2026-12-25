import { desktopSettingsStorage } from "./features/storage/settings-storage";
import { isDesktop } from "./features/storage/desktop-storage";
import { selectedNoteIdAtom } from "./store/note-atoms";
import { activePanelAtom, sidebarWidthAtom } from "./store/layout-atoms";
import { setDesktopFlush } from "./features/storage/desktop-close";
import { flushLibrary } from "./features/storage/flush-library";
import { StrictMode } from "react";
import type { Root } from "react-dom/client";
import { createStore, Provider } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import App from "./App";
import { expandedGroupIdsAtom } from "./store/group-atoms";
import type { OpenedDemo } from "./features/demo/first-visit";
import { activeDocumentAtom, selectedBoardIdAtom } from "./store/layout-atoms";

export function mountApp(root: Root, demo: OpenedDemo | null = null) {
  const store = createStore();
  if (demo) {
    store.set(expandedGroupIdsAtom, demo.groupIds);
    store.set(selectedBoardIdAtom, demo.boardId);
    store.set(activeDocumentAtom, "board");
  }
  if (isDesktop) {
    const saved = desktopSettingsStorage.getItem("workspace", {}) as Record<string, unknown>;
    if (typeof saved.note === "string") store.set(selectedNoteIdAtom, saved.note);
    if (typeof saved.board === "string") store.set(selectedBoardIdAtom, saved.board);
    if (saved.document === "board") store.set(activeDocumentAtom, "board");
    if (saved.panel === null || saved.panel === "search") store.set(activePanelAtom, saved.panel);
    if (typeof saved.width === "number") store.set(sidebarWidthAtom, Math.max(180, Math.min(saved.width, window.innerWidth - 240)));
    setDesktopFlush(() => {
      desktopSettingsStorage.setItem("workspace", {
        note: store.get(selectedNoteIdAtom),
        board: store.get(selectedBoardIdAtom),
        document: store.get(activeDocumentAtom),
        panel: store.get(activePanelAtom),
        width: store.get(sidebarWidthAtom),
      });
      return flushLibrary(store);
    });
  }

  applyTheme(store.get(resolvedThemeAtom));

  root.render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>,
  );
}
