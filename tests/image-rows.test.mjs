import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import * as core from "@tiptap/core";
import * as state from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { history } from "@tiptap/pm/history";
import ts from "typescript";
import * as utils from "../src/features/images/image-row-utils.ts";

async function loadExtension(path, modules) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 } }).outputText, {
    exports,
    require: (name) => {
      if (!(name in modules)) throw new Error(`Unexpected import ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const { NoteImageExtension } = await loadExtension("../src/features/images/note-image-extension.ts", {
  "@tiptap/core": core,
  "@tiptap/react": { ReactNodeViewRenderer: () => null },
  "../../components/editor/NoteImage": { NoteImage: () => null },
});
const { ImageRowExtension } = await loadExtension("../src/features/images/image-row-extension.ts", {
  "@tiptap/core": core,
  "@tiptap/pm/state": state,
  "./image-row-utils": utils,
});
const image = (id, width = 160) => ({ type: "noteImage", attrs: { imageId: id, alt: id, width } });
const row = (...images) => ({ type: "imageRow", content: images });
const paragraph = (text = "") => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] });

function setup(context, content) {
  const editor = new core.Editor({ element: null, extensions: [StarterKit, NoteImageExtension, ImageRowExtension], content: { type: "doc", content } });
  editor.registerPlugin(history());
  const [plugin] = ImageRowExtension.config.addProseMirrorPlugins.call({ editor });
  editor.registerPlugin(plugin);
  context.after(() => editor.destroy());
  return editor;
}

function position(editor, id) {
  let result;
  editor.state.doc.descendants((node, pos) => { if (node.type.name === "noteImage" && node.attrs.imageId === id) result = pos; });
  assert.notEqual(result, undefined);
  return result;
}
const imageIds = (node) => node.content.map((child) => child.attrs.imageId);

function move(editor, from, to, after, copy = false) {
  const transaction = utils.moveNoteImage(editor.state, position(editor, from), { position: position(editor, to), after }, copy);
  assert(transaction);
  editor.view.dispatch(transaction);
}

test("standalone images join a row while preserving dimensions and surrounding text", (context) => {
  const editor = setup(context, [paragraph("Before"), image("a", 123), image("b", 234), paragraph("After")]);
  move(editor, "a", "b", true);
  const saved = editor.getJSON();
  assert.equal(saved.content[0].content[0].text, "Before");
  assert.deepEqual(imageIds(saved.content[1]), ["b", "a"]);
  assert.equal(saved.content[1].content[0].attrs.width, 234);
  assert.equal(saved.content[1].content[1].attrs.width, 123);
  assert.equal(saved.content[2].content[0].text, "After");
});

test("images reorder within a row in both directions", (context) => {
  const editor = setup(context, [row(image("a"), image("b"), image("c")), paragraph()]);
  move(editor, "c", "a", false);
  assert.deepEqual(imageIds(editor.getJSON().content[0]), ["c", "a", "b"]);
  move(editor, "c", "b", true);
  assert.deepEqual(imageIds(editor.getJSON().content[0]), ["a", "b", "c"]);
});

test("moving the last image between rows removes its empty source row", (context) => {
  const editor = setup(context, [row(image("a")), row(image("b")), paragraph()]);
  move(editor, "a", "b", false);
  assert.equal(editor.getJSON().content.length, 2);
  assert.deepEqual(imageIds(editor.getJSON().content[0]), ["a", "b"]);
});

test("joining images is one undoable edit and redo restores the row", (context) => {
  const editor = setup(context, [image("a"), image("b"), paragraph()]);
  const before = JSON.stringify(editor.getJSON());
  move(editor, "b", "a", true);
  const after = JSON.stringify(editor.getJSON());
  editor.commands.undo();
  assert.equal(JSON.stringify(editor.getJSON()), before);
  editor.commands.redo();
  assert.equal(JSON.stringify(editor.getJSON()), after);
});

test("inserting beside a selected image joins its row without replacing it", (context) => {
  const editor = setup(context, [row(image("a")), paragraph()]);
  editor.commands.setNodeSelection(position(editor, "a"));
  const transaction = editor.state.tr;
  assert(utils.insertNoteImages(transaction, [editor.schema.nodes.noteImage.create({ imageId: "b", width: 210 })]));
  editor.view.dispatch(transaction);
  assert.deepEqual(imageIds(editor.getJSON().content[0]), ["a", "b"]);
});

test("inserting images into text preserves the text and creates a saved row", (context) => {
  const editor = setup(context, [paragraph("Hello")]);
  editor.commands.setTextSelection(6);
  const transaction = editor.state.tr;
  utils.insertNoteImages(transaction, [editor.schema.nodes.noteImage.create({ imageId: "a", width: 160 }), editor.schema.nodes.noteImage.create({ imageId: "b", width: 190 })]);
  editor.view.dispatch(transaction);
  const saved = JSON.parse(JSON.stringify(editor.getJSON()));
  const reopened = setup(context, saved.content);
  assert.equal(reopened.getJSON().content[0].content[0].text, "Hello");
  assert.deepEqual(imageIds(reopened.getJSON().content[1]), ["a", "b"]);
  assert.equal(reopened.getJSON().content[1].content[1].attrs.width, 190);
  assert.equal(reopened.getJSON().content.at(-1).type, "paragraph");
});

test("deleting the last image removes its row and undo restores both", (context) => {
  const editor = setup(context, [row(image("a")), paragraph("Body")]);
  editor.commands.setNodeSelection(position(editor, "a"));
  editor.commands.deleteSelection();
  assert.equal(editor.getJSON().content[0].type, "paragraph");
  assert.equal(editor.getJSON().content[0].content[0].text, "Body");
  editor.commands.undo();
  assert.deepEqual(imageIds(editor.getJSON().content[0]), ["a"]);
});

test("copying into a row keeps the original image", (context) => {
  const editor = setup(context, [image("a"), image("b"), paragraph()]);
  move(editor, "a", "b", true, true);
  const saved = editor.getJSON();
  assert.equal(saved.content[0].attrs.imageId, "a");
  assert.deepEqual(imageIds(saved.content[1]), ["b", "a"]);
});
