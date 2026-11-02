import type { Board } from "../boards/types";
import type { Note } from "../notes/types";
import type { Group } from "../groups/types";
import { openDatabase } from "../notes/notes-db";

type DemoVault = {
  boardId: string;
  boards: Board[];
  notes: Note[];
  groups: Group[];
  images: { id: string; name: string }[];
};

type DemoImage = { id: string; name: string; blob: Blob };

const collections = ["notes", "groups", "boards", "images"];

export function initializeDemoStorage(
  database: IDBDatabase,
  vault?: DemoVault,
  images: DemoImage[] = [],
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([...collections, "demo"], "readwrite");
    const marker = transaction.objectStore("demo").get("initialized");
    const counts = collections.map((name) => transaction.objectStore(name).count());
    let pending = counts.length + 1;
    let boardId: string | null = null;

    const decide = () => {
      if (--pending !== 0 || marker.result) return;
      if (counts.some((count) => count.result > 0)) {
        transaction.objectStore("demo").put(true, "initialized");
        return;
      }
      if (!vault) return;
      for (const name of ["notes", "groups", "boards"] as const) {
        const store = transaction.objectStore(name);
        for (const document of vault[name]) store.add(document);
      }
      for (const image of images) transaction.objectStore("images").add(image);
      transaction.objectStore("demo").put(true, "initialized");
      boardId = vault.boardId;
    };

    marker.onsuccess = decide;
    counts.forEach((count) => { count.onsuccess = decide; });
    transaction.oncomplete = () => resolve(boardId);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Could not initialize demo"));
  });
}

export async function initializeBrowserDemo(): Promise<string | null> {
  const database = await openDatabase();
  const initialized = await new Promise<boolean>((resolve, reject) => {
    const transaction = database.transaction([...collections, "demo"], "readonly");
    const marker = transaction.objectStore("demo").get("initialized");
    const counts = collections.map((name) => transaction.objectStore(name).count());
    transaction.oncomplete = () => resolve(Boolean(marker.result) || counts.some((count) => count.result > 0));
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  if (initialized) {
    await initializeDemoStorage(database);
    return null;
  }

  const response = await fetch(`${import.meta.env.BASE_URL}demo/vault.json`);
  if (!response.ok) throw new Error("Could not load demo");
  const vault: DemoVault = await response.json();
  const images = await Promise.all(vault.images.map(async (image) => {
    const response = await fetch(`${import.meta.env.BASE_URL}demo/images/${image.id}`);
    if (!response.ok) throw new Error("Could not load demo image");
    return { ...image, blob: await response.blob() };
  }));

  return initializeDemoStorage(database, vault, images);
}
