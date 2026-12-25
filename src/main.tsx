import { initializeDesktopClose } from "./features/storage/desktop-close";
import { createRoot } from "react-dom/client";
import { initializeSettings } from "./features/storage/settings-storage";
import "./styles/globals.css";
import { isFileDrop } from "./features/images/file-drop";
import { initializeProject, isDesktop } from "./features/storage/desktop-storage";
import { createStore } from "jotai";
import { translate } from "./features/language/translations";
import { hideBrowserLoading, showBrowserLoading } from "./features/browser-loading";

const preventFileNavigation = (event: DragEvent) => {
  if (event.dataTransfer && (isFileDrop(event.dataTransfer) || event.dataTransfer.types.includes("text/uri-list"))) event.preventDefault();
};
window.addEventListener("dragover", preventFileNavigation, true);
window.addEventListener("drop", preventFileNavigation, true);

const root = createRoot(document.getElementById("root")!);

async function start() {
  let t = (text: string) => text;
  if (isDesktop) {
    root.render(<p role="status" className="p-6 text-sm text-muted">{t("Loading…")}</p>);
  } else {
    showBrowserLoading(10);
    root.render(null);
  }
  try {
    await initializeSettings();
    const { languageAtom } = await import("./store/language-atoms");
    const language = createStore().get(languageAtom);
    t = (text: string) => translate(text, language);
    if (isDesktop) {
      root.render(<p role="status" className="p-6 text-sm text-muted">{t("Loading…")}</p>);
    } else {
      document.documentElement.lang = language;
      showBrowserLoading(25, t("Loading…"));
    }
    if (isDesktop) {
      if (!await initializeProject()) {
        const { ProjectWelcome } = await import("./components/search/ProjectSwitcher");
        const { resolvedThemeAtom } = await import("./store/theme-atoms");
        const { applyTheme } = await import("./themes/apply-theme");
        applyTheme(createStore().get(resolvedThemeAtom));
        root.render(<ProjectWelcome />);
        return;
      }
      await initializeDesktopClose();
    }
    const { mountApp } = await import("./bootstrap");
    if (import.meta.env.DESKTOP) {
      mountApp(root);
    } else {
      const { addDemoOnFirstVisit } = await import("./features/demo/first-visit");
      const demo = await addDemoOnFirstVisit();
      showBrowserLoading(60);
      mountApp(root, demo);
    }
  } catch {
    hideBrowserLoading();
    root.render(
      <main className="flex min-h-dvh items-center justify-center gap-4 p-6 text-sm">
        <p role="alert">{t("Could not open Markis.")}</p>
        <button type="button" onClick={() => { void start(); }} className="cursor-pointer rounded-md px-3 py-2 text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary">{t("Retry")}</button>
      </main>,
    );
  }
}

void start();
