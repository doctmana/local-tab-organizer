import {mkdtempSync, mkdirSync, cpSync, rmSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const stage = mkdtempSync(join(tmpdir(), 'tab-organizer-package-'));
const output = join(root, 'dist', `local-tab-organizer-${manifest.version}.zip`);
// An allowlist keeps local files and user data out of distribution archives.
const files = ['manifest.json', 'popup.html', 'popup.css', 'src', 'LICENSE'];
try {
  mkdirSync(dirname(output), {recursive: true});
  for (const file of files) cpSync(join(root, file), join(stage, file), {recursive: true});
  rmSync(output, {force: true});
  execFileSync('zip', ['-q', '-r', output, ...files], {cwd: stage});
  console.log(output);
} finally {
  rmSync(stage, {recursive: true, force: true});
}
