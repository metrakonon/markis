import assert from "node:assert/strict";
import { test } from "node:test";
import { Schema } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { focusBoardNote } from "../src/features/boards/note-focus.ts";

const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: { content: "text*", group: "block" },
    text: { group: "inline" },
  },
});

function fixture() {
  const doc = schema.node("doc", null, [schema.node("paragraph", null, schema.text("First paragraph")), schema.node("paragraph", null, schema.text("Second paragraph"))]);
  let state = EditorState.create({ doc });
  const calls = [];
  const editor = {
    isDestroyed: false,
    isEditable: true,
    get state() { return state; },
    commands: {
      setTextSelection(position) {
        state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, position)));
        calls.push(["selection", position]);
      },
    },
    view: {
      posAtCoords(coords) { calls.push(["coordinates", coords]); return { pos: 4 }; },
      focus() { calls.push(["body"]); },
    },
  };
  const title = { focus(options) { calls.push(["title", options]); } };
  return { editor, title, calls, doc };
}

test("entering from the title focuses only the title", () => {
  const { editor, title, calls, doc } = fixture();
  focusBoardNote(editor, title, { type: "title" });
  assert.deepEqual(calls, [["title", { preventScroll: true }]]);
  assert.equal(editor.state.doc, doc);
});

test("entering from the body uses the clicked coordinates instead of the end", () => {
  const { editor, title, calls, doc } = fixture();
  focusBoardNote(editor, title, { type: "body", x: 240, y: 360 });
  assert.deepEqual(calls, [["coordinates", { left: 240, top: 360 }], ["selection", 4], ["body"]]);
  assert.equal(editor.state.selection.from, 4);
  assert.equal(editor.state.doc, doc);
});

test("keyboard entry and empty space fall back to the document end", () => {
  for (const target of [null, { type: "body", x: 900, y: 900 }]) {
    const { editor, title, calls, doc } = fixture();
    editor.view.posAtCoords = () => null;
    focusBoardNote(editor, title, target);
    assert.deepEqual(calls, [["selection", TextSelection.atEnd(doc).from], ["body"]]);
    assert.equal(editor.state.doc, doc);
  }
});

test("repeated title and body focus changes never modify document content", () => {
  const { editor, title, doc } = fixture();
  for (let i = 0; i < 100; i++) {
    focusBoardNote(editor, title, { type: "title" });
    focusBoardNote(editor, title, { type: "body", x: 240, y: 360 });
  }
  assert.equal(editor.state.doc, doc);
  assert.equal(editor.state.doc.textContent, "First paragraphSecond paragraph");
});

test("destroyed and read-only editors receive no focus or selection changes", () => {
  for (const overrides of [{ isDestroyed: true }, { isEditable: false }]) {
    const { editor, title, calls } = fixture();
    Object.assign(editor, overrides);
    focusBoardNote(editor, title, { type: "title" });
    focusBoardNote(editor, title, { type: "body", x: 0, y: 0 });
    assert.deepEqual(calls, []);
  }
});
