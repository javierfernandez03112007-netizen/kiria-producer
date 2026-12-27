// LA COREOGRAFÍA DE LAS LETRAS de «Piden un kilo»: qué letra está dónde en cada instante. Dibuja letras.js; los sitios de la ladera salen de pagina.js. TODO es función pura de t.
//   const L = await makeCoreo(THREE, R, { renderer, E, scene, S, T, SIT, M, KEYS })  → { G, set(t, cam), donde(n) → [x,y,z] | null, LT }
//   KILO sale de la K del helicóptero · la K suelta se rompe con el viento · KILO llega entera · ICAO en fila → columna → sus cuatro palabras · la tabla de 26 · IKER · la tabla · la oferta
import { makeLetras } from './letras.js';
import { ancho, viaja, une, orienta, suave } from './letras_coreo.js';
import { paginas, giro } from './pagina.js';
import { toma } from './camara.js';
import { PALABRAS, cl, mx, sm, pr, eO, bk } from './estado.js';

const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export async function makeCoreo(THREE, R, { renderer, E, scene, S, T, SIT, M, KEYS }) {
  const LT = await makeLetras(THREE, R, { renderer, E, scene }), TB = S.TB, PG = paginas(ancho, PALABRAS), V = a => new THREE.Vector3(...a);
  for (const g of [...PG.tabla, ...PG.tabla2, PG.icaoFila, ...PG.icaoCol, ...PG.iker, ...PG.oferta]) for (const l of g) { l.suelo = SIT.normal(l.p[0], l.p[2], 3); l.semilla = h1(l.p[0] * 3.1 + l.p[2]); }
  const vis = g => g.filter(l => l.ch !== ' ');
  // ---------------------------------------------------------------- letras en el aire: delante de la cámara de un instante fijo, a una distancia dada
  const baseDe = t => { const c = toma(KEYS, t), f = V(c.f).sub(V(c.p)).normalize(), r = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), u = r.clone().cross(f); return { p: c.p, f: f.toArray(), r: r.toArray(), u: u.toArray(), F: 960 / Math.tan(c.fov * Math.PI / 360) }; };
  const aire = (B, texto, px, py, alto, D, o = {}) => { const A = ancho(texto, 1), x0 = px - A.total * alto / 2, q = giro(B); return [...texto].map((ch, i) => { const c = (x0 + A.x[i] * alto - 540) / B.F, v = (960 - py) / B.F; return { ch, i, p: [0, 1, 2].map(j => B.p[j] + D * (B.f[j] + c * B.r[j] + v * B.u[j])), q, alto: alto * D / B.F, tinta: i ? 0 : 1, luz: 0.25, sucio: 0.05, sombra: 0, alza: 1, ...o }; }); };
  const mas = (l, d) => ({ ...l, p: [l.p[0] + d[0], l.p[1] + d[1], l.p[2] + d[2]] });
  // frase 3: KILO, por debajo del helicóptero y con él
  const tK = T.este + 0.1, BK = baseDe(tK), KILO3 = aire(BK, 'KILO', 545, 1235, 235, 17.5), h0 = S.heli(tK).pos;
  // frase 4: la K que se rompe y la palabra que llega
  const BR = baseDe(T.pierde), LK = aire(BR, 'K', 640, 1075, 265, 8.2)[0], BP = baseDe(T.palabra + 0.1), KILO4 = aire(BP, 'KILO', 610, 1010, 178, 8.4), CK = [0, 1, 2].map(i => (KILO4[0].p[i] + KILO4[3].p[i]) / 2);
  const radio = t => (M.gente && M.gente.ancla ? M.gente.ancla('radio', t) : [SIT.GENTE.iker.x - 0.2, 1.72, SIT.GENTE.iker.z - 0.32]), mix = (a, b, k) => a.map((x, i) => mx(x, b[i], k));
  const eul = new THREE.Euler(0, 0, 0, 'YXZ'), qh = new THREE.Quaternion();
  const enCostado = t => { const h = S.heli(t); eul.set(h.cabeceo, h.rumbo, h.alabeo, 'YXZ'); qh.setFromEuler(eul); const d = new THREE.Vector3(0, 0, 1).applyQuaternion(qh), u = new THREE.Vector3(0, 1, 0).applyQuaternion(qh), n = new THREE.Vector3(-1, 0, 0).applyQuaternion(qh), c = M.heli ? V(M.heli.ancla('costadoI')) : V(h.pos).addScaledVector(n, 1.4); c.addScaledVector(n, 0.12).addScaledVector(u, -0.72); return { p: c.toArray(), q: orienta(d.toArray(), u.toArray()), alto: 1.42 }; };
  // ---------------------------------------------------------------- la oferta: qué letra de la tabla va a cada sitio
  const T2 = PG.tabla2.flat(), OF1 = vis(PG.oferta[0]), PAR = une(T2, OF1), VAN = new Map(PAR.filter(e => e.a && e.b).map(e => [e.a, e.b])), NACEN = PAR.filter(e => !e.a).map(e => e.b);
  const W4 = [8, 2, 0, 14], N4 = [8, 10, 4, 17], TN = [TB.n1, TB.n2, TB.n3, TB.n4], TW = [TB.I, TB.C, TB.A, TB.O];      // I C A O → INDIA CHARLIE ALFA OSCAR · IKER → INDIA KILO ECHO ROMEO
  const late = (t, t0, d = 0.5) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * Math.pow(u, 0.6)); };
  let rompe = null, sitios = {};

  function lista(t) {
    const L = []; rompe = null; sitios = {};
    // ------------------------------------------------ 3 · KILO sale de la K del costado y vuelve a ella
    const f3 = T.con - 0.50; if (t > TB.abreK && t < T.con) {
      const h = S.heli(t).pos, d = [h[0] - h0[0], h[1] - h0[1], h[2] - h0[2]], a = { ...KILO3[0], ...enCostado(t), tinta: 1 }, vuelve = suave(pr(t, f3 + 0.14, 0.32)), k = suave(pr(t, TB.abreK, 0.40)) * (1 - vuelve), b = mas(KILO3[0], d); L.push({ ...viaja(a, b, k, { alto: 0.8, vueltas: 0 }), sombra: 0, luz: 0.3 });
      for (let i = 1; i < 4; i++) { const e = bk(pr(t, TB.abreK + 0.26 + i * 0.09, 0.30)) * (1 - suave(pr(t, f3 + (3 - i) * 0.03, 0.2))); if (e > 0.02) { const c = mas(KILO3[i], d); L.push({ ...c, p: mix(b.p, c.p, cl(e, 0, 1.15)), alto: c.alto * cl(e, 0, 1.12) }); } }
      sitios.kilo = b.p;
    }
    // ------------------------------------------------ 4 · la K suelta sale de la emisora, tiembla y se rompe; la palabra entera llega al helicóptero
    if (t > TB.saleK && t < TB.rompeK + 1.4) {
      const k = suave(pr(t, TB.saleK, 0.48)), r = radio(t), tb = 0.05 * sm(TB.saleK + 0.3, TB.rompeK, t), l = { ...LK, p: mix(r, LK.p, k).map((x, i) => x + tb * Math.sin(t * (47 + i * 13) + i * 2)), alto: LK.alto * mx(0.06, 1, k) }, kr = pr(t, TB.rompeK - 0.26, 1.45); sitios.rompe = LK.p;
      if (kr <= 0) L.push(l); else rompe = { ch: 'K', p: LK.p, q: LK.q, alto: LK.alto, tinta: 1, luz: 0.2, sucio: 0.05, k: kr, dur: 1.25, viento: [10.5, 1.2, 3.2], sombra: 0 };
    }
    if (t > TB.saleKilo && t < T.no + 0.42) {
      const k = suave(pr(t, TB.saleKilo, 0.40)), v = suave(pr(t, T.no - 0.16, 0.50)), r = radio(t), fin = M.heli ? M.heli.ancla('morro') : S.heli(t).pos, c = mix(mix(r, CK, k), fin, v), z = mx(0.06, 1, k) * mx(1, 0.35, v), on = 0.05 * k * (1 - v);
      KILO4.forEach((l, i) => L.push({ ...l, p: c.map((x, j) => x + (l.p[j] - CK[j]) * z + (j === 1 ? on * Math.sin(t * 11 + i * 0.9) : 0)), alto: l.alto * z })); sitios.palabra = c;
    }
    // ------------------------------------------------ 5 y 6 · ICAO en fila; la fila se tumba en columna y de cada inicial sale su palabra, de abajo arriba
    if (t > TB.icao - 0.02 && t < TB.tabla + 0.8) PG.icaoFila.forEach((a, i) => {
      const w = PG.icaoCol[i], b = w[0], k = pr(t, TB.gira + (3 - i) * 0.045, TB.girado - TB.gira - 0.135), u = pr(t, TB.tabla - 0.06 + i * 0.04, 0.64), lz = 0.75 * late(t, TW[i] - 0.03, 0.6) + 0.18;
      if (u > 0) { if (u < 1) L.push({ ...viaja(b, PG.tabla[W4[i]][0], u, { carril: i * 0.5, vueltas: 0 }), luz: 0.2 }); } else L.push(k > 0 ? { ...viaja(a, b, k, { carril: i * 0.55, vueltas: 0, alto: a.alto * 0.7 }), luz: lz } : { ...a, alza: pr(t, TB.icao + i * 0.09, 0.62), luz: lz });
      w.slice(1).forEach((l, j) => { const al = Math.min(pr(t, TW[i] - 0.09 + j * 0.026, 0.40), 1 - pr(t, TB.tabla - 0.16 + j * 0.008, 0.30)); if (al > 0) L.push({ ...l, alza: al, luz: 0.12 }); });
    });
    // ------------------------------------------------ 7 y 8 · las 26, en ola de la A a la Z
    const cae0 = T.iker - 0.42; if (t > TB.tabla && t < TB.vuelve) PG.tabla.forEach((w, i) => {
      const t0 = mx(TB.tabla + 0.12, TB.tablaFin - 0.40, i / 25), m = N4.indexOf(i), vuela = W4.indexOf(i), brillo = 0.55 * late(t, TB.ola - 0.25 + i * 0.012, 0.5);
      w.forEach((l, j) => {
        let al = pr(t, t0 + j * 0.016, 0.50); if (j === 0 && vuela >= 0) al = t < TB.tabla - 0.06 + vuela * 0.04 + 0.64 ? 0 : 1; if (al <= 0) return;
        if (m >= 0) { const k = pr(t, TN[m] - 0.40 + j * 0.02, 0.56), b = PG.iker[m][j]; L.push(k > 0 ? { ...viaja(l, b, k, { vueltas: 0, alto: b.alto * 1.1, carril: 0 }), luz: 0.15 + 0.75 * late(t, TN[m] + 0.10, 0.7) } : { ...l, alza: al }); return; }
        al = Math.min(al, 1 - pr(t, cae0 + (25 - i) * 0.011 + j * 0.006, 0.36)); if (al > 0) L.push({ ...l, alza: al, luz: brillo });
      });
    });
    // ------------------------------------------------ 9 y 10 · las cuatro vuelven y se levanta la tabla entera por encima de Iker: espera un nombre
    if (t >= TB.vuelve && t < TB.oferta + 1.0) PG.tabla2.forEach((w, i) => {
      const m = N4.indexOf(i), ola = t > T.radio ? 0.5 * Math.pow(Math.max(0, Math.sin((t - T.radio) * 2.6 - i * 0.24)), 6) : 0;
      w.forEach((l, j) => {
        const b = VAN.get(l), z0 = TB.oferta + 0.05 * h1(i * 7 + j); let e = { ...l, luz: ola * (j ? 0.35 : 1), alza: pr(t, TB.vuelve + 0.04 + i * 0.018 + j * 0.01, 0.42) };
        if (m >= 0) { const k = pr(t, TB.vuelve + m * 0.03 + j * 0.012, 0.56); e = k < 1 ? viaja(PG.iker[m][j], l, k, { vueltas: 0, alto: l.alto * 1.6, carril: 0 }) : { ...e, alza: 1 }; }
        if (t > z0) { if (b) { const k = pr(t, z0, 0.58); if (k >= 1) return; e = { ...viaja(l, b, k, { vueltas: 0, alto: b.alto * 1.2, carril: 0.35 * h1(j * 3 + i) }), luz: 0.1 }; } else e.alza = Math.min(e.alza, 1 - pr(t, TB.oferta + 0.10 * h1(i + j * 3), 0.30)); }
        if (e.alza === undefined || e.alza > 0) L.push(e);
      });
    });
    // ------------------------------------------------ 11 · la oferta
    if (t > TB.oferta) { const x0 = T.mandaselo + 0.12, fuera = (l, n) => 1 - pr(t, x0 + n * 0.02, 0.4);
      T2.forEach(a => { const b = VAN.get(a); if (!b) return; const w = PG.tabla2.findIndex(g => g.includes(a)), j = PG.tabla2[w].indexOf(a), z0 = TB.oferta + 0.05 * h1(w * 7 + j); if (pr(t, z0, 0.58) >= 1) { const al = fuera(b, OF1.indexOf(b)); if (al > 0) L.push({ ...b, alza: al, luz: 0.2 }); } });
      for (const l of NACEN) { const al = Math.min(pr(t, TB.oferta + 0.2, 0.45), fuera(l, 0)); if (al > 0) L.push({ ...l, alza: al, luz: 0.2 }); }
      vis(PG.oferta[1]).forEach((l, n) => { const al = Math.min(pr(t, T.todo - 0.30 + n * 0.022, 0.46), fuera(l, n)); if (al > 0) L.push({ ...l, alza: al, luz: 0.15 }); });
      vis(PG.oferta[2]).forEach((l, n) => { const al = Math.min(pr(t, T.precio - 0.34 + n * 0.07, 0.62), fuera(l, n)); if (al > 0) L.push({ ...l, alza: al, luz: 0.35 + 0.65 * late(t, T.precio + 0.02 + n * 0.05, 0.9) }); });
    }
    return L;
  }
  function set(t, cam) { const L = lista(t); LT.pon(L, cam); LT.rota(rompe); }
  return { G: LT.G, set, lista, donde: (n, t) => { if (t !== undefined) lista(t); return sitios[n] || null; }, LT, PG };
}
