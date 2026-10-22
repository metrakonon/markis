import { atom } from "jotai";
import { activeDocumentAtom } from "./layout-atoms";
import { selectedNoteIdAtom } from "./note-atoms";
import { boardEditingNoteIdAtom } from "./board-atoms";

export const activeEditorNoteIdAtom = atom((get) =>
  get(activeDocumentAtom) === "board" ? get(boardEditingNoteIdAtom) : get(selectedNoteIdAtom),
);
