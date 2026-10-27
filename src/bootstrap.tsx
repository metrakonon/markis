import { setDesktopFlush } from "./features/storage/desktop-close";
import { flushLibrary } from "./features/storage/flush-library";
import { StrictMode } from "react";
import type { Root } from "react-dom/client";
import { createStore, Provider } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import App from "./App";

export function mountApp(root: Root) {
  const store = createStore();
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
