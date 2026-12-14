// Repasa TODOS los rótulos con ancla del vídeo sin pintar: en qué instantes el ancla sale del cuadro (y el rótulo se apaga por el
// cambio de et()), con la opacidad que tenía. Uso, desde cualquier sitio: node projects/nvidia_espacio/rotulos_audit.mjs [N=1215] [FPS=30]
// (≈ 1 min: llama a la dirección de cada instante sin pintar; vale para cualquier proyecto con nucleo.js copiando la ruta de la página)
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';
import http from 'http';
const N = Number(process.argv[2] || 1215), FPS = Number(process.argv[3] || 30);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.25 });
await page.addInitScript('window.PR = 0.25; window.MBMAX = 1;');
page.on('pageerror', e => { console.log('[pageerror]', e.message); process.exit(1); });
await page.goto(`http://127.0.0.1:${server.address().port}/projects/nvidia_espacio/web/index.html`);
await page.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 400000 });
const res = await page.evaluate(([N, FPS]) => window.dbgEval(`(() => {
  const orig = K.et, out = []; let cur = 0, rec = false;
  K.et = (r, q) => {
    const op = q.op ?? 1;
    if (rec && op > 0.05 && q.ancla && !q.pantalla) {
      cam.updateMatrixWorld();
      const p = q.ancla.clone().applyMatrix4(cam.matrixWorldInverse);
      let f = 1, nx = 9, ny = 9;
      if (p.z > -cam.near) f = 0;
      else { const n = q.ancla.clone().project(cam); nx = n.x; ny = n.y; f = 1 - U.sm(Math.max(Math.abs(n.x), Math.abs(n.y)), 1.02, 1.3); }
      out.push([cur, String(q.txt || q.sub), +op.toFixed(2), +f.toFixed(2), +nx.toFixed(2), +ny.toFixed(2)]);
    }
    return orig(r, q);
  };
  for (let fr = 0; fr < ${N}; fr++) { cur = +(fr / ${FPS}).toFixed(3); rec = false; direccion(cur); rec = true; direccion(cur); }
  K.et = orig;
  return out;
})()`), [N, FPS]);
// agrupa por rótulo: tramos de tiempo en que se ve, y dentro de ellos los instantes en que el ancla sale (f < 0,97)
const by = new Map();
for (const [t, txt, op, f, nx, ny] of res) { if (!by.has(txt)) by.set(txt, []); by.get(txt).push({ t, op, f, nx, ny }); }
for (const [txt, arr] of by) {
  const t0 = arr[0].t, t1 = arr[arr.length - 1].t;
  const malos = arr.filter(a => a.f < 0.97);
  let s = `${txt.padEnd(34)} visible ${t0.toFixed(2)}–${t1.toFixed(2)}`;
  if (malos.length) {
    const seg = []; let a = malos[0], b = malos[0];
    for (const m of malos.slice(1)) { if (m.t - b.t < 1.5 / FPS) b = m; else { seg.push([a, b]); a = m; b = m; } }
    seg.push([a, b]);
    s += '  ⚠ ancla fuera: ' + seg.map(([a, b]) => `${a.t.toFixed(2)}–${b.t.toFixed(2)} (op ${a.op}→${b.op}, f ${a.f}→${b.f}, ndc ${a.nx},${a.ny})`).join(' · ');
  }
  console.log(s);
}
await browser.close(); server.close();
