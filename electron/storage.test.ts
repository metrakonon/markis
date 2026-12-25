import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { Projects } from "./projects.ts";

function setup(t: TestContext) {
  const temp = mkdtempSync(join(tmpdir(), "markis-test-"));
  t.after(() => rmSync(temp, { recursive: true }));
  const root = join(temp, "Markis");
  const preferences = join(temp, "preferences.db");
  mkdirSync(root);
  const projects = new Projects(preferences);
  assert.equal(projects.active, null);
  assert.deepEqual(projects.list(), []);
  projects.create(root, "Personal");
  t.after(() => projects.close());
  return { personal: projects.active!, root, preferences, projects };
}

test("projects isolate documents, images and workspace while sharing appearance", t => {
  const { personal, root, preferences, projects } = setup(t);
  const bytes = new Uint8Array([0, 12, 255]);
  const image = personal.saveImage(bytes);
  const notes = [{ id: "one", richContent: { type: "doc", content: [] } }];
  const boards = [{ id: "board", placements: [
    { noteId: "one" },
    { imageId: image, title: "Dusk" },
    { items: [{ id: "item", text: "Check tide table", done: true }] },
  ] }];
  personal.save("notes", notes);
  personal.save("boards", boards);
  personal.saveSettings({ workspace: { note: "one" }, "markis-theme": "light" });
  projects.create(root, "Novel");
  const other = projects.active!;
  assert.deepEqual(projects.list().map(entry => entry.name), ["Novel", "Personal"]);
  assert.deepEqual(other.load("notes"), []);
  assert.deepEqual(other.settings(), { "markis-theme": "light" });
  assert.throws(() => other.loadImage(image));
  other.save("notes", [{ id: "one" }]);
  const last = new Projects(preferences);
  assert.equal(last.active?.name, "Novel");
  last.close();
  projects.open(join(root, "Personal"));
  const reopened = projects.active!;
  assert.deepEqual(reopened.load("notes"), notes);
  assert.deepEqual(reopened.load("boards"), boards);
  assert.deepEqual(reopened.settings().workspace, { note: "one" });
  assert.deepEqual(reopened.loadImage(image), bytes);
});

test("opening a project removes only unused images", t => {
  const { personal, root, preferences, projects } = setup(t);
  const bytes = new Uint8Array([0, 12, 255]);
  const image = personal.saveImage(bytes);
  const removed = personal.saveImage(bytes);
  const images = join(personal.directory, "images");
  writeFileSync(join(images, "reference.png"), "");
  personal.save("boards", [
    { id: "first", placements: [{ imageId: image }, { noteId: "one" }] },
    { id: "second", placements: [{ imageId: image }] },
  ]);
  assert.deepEqual(personal.loadImage(removed), bytes);
  projects.create(root, "Novel");
  projects.open(personal.directory);
  assert.deepEqual(readdirSync(images).sort(), [image, "reference.png"].sort());

  projects.active!.save("boards", [{ id: "second", placements: [{ imageId: image }] }]);
  projects.open(personal.directory);
  assert.deepEqual(projects.active!.loadImage(image), bytes);

  projects.active!.save("boards", []);
  assert.deepEqual(projects.active!.loadImage(image), bytes);
  const restarted = new Projects(preferences);
  t.after(() => restarted.close());
  assert.deepEqual(readdirSync(images), ["reference.png"]);
});

test("invalid writes roll back and unsafe project and image paths fail", t => {
  const { personal, root, projects } = setup(t);
  personal.save("groups", [{ id: "original" }]);
  assert.throws(() => personal.save("groups", [{ id: "new" }, { id: "new" }]));
  assert.deepEqual(personal.load("groups"), [{ id: "original" }]);
  assert.throws(() => personal.load("settings"));
  assert.throws(() => personal.loadImage("../markis.db"));
  for (const name of ["..", "../outside", "Personal", "CON", "bad\\name"]) {
    assert.throws(() => projects.create(root, name));
  }
  const blocked = join(root, "blocked");
  writeFileSync(blocked, "");
  assert.throws(() => projects.create(blocked, "Novel"));

});

test("same names, rename, removal and reopening preserve independent folders", t => {
  const { root, projects, personal } = setup(t);
  const second = join(root, "another");
  mkdirSync(second);
  projects.create(second, "Personal");
  const id = projects.list()[0].id;
  assert.equal(projects.list().length, 2);
  projects.active!.save("notes", [{ id: "note" }]);
  mkdirSync(join(second, "Taken"));
  assert.throws(() => projects.rename("Taken"));
  projects.rename("Book");
  assert.equal(projects.path(id), join(second, "Book"));
  assert.deepEqual(readdirSync(second).sort(), ["Book", "Taken"]);
  projects.forget(id);
  assert.equal(projects.active, null);
  projects.open(join(second, "Book"));
  assert.deepEqual(projects.active!.load("notes"), [{ id: "note" }]);
  projects.open(personal.directory);
  assert.deepEqual(projects.active!.load("notes"), []);
  assert.equal(projects.list().length, 2);
});

test("empty folders require initialization and unrelated or damaged folders stay intact", t => {
  const { root, projects, personal } = setup(t);
  const folder = join(root, "Example");
  mkdirSync(folder);
  assert.throws(() => projects.open(folder));
  assert.deepEqual(readdirSync(folder), []);
  writeFileSync(join(folder, "markis.db"), "broken");
  assert.throws(() => projects.open(folder, true));
  assert.throws(() => projects.open(folder));
  assert.deepEqual(readdirSync(folder), ["markis.db"]);
  assert.equal(projects.active, personal);
  const empty = join(root, "Blank");
  mkdirSync(empty);
  projects.open(empty, true);
  assert.equal(projects.active?.name, "Blank");
});

test("missing last folder returns to project selection without recreating it", t => {
  const { root, projects, preferences } = setup(t);
  const folder = join(root, "Personal");
  projects.active!.db.close();
  projects.active = null;
  renameSync(folder, join(root, "Moved"));
  const restarted = new Projects(preferences);
  assert.equal(restarted.active, null);
  assert.equal(restarted.list()[0].available, false);
  assert.deepEqual(readdirSync(root), ["Moved"]);
  restarted.close();
});
