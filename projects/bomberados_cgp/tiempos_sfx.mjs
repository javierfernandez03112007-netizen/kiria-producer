// Saca de la escena (web/estado.js, web/camara.js, web/sitios.js, web/rotulos.js) todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs  → JSON
// Los tiempos salen en segundos del VÍDEO (0 … T.end); lo de la casa A que pasa antes del fotograma 0 cae al final (el vídeo es un círculo). De cada cosa que suena: a qué lado de la imagen está (−1 … 1) y a cuántos metros del dron.
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), lee = f => JSON.parse(txt(f)), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(lee('tiempos.json'), lee('video.json')), S = E.makeEstado(T), V = (x, y, z) => ({ x, y, z }), { L, ...palabras } = T;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;

// ---- el dron
const K = C.keysCamara(T, S.TB, S, V), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado, metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
  const { p, f, fov } = toma(t), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]), der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]);
  const az = Math.atan2(d[0] * der[0] + d[2] * der[2], Math.max(0.01, d[0] * a[0] + d[1] * a[1] + d[2] * a[2])), medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(az / medio), Math.hypot(...d)];
};
const yB = f => M.yPiso(f) + 1.4, cr = u => M.CRUZA.de.map((v, i) => E.mx(v, M.CRUZA.a[i], u) - (i === 1 ? M.CRUZA.comba * 4 * u * (1 - u) : 0));
const SITIOS = {
  casaA: () => [M.A.x, 7.5, M.CASA.z], piso: () => M.PISO_LAMPARA, cajaA: () => [M.CAJA_A.x, M.CAJA.y, M.CAJA.z], cajaB: () => [M.CAJA_B.x, M.CAJA.y, M.CAJA.z],
  col0: () => [M.xCol(M.B, 0), yB(2), M.CASA.z], col1: () => [M.xCol(M.B, 1), yB(2), M.CASA.z], col2: () => [M.xCol(M.B, 2), yB(2), M.CASA.z],
  ct: () => M.CT.estrella, letrero: () => [M.LETRERO.x, (M.LETRERO.y0 + M.LETRERO.y1) / 2, M.LETRERO.z], arcon: () => [M.ARCON.x, 1.1, M.ARCON.z],
  pulso: t => M.ruta((S.pulso(t) || { p: t < S.TB.pulso0 ? 0 : 1 }).p), cruza: t => cr(Math.max(0, S.cruza(t))),
};
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- las curvas
const CUR = {
  sin: t => S.sinNeutro(t), piso: t => S.volt('A', 2, 2, t), floja: t => S.volt('A', 1, 2, t), alta: t => S.volt('A', 0, 3, t), fogonazo: t => S.fogonazo(t),
  pulso: t => { const q = S.pulso(t); return q ? q.p : -1; }, pulsoA: t => { const q = S.pulso(t); return q ? q.a : 0; }, puertas: t => S.puertas(t), estrella: t => S.estrella(t), cruza: t => S.cruza(t),
  col0: t => S.volt('B', 0, 1, t) / 230, col1: t => S.volt('B', 1, 1, t) / 230, col2: t => S.volt('B', 2, 1, t) / 230, marca: t => S.letrero(t).marca,
}, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }

// ---- sucesos: cuándo cruza algo un umbral (a la décima de milisegundo)
const cuando = (f, a, b) => { let t = a; const p = 1 / 240; while (t < b && !f(t)) t += p; if (t >= b) return null; let lo = t - p, hi = t; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(m) ? hi = m : lo = m; } return hi; };
const estallidos = S.estallidos.filter(e => e.t < S.TB.limpia).map(e => { const t = da(e.t), q = M.bombilla(M.A, e.c, e.f, e.i), [a, b] = ve(q, t); return { c: e.c, f: e.f, i: e.i, q: r4(e.t), t: r4(t), lado: r4(a), m: +b.toFixed(2), y: r4(q[1]) }; });
// las losas que levanta el pulso: una cada LOSA metros de zanja; suena cuando va por la mitad de su subida
const losas = []; { const largo = M.LARGO_RUTA, N = 600; let sig = 0, s0 = null; for (let i = 0; i <= N; i++) { const p = i / N, q = M.ruta(p); if (q[1] > -0.50 || q[2] < M.CT.z || q[0] > M.ZANJA.x1) continue; const s = p * largo; if (s0 === null) s0 = s; if (s - s0 < sig) continue; sig += M.LOSA; const t = cuando(t => S.zanja(p, t) > 0.5, S.TB.pulso0, S.TB.vuelve - 0.35); if (t !== null) { const [a, b] = ve([q[0], 0, q[2]], t); losas.push({ t: r4(t), lado: r4(a), m: +b.toFixed(2) }); } } }
// la luz que vuelve: la primera ventana de cada planta
const plantas = [1, 2, 3, 4].map(f => cuando(t => [0, 1, 2].some(c => S.volt('B', c, f, t) > 0), S.TB.vuelve, S.TB.tejado + 0.3) ?? S.TB.vuelve + (f - 1) / 4 * (S.TB.tejado - S.TB.vuelve));
// los tubos del letrero: en qué momento arranca cada letra y su parpadeo (200 Hz)
const letras = Array.from({ length: 10 }, (_, i) => { const t0 = cuando(t => S.letra(i, t) > 0, S.TB.marca - 0.2, S.TB.marca + 1.5) ?? S.TB.marca + 0.035 * i; return { t: r4(t0), tubo: Array.from({ length: 64 }, (_, j) => r4(S.letra(i, t0 + (j + 0.5) * PASO))) }; });
// la luz que salta entre las cuatro letras de la pregunta (rotulos.js): se leen de allí su paso y cuándo empieza
const RT = txt('web/rotulos.js'), saca = (re, dflt, q) => { const m = RT.match(re); if (!m) avisos.push(`rotulos.js: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const paso8 = saca(/function pregunta[\s\S]*?paso = ([\d.]+)/, 0.17, 'el paso de la luz'), ini8 = saca(/t > TB\.pregunta \+ ([\d.]+)/, 0.30, 'cuándo empieza la luz'), fin8 = T.marca - saca(/function pregunta[\s\S]*?t1 = T\.marca - ([\d.]+)/, 0.06, 'cuándo acaba la pregunta'), saltos = [];
for (let i = 1; S.TB.pregunta + i * paso8 < Math.min(fin8 - 0.06, S.TB.vuelve - 0.02); i++) if (i * paso8 > ini8 + 1e-6) saltos.push(r4(S.TB.pregunta + i * paso8));
const letra8 = saca(/letras8 \+ ([\d.]+) \* i/, 0.07, 'cada cuánto sale una letra');

console.log(JSON.stringify({ T: palabras, TB: S.TB, paso: PASO, curvas, lado, metros, cam, estallidos, losas, plantas: plantas.map(r4), letras, amagos: S.amagos, saltos, letra8, bombillasCruza: M.CRUZA.n, avisos }));
