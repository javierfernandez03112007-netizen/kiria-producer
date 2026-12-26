// node web/capturar.mjs <carpeta> <f1,f2,…> | --tramo <inicio> <fin> <proceso> <procesos> | --turno <inicio> <fin>   (fotogramas de linea.json; se salta los que no enseñan la carretera)
// --turno: cada proceso coge el siguiente fotograma libre (marca .mio); se pueden sumar procesos en cualquier momento. Si se mata uno, borrar su .mio
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const aqui = path.dirname(new URL(import.meta.url).pathname), raiz = path.resolve(aqui, '../../..'), [sal, ...r] = process.argv.slice(2); fs.mkdirSync(sal, { recursive: true });
const LI = process.env.LINEA || 'linea.json', CJ = process.env.CAJAS || 'cajas.json', D = JSON.parse(fs.readFileSync(path.join(aqui, '../out', LI))); let F;   // capítulo 2: LINEA=linea2.json CAJAS=cap2/cajas.json
const TUNEL = !!process.env.TUNEL, ATRAS = !!process.env.ATRAS_, CAMPO = process.env.CAMPO || 'fuera';      // capítulo 2 con la A: TUNEL=1; con ATRAS_=1 CAMPO=luneta, lo que se ve por la luneta
const PASO = Number(process.env.PASO || 1);          // PASO=3: ensayo, uno de cada tres
const TURNO = r[0] === '--turno'; if (TURNO) { let C = null; try { C = JSON.parse(fs.readFileSync(path.join(aqui, '../out', CJ))); } catch (e) { } F = []; for (let f = +r[1]; f < +r[2]; f++) if (D[CAMPO][f] && (!C || C[f]) && f % PASO === 0) F.push(f); } else if (r[0] === '--tramo') { const [a, b, w, n] = r.slice(1).map(Number); F = []; let k = 0; for (let f = a; f < b; f++) if (D.fuera[f]) { if (k % n === w) F.push(f); k++; } } else F = r[0].split(',').map(Number);
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => fs.readFile(path.join(raiz, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': tipos[path.extname(q.url)] || 'application/octet-stream' }); s.end(d); }));
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
async function abrir() {
  for (let i = 0; i < 6; i++) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.addInitScript(`window.LINEA='${LI}';window.CAJAS_='${CJ}';window.CAP2=${LI !== 'linea.json'};window.TUNEL=${TUNEL};window.ESCALA=${Number(process.env.ESCALA || 0.6667)};window.SUB=${Number(process.env.SUB || 8)};window.SUBA=${Number(process.env.SUBA || 6)};`); p.setDefaultTimeout(300000);
    p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /ERROR/.test(t)) console.log('[page]', t.slice(0, 1500)); }); p.on('pageerror', e => { console.log('[pageerror]', e.message); process.exit(1); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/projects/asiento_trasero/web/${process.env.PAGINA || 'index.html'}`); await p.waitForFunction(() => window.ready || window.failed); const f = await p.evaluate(() => window.failed); if (f) { console.log('FALLO', f); process.exit(1); }
    if (process.env.EVAL) await p.evaluate(s => window.dbgEval(s), process.env.EVAL);
    if (F.length && !ATRAS) await p.evaluate(t => window.renderAt(t, 1), F[0] / D.fps); if (!await p.evaluate(() => window.glLost())) return [b, p]; await b.close();
  } console.log('FALLO: WebGL perdido'); process.exit(1);
}
let [b, p] = await abrir(); const t0 = Date.now(); let n = 0;
for (const f of F) {
  const a = path.join(sal, String(f).padStart(5, '0') + '.png'); if ((TURNO || process.env.SALTAR) && fs.existsSync(a)) continue; if (TURNO) try { fs.closeSync(fs.openSync(a + '.mio', 'wx')); } catch (e) { continue; }
  for (let k = 0; ; k++) { const u = await p.evaluate(([t, a]) => { if (a) window.renderAtras(t); else window.renderAt(t); return window.glLost() ? null : window.png(); }, [f / D.fps, ATRAS]); if (u) { fs.writeFileSync(a + '.tmp', Buffer.from(u.slice(22), 'base64')); fs.renameSync(a + '.tmp', a); if (TURNO) fs.rmSync(a + '.mio', { force: true }); break; } if (k > 4) process.exit(1); await b.close(); [b, p] = await abrir(); } n++;
}
console.log(`listo ${n} fotogramas en ${((Date.now() - t0) / 1000).toFixed(1)} s`); await b.close(); srv.close();
