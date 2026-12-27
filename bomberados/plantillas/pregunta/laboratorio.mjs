// LABORATORIO: carga la escena UNA vez (≈ 4–8 s) y saca varios fotogramas, con cambios al vuelo entre uno y otro (tono, luces, materiales…), para
// comparar sin recargar. uso: PROJ=projects/<p> node bomberados/plantillas/pregunta/laboratorio.mjs <salida> <PR> '[{"n":"a","t":0.5,"js":""},…]'
// UNA=1: pinta cada fotograma una sola vez (el doble de rápido; el tiempo del primero no vale). INI='window.SS=2;' pone variables antes de cargar. PAG=_prueba_x.html carga otra página de la carpeta web (por defecto, index.html). PR: 1 = 1080×1920, 0.5 = la mitad. Los tiempos que imprime son orientativos (la GPU es la CPU).
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const [out, pr, lista] = process.argv.slice(2), root = path.resolve(new URL('../../..', import.meta.url).pathname), P = process.env.PROJ;
if (!P || !lista) { console.log('uso: PROJ=projects/<p> laboratorio.mjs <salida> <PR> <json>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); } }));
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-web-security'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: Number(pr) });
await pg.addInitScript(`window.PR=${pr};${process.env.INI || ''}`); pg.setDefaultTimeout(300000);
pg.on('console', m => { if (m.type() === 'error' || m.text().startsWith('ERROR') || m.text().startsWith('>')) console.log('[page]', m.text().slice(0, 300)); }); pg.on('pageerror', e => console.log('[pageerror]', e.message));
const t0 = Date.now(); await pg.goto(`http://127.0.0.1:${srv.address().port}/${P}/web/${process.env.PAG || 'index.html'}`); await pg.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 280000 });
console.log('carga', ((Date.now() - t0) / 1000).toFixed(1), 's', await pg.evaluate(() => window.failed || ''));
for (const x of JSON.parse(lista)) {
  if (x.js) await pg.evaluate(x.js);
  const r = await pg.evaluate(async ([t, una]) => { if (!una) await window.renderAt(t); const a = performance.now(); await window.renderAt(t); const gl = window.DBG.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - a; }, [x.t, !!process.env.UNA]);
  await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await pg.screenshot({ path: path.join(out, x.n + '.jpg'), type: 'jpeg', quality: 92 }); console.log(x.n, 't', x.t, (r / 1000).toFixed(2), 's/fotograma');
}
await b.close(); srv.close();
