import { isDesktop, loadDesktopDocuments, saveDesktopDocuments } from "../storage/desktop-storage";
import type { Note } from "./types";

const DATABASE_NAME = "markis";
const DATABASE_VERSION = 5;
const NOTES_STORE = "notes";
const GROUPS_STORE = "groups";

let databasePromise: Promise<IDBDatabase> | null = null;
let writeQueue = Promise.resolve();

export function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(NOTES_STORE)) {
        database.createObjectStore(NOTES_STORE, { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains(GROUPS_STORE)) {
        database.createObjectStore(GROUPS_STORE, { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains("images")) {
        database.createObjectStore("images", { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains("boards")) {
        database.createObjectStore("boards", { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains("demo")) {
        database.createObjectStore("demo");
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => {
      databasePromise = null;
      reject(request.error);
    };

    request.onblocked = () => {
      databasePromise = null;
      reject(new Error("Database upgrade blocked by another tab"));
    };
  });

  return databasePromise;
}

export async function loadNotes(): Promise<Note[]> {
  await writeQueue;
  if (isDesktop) return loadDesktopDocuments<Note>("notes");

  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, "readonly");
    const request = transaction.objectStore(NOTES_STORE).getAll();

    request.onsuccess = () => resolve(request.result as Note[]);
    request.onerror = () => reject(request.error);
  });
}

async function writeNotes(notes: Note[]): Promise<void> {
  if (isDesktop) return saveDesktopDocuments("notes", notes);
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, "readwrite");
    const store = transaction.objectStore(NOTES_STORE);

    store.clear();

    for (const note of notes) {
      store.put(note);
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function saveNotes(notes: Note[]): Promise<void> {
  const operation = writeQueue.then(() => writeNotes(notes));

  writeQueue = operation.catch(() => {});

  return operation;
}
