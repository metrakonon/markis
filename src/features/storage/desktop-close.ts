import type { ProjectAction } from "../../../electron/project-types";
import { createCloseCoordinator } from "./close-coordinator";
import { isDesktop } from "./desktop-storage";
import { getPendingImageImports } from "./image-imports";
import { flushSettings } from "./settings-storage";

let flush = flushSettings;
let initialized = false;
let destination: ProjectAction | null = null;

export const desktopClose = createCloseCoordinator({
  prepare: () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  },
  getImports: getPendingImageImports,
  flush: () => flush(),
  finish: () => destination
    ? window.markis.switchProject(destination)
    : window.markis.finish(),
});

export function setDesktopFlush(operation: () => Promise<void>): void {
  flush = operation;
}

export function isDesktopClosing(): boolean {
  return desktopClose.getSnapshot().phase !== "idle";
}

export async function initializeDesktopClose(): Promise<void> {
  if (!isDesktop || initialized) return;
  await window.markis.guard(() => {
    if (!isDesktopClosing()) void desktopClose.request();
  });
  initialized = true;
}

desktopClose.subscribe(() => {
  if (!isDesktopClosing()) destination = null;
});

export function switchProject(action: ProjectAction) {
  if (isDesktopClosing()) return;
  destination = action;
  void desktopClose.request();
}

export function isSwitchingProject() {
  return destination !== null;
}
