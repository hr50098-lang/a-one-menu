// A-ONE program: the local server. It serves the pages from this machine and answers the same actions
// the dashboard sends to the Sheet, from the SQLite store. No Electron here, so it can be tested on its own.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const A = require('./api');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.css': 'text/css; charset=utf-8' };

function startServer(uiDir, opts) {
  const demo = !!(opts && opts.demo);
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'POST' && u.pathname === '/exec') {
        let body = '';
        req.on('data', d => { body += d; });
        req.on('end', async () => {
          let out;
          try {
            const d = JSON.parse(body || '{}');
            const fn = A[d.action];
            out = fn ? await fn(d) : { ok: false, error: 'unknown' };
          } catch (e) { out = { ok: false, error: 'exception', message: String(e.message || e) }; }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify(out));
        });
        return;
      }
      let p = decodeURIComponent(u.pathname).replace(/^\/+/, '');
      if (!p) p = 'dash.html';
      const file = path.join(uiDir, p);
      if (!file.startsWith(uiDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      const ext = path.extname(file).toLowerCase();
      if (ext === '.html') {
        let h = fs.readFileSync(file, 'utf8');
        h = h.replace(/var API\s*=\s*'[^']*'/, "var API = 'http://127.0.0.1:" + server.address().port + "/exec'");
        if (demo && /dash\.html$/.test(p)) h = h.replace('</body>', demoBar() + '</body>');
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(h); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

/* شريط صغير في نسخة العرض: بيقول إنها عرض، وبيرجّع البيانات فاضية بضغطة */
function demoBar() {
  return '<div id="demobar" style="position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;align-items:center;justify-content:center;gap:14px;padding:9px 12px;background:#12233A;color:#EAF2FF;font-weight:900;font-size:13px;border-top:1px solid #3C6E9E;font-family:Cairo,system-ui,Arial">' +
    '<span>نسخة عرض — البيانات على الجهاز ومفيش مزامنة</span>' +
    '<button id="demoreset" style="padding:6px 12px;border-radius:9px;border:1px solid #3C6E9E;background:#1B3350;color:#EAF2FF;font-family:inherit;font-weight:900;cursor:pointer">مسح بيانات العرض</button>' +
    '</div>' +
    '<script>(function(){var b=document.getElementById("demoreset");if(!b)return;b.onclick=function(){' +
    'if(!confirm("هيتمسح كل اللي في نسخة العرض وترجع فاضية. متأكد؟"))return;' +
    'if(window.AONE&&window.AONE.demoReset){window.AONE.demoReset().then(function(){location.reload();});}' +
    'else{location.reload();}};})();</scr' + 'ipt>';
}

module.exports = { startServer };
