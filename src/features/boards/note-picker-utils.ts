import type { Note } from "../notes/types";

export function findBoardNotes(notes: Note[], query: string) {
  const normalized = query.trim().toLowerCase();
  const matches = notes.filter((note) => !normalized || note.title.toLowerCase().includes(normalized));
  matches.sort((a, b) => b.updatedAt - a.updatedAt || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  return { notes: matches, total: matches.length };
}

export const NOTE_RESULT_HEIGHT = 44;

export function noteResultWindow(total: number, scrollTop: number) {
  const start = Math.max(0, Math.min(Math.floor(scrollTop / NOTE_RESULT_HEIGHT) - 4, total - 20));
  const end = Math.min(total, start + 20);
  return { start, end, paddingTop: start * NOTE_RESULT_HEIGHT, paddingBottom: (total - end) * NOTE_RESULT_HEIGHT };
}
