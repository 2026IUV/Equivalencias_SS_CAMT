import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(projectDir, 'node_modules/@tesseract.js-data/spa/4.0.0/spa.traineddata.gz');
const target = resolve(projectDir, 'app/public/tessdata/spa.traineddata.gz');

await mkdir(dirname(target), { recursive: true });
await copyFile(source, target);
