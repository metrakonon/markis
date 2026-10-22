import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { NoteImage } from "../../components/editor/NoteImage";

export const NoteImageExtension = Node.create({
  name: "noteImage",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      imageId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-image-id"),
        renderHTML: (attributes) => ({ "data-image-id": attributes.imageId }),
      },
      alt: { default: "" },
      width: {
        default: null,
        parseHTML: (element) => {
          const width = Number(element.getAttribute("data-width"));
          return Number.isFinite(width) && width > 0 ? width : null;
        },
        renderHTML: (attributes) => attributes.width ? { "data-width": attributes.width } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-image-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteImage);
  },
});
