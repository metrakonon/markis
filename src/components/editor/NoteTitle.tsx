import { TitleAlignmentButton } from "./TitleAlignmentButton";
import { useTranslation } from "../../hooks/use-translation";
import { useSetAtom } from "jotai";
import type { Note } from "../../features/notes/types";
import { updateNoteAtom } from "../../store/note-atoms";

export function NoteTitle({ note }: { note: Note }) {
  const t = useTranslation();
  const updateNote = useSetAtom(updateNoteAtom);

  return (
    <div className="note-title-field">
      <input
        aria-label={t("Note title")}
        data-note-title-id={note.id}
        type="text"
        value={note.title}
        onChange={(event) => updateNote(note.id, { title: event.currentTarget.value }, {
          source: event.currentTarget, from: 0, to: 0, end: 0,
        })}
        placeholder={t("Untitled Note")}
        style={{ textAlign: note.titleAlignment, fontSize: note.titleFontSize, lineHeight: note.titleFontSize ? 1.5 : undefined }}
        className="note-title w-full min-w-0 border-none bg-transparent text-3xl font-semibold text-foreground outline-none placeholder:text-muted"
      />
      <TitleAlignmentButton />
    </div>
  );
}
