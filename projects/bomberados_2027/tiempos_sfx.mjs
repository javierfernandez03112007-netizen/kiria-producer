// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js y sitios.js salen T, S.TB, las curvas y dónde cae cada cosa en la imagen. Lo que cada módulo guarda para sí (los pasos, los manotazos de ella, la ruleta, cuándo se enciende el móvil, los botes de la pancarta…) se lee de SU archivo:
// si un módulo cambia de forma y no se encuentra, se pone el valor de ahora y se avisa. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { cl, mx, sm, pr } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; if (t >= b) return null; let lo = t - p, hi = t; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(m) ? hi = m : lo = m; } return hi; };

// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ojo = (q, t) => { const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]), der = [-a[2] / h, 0, a[0] / h], arr = [-a[0] * a[1] / h, h, -a[2] * a[1] / h], d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2]; return { x: por(der), y: por(arr), z: por(a), m: Math.hypot(...d), fov }; };
const ve = (q, t) => { const o = ojo(q, t), medio = Math.atan(Math.tan(o.fov * Math.PI / 360) * 9 / 16); return [0.87 * Math.tanh(Math.atan2(o.x, Math.max(0.01, o.z)) / medio), o.m]; };      // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
const alto = (q, t) => { const o = ojo(q, t); return 960 - 960 / Math.tan(o.fov * Math.PI / 360) * o.y / Math.max(0.01, o.z); };                                                       // y en píxeles de 1920
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };      // algo que pasa en t, en el punto q
const pt = (o, y) => [o.x, y, o.z], num = i => [M.NUM.x, M.planta(i) + M.NUM.y, 0], chk = i => [M.NUM.x - 1.2, M.planta(i) + M.NUM.y, 0];
const enY = (y, a = 0, b = 0) => M.enEscala((M.ESCALA.P1[1] - y) / M.EJES.u[1], a, b), FAN = i => enY(M.enEscala(M.sPeldano(M.NOVATO.peldano) - 1.0)[1] - (3 - i) * M.TORRE.planta, 0, 0.3), VEN = [M.VICTIMA.x, M.VICTIMA.y + 1.2, 0.2];
const SITIOS = { novato: t => { const { p } = S.dondeNovato(t); return [p[0], p[1] + 1.1, p[2]]; }, ella: () => VEN, num1: () => num(1), num2: () => num(2), num3: () => num(3), num4: () => num(4), check1: () => chk(1), check2: () => chk(2), check3: () => chk(3), check4: () => chk(4), colgado: t => [M.COLGADO.x, M.LONA.y1 - Math.max(0.29, S.lona(t)) * (M.LONA.y1 - M.LONA.y0) - 0.35, M.COLGADO.z], cero: () => pt(M.CERO, 0), cajaN: () => pt(M.CAJAS.novato, 0.44), cajaR: () => pt(M.CAJAS.rival, 0.44), movil: () => pt(M.MOVIL, M.MOVIL.y), agarre: () => pt(M.AGARRE, M.AGARRE.y), pancarta: () => [M.PANCARTA.x, M.PANCARTA.y0, M.PANCARTA.z], lona: () => [M.LONA.x, (M.LONA.y0 + M.LONA.y1) / 2, M.LONA.z] };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
const CUR = { lona: S.lona, pancarta: S.pancarta, fan1: t => S.fantasmas(1, t), fan2: t => S.fantasmas(2, t), fan3: t => S.fantasmas(3, t) }, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }

