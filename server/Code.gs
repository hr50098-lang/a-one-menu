/** A-ONE orders: public order intake + dashboard API. */
var DASH_KEY = 'bLzMPakuWOEwiW0pdJLEJGuBUhK6';
var SHEET_NAME = 'A-ONE Orders';

function ss_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create(SHEET_NAME);
  var sh = ss.getSheets()[0];
  sh.setName('orders');
  sh.appendRow(['time','id','type','table','name','phone','address','items','total','note','status','deleted','cancelledAt','cashier','place','fee','refunds']);
  sh.setFrozenRows(1);
  p.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sh_() { return ss_().getSheetByName('orders'); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.dl) {
    if (!checkToken_(p.dl)) return HtmlService.createHtmlOutput(expiredPage_());
    return HtmlService.createHtmlOutput(dlPage_());
  }
  if (p.action === 'list') {
    if (p.key !== DASH_KEY) return json_({ ok: false, error: 'auth' });
    return json_({ ok: true, orders: list_() });
  }
  return json_({ ok: true, service: 'aone-orders' });
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var a = d.action || 'order';
    if (a === 'putblob') return json_(putblob_(d));
    if (a === 'getblob') return json_(getblob_(d));
    if (a === 'setprop') return json_(setprop_(d));
    if (a === 'ghput') return json_(ghput_(d));
    try { if (AUDIT_ACTIONS[a]) { var aw = requireAdmin_(d); if (aw) audit_(aw, a, d); } } catch (e0) {}
    if (a === 'order') return json_(addOrder_(d));
    if (a === 'shopstate') return json_(shopStateOut_());
    if (a === 'menuset') return json_(menuset_(d));
    if (a === 'menutest') return json_(menutest_(d));
    if (a === 'auditlist') return json_(auditList_(d));
    if (a === 'setpw') return json_(setPw_(d));
    if (a === 'login') return json_(login_(d));
    if (a === 'logout') return json_(logout_(d));
    if (a === 'whoami') return json_({ ok: true, who: who_(d.token) });
    if (a === 'names') {
      if (!requireAdmin_(d)) return json_({ ok: false, error: 'auth' });
      var vv = users_().getDataRange().getValues(), outn = [];
      for (var i2 = 1; i2 < vv.length; i2++) {
        if (String(vv[i2][5]) === 'x') continue;
        if (String(vv[i2][2]) !== 'cashier') continue;
        outn.push({ user: vv[i2][0], name: vv[i2][1] });
      }
      return json_({ ok: true, cashiers: outn });
    }
    // token-based actions (accounts, shifts, treasuries) do not need the dashboard key
    if (a === 'users') return json_(listUsers_(d));
    if (a === 'tlist') return json_(tlist_(d));
    if (a === 'tadd') return json_(tadd_(d));
    if (a === 'tedit') return json_(tedit_(d));
    if (a === 'tdel') return json_(tdel_(d));
    if (a === 'mypw') return json_(mypw_(d));
    if (a === 'usersave') return json_(saveUser_(d));
    if (a === 'shift') return json_(shiftInfo_(d));
    if (a === 'shiftstart') return json_(startShift_(d));
    if (a === 'shiftclose') return json_(closeShift_(d));
    if (a === 'closes') return json_(closesList_(d));
    if (a === 'closeorders') return json_(closeOrders_(d));
    if (a === 'cdel') return json_(cdel_(d));
    if (a === 'refund') return json_(refund_(d));
    if (a === 'backup') return json_(backupNow_(d));
    if (a === 'backuplist') return json_(backupList_(d));
    if (a === 'backupcheck') return json_(backupCheck_(d));
    if (a === 'mkt') return json_(makeTrigger_(d));
    if (a === 'wipe') return json_(wipe_(d));
    if (a === 'approve') return json_(approveClose_(d));
    if (a === 'treasury') return json_(treasury_(d));
    if (a === 'places') return json_({ ok: true, places: placesList_() });
    if (a === 'padd') return json_(padd_(d));
    if (a === 'pedit') return json_(pedit_(d));
    if (a === 'pdel') return json_(pdel_(d));
    if (a === 'shopset') return json_(shopSet_(d));
    if (a === 'mycash') return json_(cashierTreasury_(d));
    if (a === 'transfer') return json_(transfer_(d));
    if (a === 'settle') return json_(settle_(d));
    if (a === 'settlepay') return json_(settlePay_(d));
    if (a === 'report') return json_(report_(d));
    if (a === 'clist') return json_(clist_(d));
    if (a === 'cadd') return json_(cadd_(d));
    if (a === 'cstop') return json_(cstop_(d));
    if (a === 'ccheck') return json_(ccheck_(d));
    if (a === 'kticket') return json_(kticket_(d));
    if (a === 'tmap') return json_(tmap_(d));
    if (a === 'tcount') return json_(tcount_(d));
    if (a === 'tmove') return json_(tmove_(d));
    if (a === 'tmerge') return json_(tmerge_(d));
    if (a === 'rlist') return json_(rlist_(d));
    if (a === 'radd') return json_(radd_(d));
    if (a === 'rstop') return json_(rstop_(d));
    if (a === 'rdel') return json_(rdel_(d));
    if (a === 'riderpay') return json_(riderPay_(d));
    if (a === 'cust') return json_(cust_(d));
    if (a === 'custlist') return json_(custList_(d));
    if (a === 'custdel') return json_(custDel_(d));
    if (a === 'custadj') return json_(custAdj_(d));
    if (a === 'custrate') return json_(custRate_(d));
    if (a === 'menucost') return json_(menuCost_(d));
    if (a === 'ccdel') return json_(couponDel_(d));
    if (a === 'fixtreas') return json_(fixTreas_(d));
    if (a === 'voucher') return json_(voucher_(d));
    if (a === 'reverse') return json_(reverse_(d));
    if (a === 'stats') return json_(stats_(d));
    if (!(d.key === DASH_KEY || who_(d.token))) return json_({ ok: false, error: 'auth' });
    if (a === 'list') return json_({ ok: true, orders: scopedList_(d) });
    if (a === 'status') return json_(setStatus_(d));
    if (a === 'delete') {
      var wd = who_(d.token);
      if (wd && wd.role !== 'admin') return json_({ ok: false, error: 'admin' });
      return json_(del_(d));
    }
    if (a === 'putapk') return json_(putApk_(d));
    if (a === 'initpw') return json_(initPw_(d));
    if (a === 'dbg') {
      var sh = sh_(); var v = sh.getDataRange().getValues();
      return json_({ ok: true, rows: v.slice(-4).map(function (r, i) { return { r: v.length - 4 + i + 1, t: String(r[0]), tt: (r[0] instanceof Date), id: r[1], status: r[10], del: r[11] }; }) });
    }
    if (a === 'mktoken') return json_(mkToken_(d));
    if (a === 'reset') {
      if (!requireAdmin_(d)) return json_({ ok: false, error: 'auth' });
      ['users','closes','treasuries','movements'].forEach(function (nm) {
        var sh = ss_().getSheetByName(nm);
        if (sh && sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
      });
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'unknown' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function itemsText_(items) {
  return (items || []).map(function (i) {
    var op = (i.opts && i.opts.length) ? ' (' + i.opts.map(function (o) { return o.n; }).join(', ') + ')' : '';
    return i.qty + '× ' + i.name + op + ' = ' + (i.qty * i.price);
  }).join(' | ');
}

function menuPrices_() {
  var p0 = PropertiesService.getScriptProperties();
  var stored = p0.getProperty('MENU_PRICES');
  if (stored) { try { return JSON.parse(stored); } catch (e) {} }
  var cache = CacheService.getScriptCache();
  try { var c = cache.get('menu_prices'); if (c) return JSON.parse(c); } catch (e) {}
  try {
    var r = UrlFetchApp.fetch('https://hr50098-lang.github.io/a-one-menu/menu.json?t=' + Math.floor(Date.now() / 600000), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    var m = JSON.parse(r.getContentText());
    var map = {};
    (m.sections || []).forEach(function (s) {
      (s.items || []).forEach(function (it) {
        var full = String(it.name || '') + (it.desc ? ' — ' + it.desc : '');
        map[full] = Number(it.price) || 0;
      });
    });
    try { cache.put('menu_prices', JSON.stringify(map), 600); } catch (e) {}
    return map;
  } catch (e) { return null; }
}
function menutest_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var out = {};
  try {
    var r = UrlFetchApp.fetch('https://hr50098-lang.github.io/a-one-menu/menu.json', { muteHttpExceptions: true });
    out.code = r.getResponseCode();
    out.len = (r.getContentText() || '').length;
  } catch (e) { out.err = String(e && e.message || e); }
  return out;
}
function menuset_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var map = null, cmap = null;
  var omap = null;
  if (d.menu && d.menu.sections) {
    map = {}; cmap = {}; omap = {};
    (d.menu.sections || []).forEach(function (s) {
      (s.items || []).forEach(function (it) {
        var full = String(it.name || '') + (it.desc ? ' — ' + it.desc : '');
        map[full] = Number(it.price) || 0;
        if (it.cost !== undefined && it.cost !== '') cmap[full] = Number(it.cost) || 0;
        if (it.opts && it.opts.length) {
          var list = [];
          it.opts.forEach(function (o) {
            var nm = String((o && (o.n || o.name)) || '').trim();
            if (!nm) return;
            list.push({ n: nm, p: Number(o.p || o.price) || 0 });
          });
          if (list.length) omap[full] = list;
        }
      });
    });
  } else if (d.prices && typeof d.prices === 'object') {
    map = d.prices;
  }
  if (!map) return { ok: false, error: 'menu' };
  var n = Object.keys(map).length;
  if (!n) return { ok: false, error: 'empty' };
  PropertiesService.getScriptProperties().setProperty('MENU_PRICES', JSON.stringify(map));
  if (cmap) PropertiesService.getScriptProperties().setProperty('MENU_COSTS', JSON.stringify(cmap));
  if (omap) PropertiesService.getScriptProperties().setProperty('MENU_OPTS', JSON.stringify(omap));
  try { CacheService.getScriptCache().remove('menu_prices'); } catch (e) {}
  return { ok: true, items: n };
}
function menuOpts_() {
  try {
    var s0 = PropertiesService.getScriptProperties().getProperty('MENU_OPTS');
    if (s0) return JSON.parse(s0);
  } catch (e) {}
  return {};
}
/* اسم الصنف بيتكتب بأكتر من شكل (شرطة أو نقطة بين الاسم والوصف).
   السيرفر بيوحّد الشكل قبل ما يدوّر، فالصنف بيتقري صح مهما كتبه الجهاز. */
function itemKey_(s) {
  return String(s == null ? '' : s).replace(/\s*[—–·]\s*/g, ' — ').replace(/\s+/g, ' ').trim();
}

function priceItems_(items) {
  var prices = menuPrices_();
  if (!prices) return { ok: false, error: 'menu' };
  var optsMap = menuOpts_();
  var canon = {};
  Object.keys(prices).forEach(function (k) { canon[itemKey_(k)] = k; });
  var out = [], sum = 0, bad = [], badOpts = [];
  (items || []).forEach(function (i) {
    var nmRaw = String(i.name || '');
    var nm = canon[itemKey_(nmRaw)] || nmRaw;
    var q = Math.floor(Number(i.qty) || 0);
    if (q <= 0) return;
    if (!(nm in prices)) { bad.push(nm); return; }
    var base = Number(prices[nm]) || 0;
    var chosen = [], add = 0, okOpts = true;
    var avail = optsMap[nm] || [];
    (i.opts || []).forEach(function (o) {
      var want = String(o && o.n ? o.n : o || '');
      var hit = null;
      for (var k = 0; k < avail.length; k++) if (String(avail[k].n) === want) { hit = avail[k]; break; }
      if (!hit) { okOpts = false; return; }
      chosen.push({ n: String(hit.n), p: Number(hit.p) || 0 });
      add += Number(hit.p) || 0;
    });
    if (!okOpts) { badOpts.push(nm); return; }
    out.push({ name: nm, qty: q, base: base, price: base + add, opts: chosen });
    sum += q * (base + add);
  });
  if (bad.length) return { ok: false, error: 'item', items: bad };
  if (badOpts.length) return { ok: false, error: 'opt', items: badOpts };
  if (!out.length) return { ok: false, error: 'item', items: [] };
  return { ok: true, items: out, sum: sum };
}
function totalOf_(items) {
  var t = 0;
  (items || []).forEach(function (i) { t += (Number(i.qty) || 0) * (Number(i.price) || 0); });
  return t;
}

function addOrder_(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // أوفلاين: الطلب بييجي بمعرّف من التلاجة (الجهاز). لو اتبعت مرتين، السيرفر بيرجّع نفس الطلب مش نسخة تانية
    var cid = String(d.cid || '').trim();
    if (cid) {
      var vv = sh_().getDataRange().getValues();
      for (var q = 1; q < vv.length; q++) {
        if (String(vv[q][21] || '') === cid) return { ok: true, dup: true, id: String(vv[q][1]), row: q + 1, total: Number(vv[q][8]) || 0 };
      }
    }
    var st = shopState_();
    if (!st.open) return { ok: false, error: 'closed' };
    var sh = sh_();
    var cashier = '';
    try { var who = who_(d.token); if (who) cashier = who.user; } catch (e) {}
    if (!cashier) cashier = onShift_();
    var id = '#' + (sh.getLastRow());
    var TYPES = { dine: 'صالة', pickup: 'تيك أواي', delivery: 'دليفري' };
    var type = TYPES[d.mode] || 'صالة';
    var place = '', fee = 0;
    if ((d.mode === 'delivery') && d.place) {
      var pp = placeByName_(d.place);
      if (pp) { place = pp.place; fee = pp.fee; }
    }
    var rider = '';
    if (d.mode === 'delivery' && d.rider) {
      rider = String(d.rider).trim();
      if (!riderExists_(rider)) return { ok: false, error: 'rider' };
    }
    var pr = priceItems_(d.items);
  if (!pr.ok) return pr;
  var cpn = '', cdisc = 0;
  if (d.coupon) {
    var c0 = couponFind_(d.coupon);
    var cc = couponCheck_(c0, pr.sum);
    if (!cc.ok) return { ok: false, error: cc.error };
    cpn = cc.code; cdisc = cc.discount;
  }
  var total = pr.sum + fee - cdisc;
    sh.appendRow([new Date(), id, type, String(d.table || ''), String(d.name || ''), String(d.phone || ''), String(d.address || ''),
      itemsText_(pr.items), total, String(d.note || ''), (cashier ? 'استلام' : 'جديد'), '']);
    var row = sh.getLastRow();
    // keep table/name/phone/address as text, and write them back so a phone keeps its leading zero
    sh.getRange(row, 4, 1, 4).setNumberFormat('@').setValues([[
      String(d.table || ''), String(d.name || ''), String(d.phone || ''), String(d.address || '')]]);
    sh.getRange(row, 2).setNumberFormat('@');
    if (cashier) sh.getRange(row, 14).setValue(cashier);
    if (place || fee) { sh.getRange(row, 15).setValue(place); sh.getRange(row, 16).setValue(fee); }
    if (rider) sh.getRange(row, 21).setNumberFormat('@').setValue(rider);
    if (cid) sh.getRange(row, 22).setNumberFormat('@').setValue(cid);
    if (!String(sh.getRange(1, 22).getValue() || '')) sh.getRange(1, 22, 1, 2).setValues([['clientId', 'location']]);
    sh.getRange(row, 23).setNumberFormat('@').setValue(loc_());
    if (cpn) {
      sh.getRange(row, 18, 1, 2).setNumberFormat('@').setValues([[cpn, String(cdisc)]]);
      var cs = coupons_();
      cs.getRange(c0.row, 7).setValue((Number(cs.getRange(c0.row, 7).getValue()) || 0) + 1);
    }
    var ct = Number(d.clientTotal) || 0;
    return { ok: true, id: id, row: row, total: total, coupon: cpn, discount: cdisc,
      mismatch: (ct && Math.abs(ct - total) >= 1) ? ct : 0 };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function rows_() {
  var sh = sh_();
  var v = sh.getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (String(r[11]) === 'x') continue;
    var tsv = r[0] instanceof Date ? r[0].getTime() : (typeof r[0] === 'number' ? r[0] : new Date(String(r[0])).getTime());
    if (!isFinite(tsv)) tsv = 0;
    out.push({ row: i + 1, ts: tsv,
      time: r[0] ? Utilities.formatDate(new Date(r[0]), 'Africa/Cairo', 'dd/MM HH:mm') : '',
      id: r[1], type: normType_(r[2]), table: r[3], name: r[4], phone: r[5], address: r[6],
      items: r[7], total: r[8], note: r[9], status: normStatus_(r[10]), cancelledAt: r[12] || '', cashier: r[13] || '',
      place: r[14] || '', fee: Number(r[15]) || 0, refunds: r[16] || '',
      coupon: r[17] || '', discount: Number(r[18]) || 0, rider: r[20] || '', riderPaid: r[21] || '',
      pay: String(r[22] || '') || (String(r[10] || '') === 'سداد' ? 'كاش' : '') });
  }
  return out;
}

function list_() { return rows_().reverse(); }

function scopedList_(d) {
  var all = list_();
  var w = who_(d.token);
  if (w && w.role !== 'admin') {
    // a cashier sees only the orders of the shift he is on, nothing from earlier shifts
    var sh = shiftOf_(w.user);
    var from = sh ? Number(sh.start) : Infinity;
    all = all.filter(function (o) {
      if (String(o.cashier || '').toLowerCase() !== String(w.user).toLowerCase()) return false;
      return Number(o.ts || 0) >= from;
    });
  }
  return all;
}

function isCancel_(v) { return String(v || '').indexOf('\u0644\u063a') >= 0; }

/* an order goes جديد -> استلام (printed for the kitchen) -> سداد (money taken, done) */
function normType_(t) {
  var v = String(t == null ? '' : t);
  return v === 'استلام' ? 'تيك أواي' : v;   // the pickup type was renamed
}
function normStatus_(s) {
  var v = String(s == null ? '' : s);
  if (v === 'خلص') return 'سداد';
  if (v === 'بيتحضر') return 'استلام';
  return v;
}

function inClosed_(ts) {
  var v = closes_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    var st = String(v[i][14]);
    if (st !== 'pending' && st !== 'approved') continue;
    var from = v[i][2] ? new Date(v[i][2]).getTime() : 0;
    var to = v[i][3] ? new Date(v[i][3]).getTime() : 0;
    if (ts >= from && ts <= to) return true;
  }
  return false;
}

