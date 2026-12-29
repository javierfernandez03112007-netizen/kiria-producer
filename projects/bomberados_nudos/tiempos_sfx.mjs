// Saca de la escena todo lo que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs [tiempos.json]  → JSON
// De web/estado.js, camara.js, sitios.js y cuerda_cae.json salen T, S.TB, las curvas (a qué velocidad corre la cuerda hacia el vacío, la punta, la lona…) y dónde cae cada cosa en la imagen. Lo que cada módulo guarda para sí (los pasos de ella, las palmadas en el rollo, el vaivén del cordón…) se lee de SU archivo:
// si un módulo cambia de forma y no se encuentra, se pone el valor de ahora y se avisa. Los tiempos salen en segundos del VÍDEO (0 … T.end): lo de antes del fotograma 0 cae al final (el vídeo es un círculo).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), txt = f => readFileSync(join(AQUI, f), 'utf8'), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js'), avisos = [];
const T = E.tiemposDe(JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') : txt('tiempos.json')), JSON.parse(txt('video.json'))), S = E.makeEstado(T), TB = S.TB, { L: _, ...palabras } = T, { cl, mx, sm } = E;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, en = i => Math.min(i * PASO, T.end - 1e-6), r4 = x => +x.toFixed(4), da = t => ((t % T.end) + T.end) % T.end;
const cuando = (f, a, b) => { let t = a; const p = 1 / 480; while (t < b && !f(t)) t += p; return Math.min(t, b); };

// ---- el dron (con su ladeo: en la bajada mira casi a plomo)
const K = C.keysCamara(T, TB, S, (x, y, z) => ({ x, y, z })), toma = t => C.toma(K, t);
const ve = (q, t) => {                                             // un punto del mundo, desde el dron: [lado (−1 … 1), metros]. El borde de la imagen cae en ±0,66; lo que queda fuera, más allá
  const { p, f, fov, giro = 0 } = toma(da(t)), v = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], m = Math.hypot(...v), a = v.map(x => x / m), h = Math.hypot(a[0], a[2]) || 1e-6, d0 = [-a[2] / h, 0, a[0] / h], u0 = [-a[0] * a[1] / h, h, -a[2] * a[1] / h], g = giro * Math.PI / 180, der = d0.map((x, i) => x * Math.cos(g) + u0[i] * Math.sin(g));
  const d = q.map((x, i) => x - p[i]), por = w => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], medio = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16); return [0.87 * Math.tanh(Math.atan2(por(der), Math.max(0.01, por(a))) / medio), Math.hypot(...d)];
};
const suc = (t, q, o = {}) => { const [a, b] = ve(q, t); return { t: r4(da(t)), lado: r4(a), m: +b.toFixed(2), ...o }; };      // algo que pasa en t, en el punto q
const CO = M.enPared(M.COLGADO.s, M.COLGADO.d, M.COLGADO.e), rollo = t => [M.LONA.s, -(M.LONA.d0 + Math.max(0.2, S.lona(t) * (M.LONA.d1 - M.LONA.d0))), 0.6];
const SITIOS = { el: t => (S.sentado(t) ? [M.NOVATO.x, 0.6, M.NOVATO.z] : CO), monton: () => [M.MONTON.x, 0, M.MONTON.z], borde: () => [M.CAE.x, 0, 0], formas: () => M.FORMAS.p, seguro: () => [M.SEGURO.x, 0.05, M.SEGURO.z], union: () => M.UNION, rollo, rio: () => [-40, -108, 56] };
const lado = {}, metros = {}, cam = []; for (const k in SITIOS) { lado[k] = []; metros[k] = []; }

