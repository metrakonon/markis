import type { ProjectEntry, ProjectAction } from "./project-types";
import { contextBridge, ipcRenderer } from "electron";

const session = ipcRenderer.sendSync("session");
const call = (channel: string, ...args: unknown[]) => ipcRenderer.invoke(channel, session, ...args);

const bridge = {
  projects: (): Promise<ProjectEntry[]> => call("projects"),
  choose: (parent: boolean): Promise<{ path: string; empty: boolean } | null> => call("choose", parent),
  switchProject: (action: ProjectAction): Promise<void> => call("switch", action),
  forget: (id: string): Promise<void> => call("forget", id),
  openFolder: (id: string): Promise<void> => call("folder", id),
  openLink: (url: string): Promise<void> => call("link", url),
  settings: (): Promise<Record<string, unknown>> => call("settings"),
  saveSettings: (settings: Record<string, unknown>): Promise<void> => call("saveSettings", settings),
  load: <T>(collection: string): Promise<T[]> => call("load", collection),
  save: (collection: string, documents: unknown[]): Promise<void> => call("save", collection, documents),
  loadImage: (id: string): Promise<Uint8Array<ArrayBuffer>> => call("loadImage", id),
  saveImage: (bytes: Uint8Array): Promise<string> => call("saveImage", bytes),
  finish: (): Promise<void> => call("finish"),
  guard: (callback: () => void): Promise<void> => {
    ipcRenderer.on("closing", () => callback());
    return call("guard");
  },
};

contextBridge.exposeInMainWorld("markis", bridge);
export type Desktop = typeof bridge;
