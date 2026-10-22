import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createStore, Provider } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import "./styles/globals.css";
import App from "./App";

const store = createStore();

applyTheme(store.get(resolvedThemeAtom));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
