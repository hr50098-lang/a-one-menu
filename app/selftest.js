// Self test: runs the program's own store and actions with no window, the way the till uses them.
const fs = require('fs');
const path = require('path');
const D = require('./db');
const C = require('./core');
const A = require('./api');

const file = path.join('/tmp', 'aone-selftest.db');
try { fs.unlinkSync(file); } catch (e) {}
try { fs.unlinkSync(file + '-wal'); } catch (e) {}
try { fs.unlinkSync(file + '-shm'); } catch (e) {}
D.open(file);

const ok = [];
const bad = [];
function check(name, cond, extra) { (cond ? ok : bad).push(name + (cond ? '' : ' → ' + JSON.stringify(extra))); }

// seed
D.db.prepare("INSERT INTO users (user, name, role, salt, hash, active, created) VALUES ('admin','المدير','admin','s1',? ,1,0)").run(C.hash('s1', '123456'));
D.db.prepare("INSERT INTO users (user, name, role, salt, hash, active, created) VALUES ('c9','كاشير تجربة','cashier','s2',?,1,0)").run(C.hash('s2', 'c9pass'));
D.set('MENU_JSON', JSON.stringify({ sections: [{ items: [
  { name: 'بيتزا صيامي', desc: 'ريد صوص خضار شرمب', price: 230 },
  { name: 'برجر كلاسك', desc: 'خضار صوص صيامي', price: 90, opts: [{ n: 'جبنة زيادة', p: 10 }] },
] }] }));
D.db.prepare("INSERT INTO places (place, fee) VALUES ('قنا', 25)").run();
D.db.prepare("INSERT INTO riders (name, phone, active, created) VALUES ('راكب تجربة','01000000000',1,0)").run();

const adm = A.login({ user: 'admin', pw: '123456' });
check('login admin', adm.ok && adm.role === 'admin', adm);
const c9 = A.login({ user: 'c9', pw: 'c9pass' });
check('login cashier', c9.ok, c9);
check('wrong password refused', A.login({ user: 'c9', pw: 'nope' }).ok === false, null);

const sh = A.shiftstart({ token: c9.token });
check('shift starts', sh.ok, sh);
check('shop opens with a shift', A.shopstate().open === true, A.shopstate());

// order with a dot-name (the shape the till used to send) must still price
const o1 = A.order({ token: c9.token, mode: 'pickup', name: 'عميل', phone: '01099998888', items: [{ name: 'بيتزا صيامي · ريد صوص خضار شرمب', qty: 2 }] });
check('order prices the dish the till names', o1.ok && o1.total === 460, o1);

// unknown dish refused
check('unknown dish refused', A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'حاجة مش في المنيو', qty: 1 }] }).error === 'item', null);

// option price is the server's
const o2 = A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'برجر كلاسك — خضار صوص صيامي', qty: 1, opts: [{ n: 'جبنة زيادة', p: 999 }] }] });
check('option priced by the server', o2.ok && o2.total === 100, o2);
check('unknown option refused', A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'برجر كلاسك — خضار صوص صيامي', qty: 1, opts: [{ n: 'حاجة' }] }] }).error === 'opt', null);

// coupon
A.cadd({ token: adm.token, code: 'T10', kind: 'percent', value: 10 });
const o3 = A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'بيتزا صيامي — ريد صوص خضار شرمب', qty: 1 }], coupon: 'T10' });
check('coupon takes 10% off the dish, not the fee', o3.ok && o3.total === 207, o3);

// delivery: fee, rider required, rider cash held
const o4 = A.order({ token: c9.token, mode: 'delivery', place: 'قنا', rider: 'راكب تجربة', name: 'توصيل', items: [{ name: 'بيتزا صيامي — ريد صوص خضار شرمب', qty: 1 }] });
check('delivery adds the place fee', o4.ok && o4.total === 255, o4);
const noRider = A.order({ token: c9.token, mode: 'delivery', place: 'قنا', items: [{ name: 'بيتزا صيامي — ريد صوص خضار شرمب', qty: 1 }] });
A.status({ token: c9.token, row: noRider.row, status: 'استلام' });
check('delivery without a rider cannot be taken', A.status({ token: c9.token, row: noRider.row, status: 'استلام' }).error === 'norider', null);

