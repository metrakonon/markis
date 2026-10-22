import { useAtomValue, useSetAtom } from "jotai";
import { useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { NoteImageExtension } from "../features/images/note-image-extension";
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

function getNoteText(node: ProseMirrorNode): string {
  if (node.isText) return node.text ?? "";
  if (node.type.name === "hardBreak") return "\n";

  const children: string[] = [];

  node.forEach((child) => {
    children.push(getNoteText(child));
  });

  return children.join(node.inlineContent ? "" : "\n");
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
          bulletList: { keepMarks: true },
          orderedList: { keepMarks: true },
          codeBlock: false,
          code: false,
          horizontalRule: false,
          link: false,
          trailingNode: false,
          dropcursor: { color: "var(--primary)", width: 2 },
        }),
        TextStyle,
        FontFamily,
        FontSize,
        NoteImageExtension,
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
          content: getNoteText(editor.state.doc),
          richContent: editor.getJSON(),
        });
      },
    },
    [note?.id],
  );
}
