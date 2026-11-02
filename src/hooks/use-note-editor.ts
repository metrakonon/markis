import { useAtomValue, useSetAtom, useStore } from "jotai";
import { useEditor } from "@tiptap/react";
import { createNoteExtensions, getNoteText } from "../features/notes/note-editor";
import { activeEditorNoteIdAtom } from "../store/editor-atoms";
import { writingStyleAtom } from "../store/writing-style-atoms";
import { PersistentWritingStyle } from "../features/notes/writing-style";
import { useTranslation } from "./use-translation";
import {
  notesAtom,
  updateNoteAtom,
} from "../store/note-atoms";

export function useNoteEditor() {
  const t = useTranslation();
  const store = useStore();
  const notes = useAtomValue(notesAtom);
  const noteId = useAtomValue(activeEditorNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);

  const note = notes.find((item) => item.id === noteId);

  return useEditor(
    {
      extensions: [
        ...createNoteExtensions(),
        PersistentWritingStyle.configure({ getStyle: () => store.get(writingStyleAtom) }),
      ],
      content: note?.richContent,
      editable: Boolean(note),
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-label": t("Note content"),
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
