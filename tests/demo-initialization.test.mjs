import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const source = (await readFile(new URL("../src/features/demo/initialize-demo.ts", import.meta.url), "utf8"))
  .replaceAll("import.meta.env.BASE_URL", '"/"');
const exports = {};
runInNewContext(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 },
}).outputText, { exports, require: () => ({}) });
const { initializeDemoStorage } = exports;

function database(initial = {}, failStore = null) {
  const data = Object.fromEntries(["notes", "groups", "boards", "images", "demo"].map((name) => [name, new Map(initial[name] ?? [])]));
  return {
    data,
    transaction() {
      const staged = Object.fromEntries(Object.entries(data).map(([name, entries]) => [name, new Map(entries)]));
      let pending = 0;
      let failed = false;
      const transaction = {
        error: null,
        objectStore(name) {
          const request = (operation) => {
            const result = {};
            pending++;
            queueMicrotask(() => {
              if (failed) return;
              try {
                result.result = operation();
                result.onsuccess?.();
              } catch (error) {
                failed = true;
                transaction.error = error;
                transaction.onabort?.();
                return;
              }
              if (--pending === 0) {
                for (const key of Object.keys(data)) data[key] = staged[key];
                transaction.oncomplete?.();
              }
            });
            return result;
          };
          return {
            get: (key) => request(() => staged[name].get(key)),
            count: () => request(() => staged[name].size),
            put: (value, key) => request(() => staged[name].set(key, value)),
            add: (value) => request(() => {
              if (name === failStore || staged[name].has(value.id)) throw new Error("Write failed");
              staged[name].set(value.id, value);
            }),
          };
        },
      };
      return transaction;
    },
  };
}

const vault = {
  boardId: "board",
  notes: [{ id: "note", richContent: { attrs: { drawingStrokes: [{ points: [{ x: 12, y: 34 }] }] } } }],
  boards: [{ id: "board", placements: [{ noteId: "note", x: 45, y: 67, width: 890, height: 123 }] }],
  groups: [],
};
const images = [{ id: "image", name: "image", blob: new Blob(["pixels"]) }];

test("a fresh demo preserves documents and images and returns its opening board", async () => {
  const db = database();
  assert.equal(await initializeDemoStorage(db, vault, images), "board");
  assert.deepEqual(db.data.notes.get("note"), vault.notes[0]);
  assert.deepEqual(db.data.boards.get("board"), vault.boards[0]);
  assert.equal(db.data.images.get("image").blob, images[0].blob);
  assert.equal(db.data.demo.get("initialized"), true);
});

test("existing content in any collection prevents demo insertion", async () => {
  for (const name of ["notes", "groups", "boards", "images"]) {
    const db = database({ [name]: [["existing", { id: "existing" }]] });
    assert.equal(await initializeDemoStorage(db, vault, images), null);
    assert.equal(db.data[name].has("existing"), true);
    assert.equal(db.data.boards.has("board"), false);
    assert.equal(db.data.demo.get("initialized"), true);
  }
});

test("deleting demo content does not cause it to be inserted again", async () => {
  const db = database({ demo: [["initialized", true]] });
  assert.equal(await initializeDemoStorage(db, vault, images), null);
  assert.equal(db.data.notes.size, 0);
});

test("failed image insertion rolls back documents and the initialization marker", async () => {
  const db = database({}, "images");
  await assert.rejects(initializeDemoStorage(db, vault, images), /Write failed/);
  assert.equal(db.data.notes.size, 0);
  assert.equal(db.data.boards.size, 0);
  assert.equal(db.data.demo.size, 0);
});

test("the showcase snapshot has all required notes, groups, and nonempty image assets", async () => {
  const snapshot = JSON.parse(await readFile(new URL("../public/demo/vault.json", import.meta.url), "utf8"));
  const noteIds = new Set(snapshot.notes.map((note) => note.id));
  const groupIds = new Set(snapshot.groups.map((group) => group.id));
  const imageIds = new Set(snapshot.images.map((image) => image.id));
  assert(snapshot.boards.some((board) => board.id === snapshot.boardId));
  function check(value) {
    if (Array.isArray(value)) value.forEach(check);
    else if (value && typeof value === "object") {
      if (value.noteId) assert(noteIds.has(value.noteId));
      if (value.parentGroupId) assert(groupIds.has(value.parentGroupId));
      if (value.imageId) assert(imageIds.has(value.imageId));
      Object.values(value).forEach(check);
    }
  }
  check([snapshot.boards, snapshot.notes, snapshot.groups]);
  for (const image of snapshot.images) {
    assert((await readFile(new URL(`../public/demo/images/${image.id}`, import.meta.url))).length > 0);
  }
});
