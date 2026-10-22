import { useEffect } from "react";
import { EditorContent, useCurrentEditor, useEditor } from "@tiptap/react";
import type { Note } from "../../features/notes/types";
import { createNoteExtensions, plainTextToDocument } from "../../features/notes/note-editor";
import { NoteTitle } from "../editor/NoteTitle";

export function BoardNotePreview({ note }: { note: Note }) {
  const editor = useEditor({
    extensions: createNoteExtensions(),
    content: note.richContent ?? plainTextToDocument(note.content),
    editable: false,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: "markis-editor", "aria-label": "Note preview" } },
  }, [note.id]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setContent(note.richContent ?? plainTextToDocument(note.content), { emitUpdate: false });
  }, [editor, note.richContent, note.content]);

  return <EditorContent editor={editor} className="board-rich-preview" />;
}

export function BoardNoteEditor({ note }: { note: Note }) {
  const { editor } = useCurrentEditor();

  useEffect(() => {
    if (!editor) return;
    const frame = window.requestAnimationFrame(() => {
      if (!editor.isDestroyed && editor.isEditable) editor.commands.focus("end");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editor]);

  return (
    <>
      <NoteTitle note={note} />
      <EditorContent editor={editor} />
    </>
  );
}
