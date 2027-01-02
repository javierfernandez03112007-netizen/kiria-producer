// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js y sitios.js salen T, S.TB, lo que corre la cabina, la corriente del motor, lo que se mueven las puertas, los pasos de cada uno, los tramos de la lona y dónde cae cada cosa en la imagen. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; return Math.min(t, b); };
// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(Math.atan2(por(der), Math.max(0.01, por(a))) / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };
const { CAB, PUE, N, CUADRO, PISO } = M, px = (PUE.x0 + PUE.x1) / 2, zc = (CAB.z0 + CAB.z1) / 2, SITIOS = { cabina: t => [CAB.x0, S.cab(t) + 0.6, zc], motor: () => [29.3, PISO + 0.8, 0.42], cuadro: () => [CUADRO.x, PISO + 1.3, -0.95], puerta0: () => [px, N[0] + 1, 0], puerta3: () => [px, N[3] + 1, 0], puerta4: () => [px, N[4] + 1, 0], ella: () => [28.9, N[3] + 1, -1.9], abajo: () => [28.9, N[0] + 1, -0.6], lona: () => M.mundoLona(M.LONA.s, (M.LONA.d0 + M.LONA.d1) / 2) };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- LOS PASOS: los mismos instantes que las zancadas de bombera.js, companero.js y vecino.js (cuando el pie toca el suelo)
const TI = TB.tira, pasos = [], paso = (t, q, quien, k = 1) => pasos.push(suc(t, q, { quien, k }));
for (let i = 0; i < 6; i++) paso(-0.20 + (TI - 0.10) * i / 5, [29.07, N[3], -4.7 + 3.8 * i / 5], 'bota', 1.0);
for (const d of [0.24, 0.40, 0.56, 0.76, 0.98, 1.16]) paso(TI + d, [29.07, N[3], -1.5], 'bota', 0.8);
for (const d of [0.25, 0.38, 0.54, 0.76, 0.98]) paso(TI + d, [29.1, N[3], -0.7], 'zapatilla', 1.0);
for (let i = 0; i < 4; i++) paso(TB.viene + 0.05 + (TB.agarra - TB.viene - 0.15) * i / 3.4, [29.5, PISO, -3 + 1.6 * i / 3], 'zapatilla', 0.7);
// ---- LA LONA: se desenrolla a tramos. Cuándo llega cada uno · el avión de papel (las mismas cuentas que rotulos.js)
const lleno = v => r4(cuando(t => S.lona(t) >= v, TB.cae9, T.end)), lona = { marca: lleno(0.27), lema: lleno(0.40), linea2: lleno(0.545), precio: lleno(0.80), mes: lleno(0.965) }, avion = [r4(Math.max(T.mandaselo - 0.02, TB.vuelve + 0.72)), r4(T.un10 - 0.06)];
const curvas = { lona: [], vcab: [], motor: [], puertas: [] }, p5 = t => [0, 1, 2, 3, 4].reduce((a, f) => a + S.puerta(f, t), 0), CA = TB.cambio;
const vel = (f, t) => { const h = 1 / 120, a = Math.max(0, t - h), b = Math.min(T.end - 1e-6, t + h); return (a < CA) !== (b < CA) ? 0 : Math.abs(f(b) - f(a)) / (b - a); };
for (let i = 0; i < n; i++) { const t = en(i); curvas.lona.push(r4(S.lona(t))); curvas.vcab.push(r4(vel(S.cab, t))); curvas.motor.push(r4(S.motor(t))); curvas.puertas.push(r4(vel(p5, t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
if (Math.max(...curvas.vcab) < 0.5) avisos.push('la cabina casi no se mueve');
console.log(JSON.stringify({ T: palabras, TB, paso: PASO, alto: M.LONA.d1 - M.LONA.d0, curvas, lado, metros, cam, pasos, lona, avion, avisos }));
