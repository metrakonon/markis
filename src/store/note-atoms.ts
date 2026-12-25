import { atom } from "jotai";
import type { Note } from "../features/notes/types";
import { activeDocumentAtom, noteBoardOriginAtom } from "./layout-atoms";
import { recordEditAtom, type TypingGroup } from "./edit-history-atoms";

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
  (get, set, parentGroupId: string | null = null, content: string = "") => {
    if (!get(notesReadyAtom)) return;

    const now = Date.now();

    const note: Note = {
      id: crypto.randomUUID(),
      title: "Untitled Note",
      content,
      richContent: {
        type: "doc",
        content: content.split("\n").map((text) => text ? { type: "paragraph", content: [{ type: "text", text }] } : { type: "paragraph" }),
      },
      parentGroupId,
      createdAt: now,
      updatedAt: now,
    };

    set(notesAtom, (notes) => [note, ...notes]);
    set(selectedNoteIdAtom, note.id);

    return note.id;
  },
);

type NoteChanges = Partial<Pick<Note, "title" | "titleFontSize">> & (
  | { content: string; richContent: Note["richContent"] }
  | { content?: never; richContent?: never }
);

const applyNoteChangesAtom = atom(null, (_get, set, id: string, changes: NoteChanges) => {
  set(notesAtom, (notes) => notes.map((note) =>
    note.id === id ? { ...note, ...changes, updatedAt: Date.now() } : note,
  ));
});

export const updateNoteAtom = atom(
  null,
  (
    get,
    set,
    id: string,
    changes: NoteChanges,
    group?: TypingGroup,
  ) => {
    const note = get(notesAtom).find((item) => item.id === id);
    if (!note) return;
    const keys = Object.keys(changes) as (keyof NoteChanges)[];
    if (keys.every((key) => note[key] === changes[key])) return;
    const before = Object.fromEntries(keys.map((key) => [key, note[key]])) as NoteChanges;
    set(recordEditAtom, {
      available: (get) => get(notesAtom).some((item) => item.id === id),
      undo: (set) => set(applyNoteChangesAtom, id, before),
      redo: (set) => set(applyNoteChangesAtom, id, changes),
    }, group && { ...group, noteId: id });
    set(applyNoteChangesAtom, id, changes);
  },
);

export const moveNoteAtom = atom(
  null,
  (get, set, noteId: string, parentGroupId: string | null) => {
    set(
      notesAtom,
      get(notesAtom).map((note) =>
        note.id === noteId && note.parentGroupId !== parentGroupId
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
