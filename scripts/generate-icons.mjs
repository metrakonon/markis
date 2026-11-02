import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'src-tauri', 'icons', 'source.png');
const output = mkdtempSync(join(tmpdir(), 'markis-icons-'));

function updateFile(source, destination) {
  const content = readFileSync(source);
  if (existsSync(destination) && readFileSync(destination).equals(content)) return;
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, content);
}

try {
  const result = spawnSync(process.execPath, [
    join(root, 'node_modules', '@tauri-apps', 'cli', 'tauri.js'),
    'icon', source, '--output', output,
  ], { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Could not generate icons');

  const config = JSON.parse(readFileSync(join(root, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  for (const icon of config.bundle.icon) {
    updateFile(join(output, basename(icon)), join(root, 'src-tauri', icon));
  }
  updateFile(join(output, '64x64.png'), join(root, 'src', 'assets', 'favicon.png'));
  updateFile(join(output, '64x64.png'), join(root, 'public', 'favicon.png'));
  console.log('Desktop icons and browser favicon generated from source.png.');
} finally {
  rmSync(output, { recursive: true, force: true });
}
