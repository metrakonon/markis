import { EditorContent, useCurrentEditor, useEditorState } from "@tiptap/react";
import { useAtomValue, useSetAtom } from "jotai";
import {
  notesAtom,
  selectedNoteIdAtom,
  updateNoteAtom,
} from "../../store/note-atoms";

export function MainContent() {
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const { editor } = useCurrentEditor();

  const isEmpty = useEditorState({
    editor,
    selector: ({ editor }) => editor?.isEmpty ?? true,
  });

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

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-8 py-12">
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

        <div className="relative flex-1">
          {editor && isEmpty && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 text-base leading-7 text-muted"
            >
              Start writing...
            </span>
          )}

          <EditorContent key={selectedNote.id} editor={editor} />
        </div>
      </div>
    </main>
  );
}
