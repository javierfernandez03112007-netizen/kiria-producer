// Hornea web/lejos/: node hornear.mjs <carpeta de salida png> cielo suelo arboles   (INI='window.SEM=[…];')  → luego hornear.py los pasa a webp
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const [out, ...qu] = process.argv.slice(2), root = path.resolve(new URL('../../../..', import.meta.url).pathname); fs.mkdirSync(out, { recursive: true });
const ty = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': ty[path.extname(q.url)] || 'application/octet-stream' }); r.end(d); } })); await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await b.newPage(); pg.setDefaultTimeout(900000); pg.on('console', m => console.log('[page]', m.text().slice(0, 400))); await pg.addInitScript(process.env.INI || '');
await pg.goto(`http://127.0.0.1:${srv.address().port}/projects/bomberados_icao/web/_prueba_hornear_lejos.html`); await pg.waitForFunction(() => window.ready || window.failed);
for (const n of qu) { const t = Date.now(), u = await pg.evaluate(n => window.HORNO[n](), n); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n, ((Date.now() - t) / 1000).toFixed(1), 's'); }
await b.close(); srv.close();
