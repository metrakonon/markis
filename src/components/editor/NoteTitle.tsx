import { useSetAtom } from "jotai";
import type { Note, NoteTitleAlignment } from "../../features/notes/types";
import { updateNoteAtom } from "../../store/note-atoms";

const ALIGNMENTS: {
  value: NoteTitleAlignment;
  label: string;
  path: string;
}[] = [
  {
    value: "left",
    label: "Align title left",
    path: "M4 6h16M4 10h10M4 14h16M4 18h10",
  },
  {
    value: "center",
    label: "Centre title",
    path: "M4 6h16M7 10h10M4 14h16M7 18h10",
  },
  {
    value: "right",
    label: "Align title right",
    path: "M4 6h16M10 10h10M4 14h16M10 18h10",
  },
];

export function NoteTitle({ note }: { note: Note }) {
  const updateNote = useSetAtom(updateNoteAtom);
  const alignment = note.titleAlignment ?? "center";

  return (
    <header className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Note title alignment"
        className="flex items-center gap-1 self-end"
      >
        {ALIGNMENTS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={option.label}
            title={option.label}
            aria-pressed={alignment === option.value}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() =>
              updateNote(note.id, { titleAlignment: option.value })
            }
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-primary ${
              alignment === option.value
                ? "bg-primary/20 text-primary"
                : "text-muted hover:bg-surface-hover hover:text-foreground"
            }`}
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
              <path d={option.path} />
            </svg>
          </button>
        ))}
      </div>

      <input
        aria-label="Note title"
        type="text"
        value={note.title}
        onChange={(event) => updateNote(note.id, { title: event.target.value })}
        placeholder="Untitled Note"
        style={{ textAlign: alignment }}
        className="w-full min-w-0 border-none bg-transparent text-3xl font-semibold text-foreground outline-none placeholder:text-muted"
      />
    </header>
  );
}
