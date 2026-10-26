import { useEffect } from "react";
import { EditorContent, useCurrentEditor } from "@tiptap/react";
import { useAtomValue, useSetAtom } from "jotai";
import { noteOriginBoardAtom, returnToBoardAtom } from "../../store/board-atoms";
import { NoteTitle } from "../editor/NoteTitle";
import { NoteDrawing } from "../editor/NoteDrawing";
import { useBlankLineClick } from "../../hooks/use-blank-line-click";
import { notesAtom, selectedNoteIdAtom } from "../../store/note-atoms";

export function MainContent() {
  const originBoard = useAtomValue(noteOriginBoardAtom);
  const returnToBoard = useSetAtom(returnToBoardAtom);
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const { editor } = useCurrentEditor();

  const blankLineHandlers = useBlankLineClick(editor);

  const selectedNote = notes.find((note) => note.id === selectedNoteId);
  const noteId = selectedNote?.id;

  useEffect(() => {
    if (!editor || !noteId) return;

    const frame = window.requestAnimationFrame(() => {
      if (editor.isDestroyed || !editor.isEditable) return;

      const activeElement = document.activeElement;
      const editorElement = editor.view.dom;

      if (
        activeElement instanceof HTMLElement &&
        !editorElement.contains(activeElement) &&
        activeElement.matches(
          'input, textarea, select, [contenteditable="true"]',
        )
      ) {
        return;
      }

      editor.commands.focus("end");
    });

    return () => window.cancelAnimationFrame(frame);
  }, [editor, noteId]);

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
      {originBoard && <div className="px-4 pt-3">
        <button type="button" onClick={() => returnToBoard()} title={`Return to ${originBoard.title}`} className="max-w-full cursor-pointer truncate rounded-md px-2 py-1 text-sm text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          ← {originBoard.title}
        </button>
      </div>}
      <div className="note-layout">
        <article aria-label="Note" className="note-card">
          <NoteTitle note={selectedNote} />

          <div className="my-6 h-px w-full bg-border" />

          <div
            {...blankLineHandlers}
            className="flex flex-1 cursor-text flex-col"
          >
            <EditorContent
              key={selectedNote.id}
              editor={editor}
              className="flex flex-1 flex-col"
            />
          </div>
          <NoteDrawing key={selectedNote.id} note={selectedNote} editable />
        </article>
      </div>
    </main>
  );
}
