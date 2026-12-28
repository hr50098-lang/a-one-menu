// A-ONE program: actions. The dashboard calls these exactly as it calls the Sheet server.
const C = require('./core');
const D = C.D;

const A = {};

/* ---------- الدخول ---------- */
A.login = d => {
  const u = D.db.prepare('SELECT * FROM users WHERE user = ? AND active = 1').get(String(d.user || '').toLowerCase());
  if (!u || C.hash(u.salt, String(d.pw || '')) !== u.hash) return { ok: false, error: 'pw' };
  const tok = require('crypto').randomBytes(16).toString('hex') + '.' + u.user;
  D.db.prepare('INSERT INTO settings (k, v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').run('sess:' + tok, String(Date.now()));
  return { ok: true, token: tok, user: u.user, name: u.name, role: u.role };
};
A.logout = d => { D.db.prepare('DELETE FROM settings WHERE k = ?').run('sess:' + String(d.token || '')); return { ok: true }; };
A.whoami = d => { const w = C.user(d.token); return w ? { ok: true, who: w } : { ok: false, error: 'auth' }; };
A.users = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  return { ok: true, users: D.db.prepare('SELECT user, name, role, active FROM users').all().map(u => ({ user: u.user, name: u.name, role: u.role, active: !!u.active })) };
};

/* ---------- المحل والشيفت ---------- */
A.shopstate = () => ({ ok: true, ...C.shopState() });
A.shopset = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.set('SHOP_CLOSED', String(d.closed) === '1' ? '1' : '');
  return { ok: true, ...C.shopState() };
};
A.shift = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  const sh = C.openShift(w.user);
  if (!sh) return { ok: true, open: false };
  const v = D.db.prepare('SELECT COUNT(*) c, COALESCE(SUM(total),0) t FROM orders WHERE ts >= ? AND cashier = ? AND deleted = 0 AND status <> ?').get(sh.start, w.user, 'اتلغى');
  return { ok: true, open: true, start: sh.start, summary: { count: v.c, total: v.t } };
};
A.shiftstart = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  const sh = C.openShift(w.user);
  if (sh) return { ok: true, already: true, start: sh.start };
  const r = D.db.prepare('INSERT INTO shifts (user, start) VALUES (?,?)').run(w.user, C.now());
  return { ok: true, start: C.now(), id: r.lastInsertRowid };
};

function closeSummary(user, from, to) {
  const rows = D.db.prepare('SELECT * FROM orders WHERE ts >= ? AND ts < ? AND cashier = ? AND deleted = 0').all(from, to, user);
  const live = rows.filter(o => !C.isCancel(o.status));
  const canc = rows.filter(o => C.isCancel(o.status));
  const byType = { 'صالة': { n: 0, t: 0 }, 'تيك أواي': { n: 0, t: 0 }, 'دليفري': { n: 0, t: 0 } };
  let total = 0, cash = 0, rider = 0;
  live.forEach(o => {
    total += o.total;
    if (!byType[o.type]) byType[o.type] = { n: 0, t: 0 };
    byType[o.type].n++; byType[o.type].t += o.total;
    if ((o.pay || 'كاش') === 'كاش') { cash += o.total; if (o.type === 'دليفري' && o.rider) rider += o.total; }
  });
  return { count: live.length, total, byType, cashTotal: cash, riderHeld: rider, tillTotal: cash - rider,
    cancelledCount: canc.length, cancelledTotal: canc.reduce((s, o) => s + o.total, 0) };
}

