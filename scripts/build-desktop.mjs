import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);

if (
  process.platform === 'linux' &&
  process.env.TAURI_ENV_PLATFORM === 'linux' &&
  !process.env.TAURI_ENV_DEBUG
) {
  const target = 'x86_64-pc-windows-msvc';
  const targetDirectory = join(root, 'src-tauri', 'target');
  const cargoDirectory = process.env.CARGO_HOME ?? join(homedir(), '.cargo');

  console.log('Building Windows executable...');
  run(process.execPath, [
    join(root, 'node_modules', '@tauri-apps', 'cli', 'tauri.js'),
    'build',
    '--runner', join(cargoDirectory, 'bin', 'cargo-xwin'),
    '--target', target,
    '--no-bundle',
    '--features', 'tauri/devtools',
    '--config', JSON.stringify({ build: { beforeBuildCommand: '' } }),
  ], {
    ...process.env,
    XWIN_CACHE_DIR: join(targetDirectory, 'xwin-cache'),
  });

  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const outputDirectory = join(targetDirectory, 'release', 'bundle', 'windows');
  const executable = join(outputDirectory, `Markis-${version}-windows-x64.exe`);
  mkdirSync(outputDirectory, { recursive: true });
  copyFileSync(join(targetDirectory, target, 'release', 'markis.exe'), executable);
  console.log(`Windows executable: ${executable}`);
}
