import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef } from "react";
import { EditorContent, useCurrentEditor, useEditor } from "@tiptap/react";
import type { Note } from "../../features/notes/types";
import { createNoteExtensions } from "../../features/notes/note-editor";
import { NoteTitle } from "../editor/NoteTitle";
import { useNoteImageDrop } from "../../hooks/use-note-image-drop";
import { focusBoardNote, type BoardNoteFocus } from "../../features/boards/note-focus";

export function BoardNotePreview({ note }: { note: Note }) {
  const t = useTranslation();
  const editor = useEditor({
    extensions: createNoteExtensions(),
    content: note.richContent,
    editable: false,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: "markis-editor", "aria-label": t("Note preview") } },
  }, [note.id]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setContent(note.richContent, { emitUpdate: false });
  }, [editor, note.richContent]);

  return <EditorContent editor={editor} className="board-rich-preview" />;
}

export function BoardNoteEditor({ note, initialFocus }: { note: Note; initialFocus: BoardNoteFocus | null }) {
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const dropTarget = useRef<HTMLDivElement>(null);
  const imageDrop = useNoteImageDrop(editor, dropTarget);
  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!editor) return;
    pendingFocus.current = true;
    const frame = window.requestAnimationFrame(() => {
      if (!pendingFocus.current) return;
      pendingFocus.current = false;
      focusBoardNote(editor, dropTarget.current?.querySelector<HTMLInputElement>('input[data-note-title-id]') ?? null, initialFocus);
    });
    return () => {
      pendingFocus.current = false;
      window.cancelAnimationFrame(frame);
    };
  }, [editor, initialFocus]);

  return (
    <div ref={dropTarget} className="board-note-editor" {...imageDrop.handlers} onPointerDownCapture={() => { pendingFocus.current = false; }}>
      {imageDrop.error && <p role="alert">{t(imageDrop.error)}</p>}
      <NoteTitle note={note} />
      <EditorContent editor={editor} />
    </div>
  );
}
