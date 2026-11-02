import assert from "node:assert/strict";
import { test } from "node:test";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { history } from "@tiptap/pm/history";
import { createStore } from "jotai";
import { PersistentWritingStyle } from "../src/features/notes/writing-style.ts";
import { writingStyleAtom } from "../src/store/writing-style-atoms.ts";

const content = {
  type: "doc",
  content: [{ type: "paragraph", content: [{
    type: "text",
    text: "markis",
    marks: [{ type: "textStyle", attrs: { color: "#fafafa", fontFamily: "Literata", fontSize: "48px" } }],
  }] }],
};

function setup(context, store = createStore()) {
  const extension = PersistentWritingStyle.configure({ getStyle: () => store.get(writingStyleAtom) });
  const editor = new Editor({
    element: null,
    extensions: [StarterKit, TextStyle, Color, FontFamily, FontSize, extension],
    content,
  });
  const [plugin] = extension.config.addProseMirrorPlugins.call({ options: extension.options });
  editor.registerPlugin(history());
  editor.registerPlugin(plugin);
  context.after(() => editor.destroy());
  const type = (text) => {
    const { from, to } = editor.state.selection;
    plugin.props.handleTextInput(editor.view, from, to, text);
  };
  return { editor, store, type };
}

function textStyle(editor) {
  return editor.state.doc.firstChild.firstChild.marks.find((mark) => mark.type.name === "textStyle")?.attrs;
}

function selectStyle(store) {
  store.set(writingStyleAtom, { color: "#f97316", fontFamily: "Caveat", fontSize: "24px" });
}

test("selecting a differently styled word preserves the chosen style and leaves content unchanged", (context) => {
  const { editor, store } = setup(context);
  selectStyle(store);
  const before = JSON.stringify(editor.getJSON());
  editor.commands.setTextSelection({ from: 1, to: 7 });
  assert.equal(JSON.stringify(editor.getJSON()), before);
  assert.deepEqual(store.get(writingStyleAtom), { color: "#f97316", fontFamily: "Caveat", fontSize: "24px" });
});

test("replacing a selected word uses the chosen color, font, and size", (context) => {
  const { editor, store, type } = setup(context);
  selectStyle(store);
  editor.commands.setTextSelection({ from: 1, to: 7 });
  type("Markis");
  assert.equal(editor.getText(), "Markis");
  assert.equal(textStyle(editor).color, "#f97316");
  assert.equal(textStyle(editor).fontFamily, "Caveat");
  assert.equal(textStyle(editor).fontSize, "24px");
});

test("moving the caret keeps the chosen style for ordinary typing without recoloring existing text", (context) => {
  const { editor, store } = setup(context);
  selectStyle(store);
  editor.commands.setTextSelection(4);
  assert.equal(editor.state.storedMarks.find((mark) => mark.type.name === "textStyle").attrs.color, "#f97316");
  editor.view.dispatch(editor.state.tr.insertText("!"));
  const text = editor.getJSON().content[0].content;
  assert.equal(text[0].marks[0].attrs.color, "#fafafa");
  assert.equal(text[1].marks[0].attrs.color, "#f97316");
  assert.equal(text[2].marks[0].attrs.color, "#fafafa");
});

test("chosen style survives recreating the editor for a different note", (context) => {
  const first = setup(context);
  selectStyle(first.store);
  const next = setup(context, first.store);
  next.editor.commands.selectAll();
  next.type("Another note");
  assert.equal(textStyle(next.editor).fontFamily, "Caveat");
  assert.equal(textStyle(next.editor).fontSize, "24px");
  assert.equal(textStyle(next.editor).color, "#f97316");
});

test("undo restores original formatting and redo restores the replacement", (context) => {
  const { editor, store, type } = setup(context);
  selectStyle(store);
  editor.commands.selectAll();
  type("New");
  editor.commands.undo();
  assert.equal(editor.getText(), "markis");
  assert.equal(textStyle(editor).color, "#fafafa");
  assert.equal(textStyle(editor).fontSize, "48px");
  editor.commands.redo();
  assert.equal(editor.getText(), "New");
  assert.equal(textStyle(editor).color, "#f97316");
});

test("reset uses the theme color and retains other chosen settings when replacing text", (context) => {
  const { editor, store, type } = setup(context);
  selectStyle(store);
  store.set(writingStyleAtom, (style) => ({ ...style, color: null }));
  editor.commands.selectAll();
  type("Reset");
  assert.equal(textStyle(editor).color, null);
  assert.equal(textStyle(editor).fontFamily, "Caveat");
  assert.equal(textStyle(editor).fontSize, "24px");
});

test("bold remains dependent on the selected text and is not replaced by writing preferences", (context) => {
  const { editor, store, type } = setup(context);
  editor.commands.selectAll();
  editor.commands.setBold();
  selectStyle(store);
  editor.commands.setTextSelection({ from: 1, to: 7 });
  type("Bold");
  assert(editor.state.doc.firstChild.firstChild.marks.some((mark) => mark.type.name === "bold"));
});
