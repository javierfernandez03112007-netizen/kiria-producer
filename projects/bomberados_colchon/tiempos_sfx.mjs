// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js y sitios.js salen T, S.TB, las curvas y dónde cae cada cosa en la imagen. Lo que cada módulo guarda para sí (los pasos, la ruleta, las cápsulas que caen, las paradas de la lona…) se lee de SU archivo:
// si un módulo cambia de forma y no se encuentra, se pone el valor de ahora y se avisa. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { cl, mx, sm, pr, kf, hz } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; if (t >= b) return null; let lo = t - p, hi = t; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(m) ? hi = m : lo = m; } return hi; };

// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]), der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]);
  const az = Math.atan2(d[0] * der[0] + d[2] * der[2], Math.max(0.01, d[0] * a[0] + d[1] * a[1] + d[2] * a[2])), medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(az / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };      // algo que pasa en t, en el punto q
const pt = (o, y) => [o.x, y, o.z], el = t => { const q = S.dondeNovato(t); return [q.x, 1, q.z]; };
const SITIOS = { novato: el, maniqui: () => pt(M.MANIQUI, 0.5), esquina: () => pt(M.ESQUINA, 0.5), veterana: () => pt(M.VETERANA.dentro, 1.2), colchon: () => pt(M.COLCHON.suelo, 0.1), cajaN: () => pt(M.CAJAS.novato, 0.44), cajaV: () => pt(M.CAJAS.veterana, 0.44), movil: () => pt(M.MOVIL, M.MOVIL.y), lona: () => [M.LONA.x, 11, M.LONA.z] };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
const CUR = { lona: S.lona, linea: t => S.linea(t).k, lineaA: t => S.linea(t).a, fantasma: S.fantasma, gafas: S.gafas }, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }

// ---- leer de los módulos
const saca = (f, re, dflt, q) => { const m = txt('web/' + f).match(re); if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const trozo = (f, re, q) => { const m = txt('web/' + f).match(re); if (!m) throw new Error(`${f}: no encuentro ${q}`); return m[0]; };
const intenta = (q, f, g) => { try { const r = f(); if (!r.length) throw new Error('nada'); return r; } catch (e) { avisos.push(`${q}: ${e.message}; lo aproximo`); return g(); } };
const evalua = (env, cuerpo) => new Function(...Object.keys(env), cuerpo)(...Object.values(env));

// ---- LOS PASOS: los de verdad. Se ejecutan aquí las mismas líneas de novato.js y veterana.js (sin personaje: solo números) y la marcha de nov_cuerpo.js. En la marcha, el pie derecho pisa en las fases enteras y el izquierdo en las medias
const GR = Math.PI / 180, TAU = 2 * Math.PI, NO = M.NOVATO, sitio = o => ({ x: o.x, z: o.z, yaw: o.yaw * GR }), base = (x, z, y) => ({ x, z, yaw: y * GR }), sg = s => (s === 'L' ? 1 : -1), H = 1.79;
const del = (b, lx, lz) => [b.x + Math.cos(b.yaw) * lx + Math.sin(b.yaw) * lz, b.z - Math.sin(b.yaw) * lx + Math.cos(b.yaw) * lz], pie = (b, lx, lz) => { const [x, z] = del(b, lx, lz); return { x, z }; };
const gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k, suelo = z => (z < -0.05 ? 'serrin' : z < 0.6 ? 'algo' : 'patio');      // dentro de la sala, serrín; delante de la puerta, algo de serrín sobre el hormigón
const pisa = (t, x, z, o = {}) => suc(t, [x, 0, z], { q: r4(t), s: suelo(z), ...o });
const comun = () => { const c = trozo('nov_cuerpo.js', /function camino\([\s\S]*?\n  }\n/, 'la marcha'), r = trozo('nov_cuerpo.js', /const ritmo = .*;/, 'el ritmo'); return { ...evalua({ cl, mx, sm, gir }, c + r + 'return { camino, ritmo };'), pie, marcha: () => ({ pies: { L: {}, R: {} } }), del }; };
const deMarcha = (c, o) => { const L = []; for (let f = 0.5; f < 60; f += 0.5) { const t = c.tF(f); if (t === null) break; if (t > c.t0 + 0.05) { const q = c.pos(t); L.push(pisa(t, q[0], q[1], o)); } } return L; };
const nov = () => { const c = comun(), esq = trozo('novato.js', /esq = \(u, dx[^\n]*?\}; \}/, 'esq'), linea = trozo('novato.js', /const RUTA = [\s\S]*?(?=, correC = )/, 'la carrera'), v = trozo('novato.js', /t0R = LV \+ [\d.]+, t1R = TB\.llegaNov - [\d.]+/, 'el trote'), kr = trozo('novato.js', /KR = C\.camino\([\s\S]*?(?=, correR)/, 'el trote'), pc = trozo('novato.js', /const PC = .*?\];/, 'la vuelta en la esquina'), prr = trozo('novato.js', /const PR = .*?\];/, 'cómo se levanta');
  return evalua({ C: c, SIT: M, TB, T, GR, NO, sm, base, QC: TB.corre - T.end, ME: sitio(NO.meta), BC: sitio(NO.caja), LV: TB.levanta, P: { info: { H } }, FC0: { L: {}, R: {} }, FR0: { L: {}, R: {} } }, `const ${esq}; ${linea}; const ${v}, ${kr}; ${pc} ${prr} return { KC, KR, PC, PR, t0C, t0R };`); };
