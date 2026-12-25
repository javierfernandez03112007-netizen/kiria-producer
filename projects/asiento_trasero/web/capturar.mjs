// node web/capturar.mjs <carpeta> <f1,f2,…> | --tramo <inicio> <fin> <proceso> <procesos>   (fotogramas de linea.json; se salta los que no enseñan la carretera)
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const aqui = path.dirname(new URL(import.meta.url).pathname), raiz = path.resolve(aqui, '../../..'), [sal, ...r] = process.argv.slice(2); fs.mkdirSync(sal, { recursive: true });
const D = JSON.parse(fs.readFileSync(path.join(aqui, '../out/linea.json'))); let F;
if (r[0] === '--tramo') { const [a, b, w, n] = r.slice(1).map(Number); F = []; let k = 0; for (let f = a; f < b; f++) if (D.fuera[f]) { if (k % n === w) F.push(f); k++; } } else F = r[0].split(',').map(Number);
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => fs.readFile(path.join(raiz, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': tipos[path.extname(q.url)] || 'application/octet-stream' }); s.end(d); }));
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
async function abrir() {
  for (let i = 0; i < 6; i++) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.addInitScript(`window.ESCALA=${Number(process.env.ESCALA || 0.6667)};window.SUB=${Number(process.env.SUB || 8)};`); p.setDefaultTimeout(300000);
    p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /ERROR/.test(t)) console.log('[page]', t.slice(0, 1500)); }); p.on('pageerror', e => { console.log('[pageerror]', e.message); process.exit(1); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/projects/asiento_trasero/web/index.html`); await p.waitForFunction(() => window.ready || window.failed); const f = await p.evaluate(() => window.failed); if (f) { console.log('FALLO', f); process.exit(1); }
    if (process.env.EVAL) await p.evaluate(s => window.dbgEval(s), process.env.EVAL);
    if (F.length) await p.evaluate(t => window.renderAt(t, 1), F[0] / D.fps); if (!await p.evaluate(() => window.glLost())) return [b, p]; await b.close();
  } console.log('FALLO: WebGL perdido'); process.exit(1);
}
let [b, p] = await abrir(); const t0 = Date.now(); let n = 0;
for (const f of F) {
  const a = path.join(sal, String(f).padStart(5, '0') + '.png'); if (process.env.SALTAR && fs.existsSync(a)) continue;
  for (let k = 0; ; k++) { const u = await p.evaluate(t => { window.renderAt(t); return window.glLost() ? null : window.png(); }, f / D.fps); if (u) { fs.writeFileSync(a + '.tmp', Buffer.from(u.slice(22), 'base64')); fs.renameSync(a + '.tmp', a); break; } if (k > 4) process.exit(1); await b.close(); [b, p] = await abrir(); } n++;
}
console.log(`listo ${n} fotogramas en ${((Date.now() - t0) / 1000).toFixed(1)} s`); await b.close(); srv.close();
