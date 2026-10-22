import { openDatabase } from "../notes/notes-db";
import { createBoard, type Board } from "./types";

let writeQueue = Promise.resolve();

export async function loadBoard(): Promise<Board> {
  await writeQueue;
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("boards", "readonly");
    const request = transaction.objectStore("boards").get("board");
    request.onsuccess = () => resolve((request.result as Board | undefined) ?? createBoard());
    request.onerror = () => reject(request.error);
  });
}

export function saveBoard(board: Board): Promise<void> {
  const operation = writeQueue.then(async () => {
    const database = await openDatabase();
    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("boards", "readwrite");
      transaction.objectStore("boards").put(board);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
  writeQueue = operation.catch(() => {});
  return operation;
}
