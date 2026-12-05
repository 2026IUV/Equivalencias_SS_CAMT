import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const projectDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(projectDir, 'app'),
  base: './',
  // Scribe's canvas dependency contains optional native Node binaries.
  // The browser build must not scan or try to load those .node files.
  optimizeDeps: {
    exclude: ['scribe.js-ocr', '@scribe.js/canvas'],
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
