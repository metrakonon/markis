import { isDesktop, loadDesktopDocuments, saveDesktopDocuments } from "../storage/desktop-storage";
import { openDatabase } from "../notes/notes-db";
import type { Board } from "./types";

let writeQueue = Promise.resolve();

export async function loadBoards(): Promise<Board[]> {
  await writeQueue;
  if (isDesktop) return loadDesktopDocuments<Board>("boards");
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("boards", "readonly");
    const request = transaction.objectStore("boards").getAll();
    request.onsuccess = () => resolve(request.result as Board[]);
    request.onerror = () => reject(request.error);
  });
}

export function saveBoards(boards: Board[]): Promise<void> {
  const operation = writeQueue.then(async () => {
    if (isDesktop) return saveDesktopDocuments("boards", boards);
    const database = await openDatabase();
    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("boards", "readwrite");
      const store = transaction.objectStore("boards");
      store.clear();
      for (const board of boards) store.put(board);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
  writeQueue = operation.catch(() => {});
  return operation;
}