A.shiftclose = d => {
  const w = C.admin(d) || C.user(d.token);
  if (!w) return { ok: false, error: 'auth' };
  const target = String(d.user || w.user);
  if (w.role !== 'admin' && target !== w.user) return { ok: false, error: 'auth' };
  const sh = C.openShift(target);
  if (!sh) return { ok: false, error: 'noshift' };
  const pending = D.db.prepare('SELECT COUNT(*) c FROM orders WHERE ts >= ? AND cashier = ? AND deleted = 0 AND status = ?').get(sh.start, target, 'استلام');
  if (pending.c) return { ok: false, error: 'open', count: pending.c };
  const s = closeSummary(target, sh.start, C.now());
  const id = 'C' + (D.db.prepare('SELECT COUNT(*) c FROM closes').get().c + 1);
  D.db.prepare(`INSERT INTO closes (id, cashier, from_ts, to_ts, count, total, cancelled_count, cancelled_total, status, created, by, location)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, target, sh.start, C.now(), s.count, s.total, s.cancelledCount, s.cancelledTotal, 'pending', C.now(), w.user, D.get('LOCATION', 'الفرع'));
  D.db.prepare('UPDATE shifts SET end = ?, close_id = ? WHERE id = ?').run(C.now(), id, sh.id);
  if (s.tillTotal) {
    const from = C.treaFor(target, target, 'cashier'), to = C.treaFor('admin', 'خزنة الأدمن', 'admin');
    D.db.prepare('UPDATE treasuries SET amount = amount - ? WHERE id = ?').run(s.tillTotal, from.id);
    D.db.prepare('UPDATE treasuries SET amount = amount + ? WHERE id = ?').run(s.tillTotal, to.id);
    C.move('close', id, target, s.tillTotal, 'ترحيل شيفت', w.user);
  }
  C.outbox('shiftclose', { user: target });
  return { ok: true, id, summary: s };
};

A.closes = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  return { ok: true, closes: D.db.prepare('SELECT * FROM closes ORDER BY created DESC').all() };
};

/* ---------- الأوردرات ---------- */
A.order = d => {
  const w = C.user(d.token);
  const st = C.shopState();
  if (!st.open) return { ok: false, error: 'closed' };
  // كل أوردر له معرّف من الجهاز، وده اللي بيربطه بسطره في الشيت وقت المزامنة
  const cid = String(d.cid || '').trim() || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  if (d.cid) {
    const ex = D.db.prepare('SELECT row, id, total FROM orders WHERE cid = ?').get(cid);
    if (ex) return { ok: true, dup: true, id: ex.id, row: ex.row, total: ex.total };
  }
  const pr = C.priceItems(d.items);
  if (!pr.ok) return pr;
  const type = C.TYPES[d.mode] || 'صالة';
  let place = '', fee = 0;
  if (d.mode === 'delivery' && d.place) {
    const p = D.db.prepare('SELECT * FROM places WHERE place = ?').get(String(d.place));
    if (p) { place = p.place; fee = p.fee; }
  }
  let rider = '';
  if (d.mode === 'delivery' && d.rider) {
    rider = String(d.rider).trim();
    const r = D.db.prepare('SELECT * FROM riders WHERE name = ? AND active = 1').get(rider);
    if (!r) return { ok: false, error: 'rider' };
  }
  let cpn = '', cdisc = 0;
  if (d.coupon) {
    const c = D.db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(String(d.coupon).toUpperCase());
    if (!c) return { ok: false, error: 'coupon' };
    const today = C.dayStr(C.now());
    if ((c.from_day && today < c.from_day) || (c.to_day && today > c.to_day)) return { ok: false, error: 'coupon' };
    if (c.lim && c.used >= c.lim) return { ok: false, error: 'coupon' };
    cdisc = c.kind === 'fixed' ? Math.min(c.value, pr.sum) : Math.round(pr.sum * c.value) / 100;
    cpn = c.code;
    D.db.prepare('UPDATE coupons SET used = used + 1 WHERE code = ?').run(cpn);
  }
  const total = pr.sum + fee - cdisc;
  const cashier = w ? w.user : (C.onShiftList()[0] || {}).user || '';
  const nextId = '#' + (D.db.prepare('SELECT COUNT(*) c FROM orders').get().c + 1);
  const r = D.db.prepare(`INSERT INTO orders (ts, id, type, tbl, name, phone, address, items, total, note, status, cashier, place, fee, coupon, discount, rider, location)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(C.now(), nextId, type, String(d.table || ''), String(d.name || ''), String(d.phone || ''),
    String(d.address || ''), C.itemsText(pr.items), total, String(d.note || ''), cashier ? 'استلام' : 'جديد',
    cashier, place, fee, cpn, cdisc, rider, D.get('LOCATION', 'الفرع'));
  const row = r.lastInsertRowid;
  D.db.prepare('UPDATE orders SET cid = ? WHERE row = ?').run(cid, row);
  C.outbox('order', { ...d, cid, id: nextId });
  const ct = Number(d.clientTotal) || 0;
  return { ok: true, id: nextId, row, total, coupon: cpn, discount: cdisc, mismatch: (ct && Math.abs(ct - total) >= 1) ? ct : 0 };
};

A.list = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  const today = C.dayStart(C.dayStr(C.now()));
  let rows = D.db.prepare('SELECT * FROM orders WHERE deleted = 0 AND ts >= ? ORDER BY row DESC').all(today);
  if (w.role !== 'admin') rows = rows.filter(o => String(o.cashier) === w.user);
  return { ok: true, orders: rows.map(o => ({
    row: o.row, id: o.id, time: new Date(o.ts).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    type: o.type, table: o.tbl, name: o.name, phone: o.phone, address: o.address, items: o.items,
    total: o.total, status: o.status, cashier: o.cashier, pay: o.pay, place: o.place, fee: o.fee,
    coupon: o.coupon, discount: o.discount, rider: o.rider, location: o.location, note: o.note,
  })) };
};

