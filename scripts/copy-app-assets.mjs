import { cpSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(projectDir, 'app');
const destination = resolve(source, 'dist');

for (const file of ['app.js', 'mensajes.js', 'scribe-ocr.js']) {
  copyFileSync(resolve(source, file), resolve(destination, file));
}

for (const directory of ['data', 'vendor']) {
  const target = resolve(destination, directory);
  mkdirSync(target, { recursive: true });
  cpSync(resolve(source, directory), target, { recursive: true, force: true });
}
