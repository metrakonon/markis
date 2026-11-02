import { useTranslation } from "../../hooks/use-translation";
import { useAtomValue, useSetAtom } from "jotai";
import type { NoteTitleAlignment } from "../../features/notes/types";
import {
  notesAtom,
  updateNoteAtom,
} from "../../store/note-atoms";
import { activeEditorNoteIdAtom } from "../../store/editor-atoms";

const ALIGNMENTS: Record<
  NoteTitleAlignment,
  { label: string; next: NoteTitleAlignment; path: string }
> = {
  center: {
    label: "centre",
    next: "right",
    path: "M4 6h16M7 10h10M4 14h16M7 18h10",
  },
  right: {
    label: "right",
    next: "left",
    path: "M4 6h16M10 10h10M4 14h16M10 18h10",
  },
  left: {
    label: "left",
    next: "center",
    path: "M4 6h16M4 10h10M4 14h16M4 18h10",
  },
};

export function TitleAlignmentButton() {
  const t = useTranslation();
  const notes = useAtomValue(notesAtom);
  const noteId = useAtomValue(activeEditorNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);

  const note = notes.find((item) => item.id === noteId);

  if (!note) return null;

  const alignment = note.titleAlignment;
  const current = ALIGNMENTS[alignment];
  const next = ALIGNMENTS[current.next];
  const action = `Align title ${next.label}`;

  return (
    <button
      type="button"
      aria-label={`${t("Title alignment")}: ${t(current.label)}. ${t(action)}`}
      title={t(action)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => updateNote(note.id, { titleAlignment: current.next })}
      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d={current.path} />
      </svg>
    </button>
  );
}