function setStatus_(d) {
  var sh = sh_();
  var row = Number(d.row);
  var status = normStatus_(d.status);
  if (status !== 'جديد' && status !== 'استلام' && status !== 'سداد' && !isCancel_(status)) return { ok: false, error: 'state' };
  var w = who_(d.token);
  // البرنامج بيزامن حالة الطلب من الجهاز: نفس السكربت بيكتب بصلاحيته، والمفتاح بيعرّفه.
  // مفيش أي جلسة جوجل بتتحفظ على جهاز العميل.
  var viaKey = (!w && d.key === DASH_KEY);
  if (!w && !viaKey) return { ok: false, error: 'auth' };
  if (viaKey && isCancel_(status)) return { ok: false, error: 'admin' };   // الإلغاء يفضل بإيد الأدمن في الداشبورد
  if (w && w.role !== 'admin' && isCancel_(status)) return { ok: false, error: 'admin' };
  if (w && w.role !== 'admin') {
    var cashOf = String(sh.getRange(row, 14).getValue() || '').toLowerCase();
    if (cashOf !== String(w.user).toLowerCase()) return { ok: false, error: 'own' };
  }
  var rowTs = 0;
  try { var tv = sh.getRange(row, 1).getValue(); rowTs = tv instanceof Date ? tv.getTime() : new Date(String(tv)).getTime(); } catch (e) {}
  if (w && w.role !== 'admin') {
    var myShift = shiftOf_(w.user);
    var myStart = myShift ? Number(myShift.start) : 0;
    if (!myStart || !rowTs || rowTs < myStart) return { ok: false, error: 'own' };
  }
  if (rowTs && inClosed_(rowTs) && !d.reopen) return { ok: false, error: 'locked' };
  if (status === 'استلام' && normType_(sh.getRange(row, 3).getValue()) === 'دليفري') {
    if (!String(sh.getRange(row, 21).getValue() || '').trim()) return { ok: false, error: 'norider' };
  }
  var stamp = '';
  if (isCancel_(status)) {
    var pw = cancelPw_();
    if (!pw) return { ok: false, error: 'nopw' };
    if (String(d.pw || '') !== pw) return { ok: false, error: 'pw' };
    stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM HH:mm') + ' (الداشبورد)' + (d.reason ? ' · ' + String(d.reason) : '');
    sh.getRange(1, 13).setValue('cancelledAt');
    sh.getRange(row, 13).setValue(stamp);
  } else {
    sh.getRange(row, 13).setValue('');
  }
  var PAYS = { 'كاش': 1, 'انستاباي': 1, 'فيزا': 1, 'محفظة': 1 };
  if (status === 'سداد') {
    var pay = String(d.pay || '').trim() || 'كاش';
    if (!PAYS[pay]) return { ok: false, error: 'pay' };
    sh.getRange(row, 23).setNumberFormat('@').setValue(pay);
    try {
      var ph = String(sh.getRange(row, 6).getValue() || '');
      if (ph) custTouch_(ph, String(sh.getRange(row, 5).getValue() || ''), Number(sh.getRange(row, 9).getValue()) || 0);
    } catch (e) {}
  }
  sh.getRange(row, 11).setValue(status);
  return { ok: true, cancelledAt: stamp, pay: status === 'سداد' ? String(sh.getRange(row, 23).getValue() || 'كاش') : '' };
}

/* ---------- cancel password (server-side only) ---------- */

function cancelPw_() {
  return PropertiesService.getScriptProperties().getProperty('CANCEL_PW') || '';
}

function initPw_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var p = PropertiesService.getScriptProperties();
  var cur = p.getProperty('CANCEL_PW');
  if (cur && !d.force) return { ok: true, already: true };
  var pw = String(d.pw || '');
  if (pw.length < 4) return { ok: false, error: 'short' };
  p.setProperty('CANCEL_PW', pw);
  return { ok: true, set: true };
}

function setPw_(d) {
  var cur = cancelPw_();
  if (!cur) return { ok: false, error: 'nopw' };
  if (String(d.old || '') !== cur) return { ok: false, error: 'old' };
  var np = String(d['new'] || '');
  if (np.length < 4) return { ok: false, error: 'short' };
  PropertiesService.getScriptProperties().setProperty('CANCEL_PW', np);
  return { ok: true };
}

function del_(d) {
  var sh = sh_();
  sh.getRange(Number(d.row), 12).setValue('x');
  return { ok: true };
}

/* ---------- APK delivery (gated, short-lived token) ---------- */

function putApk_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var b64 = String(d.b64 || '');
  if (!b64) return { ok: false, error: 'empty' };
  var bytes = Utilities.base64Decode(b64);
  var p = PropertiesService.getScriptProperties();
  var CH = 8000;
  var n = Math.ceil(b64.length / CH);
  var props = {};
  for (var i = 0; i < n; i++) props['APK_' + i] = b64.substr(i * CH, CH);
  props['APK_N'] = String(n);
  props['APK_LEN'] = String(bytes.length);
  props['APK_MD5'] = String(d.md5 || '');
  p.setProperties(props, false);
  return { ok: true, size: bytes.length, chunks: n };
}

function apkB64_() {
  var p = PropertiesService.getScriptProperties();
  var n = Number(p.getProperty('APK_N') || 0);
  var out = '';
  for (var i = 0; i < n; i++) out += p.getProperty('APK_' + i) || '';
  return out;
}

function mkToken_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var tok = String(d.token || '').replace(/[^A-Za-z0-9]/g, '');
  if (tok.length < 12) return { ok: false, error: 'token' };
  var o = { exp: Date.now() + (Number(d.hours || 3) * 3600 * 1000), uses: 0, max: Number(d.max || 3) };
  PropertiesService.getScriptProperties().setProperty('DL_' + tok, JSON.stringify(o));
  return { ok: true, token: tok, exp: o.exp, max: o.max };
}

function checkToken_(tok) {
  var p = PropertiesService.getScriptProperties();
  var k = 'DL_' + String(tok).replace(/[^A-Za-z0-9]/g, '');
  var raw = p.getProperty(k);
  if (!raw) return false;
  var o = JSON.parse(raw);
  if (Date.now() > o.exp || o.uses >= o.max) { p.deleteProperty(k); return false; }
  o.uses++;
  p.setProperty(k, JSON.stringify(o));
  return true;
}

function page_(body) {
  return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>A-ONE</title><style>'
    + 'html,body{margin:0;height:100%;background:#0B0A08;color:#F6F1E6;'
    + 'font-family:"Segoe UI",Tahoma,Arial,sans-serif;text-align:center}'
    + 'body{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px;box-sizing:border-box}'
    + '.lg{font-size:34px;font-weight:900;color:#EFD79B;letter-spacing:2px;margin-bottom:6px}'
    + '.sb{color:#A79C88;font-size:14px;margin-bottom:34px}'
    + 'a.b,a.b:visited{display:block;width:100%;max-width:320px;padding:20px 0;border-radius:16px;'
    + 'background:linear-gradient(180deg,#EFD79B,#C8A24A);color:#140D02;font-size:20px;font-weight:900;'
    + 'text-decoration:none;box-shadow:0 6px 18px rgba(200,162,74,.25)}'
    + '.hint{margin-top:22px;color:#A79C88;font-size:13px;line-height:1.7;max-width:320px}'
    + '.err{color:#EFD79B;font-size:17px;font-weight:800}'
    + '</style></head><body>' + body + '</body></html>';
}

