import { invoke } from "@tauri-apps/api/core";
import { isDesktop } from "./desktop-storage";

let settings: Record<string, unknown> = {};
let writeQueue = Promise.resolve();
let revision = 0;
let status = { failed: false, busy: false };
const listeners = new Set<() => void>();

function updateStatus(failed: boolean, busy: boolean) {
  status = { failed, busy };
  listeners.forEach((listener) => listener());
}

export async function initializeSettings(): Promise<void> {
  if (isDesktop) settings = await invoke("load_settings");
}

export function retrySettings(): void {
  const currentRevision = ++revision;
  const snapshot = settings;
  updateStatus(status.failed, true);
  const operation = writeQueue.then(() => invoke<void>("save_settings", { settings: snapshot }));
  writeQueue = operation.catch(() => {});
  void operation.then(() => {
    if (revision === currentRevision) updateStatus(false, false);
  }, () => {
    if (revision === currentRevision) updateStatus(true, false);
  });
}

export const desktopSettingsStorage = {
  getItem(key: string, initialValue: unknown): unknown {
    return Object.hasOwn(settings, key) ? settings[key] : initialValue;
  },
  setItem(key: string, value: unknown): void {
    settings = { ...settings, [key]: value };
    retrySettings();
  },
  removeItem(key: string): void {
    settings = { ...settings };
    delete settings[key];
    retrySettings();
  },
};

export function subscribeSettingsStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getSettingsStatus() {
  return status;
}