A.status = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  const o = D.db.prepare('SELECT * FROM orders WHERE row = ? AND deleted = 0').get(Number(d.row));
  if (!o) return { ok: false, error: 'none' };
  if (w.role !== 'admin' && String(o.cashier) !== w.user) return { ok: false, error: 'own' };
  const st = String(d.status || '');
  if (C.isCancel(st) && w.role !== 'admin') return { ok: false, error: 'admin' };
  if (st === 'استلام' && o.type === 'دليفري' && !String(o.rider || '').trim()) return { ok: false, error: 'norider' };
  if (st === 'سداد') {
    const pay = ['كاش', 'انستاباي', 'فيزا', 'محفظة'].includes(d.pay) ? d.pay : 'كاش';
    D.db.prepare('UPDATE orders SET status = ?, pay = ? WHERE row = ?').run('سداد', pay, o.row);
    if (o.phone) {
      const k = D.phoneKey(o.phone);
      const rate = Number(D.get('CUST_RATE', '10')) || 10;
      const pts = Math.floor(o.total / rate);
      const c = D.db.prepare('SELECT * FROM customers WHERE phone = ?').get(k);
      if (c) D.db.prepare('UPDATE customers SET points = points + ?, spent = spent + ?, orders = orders + 1, last = ? WHERE phone = ?').run(pts, o.total, new Date().toISOString(), k);
      else D.db.prepare('INSERT INTO customers (phone, name, points, spent, orders, last) VALUES (?,?,?,?,?,?)').run(k, o.name || '', pts, o.total, 1, new Date().toISOString());
    }
    C.outbox('status', { cid: o.cid, row: o.row, status: 'سداد', pay });
    return { ok: true, pay };
  }
  if (C.isCancel(st)) {
    D.db.prepare('UPDATE orders SET status = ?, cancelled_at = ? WHERE row = ?').run(st, new Date().toLocaleString('ar-EG'), o.row);
    C.outbox('status', { cid: o.cid, row: o.row, status: st });
    return { ok: true };
  }
  D.db.prepare('UPDATE orders SET status = ? WHERE row = ?').run(st, o.row);
  C.outbox('status', { cid: o.cid, row: o.row, status: st });
  return { ok: true };
};

A.delete = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('UPDATE orders SET deleted = 1 WHERE row = ?').run(Number(d.row));
  return { ok: true };
};

A.kticket = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  let o = d.row ? D.db.prepare('SELECT * FROM orders WHERE row = ?').get(Number(d.row)) : null;
  if (!o && d.id) o = D.db.prepare('SELECT * FROM orders WHERE id = ?').get(String(d.id));
  if (!o) return { ok: false, error: 'none' };
  if (o.kticket_at) return { ok: true, first: false };
  D.db.prepare('UPDATE orders SET kticket_at = ? WHERE row = ?').run(C.now(), o.row);
  return { ok: true, first: true, order: { id: o.id, type: o.type, table: o.tbl, name: o.name, items: o.items, note: o.note,
    time: new Date(o.ts).toTimeString().slice(0, 5) } };
};

/* ---------- الخزن والترحيل ---------- */
A.treasury = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const t = {};
  D.db.prepare('SELECT * FROM treasuries').all().forEach(x => { t[x.id] = { id: x.id, name: x.name, owner: x.owner, kind: x.kind, amount: x.amount }; });
  return { ok: true, treasuries: t, entries: D.db.prepare('SELECT * FROM movements ORDER BY id DESC LIMIT 300').all() };
};

A.settle = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const from = Number(d.from || 0), to = Number(d.to || 0);
  if (!from || !to) return { ok: false, error: 'range' };
  const users = D.db.prepare("SELECT * FROM users WHERE role = 'cashier' AND active = 1").all();
  const out = users.map(u => {
    const s = closeSummary(u.user, from, to);
    const cl = D.db.prepare('SELECT * FROM closes WHERE cashier = ? AND from_ts >= ? AND from_ts < ?').all(u.user, from, to);
    // what actually moved out of that till: the close movements, not the day's takings
    const moved = D.db.prepare("SELECT COALESCE(SUM(amount),0) t FROM movements WHERE kind = 'close' AND cashier = ? AND ts >= ? AND ts < ?").get(u.user, from, to).t;
    return { user: u.user, name: u.name, count: s.count, dayTotal: s.total, cashTotal: s.cashTotal, riderHeld: s.riderHeld,
      tillExpected: s.tillTotal, cancelled: s.cancelledCount, cancelledTotal: s.cancelledTotal,
      byPay: { 'كاش': s.cashTotal }, closes: cl.map(c => ({ id: c.id, total: c.total, status: c.status })), transferred: moved };
  });
  return { ok: true, from, to, cashiers: out };
};