function expiredPage_() {
  return page_('<div class="lg">A-ONE</div><div class="sb">الرابط انتهى</div>'
    + '<div class="hint">اطلب رابط جديد.</div>');
}

function dlPage_() {
  var b64 = apkB64_();
  if (!b64) return expiredPage_();
  var js = 'var B="' + b64 + '";'
    + 'function mk(){var s=atob(B),n=s.length,u=new Uint8Array(n);'
    + 'for(var i=0;i<n;i++)u[i]=s.charCodeAt(i);'
    + 'return URL.createObjectURL(new Blob([u],{type:"application/vnd.android.package-archive"}));}'
    + 'function go(){try{var u=mk();var a=document.getElementById("d");a.href=u;'
    + 'var t=document.createElement("a");t.href=u;t.download="a-one-orders.apk";'
    + 'document.body.appendChild(t);t.click();document.getElementById("h").textContent="لو مفيش تحميل، اضغط الزرار تاني";}'
    + 'catch(e){document.getElementById("h").textContent="حصل خطأ، اضغط الزرار تاني";}}'
    + 'window.onload=function(){document.getElementById("d").onclick=function(ev){ev.preventDefault();go();return false;};go();};';
  return page_('<div class="lg">A-ONE</div><div class="sb">تطبيق الطلبات</div>'
    + '<a class="b" id="d" href="#" download="a-one-orders.apk">تحميل التطبيق</a>'
    + '<div class="hint" id="h">بعد التحميل افتح الملف واضغط تثبيت.</div>'
    + '<script>' + js + '</script>');
}

/* ---------- accounts (computed on the server) ---------- */

function stats_(d) {
  if (!(d.key === DASH_KEY || who_(d.token))) return { ok: false, error: 'auth' };
  var from = Number(d.from || 0), to = Number(d.to || 0);
  var all = rows_();
  var inRange = all.filter(function (o) { return o.ts >= from && o.ts < to; });
  var live = inRange.filter(function (o) { return !isCancel_(o.status); });
  var byType = { 'صالة': { n: 0, t: 0 }, 'تيك أواي': { n: 0, t: 0 }, 'دليفري': { n: 0, t: 0 } };
  var total = 0;
  live.forEach(function (o) {
    var t = Number(o.total) || 0;
    total += t;
    var k = normType_(o.type);
    if (!byType[k]) byType[k] = { n: 0, t: 0 };
    byType[k].n++;
    byType[k].t += t;
  });
  var canc = inRange.filter(function (o) { return isCancel_(o.status); });
  var cancTotal = 0;
  canc.forEach(function (o) { cancTotal += Number(o.total) || 0; });
  return { ok: true, from: from, to: to, count: live.length, total: total, byType: byType,
    cancelledCount: canc.length, cancelledTotal: cancTotal, orders: inRange };
}

/* ---------- accounts, sessions ---------- */

var USERS_SHEET = 'users';
var CLOSES_SHEET = 'closes';
var TREAS_SHEET = 'treasury';
var PLACES_SHEET = 'places';

function sheetNamed_(name, header) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.setFrozenRows(1);
  }
  return sh;
}
function users_() { return sheetNamed_(USERS_SHEET, ['user','name','role','salt','hash','active','created']); }
function closes_() { return sheetNamed_(CLOSES_SHEET, ['id','cashier','from','to','count','total','dine','dineT','pickup','pickupT','delivery','deliveryT','cancelled','cancelledT','status','createdAt','approvedAt','approvedBy']); }
function places_() { return sheetNamed_(PLACES_SHEET, ['place','fee']); }
function treas_() { return sheetNamed_(TREAS_SHEET, ['time','kind','ref','cashier','amount','note','by']); }

function salt_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function hash_(pw, salt) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(salt) + '|' + String(pw))
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function findUser_(u) {
  var v = users_().getDataRange().getValues();
  var key = String(u || '').trim().toLowerCase();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toLowerCase() === key) return { row: i + 1, user: v[i][0], name: v[i][1], role: v[i][2], salt: v[i][3], hash: v[i][4], active: String(v[i][5]) !== 'x' };
  }
  return null;
}
function login_(d) {
  var u = String(d.user || '').trim();
  var pw = String(d.pw || '');
  if (!u || !pw) return { ok: false, error: 'missing' };
  // first run: the dashboard key becomes the admin password
  if (users_().getLastRow() < 2) {
    if (pw !== DASH_KEY) return { ok: false, error: 'bad' };
    var salt = salt_();
    users_().appendRow(['admin', 'المدير', 'admin', salt, hash_(pw, salt), '', new Date()]);
    return openSession_('admin');
  }
  var rec = findUser_(u);
  if (!rec || !rec.active) return { ok: false, error: 'bad' };
  if (hash_(pw, rec.salt) !== String(rec.hash)) return { ok: false, error: 'bad' };
  return openSession_(rec.user);
}
function openSession_(user) {
  var rec = findUser_(user);
  if (!rec) return { ok: false, error: 'bad' };
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  var o = { user: rec.user, name: rec.name, role: rec.role, exp: Date.now() + 60 * 24 * 3600 * 1000 };
  if (rec.role === 'cashier' && !shiftOf_(rec.user)) {
    // one cashier at a time: a second one cannot open a shift while another is open
    var others = onShiftList_().filter(function (u) { return String(u).toLowerCase() !== String(rec.user).toLowerCase(); });
    if (others.length) {
      var holder = findUser_(others[0]);
      return { ok: false, error: 'shift', by: (holder ? holder.name : others[0]), holder: String(others[0]) };
    }
    PropertiesService.getScriptProperties().setProperty(shiftKey_(rec.user), JSON.stringify({ start: Date.now(), by: 'signin' }));
    claimUnassigned_(rec.user);
  }
  PropertiesService.getScriptProperties().setProperty('S_' + token, JSON.stringify(o));
  // the daily backup needs no trigger: the first sign-in of each day takes it
  try { autoBackup_(); } catch (e) {}
  return { ok: true, token: token, user: rec.user, name: rec.name, role: rec.role };
}
function who_(token) {
  if (!token) return null;
  var p = PropertiesService.getScriptProperties();
  var raw = p.getProperty('S_' + token);
  if (!raw) return null;
  var o = JSON.parse(raw);
  if (Date.now() > o.exp) { p.deleteProperty('S_' + token); return null; }
  return o;
}
var AUDIT_ACTIONS = { delete: 1, refund: 1, transfer: 1, voucher: 1, reverse: 1, padd: 1, pedit: 1, pdel: 1,
  tadd: 1, tedit: 1, tdel: 1, usersave: 1, shopset: 1, wipe: 1, cdel: 1, menuset: 1, shiftclose: 1, approve: 1 };

function auditSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('audit');
  if (!sh) {
    sh = ss.insertSheet('audit');
    sh.appendRow(['time', 'user', 'action', 'row', 'target', 'detail']);
    sh.setFrozenRows(1);
  }
  return sh;
}
function audit_(w, a, d) {
  var pick = {};
  ['row', 'id', 'user', 'old', 'place', 'name', 'amount', 'status', 'reason', 'closed', 'force', 'b64'].forEach(function (k) {
    if (d[k] !== undefined && d[k] !== null && d[k] !== '') pick[k] = (k === 'b64') ? '(bytes)' : d[k];
  });
  var target = pick.user || pick.place || pick.name || pick.id || (pick.row ? ('row ' + pick.row) : '');
  auditSheet_().appendRow([new Date(), String(w.user || ''), a, pick.row || '', String(target || ''), JSON.stringify(pick)]);
}
function auditList_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var v = auditSheet_().getDataRange().getValues();
  var out = [];
  for (var i = v.length - 1; i >= 1 && out.length < 60; i--) {
    out.push({ time: v[i][0], user: v[i][1], action: v[i][2], target: v[i][4], detail: v[i][5] });
  }
  return { ok: true, log: out };
}
function requireAdmin_(d) { var w = who_(d.token); return (w && w.role === 'admin') ? w : null; }
function logout_(d) {
  var p = PropertiesService.getScriptProperties();
  if (d.token) p.deleteProperty('S_' + d.token);
  return { ok: true };
}
function listUsers_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var v = users_().getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) out.push({ user: v[i][0], name: v[i][1], role: v[i][2], active: String(v[i][5]) !== 'x' });
  return { ok: true, users: out };
}
function saveUser_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var u = String(d.user || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (!u.length) return { ok: false, error: 'user' };
  var rec = findUser_(u);
  var role = d.role === 'admin' ? 'admin' : 'cashier';
  var active = d.active === false ? 'x' : '';
  if (rec) {
    var sh = users_();
    sh.getRange(rec.row, 2).setValue(String(d.name || rec.name));
    sh.getRange(rec.row, 3).setValue(role);
    sh.getRange(rec.row, 6).setValue(active);
    if (d.pw) { var s2 = salt_(); sh.getRange(rec.row, 4).setValue(s2); sh.getRange(rec.row, 5).setValue(hash_(String(d.pw), s2)); }
  } else {
    if (!d.pw) return { ok: false, error: 'pw' };
    var salt = salt_();
    users_().appendRow([u, String(d.name || u), role, salt, hash_(String(d.pw), salt), active, new Date()]);
  }
  try { treasuryFor_(u, String(d.name || u), role); } catch (e) {}
  return { ok: true, user: u };
}

/* ---------- shifts and closes ---------- */

