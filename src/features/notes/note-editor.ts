import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { NoteImageExtension } from "../images/note-image-extension";
import { NoteDrawingExtension } from "../drawings/note-drawing-extension";
import { ListMarkers } from "./list-markers";
import { ImageRowExtension } from "../images/image-row-extension";
import { NoteLinks } from "./note-links";
import { YouTubeExtension } from "./youtube-extension";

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
      link: {
        openOnClick: false,
        defaultProtocol: "https",
        HTMLAttributes: { target: "_blank", rel: "noopener noreferrer", tabindex: "0" },
        isAllowedUri: (url, context) => context.defaultValidate(url) && /^https?:\/\//i.test(url),
      },
      trailingNode: false,
      undoRedo: false,
      dropcursor: { color: "var(--primary)", width: 2 },
    }),
    TextStyle,
    FontFamily,
    FontSize,
    Color,
    ListMarkers,
    NoteLinks,
    YouTubeExtension,
    NoteImageExtension,
    ImageRowExtension,
    NoteDrawingExtension,
  ];
}

export function getNoteText(node: ProseMirrorNode): string {
  if (node.isText) return node.text ?? "";
  if (node.type.name === "hardBreak") return "\n";
  if (node.type.name === "youTubeVideo") return node.attrs.url;
  const children: string[] = [];
  node.forEach((child) => children.push(getNoteText(child)));
  return children.join(node.inlineContent ? "" : "\n");
}
