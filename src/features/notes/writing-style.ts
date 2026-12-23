import { Extension } from "@tiptap/core";
import { Mark } from "@tiptap/pm/model";
import { Plugin, type EditorState } from "@tiptap/pm/state";

export const DEFAULT_WRITING_FONT = "Nunito";
export const DEFAULT_WRITING_SIZE = "30px";

export type WritingStyle = {
  color: string | null;
  fontFamily: string | null;
  fontSize: string;
};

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
