// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js, sitios.js y cola_mueve.js salen T, S.TB, las curvas (fuego, hoja de la puerta, agua, lona…), cada palmada en el cristal, cada empujón, cada pisada de los 68 de la cola y dónde cae todo en la imagen.
// Lo que cada módulo guarda para sí (el ritmo de las palmas, los pasos de ella, la ruleta…) se lee de SU archivo: si no se encuentra, se pone el valor de ahora y se avisa. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), { mueve } = await mod('cola_mueve.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { mx, cl, sm } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; return Math.min(t, b); };
const saca = (f, re, dflt, q) => { const m = txt('web/' + f).match(re); if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(Math.atan2(por(der), Math.max(0.01, por(a))) / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };
const enRuta = (R, t) => { if (t <= R[0][0]) return [R[0][1], R[0][2]]; for (let i = 1; i < R.length; i++) if (t < R[i][0]) { const k = (t - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return [mx(R[i - 1][1], R[i][1], k), mx(R[i - 1][2], R[i][2], k)]; } const u = R[R.length - 1]; return [u[1], u[2]]; };
const P = M.PUERTA, F = M.FARMACIA, CRISTAL = [M.VECINO.preso.x, 1.5, 0], vecino = t => (t > TB.cambio || t < TB.sale ? [M.VECINO.preso.x, 1.3, M.VECINO.preso.z] : t < TB.sale7 - 0.35 ? (q => [q[0], 1.2, q[1]])(S.vecinoEn(t)) : (q => [q[0], 1.2, q[1]])(enRuta(S.rutaFarmacia, t)));
const ella = t => (t > TB.cambio || t < TB.tira ? [M.ELLA.empuja.x, 1.3, M.ELLA.empuja.z] : (q => [q[0], 1.3, q[1]])(S.ellaEn(t))), LC = [M.LONA.s, M.LONA.arriba - 5, M.LONA.e];
const SITIOS = { puerta: () => [P.xm, 1.5, 0], vecino, ella, el: () => [M.EL.empuja.x, 1.3, M.EL.empuja.z], farmacia: () => [(F.x0 + F.x1) / 2, 1.5, 0], lona: () => LC, fuego: () => [M.FUEGO_PORTAL.x, 1, M.FUEGO_PORTAL.z], ventana: () => [M.VENTANA.x, M.VENTANA.y, 0], chorro: t => { const q = S.mangueraEn(0, t); return [mx(q.x, 0.8, 0.5), 1.2, mx(q.z, 0, 0.5)]; } };
for (const k of ['solo', 'duelo', 'batalla', 'ella']) { const q = M.TOTEMS.filter(u => u.n === k), c = [0, 1].map(j => q.reduce((a, u) => a + (j ? u.z : u.x), 0) / q.length); SITIOS['t_' + k] = () => [c[0], 1.5, c[1]]; }
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- 1 · EL VECINO golpea el cristal (una palma y otra) · LOS EMPUJONES: la puerta tiembla
const PER = saca('vecino.js', /PER = ([\d.]+), go = /, 0.56, 'el ritmo de las palmas'), DA = saca('vecino.js', /1 - sm\(0\.80, ([\d.]+), u\)/, 0.94, 'cuándo da la palma en el cristal'), HZ = saca('estado.js', /Math\.PI \* 2 \* ([\d.]+)\), 2\) : 0/, 1.35, 'el ritmo de los empujones'), palmas = [], empujones = [], T0 = TB.cambio - T.end;
for (const f of [0, 0.5]) for (let k = Math.ceil(T0 / PER); (k + DA - f) * PER < TB.sale - 0.05; k++) { const t = (k + DA - f) * PER; if (t > T0) palmas.push(suc(t, CRISTAL, { mano: f ? 1 : -1 })); }
for (let k = Math.ceil(T0 * HZ); (k + 0.25) / HZ < TB.tira - 0.1; k++) { const t = (k + 0.25) / HZ; if (t > T0) empujones.push(suc(t, [P.xm, 1.3, 0])); }
palmas.sort((a, b) => a.t - b.t); empujones.sort((a, b) => a.t - b.t);
// ---- 2 · LA COLA: cada uno empuja (las botas resbalan), para, da dos pasos atrás, y corre a su tótem. Una lista por cosa: [t, lado, metros, fuerza]
const src = txt('web/cola.js'), num = (re, d, q) => { const m = src.match(re); if (!m) avisos.push('cola.js: no encuentro ' + q); return m ? +m[1] : d; }, ATRAS = num(/ATRAS = ([\d.]+)/, 1.6, 'los pasos atrás'), DAt = num(/DA = ([\d.]+)/, 1.12, 'lo que tardan'), RIT = num(/c \* ([\d.]+) - 0\.03 \* i/, 0.675, 'el ritmo de empujar'), N = M.COLA.n;
const Z = mueve({ S, SIT: M, n: N, inicio: i => M.enCola(i * M.COLA.sep + ATRAS) }), cola = { empuja: [], atras: [], corre: [] }, mete = (l, t, q, f) => { const [a, b] = ve([q.x, 0.1, q.z], t); l.push([r4(da(t)), +a.toFixed(3), +b.toFixed(2), +f.toFixed(2)]); };
for (let i = 0; i < N; i++) {
  const s0 = i * M.COLA.sep, q0 = M.enCola(s0), tp = TB.para + 0.10 + 0.045 * i;
  for (let k = Math.ceil(T0 * RIT * 2); ; k++) { const t = (k / 2 + 0.03 * i + 0.1) / RIT; if (t > tp) break; if (t > T0 + 0.1) mete(cola.empuja, t, q0, 0.7 + 0.3 * M.h1(i * 5 + k)); }
  for (const u of [0.42, 0.95]) mete(cola.atras, tp + u * DAt, M.enCola(s0 + ATRAS * u), 0.8 + 0.2 * M.h1(i * 3 + 7));
  let fase = M.h1(i * 9 + 2), a = Z.en(i, TB.corre).s; for (let t = TB.corre; t < Math.min(TB.sale7, TB.corre + 7); t += 1 / 60) { const q = Z.en(i, t), v = q.v; const f2 = fase + (q.s - a) / cl(0.30 + 0.28 * v, 0.42, 1.15); if (Math.floor(f2) > Math.floor(fase) && v > 0.25) mete(cola.corre, t, q, cl(0.35 + 0.28 * v, 0.3, 1.2)); fase = f2; a = q.s; }
}
for (const k in cola) cola[k].sort((a, b) => a[0] - b[0]);
// ---- 3 · LOS PASOS de los de cerca. De la ruta: una pisada cada zancada; de las zancadas de cada módulo: cuando el pie llega al suelo
const anda = (f, t0, t1, paso, o) => { const r = []; let l = 0, a = f(t0); for (let t = t0; t < t1; t += 1 / 240) { const b = f(t), d = Math.hypot(b[0] - a[0], b[2] - a[2]), v = d * 240; a = b; const p = l; l += d / Math.max(0.35, Math.min(paso, 0.35 + 0.28 * v)); if (Math.floor(l) > Math.floor(p)) r.push(suc(t, [b[0], 0.1, b[2]], { f: +cl(0.4 + 0.2 * v, 0.4, 1.2).toFixed(2), ...o })); } return r; };
const zan = (f, env) => { const o = [], s = txt('web/' + f); for (const m of s.matchAll(/\['([LR])', ([^,\]]+), ([^,\]]+)/g)) { try { const v = new Function(...Object.keys(env), 'return ' + m[3])(...Object.values(env)); if (isFinite(v)) o.push(v); } catch (e) { void e; } } return o; };
const tV = TB.mira7 - 0.16, pasos = { vecino: [...anda(vecino, TB.sale, TB.respira, 1.05), ...anda(vecino, TB.sale7 - 0.35, TB.empuja7 - 0.16, 0.95), ...zan('vecino.js', { TB, tV }).map(t => suc(t, vecino(t), { f: 0.5 }))], ella: [...zan('ella.js', { TB, tJ: TB.llega }).map(t => suc(t, ella(t), { f: 0.6 })), ...anda(ella, TB.corre, TB.llega, 1.1)], manguera: [0, 1].flatMap(i => anda(t => { const q = S.mangueraEn(i, t); return [q.x, 1, q.z]; }, TB.avanza, TB.avanza + 1.2, 0.8)) };
for (const k in pasos) { pasos[k].sort((a, b) => a.t - b.t); if (!pasos[k].length) avisos.push('ningún paso de ' + k); }
// ---- 4 · LOS TÓTEMS: cuándo sube cada uno y cuánto tarda · LA APP (movil_app.js)
const totems = M.TOTEMS.map((q, i) => suc(S.SUBE[i][0], [q.x, 1, q.z], { n: q.n, d: S.SUBE[i][1] })), dSolo = TB.duelo - TB.solo, dDue = TB.batalla - TB.duelo, app = { empezar: TB.solo - saca('movil_app.js', /tEmp = TB\.solo - ([\d.]+)/, 0.13, 'el toque de EMPEZAR'), tSolo: TB.solo + saca('movil_app.js', /tSolo = TB\.solo \+ ([\d.]+) \* dSolo/, 0.55, 'el acierto en modo estudio') * dSolo, para: TB.duelo + saca('movil_app.js', /gira = ([\d.]+) \* dDue/, 0.48, 'cuándo se para la ruleta') * dDue };
app.bSolo = app.tSolo + saca('movil_app.js', /bSolo = tSolo \+ ([\d.]+)/, 0.08, 'el acierto en modo estudio'); app.jugadores = []; for (let k = 2; k <= 6; k++) app.jugadores.push(r4(cuando(t => S.jugadores(t) >= k, TB.batalla, TB.batalla + 2)));
const RU = txt('web/movil_app.js').match(/u = pr\(t, TB\.duelo - ([\d.]+), gira \+ [\d.]+\), a = ([\d.]+) - (\d+) \* Math\.pow\(1 - u, ([\d.]+)\)/); if (!RU) avisos.push('movil_app.js: no encuentro el giro de la ruleta'); const [r0, a0, A, ex] = RU ? RU.slice(1).map(Number) : [0.05, 22.5, 1000, 2.4], gira = app.para - TB.duelo + r0;      // la ruleta: a = a0 − A (1 − u)^e; ocho sectores: un clac cada vez que pasa una raya por la flecha
app.clacs = []; for (let k = 0; k > -40; k--) { const w = (a0 - 45 * k) / A; if (w >= 1) break; const t = TB.duelo - r0 + gira * (1 - Math.pow(w, 1 / ex)); if (t > TB.duelo) app.clacs.unshift(r4(t)); }
app.toques = S.TOQUES.map(q => r4(q[0])); app.bien = TB.toca.map(t => r4(t + 0.05)); for (const k of ['empezar', 'tSolo', 'para', 'bSolo']) app[k] = r4(app[k]);
// ---- 5 · LA FARMACIA: empuja (pum, pum) y se da contra el cristal · LA LONA: los cuatro tramos · LOS RÓTULOS (rotulos.js)
const farm = { empuja: [], golpe: suc(TB.golpe, [6.74, 1.5, 0]) }, fz = saca('vecino.js', /t - TB\.empuja7\) \* ([\d.]+)/, 2.6, 'el ritmo con que empuja la farmacia'); for (let k = 0; ; k++) { const t = TB.empuja7 + (k + 0.5) / fz; if (t > TB.golpe - 0.08) break; farm.empuja.push(suc(t, [6.74, 1.5, 0])); }
const lleno = v => r4(cuando(t => S.lona(t) >= v, TB.cae[0], T.end)), lona = { cae: TB.cae.map(r4), para: TB.paraL.map(r4), marca: lleno(0.262), linea: lleno(0.47), precio: lleno(0.775), mes: lleno(0.89), lema: lleno(0.985) };
const rot = { aros: [T.tirar - 0.06, TB.lee + 0.10, T.tirar7 - 0.02].map(r4), todos: r4(TB.mismo - 0.42), tira: r4(T.tira - 0.02), fuerza: r4(TB.fuerza), tacha: r4(TB.fuerza + 0.20), otra: r4(TB.otra), solo: r4(T.solo - 0.04), duelo: r4(T.otro - 0.16), batalla: r4(T.contra - 0.02), ytu: r4(TB.mira7 + 0.06), comenta: r4(TB.comenta), siempre: r4(T.siempre10 - 0.04), avion: r4(Math.max(TB.casa + 0.34, T.siempre10 + 0.02)) };

const CUR = { fuego: S.fuego, ventanas: S.ventanas, hoja: t => S.hoja(t) / S.AB, agua: S.agua, vapor: S.vapor, lona: S.lona }, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
void sm; console.log(JSON.stringify({ T: palabras, TB, paso: PASO, alto: 10.2, curvas, lado, metros, cam, palmas, empujones, cola, pasos, totems, app, farm, lona, rot, avisos }));
