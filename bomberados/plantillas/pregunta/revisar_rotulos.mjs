// Comprueba los RÓTULOS de todo el vídeo sin pintar el 3D (≈ 1 min): que no entren en la zona de subtítulos (y 250–420), que no se salgan de los
// márgenes y que no se pisen. Necesita que la escena exponga DBG = { T, update, overlay, scene, RH } con RH.registro (ver rotulos.js y
// centrifuga_real.js de projects/bomberados_centrifuga). uso: node bomberados/plantillas/pregunta/revisar_rotulos.mjs projects/<p> [paso en s]   (INI='window.SOLO="rotulos";' si aún faltan módulos)
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const P = process.argv[2], paso = Number(process.argv[3] || 0.05), root = path.resolve(new URL('../../..', import.meta.url).pathname);
if (!P) { console.log('uso: revisar_rotulos.mjs projects/<p> [paso]'); process.exit(1); }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); } }));
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-web-security'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.25 });
await pg.addInitScript(`window.PR=0.25;${process.env.INI || ''}`); pg.setDefaultTimeout(200000); pg.on('pageerror', e => console.log('[pageerror]', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/${P}/web/index.html`); await pg.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 200000 }); const fallo = await pg.evaluate(() => window.failed); if (fallo) { console.log('la escena no carga:', fallo); process.exit(1); }
const r = await pg.evaluate(async paso => {
  const D = window.DBG, T = D.T, out = {}, ini = {}, put = (k, t, x) => { if (!out[k]) out[k] = [t, t, x]; else { out[k][1] = t; if (x > out[k][2]) out[k][2] = x; } };
  for (let t = 0; t < T.end; t += paso) {
    D.update(t); D.scene.updateMatrixWorld(true); D.RH.registro = []; await D.overlay(t); const R = D.RH.registro;
    for (const a of R) {
      if (!ini[a.n]) ini[a.n] = [t, t, a.x0, a.y0, a.x1, a.y1]; else { const i = ini[a.n]; i[1] = t; i[2] = Math.min(i[2], a.x0); i[3] = Math.min(i[3], a.y0); i[4] = Math.max(i[4], a.x1); i[5] = Math.max(i[5], a.y1); }
      const v = Math.min(a.y1, 420) - Math.max(a.y0, 250); if (v > 0 && !a.libre) put('SUBTÍTULOS ' + a.n, t, v);      // libre: ese rótulo hace de subtítulo (la frase no lleva)
      const m = Math.max(24 - a.x0, a.x1 - 1056, a.y1 - 1700); if (m > 0) put('MARGEN ' + a.n, t, m);
    }
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j], x = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), y = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0); if (x > 0 && y > 0) put(`SOLAPE ${a.n} / ${c.n}`, t, Math.min(x, y)); }
  }
  return { out, ini };
}, paso);
for (const [k, v] of Object.entries(r.ini)) console.log(`${k.padEnd(24)} ${v[0].toFixed(2)}–${v[1].toFixed(2)} s  x ${v[2].toFixed(0)}–${v[4].toFixed(0)}  y ${v[3].toFixed(0)}–${v[5].toFixed(0)}`);
console.log('---'); for (const [k, v] of Object.entries(r.out)) console.log(`${k}: ${v[0].toFixed(2)}–${v[1].toFixed(2)} s, hasta ${v[2].toFixed(0)} px`); console.log(Object.keys(r.out).length ? 'MIRAR' : 'LIMPIO');
const mal = Object.keys(r.out).length; await b.close(); srv.close(); process.exit(mal ? 1 : 0);
