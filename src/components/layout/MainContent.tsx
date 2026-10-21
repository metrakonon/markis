import { useAtomValue, useSetAtom } from "jotai";
import {
  notesAtom,
  selectedNoteIdAtom,
  updateNoteAtom,
  deleteNoteAtom,
} from "../../store/note-atoms";

export function MainContent() {
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const deleteNote = useSetAtom(deleteNoteAtom);

  const selectedNote = notes.find((note) => note.id === selectedNoteId);

  if (!selectedNote) {
    return (
      <main className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-auto bg-background p-8">
        <div className="text-center">
          <h1 className="text-3xl font-semibold text-foreground">Markis</h1>

          <p className="mt-3 text-sm text-muted">
            A cozy place for your thoughts.
          </p>
        </div>
      </main>
    );
  }

  const handleDelete = () => {
    const confirmed = window.confirm(
      `Delete "${selectedNote.title || "Untitled Note"}"?`,
    );

    if (confirmed) {
      deleteNote(selectedNote.id);
    }
  };

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-8 py-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <span className="text-xs text-muted">NOTE</span>

          <button
            type="button"
            onClick={handleDelete}
            className="cursor-pointer rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-hover hover:text-red-400"
          >
            Delete
          </button>
        </div>

        <input
          aria-label="Note title"
          type="text"
          value={selectedNote.title}
          onChange={(event) =>
            updateNote(selectedNote.id, { title: event.target.value })
          }
          placeholder="Untitled Note"
          className="w-full border-none bg-transparent text-3xl font-semibold text-foreground outline-none placeholder:text-muted"
        />

        <div className="my-6 h-px w-full bg-border" />

        <textarea
          key={selectedNote.id}
          aria-label="Note content"
          value={selectedNote.content}
          onChange={(event) =>
            updateNote(selectedNote.id, { content: event.target.value })
          }
          placeholder="Start writing..."
          className="min-h-80 w-full flex-1 resize-none border-none bg-transparent text-base leading-7 text-foreground outline-none placeholder:text-muted"
        />
      </div>
    </main>
  );
}
