import { initializeDesktopClose } from "./features/storage/desktop-close";
import { createRoot } from "react-dom/client";
import { initializeSettings } from "./features/storage/settings-storage";
import "./styles/globals.css";

const root = createRoot(document.getElementById("root")!);

async function start() {
  root.render(<p role="status" className="p-6 text-sm text-muted">Loading…</p>);
  try {
    await initializeDesktopClose();
    await initializeSettings();
    const { mountApp } = await import("./bootstrap");
    mountApp(root);
  } catch {
    root.render(
      <main className="flex min-h-dvh items-center justify-center gap-4 p-6 text-sm">
        <p role="alert">Could not open Markis.</p>
        <button type="button" onClick={() => { void start(); }} className="cursor-pointer rounded-md px-3 py-2 text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary">Retry</button>
      </main>,
    );
  }
}

void start();
