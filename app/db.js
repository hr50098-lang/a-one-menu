// A-ONE program: the working store. SQLite on the machine; the Google Sheet is the inbox and the off-machine copy.
const Database = require('better-sqlite3');
const path = require('path');

let db = null;

function open(file) {
  db = new Database(file || path.join(process.cwd(), 'aone.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    row INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL,
    id TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'صالة',
    tbl TEXT DEFAULT '',
    name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    address TEXT DEFAULT '',
    items TEXT DEFAULT '',
    total REAL NOT NULL DEFAULT 0,
    note TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'استلام',
    deleted INTEGER NOT NULL DEFAULT 0,
    cancelled_at TEXT DEFAULT '',
    cashier TEXT DEFAULT '',
    place TEXT DEFAULT '',
    fee REAL NOT NULL DEFAULT 0,
    coupon TEXT DEFAULT '',
    discount REAL NOT NULL DEFAULT 0,
    kticket_at INTEGER DEFAULT 0,
    rider TEXT DEFAULT '',
    pay TEXT DEFAULT 'كاش',
    cid TEXT DEFAULT '',
    location TEXT DEFAULT '',
    synced INTEGER NOT NULL DEFAULT 0
  );
  CREATE UNIQUE INDEX IF NOT EXISTS orders_cid ON orders(cid) WHERE cid <> '';
  CREATE INDEX IF NOT EXISTS orders_ts ON orders(ts);

  CREATE TABLE IF NOT EXISTS users (
    user TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'cashier',
    salt TEXT DEFAULT '',
    hash TEXT DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user TEXT NOT NULL,
    start INTEGER NOT NULL,
    end INTEGER DEFAULT 0,
    close_id TEXT DEFAULT '',
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS closes (
    id TEXT PRIMARY KEY,
    cashier TEXT NOT NULL,
    from_ts INTEGER NOT NULL,
    to_ts INTEGER NOT NULL,
    count INTEGER DEFAULT 0,
    total REAL DEFAULT 0,
    cancelled_count INTEGER DEFAULT 0,
    cancelled_total REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    created INTEGER DEFAULT 0,
    by TEXT DEFAULT '',
    location TEXT DEFAULT '',
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS treasuries (
    id TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    owner TEXT DEFAULT '',
    kind TEXT DEFAULT 'cashier',
    amount REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL,
    kind TEXT NOT NULL,
    ref TEXT DEFAULT '',
    cashier TEXT DEFAULT '',
    amount REAL NOT NULL DEFAULT 0,
    note TEXT DEFAULT '',
    by TEXT DEFAULT '',
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS customers (
    phone TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    points REAL NOT NULL DEFAULT 0,
    spent REAL NOT NULL DEFAULT 0,
    orders INTEGER NOT NULL DEFAULT 0,
    last TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'percent',
    value REAL NOT NULL DEFAULT 0,
    from_day TEXT DEFAULT '',
    to_day TEXT DEFAULT '',
    lim INTEGER DEFAULT 0,
    used INTEGER DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS riders (
    name TEXT PRIMARY KEY,
    phone TEXT DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS places (
    place TEXT PRIMARY KEY,
    fee REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS settings (
    k TEXT PRIMARY KEY,
    v TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL,
    action TEXT NOT NULL,
    body TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    err TEXT DEFAULT ''
  );
  `);
  return db;
}

function get(k, dflt) {
  const r = db.prepare('SELECT v FROM settings WHERE k = ?').get(k);
  return r ? r.v : (dflt === undefined ? '' : dflt);
}

function set(k, v) {
  db.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').run(k, String(v));
}

// the phone is the same customer with or without the leading zero
function phoneKey(v) {
  const d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
  return d.length > 10 ? d.slice(-10) : d.replace(/^0+/, '');
}

// the dish name is the same whether the separator is a dash or a dot
function itemKey(s) {
  return String(s == null ? '' : s).replace(/\s*[—–·]\s*/g, ' — ').replace(/\s+/g, ' ').trim();
}

module.exports = { open, get, set, phoneKey, itemKey, get db() { return db; } };
