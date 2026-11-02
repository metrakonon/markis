import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const result = spawnSync(process.execPath, [
  join(root, 'node_modules', '@tauri-apps', 'cli', 'tauri.js'),
  ...args,
], { cwd: root, stdio: 'inherit' });

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

if (process.platform === 'linux' && ['build', 'bundle'].includes(args[0])) {
  const targetIndex = args.indexOf('--target');
  const target = targetIndex === -1 ? [] : [args[targetIndex + 1]];
  const profile = args.includes('--debug') ? 'debug' : 'release';
  const targetDirectory = resolve(root, process.env.CARGO_TARGET_DIR ?? 'src-tauri/target');
  const directory = join(targetDirectory, ...target, profile, 'bundle', 'appimage');

  if (existsSync(directory)) {
    for (const name of readdirSync(directory)) {
      if (name.startsWith('Markis_') && name.endsWith('.AppImage')) {
        renameSync(join(directory, name), join(directory, 'Markis.AppImage'));
      }
    }
  }
}