// ---- leer de los módulos
const saca = (f, re, dflt, q) => { let m = null; try { m = txt('web/' + f).match(re); } catch { /* no está */ } if (!m) avisos.push(`${f}: no encuentro ${q}; pongo ${dflt}`); return m ? +m[1] : dflt; };
const evalua = (env, cuerpo) => new Function(...Object.keys(env), cuerpo)(...Object.values(env)), GR = Math.PI / 180, TAU = 2 * Math.PI, gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;
const trozo = (f, re, q) => { const m = txt('web/' + f).match(re); if (!m) throw new Error(`${f}: no encuentro ${q}`); return m[0]; };
const expr = (f, nombre) => {                                       // la expresión que hay detrás de «nombre = » en ese módulo, hasta el ; o la , de fuera de todo paréntesis
  const s = txt('web/' + f), m = new RegExp('(?:const |let |, )' + nombre + ' = ').exec(s); if (!m) throw new Error(`${f}: no encuentro ${nombre}`);
  let i = m.index + m[0].length, h = 0; const i0 = i; for (; i < s.length; i++) { const c = s[i]; if ('([{'.includes(c)) h++; else if (')]}'.includes(c)) h--; else if (h === 0 && (c === ';' || c === ',')) break; } return s.slice(i0, i);
};

// ---- LA CUERDA, HACIA EL VACÍO: la caída de verdad (cuerda_cae.json, la simulación que se ve) con el mismo reloj que cuerda.js. En cada instante: metros por segundo que pasan por el borde, y a cuánto corre la punta y dónde está
const DA = JSON.parse(txt('web/cuerda_cae.json')), nP = DA.n, B8 = Buffer.from(DA.datos, 'base64'), D16 = new Int16Array(B8.buffer.slice(B8.byteOffset, B8.byteOffset + B8.length)), NF = D16.length / (nP * 3), H = DA.L / (nP - 1), HI = DA.hitos, KR = [[TB.empuja, 0], [TB.cae, HI.cae], [TB.punta, HI.punta], [TB.clava, HI.clava]];
const reloj = c => { if (c <= KR[0][0]) return c - KR[0][0]; for (let i = 1; i < KR.length; i++) if (c < KR[i][0]) return mx(KR[i - 1][1], KR[i][1], (c - KR[i - 1][0]) / (KR[i][0] - KR[i - 1][0])); return HI.clava + c - TB.clava; };
const foto = te => { const f = Math.round(cl((te + DA.antes) * DA.fps, 0, NF - 1)); let fuera = 0; for (let i = 0; i < nP; i++) { const y = D16[(f * nP + i) * 3 + 1] / 4000, z = D16[(f * nP + i) * 3 + 2] / 4000; fuera += cl(0.5 - Math.min(y / 0.02, (0.02 - z) / 0.04)); } return { fuera: fuera * H, p: [0, 1, 2].map(j => D16[f * nP * 3 + j] / 4000) }; };
const DT = 1 / 30, corre = t => (t < TB.empuja - 0.1 || t > TB.clava + 0.1 ? 0 : Math.max(0, foto(reloj(t + DT)).fuera - foto(reloj(t - DT)).fuera) / (2 * DT)), punta = t => foto(reloj(t)).p, vPunta = t => (t < TB.empuja - 0.1 || t > TB.clava ? 0 : Math.hypot(...punta(t + DT).map((x, j) => x - punta(t - DT)[j])) / (2 * DT));
SITIOS.punta = t => (t < TB.levanta ? punta(t) : M.FORMAS.p); lado.punta = []; metros.punta = [];

// ---- ELLA: la carrera (la marcha de nov_cuerpo.js, con el camino de veterana.js) y las rodilleras en el hormigón
const pasos = (() => {
  try {
    const G = evalua({ cl, mx, sm, gir }, trozo('nov_cuerpo.js', /function camino\([\s\S]*?\n  }\n/, 'la marcha') + trozo('nov_cuerpo.js', /const ritmo = .*;/, 'el ritmo') + 'return { camino, ritmo };'), L0 = M.VETERANA.lejos, t1 = evalua({ tC: TB.clava, TB }, 'return ' + expr('veterana.js', 't1')), c = evalua({ C: G, L0, TB, t1, GR, P: { info: { H: 1.66 } } }, 'return ' + expr('veterana.js', 'CA')), L = [];
    for (let f = 0.5; f < 60; f += 0.5) { const t = c.tF(f); if (t === null) break; if (t > c.t0 + 0.05) { const q = c.pos(t); L.push(suc(t, [q[0], 0, q[1]], { f: 1 })); } } if (L.length < 3) throw new Error('solo ' + L.length + ' pasos'); return L;
  } catch (e) { avisos.push('los pasos de ella: ' + e.message + '; los pongo cada 0,27 s'); const L = []; for (let t = TB.corre + 0.25; t < TB.clava - 0.30; t += 0.27) { const k = sm(TB.corre, TB.clava - 0.30, t); L.push(suc(t, [mx(M.VETERANA.lejos.x, 0.66, k), 0, mx(M.VETERANA.lejos.z, -1.7, k)], { f: 1 })); } return L; }
})();
const desliza = { a: r4(TB.clava - 0.30), b: r4(TB.clava), lado: r4(ve([0.95, 0, -0.9], TB.clava - 0.15)[0]) };

