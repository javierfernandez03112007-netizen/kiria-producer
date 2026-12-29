// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON  (con otro tiempos.json se prueba otra voz)
// De web/estado.js, camara.js y sitios.js salen T, S.TB, las curvas y dónde cae cada cosa en la imagen (lado −1 … 1 y metros hasta el dron). Lo que guardan para sí bloques.js y rotulos.js se lee de su archivo: si cambia de forma y no se encuentra, se pone el valor de ahora y se avisa.
// Los tiempos salen en segundos del VÍDEO (0 … T.end). Los PASOS los hace pasosDe(): cuando existan los actores y digan sus pisadas exactas, se cambia SOLO ahí.
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { cl, mx, sm } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; if (t >= b) return null; let lo = t - p, hi = t; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(m) ? hi = m : lo = m; } return hi; };

// ---- el dron
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado, metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
  const { p, f, fov } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]), der = [-a[2] / h, 0, a[0] / h], d = q.map((x, i) => x - p[i]);
  const az = Math.atan2(d[0] * der[0] + d[2] * der[2], Math.max(0.01, d[0] * a[0] + d[1] * a[1] + d[2] * a[2])), medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16);
  return [0.87 * Math.tanh(az / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };      // algo que pasa en t, en el punto q
const de = (q, y) => t => { const o = S[q](t); return [o.x, y, o.z]; }, FU = M.FUSIBLE, BL = M.BLOQUES, E1 = M.ELECTRICISTA;
const SITIOS = {
  mano: () => M.PELADO.p, hombre: t => { const v = S.victima(t); return [v.x + (v.pose === 'suelto' ? 0.45 * v.k : 0), 1.15, v.z]; }, gancho: () => [E1.x, 1.05, E1.z + 0.1], banqueta: () => [M.BANQUETA.x, M.BANQUETA.alto, M.BANQUETA.z], alfombra: () => [M.ALFOMBRA.x, 0, M.ALFOMBRA.z],
  vet: de('vet', 1.2), nov: de('nov', 1.2), compa: de('compa', 1.2), puertas: () => [0, 1.2, 0], columna: t => [BL.columna.x, BL.lado * Math.max(1, S.bloques(t).n), BL.columna.z], uno: () => [BL.uno.x, BL.lado / 2, BL.uno.z], lavadora: () => [3.70, 1.0, -1.0], borne: () => [0.2, 2.0, 0],
  ...Object.fromEntries([0, 1, 2].flatMap(i => [['fus' + i, () => [FU.x[i], FU.y, FU.z]], ['farola' + i, () => [M.FAROLAS[i].x, M.FAROLA.alto, M.FAROLAS[i].z]]])),
};
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }
// ---- las curvas
const co = f => t => f(S.corriente(t)), CUR = {
  cable: co(c => c.cable), cuerpo: co(c => c.cuerpo), chispa: co(c => c.chispa), tiron: S.tiron, amp: S.amp, puertas: S.puertas, farola0: t => S.farola(0, t), farola1: t => S.farola(1, t), farola2: t => S.farola(2, t),
  compa: co(c => c.compa.hasta), compaK: co(c => c.compa.k), joven: co(c => c.joven.hasta), jovenK: co(c => c.joven.k * (1 - c.joven.muere)), casa: t => S.casa(t).k,
}, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }

