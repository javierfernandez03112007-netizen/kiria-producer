// Barrido de poses: node barrido_poses.mjs <salida.json> [n_fotogramas=2388] [fps=60]
// Para cada fotograma guarda la pose resuelta de A y B: [dy, dz, tronco, flexión medida, flexión pedida, error del equilibrio (m),
// z de la rodilla más adelantada]. Sirve para (1) ver que el resolvedor llega en TODOS los fotogramas (flexión medida = pedida y
// equilibrio ≈ 0) y (2) comparar dos versiones del código y volver a renderizar solo los fotogramas que cambian.
// Comprobación rápida en Python:
//   R = json.load(open('salida.json'))
//   malos = [r['f'] for r in R for q in 'AB' if r[q] and (abs(r[q][3] - r[q][4]) > 0.04 or abs(r[q][5]) > 5e-5)]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, '../../..');
const out = process.argv[2], N = +(process.argv[3] || 2388), FPS = +(process.argv[4] || 60);
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.addInitScript('window.LAB={};');
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/projects/sentadilla/web/index.html`);
await page.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 400000 });
// lo mismo que posarAtleta() de main.js, sin pintar la malla
const code = `(() => {
  const sig = (a, q) => {
    if (q.fr > 0.001) { const libre = a.resolver({ ...q, fr: 0 }); const kz = Math.max(libre.rodillaL.z, libre.rodillaR.z); a.resolver({ ...q, frenada: true, zPunta: mix(kz, 0.17, q.fr) }); }
    else a.resolver(q);
    const p = a.pose, c = a.cdm(true);
    return [p.dy, p.dz, p.tronco, (p.flexL + p.flexR) / 2, q.flex, c.z - 0.072, Math.max(p.rodillaL.z, p.rodillaR.z)];
  };
  const R = [];
  for (let f = 0; f < ${N}; f++) { const E = escena(f / ${FPS}); R.push({ f, A: E.A ? sig(S.A, E.A) : null, B: sig(S.B, E.B) }); }
  return JSON.stringify(R);
})()`;
const r = await page.evaluate(c => window.dbgEval(c), code);
fs.writeFileSync(out, r);
console.log('ok', JSON.parse(r).length, 'fotogramas');
await browser.close(); server.close();