// ---- ÉL, abajo: palmadas en el rollo, y el cordón suelto, que se mece (tac: la puntita, en la bota)
const fPal = saca('novato.js', /pal = 0\.0\d+ \* Math\.abs\(Math\.sin\(\(t - TB\.rollo\) \* TAU \* ([\d.]+)\)\)/, 1.5, 'las palmadas en el rollo'), palmadas = []; for (let k = 0; k < 9; k++) { const t = TB.rollo + 0.06 + k / (2 * fPal); if (t < TB.botas - 0.30) palmadas.push(suc(t, [M.LONA.s + M.LONA.ancho / 2, -M.LONA.d0 - 0.2, 0.6])); }
const fMece = saca('novato.js', /0\.24 \* Math\.sin\(\(t - TB\.vela\) \* TAU \* ([\d.]+)\)/, 0.98, 'el vaivén del cordón'), mece = []; for (let k = 0; k < 12; k++) { const t = TB.vela + (k + 0.5) / (2 * fMece); if (t > TB.botas + 0.3 && t < TB.comenta + 0.3) mece.push(suc(t, [1.74, -24.56, 0.95], { va: k % 2 ? -1 : 1 })); }

// ---- LA LONA: se desenrolla a tramos. Cuándo llega cada uno (el final de cada tirón), y las vueltas de cuerda que se sueltan
const lleno = v => r4(cuando(t => S.lona(t) >= v, TB.cae8, T.end)), lona = { marca: lleno(0.27), lema: lleno(0.40), linea2: lleno(0.545), precio: lleno(0.80), mes: lleno(0.965) };
const NV = saca('lona.js', /\bNV = (\d+)/, 9, 'cuántas vueltas atan el rollo'), dV = saca('lona.js', /sue = i => TB\.tira \+ 0\.02 \+ ([\d.]+) \* i/, 0.012, 'cada cuánto se suelta una vuelta'), sueltas = Array.from({ length: NV }, (_, i) => suc(TB.tira + 0.02 + dV * i, [M.LONA.s + M.LONA.ancho * (0.5 - i / NV), -M.LONA.d0, 0.7]));

// ---- los rótulos (si rotulos.js cambia algún instante, se dice aquí)
const rot = { cordones: T.cordones, sin: T.sin, bombero: T.bombero, seguros: T.seguros, chicote: TB.arriba, seno: TB.u1, gaza: TB.g1, coca: TB.c1, firme: T.firme, unir: TB.une + 0.08, sujetar: TB.rollo + 0.08, como: TB.preg, comenta: TB.comenta }; for (const k in rot) rot[k] = r4(rot[k]);

const clava = suc(TB.clava, M.PT), clac = suc(TB.clac, [M.SEGURO.x, 0.05, M.SEGURO.z]), tironC = suc(TB.tiron, [0.35, 0.3, 0.02]);
const CUR = { corre, vPunta, lona: t => S.lona(t) }, curvas = {}; for (const k in CUR) curvas[k] = [];
for (let i = 0; i < n; i++) { const t = en(i); for (const k in CUR) curvas[k].push(r4(CUR[k](t))); for (const k in SITIOS) { const [a, b] = ve(SITIOS[k](t), t); lado[k].push(r4(a)); metros[k].push(+b.toFixed(2)); } cam.push(toma(t).p.map(r4)); }
console.log(JSON.stringify({ T: palabras, TB, paso: PASO, alto: M.LONA.d1 - M.LONA.d0, curvas, lado, metros, cam, pasos, desliza, palmadas, mece, lona, sueltas, rot, clava, clac, tironC, avisos }));