// ---- LOS GOLPES DE LOS ACTORES: cada parte exporta GOLPES (cuándo pisa, muerde, suelta…) y de ahí sale el sonido: si se cambia un gesto, el ruido va con él
const G = {}; for (const [k, a] of [['sube', 'novato_banqueta'], ['saca', 'novato_rescate'], ['suelo', 'novato_suelo'], ['llega', 'veterana_llega'], ['fus', 'veterana_fusibles']]) G[k] = (await mod(a + '.js')).GOLPES(TB, T);
// ---- LOS PASOS. quien: 'vet' | 'nov' | 'compa' → [{ t, lado, m, s: 'losa' | 'goma', f: fuerza, corre }]
// Los de ella y los del joven, de sus GOLPES. Los del tercero (companero.js no se puede leer desde aquí): se anda por el camino de estado.js y se pisa cada 0,75 m corriendo o 0,65 andando, y una vez más al pararse. Un salto de sitio fuera de cuadro (más de 20 m/s) no son pasos.
const AL = M.ALFOMBRA, suela = (o, t) => (S.alfombra(t + 0.12).rollo < 0.5 && S.alfombra(t).visible && Math.abs(o.x - AL.x) < AL.ancho / 2 && Math.abs(o.z - AL.z) < AL.fondo / 2 ? 'goma' : 'losa'), pisada = (quien, corre, f) => t => { const o = S[quien](t); return suc(t, [o.x, 0, o.z], { s: suela(o, t), f, corre }); };
function pasosDe(quien) {
  const L = [], d = 1 / 400; let a = S[quien](0), m = 0, vmax = 0, quieto = true;
  const pisa = (t, o, f) => { L.push(suc(t, [o.x, 0, o.z], { s: suela(o, t), f: r4(f), corre: vmax > 2.0 })); m = 0; };
  for (let t = d; t < T.end; t += d) {
    const b = S[quien](t), v = Math.hypot(b.x - a.x, b.z - a.z) / d;
    if (!b.visible || !a.visible || v > 20) { m = 0; quieto = true; vmax = 0; } else if (v > 0.12) { quieto = false; vmax = Math.max(vmax, v); m += v * d; if (m >= (vmax > 2.0 ? 0.75 : 0.65)) pisa(t, b, vmax > 2.0 ? 1 : 0.75); } else if (!quieto) { if (m > 0.10) pisa(t, b, 0.6); quieto = true; vmax = 0; m = 0; }
    a = b;
  }
  return L.filter((p, i) => !i || p.t - L[i - 1].t > 0.12);
}
const porT = L => L.sort((a, b) => a.t - b.t).filter((p, i, Q) => !i || p.t - Q[i - 1].t > 0.05);
const pasos = {
  vet: porT([...G.llega.pisadas.map(pisada('vet', true, 1)), ...G.llega.pasos.map(pisada('vet', false, 0.8)), ...G.fus.pasos.map(pisada('vet', false, 0.65))]),
  nov: porT([...G.suelo.novEntra.map(pisada('nov', false, 0.75)), ...G.suelo.novAtras.map(pisada('nov', false, 0.6)), ...G.suelo.novCartel.map(pisada('nov', false, 0.6)), ...G.suelo.novAdios.map(pisada('nov', false, 0.7)), ...G.suelo.novSaluda.map(pisada('nov', false, 0.8)), ...G.suelo.novCorre.map(pisada('nov', true, 0.9))]), compa: pasosDe('compa'),
  victima: [0.45, 0.88].map((k, i) => suc(TB.suelta + 0.62 * k, [E1.x + 0.45 * (i + 1) / 2, 0, E1.z], { s: 'losa', f: 0.8, corre: false })) };      // los dos pasos torpes: S.victima solo da cuánto se va (0,62 s)

// ---- lo que hacen con las manos (de sus GOLPES). Los fusibles salen en orden 2, 1, 0: el i es el golpe 2 − i
const golpecitos = G.sube.filter(t => t > 0.15).map(t => suc(t, SITIOS.banqueta()));      // prueba la banqueta con la bota, dos veces, antes de subirse
const muerde = [0, 1, 2].map(i => suc(G.fus.muerde[2 - i], SITIOS['fus' + i]())), caen = [0, 1, 2].map(i => suc(G.fus.cae[2 - i], [FU.x[i] + 0.1, 0, 0.45]));
const visera = suc(G.suelo.pantallaCae, SITIOS.nov(G.suelo.pantallaCae)), aprieta = [G.saca.puno1, G.saca.puno2].map(t => suc(t, SITIOS.nov(t)));      // la pantalla del casco que cae · los dos apretones de los guantes en la pértiga
const gatillo = suc(TB.cierra - 0.24, M.PELADO.p);

