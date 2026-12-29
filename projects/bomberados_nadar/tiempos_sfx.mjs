// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js, sitios.js y nado.js salen T, S.TB, las curvas, las brazadas y dónde cae cada cosa en la imagen. Lo que cada módulo guarda para sí (los manotazos, la ruleta, cuándo levanta la vista cada uno…) se lee de SU archivo:
// si un módulo cambia de forma y no se encuentra, se pone el valor de ahora y se avisa. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { cl, mx, sm } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;

// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]);
  const az = Math.atan2(d[0] * der[0] + d[2] * der[2], Math.max(0.01, d[0] * a[0] + d[1] * a[1] + d[2] * a[2])), medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(az / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };      // algo que pasa en t, en el punto q
const Y = M.PAN.y, el = t => { const q = S.dondeEl(t); return [q.x, q.y + 1, q.z]; }, hombre = t => { const q = S.hombre(t); return [q.x, 0.2, q.z]; }, barco = t => { const q = S.barco(t); return [q.x, 6, q.z]; };
const SITIOS = { el, hombre, barco, movil: () => [M.MOVIL.x, M.MOVIL.y, M.MOVIL.z], punta: () => [1.3, 0, -0.1], banco: () => [M.BANCO.x, Y + 0.5, M.BANCO.r[0]] };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }

