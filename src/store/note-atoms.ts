import { atom } from "jotai";
import type { Note } from "../features/notes/types";
import { activeDocumentAtom, noteBoardOriginAtom } from "./layout-atoms";

export const notesAtom = atom<Note[]>([]);

const currentNoteIdAtom = atom<string | null>(null);
export const selectedNoteIdAtom = atom(
  (get) => get(currentNoteIdAtom),
  (_get, set, id: string | null) => {
    set(noteBoardOriginAtom, null);
    set(currentNoteIdAtom, id);
    if (id !== null) set(activeDocumentAtom, "note");
  },
);

export const notesReadyAtom = atom(false);

export const createNoteAtom = atom(
  null,
  (get, set, parentGroupId: string | null = null) => {
    if (!get(notesReadyAtom)) return;

    const now = Date.now();

    const note: Note = {
      id: crypto.randomUUID(),
      title: "Untitled Note",
      titleAlignment: "center",
      content: "",
      parentGroupId,
      createdAt: now,
      updatedAt: now,
    };

    set(notesAtom, (notes) => [note, ...notes]);
    set(selectedNoteIdAtom, note.id);

    return note.id;
  },
);

export const updateNoteAtom = atom(
  null,
  (
    get,
    set,
    id: string,
    changes: Partial<
      Pick<Note, "title" | "titleAlignment" | "content" | "richContent">
    >,
  ) => {
    set(
      notesAtom,
      get(notesAtom).map((note) =>
        note.id === id
          ? {
              ...note,
              ...changes,
              richContent:
                changes.content !== undefined
                  ? changes.richContent
                  : (changes.richContent ?? note.richContent),
              updatedAt: Date.now(),
            }
          : note,
      ),
    );
  },
);

export const moveNoteAtom = atom(
  null,
  (get, set, noteId: string, parentGroupId: string | null) => {
    set(
      notesAtom,
      get(notesAtom).map((note) =>
        note.id === noteId && (note.parentGroupId ?? null) !== parentGroupId
          ? { ...note, parentGroupId, updatedAt: Date.now() }
          : note,
      ),
    );
  },
);

export const deleteNoteAtom = atom(null, (get, set, id: string) => {
  set(
    notesAtom,
    get(notesAtom).filter((note) => note.id !== id),
  );

  if (get(selectedNoteIdAtom) === id) {
    set(selectedNoteIdAtom, null);
  }
});
