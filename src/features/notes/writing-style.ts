import { Extension, type Editor } from "@tiptap/core";
import { Mark } from "@tiptap/pm/model";
import { Plugin, type EditorState } from "@tiptap/pm/state";

export const DEFAULT_WRITING_FONT = "Nunito";
export const DEFAULT_WRITING_SIZE = "23px";
export const HANDWRITTEN_FONT = "Caveat";
export const CODE_FONT = '"Comic Shanns", monospace';

const MEDIUM_STEP = 1;
const normalSizes = ["20px", DEFAULT_WRITING_SIZE, "27px", "38px"];
const fontSizes: Record<string, string[]> = {
  [HANDWRITTEN_FONT]: ["26px", "30px", "34px", "48px"],
  [DEFAULT_WRITING_FONT]: normalSizes,
  [CODE_FONT]: ["18px", "21px", "24px", "34px"],
};

export type WritingStyle = {
  color: string | null;
  fontFamily: string | null;
  fontSize: string;
};

type FontStyle = Pick<WritingStyle, "fontFamily"> & { fontSize: string | null };

const sizesOf = (family: string | null) => fontSizes[family ?? DEFAULT_WRITING_FONT] ?? normalSizes;

export function sizeStep({ fontFamily, fontSize }: FontStyle) {
  const step = fontSize ? sizesOf(fontFamily).indexOf(fontSize) : MEDIUM_STEP;
  return step < 0 ? MEDIUM_STEP : step;
}

export function withFont(style: FontStyle, fontFamily: string) {
  return { fontFamily, fontSize: sizesOf(fontFamily)[sizeStep(style)] };
}

export function withSizeStep({ fontFamily }: FontStyle, step: number) {
  return { fontFamily, fontSize: sizesOf(fontFamily)[step] };
}

export function restyleSelection(editor: Editor, restyle: (style: FontStyle) => FontStyle) {
  editor.commands.command(({ state, tr }) => {
    const { from, to, empty } = state.selection;
    if (empty) return true;
    const textStyle = state.schema.marks.textStyle;
    state.doc.nodesBetween(from, to, (node, position) => {
      if (!node.isText) return;
      const attrs = textStyle.isInSet(node.marks)?.attrs;
      const style = restyle({ fontFamily: attrs?.fontFamily ?? null, fontSize: attrs?.fontSize ?? null });
      tr.addMark(Math.max(from, position), Math.min(to, position + node.nodeSize), textStyle.create({ ...attrs, ...style }));
    });
    return true;
  });
}

function writingMarks(state: EditorState, style: WritingStyle) {
  const marks = state.storedMarks ?? state.selection.$from.marks();
  const textStyle = state.schema.marks.textStyle;
  const previous = textStyle.isInSet(marks);
  return textStyle.create({ ...previous?.attrs, ...style }).addToSet(marks);
}

export const PersistentWritingStyle = Extension.create<{ getStyle: () => WritingStyle }>({
  name: "persistentWritingStyle",
  priority: 50,

  addProseMirrorPlugins() {
    const getStyle = this.options.getStyle;
    return [new Plugin({
      appendTransaction: (_transactions, _oldState, state) => {
        if (!state.selection.empty || !state.selection.$from.parent.inlineContent) return null;
        const marks = writingMarks(state, getStyle());
        if (Mark.sameSet(state.storedMarks ?? state.selection.$from.marks(), marks)) return null;
        return state.tr.setStoredMarks(marks).setMeta("addToHistory", false);
      },
      props: {
        handleTextInput: (view, from, to, text) => {
          const transaction = view.state.tr.setStoredMarks(writingMarks(view.state, getStyle()));
          view.dispatch(transaction.insertText(text, from, to).scrollIntoView());
          return true;
        },
      },
    })];
  },
});