// kitchen ticket once
const k1 = A.kticket({ token: c9.token, row: o1.row });
const k2 = A.kticket({ token: c9.token, row: o1.row });
check('kitchen ticket fires once', k1.first === true && k2.first === false, { k1, k2 });

// pay: cash and wallet
check('pay cash', A.status({ token: c9.token, row: o1.row, status: 'سداد', pay: 'كاش' }).ok, null);
check('pay wallet', A.status({ token: c9.token, row: o4.row, status: 'سداد', pay: 'محفظة' }).ok, null);
check('pay second order', A.status({ token: c9.token, row: o2.row, status: 'سداد', pay: 'كاش' }).ok, null);
check('pay third order', A.status({ token: c9.token, row: o3.row, status: 'سداد', pay: 'كاش' }).ok, null);

// points: 460 + 207 + 100 cash, delivery on wallet, all on the same phone
const cust = A.cust({ token: c9.token, phone: '1099998888' });
check('points accrue on payment', cust.ok && cust.customer.points === Math.floor(460 / 10) && cust.customer.orders === 1, cust);

// duplicate client id returns the same order
const dup = A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'بيتزا صيامي — ريد صوص خضار شرمب', qty: 1 }], cid: 'x1' });
const dup2 = A.order({ token: c9.token, mode: 'pickup', items: [{ name: 'بيتزا صيامي — ريد صوص خضار شرمب', qty: 1 }], cid: 'x1' });
check('same client id is one order', dup2.dup === true && dup2.row === dup.row, { dup, dup2 });
A.status({ token: c9.token, row: dup.row, status: 'سداد', pay: 'كاش' });

// the delivery that was never taken is cancelled by the admin, so the shift can close
const cx = A.status({ token: adm.token, row: noRider.row, status: 'اتلغى' });
check('admin cancels the open delivery', cx.ok, cx);

// close: cash in the drawer vs the rider's money
const cl = A.shiftclose({ token: c9.token });
check('shift closes', cl.ok, cl);
check('close splits cash and the rider', cl.summary.cashTotal === 460 + 100 + 207 + 230 && cl.summary.riderHeld === 0, cl.summary);

// the delivery paid by wallet is not in the drawer
const st = A.settle({ token: adm.token, from: C.dayStart(C.dayStr(C.now())), to: C.now() + 86400000 });
const line = (st.cashiers || []).find(x => x.user === 'c9');
check('settle shows the day and the drawer apart', !!line && line.dayTotal === 1252 && line.tillExpected === 997, line);

// reports and menu engineering
const rep = A.report({ token: adm.token, from: C.dayStart(C.dayStr(C.now())), to: C.now() + 86400000 });
check('report totals reconcile', rep.ok && rep.summary.total === 1252, rep.summary);
const mg = A.menucost({ token: adm.token, name: 'بيتزا صيامي — ريد صوص خضار شرمب', cost: 60 });
const rep2 = A.report({ token: adm.token, from: C.dayStart(C.dayStr(C.now())), to: C.now() + 86400000 });
const dish = rep2.items.find(x => x.name.indexOf('شرمب') > 0);
check('menu engineering margin', mg.ok && dish.cost === 60 && dish.margin === 170 && dish.marginPct === 74, dish);
check('menu engineering share', dish.share > 0 && rep2.menu.count > 0, rep2.menu);

// cashier sees only his own orders
const lst = A.list({ token: c9.token });
check('cashier sees his own orders', lst.ok && lst.orders.length === 6, lst.orders.length);
check('cashier cannot delete', A.delete({ token: c9.token, row: o1.row }).error === 'auth', null);

// export / import round trip
const dump = { orders: D.db.prepare('SELECT * FROM orders').all(), closes: D.db.prepare('SELECT * FROM closes').all(), customers: D.db.prepare('SELECT * FROM customers').all() };
check('export has the orders', dump.orders.length === 6, dump.orders.length);
check('outbox carries what the Sheet needs', D.db.prepare('SELECT COUNT(*) c FROM outbox').get().c >= 5, null);

console.log('PASS ' + ok.length);
if (bad.length) { console.log('FAIL ' + bad.length); bad.forEach(x => console.log('  - ' + x)); process.exit(1); }
