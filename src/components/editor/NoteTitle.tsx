import { useTranslation } from "../../hooks/use-translation";
import { useSetAtom } from "jotai";
import type { Note } from "../../features/notes/types";
import { updateNoteAtom } from "../../store/note-atoms";

export function NoteTitle({ note, canvas = false }: { note: Note; canvas?: boolean }) {
  const t = useTranslation();
  const updateNote = useSetAtom(updateNoteAtom);

  return (
    <input
      aria-label={t("Note title")}
      data-note-title-id={note.id}
      type="text"
      value={note.title}
      onChange={(event) => updateNote(note.id, { title: event.currentTarget.value }, {
        source: event.currentTarget, from: 0, to: 0, end: 0,
      })}
      placeholder={t("Untitled Note")}
      style={canvas ? undefined : { fontSize: note.titleFontSize, lineHeight: note.titleFontSize ? 1.5 : undefined }}
      className="note-title w-full min-w-0 border-none bg-transparent text-left text-3xl font-bold text-foreground outline-none placeholder:text-muted"
    />
  );
}