let N = null; try { N = nov(); } catch (e) { avisos.push(`pasos de él: ${e.message}; los aproximo`); }
const aprox = (a, b, per, o) => Array.from({ length: Math.max(2, Math.round((b - a) / per)) }, (_, i, A) => a + (i + 1) * (b - a) / 12).filter(t => t <= b + 1e-6).map(t => { const q = S.dondeNovato(da(t)); return pisa(t, q.x, q.z, o); });
// 1 · (al final del vídeo) la vuelta en la esquina y la carrera hasta la meta
const carrera = N ? [...N.PC.map(([a, d]) => pisa(a + d, -0.98, -2.7, { f: 0.7 })), ...deMarcha(N.KC, { f: 1.25 })] : aprox(TB.corre - T.end + 0.6, -0.1, 0.26, { f: 1.2 });
const meta = cuando(t => S.dondeNovato(t).z > M.META.z, TB.sale2, T.end - 0.02) ?? T.end - 0.4;
// 3 y 4 · tira el colchón, se da la vuelta y entra a ciegas por la senda
const ciegas = intenta('pasos a ciegas', () => { const DT = TB.entra - TB.tira, a = trozo('novato.js', /const raizT = .*?\}; \};/, 'cómo se vuelve'), b = trozo('novato.js', /const GA = TB\.gafas.*;/, 'la entrada'), c = trozo('novato.js', /const raizA = .*;/, 'la entrada'), d = trozo('novato.js', /const giraP = .*;/, 'los pasos del giro'), p = trozo('novato.js', /const planea = .*;/, 'los pasos'), e = trozo('novato.js', /const PS = \[.*?\](?=, ultimo2)/, 'los pasos'), q = trozo('novato.js', /esq = \(u, dx[^\n]*?\}; \}/, 'esq');
  const L = evalua({ C: { pie }, SIT: M, TB, T, S, GR, NO, ME: sitio(NO.meta), DT, base, sg, cl, mx, sm, pr, kf, hz }, [`const ${q};`, a, b, c, p, d, e + ';', 'return PS;'].join('\n')); return L.map(([t0, dur, f, s]) => pisa(t0 + dur, f.x, f.z, { f: 0.75, pie: s })); }, () => { const L = []; for (let i = 0; i < 9; i++) { const t = mx(TB.entra, TB.llega - 0.1, (i + 1) / 9), q = M.senda(S.andaSenda(t)); L.push(pisa(t, q.x, q.z, { f: 0.75 })); } return L; });
