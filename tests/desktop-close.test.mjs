import assert from "node:assert/strict";
import { test } from "node:test";
import { createCloseCoordinator } from "../src/features/storage/close-coordinator.ts";
import { getPendingImageImports, trackImageImport } from "../src/features/storage/image-imports.ts";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function coordinator(overrides = {}) {
  return createCloseCoordinator({
    prepare() {},
    getImports: getPendingImageImports,
    flush: async () => {},
    finish: async () => {},
    ...overrides,
  });
}

async function tick() {
  for (let index = 0; index < 12; index++) await Promise.resolve();
}

test("quick closing saves immediately and never displays Saving", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = [];
  const close = coordinator({
    prepare: () => calls.push("prepare"),
    flush: async () => { calls.push("save"); },
    finish: async () => { calls.push("exit"); },
  });
  await close.request();
  assert.deepEqual(calls, ["prepare", "save", "exit"]);
  context.mock.timers.tick(1000);
  assert.equal(close.getSnapshot().visible, false);
});

test("repeated close and quit requests share one pending save", async () => {
  const save = deferred();
  let saves = 0;
  let exits = 0;
  const close = coordinator({
    flush: () => { saves++; return save.promise; },
    finish: async () => { exits++; },
  });
  const first = close.request();
  assert.equal(close.request(), first);
  await tick();
  assert.equal(saves, 1);
  assert.equal(exits, 0);
  assert.equal(close.getSnapshot().phase, "saving");
  save.resolve();
  await first;
  assert.equal(exits, 1);
});

test("Saving appears only after the delay and cannot be cancelled mid-write", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const save = deferred();
  const close = coordinator({ flush: () => save.promise });
  const closing = close.request();
  assert.equal(close.getSnapshot().visible, false);
  context.mock.timers.tick(599);
  assert.equal(close.getSnapshot().visible, false);
  context.mock.timers.tick(1);
  assert.equal(close.getSnapshot().visible, true);
  close.cancel();
  assert.equal(close.getSnapshot().phase, "saving");
  save.resolve();
  await closing;
});

test("a failed save prevents exit and Retry reads the latest content", async () => {
  let content = "first";
  let fail = true;
  const saved = [];
  let exits = 0;
  const close = coordinator({
    flush: async () => {
      saved.push(content);
      if (fail) throw new Error("Disk full");
    },
    finish: async () => { exits++; },
  });
  await close.request();
  assert.deepEqual(close.getSnapshot(), { phase: "failed", visible: true });
  assert.equal(exits, 0);
  fail = false;
  content = "latest";
  await close.request();
  assert.deepEqual(saved, ["first", "latest"]);
  assert.equal(exits, 1);
});

test("Cancel after a failure returns to editing and notifies subscribers", async () => {
  const phases = [];
  const close = coordinator({ flush: async () => { throw new Error("Read-only disk"); } });
  const unsubscribe = close.subscribe(() => phases.push(close.getSnapshot().phase));
  await close.request();
  close.cancel();
  assert.deepEqual(close.getSnapshot(), { phase: "idle", visible: false });
  assert.deepEqual(phases, ["saving", "failed", "idle"]);
  unsubscribe();
});

test("pending imports insert their references before the final document snapshot", async () => {
  const image = deferred();
  const document = [];
  const saved = [];
  const importing = trackImageImport(async () => {
    await image.promise;
    document.push("image-reference");
  });
  const close = coordinator({ flush: async () => { saved.push([...document]); } });
  const closing = close.request();
  await tick();
  assert.equal(saved.length, 0);
  image.resolve();
  await importing;
  await closing;
  assert.deepEqual(saved, [["image-reference"]]);
  assert.equal(getPendingImageImports().length, 0);
});

test("an import failing during close is retried before exit", async () => {
  const firstSave = deferred();
  let attempts = 0;
  let references = 0;
  let exits = 0;
  const importing = trackImageImport(async () => {
    attempts++;
    if (attempts === 1) await firstSave.promise;
    references++;
  });
  const handledImport = importing.catch(() => {});
  const close = coordinator({ finish: async () => { exits++; } });
  const closing = close.request();
  firstSave.reject(new Error("Temporary write failure"));
  await handledImport;
  await closing;
  assert.equal(close.getSnapshot().phase, "failed");
  assert.equal(exits, 0);
  await close.request();
  assert.equal(attempts, 2);
  assert.equal(references, 1);
  assert.equal(exits, 1);
});

test("final documents are saved even if an image import fails", async () => {
  let saved = false;
  const importing = trackImageImport(async () => { throw new Error("Invalid image"); });
  const handledImport = importing.catch(() => {});
  const close = coordinator({ flush: async () => { saved = true; } });
  await close.request();
  await handledImport;
  assert.equal(saved, true);
  assert.equal(close.getSnapshot().phase, "failed");
  close.cancel();
  await close.request();
  assert.equal(close.getSnapshot().phase, "saving");
});

test("failure to finish closing also leaves a retryable error", async () => {
  let fail = true;
  const close = coordinator({ finish: async () => { if (fail) throw new Error("IPC failure"); } });
  await close.request();
  assert.equal(close.getSnapshot().phase, "failed");
  fail = false;
  await close.request();
  assert.equal(close.getSnapshot().phase, "saving");
});

test("a final flush skips collections that have not loaded", async () => {
  const { flush, values, calls } = await flushFixture();
  await flush({ get: (atom) => values[atom] });
  assert.deepEqual(calls, ["settings"]);
  values.notesReady = true;
  values.groupsReady = true;
  values.boardsReady = true;
  values.notes = [{ id: "latest-note" }];
  await flush({ get: (atom) => values[atom] });
  assert.deepEqual(calls.slice(1), ["settings", ["notes", values.notes], ["groups", []], ["boards", []]]);
});

test("a failed collection write still waits for all remaining writes", async () => {
  const boardSave = deferred();
  const { flush, values } = await flushFixture({
    saveNotes: async () => { throw new Error("Disk full"); },
    saveBoards: () => boardSave.promise,
  });
  values.notesReady = true;
  values.boardsReady = true;
  let completed = false;
  const writing = flush({ get: (atom) => values[atom] }).catch(() => { completed = true; });
  await tick();
  assert.equal(completed, false);
  boardSave.resolve();
  await writing;
  assert.equal(completed, true);
});

async function flushFixture(overrides = {}) {
  const { readFile } = await import("node:fs/promises");
  const { runInNewContext } = await import("node:vm");
  const ts = await import("typescript");
  const source = await readFile(new URL("../src/features/storage/flush-library.ts", import.meta.url), "utf8");
  const values = { notesReady: false, groupsReady: false, boardsReady: false, notes: [], groups: [], boards: [] };
  const calls = [];
  const bindings = {
    notesAtom: "notes", notesReadyAtom: "notesReady",
    groupsAtom: "groups", groupsReadyAtom: "groupsReady",
    boardsAtom: "boards", boardsReadyAtom: "boardsReady",
    flushSettings: async () => { calls.push("settings"); },
    saveNotes: async (notes) => { calls.push(["notes", notes]); },
    saveGroups: async (groups) => { calls.push(["groups", groups]); },
    saveBoards: async (boards) => { calls.push(["boards", boards]); },
    ...overrides,
  };
  const exports = {};
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 } }).outputText;
  runInNewContext(compiled, { exports, require: () => bindings });
  return { flush: exports.flushLibrary, values, calls };
}
