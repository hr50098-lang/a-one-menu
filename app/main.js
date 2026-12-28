// A-ONE program: the window, the local store, the sync to the Sheet, the update check.
const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { startServer } = require('./server');

const D = require('./db');
const C = require('./core');
const A = require('./api');

const UI = path.join(__dirname, 'ui');

// مفتاح نسخة الشيت: prebuild.js بيجيب القيمة الصح من server/Code.gs وقت البناء
const SHOP_KEY = 'bLzMPakuWOEwiW0pdJLEJGuBUhK6';

/* ---------- سجل: ملف واحد في مكان معروف، أي مشكلة تتبعت منه ---------- */
const LOG = path.join(app.getPath('userData'), 'aone.log');
function logLine(s) {
  try { fs.appendFileSync(LOG, new Date().toISOString() + '  ' + s + '\n'); } catch (e) {}
}
process.on('uncaughtException', e => logLine('CRASH ' + (e && e.stack ? e.stack : e)));
process.on('unhandledRejection', e => logLine('REJECT ' + (e && e.stack ? e.stack : e)));
logLine('--- start v' + app.getVersion() + ' ---');
logLine('userData ' + app.getPath('userData'));
const CFG = path.join(app.getPath('userData'), 'config.json');
let win = null, port = 0, server = null;

/* ---------- الإعداد: أول تشغيل ---------- */
function cfgRead() {
  try { return JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch (e) { return null; }
}
function cfgWrite(o) {
  fs.mkdirSync(path.dirname(CFG), { recursive: true });
  fs.writeFileSync(CFG, JSON.stringify(o, null, 2));
}

/* ---------- الشيت: صندوق وارد ونسخة بره الجهاز ---------- */
async function cloud(action, body) {
  const c = cfgRead();
  if (!c || !c.sheetUrl) throw new Error('nosheet');
  // fetch بيتبع تحويلات Apps Script لوحده؛ https.request مابيعملهاش ويرجع جسم فاضي
  const r = await fetch(c.sheetUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...body, action, key: c.key || SHOP_KEY }) });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { throw new Error('bad body ' + r.status); }
}

function isDemo() { const c = cfgRead(); return !!(c && c.mode === 'demo'); }

async function syncOnce() {
  const c = cfgRead();
  if (!c || c.mode === 'demo' || !c.sheetUrl) return { ok: true, left: 0 };   // نسخة العرض مالهاش مزامنة خالص
  const res = await require('./sync').syncOnce({ cfg: cfgRead, cloud });
  // the menu comes down from the published file, never edited on this machine alone
  try {
    const m = await new Promise((resolve, reject) => {
      https.get(c.menuUrl || 'https://hr50098-lang.github.io/a-one-menu/menu.json', res2 => {
        let o = ''; res2.on('data', d => { o += d; }); res2.on('end', () => { try { resolve(JSON.parse(o)); } catch (e) { reject(e); } });
      }).on('error', reject);
    });
    if (m && m.sections) D.set('MENU_JSON', JSON.stringify(m));
  } catch (e) { /* keep the menu we have */ }
  return res;
}

/* ---------- التحديث: من إصدارنا العام، وقت التشغيل بس ---------- */
function checkUpdate() {
  return new Promise(resolve => {
    const u = 'https://api.github.com/repos/hr50098-lang/a-one-menu/releases/latest';
    https.get(u, { headers: { 'User-Agent': 'aone', Accept: 'application/vnd.github+json' } }, res => {
      let o = '';
      res.on('data', d => { o += d; });
      res.on('end', () => {
        try {
          const j = JSON.parse(o);
          const tag = String(j.tag_name || '').replace(/^v/, '');
          const cur = app.getVersion();
          // نسخة تجربة ما تنزّلش تحديث من نسخة عادية: علامة الشرطة معناها مش نسخة إصدار
          if (String(cur).indexOf('-') >= 0) return resolve({ ok: true, upToDate: true, version: cur, test: true });
          if (!tag || tag === cur) return resolve({ ok: true, upToDate: true, version: cur });
          const asset = (j.assets || []).find(a => /\.exe$/i.test(a.name));
          if (!asset) return resolve({ ok: true, upToDate: true, version: cur });
          const file = path.join(app.getPath('temp'), asset.name);
          const f = fs.createWriteStream(file);
          https.get(asset.browser_download_url, { headers: { 'User-Agent': 'aone' } }, r => {
            r.pipe(f);
            f.on('finish', () => { f.close(() => resolve({ ok: true, upToDate: false, version: tag, file })); });
          }).on('error', () => resolve({ ok: false, error: 'download' }));
        } catch (e) { resolve({ ok: false, error: 'check' }); }
      });
    }).on('error', () => resolve({ ok: false, error: 'net' }));
  });
}

