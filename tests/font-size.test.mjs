import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { atom, createStore } from "jotai";
import ts from "typescript";
import { FONT_SIZE_PRESETS, parseFontSize } from "../src/features/notes/font-size.ts";

test("font sizes accept larger text and enforce whole-pixel limits", () => {
  for (const size of [8, 16, 48, 64, 96, 144, 200]) assert.equal(parseFontSize(String(size)), size);
  for (const value of ["", " ", "7", "201", "300", "-16", "16px", "NaN", "Infinity", "20.5"]) assert.equal(parseFontSize(value), null);
  assert.equal(parseFontSize(" 120 "), 120);
  assert.equal(Math.max(...FONT_SIZE_PRESETS), 200);
});

test("changing a title size preserves the title, body, relationships, and other notes", async () => {
  const layout = { activeDocumentAtom: atom("note"), noteBoardOriginAtom: atom(null) };
  const exports = {};
  const source = await readFile(new URL("../src/store/note-atoms.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 } }).outputText;
  runInNewContext(compiled, {
    exports,
    require: (name) => name === "jotai" ? { atom } : layout,
    Date,
  });
  const store = createStore();
  const richContent = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Keep this body", marks: [{ type: "bold" }] }] }] };
  const note = { id: "one", title: "Keep this title", titleAlignment: "center", content: "Keep this body", richContent, parentGroupId: "group", createdAt: 1, updatedAt: 1 };
  const other = { ...note, id: "two" };
  store.set(exports.notesAtom, [note, other]);
  store.set(exports.updateNoteAtom, note.id, { titleFontSize: 144 });
  const [updated, unchanged] = store.get(exports.notesAtom);
  assert.equal(updated.titleFontSize, 144);
  assert.equal(updated.title, note.title);
  assert.equal(updated.titleAlignment, note.titleAlignment);
  assert.equal(updated.richContent, richContent);
  assert.equal(updated.content, note.content);
  assert.equal(updated.parentGroupId, note.parentGroupId);
  assert.equal(updated.id, note.id);
  assert.equal(unchanged, other);
});
