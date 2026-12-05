const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gz': 'application/gzip',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.onnx': 'application/octet-stream',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const projectRoot = app.getAppPath();
const sourceRoot = path.join(projectRoot, 'app');
const appRoot = path.join(sourceRoot, 'dist');
const publicRoot = appRoot;
const scribeRoot = path.join(projectRoot, 'node_modules', 'scribe.js-ocr');
let server;
let origin;

ipcMain.handle('desktop:get-version', () => app.getVersion());

function safeResolve(root, relativePath) {
  const base = path.resolve(root);
  const target = path.resolve(base, relativePath);
  const normalizedBase = base.toLowerCase();
  const normalizedTarget = target.toLowerCase();
  if (normalizedTarget !== normalizedBase && !normalizedTarget.startsWith(`${normalizedBase}${path.sep}`)) return null;
  return target;
}

function resolveRequest(pathname) {
  const scribePrefix = '/node_modules/scribe.js-ocr/';
  if (pathname === '/scribe-ocr.js') {
    return safeResolve(sourceRoot, 'scribe-ocr.js');
  }
  if (pathname.startsWith(scribePrefix)) {
    return safeResolve(scribeRoot, pathname.slice(scribePrefix.length));
  }
  if (pathname.startsWith('/tessdata/')) {
    return safeResolve(publicRoot, pathname.slice(1));
  }
  const relativePath = pathname === '/' ? 'index.html' : pathname.slice(1);
  return safeResolve(appRoot, relativePath);
}

function createServer() {
  return http.createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, origin).pathname);
    } catch (error) {
      response.writeHead(400).end('Bad request');
      return;
    }

    const filePath = resolveRequest(pathname);
    if (!filePath) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const stat = await fs.promises.stat(filePath);
      if (!stat.isFile()) {
        response.writeHead(404).end('Not found');
        return;
      }

      const headers = {
        'Cache-Control': 'no-store',
        'Content-Length': stat.size,
        'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
      };

      if (request.method === 'HEAD') {
        response.writeHead(200, headers).end();
        return;
      }

      if (path.basename(filePath) === 'index.html') {
        const html = await fs.promises.readFile(filePath, 'utf8');
        const importMap = '<script type="importmap">{"imports":{"scribe.js-ocr":"/node_modules/scribe.js-ocr/scribe.js"}}</script>';
        const withImportMap = html.replace(/<head(?:\s[^>]*)?>/i, head => `${head}${importMap}`);
        if (withImportMap === html) throw new Error('Could not insert the Scribe import map into index.html');
        const body = Buffer.from(withImportMap);
        headers['Content-Length'] = body.length;
        response.writeHead(200, headers).end(body);
        return;
      }

      response.writeHead(200, headers);
      const stream = fs.createReadStream(filePath);
      stream.on('error', error => {
        console.error('Could not read app resource:', error);
        response.destroy(error);
      });
      stream.pipe(response);
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
        response.writeHead(404).end('Not found');
        return;
      }
      console.error('Could not serve app resource:', error);
      if (!response.headersSent) response.writeHead(500).end('Internal server error');
      else response.destroy(error);
    }
  });
}

async function openWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 640,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(projectRoot, 'electron', 'preload.cjs'),
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${origin}/`)) event.preventDefault();
  });
  await window.loadURL(`${origin}/`);
}

function showUpdateDialog(options) {
  const [window] = BrowserWindow.getAllWindows();
  return window ? dialog.showMessageBox(window, options) : dialog.showMessageBox(options);
}

function checkForUpdates() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = false;
  autoUpdater.on('error', error => {
    console.error('Desktop updater error:', error);
  });
  autoUpdater.on('update-available', async info => {
    const { response } = await showUpdateDialog({
      type: 'info',
      title: 'Actualización disponible',
      message: `Hay una nueva versión (${info.version}) de Predictamen de Equivalencias.`,
      detail: '¿Quieres descargarla ahora?',
      buttons: ['Descargar', 'Más tarde'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) {
      autoUpdater.downloadUpdate().catch(error => {
        console.error('Could not download the desktop update:', error);
      });
    }
  });
  autoUpdater.on('update-downloaded', async info => {
    const { response } = await showUpdateDialog({
      type: 'info',
      title: 'Actualización lista',
      message: `La versión ${info.version} está lista para instalarse.`,
      detail: 'Puedes reiniciar ahora o instalarla al cerrar la aplicación.',
      buttons: ['Reiniciar ahora', 'Más tarde'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.checkForUpdates().catch(error => {
    console.error('Could not check for desktop updates:', error);
  });
}

async function start() {
  try {
    await fs.promises.access(path.join(appRoot, 'index.html'));
    await fs.promises.access(path.join(scribeRoot, 'scribe.js'));
    server = createServer();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    origin = `http://127.0.0.1:${server.address().port}`;
    await openWindow();
    checkForUpdates();
  } catch (error) {
    console.error('Could not start the desktop app:', error);
    dialog.showErrorBox('No se pudo iniciar la aplicación', error.message || String(error));
    app.quit();
  }
}

app.whenReady().then(start);
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && origin) openWindow().catch(error => {
    console.error('Could not reopen the desktop app:', error);
  });
});
app.on('before-quit', () => server?.close());
app.on('window-all-closed', () => app.quit());
