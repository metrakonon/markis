import { Extension, type Editor } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import { Plugin, type EditorState } from "@tiptap/pm/state";
import { DEFAULT_FONT, DEFAULT_STEP, fontIds, fonts, textSteps, type FontId, type TextStep } from "../appearance/fonts";

export type WritingStyle = { font: FontId; size: TextStep; color: string | null };

export const defaultWritingStyle: WritingStyle = { font: DEFAULT_FONT, size: DEFAULT_STEP, color: null };

const textStyleIn = (marks: readonly Mark[]) => marks.find((mark) => mark.type.name === "textStyle");

export function writingStyleOf(marks: readonly Mark[]): WritingStyle {
  const attrs = textStyleIn(marks)?.attrs;
  return {
    font: attrs?.font ?? DEFAULT_FONT,
    size: attrs?.size ?? DEFAULT_STEP,
    color: attrs?.color ?? null,
  };
}

export function writingCss({ font, size }: Pick<WritingStyle, "font" | "size">) {
  const { family, weight, sizes } = fonts[font];
  return `font-family: ${family}; font-weight: ${weight}; font-size: ${sizes[size]}px`;
}

export function applyWritingStyle(editor: Editor, changes: Partial<WritingStyle>) {
  editor.commands.command(({ state, tr }) => {
    const { from, to, empty, $from } = state.selection;
    const textStyle = state.schema.marks.textStyle;
    const restyled = (marks: readonly Mark[]) => textStyle.create({ ...writingStyleOf(marks), ...changes });
    if (empty) {
      const marks = state.storedMarks ?? $from.marks();
      tr.setStoredMarks(restyled(marks).addToSet(marks));
      return true;
    }
    state.doc.nodesBetween(from, to, (node, position) => {
      if (node.isText) tr.addMark(Math.max(from, position), Math.min(to, position + node.nodeSize), restyled(node.marks));
    });
    return true;
  });
}

export const FontAttributes = Extension.create({
  name: "fontAttributes",
  addGlobalAttributes() {
    return [{
      types: ["textStyle"],
      attributes: {
        font: {
          default: null,
          parseHTML: (element) => fontIds.find((font) => font === element.dataset.font) ?? null,
          renderHTML: ({ font }) => font ? { "data-font": font } : {},
        },
        size: {
          default: null,
          parseHTML: (element) => textSteps.find((size) => size === element.dataset.size) ?? null,
          renderHTML: ({ font, size }) => font || size ? {
            "data-size": size,
            style: writingCss({ font: font ?? DEFAULT_FONT, size: size ?? DEFAULT_STEP }),
          } : {},
        },
      },
    }];
  },
});

function selectedMarks({ doc, selection, storedMarks }: EditorState): readonly Mark[] | null {
  const { from, to, empty, $from } = selection;
  if (empty) return storedMarks ?? ($from.parent.content.size ? $from.marks() : null);
  let marks: readonly Mark[] | null = null;
  doc.nodesBetween(from, to, (node) => {
    if (node.isText) marks ??= node.marks;
    return marks === null;
  });
  return marks;
}

type WritingStyleMemoryOptions = { getStyle: () => WritingStyle; onChange: (style: WritingStyle) => void };

export const WritingStyleMemory = Extension.create<WritingStyleMemoryOptions>({
  name: "writingStyleMemory",
  priority: 50,

  addProseMirrorPlugins() {
    const { getStyle, onChange } = this.options;
    return [new Plugin({
      appendTransaction: (_transactions, _oldState, state) => {
        const { empty, $from } = state.selection;
        const stored = state.storedMarks ?? [];
        if (!empty || !$from.parent.isTextblock || $from.parent.content.size || textStyleIn(stored)) return null;
        const mark = state.schema.marks.textStyle.create(getStyle());
        return state.tr.setStoredMarks(mark.addToSet(stored)).setMeta("addToHistory", false);
      },
      view: () => ({
        update: ({ state }, previous) => {
          if (state.doc === previous.doc && state.selection === previous.selection && state.storedMarks === previous.storedMarks) return;
          const marks = selectedMarks(state);
          if (marks) onChange(writingStyleOf(marks));
        },
      }),
    })];
  },
});