function shiftKey_(user) { return 'SHIFT_' + String(user).toLowerCase(); }
function shiftOf_(user) {
  var raw = PropertiesService.getScriptProperties().getProperty(shiftKey_(user));
  return raw ? JSON.parse(raw) : null;
}
function startShift_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var cur = shiftOf_(w.user);
  if (cur) return { ok: true, already: true, start: cur.start };
  PropertiesService.getScriptProperties().setProperty(shiftKey_(w.user), JSON.stringify({ start: Date.now() }));
  return { ok: true, start: Date.now() };
}
function sumFor_(user, from, to) {
  var live = [], canc = [];
  rows_().forEach(function (o) {
    if (o.ts < from || o.ts >= to) return;
    if (user && String(o.cashier || '').toLowerCase() !== String(user).toLowerCase()) return;
    if (isCancel_(o.status)) canc.push(o); else live.push(o);
  });
  var byType = { 'صالة': { n: 0, t: 0 }, 'تيك أواي': { n: 0, t: 0 }, 'دليفري': { n: 0, t: 0 } };
  var total = 0, riderTotal = 0, cashTotal = 0;
  live.forEach(function (o) {
    var t = Number(o.total) || 0; total += t;
    var isCash = !o.pay || o.pay === 'كاش';
    if (isCash) cashTotal += t;
    // a delivery order that went out with a rider is his cash, not the till's
    if (isCash && normType_(o.type) === 'دليفري' && String(o.rider || '').trim()) riderTotal += t;
    var k = normType_(o.type);
    if (!byType[k]) byType[k] = { n: 0, t: 0 };
    byType[k].n++; byType[k].t += t;
  });
  var ct = 0; canc.forEach(function (o) { ct += Number(o.total) || 0; });
  return { count: live.length, total: total, riderTotal: riderTotal, cashTotal: cashTotal, tillTotal: cashTotal - riderTotal,
    byType: byType, cancelledCount: canc.length, cancelledTotal: ct };
}
function shiftInfo_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var sh = shiftOf_(w.user);
  var from = sh ? sh.start : Date.now();
  var s = sumFor_(w.role === 'admin' && d.user ? d.user : w.user, from, Date.now() + 60000);
  return { ok: true, open: !!sh, start: sh ? sh.start : 0, summary: s };
}
function closeShift_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var target = (w.role === 'admin' && d.user) ? String(d.user) : '';
  if (w.role !== 'admin') return { ok: false, error: 'admin' };
  if (!target) return { ok: false, error: 'user' };
  var sh = shiftOf_(target);
  if (!sh) return { ok: false, error: 'noshift' };
  var to = Date.now();
  var open = 0;
  rows_().forEach(function (o) {
    if (String(o.cashier || '').toLowerCase() !== String(target).toLowerCase()) return;
    if (o.ts < sh.start || o.ts > to) return;
    if (!isCancel_(o.status) && normStatus_(o.status) !== 'سداد') open++;
  });
  if (open > 0) return { ok: false, error: 'open', count: open };
  var s = sumFor_(target, sh.start, to + 1000);
  var sh2 = closes_();
  var id = 'C' + sh2.getLastRow();
  sh2.appendRow([id, target, new Date(sh.start), new Date(to), s.count, s.total,
    s.byType['صالة'].n, s.byType['صالة'].t, s.byType['تيك أواي'].n, s.byType['تيك أواي'].t,
    s.byType['دليفري'].n, s.byType['دليفري'].t, s.cancelledCount, s.cancelledTotal, 'pending', new Date(), '', '', loc_()]);
  PropertiesService.getScriptProperties().deleteProperty(shiftKey_(target));
  // the money in that till moves to the admin treasury as part of the close
  try {
    var cash = treasuryFor_(target, target, 'cashier');
    var adm = adminTreasury_();
    post_('close_credit', '', cash.id, s.tillTotal, id, 'ترحيل شيفت ' + id + (s.riderTotal ? ' · مع الرُكّاب ' + s.riderTotal : ''), w.name || w.user);
    var bal = balances_();
    var move = (bal[cash.id] ? bal[cash.id].amount : 0);
    if (move > 0) post_('transfer', cash.id, adm.id, move, id, 'تحويل ترحيل ' + id, w.name || w.user);
    closes_().getRange(sh2.getLastRow(), 15).setValue('settled');
  } catch (e) {}
  return { ok: true, id: id, summary: s, from: sh.start, to: to };
}
function closesList_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var v = closes_().getDataRange().getValues();
  var mvAll = movSheet_().getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var row = { id: v[i][0], cashier: v[i][1], from: v[i][2] ? new Date(v[i][2]).getTime() : 0, to: v[i][3] ? new Date(v[i][3]).getTime() : 0,
      count: v[i][4], total: v[i][5], dine: v[i][6], dineT: v[i][7], pickup: v[i][8], pickupT: v[i][9],
      delivery: v[i][10], deliveryT: v[i][11], cancelled: v[i][12], cancelledT: v[i][13], status: v[i][14] };
    var cashT = treasuryFor_(String(row.cashier), String(row.cashier), 'cashier');
    var vTo = row.to;
    for (var q = 1; q < mvAll.length; q++) {
      if (String(mvAll[q][1]) === 'transfer' && String(mvAll[q][5]) === String(row.id)) { vTo = mvAll[q][0] ? new Date(mvAll[q][0]).getTime() : vTo; break; }
    }
    if (String(row.status) !== 'settled') vTo = Math.max(vTo, Date.now());
    row.vouchers = vouchersFor_(cashT.id, row.from, vTo);
    var vsum = 0; row.vouchers.forEach(function (v) { vsum += v.amount; });
    row.vouchersTotal = vsum;
    row.net = (Number(row.total) || 0) - vsum;
    if (w.role === 'admin' || String(row.cashier).toLowerCase() === String(w.user).toLowerCase()) out.push(row);
  }
  return { ok: true, closes: out };
}
/* ---------- daily backup ----------
   every day the whole spreadsheet is copied to a dated file in the same Drive,
   so the data lives outside this project; the newest 30 are kept */
function backupDaily() {
  var ss = ss_();
  var name = 'A-ONE backup ' + Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HHmm');
  var copy = ss.copy(name);
  var p = PropertiesService.getScriptProperties();
  var ids = [];
  try { ids = JSON.parse(p.getProperty('BACKUPS') || '[]') || []; } catch (e) { ids = []; }
  ids.unshift({ id: copy.getId(), name: name, at: Date.now() });
  if (ids.length > 30) ids = ids.slice(0, 30);
  p.setProperty('BACKUPS', JSON.stringify(ids));
  return { ok: true, id: copy.getId(), name: name, kept: ids.length };
}
function autoBackup_() {
  var p = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  if (p.getProperty('LAST_BACKUP') === today) return;
  p.setProperty('LAST_BACKUP', today);
  backupDaily();
}
function backupNow_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  return backupDaily();
}
/* proves the newest backup can be opened and holds the same data as the live file */
function backupCheck_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var p = PropertiesService.getScriptProperties();
  var ids = [];
  try { ids = JSON.parse(p.getProperty('BACKUPS') || '[]') || []; } catch (e) { ids = []; }
  if (!ids.length) return { ok: false, error: 'none' };
  var b = SpreadsheetApp.openById(ids[0].id);
  var live = ss_();
  var out = { ok: true, name: ids[0].name, sheets: [] };
  var names = live.getSheets().map(function (s) { return s.getName(); });
  for (var i = 0; i < names.length; i++) {
    var a = live.getSheetByName(names[i]);
    var c = b.getSheetByName(names[i]);
    out.sheets.push({ name: names[i], live: a ? Math.max(0, a.getLastRow() - 1) : -1, backup: c ? Math.max(0, c.getLastRow() - 1) : -1 });
  }
  var ordersLive = live.getSheetByName('orders');
  var ordersBk = b.getSheetByName('orders');
  if (ordersLive && ordersBk) {
    var lv = ordersLive.getDataRange().getValues(), bv = ordersBk.getDataRange().getValues();
    var same = lv.length === bv.length;
    if (same) for (var r = 0; r < lv.length && same; r++) for (var c2 = 0; c2 < 12; c2++) if (String(lv[r][c2]) !== String(bv[r][c2])) { same = false; break; }
    out.ordersIdentical = same;
  }
  return out;
}

/* start from zero: orders, closes and money movements are cleared, the cashiers,
   their treasuries and the places stay */
function wipe_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var ss = ss_();
  ['closes', 'movements'].forEach(function (nm) {
    var sh = ss.getSheetByName(nm);
    if (sh && sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
  });
  var o = sh_();
  if (o.getLastRow() > 1) o.deleteRows(2, o.getLastRow() - 1);
  var p = PropertiesService.getScriptProperties();
  var v = users_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][2]) === 'cashier') p.deleteProperty(shiftKey_(String(v[i][0])));
  }
  return { ok: true };
}

/* install the daily trigger (runs the backup at 4am every day) */
function makeTrigger_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === 'backupDaily') ScriptApp.deleteTrigger(t);
    });
    ScriptApp.newTrigger('backupDaily').timeBased().everyDays(1).atHour(4).create();
    var list = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
    return { ok: true, triggers: list };
  } catch (e) { return { ok: false, error: String(e) }; }
}

function backupList_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var p = PropertiesService.getScriptProperties();
  var ids = [];
  try { ids = JSON.parse(p.getProperty('BACKUPS') || '[]') || []; } catch (e) { ids = []; }
  return { ok: true, backups: ids };
}

/* a return: the admin only, on an order that was paid, out of the admin treasury */
function refund_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = sh_();
  var row = Number(d.row);
  if (!row || row < 2) return { ok: false, error: 'row' };
  var total = Number(sh.getRange(row, 9).getValue()) || 0;
  var st = normStatus_(sh.getRange(row, 11).getValue());
  if (st !== 'سداد') return { ok: false, error: 'state' };
  var amt = Number(d.amount);
  if (!isFinite(amt) || amt <= 0) return { ok: false, error: 'amount' };
  if (amt > total) return { ok: false, error: 'amount' };
  var src = adminTreasury_();
  if (d.user) {
    var cu = findUser_(String(d.user));
    if (!cu) return { ok: false, error: 'user' };
    src = treasuryFor_(String(cu.user), String(cu.user), 'cashier');
  }
  var bal = balances_();
  var have = bal[src.id] ? bal[src.id].amount : 0;
  if (amt > have) return { ok: false, error: 'money' };
  var id = String(sh.getRange(row, 2).getValue() || '');
  post_('refund', src.id, '', amt, 'R' + row, 'مرتجع ' + id + (d.user ? ' · ' + d.user : '') + (d.reason ? ' · ' + d.reason : ''), w.name || w.user);
  var prev = String(sh.getRange(row, 17).getValue() || '');
  var stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM HH:mm');
  sh.getRange(row, 17).setValue((prev ? prev + ' | ' : '') + amt + ' ج.م ' + stamp + (d.reason ? ' · ' + d.reason : ''));
  return { ok: true, refunded: amt, id: id };
}

/* an empty close (nothing sold, no money moved) can be removed; a close with
   anything in it stays forever */
function cdel_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = closes_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]) !== String(d.id)) continue;
    if ((Number(v[i][4]) || 0) > 0 || (Number(v[i][5]) || 0) > 0) return { ok: false, error: 'has' };
    var mv = movSheet_().getDataRange().getValues();
    for (var j = 1; j < mv.length; j++) {
      if (String(mv[j][5]) !== String(d.id)) continue;
      if ((Number(mv[j][4]) || 0) === 0) continue;   // a zero-amount line is not money
      return { ok: false, error: 'has' };
    }
    sh.deleteRow(i + 1);
    return { ok: true };
  }
  return { ok: false, error: 'none' };
}

/* one closed shift in full: its orders and its money movements, kept forever */
function closeOrders_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var v = closes_().getDataRange().getValues();
  var rec = null;
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]) !== String(d.id)) continue;
    rec = { id: String(v[i][0]), cashier: String(v[i][1]),
      from: v[i][2] ? new Date(v[i][2]).getTime() : 0, to: v[i][3] ? new Date(v[i][3]).getTime() : 0,
      count: Number(v[i][4]) || 0, total: Number(v[i][5]) || 0,
      dine: Number(v[i][6]) || 0, dineT: Number(v[i][7]) || 0,
      pickup: Number(v[i][8]) || 0, pickupT: Number(v[i][9]) || 0,
      delivery: Number(v[i][10]) || 0, deliveryT: Number(v[i][11]) || 0,
      cancelled: Number(v[i][12]) || 0, cancelledT: Number(v[i][13]) || 0,
      status: String(v[i][14] || '') };
    break;
  }
  if (!rec) return { ok: false, error: 'none' };
  if (w.role !== 'admin' && rec.cashier.toLowerCase() !== String(w.user).toLowerCase()) return { ok: false, error: 'auth' };
  var orders = list_().filter(function (o) {
    return String(o.cashier || '').toLowerCase() === rec.cashier.toLowerCase() && Number(o.ts || 0) >= rec.from && Number(o.ts || 0) <= rec.to;
  });
  var mv = movSheet_().getDataRange().getValues(), moves = [];
  for (var j = 1; j < mv.length; j++) {
    if (String(mv[j][5]) !== rec.id) continue;
    moves.push({ kind: String(mv[j][1]), from: String(mv[j][2] || ''), to: String(mv[j][3] || ''),
      amount: Number(mv[j][4]) || 0, note: String(mv[j][6] || '') });
  }
  var cashT = treasuryFor_(rec.cashier, rec.cashier, 'cashier');
  var vou = vouchersFor_(cashT.id, rec.from, rec.to);
  var vsum = 0; vou.forEach(function (x) { vsum += Number(x.amount) || 0; });
  return { ok: true, close: rec, orders: orders, moves: moves, vouchers: vou, vouchersTotal: vsum, net: rec.total - vsum };
}

function approveClose_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = closes_();
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]) === String(d.id)) {
      if (String(v[i][14]) !== 'pending') return { ok: false, error: 'state' };
      sh.getRange(i + 1, 15).setValue(d.reject ? 'rejected' : 'approved');
      sh.getRange(i + 1, 17).setValue(new Date());
      sh.getRange(i + 1, 18).setValue(w.name || w.user);
      if (!d.reject) {
        var cash = treasuryFor_(String(v[i][1]), v[i][1], 'cashier');
        post_('close_credit', '', cash.id, Number(v[i][5]) || 0, v[i][0], 'ترحيل شيفت ' + v[i][0], w.name || w.user);
      }
      return { ok: true, id: v[i][0], amount: v[i][5] };
    }
  }
  return { ok: false, error: 'notfound' };
}
function treasSheet_() { return sheetNamed_('treasuries', ['id','name','owner','kind','created']); }
function movSheet_() { return sheetNamed_('movements', ['time','kind','from','to','amount','ref','note','by']); }

function treasuryFor_(user, name, kind) {
  var sh = treasSheet_();
  var v = sh.getDataRange().getValues();
  var key = String(user || '').toLowerCase();
  // resolve a display name to the canonical username first
  var rec = findUser_(user);
  if (!rec) {
    for (var k = 1; k < v.length; k++) if (String(v[k][1]).toLowerCase() === key && v[k][3] === 'cashier') { rec = { user: v[k][2], name: v[k][1] }; break; }
  }
  var owner = rec ? rec.user : String(user || '');
  var label = rec ? (rec.name || rec.user) : (name || user);
  for (var i = 1; i < v.length; i++) if (String(v[i][2]).toLowerCase() === String(owner).toLowerCase()) return { id: v[i][0], name: v[i][1] };
  var maxN = 0;
  for (var j = 1; j < v.length; j++) {
    var mm = String(v[j][0]).match(/^T(\d+)$/);
    if (mm) maxN = Math.max(maxN, Number(mm[1]));
  }
  var id = 'T' + (maxN + 1);
  sh.appendRow([id, label, owner, kind || 'cashier', new Date()]);
  return { id: id, name: label };
}
function adminTreasury_() { return treasuryFor_('admin', 'خزنة الأدمن', 'admin'); }

