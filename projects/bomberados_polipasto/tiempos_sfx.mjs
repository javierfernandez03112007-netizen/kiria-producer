// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js y sitios.js salen T, S.TB, cada tirón de los dos aparejos, cuándo llega la luz a cada ramal, los tramos de la lona y dónde cae cada cosa en la imagen. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { mx } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; return Math.min(t, b); };
// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(Math.atan2(por(der), Math.max(0.01, por(a))) / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };
const PU = [29.90, 26.3, 0.15], SITIOS = { puno: () => PU, hombre: t => [M.PUNTA[0], S.placa(t) - 1.0, M.PUNTA[2]], placa: t => [M.PUNTA[0], S.placa(t), M.PUNTA[2]], piano: t => [M.PUNTA2[0], S.A2.placa(t) - 1.5, M.PUNTA2[2]], lona: () => M.mundoLona(M.LONA.s, (M.LONA.d0 + M.LONA.d1) / 2), camion: () => [M.CAMION.x, 3, M.CAMION.z] };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- LOS TIRONES de los dos aparejos: cuándo empieza cada uno, cuánto dura (d) y cuánto tarda la mano en volver (v)
const tirones = []; for (const [A, q, a, b] of [[S.A1, PU, 0, T.end], [S.A2, M.mas(PU), TB.choca, T.end]]) { let prev = null, t0 = A === S.A1 ? 0 : -1; for (let t = a; t <= b; t += 1 / 480) { const k = A.tiron(t), tira = k.tira && !k.quieta; if (tira && prev === false) t0 = t; if (!tira && prev === true && t0 >= 0 && t - t0 < 3) tirones.push(suc(t0, q, { d: r4(Math.max(0.15, t - t0)), v: r4(0.42 * (t - t0) / 0.58) })); prev = tira; } }
tirones.sort((x, y) => x.t - y.t); if (tirones.length < 10) avisos.push('solo ' + tirones.length + ' tirones');
// ---- la luz que cuenta los ramales, y la que baja dejando una T (las mismas cuentas que rotulos.js)
const cuenta = [0, 1, 2, 3, 4].map(i => r4(mx(TB.luz0, TB.luz1, (i + 0.35) / 5))), llega = [0, 1, 2, 3, 4].map(i => r4(cuando(t => S.luz(t)[1] >= i + 0.55, TB.baja0, TB.baja1 + 0.3)));
// ---- LA LONA: se desenrolla a tramos. Cuándo llega cada uno · el avión de papel
const lleno = v => r4(cuando(t => S.lona(t) >= v, TB.cae9, T.end)), lona = { marca: lleno(0.27), lema: lleno(0.40), linea2: lleno(0.545), precio: lleno(0.80), mes: lleno(0.965) }, avion = [r4(T.esta10 - 0.10), r4(Math.min(T.end - 0.1, T.mudanza + 0.42))];
const CUR = { lona: t => S.lona(t) }, curvas = { lona: [] };
for (let i = 0; i < n; i++) { const t = en(i); curvas.lona.push(r4(CUR.lona(t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
console.log(JSON.stringify({ T: palabras, TB, paso: PASO, alto: M.LONA.d1 - M.LONA.d0, curvas, lado, metros, cam, tirones, cuenta, llega, lona, avion, avisos }));