/* ---------- الشاشة ---------- */
function createWindow(firstRun) {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 1024, minHeight: 680,
    backgroundColor: '#0d0a05', title: 'A-ONE',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  Menu.setApplicationMenu(null);
  win.loadURL(firstRun ? 'file://' + path.join(__dirname, 'firstrun.html') : 'http://127.0.0.1:' + port + '/dash.html');
  logLine('window ' + (firstRun ? 'first-run' : 'till'));
  win.webContents.on('did-fail-load', (e, code, desc) => logLine('LOAD FAIL ' + code + ' ' + desc));
  win.webContents.on('render-process-gone', (e, d) => logLine('RENDER GONE ' + JSON.stringify(d)));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

/* ---------- التصدير والاستيراد ---------- */
function exportAll() {
  const dir = dialog.showSaveDialogSync(win, { title: 'تصدير نسخة', defaultPath: 'aone-backup-' + new Date().toISOString().slice(0, 10) + '.json',
    filters: [{ name: 'A-ONE', extensions: ['json'] }] });
  if (!dir) return { ok: false, error: 'cancel' };
  const dump = {};
  ['orders', 'users', 'shifts', 'closes', 'treasuries', 'movements', 'customers', 'coupons', 'riders', 'places', 'settings'].forEach(t => {
    dump[t] = D.db.prepare('SELECT * FROM ' + t).all();
  });
  fs.writeFileSync(dir, JSON.stringify({ app: 'a-one', version: app.getVersion(), at: new Date().toISOString(), data: dump }, null, 1));
  return { ok: true, path: dir, orders: dump.orders.length };
}

function importAll() {
  const f = dialog.showOpenDialogSync(win, { title: 'استيراد نسخة', properties: ['openFile'],
    filters: [{ name: 'A-ONE', extensions: ['json'] }] });
  if (!f || !f[0]) return { ok: false, error: 'cancel' };
  const j = JSON.parse(fs.readFileSync(f[0], 'utf8'));
  if (!j || j.app !== 'a-one' || !j.data) return { ok: false, error: 'file' };
  const tx = D.db.transaction(() => {
    ['orders', 'users', 'shifts', 'closes', 'treasuries', 'movements', 'customers', 'coupons', 'riders', 'places', 'settings'].forEach(t => {
      D.db.prepare('DELETE FROM ' + t).run();
      const rows = j.data[t] || [];
      rows.forEach(r => {
        const cols = Object.keys(r);
        D.db.prepare('INSERT INTO ' + t + ' (' + cols.join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')').run(...cols.map(c => r[c]));
      });
    });
  });
  tx();
  return { ok: true, orders: (j.data.orders || []).length };
}

ipcMain.handle('cfg', () => cfgRead());
ipcMain.handle('savecfg', (e, o) => { cfgWrite(o); return { ok: true }; });
ipcMain.handle('export', () => exportAll());
ipcMain.handle('import', () => importAll());
ipcMain.handle('sync', async () => { await syncOnce(); return { ok: true }; });
ipcMain.handle('update', async () => checkUpdate());
ipcMain.handle('openapp', () => { win.loadURL('http://127.0.0.1:' + port + '/dash.html'); return { ok: true }; });
ipcMain.handle('demoreset', () => { const r = A.demoReset({}); logLine('demo reset'); return r; });

app.whenReady().then(async () => {
  D.open(path.join(app.getPath('userData'), 'aone.db'));
  if (!D.db.prepare('SELECT user FROM users LIMIT 1').get()) {
    const salt = require('crypto').randomBytes(6).toString('hex');
    D.db.prepare("INSERT INTO users (user, name, role, salt, hash, active, created) VALUES ('admin','المدير','admin',?,?,1,?)").run(salt, C.hash(salt, '123456'), C.now());
  }
  logLine('db ' + path.join(app.getPath('userData'), 'aone.db'));
  if (isDemo()) { try { A.demoseed({}); logLine('demo menu seeded'); } catch (e) { logLine('demo seed failed ' + e); } }
  const srv = await startServer(UI, { demo: isDemo() });
  port = srv.address().port;
  logLine('server on ' + port);
  const first = !cfgRead();
  createWindow(first);
  if (!first && !isDemo()) {
    setTimeout(() => { syncOnce().catch(() => {}); }, 5000);
    setInterval(() => { syncOnce().catch(() => {}); }, 60000);
  }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(!cfgRead()); });