function balances_() {
  var sh = treasSheet_();
  var v = sh.getDataRange().getValues();
  var bal = {};
  for (var i = 1; i < v.length; i++) bal[v[i][0]] = { id: v[i][0], name: v[i][1], owner: v[i][2], kind: v[i][3], amount: 0 };
  var mv = movSheet_().getDataRange().getValues();
  for (var j = 1; j < mv.length; j++) {
    var amt = Number(mv[j][4]) || 0, from = String(mv[j][2] || ''), to = String(mv[j][3] || '');
    if (to && bal[to]) bal[to].amount += amt;
    if (from && bal[from]) bal[from].amount -= amt;
  }
  return bal;
}
function treasury_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var bal = balances_();
  var mv = movSheet_().getDataRange().getValues();
  var out = [];
  for (var j = 1; j < mv.length; j++) {
    out.push({ time: mv[j][0] ? new Date(mv[j][0]).getTime() : 0, kind: mv[j][1], from: mv[j][2], to: mv[j][3],
      amount: Number(mv[j][4]) || 0, ref: mv[j][5], note: mv[j][6], by: mv[j][7] });
  }
  return { ok: true, treasuries: bal, entries: out.reverse() };
}
function cashierTreasury_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var bal = balances_();
  var mine = null;
  Object.keys(bal).forEach(function (k) { if (String(bal[k].owner).toLowerCase() === String(w.user).toLowerCase()) mine = bal[k]; });
  return { ok: true, treasury: mine, pending: pendingFor_(w.user) };
}
function pendingFor_(user) {
  var v = closes_().getDataRange().getValues();
  var sum = 0, n = 0;
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][1]) !== String(user)) continue;
    if (String(v[i][14]) === 'pending') { sum += Number(v[i][5]) || 0; n++; }
  }
  return { count: n, total: sum };
}
function post_(kind, from, to, amount, ref, note, by) {
  movSheet_().appendRow([new Date(), kind, from || '', to || '', amount, ref || '', note || '', by || '']);
  return true;
}
function transfer_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = closes_();
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]) !== String(d.id)) continue;
    if (String(v[i][14]) !== 'approved' && String(v[i][14]) !== 'pending') return { ok: false, error: 'state' };
    var mv = movSheet_().getDataRange().getValues();
    for (var j = 1; j < mv.length; j++) if (String(mv[j][5]) === String(d.id) && String(mv[j][1]) === 'transfer') return { ok: false, error: 'done' };
    var cash = treasuryFor_(String(v[i][1]), v[i][1], 'cashier');
    var adm = adminTreasury_();
    var cashT0 = treasuryFor_(String(v[i][1]), String(v[i][1]), 'cashier');
    var vs = vouchersFor_(cashT0.id, v[i][2] ? new Date(v[i][2]).getTime() : 0, Date.now());
    var vsum0 = 0; vs.forEach(function (x) { vsum0 += x.amount; });
    var full = (Number(v[i][5]) || 0) - vsum0;
    var amt = d.amount === undefined || d.amount === '' ? full : Number(d.amount) || 0;
    if (amt <= 0) return { ok: false, error: 'amount' };
    if (amt > full) return { ok: false, error: 'over', max: full };
    post_('transfer', cash.id, adm.id, amt, d.id, 'تحويل ترحيل ' + d.id + (amt < full ? ' (جزئي)' : ''), w.name || w.user);
    if (amt >= full) sh.getRange(i + 1, 15).setValue('settled');
    return { ok: true, amount: amt, full: full, from: cash.name, to: adm.name };
  }
  return { ok: false, error: 'notfound' };
}
function voucher_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var amt = Number(d.amount) || 0;
  if (amt <= 0) return { ok: false, error: 'amount' };
  if (!String(d.note || '').trim()) return { ok: false, error: 'note' };
  var bal = balances_();
  var src;
  if (d.treasury) {
    if (!bal[d.treasury]) return { ok: false, error: 'treasury' };
    src = { id: d.treasury, name: bal[d.treasury].name };
  } else {
    src = adminTreasury_();
    bal = balances_();
  }
  var have = bal[src.id] ? bal[src.id].amount : 0;
  if (have < amt) {
    // a cashier's drawer can be short until the shift is closed: allow it while a shift is open
    var owner = bal[src.id] ? bal[src.id].owner : '';
    var openShift = owner ? shiftOf_(owner) : null;
    var pend = owner ? pendingFor_(owner) : { total: 0 };
    if (!(openShift && (have + (pend.total || 0) + 100000 >= amt))) return { ok: false, error: 'funds', balance: have };
  }
  var no = 'V' + (movSheet_().getLastRow());
  post_('voucher', src.id, '', amt, no, 'إذن صرف: ' + String(d.note) + (d.taker ? ' — استلمها: ' + String(d.taker) : ''), w.name || w.user);
  return { ok: true, amount: amt, no: no, from: src.name, treasury: src.id };
}

function vouchersFor_(treasuryId, from, to) {
  var mv = movSheet_().getDataRange().getValues();
  var out = [];
  for (var j = 1; j < mv.length; j++) {
    if (String(mv[j][1]) !== 'voucher') continue;
    if (String(mv[j][2]) !== String(treasuryId)) continue;
    var t = mv[j][0] ? new Date(mv[j][0]).getTime() : 0;
    if (from && t < from) continue;
    if (to && t > to) continue;
    out.push({ no: mv[j][5], amount: Number(mv[j][4]) || 0, note: mv[j][6], time: t, by: mv[j][7] });
  }
  return out;
}
function reverse_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var mv = movSheet_().getDataRange().getValues();
  var idx = Number(d.row);
  if (!idx || idx < 2 || idx > mv.length) return { ok: false, error: 'row' };
  var r = mv[idx - 1];
  if (String(r[1]) === 'reverse') return { ok: false, error: 'state' };
  post_('reverse', r[3], r[2], Number(r[4]) || 0, 'R' + idx, 'عكس حركة: ' + String(r[6] || r[1]), w.name || w.user);
  return { ok: true };
}

/* ---------- treasury management (admin) ---------- */

function tlist_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var v = users_().getDataRange().getValues();
  var bal = balances_();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][2]) === 'admin') continue;
    var u = String(v[i][0]);
    var mine = null;
    Object.keys(bal).forEach(function (k) { if (String(bal[k].owner).toLowerCase() === u.toLowerCase()) mine = bal[k]; });
    var sh = shiftOf_(u);
    out.push({ user: u, name: v[i][1], active: String(v[i][5]) !== 'x',
      balance: mine ? mine.amount : 0, shiftOpen: !!sh, shiftStart: sh ? sh.start : 0 });
  }
  var adm = adminTreasury_();
  out.push({ user: 'admin', name: 'خزنة الأدمن', active: true, admin: true,
    balance: bal[adm.id] ? bal[adm.id].amount : 0, shiftOpen: false, shiftStart: 0 });
  return { ok: true, treasuries: out };
}


/* ---------- shop open / closed ---------- */

function shopStateOut_() {
  var st = shopState_();
  return { ok: true, open: st.open, manual: st.manual, onShift: st.onShift };
}
function shopSet_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var p = PropertiesService.getScriptProperties();
  if (String(d.closed) === '1') p.setProperty('SHOP_CLOSED', '1');
  else p.deleteProperty('SHOP_CLOSED');
  return shopStateOut_();
}

/* ---------- delivery places (name + fee, set by the shop) ---------- */

function placesList_() {
  var v = places_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!String(v[i][0] || '').trim()) continue;
    out.push({ place: String(v[i][0]).trim(), fee: Number(v[i][1]) || 0 });
  }
  return out;
}
function placeByName_(name) {
  var n = String(name || '').trim().toLowerCase();
  var l = placesList_();
  for (var i = 0; i < l.length; i++) if (l[i].place.toLowerCase() === n) return l[i];
  return null;
}
function padd_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var name = String(d.place || '').trim();
  var fee = Number(d.fee);
  if (!name) return { ok: false, error: 'place' };
  if (!isFinite(fee) || fee < 0) return { ok: false, error: 'fee' };
  if (placeByName_(name)) return { ok: false, error: 'dup' };
  places_().appendRow([name, fee]);
  return { ok: true, places: placesList_() };
}
function pedit_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var oldn = String(d.old || '').trim().toLowerCase();
  var name = String(d.place || '').trim();
  var fee = Number(d.fee);
  if (!name) return { ok: false, error: 'place' };
  if (!isFinite(fee) || fee < 0) return { ok: false, error: 'fee' };
  var sh = places_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0] || '').trim().toLowerCase() === oldn) {
      sh.getRange(i + 1, 1, 1, 2).setValues([[name, fee]]);
      return { ok: true, places: placesList_() };
    }
  }
  return { ok: false, error: 'none' };
}
function pdel_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var n = String(d.place || '').trim().toLowerCase();
  var sh = places_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0] || '').trim().toLowerCase() === n) { sh.deleteRow(i + 1); return { ok: true, places: placesList_() }; }
  }
  return { ok: false, error: 'none' };
}

function tadd_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var u = String(d.user || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (!u) return { ok: false, error: 'user' };
  if (u === 'admin') return { ok: false, error: 'dup' };
  if (findUser_(u)) return { ok: false, error: 'dup' };
  if (!String(d.pw || '').length) return { ok: false, error: 'pw' };
  var salt = salt_();
  users_().appendRow([u, String(d.name || ('خزنة ' + u)), 'cashier', salt, hash_(String(d.pw), salt), '', new Date()]);
  treasuryFor_(u, String(d.name || ('خزنة ' + u)), 'cashier');
  return { ok: true, user: u };
}

function tedit_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var oldU = String(d.old || '').trim().toLowerCase();
  var rec = findUser_(oldU);
  if (!rec || String(rec.role) === 'admin') return { ok: false, error: 'notfound' };
  var newU = String(d.user || oldU).trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (!newU) return { ok: false, error: 'user' };
  if (newU !== oldU && findUser_(newU)) return { ok: false, error: 'dup' };
  var sh = users_();
  sh.getRange(rec.row, 1).setValue(newU);
  if (d.name !== undefined) sh.getRange(rec.row, 2).setValue(String(d.name));
  if (d.active !== undefined) sh.getRange(rec.row, 6).setValue(d.active ? '' : 'x');
  if (d.pw) { var s2 = salt_(); sh.getRange(rec.row, 4).setValue(s2); sh.getRange(rec.row, 5).setValue(hash_(String(d.pw), s2)); }
  // the treasury, its history and its open shift follow the number
  var tv = treasSheet_().getDataRange().getValues();
  for (var i = 1; i < tv.length; i++) {
    if (String(tv[i][2]).toLowerCase() === oldU) {
      treasSheet_().getRange(i + 1, 3).setValue(newU);
      if (d.name !== undefined) treasSheet_().getRange(i + 1, 2).setValue(String(d.name));
    }
  }
  if (newU !== oldU) {
    var ov = sh_().getDataRange();
    var vals = ov.getValues();
    for (var r = 1; r < vals.length; r++) {
      if (String(vals[r][13]).toLowerCase() === oldU) sh_().getRange(r + 1, 14).setValue(newU);
    }
    var cv = closes_().getDataRange().getValues();
    for (var c = 1; c < cv.length; c++) {
      if (String(cv[c][1]).toLowerCase() === oldU) closes_().getRange(c + 1, 2).setValue(newU);
    }
    var raw = PropertiesService.getScriptProperties().getProperty(shiftKey_(oldU));
    if (raw) {
      PropertiesService.getScriptProperties().setProperty(shiftKey_(newU), raw);
      PropertiesService.getScriptProperties().deleteProperty(shiftKey_(oldU));
    }
    var mv = movSheet_().getDataRange().getValues();
    for (var m = 1; m < mv.length; m++) {
      if (String(mv[m][3]).toLowerCase() === oldU || String(mv[m][6] || '').indexOf(oldU) >= 0) {
        if (String(mv[m][3]).toLowerCase() === oldU) movSheet_().getRange(m + 1, 4).setValue(newU);
      }
    }
  }
  return { ok: true, user: newU };
}

