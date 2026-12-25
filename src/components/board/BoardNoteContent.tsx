import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef } from "react";
import { EditorContent, useCurrentEditor, useEditor } from "@tiptap/react";
import type { Note } from "../../features/notes/types";
import { createNoteExtensions } from "../../features/notes/note-editor";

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

export function BoardNoteEditor() {
  const { editor } = useCurrentEditor();
  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!editor) return;
    pendingFocus.current = true;
    const frame = window.requestAnimationFrame(() => {
      if (!pendingFocus.current) return;
      pendingFocus.current = false;
      if (!editor.isDestroyed && editor.isEditable) editor.commands.focus("end", { scrollIntoView: false });
    });
    return () => {
      pendingFocus.current = false;
      window.cancelAnimationFrame(frame);
    };
  }, [editor]);

  return (
    <div className="board-note-editor" onPointerDownCapture={() => { pendingFocus.current = false; }}>
      <EditorContent editor={editor} />
    </div>
  );
}
