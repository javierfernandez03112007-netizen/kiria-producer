// TALLER: deja la escena CARGADA en un navegador y va sacando pruebas al momento (sin volver a cargar la ciudad cada vez), cambiando solo el módulo que se toca.
//   arrancar (en segundo plano):  PROJ=projects/<p> PR=0.4 INI='window.SOLO="ciudad,hombre";' node bomberados/plantillas/pregunta/taller.mjs <puerto> [carpeta de salida] &
//   pedir:  curl --noproxy '*' -s --data-binary @pedido.json http://127.0.0.1:<puerto>/      pedido: { "recarga": ["hombre", "camara", "rotulos"], "pagina": false, "js": "…", "lista": [{ "n": "a", "t": 0.5, "js": "window.CAM_OVR = () => […]" }, …], "val": "expresión que se devuelve" }
//   "caras": { "n": ["ella", "hombre"], "a": 0, "b": 30, "paso": 0.25 } dice cuándo queda una cara (nombres de ancla de los ojos) debajo del subtítulo: [segundo, x, y de arriba, y de abajo]; ahí, bajar el encuadre o poner subs_y.
//   recarga: vuelve a importar ese módulo de MODULOS (o la cámara / los rótulos) con lo que haya ahora en el disco (hace falta DBG.recarga en <video>_real.js); pagina: true recarga TODO (si se toca sitios.js o estado.js). "fin": true lo cierra.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http';
const [puerto, out = 'out/taller'] = process.argv.slice(2), root = path.resolve(new URL('../../..', import.meta.url).pathname), P = process.env.PROJ, pr = Number(process.env.PR || 0.4);
if (!P || !puerto) { console.log('uso: PROJ=projects/<p> taller.mjs <puerto> [salida]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); } }));
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-web-security'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: pr }); let log = [], v = 0;
await pg.addInitScript(`window.PR=${pr};${process.env.INI || ''}`); pg.setDefaultTimeout(300000);
pg.on('console', m => { if (m.type() === 'error' || m.text().startsWith('ERROR') || m.text().startsWith('>')) log.push(m.text().slice(0, 400)); }); pg.on('pageerror', e => log.push('pageerror ' + e.message));
const carga = async () => { const t0 = Date.now(); await pg.goto(`http://127.0.0.1:${srv.address().port}/${P}/web/${process.env.PAG || 'index.html'}`); await pg.waitForFunction(() => window.ready === true || window.failed, null, { timeout: 280000 }); return `carga ${((Date.now() - t0) / 1000).toFixed(1)} s ${await pg.evaluate(() => window.failed || '')}`; };
const atiende = async o => {
  const r = []; if (o.pagina) r.push(await carga()); if (o.js) await pg.evaluate(o.js);
  for (const n of o.recarga || []) { const t0 = Date.now(); r.push(`${n}: ${await pg.evaluate(async ([n, v]) => { try { await window.DBG.recarga(n, v); return 'ok'; } catch (e) { return 'ERROR ' + (e.stack || e); } }, [n, ++v])} ${((Date.now() - t0) / 1000).toFixed(1)} s`); }
  for (const x of o.lista || []) {
    try { if (x.js) await pg.evaluate(x.js); const t0 = Date.now(); await pg.evaluate(async t => { await window.renderAt(t); }, x.t); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: path.join(out, x.n + '.jpg'), type: 'jpeg', quality: 92 }); r.push(`${x.n} t ${x.t} ${((Date.now() - t0) / 1000).toFixed(2)} s`); } catch (e) { r.push(`${x.n} ERROR ${e.message.slice(0, 500)}`); }
  }
  if (o.caras) r.push(await pg.evaluate(async ({ n, a = 0, b, paso = 0.25, y = [272, 388], x = [130, 950], r = 0.15 }) => {       // qué caras quedan debajo del subtítulo (franja y de 1920) y cuándo: { "n": ["ella", "hombre"], "a": 0, "b": 30, "paso": 0.25 }
    const D = window.DBG, V = D.V, fin = b ?? D.T.end, sale = {};
    for (let t = a; t < fin; t += paso) { if (D.update) await D.update(t); else await window.renderAt(t); const c = D.camVec(t), K = 960 / Math.tan(c[6] * Math.PI / 360); for (const k of n) { let o; try { o = D.P(k, t); } catch (e) { continue; } if (!o) continue; const q = D.proj(o); if (!q) continue; const m = Math.hypot(o.x - c[0], o.y - c[1], o.z - c[2]), h = r * K / m; if (q.x + h < x[0] || q.x - h > x[1] || h < 22) continue; if (q.y + h * 0.95 > y[0] && q.y - h * 0.9 < y[1]) (sale[k] ??= []).push([+t.toFixed(2), Math.round(q.x), Math.round(q.y - h * 0.9), Math.round(q.y + h * 0.95)]); } }
    return 'caras bajo el subtítulo: ' + JSON.stringify(sale);
  }, o.caras));
  if (o.val) r.push(JSON.stringify(await pg.evaluate(o.val))); return r;
};
console.log(await carga(), log.join('\n')); log = []; let cola = Promise.resolve();
http.createServer((q, r) => { let s = ''; q.on('data', d => { s += d; }); q.on('end', () => { cola = cola.then(async () => { let o, a; try { o = JSON.parse(s); a = await atiende(o); } catch (e) { a = ['ERROR ' + e.message.slice(0, 800)]; } r.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); r.end([...a, ...log].join('\n') + '\n'); log = []; if (o && o.fin) { await b.close(); process.exit(0); } }); }); }).listen(Number(puerto), '127.0.0.1');
