import { useAtomValue, useSetAtom } from "jotai";
import { useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import {
  notesAtom,
  selectedNoteIdAtom,
  updateNoteAtom,
} from "../store/note-atoms";

export function plainTextToDocument(text: string): JSONContent {
  return {
    type: "doc",
    content: text
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((line) => ({
        type: "paragraph",
        content: line ? [{ type: "text", text: line }] : [],
      })),
  };
}

export function useNoteEditor() {
  const notes = useAtomValue(notesAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const updateNote = useSetAtom(updateNoteAtom);

  const note = notes.find((item) => item.id === selectedNoteId);

  return useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: false,
          blockquote: false,
          bulletList: false,
          orderedList: false,
          listItem: false,
          codeBlock: false,
          code: false,
          horizontalRule: false,
          link: false,
          trailingNode: false,
        }),
        TextStyle,
        FontFamily,
        FontSize,
      ],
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
          content: editor.getText({ blockSeparator: "\n" }),
          richContent: editor.getJSON(),
        });
      },
    },
    [note?.id],
  );
}
