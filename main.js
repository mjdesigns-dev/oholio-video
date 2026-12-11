'use strict';
/* Oholio Video desktop app.
   Loads the editor from inside the program (app://oholio), plays your video files straight from where they
   are on disk (app://oholio/__media/…, with seeking), saves exports with a normal Save dialog, keeps your
   Claude API key encrypted on this computer, and keeps itself up to date from the GitHub releases page. */
const { app, BrowserWindow, protocol, net, session, shell, Menu, dialog, ipcMain, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pathToFileURL } = require('url');
const { spawn, execFile } = require('child_process');

const OWNER = 'mjdesigns-dev';
const REPO = 'oholio-video';
const DOWNLOAD_PAGE = `https://${OWNER}.github.io/${REPO}/`;
const isMac = process.platform === 'darwin';
const APP_DIR = path.join(__dirname, 'app');
const ICON = path.join(__dirname, 'build', 'icon.png');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, codeCache: true } }]);
app.setAppUserModelId('media.mjdesigns.oholio.video');

let mainWin = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); } });
  app.whenReady().then(start);
}

function start() {
  protocol.handle('app', req => {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/__media/')) return serveMedia(req, decodeURIComponent(u.pathname.slice('/__media/'.length)));
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(APP_DIR, p));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  const ses = session.defaultSession;
  const ALLOWED = new Set(['fullscreen', 'clipboard-sanitized-write', 'clipboard-read', 'local-fonts', 'pointerLock']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(ALLOWED.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => ALLOWED.has(perm));
  buildMenu();
  createMainWindow();
  app.on('activate', () => { if (!mainWin) createMainWindow(); });
}

/* ---------- your video files, played from where they are on disk ----------
   The editor asks for app://oholio/__media/<file path>. Only video, audio and picture files are served,
   and byte ranges are supported so the player can jump anywhere in long videos without reading the whole file. */
const MEDIA_TYPES = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', avif: 'image/avif' };
async function serveMedia(req, file) {
  const ext = path.extname(file).slice(1).toLowerCase();
  const type = MEDIA_TYPES[ext];
  if (!type || !path.isAbsolute(file)) return new Response('Not found', { status: 404 });
  let st;
  try { st = await fsp.stat(file); } catch (e) { return new Response('Not found', { status: 404 }); }
  if (!st.isFile()) return new Response('Not found', { status: 404 });
  const size = st.size;
  const range = req.headers.get('range');
  const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = 0, end = size - 1;
    if (m) {
      if (m[1] === '' && m[2] !== '') { start = Math.max(0, size - Number(m[2])); }
      else { start = Number(m[1] || 0); if (m[2] !== '') end = Math.min(size - 1, Number(m[2])); }
    }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
    const stream = fs.createReadStream(file, { start, end });
    return new Response(Readable.toWeb(stream), { status: 206, headers: { ...base, 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}` } });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)), { status: 200, headers: { ...base, 'Content-Length': String(size) } });
}
ipcMain.handle('media-exists', async (e, file) => {
  try { const st = await fsp.stat(String(file)); return st.isFile(); } catch (err) { return false; }
});

/* ---------- saving exports ---------- */
ipcMain.handle('save-file', async (e, name, data) => {
  const safe = String(name || 'Oholio Video export').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'export';
  const ext = path.extname(safe).slice(1).toLowerCase();
  const isVideo = ['mp4', 'webm', 'gif'].includes(ext);
  let dir = app.getPath(isVideo ? 'videos' : 'downloads');
  try { await fsp.access(dir); } catch (err) { dir = app.getPath('downloads'); }
  const filters = ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : [];
  const r = await dialog.showSaveDialog(mainWin, { title: 'Save', defaultPath: path.join(dir, safe), filters });
  if (r.canceled || !r.filePath) return { saved: false };
  await fsp.writeFile(r.filePath, Buffer.from(data));
  if (process.platform !== 'linux') shell.showItemInFolder(r.filePath);
  return { saved: true, name: path.basename(r.filePath) };
});

/* ---------- your Claude API key, encrypted with the computer's keychain ---------- */
const SECRETS = () => path.join(app.getPath('userData'), 'secrets.json');
async function readSecrets() { try { return JSON.parse(await fsp.readFile(SECRETS(), 'utf8')); } catch (e) { return {}; } }
ipcMain.handle('secret-get', async (e, k) => {
  const all = await readSecrets(); const v = all[String(k)];
  if (!v) return '';
  try { return v.enc ? safeStorage.decryptString(Buffer.from(v.enc, 'base64')) : String(v.plain || ''); } catch (err) { return ''; }
});
ipcMain.handle('secret-set', async (e, k, val) => {
  const all = await readSecrets(); const key = String(k); val = String(val || '');
  if (!val) delete all[key];
  else if (safeStorage.isEncryptionAvailable()) all[key] = { enc: safeStorage.encryptString(val).toString('base64') };
  else all[key] = { plain: val };
  await fsp.mkdir(path.dirname(SECRETS()), { recursive: true });
  await fsp.writeFile(SECRETS(), JSON.stringify(all), { mode: 0o600 });
  return true;
});

/* ---------- talking to Claude (sent from here, so the computer's network settings apply) ---------- */
ipcMain.handle('claude-request', async (e, body, key) => {
  try {
    const r = await net.fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': String(key || ''), 'anthropic-version': '2023-06-01' },
      body: String(body),
      signal: AbortSignal.timeout(10 * 60 * 1000)
    });
    return { status: r.status, text: await r.text() };
  } catch (err) {
    throw new Error(String(err && err.message || err));
  }
});

/* ---------- auto captions with OpenAI speech-to-text (sent from here, so no browser rules get in the way) ---------- */
ipcMain.handle('openai-check', async (e, key) => {
  try {
    const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + String(key || '') }, signal: AbortSignal.timeout(30000) });
    return { status: r.status };
  } catch (err) { throw new Error(String(err && err.message || err)); }
});
ipcMain.handle('openai-transcribe', async (e, bytes, key, lang, hint) => {
  try {
    const fd = new FormData();
    fd.append('file', new Blob([Buffer.from(bytes)], { type: 'audio/mpeg' }), 'audio.mp3');
    fd.append('model', 'whisper-1');
    fd.append('response_format', 'verbose_json');
    fd.append('timestamp_granularities[]', 'word');
    fd.append('timestamp_granularities[]', 'segment');
    if (lang && lang !== 'auto') fd.append('language', String(lang));
    if (hint) fd.append('prompt', String(hint));
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + String(key || '') }, body: fd, signal: AbortSignal.timeout(15 * 60 * 1000) });
    return { status: r.status, text: await r.text() };
  } catch (err) { throw new Error(String(err && err.message || err)); }
});

/* ---------- window ---------- */
function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 620, show: false,
    backgroundColor: '#0d0e10', title: 'Oholio Video', icon: ICON, autoHideMenuBar: !isMac,
    ...(isMac ? { titleBarStyle: 'hidden', trafficLightPosition: { x: 18, y: 18 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: true }
  });
  mainWin.once('ready-to-show', () => { mainWin.maximize(); mainWin.show(); });
  mainWin.loadURL('app://oholio/index.html');
  const wc = mainWin.webContents;
  wc.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  // Never navigate away from the editor (for example when a file is dropped outside a drop zone).
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); openExternal(url); } });
  // Exports keep running when the window is in the background.
  wc.on('will-prevent-unload', e => { if (quittingForUpdate) e.preventDefault(); });
  mainWin.on('closed', () => { mainWin = null; app.quit(); });
  wc.once('did-finish-load', () => { setTimeout(() => checkForUpdates(false), 6000); setInterval(() => checkForUpdates(false), 60 * 60 * 1000); });
}
function openExternal(url) { if (/^(https?|mailto):/i.test(String(url || ''))) shell.openExternal(url).catch(() => {}); }
ipcMain.on('desk-info', e => { e.returnValue = { version: app.getVersion(), platform: process.platform, downloadPage: DOWNLOAD_PAGE }; });
ipcMain.on('open-external', (e, url) => openExternal(url));

function buildMenu() {
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [isMac ? { role: 'close' } : { role: 'quit', label: 'Exit' }] },
    { label: 'Edit', submenu: [
      { role: 'undo', registerAccelerator: false }, { role: 'redo', registerAccelerator: false }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [
      { label: 'Check for updates…', click: () => checkForUpdates(true) },
      { label: 'Oholio Video download page', click: () => shell.openExternal(DOWNLOAD_PAGE) }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ---------- updates ----------
   New versions are published on GitHub (mjdesigns-dev/oholio-video › Releases). The app asks GitHub for the
   newest release when it opens and every hour. Clicking Update downloads it with a progress bar and installs it
   in place, then Oholio Video reopens on the new version. Nothing has to be reinstalled by hand.
   Mac: the app isn't signed by Apple, so it can't use the usual macOS updater. It downloads the Mac zip, checks
   it byte for byte against the release's checksum, unpacks it, and swaps it in for this copy once the app has
   quit. A copy downloaded by the app itself isn't quarantined, so macOS opens it without asking again.
   Windows: electron-updater downloads the new installer (checked against latest.yml) and runs it quietly.
   (Same approach as Oholio Present and Oholio Design.) */
const UPDATE_API = process.env.OHOLIO_VIDEO_UPDATE_API || `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`;
const UA = { 'User-Agent': 'Oholio-Video' };
let updateFound = null, updateBusy = false, quittingForUpdate = false, lastErr = 0;
function sendUpdate(u) { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update', u); }
function newer(a, b) {
  const x = String(a).split(/[.-]/).map(n => parseInt(n, 10) || 0), y = String(b).split(/[.-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
const appVersion = () => process.env.OHOLIO_VIDEO_TEST_VERSION || app.getVersion();
function bundlePath() {
  if (process.env.OHOLIO_VIDEO_TEST_BUNDLE) return process.env.OHOLIO_VIDEO_TEST_BUNDLE;
  const m = app.getPath('exe').match(/^(.*?\.app)\/Contents\/MacOS\//);
  return m ? m[1] : null;
}
function selfUpdate() {
  if (process.platform === 'win32') return app.isPackaged ? { ok: true, win: true } : { ok: false, why: 'dev' };
  if (!process.env.OHOLIO_VIDEO_TEST_BUNDLE && (!isMac || !app.isPackaged)) return { ok: false, why: 'dev' };
  const b = bundlePath();
  if (!b) return { ok: false, why: 'dev' };
  if (/\/AppTranslocation\//.test(b) || b.startsWith('/Volumes/')) return { ok: false, why: 'not-installed' };
  try { fs.accessSync(path.dirname(b), fs.constants.W_OK); fs.accessSync(b, fs.constants.W_OK); } catch (e) { return { ok: false, why: 'permission' }; }
  return { ok: true, bundle: b };
}
const runTool = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { timeout: 300000, maxBuffer: 1 << 20 }, (err, out) => (err ? rej(err) : res(String(out)))));
const CONN_ERR = /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_NETWORK|ERR_CONNECTION|fetch failed|network/i;
async function checkForUpdates(manual) {
  manual = !!manual;
  if (updateBusy) return;
  if (!app.isPackaged && !process.env.OHOLIO_VIDEO_UPDATE_API) { if (manual) sendUpdate({ state: 'none', manual }); return; }
  try {
    const r = await net.fetch(UPDATE_API, { headers: { ...UA, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) });
    if (r.status === 404) return sendUpdate({ state: 'none', manual });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const j = await r.json();
    const v = String(j.tag_name || '').replace(/^v/i, '');
    if (!v || !newer(v, appVersion())) return sendUpdate({ state: 'none', manual });
    const assets = Array.isArray(j.assets) ? j.assets : [];
    const win = process.platform === 'win32';
    const pkg = win ? assets.find(a => /\.exe$/i.test(a.name)) : assets.find(a => /\.zip$/i.test(a.name) && /mac/i.test(a.name)) || assets.find(a => /\.zip$/i.test(a.name));
    const yml = assets.find(a => (win ? /^latest\.yml$/i : /^latest-mac\.yml$/i).test(a.name));
    updateFound = { version: v, pkg: pkg ? pkg.browser_download_url : null, size: pkg ? pkg.size : 0, pkgName: pkg ? pkg.name : '', yml: yml ? yml.browser_download_url : null };
    const can = selfUpdate(), has = !!updateFound.pkg && !!updateFound.yml;
    sendUpdate({ state: 'available', version: v, size: updateFound.size, canInstall: can.ok && has, why: can.ok ? (has ? null : 'no-package') : can.why, url: DOWNLOAD_PAGE, manual });
  } catch (e) {
    if (!manual && Date.now() - lastErr < 3000) return;
    lastErr = Date.now();
    const m = String(e && e.message || e);
    sendUpdate({ state: 'error', manual, error: CONN_ERR.test(m) || /Timeout|abort/i.test(m) ? 'Couldn’t reach GitHub to check for updates. Check that this computer is online.' : 'Couldn’t check for updates: ' + m });
  }
}
async function expectedSha512(name) {
  const r = await net.fetch(updateFound.yml, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('The update’s checksum didn’t download (GitHub answered ' + r.status + ').');
  const text = await r.text(), lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*-?\s*url:\s*(.+?)\s*$/);
    if (m && m[1].replace(/^['"]|['"]$/g, '') === name) {
      for (let k = i + 1; k < Math.min(lines.length, i + 4); k++) { const sm = lines[k].match(/^\s*sha512:\s*(\S+)/); if (sm) return sm[1]; }
    }
  }
  const top = text.match(/^path:\s*(.+)$/m), sum = text.match(/^sha512:\s*(\S+)/m);
  if (top && sum && top[1].trim() === name) return sum[1];
  throw new Error('The update’s checksum is missing, so it wasn’t installed.');
}
const SWAP_SCRIPT = `#!/bin/bash
# Oholio Video update: waits for the app to quit, swaps in the new version, opens it.
PID="$1"; OLD="$2"; NEW="$3"; TMP="$4"
for i in $(seq 1 300); do kill -0 "$PID" 2>/dev/null || break; sleep 0.2; done
kill -0 "$PID" 2>/dev/null && kill "$PID" 2>/dev/null && sleep 1
BAK="$OLD.previous-version"
rm -rf "$BAK"
if mv "$OLD" "$BAK"; then
  if mv "$NEW" "$OLD" 2>/dev/null || ditto "$NEW" "$OLD"; then
    rm -rf "$BAK"
  else
    rm -rf "$OLD"; mv "$BAK" "$OLD"
  fi
fi
xattr -dr com.apple.quarantine "$OLD" 2>/dev/null
[ -n "$OHOLIO_VIDEO_UPDATE_NO_OPEN" ] || open "$OLD"
rm -rf "$TMP"
`;
function progress(m) { sendUpdate({ state: 'progress', version: updateFound && updateFound.version, ...m }); }
function quitForUpdate(fn) {
  quittingForUpdate = true;
  setTimeout(() => {
    for (const w of BrowserWindow.getAllWindows()) if (w !== mainWin && !w.isDestroyed()) w.destroy();
    fn();
  }, 600);
}
async function installUpdate() {
  if (updateBusy) return;
  if (!updateFound || !updateFound.pkg) { sendUpdate({ state: 'error', manual: true, error: 'There’s no update to install. Check for updates first.' }); return; }
  const can = selfUpdate();
  if (!can.ok) { sendUpdate({ state: 'available', version: updateFound.version, canInstall: false, why: can.why, url: DOWNLOAD_PAGE, manual: true }); return; }
  updateBusy = true;
  if (can.win) return installUpdateWindows();
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'oholio-video-update-'));
  try {
    const want = await expectedSha512(updateFound.pkgName);
    const r = await net.fetch(updateFound.pkg, { headers: { ...UA, Accept: 'application/octet-stream' } });
    if (!r.ok || !r.body) throw new Error('The download didn’t start (GitHub answered ' + r.status + ').');
    const total = +r.headers.get('content-length') || updateFound.size || 0;
    const zipPath = path.join(tmp, 'update.zip');
    const fh = await fsp.open(zipPath, 'w');
    const hash = crypto.createHash('sha512');
    let got = 0, last = 0;
    progress({ phase: 'download', got, total });
    try {
      const reader = r.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        hash.update(value); await fh.write(value); got += value.length;
        if (Date.now() - last > 150) { last = Date.now(); progress({ phase: 'download', got, total }); }
      }
    } finally { await fh.close(); }
    progress({ phase: 'download', got, total: total || got });
    if (hash.digest('base64') !== want) throw new Error('The download didn’t match the release exactly, so it wasn’t installed. Try again.');
    progress({ phase: 'install' });
    const out = path.join(tmp, 'unpacked');
    await fsp.mkdir(out);
    if (process.env.OHOLIO_VIDEO_UPDATE_UNZIP) await runTool(process.env.OHOLIO_VIDEO_UPDATE_UNZIP, ['-q', zipPath, '-d', out]);
    else await runTool('/usr/bin/ditto', ['-x', '-k', zipPath, out]);
    const name = (await fsp.readdir(out)).find(n => n.endsWith('.app'));
    if (!name) throw new Error('The download didn’t contain the app.');
    const fresh = path.join(out, name);
    if (isMac) {
      const v = (await runTool('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', path.join(fresh, 'Contents', 'Info.plist')])).trim();
      if (v !== updateFound.version) throw new Error(`The download is version ${v}, not ${updateFound.version}.`);
      await runTool('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', fresh]).catch(() => {});
    }
    const script = path.join(tmp, 'swap.sh');
    await fsp.writeFile(script, SWAP_SCRIPT, { mode: 0o755 });
    spawn('/bin/bash', [script, String(process.pid), can.bundle, fresh, tmp], { detached: true, stdio: 'ignore' }).unref();
    progress({ phase: 'restart' });
    quitForUpdate(() => app.quit());
  } catch (err) {
    updateBusy = false;
    fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
    const m = String(err && err.message || err);
    sendUpdate({ state: 'error', manual: true, failed: true, version: updateFound.version, error: CONN_ERR.test(m) ? 'Couldn’t reach GitHub to download the update. Check that this computer is online.' : m });
  }
}
async function installUpdateWindows() {
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.removeAllListeners('download-progress');
    autoUpdater.on('download-progress', p => progress({ phase: 'download', got: p.transferred || 0, total: p.total || 0 }));
    const r = await autoUpdater.checkForUpdates();
    if (!r || !r.updateInfo || !newer(r.updateInfo.version, appVersion())) throw new Error('There’s no newer version to install.');
    progress({ phase: 'download', got: 0, total: updateFound.size || 0 });
    await autoUpdater.downloadUpdate();
    progress({ phase: 'restart' });
    quitForUpdate(() => autoUpdater.quitAndInstall(true, true));
  } catch (err) {
    updateBusy = false;
    const m = String(err && err.message || err);
    sendUpdate({ state: 'error', manual: true, failed: true, version: updateFound && updateFound.version, error: CONN_ERR.test(m) ? 'Couldn’t reach GitHub to download the update. Check that this computer is online.' : m });
  }
}
ipcMain.on('check-updates', (e, manual) => checkForUpdates(manual));
ipcMain.on('install-update', () => installUpdate());
