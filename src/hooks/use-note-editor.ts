import { useAtomValue, useSetAtom } from "jotai";
import { useEditor } from "@tiptap/react";
import { createNoteExtensions, plainTextToDocument, getNoteText } from "../features/notes/note-editor";
import { activeEditorNoteIdAtom } from "../store/editor-atoms";
import {
  notesAtom,
  updateNoteAtom,
} from "../store/note-atoms";

export function useNoteEditor() {
  const notes = useAtomValue(notesAtom);
  const noteId = useAtomValue(activeEditorNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);

  const note = notes.find((item) => item.id === noteId);

  return useEditor(
    {
      extensions: createNoteExtensions(),
      content: note?.richContent ?? plainTextToDocument(note?.content ?? ""),
      editable: Boolean(note),
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-label": "Note content",
          "aria-multiline": "true",
          class: "markis-editor",
        },
      },
      onUpdate: ({ editor }) => {
        if (!note) return;

        updateNote(note.id, {
          content: getNoteText(editor.state.doc),
          richContent: editor.getJSON(),
        });
      },
    },
    [note?.id],
  );
}