// ---- leer de los módulos
const saca = (f, re, dflt, q) => { const m = txt('web/' + f).match(re); if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const trozo = (f, re, q) => { const m = txt('web/' + f).match(re); if (!m) throw new Error(`${f}: no encuentro ${q}`); return m[0]; };
const intenta = (q, f, g) => { try { const r = f(); if (!r.length) throw new Error('nada'); return r; } catch (e) { avisos.push(`${q}: ${e.message}; lo aproximo`); return g(); } };
const evalua = (env, cuerpo) => new Function(...Object.keys(env), cuerpo)(...Object.values(env));

// ---- 1 · ÉL EN LA ESCALA: cada bota en su peldaño (novato.js, pieBaja: apoya al 0,96 del paso), cada mano en la baranda (manoBaja) y, con la derecha, el mosquetón. En «salta» se deja caer
const N = M.NOVATO, PE = M.ESCALA.paso, salta = TB.aterriza - saca('novato.js', /(?:SALTA = AT - |\bVU = )([\d.]+)/, 0.62, 'cuándo salta de la escala'), kPie = saca('novato.js', /s \+= 2 \* PE \* sm\(0\.06, ([\d.]+), k\)/, 0.96, 'cuándo apoya la bota'), veces = { L: 0, R: 0 }, baja = [], manos = [], saca_ = [];
S.pasos.forEach((p, i) => {
  const g = p.bota === 'L' ? 1 : -1, s0 = M.sPeldano((g > 0 ? N.peldano - 1 : N.peldano) + 2 * veces[p.bota]++), t = p.t0 + kPie * p.d, tm = p.t0 + 0.82 * p.d; if (t > salta) return;
  const deprisa = i >= TB.pasos.length ? 1 : 0; saca_.push(suc(p.t0, M.enEscala(s0, 0.1 * g, 0), { i, deprisa })); baja.push(suc(t, M.enEscala(s0 + 2 * PE, 0.1 * g, 0), { i, deprisa })); manos.push(suc(tm, M.enEscala(s0 - 1.0, -0.25 * g, M.ESCALA.baranda), { i, mosqueton: g > 0, deprisa }));
});
// arriba, al llegar (PV): los dos últimos peldaños
const sube = intenta('los últimos peldaños', () => evalua({ AG: TB.agarra }, trozo('novato.js', /PV = \[\[.*?\]\]/, 'los últimos peldaños').replace('PV =', 'return')), () => [[TB.agarra - 1.02, 0.44, 'L'], [TB.agarra - 0.56, 0.44, 'R']]).map(([t0, d, s]) => suc(t0 + 0.94 * d, M.enEscala(M.sPeldano(N.arriba), s === 'L' ? 0.1 : -0.1, 0), { sale: r4(t0) }));
const gancho = suc(TB.agarra - saca('novato.js', /sin\(Math\.PI \* pr\(t, AG - ([\d.]+), 0\.28\)\)/i, 1.0, 'cuándo cambia el mosquetón arriba') + 0.26, M.enEscala(M.sPeldano(N.arriba) - 0.9, -0.25, M.ESCALA.baranda));

// «…se baja», al final: descuelga la bota de abajo, tantea el aire y la vuelve a subir a su peldaño
const tantea = (() => { const f = txt('web/novato.js').match(/const Q6 = (Math\.min\(.*?\));/), q = f ? evalua({ T, TB }, 'return ' + f[1]) + T.end : null, p = M.enEscala(M.sPeldano(N.peldano), -0.1, 0); if (!f) { avisos.push('novato.js: no encuentro el tanteo de la bota del final (Q6): lo quito'); return []; } return [suc(q + 0.03, p), suc(q + 0.86, p)]; })();

// ---- 2 · ELLA (veterana.js): los manotazos en el aire, los brazos abiertos, la mano a la frente y la otra, que se le cae en el alféizar
const A1 = TB.adios + saca('veterana.js', /A1 = TB\.adios \+ ([\d.]+)/, 0.62, 'cuándo se rinde'), alf = [1.95 + 0.3, M.VICTIMA.y + M.VENTANA.y0, 0];
const ella = { manotazos: intenta('sus manotazos', () => evalua({}, trozo('veterana.js', /const MAN = \[\[.*?\]\];/, 'los manotazos') + ' return MAN;'), () => [[0.40, 0.17], [0.86, 0.17], [1.24, 0.15]]).map(([t]) => suc(t, [2.25, 13.1, 0.5])), senala: suc(T.piso1, VEN), pecho: suc(T.salvarla + 0.05, VEN), abre: suc(TB.adios + 0.10, VEN), alfeizar: suc(A1 + 0.40, alf), suelta: suc(TB.miran + 0.02 + 0.50, alf), cordon: suc(TB.pancarta - 0.02, [1.5, M.VICTIMA.y + 1, 0.1]), ven: [] };
{ const cR = TB.resbala, f = saca('veterana.js', /sin\(\(c - cR\) \* TAU \* ([\d.]+) - 1\.2\)/, 1.15, 'cómo lo anima'); for (let j = 1; j < 6; j++) { const t = cR + ((Math.PI / 2 + 1.2) / (2 * Math.PI) - j) / f; if (t > TB.casa + 0.55 * (T.end - TB.casa)) ella.ven.unshift(suc(t, [2.25, 13.2, 0.5])); } }

// ---- 3 · los letreros, en su sitio. pasan: cuándo asoma cada uno por arriba cuando el dron sube por la fachada (y el 4, en rojo)
const letreros = [1, 2, 3].map(i => ({ apaga: suc(TB.apaga[i], num(i)), enciende: suc(TB.enciende[i], num(i)), check: suc(TB.check[i], chk(i)), pasa: null })); for (const i of [1, 2, 3]) letreros[i - 1].pasa = suc(cuando(t => alto(num(i), t) > 300, TB.sube, TB.agarra) ?? mx(TB.sube, TB.agarra, 0.2 * i), num(i));
const rojo4 = suc(Math.min(TB.verde4 - 0.18, cuando(t => alto(num(4), t) > 300, TB.sube, TB.verde4) ?? TB.verde4 - 0.45), num(4)), verde4 = suc(TB.verde4, num(4)), check4 = suc(TB.verde4 + 0.10, chk(4));

// ---- 3 bis · sus fantasmas: los peldaños que se encienden en dorado hasta cada ✔ (S.oro, de i − 1 a i): seis por piso; el último es el del ✔
const oro = [1, 2, 3].map(i => Array.from({ length: 6 }, (_, j) => { const v = i - 1 + (j + 1) / 6 - 1e-3, t = j === 5 ? TB.check[i] : cuando(t => S.oro(t) >= v, i > 1 ? TB.check[i - 1] : TB.check[1] - 0.40, TB.check[i]) ?? TB.check[i] - 0.04 * (5 - j); return suc(t, enY(M.planta(i) - M.TORRE.planta * (1 - (j + 1) / 6))); })), fantasmas = [1, 2, 3].map(i => suc(TB.check[i], FAN(i)));

// ---- 4 · en el 0: se sacude las manos, gira los pies, la palmada en el casco
const fSac = saca('novato.js', /sacude = t => \(P, s\) => \{[^\n]*?Math\.sin\(TAU \* ([\d.]+) \* \(t - TB\.sacude\)\)/, 3.6, 'cómo se sacude las manos'), sacude = []; for (let k = 0; k < 9; k++) { const t = TB.sacude + k / (2 * fSac); if (t < TB.sacude + 0.52) sacude.push(suc(t, [N.cero.x, 1.2, N.cero.z + 0.3])); }
const SEN = TB.senala + saca('novato.js', /SEN = TB\.senala \+ ([\d.]+)/, 0.30, 'cuándo gira'), pieCero = intenta('cómo gira los pies', () => evalua({ SEN, CA: TB.casco, F1: {}, F2: {} }, trozo('novato.js', /const PC = \[\[.*?\]\];?|const PC = \[\[[\s\S]*?\]\](?=, yC)/, 'los pies en el 0').replace(/;?$/, ';') + ' return PC;'), () => [[SEN, 0.24], [SEN + 0.22, 0.24], [TB.casco + 0.20, 0.24], [TB.casco + 0.40, 0.24]]).map(([t0, d]) => suc(t0 + d, pt(N.cero, 0)));
const senala = suc(TB.enciende[1] - 0.12, [N.cero.x, 1.6, N.cero.z]), casco = suc(TB.casco, [N.cero.x, 1.8, N.cero.z]), claro = [0.02, 0.14, 0.08, 0.10, 0.05].map((d, i) => suc(TB.subidos + d, [M.COMPAS[i].patio.x, 1.3, M.COMPAS[i].patio.z])), tu = suc(TB.tu + 0.03, [N.cero.x, 1.5, N.cero.z]);

// ---- 5 · LOS PASOS por el suelo: se ejecutan aquí las mismas líneas de cada módulo y la marcha de nov_cuerpo.js (el pie derecho pisa en las fases enteras y el izquierdo en las medias)
const GR = Math.PI / 180, TAU = 2 * Math.PI, gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k, sitio = o => ({ x: o.x, z: o.z, yaw: o.yaw * GR });
const marcha = () => evalua({ cl, mx, sm, gir }, trozo('nov_cuerpo.js', /function camino\([\s\S]*?\n  }\n/, 'la marcha') + trozo('nov_cuerpo.js', /const ritmo = .*;/, 'el ritmo') + 'return { camino, ritmo };');
const deMarcha = (c, e, o) => { const L = []; for (let f = 0.5; f < 60; f += 0.5) { const t = c.tF(f); if (t === null) break; if (t > c.t0 + 0.05) { const q = c.pos(t); L.push(suc(t, [q[0] * e, 0, q[1] * e], o)); } } return L; };
const recto = (a, b, t0, t1, per, o) => { const m = Math.max(2, Math.round((t1 - t0) / per)); return Array.from({ length: m }, (_, i) => suc(mx(t0, t1, (i + 1) / m), [mx(a.x, b.x, (i + 1) / m), 0, mx(a.z, b.z, (i + 1) / m)], o)); };
const t1A = TB.llegaNov - saca('novato.js', /t1A = TB\.llegaNov - ([\d.]+)/, 0.42, 'cuándo llega a su caja'), t0A = TB.sale0 + saca('novato.js', /t0A = TB\.sale0 \+ ([\d.]+)/, 0.06, 'cuándo sale del 0');
const anda = intenta('los pasos de él', () => { const G = marcha(), k = evalua({ C: G, CE: sitio(N.cero), BC: sitio(N.caja), t0A, t1A, P: { info: { H: 1.79 } } }, trozo('novato.js', /KA = C\.camino\(.*?\{ rumbo0: 0 \}\)/, 'cómo va a su caja').replace('KA =', 'return')); return deMarcha(k, 1, { f: 1 }); }, () => recto(N.cero, N.caja, t0A, t1A, 0.42, { f: 1 }));
const dSube = saca('novato.js', /SUBE = \[t1A - 0\.02, ([\d.]+)\]/, 0.32, 'cuánto tarda en subir la bota a la caja'), cajaN = suc(t1A - 0.02 + 0.92 * dSube, pt(M.CAJAS.novato, 0.44)), cajaR = suc(TB.llegaRival, pt(M.CAJAS.rival, 0.44));
const compas = intenta('los pasos de los otros', () => {
  const G = marcha(), f = 'companeros.js', LL = evalua({ TB, SUELTA: TB.solo + 0.55 }, trozo(f, /const LLE = \[.*?\], SAL = \[.*?\](?=, PH)/, 'cuándo llegan') + '; return [LLE, SAL];'), VIA = evalua({ BC: M.COMPAS[0].juego }, trozo(f, /VIA = \[\[\[.*?\]\]\]/, 'por dónde vienen').replace('VIA =', 'return')), ST = evalua({}, trozo(f, /const SITIO = \[[\s\S]*?\];/, 'sus sitios') + ' return SITIO;'), Q = [...txt('web/' + f).matchAll(/\{ q: '(vet|nov)', esc: ([\d.]+)/g)], pz = saca(f, /P\.info\.H, \{ paso: ([\d.]+)/, 1.05, 'su paso'), R = [];
  for (let i = 0; i < 5; i++) { const e = +Q[i][2], c = ST[i], H = Q[i][1] === 'vet' ? 1.65 : 1.79, fin = i ? [[c.juego[0], c.juego[1]]] : []; R.push(...deMarcha(G.camino(G.ritmo([[c.patio[0], c.patio[1]], ...VIA[i], ...fin].map(p => [p[0] / e, p[1] / e]), LL[1][i], LL[0][i], 1.15, 1.45), H, { paso: pz, rumbo0: null }), e, { f: 0.8, i })); } return R;
}, () => M.COMPAS.flatMap((c, i) => recto(c.patio, c.juego, i ? TB.batalla - 0.4 : TB.duelo - 1.2, i ? TB.llegaCompas : TB.llegaRival - 0.4, 0.4, { f: 0.8, i }))).sort((a, b) => a.t - b.t);

// ---- 6 · el móvil: movil_app.js
const app = { enciende: TB.enciendeMovil + saca('movil_app.js', /enciendeEn = TB => TB\.enciendeMovil \+ ([\d.]+)/, 0.26, 'cuándo se enciende el móvil'), empezar: TB.solo - saca('movil_app.js', /tEmp = TB\.solo - ([\d.]+)/, 0.13, 'el toque de EMPEZAR'), tSolo: TB.solo + saca('movil_app.js', /tSolo = TB\.solo \+ ([\d.]+) \* dSolo/, 0.55, 'el acierto en modo estudio') * (TB.duelo - TB.solo), para: TB.duelo + saca('movil_app.js', /gira = ([\d.]+) \* dDue/, 0.48, 'cuándo se para la ruleta') * (TB.batalla - TB.duelo) }; app.bSolo = app.tSolo + saca('movil_app.js', /bSolo = tSolo \+ ([\d.]+)/, 0.08, 'el acierto en modo estudio');
app.placas = [TB.rotSolo, TB.rotDuelo, TB.rotBatalla];
app.pantallas = S.pantallas.filter(([, t]) => t >= TB.solo - 1e-6).map(([, t]) => t); app.jugadores = []; for (let k = 2; k <= 6; k++) app.jugadores.push(cuando(t => S.jugadores(t) >= k, TB.duelo, TB.preg) ?? TB.duelo + 0.15 * k);
// la ruleta: a = a0 − A (1 − u)^e, con u de 0 a 1 entre duelo − 0,05 y para; ocho sectores: un clac cada vez que pasa una raya por la flecha
const RU = txt('web/movil_app.js').match(/u = pr\(t, TB\.duelo - ([\d.]+), gira \+ [\d.]+\), a = ([\d.]+) - (\d+) \* Math\.pow\(1 - u, ([\d.]+)\)/); if (!RU) avisos.push('movil_app.js: no encuentro el giro de la ruleta'); const [r0, a0, A, ex] = RU ? RU.slice(1).map(Number) : [0.05, 22.5, 1000, 2.4], gira = app.para - TB.duelo + r0;
app.clacs = []; for (let k = 0; k > -40; k--) { const w = (a0 - 45 * k) / A; if (w >= 1) break; const t = TB.duelo - r0 + gira * (1 - Math.pow(w, 1 / ex)); if (t > TB.duelo) app.clacs.unshift(t); }
for (const k of ['enciende', 'empezar', 'tSolo', 'para', 'bSolo']) app[k] = r4(app[k]); for (const k of ['pantallas', 'jugadores', 'clacs']) app[k] = app[k].map(r4);

// ---- 7 · la pancarta: cae, da el tablón y bota dos veces (pancarta.js, largo)
const LP = TB.pancarta + saca('pancarta.js', /LLEGA = TB\.pancarta \+ ([\d.]+)/, 0.42, 'cuándo llega abajo la pancarta'), wP = saca('pancarta.js', /Math\.abs\(Math\.sin\(([\d.]+) \* x\)\)/, 11.5, 'los botes de la pancarta'), pancarta = { cae: r4(TB.pancarta), llega: r4(LP), botes: [1, 2].map(k => r4(LP + k * Math.PI / wP)) };

// ---- 8 · LA LONA (lona.js): las paradas, cuándo toca abajo, cuándo golpea el precio y cuándo se recoge del todo
const kGol = txt('web/lona.js').match(/GOLPE = (Math\.max\(.*?\)), [A-Z]|GOLPE = (Math\.max\(.*?\));/); if (!kGol) avisos.push('lona.js: no encuentro el golpe del precio');
const lona = { paradas: intenta('las paradas de la lona', () => evalua({ TB }, trozo('lona.js', /const PARA = \[.*?\]/, 'las paradas') + '; return PARA;'), () => [TB.marca + 0.05, TB.linea1, TB.linea2]).map(r4), llega: r4(cuando(t => S.lona(t) >= 0.985, TB.precio, TB.precio + 3) ?? TB.precio + 0.4), golpe: r4(kGol ? evalua({ TB, T }, 'return ' + (kGol[1] || kGol[2]) + ';') : Math.max(TB.precio + 0.33, T.precio + 0.03)), vuela: saca('lona.js', /VU = ([\d.]+);/, 0.56, 'el vuelo de las letras'), tramo2: r4(TB.linea2 - saca('estado.js', /\[TB\.linea2 - ([\d.]+), 0\.41/, 0.30, 'cuándo baja el tramo de A BOMBERO')), recoge: r4(cuando(t => S.lona(t) <= 0.02, TB.casa + 0.1, T.end - 0.05) ?? TB.casa + 0.55), alto: M.LONA.y1 - M.LONA.y0, confeti: [Math.max(TB.precio + 0.33, T.precio + 0.03)] };
{ const m = txt('web/lona.js').match(/const ENLACE = (Math\.max\(TB\.mes, GOLPE \+ [\d.]+\) \+ [\d.]+)/); lona.enlace = m ? r4(evalua({ TB, GOLPE: lona.golpe }, 'return ' + m[1])) : null; if (!m) avisos.push('lona.js: no encuentro el faldón de ENLACE EN LA BIO: no suena'); }

// ---- 9 · los rótulos (rotulos.js)
const finR = T.end - saca('rotulos.js', /const fin = T\.end - ([\d.]+), otra/, 0.30, 'LE FALTA 1 PISO al final'), rot = { falta2: finR, subidos: evalua({ T, TB }, 'return ' + (txt('web/rotulos.js').match(/function subidos\(t\) \{\s*const t0 = ([^,;]+),/) || [0, 'TB.subidos'])[1] + ';'), mejor2: T.prepararte };
{ const y4 = t => { const o = ojo(num(4), t); return alto(num(4), t) + 0.63 * 960 / (Math.tan(o.fov * Math.PI / 360) * Math.max(0.1, o.m)) + 30; }, a = TB.sube + saca('rotulos.js', /t0 = TB\.sube \+ ([\d.]+), t1 = TB\.pancarta/, 0.6, 'TUS FALLOS'); rot.tusFallos = Math.min(TB.verde4 - 0.20, cuando(t => y4(t) > 440, a, TB.verde4) ?? a + 0.3); }      // asoma por arriba, debajo del 4
const pregunta = intenta('las palabras de la pregunta', () => [...txt('web/rotulos.js').matchAll(/\['([^'\]]+)', (TB?)\.(\w+), (?:BLANCO|NARANJA)\]/g)].map(m => ({ w: m[1], t: r4((m[2] === 'T' ? T : TB)[m[3]] - 0.02) })), () => ['que9', 'proposito', 'repites', 'cada9', 'enero'].map(k => ({ w: k, t: r4(T[k] - 0.02) }))).filter((q, i, L) => !(L[i + 1] && Math.abs(L[i + 1].t - q.t) < 0.03));      // las que salen juntas suenan una vez
{ const t2 = T.end - saca('rotulos.js', /t2 = T\.end - ([\d.]+), LLEGA/, 0.35, 'el globo del final'), k = saca('rotulos.js', /LLEGA = Math\.min\(TB\.casa \+ ([\d.]+) \* \(T\.end - TB\.casa\)/, 0.47, 'cuándo llega el avión'); rot.llega = Math.min(TB.casa + k * (T.end - TB.casa), t2 - 0.95); }
for (const k in rot) rot[k] = r4(rot[k]);

// ---- 10 · EL DE LA CUERDA (colgado.js): los ✔ que salen de su móvil (rotulos.js, ACI), los toques del rollo en su casco y la cuerda cuando se deja caer
const colgado = { aciertos: intenta('los aciertos del compañero de la cuerda', () => evalua({ T, TB }, trozo('rotulos.js', /const ACI = \[\]; for \([^;]*;[^;]*;[^)]*\) ACI\.push\(\[u, i\]\);/, 'los ✔ de su móvil') + ' return ACI;').map(([u]) => u), () => { const L = []; for (let u = T.marca + 0.62; u < TB.suelta - 0.12; u += 0.31) L.push(u); return L; }).map(r4), topes: TB.topes.map(r4), mira: r4(TB.suelta - 0.27), cuerda: [r4(TB.suelta), r4(TB.precio + 0.40)] };
try {      // cuándo le toca de verdad: se ejecutan aquí las cuentas del rollo y del muelle de su cuerda
  const c = evalua({ T, TB, S, LO: M.LONA, HUECO: M.COLGADO.hueco, cl, mx }, trozo('colgado.js', /const ESC = LO\.ancho[\s\S]*?(?=\n  const lee = )/, 'el viaje del de la cuerda') + '; return { TOQ, CAE, u: t => tu[Math.min(N - 1, Math.max(0, Math.round((t - T0) / DT)))] };'), al_ = +(txt('web/colgado.js').match(/ALZA = CAE - ([\d.]+)/) || [0, 0.27])[1];
  if (!c.TOQ.length) throw new Error('no hay toques'); colgado.topes = c.TOQ.map(([t]) => r4(t)).filter((t, i, L) => !i || t - L[i - 1] > 0.08); colgado.mira = r4(c.CAE - al_); colgado.cuerda = [r4(c.CAE), r4(cuando(t => alto([M.COLGADO.x, c.u(t), M.COLGADO.z], t) > 1925, c.CAE + 0.2, c.CAE + 2.1) ?? c.CAE + 0.8)];
} catch (e) { avisos.push(`colgado.js: ${e.message}; pongo TB.topes y TB.suelta`); }
// el segundo cañonazo, flojo (companeros.js o confeti.js; si aún no lo dicen, 0,25 s después de apagarse el 1)
const flojo = TB.apaga[1] + +((txt('web/companeros.js') + txt('web/confeti.js')).match(/TB\.apaga\[1\] \+ ([\d.]+)/) || [0, 0.25])[1], boca = [M.COMPAS[1].patio.x + 0.2, 1.4, M.COMPAS[1].patio.z + 0.4];

console.log(JSON.stringify({ T: palabras, TB, paso: PASO, curvas, lado, metros, cam, salta: r4(salta), saca: saca_, baja, manos, sube, gancho, ella, letreros, rojo4, verde4, check4, sacude, pieCero, senala, casco, claro, tu, anda, compas, cajaN, cajaR, canon: suc(TB.confeti, boca), canon2: suc(flojo, boca), tantea, oro, fantasmas, colgado, pregunta, app, pancarta, lona, rot, avisos }));
