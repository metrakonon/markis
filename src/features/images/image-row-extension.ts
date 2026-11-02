import { Node, mergeAttributes } from "@tiptap/core";
import { NodeSelection, Plugin } from "@tiptap/pm/state";
import { findImageRowTarget, moveNoteImage } from "./image-row-utils";

export const ImageRowExtension = Node.create({
  name: "imageRow",
  group: "block",
  content: "noteImage*",
  selectable: false,

  parseHTML() {
    return [{ tag: "div[data-image-row]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-image-row": "", class: "note-image-row" }), 0];
  },

  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction: (transactions, _oldState, state) => {
        if (!transactions.some((transaction) => transaction.docChanged)) return null;
        const empty: { position: number; size: number }[] = [];
        state.doc.descendants((node, position) => {
          if (node.type.name === "imageRow" && node.childCount === 0) empty.push({ position, size: node.nodeSize });
        });
        if (!empty.length) return null;
        const transaction = state.tr;
        for (const row of empty.reverse()) transaction.delete(row.position, row.position + row.size);
        return transaction;
      },
      props: {
        handleDrop: (view, event, slice, moved) => {
          const selection = view.state.selection;
          if (!this.editor.isEditable || !(selection instanceof NodeSelection) || selection.node.type.name !== "noteImage") return false;
          if (slice.content.childCount !== 1 || slice.content.firstChild?.type.name !== "noteImage") return false;
          const target = findImageRowTarget(view, event.clientX, event.clientY);
          if (!target) return false;
          const transaction = moveNoteImage(view.state, selection.from, target, !moved);
          if (!transaction) return target.position === selection.from;
          view.dispatch(transaction.scrollIntoView());
          return true;
        },
      },
    })];
  },
});