function tdel_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var u = String(d.user || '').trim().toLowerCase();
  var rec = findUser_(u);
  if (!rec || String(rec.role) === 'admin') return { ok: false, error: 'notfound' };
  var bal = balances_();
  var money = 0;
  Object.keys(bal).forEach(function (k) { if (String(bal[k].owner).toLowerCase() === u) money = bal[k].amount; });
  var hasOrders = false;
  rows_().forEach(function (o) { if (String(o.cashier || '').toLowerCase() === u) hasOrders = true; });
  var hasCloses = false;
  var cv = closes_().getDataRange().getValues();
  for (var c = 1; c < cv.length; c++) if (String(cv[c][1]).toLowerCase() === u) hasCloses = true;
  if (money !== 0 || hasOrders || hasCloses) return { ok: false, error: 'has', balance: money };
  users_().deleteRow(rec.row);
  var tv = treasSheet_().getDataRange().getValues();
  for (var i = tv.length - 1; i >= 1; i--) if (String(tv[i][2]).toLowerCase() === u) treasSheet_().deleteRow(i + 1);
  return { ok: true };
}

function mypw_(d) {
  var w = who_(d.token);
  if (!w) return { ok: false, error: 'auth' };
  var cur = String(d.old || ''), np = String(d['new'] || '');
  if (np.length < 4) return { ok: false, error: 'short' };
  var rec = findUser_(w.user);
  if (!rec) return { ok: false, error: 'notfound' };
  if (hash_(cur, rec.salt) !== String(rec.hash)) return { ok: false, error: 'old' };
  var salt = salt_();
  users_().getRange(rec.row, 4).setValue(salt);
  users_().getRange(rec.row, 5).setValue(hash_(np, salt));
  return { ok: true };
}

function claimUnassigned_(user) {
  try {
    var sh = sh_();
    var v = sh.getDataRange().getValues();
    for (var r = 1; r < v.length; r++) {
      if (String(v[r][11]) === 'x') continue;
      if (String(v[r][13] || '').trim() !== '') continue;
      sh.getRange(r + 1, 14).setValue(user);
    }
  } catch (e) {}
}

function onShiftList_() {
  var v = users_().getDataRange().getValues();
  var open = [];
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][2]) !== 'cashier') continue;
    if (String(v[i][5]) === 'x') continue;
    if (shiftOf_(String(v[i][0]))) open.push(String(v[i][0]));
  }
  return open;
}
function onShift_() {
  var open = onShiftList_();
  return open.length === 1 ? open[0] : '';
}
/* the shop is open only while a cashier is on shift, and never while the admin
   has set it closed by hand; the manual closed wins over any shift */
function shopClosedManual_() {
  return PropertiesService.getScriptProperties().getProperty('SHOP_CLOSED') === '1';
}
function shopState_() {
  var on = onShiftList_();
  var manual = shopClosedManual_();
  return { open: !manual && on.length > 0, manual: manual ? 'closed' : 'auto', onShift: on.length };
}


var BRIDGE_KEY = 'bk_bxZEszJdIv2aloNMdMA7CSZKGbdP5Hg-';

/* المكان (الفرع): قيمة واحدة ثابتة على كل طلب وكل قفل شيفت. مفيش كود بيفرّع على إن فيه فرع واحد:
   لو النسخة بقى لها فرعين يوم من الأيام، دي خانة بتتملى مش جدول بيتعاد بناؤه. */
function loc_() {
  var v = PropertiesService.getScriptProperties().getProperty('LOCATION');
  return v ? String(v) : 'الفرع';
}
/* ---------- الترحيل: the day, per cashier, and what actually moved ---------- */
function settle_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var from = Number(d.from || 0), to = Number(d.to || 0);
  if (!from || !to) return { ok: false, error: 'range' };
  var bal = balances_();
  var users = [], uv = users_().getDataRange().getValues();
  for (var i = 1; i < uv.length; i++) {
    if (String(uv[i][5]) === 'x') continue;
    if (String(uv[i][2]) !== 'cashier') continue;
    users.push({ user: String(uv[i][0]), name: String(uv[i][1]) });
  }
  var orders = rows_().filter(function (o) { return o.ts >= from && o.ts < to; });
  var cv = closes_().getDataRange().getValues();
  var mv = movSheet_().getDataRange().getValues();
  var out = [];
  users.forEach(function (u) {
    var dayTotal = 0, cnt = 0, canc = 0, paid = 0;
    orders.forEach(function (o) {
      if (String(o.cashier || '').toLowerCase() !== u.user.toLowerCase()) return;
      var t = Number(o.total) || 0;
      if (isCancel_(o.status)) { canc += t; return; }
      cnt++; dayTotal += t;
      if (String(o.status || '') === 'سداد') paid += t;
    });
    var cls = [], transferred = 0;
    for (var i2 = 1; i2 < cv.length; i2++) {
      if (String(cv[i2][1]).toLowerCase() !== u.user.toLowerCase()) continue;
      var cto = cv[i2][3] ? new Date(cv[i2][3]).getTime() : 0;
      if (cto < from || cto >= to) continue;
      var tid = String(cv[i2][0]), moved = 0, done = false;
      for (var j = 1; j < mv.length; j++) {
        if (String(mv[j][5]) !== tid) continue;
        if (String(mv[j][1]) === 'transfer') { moved += Number(mv[j][4]) || 0; done = true; }
      }
      var vou = vouchersFor_(treasuryFor_(u.user, u.user, 'cashier').id, cv[i2][2] ? new Date(cv[i2][2]).getTime() : 0, Date.now());
      var vsum = 0; vou.forEach(function (x) { vsum += Number(x.amount) || 0; });
      transferred += moved;
      cls.push({ id: tid, total: Number(cv[i2][5]) || 0, vouchers: vsum, net: (Number(cv[i2][5]) || 0) - vsum,
        status: String(cv[i2][14] || ''), moved: moved, done: done });
    }
    var riderHeld = 0, cashTotal = 0;
    var byPay = { 'كاش': 0, 'انستاباي': 0, 'فيزا': 0, 'محفظة': 0 };
    orders.forEach(function (o) {
      if (String(o.cashier || '').toLowerCase() !== u.user.toLowerCase()) return;
      if (isCancel_(o.status)) return;
      var t2 = Number(o.total) || 0;
      var isCash = !o.pay || o.pay === 'كاش';
      if (isCash) cashTotal += t2;
      var pk = o.pay || 'كاش';
      if (byPay[pk] === undefined) byPay[pk] = 0;
      byPay[pk] += t2;
      if (normType_(o.type) !== 'دليفري') return;
      if (!String(o.rider || '').trim()) return;
      if (String(o.riderPaid || '')) return;
      if (!isCash) return;
      riderHeld += t2;
    });
    var cash = treasuryFor_(u.user, u.user, 'cashier');
    var till = bal[cash.id] ? bal[cash.id].amount : 0;
    out.push({ user: u.user, name: u.name, count: cnt, paid: paid, dayTotal: dayTotal, cancelled: canc,
      byPay: byPay, cashTotal: cashTotal, riderHeld: riderHeld, tillExpected: cashTotal - riderHeld,
      closes: cls, transferred: transferred, till: till, diff: (cashTotal - riderHeld) - transferred });
  });
  var a = adminTreasury_();
  var rc = riderCash_(from, to, false), riders = [];
  Object.keys(rc).forEach(function (k) { riders.push(rc[k]); });
  riders.sort(function (x, y) { return y.total - x.total; });
  var rcAll = riderCash_(from, to, true), ridersAll = [];
  Object.keys(rcAll).forEach(function (k) { ridersAll.push(rcAll[k]); });
  return { ok: true, from: from, to: to, cashiers: out, riders: riders, ridersAll: ridersAll,
    admin: bal[a.id] ? bal[a.id].amount : 0 };
}
function settlePay_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var user = String(d.user || '');
  var cu = findUser_(user);
  if (!cu || String(cu.role) !== 'cashier') return { ok: false, error: 'user' };
  var cash = treasuryFor_(String(cu.user), String(cu.user), 'cashier');
  var adm = adminTreasury_();
  var bal = balances_();
  var have = bal[cash.id] ? bal[cash.id].amount : 0;
  var amt = (d.amount === undefined || d.amount === '' || d.amount === null) ? have : Number(d.amount);
  if (!isFinite(amt) || amt <= 0) return { ok: false, error: 'amount' };
  if (amt > have) return { ok: false, error: 'money', have: have };
  var ref = 'S' + Date.now();
  post_('transfer', cash.id, adm.id, amt, ref, 'ترحيل ' + String(cu.name || cu.user), w.name || w.user);
  return { ok: true, moved: amt, ref: ref, left: have - amt };
}

/* ---------- repair: one treasury per owner, and the admin treasury is the one money moved into ---------- */
function fixTreas_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = treasSheet_();
  var v = sh.getDataRange().getValues();
  var before = v.slice(1).map(function (r) { return [String(r[0]), String(r[1]), String(r[2]), String(r[3])]; });
  var mv = movSheet_().getDataRange().getValues(), counts = {};
  for (var i = 1; i < mv.length; i++) {
    if (String(mv[i][1]) !== 'transfer') continue;
    var to = String(mv[i][3] || '');
    if (to) counts[to] = (counts[to] || 0) + 1;
  }
  var adminId = '';
  Object.keys(counts).forEach(function (k) { if (!adminId || counts[k] > counts[adminId]) adminId = k; });
  if (d.apply !== true && String(d.apply) !== '1') return { ok: true, dry: true, adminId: adminId, rows: before };
  // one row per id, keeping the first (top) one; and no row for an owner that no longer exists
  var seen = {};
  for (var r = v.length - 1; r >= 1; r--) {
    var id = String(v[r][0] || '');
    var own = String(v[r][2] || '').toLowerCase();
    if (!id) { sh.deleteRow(r + 1); continue; }
    if (seen[id]) { sh.deleteRow(r + 1); continue; }
    seen[id] = 1;
    if (id === adminId) continue;
    if (!own) { sh.deleteRow(r + 1); continue; }
    if (own !== 'admin' && !findUser_(own)) { sh.deleteRow(r + 1); continue; }
  }
  var v2 = sh.getDataRange().getValues(), adminRow = 0;
  for (var m = 1; m < v2.length; m++) if (String(v2[m][0]) === adminId) adminRow = m + 1;
  if (adminRow) sh.getRange(adminRow, 2, 1, 3).setValues([['خزنة الأدمن', 'admin', 'admin']]);
  else {
    var maxN = 0;
    for (var q = 1; q < v2.length; q++) { var mm2 = String(v2[q][0]).match(/^T(\d+)$/); if (mm2) maxN = Math.max(maxN, Number(mm2[1])); }
    sh.appendRow([adminId || ('T' + (maxN + 1)), 'خزنة الأدمن', 'admin', 'admin', new Date()]);
  }
  // a transfer from a treasury to itself is not money moving: drop those lines
  var mvx = movSheet_(), mv2 = mvx.getDataRange().getValues(), selfMoves = 0;
  for (var z = mv2.length - 1; z >= 1; z--) {
    var f0 = String(mv2[z][2] || ''), t0 = String(mv2[z][3] || '');
    if (f0 && t0 && f0 === t0) { mvx.deleteRow(z + 1); selfMoves++; }
  }
  var v3 = sh.getDataRange().getValues();
  return { ok: true, apply: true, adminId: adminId, selfMoves: selfMoves, before: before,
    after: v3.slice(1).map(function (r) { return [String(r[0]), String(r[1]), String(r[2]), String(r[3])]; }) };
}

