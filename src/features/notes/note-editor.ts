import type { JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { NoteImageExtension } from "../images/note-image-extension";
import { NoteDrawingExtension } from "../drawings/note-drawing-extension";

export function createNoteExtensions() {
  return [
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
    NoteDrawingExtension,
  ];
}

export function plainTextToDocument(text: string): JSONContent {
  return {
    type: "doc",
    content: text.replace(/\r\n?/g, "\n").split("\n").map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : [],
    })),
  };
}

export function getNoteText(node: ProseMirrorNode): string {
  if (node.isText) return node.text ?? "";
  if (node.type.name === "hardBreak") return "\n";
  const children: string[] = [];
  node.forEach((child) => children.push(getNoteText(child)));
  return children.join(node.inlineContent ? "" : "\n");
}
