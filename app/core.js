// A-ONE program: the same actions the dashboard calls, answered from SQLite on this machine.
const crypto = require('crypto');
const D = require('./db');

const CANCEL = ['اتلغى', 'ملغي', 'cancel'];
const isCancel = s => CANCEL.includes(String(s));
const TYPES = { dine: 'صالة', pickup: 'تيك أواي', delivery: 'دليفري' };
const now = () => Date.now();
const dayStr = t => { const d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
const dayStart = s => new Date(s + 'T00:00:00').getTime();
const hash = (salt, pw) => crypto.createHash('sha256').update(salt + '|' + pw).digest('hex');

function menu() {
  try { return JSON.parse(D.get('MENU_JSON', '{"sections":[]}')); } catch (e) { return { sections: [] }; }
}

function prices() {
  const map = {};
  (menu().sections || []).forEach(s => (s.items || []).forEach(it => {
    map[D.itemKey(String(it.name || '') + (it.desc ? ' — ' + it.desc : ''))] = Number(it.price) || 0;
  }));
  return map;
}

function optsMap() {
  const map = {};
  (menu().sections || []).forEach(s => (s.items || []).forEach(it => {
    if (it.opts && it.opts.length) map[D.itemKey(String(it.name || '') + (it.desc ? ' — ' + it.desc : ''))] = it.opts;
  }));
  return map;
}

function priceItems(items) {
  const P = prices(), O = optsMap();
  const out = [];
  let sum = 0;
  const bad = [], badOpt = [];
  (items || []).forEach(i => {
    const nm = D.itemKey(i.name);
    const q = Math.floor(Number(i.qty) || 0);
    if (q <= 0) return;
    if (!(nm in P)) { bad.push(i.name); return; }
    const base = P[nm];
    let add = 0, ok = true;
    const chosen = [];
    (i.opts || []).forEach(o => {
      const want = String(o && o.n ? o.n : o);
      const hit = (O[nm] || []).find(x => String(x.n) === want);
      if (!hit) { ok = false; return; }
      chosen.push({ n: hit.n, p: Number(hit.p) || 0 });
      add += Number(hit.p) || 0;
    });
    if (!ok) { badOpt.push(i.name); return; }
    out.push({ name: nm, qty: q, base, price: base + add, opts: chosen });
    sum += q * (base + add);
  });
  if (bad.length) return { ok: false, error: 'item', items: bad };
  if (badOpt.length) return { ok: false, error: 'opt', items: badOpt };
  if (!out.length) return { ok: false, error: 'item', items: [] };
  return { ok: true, items: out, sum };
}

const itemsText = list => list.map(x => x.qty + '× ' + x.name + (x.opts && x.opts.length ? ' (' + x.opts.map(o => o.n + ' +' + o.p).join('، ') + ')' : '') + ' = ' + (x.qty * x.price)).join(' | ');

function openShift(user) {
  return D.db.prepare('SELECT * FROM shifts WHERE user = ? AND end = 0 ORDER BY start DESC LIMIT 1').get(user);
}

function onShiftList() {
  return D.db.prepare('SELECT * FROM shifts WHERE end = 0').all();
}

function shopState() {
  const manual = D.get('SHOP_CLOSED', '') === '1';
  const on = onShiftList();
  return { open: !manual && on.length > 0, manual: manual ? 'closed' : 'auto', onShift: on.length };
}

function user(tok) {
  if (!tok) return null;
  const parts = String(tok).split('.');
  const uname = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const sess = D.db.prepare('SELECT v FROM settings WHERE k = ?').get('sess:' + tok);
  if (!sess) return null;
  const u = D.db.prepare('SELECT * FROM users WHERE user = ? AND active = 1').get(uname);
  return u ? { user: u.user, name: u.name, role: u.role } : null;
}

function admin(d) {
  const w = user(d.token);
  return w && w.role === 'admin' ? w : null;
}

function treaFor(owner, name, kind) {
  let t = D.db.prepare('SELECT * FROM treasuries WHERE owner = ?').get(String(owner));
  if (t) return t;
  const id = 'T' + (D.db.prepare('SELECT COUNT(*) c FROM treasuries').get().c + 1);
  D.db.prepare('INSERT INTO treasuries (id, name, owner, kind, amount) VALUES (?,?,?,?,0)').run(id, name, String(owner), kind);
  return D.db.prepare('SELECT * FROM treasuries WHERE id = ?').get(id);
}

function move(kind, ref, cashier, amount, note, by) {
  D.db.prepare('INSERT INTO movements (ts, kind, ref, cashier, amount, note, by) VALUES (?,?,?,?,?,?,?)')
    .run(now(), kind, String(ref || ''), String(cashier || ''), Number(amount) || 0, String(note || ''), String(by || ''));
}

function outbox(action, body) {
  D.db.prepare('INSERT INTO outbox (ts, action, body) VALUES (?,?,?)').run(now(), action, JSON.stringify(body));
}

module.exports = {
  D, menu, prices, priceItems, itemsText, shopState, user, admin, treaFor, move, outbox,
  now, dayStr, dayStart, hash, openShift, onShiftList, isCancel, TYPES, optsMap,
};
