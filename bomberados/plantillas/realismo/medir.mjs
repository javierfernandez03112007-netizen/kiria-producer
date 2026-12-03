// Mide lo que tarda cada fotograma (render 3D + capa 2D si la hay) con SwiftShader, como en las máquinas de render.
//   node bomberados/plantillas/realismo/medir.mjs <carpeta con web/index.html> <t1,t2,...> [FPS]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const [proj, ts, fps = '60'] = process.argv.slice(2);
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); page.setDefaultTimeout(600000);
page.on('pageerror', e => console.log('[pageerror]', e.message));
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${server.address().port}/${proj}/web/index.html`);
await page.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 600000 });
console.log(`carga: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const out = [];
for (const t of ts.split(',').map(Number)) {
  const f = Math.round(t * Number(fps)) / Number(fps);
  const ms = await page.evaluate(async t => { const a = performance.now(); window.renderAt(t); const gl = document.querySelector('canvas').getContext('webgl2'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return performance.now() - a; }, f);
  out.push(ms); console.log(`t=${f.toFixed(2)} s: ${(ms / 1000).toFixed(2)} s`);
}
console.log(`media: ${(out.reduce((a, b) => a + b, 0) / out.length / 1000).toFixed(2)} s por fotograma`);
await browser.close(); server.close();
