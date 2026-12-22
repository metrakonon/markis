import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const downloads = ["Markis.AppImage", "Markis.exe"];
mkdirSync("release", { recursive: true });
const staging = mkdtempSync("release/.packaging-");

try {
  execFileSync("electron-builder", [
    "--linux", "AppImage",
    "--win", "portable",
    "--x64",
    "--publish", "never",
    `--config.directories.output=${staging}`,
  ], { stdio: "inherit" });

  for (const name of downloads) {
    const file = statSync(join(staging, name));
    if (!file.isFile() || !file.size) throw new Error(`Invalid release file: ${name}`);
  }
  for (const name of downloads) {
    renameSync(join(staging, name), join("release", name));
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}
