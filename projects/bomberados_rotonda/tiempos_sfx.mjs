// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js y sitios.js salen T, S.TB, la velocidad del camión (motor, ruedas, frenos), el fuego, el agua, el vapor, los tramos de la lona y dónde cae cada cosa en la imagen. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; return Math.min(t, b); };
const saca = (f, re, dflt, q) => { const m = txt('web/' + f).match(re); if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
// ---- el dron
const V = (x, y, z) => ({ x, y, z, clone: () => V(x, y, z) }), K = C.keysCamara(T, TB, S, V), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(Math.atan2(por(der), Math.max(0.01, por(a))) / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };
const { CASA, VEN, AZO, LONA, CAM, enMesa } = M;
const SITIOS = { camion: t => S.enCamion(t, [2.6, 1.2, 0]), sirena: t => S.enCamion(t, [2.9, 3.0, 0]), cola: t => S.enCamion(t, [-4.2, 0.8, 0]), cabina: t => S.enCamion(t, [3.3, 2.0, 0]), canon: t => S.enCamion(t, CAM.canon), fuegoI: () => [VEN[0].x, VEN[0].y + 1, CASA.z1 + 0.4], fuegoD: () => [VEN[1].x, VEN[1].y + 1, CASA.z1 + 0.4], azotea: () => [AZO.x - 0.5, CASA.alto + 1.9, AZO.z], mesa: () => enMesa(0.55, 0.0), lona: () => M.mundoLona(LONA.s, (LONA.d0 + LONA.d1) / 2) };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- LA SÁBANA: un latigazo cada vez que la mano cambia de sentido (las mismas cuentas que vecino.js)
const w1 = saca('vecino.js', /w1 = ([\d.]+);/, 2.15, 'los vaivenes de la sábana'), sabana = []; for (let k = -40; k < 200; k++) { const c = (k + 0.5) / w1; if (c > TB.cambio - T.end + 0.1 && c < TB.monta + 0.9) sabana.push(suc(c, SITIOS.azotea(c), { k: c > 0 ? 1 : 0.8 })); }
// ---- EN LA CABINA: el dedo y los manotazos en la pantalla (las mismas cuentas que dotacion.js) · LA MARCHA ATRÁS: pi, pi…
const nav = t => SITIOS.cabina(t), dedos = [-0.15, 0.15].map(d => suc(TB.toca + d, nav(TB.toca + d))), manotazos = [1, 2].map(k => suc(TB.toca + 0.36 + k / 3.2, nav(TB.toca + 0.36 + k / 3.2))), pitidos = []; for (let t = TB.atras0 + 0.04; t < TB.atras1 - 0.05; t += 0.34) pitidos.push(suc(t, SITIOS.cola(t)));
// ---- LA LONA: se desenrolla a tramos. Cuándo llega cada uno · el avión de papel (las mismas cuentas que rotulos.js)
const lleno = v => r4(cuando(t => S.lona(t) >= v, TB.cae9, T.end)), lona = { marca: lleno(0.29), lema: lleno(0.402), linea2: lleno(0.552), precio: lleno(0.80), mes: lleno(0.965) }, avion = [r4(Math.max(T.mandaselo - 0.02, TB.vuelve + 0.10)), r4(T.rotondas + 0.05)];
// ---- el libro y la app (mesa.js, movil_app.js)
const libro = { raya: [r4(TB.subr + 0.02), r4(TB.subr + 0.46)], pasa: [r4(TB.repa + 0.04), r4(TB.repa + 0.50)], pum: r4(TB.cierra + 0.30), aparta: [r4(TB.aparta), r4(TB.aparta + 0.45)] }, app = { enciende: r4(TB.enciende), opciones: [0, 1, 2, 3].map(i => r4(TB.preg - 0.20 + 0.09 * i)), toca: r4(TB.mal - 0.10), mal: r4(TB.mal), corr: r4(Math.max(T.corriges + 0.10, TB.mal + 0.45)) };
const curvas = { lona: [], vel: [], ac: [], lat: [], fuego: [], agua: [], vapor: [], gps: [] }, CA = TB.cambio;
for (let i = 0; i < n; i++) { const t = en(i), q = S.camion(t); curvas.lona.push(r4(S.lona(t))); curvas.vel.push(r4(q.v)); curvas.ac.push(r4(Math.abs(t - CA) < 0.15 ? 0 : q.ac)); curvas.lat.push(r4(q.lado)); curvas.fuego.push(r4(S.fuego(t))); curvas.agua.push(r4(S.agua(t))); curvas.vapor.push(r4(S.vapor(t))); curvas.gps.push(r4(S.gps(t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
if (Math.max(...curvas.vel) < 3) avisos.push('el camión casi no se mueve');
console.log(JSON.stringify({ T: palabras, TB, paso: PASO, alto: LONA.d1 - LONA.d0, curvas, lado, metros, cam, sabana, dedos, manotazos, pitidos, lona, avion, libro, app, avisos }));