/* ---------- التقارير ---------- */
A.report = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const from = Number(d.from || 0), to = Number(d.to || 0);
  if (!from || !to) return { ok: false, error: 'range' };
  const all = D.db.prepare('SELECT * FROM orders WHERE ts >= ? AND ts < ? AND deleted = 0').all(from, to);
  const live = all.filter(o => !C.isCancel(o.status));
  const canc = all.filter(o => C.isCancel(o.status));
  const costs = (() => { try { return JSON.parse(D.get('MENU_COSTS', '{}')); } catch (e) { return {}; } })();
  const P = C.prices();
  const byItem = {};
  let total = 0, fees = 0, disc = 0;
  const byType = { 'صالة': { n: 0, t: 0 }, 'تيك أواي': { n: 0, t: 0 }, 'دليفري': { n: 0, t: 0 } };
  const byCashier = {};
  live.forEach(o => {
    total += o.total; fees += o.fee || 0; disc += o.discount || 0;
    if (!byType[o.type]) byType[o.type] = { n: 0, t: 0 };
    byType[o.type].n++; byType[o.type].t += o.total;
    if (!byCashier[o.cashier]) byCashier[o.cashier] = { user: o.cashier, n: 0, t: 0 };
    byCashier[o.cashier].n++; byCashier[o.cashier].t += o.total;
    String(o.items || '').split('|').forEach(part => {
      const m = part.match(/(\d+)\s*×\s*(.+?)\s*=\s*(\d+)/);
      if (!m) return;
      const nm = D.itemKey(m[2].trim().replace(/\s*\([^)]*\)\s*$/, '')), q = Number(m[1]) || 0, v = Number(m[3]) || 0;
      if (!byItem[nm]) byItem[nm] = { name: nm, qty: 0, value: 0 };
      byItem[nm].qty += q; byItem[nm].value += v;
    });
  });
  const items = Object.values(byItem).map(x => {
    const price = Number(P[x.name]) || 0, cost = Number(costs[x.name]) || 0;
    return { ...x, price, cost, margin: cost ? price - cost : 0, profit: cost ? (price - cost) * x.qty : 0 };
  }).sort((a, b) => b.value - a.value);
  const totalQty = items.reduce((s, x) => s + x.qty, 0);
  const totalVal = items.reduce((s, x) => s + x.value, 0);
  const avgQty = items.length ? totalQty / items.length : 0;
  let anyCost = false, slow = 0;
  items.forEach(x => {
    x.share = totalVal ? Math.round((x.value / totalVal) * 1000) / 10 : 0;
    x.flag = x.qty >= avgQty * 0.7 ? 'سريع' : 'بطيء';
    if (x.flag === 'بطيء') slow++;
    if (x.cost) { anyCost = true; x.marginPct = x.price ? Math.round(((x.price - x.cost) / x.price) * 100) : 0; }
  });
  return { ok: true, from, to,
    summary: { count: live.length, total, byType, feesTotal: fees, discountsTotal: disc, itemsTotal: total - fees + disc,
      cancelledCount: canc.length, cancelledTotal: canc.reduce((s, o) => s + o.total, 0), returnsTotal: 0, net: total },
    items, itemsByQty: items.slice().sort((a, b) => b.qty - a.qty),
    cashiers: Object.values(byCashier).sort((a, b) => b.t - a.t),
    menu: { totalQty, avgQty: Math.round(avgQty * 10) / 10, anyCost, slow, count: items.length } };
};

A.menucost = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const name = String(d.name || '').trim();
  if (!name) return { ok: false, error: 'name' };
  const costs = (() => { try { return JSON.parse(D.get('MENU_COSTS', '{}')); } catch (e) { return {}; } })();
  const c = Number(d.cost) || 0;
  if (c < 0) return { ok: false, error: 'cost' };
  if (c === 0) delete costs[name]; else costs[name] = c;
  D.set('MENU_COSTS', JSON.stringify(costs));
  return { ok: true, name, cost: c };
};