// 5 · se arrodilla (rodilla al suelo) y palpa: cada palmada, cuando la mano llega abajo (novato.js enSuelo)
const rod = [TB.llega - saca('novato.js', /tK = \[TB\.llega - ([\d.]+)/, 0.26, 'cuándo se arrodilla'), saca('novato.js', /tK = \[TB\.llega - [\d.]+, ([\d.]+)\]/, 0.44, 'cuánto tarda en arrodillarse')], rodilla = suc(rod[0] + 0.72 * rod[1], pt(M.ESQUINA, 0));
const fPalpa = saca('novato.js', /enSuelo = [^\n]*?f = TAU \* ([\d.]+) \* u/, 2.6, 'el ritmo de palpar'), dPalpa = saca('novato.js', /enSuelo = [^\n]*?\? 0 : ([\d.]+)\)/, 2.2, 'el ritmo de palpar'), palmadas = [];
for (const [fi, s] of [[0, 1], [dPalpa, -1]]) for (let j = -3; j < 14; j++) { const t = TB.palpa + (Math.PI + TAU * j - fi) / (TAU * fPalpa); if (t > TB.llega && t < TB.encoge - 0.24) palmadas.push(suc(t, [M.ESQUINA.x + 0.17 * s, 0, M.ESQUINA.z + 0.1], { mano: s })); }
palmadas.sort((a, b) => a.t - b.t);
// 6 · se levanta y va al trote hasta su caja
const trote = N ? [...N.PR.map(([a, d]) => pisa(a + d, -0.95, -2.5, { f: 0.7 })), ...deMarcha(N.KR, { f: 1 })] : aprox(TB.levanta + 0.5, TB.llegaNov - 0.35, 0.3, { f: 1 });
// 7 · llegan ella y los otros cuatro
const tP = TB.llegaVet - saca('veterana.js', /tP = TB\.llegaVet - ([\d.]+)/, 0.5, 'cuándo llega ella'), ella = intenta('pasos de ella', () => { const l = trozo('veterana.js', /const tE0 = [\s\S]*?(?=, ME = C\.marcha)/, 'por dónde entra'); return deMarcha(evalua({ C: comun(), TB, GR, BE: sitio(M.VETERANA.espera), BC: sitio(M.VETERANA.caja), P: { info: { H: 1.65 } } }, l + '; return KE;'), { f: 0.8 }); }, () => [0.75, 0.4, 0].map(d => pisa(tP - d, 1.6 + d, 2.6, { f: 0.8 })));
const LLE = intenta('cuándo llegan los otros', () => evalua({ TB }, trozo('companeros.js', /const LLE = \[.*?\];/, 'LLE') + ' return LLE;'), () => [-0.03, -0.2, -0.13, 0.04].map(d => TB.llegaCompas + d)), compas = []; LLE.forEach((b, i) => { const a = TB.batalla - 0.38 + 0.02 * i, m = Math.max(3, Math.round((b - a) / 0.37)), c = M.COMPAS[i]; for (let j = 1; j <= m; j++) { const k = j / m; compas.push(pisa(mx(a, b, k), mx(c.de[0], c.x, 1 - (1 - k) ** 1.4), mx(c.de[1], c.z, k), { f: j === m ? 1.1 : 0.7, i })); } }); compas.sort((a, b) => a.t - b.t);

