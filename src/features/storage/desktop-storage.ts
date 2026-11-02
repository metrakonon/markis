import { invoke, isTauri } from "@tauri-apps/api/core";

export const isDesktop = isTauri();

type Collection = "notes" | "groups" | "boards";

export function openVaultFolder(): Promise<void> {
  return invoke("open_vault_folder");
}

export function loadDesktopDocuments<T>(collection: Collection): Promise<T[]> {
  return invoke("load_documents", { collection });
}

export function saveDesktopDocuments<T>(collection: Collection, documents: T[]): Promise<void> {
  return invoke("save_documents", { collection, documents });
}

export async function saveDesktopImage(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return invoke("save_image", bytes);
}

export async function loadDesktopImage(id: string): Promise<Blob> {
  const bytes = await invoke<ArrayBuffer>("load_image", { id });
  return new Blob([bytes]);
}
