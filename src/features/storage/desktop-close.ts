import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { createCloseCoordinator } from "./close-coordinator";
import { isDesktop } from "./desktop-storage";
import { getPendingImageImports } from "./image-imports";
import { flushSettings } from "./settings-storage";

let flush = flushSettings;
let initialization: Promise<void> | null = null;

export const desktopClose = createCloseCoordinator({
  prepare: () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  },
  getImports: getPendingImageImports,
  flush: () => flush(),
  finish: () => invoke("finish_close"),
});

export function setDesktopFlush(operation: () => Promise<void>): void {
  flush = operation;
}

export function isDesktopClosing(): boolean {
  return desktopClose.getSnapshot().phase !== "idle";
}

export function initializeDesktopClose(): Promise<void> {
  if (!isDesktop) return Promise.resolve();
  if (initialization) return initialization;
  initialization = (async () => {
    const unlisten = await listen("markis-close-requested", () => { void desktopClose.request(); });
    try {
      await invoke("enable_close_guard");
    } catch (error) {
      unlisten();
      throw error;
    }
  })().catch((error) => {
    initialization = null;
    throw error;
  });
  return initialization;
}
