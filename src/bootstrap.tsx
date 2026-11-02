import { setDesktopFlush } from "./features/storage/desktop-close";
import { flushLibrary } from "./features/storage/flush-library";
import { StrictMode } from "react";
import type { Root } from "react-dom/client";
import { createStore, Provider } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import App from "./App";
import { activeDocumentAtom, selectedBoardIdAtom } from "./store/layout-atoms";

export function mountApp(root: Root, demoBoardId: string | null = null) {
  const store = createStore();
  if (demoBoardId) {
    store.set(selectedBoardIdAtom, demoBoardId);
    store.set(activeDocumentAtom, "board");
  }
  setDesktopFlush(() => flushLibrary(store));

  applyTheme(store.get(resolvedThemeAtom));

  root.render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>,
  );
}
