import { fitBoard } from "../boards/fit-board";
import type { Board } from "../boards/types";
import type { Group } from "../groups/types";
import { isMobileLayout } from "../layout/mobile-layout";
import { openDatabase } from "../notes/notes-db";
import type { Note } from "../notes/types";

type Demo = { notes: Note[]; groups: Group[]; boards: Board[] };

export type OpenedDemo = { boardId: string; groupIds: string[] };

const SIDE_PANEL_WIDTH = 256;

function openingViewport(board: Board) {
  const mobile = isMobileLayout();
  const grouped = new Set(board.groups?.flatMap((group) => group.members));
  const loose = board.placements.filter((item) => !grouped.has(item.id));
  const shown = mobile && loose.length ? { ...board, groups: [], strokes: [], placements: loose } : board;
  return fitBoard(shown, { width: window.innerWidth - (mobile ? 0 : SIDE_PANEL_WIDTH), height: window.innerHeight });
}

async function isFirstVisit() {
  const databases = await indexedDB.databases();
  return !databases.some(({ name }) => name === "markis");
}

async function loadImages() {
  const files = import.meta.glob<string>("./images/*.webp", { query: "?url", import: "default", eager: true });
  return Promise.all(Object.entries(files).map(async ([path, url]) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load demo image");
    const name = path.slice(path.lastIndexOf("/") + 1);
    return { id: name.replace(".webp", ""), name, blob: await response.blob() };
  }));
}

export async function addDemoOnFirstVisit(): Promise<OpenedDemo | null> {
  try {
    if (!await isFirstVisit()) return null;
    const [{ default: content }, images] = await Promise.all([import("./demo.json"), loadImages()]);
    const demo = content as unknown as Demo;
    const boards = demo.boards.map((board) => ({ ...board, viewport: openingViewport(board) }));
    const stores = { ...demo, boards, images };
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(Object.keys(stores), "readwrite");
      for (const [store, rows] of Object.entries(stores)) {
        for (const row of rows) transaction.objectStore(store).put(row);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    return { boardId: boards[0].id, groupIds: demo.groups.map((group) => group.id) };
  } catch {
    return null;
  }
}
