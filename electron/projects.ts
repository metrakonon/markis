import { randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, rmdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Project, transaction } from "./storage.ts";

function newPath(parent: string, name: string) {
  if (!name || name !== name.trim() || name.endsWith(".") || /[<>:"/\\|?*]/.test(name) ||
      Array.from(name).some(char => char.charCodeAt(0) < 32) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) {
    throw new Error("Invalid project name");
  }
  const path = join(parent, name);
  if (lstatSync(path, { throwIfNoEntry: false })) throw new Error("Folder already exists");
  return path;
}

export class Projects {
  readonly preferences: string;
  readonly db: DatabaseSync;
  active: Project | null = null;

  constructor(preferences: string) {
    this.preferences = preferences;
    this.db = new DatabaseSync(preferences);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, path TEXT UNIQUE NOT NULL, active INTEGER NOT NULL);
    `);
    const last = this.db.prepare("SELECT path FROM projects WHERE active = 1").get();
    if (last) {
      try {
        this.active = new Project(String(last.path), preferences);
        this.active.removeUnusedImages();
      } catch {
        this.db.exec("UPDATE projects SET active = 0");
      }
    }
  }

  list() {
    return this.db.prepare("SELECT id, path, active FROM projects ORDER BY active DESC, rowid DESC").all().map(row => {
      const path = String(row.path);
      let available = false;
      try {
        available = lstatSync(join(path, "markis.db")).isFile();
      } catch {
        available = false;
      }
      return { id: String(row.id), path, name: basename(path), current: Boolean(row.active), available };
    });
  }

  path(id: string) {
    const row = this.db.prepare("SELECT path FROM projects WHERE id = ?").get(id);
    if (!row) throw new Error("Unknown project");
    return String(row.path);
  }

  create(parent: string, name: string) {
    const path = newPath(realpathSync.native(parent), name);
    mkdirSync(path);
    try {
      this.open(path, true);
    } catch (error) {
      if (!readdirSync(path).length) rmdirSync(path);
      throw error;
    }
  }

  open(folder: string, initialize = false) {
    const path = realpathSync.native(folder);
    const next = new Project(path, this.preferences, initialize);
    try {
      transaction(this.db, () => {
        this.db.exec("UPDATE projects SET active = 0");
        this.db.prepare("INSERT INTO projects VALUES (?, ?, 1) ON CONFLICT(path) DO UPDATE SET active = 1")
          .run(randomUUID(), path);
      });
    } catch (error) {
      next.db.close();
      throw error;
    }
    this.active?.db.close();
    this.active = next;
    next.removeUnusedImages();
  }

  forget(id: string) {
    const path = this.path(id);
    this.db.prepare("DELETE FROM projects WHERE id = ?").run(id);
    if (this.active?.directory === path) {
      this.active.db.close();
      this.active = null;
    }
  }

  rename(name: string) {
    if (!this.active) throw new Error("No project");
    const old = this.active.directory;
    if (name === this.active.name) return;
    const path = newPath(dirname(old), name);
    this.active.db.close();
    let moved = false;
    let next: Project | undefined;
    try {
      renameSync(old, path);
      moved = true;
      next = new Project(path, this.preferences);
      this.db.prepare("UPDATE projects SET path = ? WHERE path = ?").run(path, old);
      this.active = next;
    } catch (error) {
      next?.db.close();
      if (moved) renameSync(path, old);
      this.active = new Project(old, this.preferences);
      throw error;
    }
  }

  close() {
    this.active?.db.close();
    this.db.close();
  }
}
