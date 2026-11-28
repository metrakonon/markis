import { isMobileLayout } from "../../features/layout/mobile-layout";
import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef } from "react";
import { EditorContent, useCurrentEditor } from "@tiptap/react";
import { useAtomValue, useSetAtom } from "jotai";
import { noteOriginBoardAtom, returnToBoardAtom } from "../../store/board-atoms";
import { NoteTitle } from "../editor/NoteTitle";
import { NoteDrawing } from "../editor/NoteDrawing";
import { useBlankLineClick } from "../../hooks/use-blank-line-click";
import { notesAtom, selectedNoteIdAtom } from "../../store/note-atoms";
import { HomeScreen } from "./HomeScreen";
import { useNoteImageDrop } from "../../hooks/use-note-image-drop";

export function MainContent() {
  const t = useTranslation();
  const originBoard = useAtomValue(noteOriginBoardAtom);
  const returnToBoard = useSetAtom(returnToBoardAtom);
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const { editor } = useCurrentEditor();
  const dropTarget = useRef<HTMLElement>(null);
  const imageDrop = useNoteImageDrop(editor, dropTarget);

  const blankLineHandlers = useBlankLineClick(editor);

  const selectedNote = notes.find((note) => note.id === selectedNoteId);
  const noteId = selectedNote?.id;

  useEffect(() => {
    if (!editor || !noteId || isMobileLayout()) return;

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
    return <HomeScreen />;
  }

  return (
    <main ref={dropTarget} className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background" {...imageDrop.handlers}>
      {imageDrop.error && <p role="alert" className="px-4 py-2 text-sm">{t(imageDrop.error)}</p>}
      {originBoard && <div className="px-4 pt-3">
        <button type="button" onClick={() => returnToBoard()} title={`${t("Return to")} ${originBoard.title}`} className="max-w-full cursor-pointer truncate rounded-md px-2 py-1 text-sm text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          ← {originBoard.title}
        </button>
      </div>}
      <div className="note-layout">
        <article aria-label={t("Note")} className="note-card">
          <div className="note-title-section">
            <NoteTitle note={selectedNote} />
          </div>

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
