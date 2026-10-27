import type { createStore } from "jotai";
import { notesAtom, notesReadyAtom } from "../../store/note-atoms";
import { groupsAtom, groupsReadyAtom } from "../../store/group-atoms";
import { boardsAtom, boardsReadyAtom } from "../../store/board-library-atoms";
import { saveNotes } from "../notes/notes-db";
import { saveGroups } from "../groups/groups-db";
import { saveBoards } from "../boards/boards-db";
import { flushSettings } from "./settings-storage";

export async function flushLibrary(store: ReturnType<typeof createStore>): Promise<void> {
  const writes = [flushSettings()];
  if (store.get(notesReadyAtom)) writes.push(saveNotes(store.get(notesAtom)));
  if (store.get(groupsReadyAtom)) writes.push(saveGroups(store.get(groupsAtom)));
  if (store.get(boardsReadyAtom)) writes.push(saveBoards(store.get(boardsAtom)));
  const results = await Promise.allSettled(writes);
  if (results.some((result) => result.status === "rejected")) throw new Error("Could not save library");
}
