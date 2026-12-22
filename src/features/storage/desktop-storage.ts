import type { Desktop } from "../../../electron/preload";

declare global {
  interface Window {
    markis: Desktop;
  }
}

export const isDesktop = import.meta.env.DESKTOP === true;

type Collection = "notes" | "groups" | "boards";

export let folderPath = "";
export let projectName = "";

export async function initializeProject() {
  const projects = await window.markis.projects();
  const current = projects.find(project => project.current);
  folderPath = current?.path ?? "";
  projectName = current?.name ?? "";
  return Boolean(projectName);
}

export function loadDesktopDocuments<T>(collection: Collection): Promise<T[]> {
  return window.markis.load<T>(collection);
}

export function saveDesktopDocuments<T>(collection: Collection, documents: T[]): Promise<void> {
  return window.markis.save(collection, documents);
}

export async function saveDesktopImage(file: File): Promise<string> {
  return window.markis.saveImage(new Uint8Array(await file.arrayBuffer()));
}

export async function loadDesktopImage(id: string): Promise<Blob> {
  return new Blob([await window.markis.loadImage(id)]);
}
