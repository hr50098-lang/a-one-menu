// Copies the live site files into app/ui so the program carries the tested pages.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const out = path.resolve(__dirname, 'ui');
function cp(src, dst) {
  const s = path.join(root, src);
  if (!fs.existsSync(s)) return;
  const d = path.join(out, dst);
  const st = fs.statSync(s);
  if (st.isDirectory()) {
    fs.mkdirSync(d, { recursive: true });
    for (const f of fs.readdirSync(s)) cp(path.join(src, f), path.join(dst, f));
  } else {
    fs.mkdirSync(path.dirname(d), { recursive: true });
    fs.copyFileSync(s, d);
  }
}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
['dash.html', 'edit.html', 'index.html', 'menu.json', 'qr.js'].forEach(f => cp(f, f));
['photos', 'fonts'].forEach(d => cp(d, d));
console.log('ui prepared');
