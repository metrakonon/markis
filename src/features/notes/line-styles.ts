import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { fonts } from "../appearance/fonts";
import { defaultWritingStyle, writingCss, writingStyleOf, type WritingStyle } from "./writing-style";

const pixels = ({ font, size }: WritingStyle) => fonts[font].sizes[size];

function largestStyle(block: ProseMirrorNode): WritingStyle | null {
  let largest: WritingStyle | null = null;
  block.forEach((node) => {
    if (!node.isText) return;
    const style = writingStyleOf(node.marks);
    if (!largest || pixels(style) > pixels(largest)) largest = style;
  });
  return largest;
}

function smallerStyle(first: WritingStyle | null, second: WritingStyle | null): WritingStyle {
  if (!first || !second) return first ?? second ?? defaultWritingStyle;
  return pixels(second) < pixels(first) ? second : first;
}

function lineStyleDecorations({ doc, selection, storedMarks }: EditorState): DecorationSet {
  const decorations: Decoration[] = [];
  const lines: { node: ProseMirrorNode; position: number; style: WritingStyle | null }[] = [];
  doc.descendants((node, position) => {
    if (!node.isTextblock) return;
    const active = !node.content.size && storedMarks && selection.empty && selection.from === position + 1;
    lines.push({ node, position, style: active ? writingStyleOf(storedMarks) : largestStyle(node) });
    return false;
  });
  const following: (WritingStyle | null)[] = [];
  let next: WritingStyle | null = null;
  for (let index = lines.length - 1; index >= 0; index--) {
    next = lines[index].style ?? next;
    following[index] = next;
  }
  const blocks = new Map<ProseMirrorNode, WritingStyle>();
  let previous: WritingStyle | null = null;
  lines.forEach(({ node, position, style: own }, index) => {
    previous = own ?? previous;
    const style = own ?? smallerStyle(previous, following[index]);
    blocks.set(node, style);
    decorations.push(Decoration.node(position, position + node.nodeSize, { style: writingCss(style) }));
  });
  doc.descendants((node, position) => {
    if (node.type.name !== "bulletList" && node.type.name !== "orderedList") return;
    let largest = 0;
    node.forEach((item, offset) => {
      const style = (item.firstChild && blocks.get(item.firstChild)) ?? defaultWritingStyle;
      const itemPosition = position + 1 + offset;
      largest = Math.max(largest, pixels(style));
      decorations.push(Decoration.node(itemPosition, itemPosition + item.nodeSize, { style: writingCss(style) }));
    });
    const lastNumber = (node.attrs.start ?? 1) + node.childCount - 1;
    const indent = node.type.name === "orderedList"
      ? largest * (String(lastNumber).length * 0.65 + 0.75)
      : largest * 1.75;
    decorations.push(Decoration.node(position, position + node.nodeSize, { style: `--list-indent: ${Math.max(28, indent)}px` }));
  });
  return DecorationSet.create(doc, decorations);
}

const lineStylesKey = new PluginKey<DecorationSet>("lineStyles");

export const LineStyles = Extension.create({
  name: "lineStyles",
  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key: lineStylesKey,
      state: {
        init: (_config, state) => lineStyleDecorations(state),
        apply: (transaction, decorations, _oldState, state) => transaction.docChanged || transaction.selectionSet || transaction.storedMarksSet
          ? lineStyleDecorations(state)
          : decorations,
      },
      props: {
        decorations: (state) => lineStylesKey.getState(state),
      },
    })];
  },
});
