import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { basename, join } from "node:path";
import { lstatSync, mkdirSync, openSync, closeSync, unlinkSync, rmdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const shared = new Set(["markis-language", "markis-theme"]);
const imageIdPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function transaction(db: DatabaseSync, operation: () => void) {
  db.exec("BEGIN IMMEDIATE");
  try {
    operation();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export class Project {
  readonly directory: string;
  readonly name: string;
  readonly db: DatabaseSync;

  constructor(directory: string, preferences: string, create = false) {
    this.name = basename(directory);
    this.directory = directory;
    const images = join(directory, "images");
    const file = join(directory, "markis.db");
    if (create) {
      if (readdirSync(directory).length) throw new Error("Folder must be empty");
      closeSync(openSync(file, "wx"));
    } else {
      if (!lstatSync(file).isFile() || !lstatSync(images).isDirectory()) throw new Error("Invalid project");
    }
    let db: DatabaseSync | undefined;
    let madeImages = false;
    try {
      db = new DatabaseSync(file);
      this.db = db;
      db.exec("PRAGMA trusted_schema = OFF");
      if (create) {
        mkdirSync(images);
        madeImages = true;
        db.exec(`
          CREATE TABLE documents (collection TEXT, id TEXT, data TEXT NOT NULL, PRIMARY KEY(collection,id));
          CREATE TABLE workspace (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        `);
      }
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
      if (tables.map(row => row.name).join() !== "documents,workspace" ||
          db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger'").get()) throw new Error("Invalid project");
      const documents = db.prepare("PRAGMA table_info(documents)").all();
      const workspace = db.prepare("PRAGMA table_info(workspace)").all();
      if (documents.map(column => column.name).join() !== "collection,id,data" ||
          workspace.map(column => column.name).join() !== "key,value" ||
          documents[0].pk !== 1 || documents[1].pk !== 2 || workspace[0].pk !== 1) {
        throw new Error("Invalid project schema");
      }
      db.prepare("ATTACH DATABASE ? AS app").run(preferences);
      this.settings();
      for (const key of ["notes", "boards", "groups"]) this.load(key);
    } catch (error) {
      db?.close();
      if (create) {
        unlinkSync(file);
        if (madeImages) rmdirSync(images);
      }
      throw error;
    }
  }

  load(collection: string) {
    this.validate(collection);
    return this.db.prepare("SELECT data FROM documents WHERE collection = ? ORDER BY rowid")
      .all(collection).map(row => JSON.parse(String(row.data)));
  }

  private validate(collection: string) {
    if (!["notes", "boards", "groups"].includes(collection)) throw new Error("Unknown collection");
  }

  save(collection: string, documents: { id: string }[]) {
    this.validate(collection);
    if (!Array.isArray(documents)) throw new Error("Invalid documents");
    transaction(this.db, () => {
      this.db.prepare("DELETE FROM documents WHERE collection = ?").run(collection);
      const insert = this.db.prepare("INSERT INTO documents VALUES (?, ?, ?)");
      for (const document of documents) {
        if (typeof document.id !== "string" || !document.id) throw new Error("Missing ID");
        insert.run(collection, document.id, JSON.stringify(document));
      }
    });
  }

  settings() {
    const entries = this.db.prepare("SELECT * FROM workspace").all().filter(row => !shared.has(String(row.key)));
    entries.push(...this.db.prepare("SELECT * FROM app.preferences").all().filter(row => shared.has(String(row.key))));
    return Object.fromEntries(entries.map(row => [String(row.key), JSON.parse(String(row.value))]));
  }

  saveSettings(settings: Record<string, unknown>) {
    transaction(this.db, () => {
      this.db.exec("DELETE FROM workspace; DELETE FROM app.preferences");
      const global = this.db.prepare("INSERT INTO app.preferences VALUES (?, ?)");
      const local = this.db.prepare("INSERT INTO workspace VALUES (?, ?)");
      for (const [key, value] of Object.entries(settings)) {
        (shared.has(key) ? global : local).run(key, JSON.stringify(value));
      }
    });
  }

  saveImage(bytes: Uint8Array) {
    const id = randomUUID();
    writeFileSync(join(this.directory, "images", id), bytes, { flag: "wx", flush: true });
    return id;
  }

  loadImage(id: string) {
    if (typeof id !== "string" || !imageIdPattern.test(id)) throw new Error("Invalid image ID");
    const path = join(this.directory, "images", id);
    if (!lstatSync(path).isFile()) throw new Error("Invalid image");
    return new Uint8Array(readFileSync(path));
  }

  removeUnusedImages() {
    const images = join(this.directory, "images");
    let unused: string[];
    try {
      const boards: { placements: { imageId?: string }[] }[] = this.load("boards");
      const used = new Set(boards.flatMap(board => board.placements.map(placement => placement.imageId)));
      unused = readdirSync(images, { withFileTypes: true })
        .filter(entry => entry.isFile() && imageIdPattern.test(entry.name) && !used.has(entry.name))
        .map(entry => entry.name);
    } catch {
      return;
    }
    for (const id of unused) {
      try {
        unlinkSync(join(images, id));
      } catch {
        continue;
      }
    }
  }
}