/* ---------- العملاء: a phone number is the customer, and the points are the server's ---------- */
var CUST_SHEET = 'customers';
function custs_() { return sheetNamed_(CUST_SHEET, ['phone', 'name', 'points', 'spent', 'orders', 'last', 'created']); }
function pointRate_() {
  var r = Number(PropertiesService.getScriptProperties().getProperty('POINT_RATE')) || 0;
  return r > 0 ? r : 10;
}
function phoneKey_(v) {
  var d = String(v || '').replace(/[^0-9]/g, '');
  d = d.replace(/^0+/, '');                 // 01099998888 and 1099998888 are the same customer
  if (d.length > 10) d = d.slice(-10);
  return d;
}
function custFind_(phone) {
  var want = phoneKey_(phone);
  if (!want) return null;
  var v = custs_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (phoneKey_(v[i][0]) !== want) continue;
    return { row: i + 1, phone: String(v[i][0]), name: String(v[i][1] || ''), points: Number(v[i][2]) || 0,
      spent: Number(v[i][3]) || 0, orders: Number(v[i][4]) || 0, last: v[i][5] || '' };
  }
  return null;
}
function custTouch_(phone, name, amount) {
  var ph = phoneKey_(phone);
  if (!ph) return null;
  var sh = custs_();
  var rec = custFind_(ph);
  var rate = pointRate_();
  var pts = Math.floor((Number(amount) || 0) / rate);
  if (!rec) {
    sh.appendRow([ph, String(name || ''), pts, Number(amount) || 0, 1, new Date(), new Date()]);
    sh.getRange(sh.getLastRow(), 1).setNumberFormat('@');
    return { phone: ph, points: pts, added: pts };
  }
  var np = rec.points + pts;
  sh.getRange(rec.row, 2).setValue(String(name || rec.name || ''));
  sh.getRange(rec.row, 3).setValue(np);
  sh.getRange(rec.row, 4).setValue(rec.spent + (Number(amount) || 0));
  sh.getRange(rec.row, 5).setValue(rec.orders + 1);
  sh.getRange(rec.row, 6).setValue(new Date());
  return { phone: ph, points: np, added: pts };
}
function cust_(d) {
  if (!who_(d.token)) return { ok: false, error: 'auth' };
  var rec = custFind_(d.phone);
  if (!rec) return { ok: false, error: 'none' };
  var mine = rows_().filter(function (o) { return phoneKey_(o.phone) === phoneKey_(d.phone); });
  mine.sort(function (a, b) { return b.ts - a.ts; });
  return { ok: true, customer: rec, rate: pointRate_(),
    recent: mine.slice(0, 8).map(function (o) { return { id: o.id, time: o.time, total: Number(o.total) || 0, type: normType_(o.type), status: o.status }; }) };
}
function custDel_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var rec = custFind_(d.phone);
  if (!rec) return { ok: false, error: 'none' };
  custs_().deleteRow(rec.row);
  return { ok: true };
}
function custList_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var v = custs_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!String(v[i][0] || '').trim()) continue;
    out.push({ phone: String(v[i][0]), name: String(v[i][1] || ''), points: Number(v[i][2]) || 0,
      spent: Number(v[i][3]) || 0, orders: Number(v[i][4]) || 0 });
  }
  out.sort(function (a, b) { return b.spent - a.spent; });
  return { ok: true, customers: out.slice(0, 300), rate: pointRate_() };
}
function custAdj_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var rec = custFind_(d.phone);
  if (!rec) return { ok: false, error: 'none' };
  var pts = Number(d.points) || 0;
  var np = Math.max(0, rec.points + pts);
  custs_().getRange(rec.row, 3).setValue(np);
  return { ok: true, points: np };
}
/* تكلفة الصنف لهندسة المنيو: بتتحفظ على السيرفر، والهامش بيتحسب منها */
function menuCost_(d) {
  if (!requireAdmin_(d)) return { ok: false, error: 'auth' };
  var name = String(d.name || '').trim();
  if (!name) return { ok: false, error: 'name' };
  var p = PropertiesService.getScriptProperties();
  var costs = {};
  try { var s0 = p.getProperty('MENU_COSTS'); if (s0) costs = JSON.parse(s0); } catch (e) {}
  var c = Number(d.cost) || 0;
  if (c < 0) return { ok: false, error: 'cost' };
  if (c === 0) delete costs[name]; else costs[name] = c;
  p.setProperty('MENU_COSTS', JSON.stringify(costs));
  return { ok: true, name: name, cost: c };
}
function custRate_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var r = Number(d.rate) || 0;
  if (r < 1 || r > 1000) return { ok: false, error: 'rate' };
  PropertiesService.getScriptProperties().setProperty('POINT_RATE', String(r));
  return { ok: true, rate: r };
}

/* ---------- الرُكّاب: a delivery order carries the rider who took it, and his cash is not the till's ---------- */
var RIDERS_SHEET = 'riders';
function riders_() { return sheetNamed_(RIDERS_SHEET, ['name', 'phone', 'active', 'created']); }
function riderList_(all) {
  var v = riders_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!String(v[i][0] || '').trim()) continue;
    var active = String(v[i][2]) !== 'x';
    if (!active && !all) continue;
    out.push({ name: String(v[i][0]), phone: String(v[i][1] || ''), active: active });
  }
  return out;
}
function riderExists_(name) {
  var want = String(name || '').trim();
  if (!want) return false;
  var v = riders_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim() === want && String(v[i][2]) !== 'x') return true;
  }
  return false;
}
function rlist_(d) {
  var w = who_(d.token);
  if (!w) return { ok: false, error: 'auth' };
  return { ok: true, riders: riderList_(w.role === 'admin') };
}
function radd_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var name = String(d.name || '').trim();
  if (name.length < 2) return { ok: false, error: 'name' };
  var sh = riders_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]).trim() === name) return { ok: false, error: 'dup' };
  sh.appendRow([name, String(d.phone || ''), 'on', new Date()]);
  sh.getRange(sh.getLastRow(), 1, 1, 2).setNumberFormat('@');
  return { ok: true, name: name };
}
function rstop_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var sh = riders_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim() !== String(d.name || '').trim()) continue;
    sh.getRange(i + 1, 3).setValue(d.on === false || d.on === 'false' ? 'x' : 'on');
    return { ok: true };
  }
  return { ok: false, error: 'none' };
}
function rdel_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var name = String(d.name || '').trim();
  var has = false;
  rows_().forEach(function (o) { if (String(o.rider || '') === name) has = true; });
  if (has) return { ok: false, error: 'has' };
  var sh = riders_(), v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]).trim() === name) sh.deleteRow(i + 1);
  return { ok: true };
}
/* the rider's cash for a range: delivery orders that are paid, not cancelled, and not yet handed over */
function riderCash_(from, to, includeHanded) {
  var out = {};
  rows_().forEach(function (o) {
    if (normType_(o.type) !== 'دليفري') return;
    if (o.ts < from || o.ts >= to) return;
    if (isCancel_(o.status)) return;
    if (String(o.status || '') !== 'سداد') return;
    var nm = String(o.rider || '').trim();
    if (!nm) return;
    if (!includeHanded && o.riderPaid) return;
    if (!out[nm]) out[nm] = { rider: nm, count: 0, total: 0 };
    out[nm].count++;
    out[nm].total += Number(o.total) || 0;
  });
  return out;
}
function riderPay_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var name = String(d.rider || '').trim();
  if (!name) return { ok: false, error: 'rider' };
  var from = Number(d.from || 0), to = Number(d.to || 0);
  if (!from || !to) return { ok: false, error: 'range' };
  var sh = sh_(), v = sh.getDataRange().getValues();
  var sum = 0, ids = [];
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][11]) === 'x') continue;
    if (normType_(v[i][2]) !== 'دليفري') continue;
    var ts = v[i][0] instanceof Date ? v[i][0].getTime() : new Date(String(v[i][0])).getTime();
    if (ts < from || ts >= to) continue;
    if (normStatus_(v[i][10]) !== 'سداد') continue;
    var payCell = String(v[i][22] || '').trim();
    if (payCell && payCell !== 'كاش') continue;          // a card or wallet order has no cash for the rider
    if (String(v[i][20] || '').trim() !== name) continue;
    if (String(v[i][21] || '')) continue;
    var amt = Number(v[i][8]) || 0;
    sum += amt; ids.push(i + 1);
  }
  if (!ids.length) return { ok: false, error: 'none' };
  var adm = adminTreasury_();
  var stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM HH:mm');
  post_('rider_pay', '', adm.id, sum, 'RP' + stamp.replace(/[^0-9]/g, ''), 'تحصيل من الراكب ' + name, w.name || w.user);
  ids.forEach(function (r) { sh.getRange(r, 22).setValue(new Date()); });
  return { ok: true, rider: name, amount: sum, orders: ids.length };
}

/* ---------- خريطة الترابيزات: the table number already on the order is the truth ---------- */
function tablesList_() {
  var raw = PropertiesService.getScriptProperties().getProperty('TABLES') || '';
  var out = [];
  String(raw).split(',').forEach(function (x) { var n = String(x).trim(); if (n) out.push(n); });
  if (!out.length) for (var i = 1; i <= 12; i++) out.push(String(i));
  return out;
}
function liveDineOrders_() {
  var from = 0;
  var out = {};
  rows_().forEach(function (o) {
    if (normType_(o.type) !== 'صالة') return;
    if (isCancel_(o.status)) return;
    if (normStatus_(o.status) === 'سداد') return;      // a paid table is free again
    var t = String(o.table || '').trim();
    if (!t) return;
    if (!out[t]) out[t] = o;                            // the oldest open order owns the table
  });
  return out;
}
function tmap_(d) {
  if (!who_(d.token)) return { ok: false, error: 'auth' };
  var nums = tablesList_(), live = liveDineOrders_();
  var extra = Object.keys(live).filter(function (t) { return nums.indexOf(t) < 0; });
  extra.sort(function (a, b) { return Number(a) - Number(b); });
  var all = nums.concat(extra);
  var tables = all.map(function (t) {
    var o = live[t];
    return { num: t, busy: !!o, order: o ? { id: o.id, row: o.row, total: Number(o.total) || 0, items: o.items, time: o.time, status: o.status } : null };
  });
  return { ok: true, tables: tables, free: tables.filter(function (x) { return !x.busy; }).length };
}
function tcount_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var n = Number(d.count) || 0;
  if (n < 1 || n > 99) return { ok: false, error: 'count' };
  var list = [];
  for (var i = 1; i <= n; i++) list.push(String(i));
  PropertiesService.getScriptProperties().setProperty('TABLES', list.join(','));
  return { ok: true, count: n };
}
function tmove_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var from = String(d.from || '').trim(), to = String(d.to || '').trim();
  if (!from || !to || from === to) return { ok: false, error: 'table' };
  var live = liveDineOrders_();
  var o = live[from];
  if (!o) return { ok: false, error: 'free' };
  if (live[to]) return { ok: false, error: 'busy' };
  var sh = sh_();
  sh.getRange(o.row, 4).setNumberFormat('@').setValue(to);
  try { audit_(w, 'tmove', { from: from, to: to, order: o.id }); } catch (e) {}
  return { ok: true, id: o.id, from: from, to: to };
}
function tmerge_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var from = String(d.from || '').trim(), to = String(d.to || '').trim();
  if (!from || !to || from === to) return { ok: false, error: 'table' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var live = liveDineOrders_();
    var a = live[from], b = live[to];
    if (!a || !b) return { ok: false, error: 'free' };
    if (a.coupon || b.coupon) return { ok: false, error: 'coupon' };
    var sh = sh_();
    // re-price the combined order from the server's own list, so the total is never the browser's arithmetic
    var merged = String(b.items || '') + ' | ' + String(a.items || '');
    var items = [];
    merged.split('|').forEach(function (part) {
      var m = String(part).match(/(\d+)\s*×\s*(.+?)\s*=\s*(\d+)/);
      if (!m) return;
      items.push({ name: String(m[2]).trim(), qty: Number(m[1]) || 0 });
    });
    var pr = priceItems_(items);
    if (!pr.ok) return pr;
    var fee = Number(b.fee) || 0;
    var total = pr.sum + fee;
    sh.getRange(b.row, 8).setValue(itemsText_(pr.items));
    sh.getRange(b.row, 9).setValue(total);
    sh.getRange(b.row, 10).setValue(String(b.note || '') + (b.note ? ' | ' : '') + 'مدموج من ' + String(a.id || ''));
    sh.getRange(a.row, 12).setValue('x');
    sh.getRange(a.row, 10).setValue(String(a.note || '') + (a.note ? ' | ' : '') + 'مدموج في ' + String(b.id || ''));
    try { audit_(w, 'tmerge', { from: from, to: to, into: b.id, from_id: a.id, total: total }); } catch (e) {}
    return { ok: true, id: b.id, total: total, moved: a.id };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* ---------- تذكرة المطبخ: fired once per order, and the server is the one that says once ---------- */
function kticket_(d) {
  var w = who_(d.token); if (!w) return { ok: false, error: 'auth' };
  var sh = sh_();
  var v = sh.getDataRange().getValues();
  var row = Number(d.row) || 0;
  if (!row && d.id) {
    for (var i = 1; i < v.length; i++) if (String(v[i][1]) === String(d.id)) { row = i + 1; break; }
  }
  if (!row || row < 2 || row > v.length) return { ok: false, error: 'none' };
  if (String(sh.getRange(row, 20).getValue() || '')) return { ok: true, first: false };
  sh.getRange(row, 20).setValue(new Date());
  var r = v[row - 1];
  return { ok: true, first: true, order: { id: String(r[1]), type: normType_(r[2]), table: String(r[3] || ''),
    name: String(r[4] || ''), items: String(r[7] || ''), note: String(r[9] || ''),
    time: r[0] ? Utilities.formatDate(new Date(r[0]), 'Africa/Cairo', 'HH:mm') : '' } };
}

/* ---------- الكوبونات: the server decides, the cashier only types the code ---------- */
var COUPONS_SHEET = 'coupons';
function coupons_() { return sheetNamed_(COUPONS_SHEET, ['code', 'kind', 'value', 'from', 'to', 'limit', 'used', 'active', 'created']); }
function dayStr_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, 'Africa/Cairo', 'yyyy-MM-dd');
  var t = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  return t;
}
function couponFind_(code) {
  var want = String(code || '').trim().toUpperCase();
  if (!want) return null;
  var v = coupons_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() !== want) continue;
    return { row: i + 1, code: String(v[i][0]), kind: String(v[i][1] || 'percent'), value: Number(v[i][2]) || 0,
      from: dayStr_(v[i][3]), to: dayStr_(v[i][4]), limit: Number(v[i][5]) || 0, used: Number(v[i][6]) || 0,
      active: String(v[i][7]) !== 'x' && String(v[i][7]) !== 'false' };
  }
  return null;
}
function couponCheck_(c, subtotal) {
  if (!c) return { ok: false, error: 'nocoupon' };
  if (!c.active) return { ok: false, error: 'stopped' };
  var today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  if (c.from && today < c.from) return { ok: false, error: 'early', from: c.from };
  if (c.to && today > c.to) return { ok: false, error: 'expired', to: c.to };
  if (c.limit > 0 && c.used >= c.limit) return { ok: false, error: 'usedup' };
  var disc = c.kind === 'percent' ? Math.round(subtotal * c.value / 100) : Math.round(c.value);
  if (disc > subtotal) disc = subtotal;
  if (disc <= 0) return { ok: false, error: 'zero' };
  return { ok: true, code: c.code, kind: c.kind, value: c.value, discount: disc, subtotal: subtotal };
}
function clist_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var v = coupons_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!String(v[i][0] || '').trim()) continue;
    out.push({ code: String(v[i][0]), kind: String(v[i][1] || 'percent'), value: Number(v[i][2]) || 0,
      from: dayStr_(v[i][3]), to: dayStr_(v[i][4]), limit: Number(v[i][5]) || 0, used: Number(v[i][6]) || 0,
      active: String(v[i][7]) !== 'x' && String(v[i][7]) !== 'false' });
  }
  return { ok: true, coupons: out };
}
function cadd_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var code = String(d.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9\-]{2,20}$/.test(code)) return { ok: false, error: 'code' };
  var kind = String(d.kind || 'percent') === 'fixed' ? 'fixed' : 'percent';
  var value = Number(d.value) || 0;
  if (value <= 0) return { ok: false, error: 'value' };
  if (kind === 'percent' && value > 100) return { ok: false, error: 'value' };
  var from = dayStr_(d.from), to = dayStr_(d.to);
  if (from && to && to < from) return { ok: false, error: 'range' };
  var sh = coupons_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() === code) return { ok: false, error: 'dup' };
  }
  sh.appendRow([code, kind, value, from, to, Number(d.limit) || 0, 0, 'on', new Date()]);
  sh.getRange(sh.getLastRow(), 1).setNumberFormat('@');
  return { ok: true, code: code };
}
function cstop_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var c = couponFind_(d.code);
  if (!c) return { ok: false, error: 'none' };
  coupons_().getRange(c.row, 8).setValue(d.on === false || d.on === 'false' ? 'x' : 'on');
  return { ok: true, code: c.code };
}
function couponDel_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var c = couponFind_(d.code);
  if (!c) return { ok: false, error: 'none' };
  coupons_().deleteRow(c.row);
  return { ok: true, code: c.code };
}
function ccheck_(d) {
  if (!who_(d.token)) return { ok: false, error: 'auth' };
  var pr = priceItems_(d.items);
  if (!pr.ok) return pr;
  var c = couponFind_(d.code);
  var r = couponCheck_(c, pr.sum);
  if (!r.ok) return r;
  var fee = 0;
  if (d.mode === 'delivery' && d.place) { var pp = placeByName_(d.place); if (pp) fee = pp.fee; }
  r.total = pr.sum + fee - r.discount;
  return r;
}

