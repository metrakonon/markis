import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { Editor, Extension } from "@tiptap/core";
import { history } from "@tiptap/pm/history";
import ts from "typescript";

const require = createRequire(import.meta.url);
const exports = {};
const source = await readFile(new URL("../src/features/notes/note-editor.ts", import.meta.url), "utf8");
runInNewContext(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 },
}).outputText, {
  exports,
  require(name) {
    if (name.startsWith("@tiptap/")) return require(name);
    if (name.includes("image-row-extension")) return { ImageRowExtension: Extension.create({ name: "rowFixture" }) };
    if (name.includes("note-image-extension")) return { NoteImageExtension: Extension.create({ name: "imageFixture" }) };
    if (name.includes("note-drawing-extension")) return { NoteDrawingExtension: Extension.create({ name: "drawingFixture" }) };
    if (name.includes("list-markers")) return { ListMarkers: Extension.create({ name: "markersFixture" }) };
    throw new Error(`Unexpected module: ${name}`);
  },
});

function createEditor(context, content) {
  const editor = new Editor({
    element: null,
    extensions: exports.createNoteExtensions(),
    content: content ?? { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Selected text" }] }] },
  });
  editor.registerPlugin(history());
  context.after(() => editor.destroy());
  return editor;
}

function styleAt(editor, position) {
  return editor.state.doc.nodeAt(position)?.marks.find((mark) => mark.type.name === "textStyle")?.attrs;
}

test("text color affects only selected text and survives saving and reopening", (context) => {
  const editor = createEditor(context);
  editor.commands.setTextSelection({ from: 1, to: 9 });
  editor.commands.setColor("#ef4444");
  assert.equal(styleAt(editor, 1).color, "#ef4444");
  assert.equal(styleAt(editor, 9), undefined);
  const saved = JSON.parse(JSON.stringify(editor.getJSON()));
  const reopened = createEditor(context, saved);
  assert.equal(styleAt(reopened, 1).color, "#ef4444");
  assert.equal(exports.getNoteText(reopened.state.doc), "Selected text");
});

test("color and font changes preserve other formatting and reset independently", (context) => {
  const editor = createEditor(context);
  editor.commands.selectAll();
  editor.commands.setBold();
  editor.commands.setFontFamily("Lora");
  editor.commands.setFontSize("48px");
  editor.commands.setColor("#8b5cf6");
  editor.commands.setFontFamily("Caveat");
  assert.equal(styleAt(editor, 1).color, "#8b5cf6");
  editor.commands.unsetColor();
  assert.equal(styleAt(editor, 1).color, null);
  assert.equal(styleAt(editor, 1).fontFamily, "Caveat");
  assert.equal(styleAt(editor, 1).fontSize, "48px");
  assert(editor.state.doc.nodeAt(1).marks.some((mark) => mark.type.name === "bold"));
  editor.commands.unsetFontFamily();
  assert.equal(styleAt(editor, 1).fontFamily, null);
  assert.equal(styleAt(editor, 1).fontSize, "48px");
});

test("color applies to continued typing and participates in undo and redo", (context) => {
  const editor = createEditor(context);
  editor.commands.setTextSelection(14);
  editor.commands.setColor("#14b8a6");
  editor.view.dispatch(editor.state.tr.insertText(" more"));
  assert.equal(editor.state.doc.lastChild.lastChild.marks.find((mark) => mark.type.name === "textStyle").attrs.color, "#14b8a6");
  editor.commands.undo();
  assert.equal(exports.getNoteText(editor.state.doc), "Selected text");
  editor.commands.redo();
  assert.equal(exports.getNoteText(editor.state.doc), "Selected text more");
});

test("changing list structure retains text color, family, and size", (context) => {
  const editor = createEditor(context);
  editor.commands.selectAll();
  editor.commands.setFontFamily("Literata");
  editor.commands.setFontSize("24px");
  editor.commands.setColor("#3b82f6");
  editor.commands.toggleBulletList();
  editor.commands.toggleOrderedList();
  const saved = editor.getJSON();
  assert.equal(saved.content[0].type, "orderedList");
  const text = saved.content[0].content[0].content[0].content[0];
  const style = text.marks.find((mark) => mark.type === "textStyle").attrs;
  assert.equal(style.color, "#3b82f6");
  assert.equal(style.fontFamily, "Literata");
  assert.equal(style.fontSize, "24px");
});
