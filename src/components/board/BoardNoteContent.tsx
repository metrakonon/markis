import { useEffect, useRef } from "react";
import { EditorContent, useCurrentEditor, useEditor } from "@tiptap/react";
import type { Note } from "../../features/notes/types";
import { createNoteExtensions } from "../../features/notes/note-editor";
import { NoteTitle } from "../editor/NoteTitle";
import { useNoteImageDrop } from "../../hooks/use-note-image-drop";

export function BoardNotePreview({ note }: { note: Note }) {
  const editor = useEditor({
    extensions: createNoteExtensions(),
    content: note.richContent,
    editable: false,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: "markis-editor", "aria-label": "Note preview" } },
  }, [note.id]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setContent(note.richContent, { emitUpdate: false });
  }, [editor, note.richContent]);

  return <EditorContent editor={editor} className="board-rich-preview" />;
}

export function BoardNoteEditor({ note }: { note: Note }) {
  const { editor } = useCurrentEditor();
  const dropTarget = useRef<HTMLDivElement>(null);
  const imageDrop = useNoteImageDrop(editor, dropTarget);

  useEffect(() => {
    if (!editor) return;
    const frame = window.requestAnimationFrame(() => {
      if (!editor.isDestroyed && editor.isEditable) editor.commands.focus("end");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editor]);

  return (
    <div ref={dropTarget} className="board-note-editor" {...imageDrop.handlers}>
      {imageDrop.error && <p role="alert">{imageDrop.error}</p>}
      <NoteTitle note={note} />
      <EditorContent editor={editor} />
    </div>
  );
}