/* ---------- التقارير: one pass over the day, every figure reconciling ---------- */
function report_(d) {
  var w = requireAdmin_(d); if (!w) return { ok: false, error: 'auth' };
  var from = Number(d.from || 0), to = Number(d.to || 0);
  if (!from || !to) return { ok: false, error: 'range' };
  var all = rows_().filter(function (o) { return o.ts >= from && o.ts < to; });
  var live = all.filter(function (o) { return !isCancel_(o.status); });
  var canc = all.filter(function (o) { return isCancel_(o.status); });
  var prices = menuPrices_() || {};
  var costs = {};
  try { var cs = PropertiesService.getScriptProperties().getProperty('MENU_COSTS'); if (cs) costs = JSON.parse(cs); } catch (e) {}

  var total = 0, byType = {}, byHour = {}, byCashier = {}, byItem = {};
  for (var h = 0; h < 24; h++) byHour[h] = { n: 0, t: 0 };
  live.forEach(function (o) {
    var t = Number(o.total) || 0;
    total += t;
    var ty = normType_(o.type);
    if (!byType[ty]) byType[ty] = { n: 0, t: 0 };
    byType[ty].n++; byType[ty].t += t;
    var hh = new Date(o.ts).getHours();
    byHour[hh].n++; byHour[hh].t += t;
    var ck = String(o.cashier || '');
    if (!byCashier[ck]) byCashier[ck] = { user: ck, n: 0, t: 0 };
    byCashier[ck].n++; byCashier[ck].t += t;
    String(o.items || '').split('|').forEach(function (part) {
      var m = part.match(/(\d+)\s*×\s*(.+?)\s*=\s*(\d+)/);
      if (!m) return;
      var nm = String(m[2]).trim().replace(/\s*\([^)]*\)\s*$/, ''), q = Number(m[1]) || 0, v = Number(m[3]) || 0;
      if (!byItem[nm]) byItem[nm] = { name: nm, qty: 0, value: 0 };
      byItem[nm].qty += q; byItem[nm].value += v;
    });
  });
  var cancTotal = 0; canc.forEach(function (o) { cancTotal += Number(o.total) || 0; });
  var feesTotal = 0, discTotal = 0, byCoupon = {};
  var byPayDay = { 'كاش': 0, 'انستاباي': 0, 'فيزا': 0, 'محفظة': 0 };
  live.forEach(function (o) {
    feesTotal += Number(o.fee) || 0;
    var pk2 = o.pay || 'كاش';
    if (byPayDay[pk2] === undefined) byPayDay[pk2] = 0;
    byPayDay[pk2] += Number(o.total) || 0;
    var dc = Number(o.discount) || 0;
    if (dc) {
      discTotal += dc;
      var ck2 = String(o.coupon || '');
      if (!byCoupon[ck2]) byCoupon[ck2] = { code: ck2, n: 0, discount: 0 };
      byCoupon[ck2].n++; byCoupon[ck2].discount += dc;
    }
  });

  // returns: the money movements, so the figure matches الترحيل and the cashier's till
  var mv = movSheet_().getDataRange().getValues();
  var rets = [], retTotal = 0;
  for (var i = 1; i < mv.length; i++) {
    if (String(mv[i][1]) !== 'refund') continue;
    var mt = mv[i][0] ? new Date(mv[i][0]).getTime() : 0;
    if (mt < from || mt >= to) continue;
    var amt = Number(mv[i][4]) || 0;
    retTotal += amt;
    rets.push({ time: Utilities.formatDate(new Date(mt), 'Africa/Cairo', 'dd/MM HH:mm'), amount: amt, note: String(mv[i][6] || ''), by: String(mv[i][7] || '') });
  }

  var items = [];
  Object.keys(byItem).forEach(function (k) {
    var it = byItem[k];
    var price = Number(prices[k]) || 0;
    var cost = Number(costs[k]) || 0;
    it.price = price;
    it.cost = cost;
    it.margin = cost ? (price - cost) : 0;
    it.profit = cost ? ((price - cost) * it.qty) : 0;
    items.push(it);
  });
  items.sort(function (a, b) { return b.value - a.value; });
  var byQty = items.slice().sort(function (a, b) { return b.qty - a.qty; });
  // هندسة المنيو: نصيب الصنف من الإيراد، وعلامة سريع/بطيء بالنسبة لمتوسط الفترة نفسها
  var totalQty = 0, totalItemVal = 0, anyCost = false;
  items.forEach(function (x) { totalQty += x.qty; totalItemVal += x.value; });
  var avgQty = items.length ? totalQty / items.length : 0;
  items.forEach(function (x) {
    x.share = totalItemVal ? Math.round((x.value / totalItemVal) * 1000) / 10 : 0;
    x.flag = x.qty >= avgQty * 0.7 ? 'سريع' : 'بطيء';
    if (x.cost) { anyCost = true; x.marginPct = x.price ? Math.round(((x.price - x.cost) / x.price) * 100) : 0; }
  });
  var slowN = 0; items.forEach(function (x) { if (x.flag === 'بطيء') slowN++; });

  var cashiers = Object.keys(byCashier).map(function (k) { return byCashier[k]; })
    .sort(function (a, b) { return b.t - a.t; });

  var hourly = [];
  for (var h2 = 0; h2 < 24; h2++) if (byHour[h2].n) hourly.push({ hour: h2, n: byHour[h2].n, t: byHour[h2].t });

  return { ok: true, from: from, to: to,
    summary: { count: live.length, total: total, byType: byType, feesTotal: feesTotal, byPay: byPayDay,
      discountsTotal: discTotal, itemsTotal: total - feesTotal + discTotal,
      cancelledCount: canc.length, cancelledTotal: cancTotal,
      returnsTotal: retTotal, net: total - retTotal },
    cashiers: cashiers, items: items, itemsByQty: byQty, hourly: hourly,
    cancelled: canc.map(function (o) { return { id: o.id, time: o.time, type: normType_(o.type), total: Number(o.total) || 0, cashier: o.cashier || '', who: (o.name || '') }; }),
    returns: rets,
    coupons: Object.keys(byCoupon).map(function (k) { return byCoupon[k]; }),
    menu: { totalQty: totalQty, avgQty: Math.round(avgQty * 10) / 10, anyCost: anyCost, slow: slowN, count: items.length } };
}

function bridgeOk_(d) { return String(d.bk || '') === BRIDGE_KEY; }
function blobSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('blobs');
  if (!sh) { sh = ss.insertSheet('blobs'); sh.appendRow(['name', 'idx', 'data']); }
  return sh;
}
function putblob_(d) {
  if (!bridgeOk_(d)) return { ok: false, error: 'auth' };
  var name = String(d.name || 'blob');
  var data = String(d.data || '');
  var sh = blobSheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = vals.length - 1; i >= 1; i--) if (String(vals[i][0]) === name) sh.deleteRow(i + 1);
  var CH = 40000, n = 0;
  for (var p = 0; p < data.length; p += CH) { sh.appendRow([name, n++, data.slice(p, p + CH)]); }
  return { ok: true, name: name, chunks: n, len: data.length };
}
function getblob_(d) {
  if (!bridgeOk_(d)) return { ok: false, error: 'auth' };
  var name = String(d.name || '');
  var sh = blobSheet_();
  var vals = sh.getDataRange().getValues();
  var parts = [];
  for (var i = 1; i < vals.length; i++) if (String(vals[i][0]) === name) parts.push({ i: Number(vals[i][1]), d: String(vals[i][2]) });
  if (!parts.length) return { ok: false, error: 'none' };
  parts.sort(function (a, b) { return a.i - b.i; });
  return { ok: true, name: name, data: parts.map(function (p) { return p.d; }).join('') };
}
function setprop_(d) {
  if (!bridgeOk_(d)) return { ok: false, error: 'auth' };
  PropertiesService.getScriptProperties().setProperty(String(d.k), String(d.v || ''));
  return { ok: true };
}
function ghput_(d) {
  if (!bridgeOk_(d)) return { ok: false, error: 'auth' };
  var tok = PropertiesService.getScriptProperties().getProperty('GH_TOKEN');
  if (!tok) return { ok: false, error: 'notoken' };
  var repo = d.repo || 'hr50098-lang/a-one-menu';
  var br = d.branch || 'main';
  var url = 'https://api.github.com/repos/' + repo + '/contents/' + String(d.path);
  var body = { message: d.msg || 'update', content: String(d.data || ''), branch: br };
  try {
    var g = UrlFetchApp.fetch(url + '?ref=' + br, { headers: { Authorization: 'token ' + tok, Accept: 'application/vnd.github+json' }, muteHttpExceptions: true });
    if (g.getResponseCode() === 200) { body.sha = JSON.parse(g.getContentText()).sha; }
  } catch (e) {}
  var r = UrlFetchApp.fetch(url, { method: 'put', contentType: 'application/json', headers: { Authorization: 'token ' + tok, Accept: 'application/vnd.github+json' }, payload: JSON.stringify(body), muteHttpExceptions: true });
  return { ok: r.getResponseCode() >= 200 && r.getResponseCode() < 300, code: r.getResponseCode(), body: String(r.getContentText()).slice(0, 300) };
}
