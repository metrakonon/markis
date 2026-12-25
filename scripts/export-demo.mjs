import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const project = process.argv[2];
if (!project) throw new Error("Usage: npm run demo -- <project folder>");

const output = "src/features/demo";
const images = join(output, "images");
const db = new DatabaseSync(join(project, "markis.db"), { readOnly: true });
const load = (collection) => db.prepare("SELECT data FROM documents WHERE collection = ? ORDER BY rowid")
  .all(collection).map((row) => JSON.parse(row.data));
const demo = { notes: load("notes"), groups: load("groups"), boards: load("boards") };
db.close();

const imageIds = new Set(demo.boards.flatMap((board) => board.placements.flatMap((item) => item.imageId ?? [])));

rmSync(images, { recursive: true, force: true });
mkdirSync(images, { recursive: true });
for (const id of imageIds) {
  execFileSync("cwebp", ["-quiet", "-q", "82", "-resize", "1200", "0", "-resize_mode", "down_only",
    join(project, "images", id), "-o", join(images, `${id}.webp`)], { stdio: "inherit" });
}
writeFileSync(join(output, "demo.json"), `${JSON.stringify(demo, null, 2)}\n`);
console.log(`Exported ${demo.boards.length} boards, ${demo.notes.length} notes and ${imageIds.size} images.`);
