import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Document } from "@tiptap/extension-document";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Link } from "@tiptap/extension-link";
import { ListItem } from "@tiptap/extension-list/item";
import { ListKeymap } from "@tiptap/extension-list/keymap";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Strike } from "@tiptap/extension-strike";
import { Text } from "@tiptap/extension-text";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Underline } from "@tiptap/extension-underline";
import { Dropcursor } from "@tiptap/extensions/drop-cursor";
import { Gapcursor } from "@tiptap/extensions/gap-cursor";
import { NoteDrawingExtension } from "../drawings/note-drawing-extension";
import { ListMarkers } from "./list-markers";
import { NoteBulletList, NoteOrderedList } from "./note-lists";
import { NoteLinks } from "./note-links";

export function createNoteExtensions() {
  return [
    Document,
    Dropcursor.configure({ color: "var(--primary)", width: 2 }),
    Gapcursor,
    HardBreak,
    ListItem,
    ListKeymap,
    Link.configure({
      openOnClick: false,
      defaultProtocol: "https",
      HTMLAttributes: { target: "_blank", rel: "noopener noreferrer", tabindex: "0" },
      isAllowedUri: (url, context) => context.defaultValidate(url) && /^https?:\/\//i.test(url),
    }),
    Paragraph,
    Strike,
    Text,
    Underline,
    NoteBulletList,
    NoteOrderedList,
    TextStyle,
    FontFamily,
    FontSize,
    Color,
    ListMarkers,
    NoteLinks,
    NoteDrawingExtension,
  ];
}

export function getNoteText(node: ProseMirrorNode): string {
  if (node.isText) return node.text ?? "";
  if (node.type.name === "hardBreak") return "\n";
  const children: string[] = [];
  node.forEach((child) => children.push(getNoteText(child)));
  return children.join(node.inlineContent ? "" : "\n");
}