// ---- leer de los módulos
const saca = (f, re, dflt, q) => { const m = txt('web/' + f).match(re); if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const evalua = (env, cuerpo) => new Function(...Object.keys(env), cuerpo)(...Object.values(env)), GR = Math.PI / 180, TAU = 2 * Math.PI;

// ---- EL HOMBRE: cuánto lucha (curva) y cada manotazo, en el instante en que la mano da en el agua (las mismas líneas de ahogado.js)
const expr = (f, nombre) => {                                       // la expresión que hay detrás de «nombre = » en ese módulo, hasta el ; o la , de fuera de todo paréntesis
  const s = txt('web/' + f), m = new RegExp('(?:const |let |, )' + nombre + ' = ').exec(s); if (!m) throw new Error(`${f}: no encuentro ${nombre}`);
  let i = m.index + m[0].length, h = 0; const i0 = i; for (; i < s.length; i++) { const c = s[i]; if ('([{'.includes(c)) h++; else if (')]}'.includes(c)) h--; else if (h === 0 && (c === ';' || c === ',')) break; } return s.slice(i0, i);
};
const lucha = (() => {                                             // y si usa otras constantes de su módulo, se van a buscar de una en una
  const env = { S, TB, T, sm, mx, cl, GR, TAU, SIT: M }; let antes = '';
  try { const cuerpo = `const lucha = ${expr('ahogado.js', 'lucha')}; return lucha;`; for (let k = 0; k < 15; k++) try { const f = evalua(env, antes + cuerpo); for (let t = 0; t < T.end; t += 0.05) if (!isFinite(f(t))) throw new Error('no da un número en ' + t); return f; } catch (e) { const m = /^(\w+) is not defined$/.exec(e.message); if (!m) throw e; antes = `const ${m[1]} = ${expr('ahogado.js', m[1])};\n` + antes; } } catch (e) { avisos.push('cuánto lucha el hombre: ' + e.message + '; lo aproximo'); }
  return t => (1 - 0.94 * sm(TB.para - 0.12, TB.para + 0.22, t) * (1 - sm(TB.vuela4 + 0.05, TB.vuela4 + 0.5, t))) * (t < TB.cambio ? 1 - sm(TB.llega - 0.7, TB.llega + 0.2, t) : 1); })();
const PER = saca('ahogado.js', /\bPER = ([\d.]+)/, 1.1, 'el ritmo de los manotazos'), DF = saca('ahogado.js', /\bDF = (-?[\d.]+)/, 0, 'la fase de los manotazos'), GOLPE = saca('ahogado.js', /GOLPE = ([\d.]+)/, 0.70, 'cuándo da la mano en el agua'), manotazos = [];
for (const [T0, T1] of [[-6, TB.agua - 0.02], [TB.agua, TB.cambio]]) for (const d of [0, 0.5]) for (let k = Math.floor(T0 / PER) - 2; k * PER < T1; k++) { const u = (k + GOLPE - d - DF) * PER; if (u < T0 || u >= T1) continue; const real = da(u), l = lucha(real); if (l < 0.25 || (u >= 0 && real > TB.cambio)) continue; const h = S.hombre(real); manotazos.push(suc(real, [h.x, 0.05, h.z], { k: r4(l), mano: d ? 1 : -1 })); }
manotazos.sort((a, b) => a.t - b.t);

// ---- LOS QUE NADAN: cada brazada (la mano que entra) y dónde. i = −1: ÉL
const N = await mod('nado.js').catch(e => { avisos.push('nado.js: ' + e.message); return null; }), brazadas = [];
const nada = (f, i, t0, t1) => { const fa = N && N.faseNado ? t => N.faseNado(S, i, t) : t => (t - t0) / 1.05, F0 = fa(t0), F1 = fa(t1), pv = (t1 - t0) / (F1 - F0); for (let k = Math.ceil(F0 * 2); k < F1 * 2; k++) { const t = t0 + (k / 2 - F0) * pv, a = f(t - 0.06), b = f(t + 0.06), v = Math.hypot(b.x - a.x, b.z - a.z) / 0.12; if (v < 0.4) continue; const c = f(t); brazadas.push(suc(t, [c.x, 0, c.z], { i, v: r4(v) })); } };
nada(S.tu, -1, TB.asoma, TB.llega + 0.1); for (let i = 0; i < 5; i++) nada(t => S.rival(i, t), i, S.cae(i) + 0.75, Math.min(S.rival(i, 0).llega, TB.marca));
brazadas.sort((a, b) => a.t - b.t);
const saltos = [0, 1, 2, 3, 4].map(i => { const c = S.cae(i), r = S.rival(i, c + 0.001); return { salta: r4(S.salta(i)), ...suc(c, [r.x, 0, r.z], { i }) }; }).sort((a, b) => a.t - b.t);
// los cinco levantan la vista, del más cercano al más lejano
const ORD = [2, 1, 0, 3, 4], alza = [0, 1, 2, 3, 4].map(j => suc(mx(T.llevas + saca('nadadores.js', /ALZA = i => mx\(T\.llevas \+ ([\d.]+)/, 0.10, 'cuándo levantan la vista'), TB.orilla - 0.30, j / 4), [M.BANCO.x, Y + 0.8, M.BANCO.r[ORD[j]]]));

// ---- ÉL: los pies en las tablas
const pasos = [suc(TB.borde + 0.20, [M.EL.borde.x, Y, M.EL.borde.z], { f: 0.5 }), suc(TB.agacha + 0.34, [M.EL.agacha.x, Y, M.EL.agacha.z], { f: 0.8, rodilla: 1 }), suc(TB.levanta + 0.35, [M.EL.coge.x, Y, M.EL.coge.z], { f: 0.35 })];
const zancadas = [0.16, 0.36, 0.50].map((d, i) => { const k = [0.3, 0.7, 1][i]; return suc(TB.corre + d * (TB.despega - TB.corre) / 0.5, [mx(M.EL.coge.x, M.EL.salta.x, k), Y, mx(M.EL.coge.z, M.EL.salta.z, k)], { f: [0.9, 1.05, 1.4][i] }); });
// sus brazadas en el aire (seco): cada vuelta de brazo, un roce de neopreno
const P1 = saca('el.js', /PER = ([\d.]+), F0/, 1.62, 'el ritmo de la brazada en seco'), F1 = saca('el.js', /F0 = ([\d.]+), fase = q/, 0.055, 'la fase de la brazada en seco'), secas = []; for (let k = -4; k < 12; k++) { const t = (k + 0.92 - F1) * P1; if (t > TB.casa - T.end + 1.6 && t < TB.borde) secas.push(suc(t, el(da(t)))); }

// ---- el móvil: movil_app.js
const dSolo = TB.duelo - TB.solo, app = { empezar: TB.solo - saca('movil_app.js', /tEmp = TB\.solo - ([\d.]+)/, 0.13, 'el toque de EMPEZAR'), tSolo: TB.solo + saca('movil_app.js', /tSolo = TB\.solo \+ ([\d.]+) \* dSolo/, 0.55, 'el acierto en modo estudio') * dSolo, para: TB.duelo + saca('movil_app.js', /gira = ([\d.]+) \* dDue/, 0.48, 'cuándo se para la ruleta') * (TB.batalla - TB.duelo) }; app.bSolo = app.tSolo + saca('movil_app.js', /bSolo = tSolo \+ ([\d.]+)/, 0.08, 'el acierto en modo estudio');
app.pantallas = S.pantallas.filter(([, t]) => t >= TB.solo - 1e-6).map(([, t]) => t); app.jugadores = []; for (let k = 2; k <= 6; k++) { let t = TB.duelo; while (t < TB.sube7 + 1 && S.jugadores(t) < k) t += 1 / 480; app.jugadores.push(t); }
const RU = txt('web/movil_app.js').match(/u = pr\(t, TB\.duelo - ([\d.]+), gira \+ [\d.]+\), a = ([\d.]+) - (\d+) \* Math\.pow\(1 - u, ([\d.]+)\)/); if (!RU) avisos.push('movil_app.js: no encuentro el giro de la ruleta'); const [r0, a0, A, ex] = RU ? RU.slice(1).map(Number) : [0.05, 22.5, 1000, 2.4], gira = app.para - TB.duelo + r0;      // la ruleta: a = a0 − A (1 − u)^e; ocho sectores: un clac cada vez que pasa una raya por la flecha
app.clacs = []; for (let k = 0; k > -40; k--) { const w = (a0 - 45 * k) / A; if (w >= 1) break; const t = TB.duelo - r0 + gira * (1 - Math.pow(w, 1 / ex)); if (t > TB.duelo) app.clacs.unshift(t); }
app.adelanta = TB.batalla + 0.12 + 0.62 * (TB.sube7 + 0.50 + 0.08 - TB.batalla);                     // TÚ pasas al primer puesto de la clasificación
for (const k of ['empezar', 'tSolo', 'para', 'bSolo', 'adelanta']) app[k] = r4(app[k]); for (const k of ['pantallas', 'jugadores', 'clacs']) app[k] = app[k].map(r4);

// ---- las boyas, la vela y los rótulos
const boyas = TB.boya.map((t, i) => suc(t, [M.BOYA_X, 0.4, M.BOYAS[i].z]));
const vela = { precio: r4(TB.precio + saca('vela.js', /d1 = sm\(TB\.precio - [\d.]+, TB\.precio \+ ([\d.]+)/, 0.16, 'cuándo acaba de bajar el precio') * 0.55), mes: r4(TB.mes + saca('vela.js', /d2 = sm\(TB\.mes - [\d.]+, TB\.mes \+ ([\d.]+)/, 0.14, 'cuándo acaba de bajar AL MES') * 0.5) };
const rot = { mojarse: r4(Math.max(TB.casa + saca('rotulos.js', /t2 = Math\.max\(TB\.casa \+ ([\d.]+)/, 1.30, 'AÚN SIN MOJARSE'), T.aun + saca('rotulos.js', /t2 = Math\.max\(TB\.casa \+ [\d.]+, T\.aun \+ ([\d.]+)/, 0.72, 'AÚN SIN MOJARSE'))) };
const toca = suc(TB.toca, [M.EL.borde.x - 0.15, 0, 0.32]), zambulle = suc(TB.agua, [-1.32, 0, -1.31]), asoma = suc(TB.asoma, [M.EL.sale.x, 0, M.EL.sale.z]), coge = suc(TB.coge, [M.EL.coge.x, Y + 1.1, M.EL.coge.z]), llega = suc(TB.llega, hombre(TB.llega));

const CUR = { lucha, barcoM: t => ve(barco(t), t)[1] }, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
console.log(JSON.stringify({ T: palabras, TB, paso: PASO, curvas, lado, metros, cam, manotazos, brazadas, saltos, alza, pasos, zancadas, secas, app, boyas, vela, rot, toca, zambulle, asoma, coge, llega, avisos }));