/* ---------- العملاء والكوبونات والركاب والأماكن ---------- */
A.cust = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  const k = D.phoneKey(d.phone);
  if (!k) return { ok: false, error: 'phone' };
  const c = D.db.prepare('SELECT * FROM customers WHERE phone = ?').get(k);
  if (!c) return { ok: false, error: 'none' };
  return { ok: true, customer: c, rate: Number(D.get('CUST_RATE', '10')) || 10 };
};
A.custlist = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  return { ok: true, customers: D.db.prepare('SELECT * FROM customers ORDER BY spent DESC').all(), rate: Number(D.get('CUST_RATE', '10')) || 10 };
};
A.custdel = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('DELETE FROM customers WHERE phone = ?').run(D.phoneKey(d.phone));
  return { ok: true };
};
A.clist = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  return { ok: true, coupons: D.db.prepare('SELECT * FROM coupons').all() };
};
A.cadd = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const code = String(d.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9\-]{2,20}$/.test(code)) return { ok: false, error: 'code' };
  if (D.db.prepare('SELECT code FROM coupons WHERE code = ?').get(code)) return { ok: false, error: 'dup' };
  D.db.prepare('INSERT INTO coupons (code, kind, value, from_day, to_day, lim, used, active, created) VALUES (?,?,?,?,?,?,0,1,?)')
    .run(code, String(d.kind) === 'fixed' ? 'fixed' : 'percent', Number(d.value) || 0, String(d.from || ''), String(d.to || ''), Number(d.limit) || 0, C.now());
  return { ok: true, code };
};
A.ccdel = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('DELETE FROM coupons WHERE code = ?').run(String(d.code || '').toUpperCase());
  return { ok: true };
};
A.cstop = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('UPDATE coupons SET active = ? WHERE code = ?').run(d.on ? 1 : 0, String(d.code || '').toUpperCase());
  return { ok: true };
};
A.rlist = d => {
  const w = C.user(d.token); if (!w) return { ok: false, error: 'auth' };
  return { ok: true, riders: D.db.prepare('SELECT * FROM riders WHERE active = 1').all() };
};
A.radd = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  const name = String(d.name || '').trim();
  if (name.length < 2) return { ok: false, error: 'name' };
  if (D.db.prepare('SELECT name FROM riders WHERE name = ?').get(name)) return { ok: false, error: 'dup' };
  D.db.prepare('INSERT INTO riders (name, phone, active, created) VALUES (?,?,1,?)').run(name, String(d.phone || ''), C.now());
  return { ok: true, name };
};
A.rdel = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('UPDATE riders SET active = 0 WHERE name = ?').run(String(d.name || ''));
  return { ok: true };
};
A.places = () => ({ ok: true, places: D.db.prepare('SELECT * FROM places').all() });
A.padd = d => {
  if (!C.admin(d)) return { ok: false, error: 'auth' };
  D.db.prepare('INSERT INTO places (place, fee) VALUES (?,?) ON CONFLICT(place) DO UPDATE SET fee = excluded.fee').run(String(d.place || ''), Number(d.fee) || 0);
  return { ok: true };
};


/* ---------- نسخة العرض: كل حاجة محلية، ومفيش مزامنة، وزرار واحد يرجّعها فاضية ---------- */
A.demoReset = d => {
  const tx = D.db.transaction(() => {
    D.db.prepare('DELETE FROM orders').run();
    D.db.prepare('DELETE FROM shifts').run();
    D.db.prepare('DELETE FROM closes').run();
    D.db.prepare('DELETE FROM movements').run();
    D.db.prepare('DELETE FROM customers').run();
    D.db.prepare('DELETE FROM coupons').run();
    D.db.prepare('DELETE FROM outbox').run();
    D.db.prepare("UPDATE treasuries SET amount = 0").run();
    D.db.prepare("DELETE FROM settings WHERE k LIKE 'sess:%'").run();
  });
  tx();
  return { ok: true, orders: 0 };
};
A.demoseed = d => {
  const fs = require('fs'), path = require('path');
  if (!D.get('MENU_JSON', '')) {
    try {
      const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'demo-menu.json'), 'utf8'));
      D.set('MENU_JSON', JSON.stringify(m));
    } catch (e) { return { ok: false, error: 'menu' }; }
  }
  if (!D.db.prepare('SELECT place FROM places LIMIT 1').get()) {
    D.db.prepare("INSERT INTO places (place, fee) VALUES ('قنا', 25)").run();
    D.db.prepare("INSERT INTO places (place, fee) VALUES ('المعادي', 15)").run();
  }
  return { ok: true };
};

module.exports = A;
