import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { DEFAULT_WRITING_SIZE } from "./writing-style";

const defaultMarkerSize = Number.parseFloat(DEFAULT_WRITING_SIZE);

function markerSize(item: ProseMirrorNode, position: number, state: EditorState): number {
  const paragraph = item.firstChild;
  const marks = paragraph?.content.size === 0 && state.selection.empty && state.selection.from === position + 2
    ? state.storedMarks ?? state.selection.$from.marks()
    : paragraph?.firstChild?.marks;
  const size = Number.parseFloat(marks?.find((mark) => mark.type.name === "textStyle")?.attrs.fontSize ?? DEFAULT_WRITING_SIZE);
  return Number.isFinite(size) && size > 0 ? size : defaultMarkerSize;
}

export function listMarkerDecorations(state: EditorState): DecorationSet {
  const decorations: Decoration[] = [];
  state.doc.descendants((node, position) => {
    if (node.type.name !== "bulletList" && node.type.name !== "orderedList") return;
    let largestSize = defaultMarkerSize;
    node.forEach((item, offset) => {
      const itemPosition = position + 1 + offset;
      const size = markerSize(item, itemPosition, state);
      largestSize = Math.max(largestSize, size);
      decorations.push(Decoration.node(itemPosition, itemPosition + item.nodeSize, { style: `--list-marker-size: ${size}px` }));
    });
    const lastNumber = (node.attrs.start ?? 1) + node.childCount - 1;
    const indent = node.type.name === "orderedList"
      ? largestSize * (String(lastNumber).length * 0.65 + 0.75)
      : largestSize * 1.75;
    decorations.push(Decoration.node(position, position + node.nodeSize, { style: `--list-indent: ${Math.max(28, indent)}px` }));
  });
  return DecorationSet.create(state.doc, decorations);
}

const listMarkersKey = new PluginKey<DecorationSet>("listMarkers");

export const ListMarkers = Extension.create({
  name: "listMarkers",
  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key: listMarkersKey,
      state: {
        init: (_config, state) => listMarkerDecorations(state),
        apply: (transaction, decorations, _oldState, state) => transaction.docChanged || transaction.selectionSet || transaction.storedMarksSet
          ? listMarkerDecorations(state)
          : decorations,
      },
      props: {
        decorations: (state) => listMarkersKey.getState(state),
      },
    })];
  },
});