// ---- bloques.js: cada uno asienta al 0,66 de su caída; el suelto toca el suelo cuando lleva T1 de T_UNO
const BJ = txt('web/bloques.js'), saca = (s, re, dflt, q) => { const m = s.match(re); if (!m) avisos.push(`no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const asienta = saca(BJ, /f < ([\d.]+) \? CAE \*/, 0.66, 'bloques.js: cuándo asienta cada bloque'), H0 = saca(BJ, /H0 = ([\d.]+)/, 0.5, 'bloques.js: desde dónde cae el suelto'), HB = saca(BJ, /HB = ([\d.]+)/, 0.055, 'bloques.js: el bote del suelto'), T3 = saca(BJ, /T3 = ([\d.]+)/, 0.035, 'bloques.js: T3'), T1 = Math.sqrt(2 * H0 / 9.81), TU = T1 + 2 * Math.sqrt(2 * HB / 9.81) + T3;
const bloques = Array.from({ length: BL.n }, (_, i) => suc(cuando(t => S.bloques(t).n >= i + asienta, TB.columna[0], TB.columna[1] + 0.05) ?? mx(TB.columna[0], TB.columna[1], (i + asienta) / BL.n), [BL.columna.x, i * BL.lado, BL.columna.z]));
const uno = suc(cuando(t => S.bloques(t).caeUno >= T1 / TU, TB.uno, TB.caeUno + 0.1) ?? TB.caeUno, SITIOS.uno());

// ---- rotulos.js: las palabras de la pregunta, el «1» y el «2», el ✓, y los dos rótulos del final, que entran a la vez
const RT = txt('web/rotulos.js'), evalua = s => new Function('T', 'TB', 'return ' + s)(T, TB), lee = (re, dflt, q) => { try { const m = RT.match(re); return r4(evalua(m[1])); } catch (e) { avisos.push(`rotulos.js: no encuentro ${q}; pongo ${dflt.toFixed(2)} s`); return r4(dflt); } };
const rot = {
  cortar: lee(/t0 = (T\.cortar - [\d.]+)/, T.cortar - 0.04, 'NO PUEDEN CORTAR'), xLuz: lee(/aspa\(p \* 0\.30, eO\(pr\(t, (T\.cortar \+ [\d.]+)/, T.cortar + 0.08, 'la ✗ de NO PUEDEN CORTAR'), fusibles: lee(/win\(t, (T\.fusibles2 - [\d.]+), t1/, T.fusibles2 - 0.30, 'LOS FUSIBLES'), noToques: lee(/function toques\(t\) \{\s*const t0 = (TB\.toca - [\d.]+)/, TB.toca - 0.02, 'NO LO TOQUES'),
  uno: lee(/\['1', 'hombreCara', ([^,]+),/, T.puede - 0.04, 'el «1»'), dos: lee(/\['2', 'compaCara', (Math\.max\([^\]]*?\)), 0\]/, Math.max(T.dos - 0.20, T.puede + 0.30), 'el «2»'), bien: lee(/const u = (TB\.muere [-+] [\d.]+)/, TB.muere - 0.04, '✓ NO PASA'),
  guantes: lee(/g0 = (T\.guantes - [\d.]+)/, T.guantes - 0.02, 'GUANTES'), pertiga: lee(/g1 = (T\.pertiga - [\d.]+)/, T.pertiga - 0.03, 'PÉRTIGA'), pinza: lee(/function pinza\(t\) \{\s*const t0 = (T\.pinza - [\d.]+)/, T.pinza - 0.02, 'PINZA'), trampa: lee(/win\(t, (T\.trampa - [\d.]+), T\.cizalla/, T.trampa - 0.02, 'TRAMPA'), extractor: lee(/u = (TB\.extractor - [\d.]+)/, TB.extractor - 0.10, 'EXTRACTOR'), final: lee(/const fin = (T\.end - [\d.]+), otra/, T.end - 0.28, 'los rótulos del final'), avion: [lee(/function manda\(t\) \{\s*const t0 = (TB\.seVa - [\d.]+)/, TB.seVa - 0.06, 'el avión'), lee(/t1 = (TB\.abiertas \+ [\d.]+);/, TB.abiertas + 0.30, 'adónde llega el avión')],
};
let pregunta = [...RT.matchAll(/\['([^'\]]+)', T\.(\w+), (?:BLANCO|NARANJA)\]/g)].map(m => ({ w: m[1], t: r4(T[m[2]] - 0.02) })); if (pregunta.length !== 3) { avisos.push('rotulos.js: no encuentro las palabras de la pregunta; pongo las de la voz'); pregunta = ['que9', 'harias', 'primero'].map(k => ({ w: k, t: r4(T[k] - 0.02) })); }

// ---- avisos: lo que se amontona con esta voz
for (const [a, b, min, q] of [[TB.planta, TB.frena, 0.6, 'la banqueta y el frenazo'], [TB.toca, TB.linea[0], 0.15, 'el agarrón y la discontinua'], [TB.gancho[1], TB.suelta, 0.25, 'el gancho y ¡FUERA!'], [TB.sale[2], TB.sale[1], 0.60, 'el fusible 1 y el 2'], [TB.sale[1], TB.sale[0], 0.60, 'el fusible 2 y el 3'], [bloques[24].t, uno.t, 0.90, 'la columna y el bloque solo'], [uno.t, TB.ventana, 0.30, 'el bloque solo y la ventana'], [TB.precio, TB.mes, 0.45, 'el precio y AL MES']]) if (b - a < min) avisos.push(`${q}: solo ${(b - a).toFixed(2)} s entre los dos (hacen falta ${min})`);

console.log(JSON.stringify({ T: palabras, TB, paso: PASO, curvas, lado, metros, cam, pasos, golpecitos, muerde, caen, visera, aprieta, gatillo, bloques, uno, rot, pregunta, avisos }));
