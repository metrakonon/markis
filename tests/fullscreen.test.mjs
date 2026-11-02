import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { fullscreenActiveAtom, fullscreenBusyAtom, syncFullscreenAtom, toggleFullscreenAtom } from "../src/store/fullscreen-atoms.ts";
import { writerModeAtom } from "../src/store/layout-atoms.ts";

function setup(context) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  const element = {
    async requestFullscreen() { document.fullscreenElement = element; },
  };
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      fullscreenElement: null,
      documentElement: element,
      async exitFullscreen() { this.fullscreenElement = null; },
    },
  });
  context.after(() => {
    if (original) Object.defineProperty(globalThis, "document", original);
    else delete globalThis.document;
  });
  return createStore();
}

test("fullscreen toggles independently of focus mode", async (context) => {
  const store = setup(context);
  await store.set(toggleFullscreenAtom);
  assert.equal(store.get(fullscreenActiveAtom), true);
  assert.equal(store.get(writerModeAtom), false);
  store.set(writerModeAtom, true);
  await store.set(toggleFullscreenAtom);
  assert.equal(store.get(fullscreenActiveAtom), false);
  assert.equal(store.get(writerModeAtom), true);
  await store.set(toggleFullscreenAtom);
  store.set(writerModeAtom, false);
  assert.equal(store.get(fullscreenActiveAtom), true);
});

test("external fullscreen changes synchronize without changing focus mode", (context) => {
  const store = setup(context);
  store.set(writerModeAtom, true);
  document.fullscreenElement = document.documentElement;
  store.set(syncFullscreenAtom);
  assert.equal(store.get(fullscreenActiveAtom), true);
  document.fullscreenElement = null;
  store.set(syncFullscreenAtom);
  assert.equal(store.get(fullscreenActiveAtom), false);
  assert.equal(store.get(writerModeAtom), true);
});

test("rejected requests allow retrying fullscreen", async (context) => {
  const store = setup(context);
  const request = document.documentElement.requestFullscreen;
  document.documentElement.requestFullscreen = async () => { throw new Error("Denied"); };
  await store.set(toggleFullscreenAtom);
  assert.equal(store.get(fullscreenBusyAtom), false);
  assert.equal(store.get(fullscreenActiveAtom), false);
  document.documentElement.requestFullscreen = request;
  await store.set(toggleFullscreenAtom);
  assert.equal(store.get(fullscreenActiveAtom), true);
});

test("repeated clicks share one pending fullscreen transition", async (context) => {
  const store = setup(context);
  let finish;
  let requests = 0;
  document.documentElement.requestFullscreen = () => {
    requests++;
    return new Promise((resolve) => { finish = resolve; });
  };
  const pending = store.set(toggleFullscreenAtom);
  await store.set(toggleFullscreenAtom);
  assert.equal(requests, 1);
  assert.equal(store.get(fullscreenBusyAtom), true);
  document.fullscreenElement = document.documentElement;
  finish();
  await pending;
  assert.equal(store.get(fullscreenBusyAtom), false);
  assert.equal(store.get(fullscreenActiveAtom), true);
});
