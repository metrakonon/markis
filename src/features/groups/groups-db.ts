import { isDesktop, loadDesktopDocuments, saveDesktopDocuments } from "../storage/desktop-storage";
import type { Group } from "./types";
import { openDatabase } from "../notes/notes-db";

const STORE_NAME = "groups";

let writeQueue = Promise.resolve();

export async function loadGroups(): Promise<Group[]> {
  await writeQueue;
  if (isDesktop) return loadDesktopDocuments<Group>("groups");

  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => resolve(request.result as Group[]);
    request.onerror = () => reject(request.error);
  });
}

async function writeGroups(groups: Group[]): Promise<void> {
  if (isDesktop) return saveDesktopDocuments("groups", groups);
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.clear();

    for (const group of groups) {
      store.put(group);
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function saveGroups(groups: Group[]): Promise<void> {
  const operation = writeQueue.then(() => writeGroups(groups));

  writeQueue = operation.catch(() => {});

  return operation;
}
