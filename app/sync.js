// A-ONE program: pushing what happened on this machine up to the shop's Sheet, in order, once each.
// The Sheet is the inbox and the off-machine copy; this machine stays the source of truth.
const D = require('./db');

// deps: { cloud(action, body) -> Promise<{ok,row?,id?,dup?}>, cfg() -> config }
async function syncOnce(deps) {
  const cfg = deps.cfg() || {};
  const rows = D.db.prepare('SELECT * FROM outbox WHERE done = 0 ORDER BY id LIMIT 50').all();
  for (const r of rows) {
    const body = JSON.parse(r.body);
    // a status goes to the row the Sheet gave that order, never to our local row number
    if (body.cid && r.action !== 'order') {
      const o = D.db.prepare('SELECT sheet_row FROM orders WHERE cid = ?').get(body.cid);
      if (!o || !o.sheet_row) break;             // not on the Sheet yet: keep the order, try later
      body.row = o.sheet_row;
    }
    let res;
    try {
      res = await deps.cloud(r.action, body);
    } catch (e) {
      D.db.prepare('UPDATE outbox SET err = ? WHERE id = ?').run(String(e.message || e), r.id);
      break;                                      // keep the order of what goes up
    }
    if (res && res.ok === false) {
      D.db.prepare('UPDATE outbox SET err = ? WHERE id = ?').run(String(res.error || 'refused'), r.id);
      break;
    }
    D.db.prepare('UPDATE outbox SET done = 1 WHERE id = ?').run(r.id);
    if (r.action === 'order' && body.cid && res && res.row) {
      D.db.prepare('UPDATE orders SET sheet_row = ?, synced = 1 WHERE cid = ?').run(Number(res.row), body.cid);
    }
    if (r.action === 'shiftclose' && body.id) {
      D.db.prepare('UPDATE closes SET synced = 1 WHERE id = ?').run(String(body.id));
    }
  }
  return { ok: true, left: D.db.prepare('SELECT COUNT(*) c FROM outbox WHERE done = 0').get().c };
}

module.exports = { syncOnce };