// ---- el móvil: movil_app.js y rotulos.js
const app = { empezar: TB.solo - saca('movil_app.js', /tEmp = TB\.solo - ([\d.]+)/, 0.13, 'el toque de EMPEZAR'), tSolo: TB.solo + saca('movil_app.js', /tSolo = TB\.solo \+ ([\d.]+) \* dSolo/, 0.46, 'el acierto en modo estudio') * (TB.duelo - TB.solo), para: TB.duelo + saca('movil_app.js', /gira = ([\d.]+) \* dDue/, 0.48, 'cuándo se para la ruleta') * (TB.batalla - TB.duelo) }; app.bSolo = app.tSolo + saca('movil_app.js', /bSolo = tSolo \+ ([\d.]+)/, 0.08, 'el acierto en modo estudio');
app.pantallas = S.pantallas.filter(([, t]) => t >= TB.solo - 1e-6).map(([, t]) => t); app.jugadores = []; for (let k = 2; k <= 6; k++) app.jugadores.push(cuando(t => S.jugadores(t) >= k, TB.duelo, TB.preg1));
// la ruleta: a = a0 − A (1 − u)^e, con u de 0 a 1 entre duelo − 0,05 y para; ocho sectores: un clac cada vez que pasa una raya por la flecha
const RU = txt('web/movil_app.js').match(/u = pr\(t, TB\.duelo - ([\d.]+), gira \+ [\d.]+\), a = ([\d.]+) - (\d+) \* Math\.pow\(1 - u, ([\d.]+)\)/); if (!RU) avisos.push('movil_app.js: no encuentro el giro de la ruleta'); const [r0, a0, A, ex] = RU ? RU.slice(1).map(Number) : [0.05, 22.5, 1000, 2.4], gira = app.para - TB.duelo + r0;
app.clacs = []; for (let k = 0; k > -40; k--) { const w = (a0 - 45 * k) / A; if (w >= 1) break; const t = TB.duelo - r0 + gira * (1 - Math.pow(w, 1 / ex)); if (t > TB.duelo) app.clacs.unshift(t); }
for (const k of ['empezar', 'tSolo', 'para', 'bSolo']) app[k] = r4(app[k]); for (const k of ['pantallas', 'jugadores', 'clacs']) app[k] = app[k].map(r4);
const capsulas = [['test', 'senda_0.12', 0.12], ['temas', '', 0.36], ['rutina', '', 0.60]].map(([k, , u]) => { const q = M.senda(u); return suc(TB[k] + saca('rotulos.js', /k = pr\(t, t0, ([\d.]+)\), v = pr/, 0.20, 'lo que tardan en caer las cápsulas'), [q.x, 0, q.z]); });
const l1 = TB.senalan + saca('rotulos.js', /u1 = TB\.senalan \+ ([\d.]+)/, 0.38, '¿A QUIÉN'), l2 = Math.max(l1 + saca('rotulos.js', /u2 = Math\.max\(u1 \+ ([\d.]+)/, 0.07, 'RETARÍAS'), T.retarias + saca('rotulos.js', /u2 = Math\.max\(u1 \+ [\d.]+, T\.retarias \+ ([\d.]+)/, 0.02, 'RETARÍAS'), TB.senalan + saca('rotulos.js', /u2 = Math\.max\([^)]*TB\.senalan \+ ([\d.]+)\)/, 0.47, 'RETARÍAS')), rot = { l1, l2, ponte2: TB.ponte + saca('rotulos.js', /win\(t, TB\.ponte \+ ([\d.]+), t1/, 0.10, 'PRUEBA'), dentro2: T.end - saca('rotulos.js', /const fin = T\.end - ([\d.]+), otra/, 0.30, 'SIGUE DENTRO al final'), chapa: TB.dentro + 0.12, avion1: Math.max(TB.casa + 0.80, TB.corre + saca('rotulos.js', /t1 = TB\.corre \+ ([\d.]+)/, 0.42, 'el avión')), etiqueta: Math.max(TB.corre + saca('rotulos.js', /t0 = Math\.max\(TB\.corre \+ ([\d.]+), TB\.casa/, 0.40, 'SE LO SABE TODO'), TB.casa + saca('rotulos.js', /t0 = Math\.max\(TB\.corre \+ [\d.]+, TB\.casa \+ ([\d.]+)\)/, 0.85, 'SE LO SABE TODO')) };
rot.comenta = Math.max(TB.comenta, l2 + saca('rotulos.js', /tc = Math\.max\(TB\.comenta, u2 \+ ([\d.]+)\)/, 0.12, 'COMENTA')); for (const k in rot) rot[k] = r4(rot[k]);

// ---- sus manos y la ropa
const gafas = cuando(t => S.gafas(t) > 0.95, TB.gafas, TB.levanta), gafasNo = cuando(t => S.gafas(t) < 0.10, TB.levanta, TB.levanta + 1), cinchas = [TB.abre, TB.abre + 0.075 * (TB.abierto - TB.abre) / 0.44], suelta = Math.min(TB.cae - 0.2, TB.tira + saca('novato.js', /suelta: TB\.tira \+ ([\d.]+)/, 0.20, 'cuándo suelta el colchón'));
const crono = saca('novato.js', /agita = q => kf\(q, \[\[-?[\d.]+, 0\], \[-?[\d.]+, [\d.]+\], \[([\d.]+), 1\]/, 0.10, 'cuándo tiene el puño arriba');
const fAg = saca('novato.js', /son = q => Math\.sin\(TAU \* ([\d.]+) \* q/, 2.35, 'cómo agita el puño'), dAg = saca('novato.js', /son = q => Math\.sin\(TAU \* [\d.]+ \* q \+ ([\d.]+)\)/, 0.7, 'cómo agita el puño'), agita = []; for (let j = 0; j < 12; j++) { const q = ((j + 0.25) * TAU - dAg) / (TAU * fAg); if (q > crono + 0.15 && q < Math.min(1.45, TB.mira - 0.3)) agita.push(r4(q)); }      // cada sacudida, arriba del todo (celebra hasta 1,45 s: novato.js, agita)
const senalan = TB.senalan + 0.5 * (0.22 - 0.06);                    // a mitad del gesto: cuando el brazo va más deprisa (novato.js: sm(SE − 0,06, SE + 0,22))
// ---- LA LONA (lona.js): las paradas, cuándo toca abajo y cuándo golpea el precio
const pl = trozo('lona.js', /const PARA = \[.*?\]/, 'las paradas') , paradas = evalua({ TB }, pl + '; return PARA;'), kGol = txt('web/lona.js').match(/GOLPE = (Math\.max\(.*?\));/); if (!kGol) avisos.push('lona.js: no encuentro el golpe del precio');
const lona = { paradas: paradas.map(r4), llega: r4(cuando(t => S.lona(t) >= 0.985, TB.precio, TB.precio + 3) ?? TB.precio + 0.4), golpe: r4(kGol ? evalua({ TB, T }, 'return ' + kGol[1] + ';') : Math.max(TB.precio + 0.33, T.precio + 0.03)), vuela: saca('lona.js', /VU = ([\d.]+);/, 0.56, 'el vuelo de las letras'), alto: M.LONA.y1 - M.LONA.y0 };

console.log(JSON.stringify({ T: palabras, TB, paso: PASO, curvas, lado, metros, cam, carrera, meta: r4(meta), ciegas, rodilla, palmadas, trote, ella, compas, app, capsulas, rot, gafas: r4(gafas ?? TB.gafas + 0.36), gafasNo: r4(gafasNo ?? TB.levanta + 0.28), cinchas, suelta: r4(suelta), crono, agita, senalan: r4(senalan), lona, avisos }));
