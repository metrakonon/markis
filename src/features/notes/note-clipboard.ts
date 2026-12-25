import { Fragment, Slice, type Mark } from "@tiptap/pm/model";
import type { EditorProps, EditorView } from "@tiptap/pm/view";

const noteClipboardType = "application/x-markis-note";

function plainTextSlice(text: string, { state }: EditorView) {
  const { schema, selection, storedMarks } = state;
  const marks: readonly Mark[] = storedMarks ?? selection.$from.marks();
  const styles = marks.filter((mark) => mark.type.name === "textStyle");
  const paragraphs = text.split(/\r\n?|\n/).map((line) =>
    schema.nodes.paragraph.create(null, line ? schema.text(line, styles) : null),
  );
  return Slice.maxOpen(Fragment.fromArray(paragraphs));
}

function copyNoteSelection(view: EditorView, event: ClipboardEvent) {
  const { clipboardData } = event;
  const { selection } = view.state;
  if (!clipboardData || selection.empty) return false;

  const { dom, text } = view.serializeForClipboard(selection.content());
  clipboardData.clearData();
  clipboardData.setData("text/html", dom.innerHTML);
  clipboardData.setData("text/plain", text);
  clipboardData.setData(noteClipboardType, "1");
  event.preventDefault();

  if (event.type === "cut" && view.editable) {
    view.dispatch(view.state.tr.deleteSelection().scrollIntoView().setMeta("uiEvent", "cut"));
  }
  return true;
}

export const noteClipboard: Pick<EditorProps, "handleDOMEvents" | "clipboardTextParser" | "handlePaste"> = {
  handleDOMEvents: {
    copy: copyNoteSelection,
    cut: copyNoteSelection,
  },
  clipboardTextParser: (text, _context, _plain, view) => plainTextSlice(text, view),
  handlePaste: (view, event, slice) => {
    if (event.clipboardData?.getData(noteClipboardType) === "1") return false;

    const text = event.clipboardData?.getData("text/plain") || slice.content.textBetween(0, slice.content.size, "\n");
    if (text) {
      view.dispatch(view.state.tr
        .replaceSelection(plainTextSlice(text, view))
        .setMeta("preventAutolink", true)
        .setMeta("uiEvent", "pastePlainText")
        .scrollIntoView());
    }
    return true;
  },
};
