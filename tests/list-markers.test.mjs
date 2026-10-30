import assert from "node:assert/strict";
import { test } from "node:test";
import { Schema } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { listMarkerDecorations } from "../src/features/notes/list-markers.ts";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { content: "text*", group: "block" },
    bulletList: { content: "listItem+", group: "block" },
    orderedList: { content: "listItem+", group: "block", attrs: { start: { default: 1 } } },
    listItem: { content: "paragraph block*" },
    text: { group: "inline" },
  },
  marks: { textStyle: { attrs: { fontSize: { default: null } } } },
});

const text = (value, size) => schema.text(value, size ? [schema.mark("textStyle", { fontSize: `${size}px` })] : []);
const paragraph = (content = []) => schema.node("paragraph", null, content);
const item = (content, children = []) => schema.node("listItem", null, [paragraph(content), ...children]);
const list = (type, items, attrs = null) => schema.node(type, attrs, items);
const stateFor = (nodes) => EditorState.create({ doc: schema.node("doc", null, nodes) });
const styles = (state, property) => listMarkerDecorations(state).find().map((decoration) => decoration.type.attrs.style).filter((style) => style.startsWith(`${property}:`));

test("bullet and numbered markers follow each item's starting text size", () => {
  for (const type of ["bulletList", "orderedList"]) {
    const state = stateFor([list(type, [item([text("Large", 96)]), item([text("Small", 12)]), item([text("Normal")])])]);
    assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 96px", "--list-marker-size: 12px", "--list-marker-size: 16px"]);
  }
});

test("mixed formatting uses the start of the first line", () => {
  const state = stateFor([list("bulletList", [item([text("Normal first"), text("Large later", 200)]), item([text("Large first", 72), text("Normal later")])])]);
  assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 16px", "--list-marker-size: 72px"]);
});

test("nested lists compute their own marker size and indentation", () => {
  const nested = list("orderedList", [item([text("Nested", 120)])]);
  const state = stateFor([list("bulletList", [item([text("Parent", 24)], [nested])])]);
  assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 24px", "--list-marker-size: 120px"]);
  assert.deepEqual(styles(state, "--list-indent"), ["--list-indent: 42px", "--list-indent: 168px"]);
});

test("numbered indentation allows for multiple digits and large text", () => {
  const state = stateFor([list("orderedList", [item([text("Ninety-nine", 200)]), item([text("One hundred", 200)])], { start: 99 })]);
  assert.deepEqual(styles(state, "--list-indent"), ["--list-indent: 540px"]);
});

test("an empty active item follows the current writing size", () => {
  let state = stateFor([list("bulletList", [item()])]);
  state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 3)).setStoredMarks([schema.mark("textStyle", { fontSize: "64px" })]));
  assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 64px"]);
});

test("formatting changes update markers without changing saved content", () => {
  let state = stateFor([list("bulletList", [item([text("Keep this text", 48)])])]);
  const content = state.doc.textContent;
  state = state.apply(state.tr.addMark(3, 17, schema.mark("textStyle", { fontSize: "144px" })));
  const doc = state.doc;
  assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 144px"]);
  assert.equal(state.doc, doc);
  assert.equal(state.doc.textContent, content);
  state = state.apply(state.tr.removeMark(3, 17, schema.marks.textStyle));
  assert.deepEqual(styles(state, "--list-marker-size"), ["--list-marker-size: 16px"]);
});
