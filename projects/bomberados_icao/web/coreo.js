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
  const BR = baseDe(T.pierde), LK = aire(BR, 'K', 665, 1110, 265, 8.2)[0], BP = baseDe(T.palabra + 0.1), KILO4 = aire(BP, 'KILO', 430, 1285, 178, 8.4), CK = [0, 1, 2].map(i => (KILO4[0].p[i] + KILO4[3].p[i]) / 2);
  const radio = t => (M.gente && M.gente.ancla ? M.gente.ancla('radio', t) : [SIT.GENTE.iker.x - 0.2, 1.72, SIT.GENTE.iker.z - 0.32]), mix = (a, b, k) => a.map((x, i) => mx(x, b[i], k));
  const eul = new THREE.Euler(0, 0, 0, 'YXZ'), qh = new THREE.Quaternion();
  const enCostado = t => { const h = S.heli(t); eul.set(h.cabeceo, h.rumbo, h.alabeo, 'YXZ'); qh.setFromEuler(eul); const d = new THREE.Vector3(0, 0, 1).applyQuaternion(qh), u = new THREE.Vector3(0, 1, 0).applyQuaternion(qh), n = new THREE.Vector3(-1, 0, 0).applyQuaternion(qh), c = M.heli ? V(M.heli.ancla('costadoI')) : V(h.pos).addScaledVector(n, 1.4); c.addScaledVector(n, 0.12).addScaledVector(u, -0.89); return { p: c.toArray(), q: orienta(d.toArray(), u.toArray()), alto: 1.74 }; };
  // ---------------------------------------------------------------- la oferta: qué letra de la tabla va a cada sitio
  const T2 = PG.tabla2.flat(), OF1 = vis(PG.oferta[0]), PAR = une(T2, OF1), VAN = new Map(PAR.filter(e => e.a && e.b).map(e => [e.a, e.b])), NACEN = PAR.filter(e => !e.a).map(e => e.b);
  const W4 = [8, 2, 0, 14], N4 = [8, 10, 4, 17], TN = [TB.n1, TB.n2, TB.n3, TB.n4], TW = [TB.I, TB.C, TB.A, TB.O];      // I C A O → INDIA CHARLIE ALFA OSCAR · IKER → INDIA KILO ECHO ROMEO
  const late = (t, t0, d = 0.5) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * Math.pow(u, 0.6)); };
  let rompe = null, sitios = {};
  // la fila se vuelca en columna como una barra que gira sobre la I: ninguna letra pasa por delante de otra y van pegadas a la ladera
  const enAire = (l, p, h) => { const y = Math.max(p[1], SIT.hT(p[0], p[2]) + 0.1); return { ...l, p: [p[0] + l.suelo[0] * h, y + l.suelo[1] * h, p[2] + l.suelo[2] * h], pie: [p[0], y, p[2]], alza: 1 }; };
  const vuelca = (a, b, k) => { const a0 = PG.icaoFila[0].p, b0 = PG.icaoCol[0][0].p, c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); return enAire({ ...b, alto: mx(a.alto, b.alto, sm(0, 0.45, k)) }, [0, 1, 2].map(j => mx(a0[j], b0[j], k) + c * (a.p[j] - a0[j]) + s * (b.p[j] - b0[j])), 0.8 * Math.sin(Math.PI * k)); };
  // de la columna a la tabla: cada inicial va por su lado («lado» metros a la derecha a mitad de camino) y no se pisa con las otras
  const cruza = (a, b, k, lado) => enAire({ ...b, q: k < 0.5 ? a.q : b.q, alto: mx(a.alto, b.alto, sm(0, 0.6, k)) }, [0, 1, 2].map(j => mx(a.p[j], b.p[j], k) + (j ? 0 : lado * Math.sin(Math.PI * k))), 1.2 * Math.sin(Math.PI * k));

  function lista(t) {
    const L = []; rompe = null; sitios = {};
    // ------------------------------------------------ 3 · KILO sale de la K del costado y vuelve a ella
    const f3 = T.con - 0.50; if (t > TB.abreK && t < T.con) {
      const h = S.heli(t).pos, d = [h[0] - h0[0], h[1] - h0[1], h[2] - h0[2]], a = { ...KILO3[0], ...enCostado(t), tinta: 1 }, vuelve = suave(pr(t, f3 + 0.14, 0.32)), k = suave(pr(t, TB.abreK, 0.40)) * (1 - vuelve), b = mas(KILO3[0], d); L.push({ ...viaja(a, b, k, { alto: 0.8, vueltas: 0 }), sombra: 0, luz: 0.3 });
      for (let i = 1; i < 4; i++) { const e = bk(pr(t, TB.abreK + 0.26 + i * 0.09, 0.30)) * (1 - suave(pr(t, f3 + (3 - i) * 0.03, 0.2))); if (e > 0.02) { const c = mas(KILO3[i], d); L.push({ ...c, alto: c.alto * cl(e, 0, 1.12) }); } }
      sitios.kilo = b.p;
    }
    // ------------------------------------------------ 4 · la K suelta sale de la emisora, tiembla y se rompe; la palabra entera llega al helicóptero
    if (t > TB.saleK && t < TB.rompeK + 1.4) {
      const k = suave(pr(t, TB.saleK, 0.48)), r = radio(t), tb = 0.05 * sm(TB.saleK + 0.3, TB.rompeK, t), l = { ...LK, p: mix(r, LK.p, k).map((x, i) => x + tb * Math.sin(t * (47 + i * 13) + i * 2)), alto: LK.alto * mx(0.06, 1, k) }, kr = pr(t, TB.rompeK - 0.26, 1.45); sitios.rompe = LK.p;
      if (kr <= 0) L.push(l); else rompe = { ch: 'K', p: LK.p, q: LK.q, alto: LK.alto, tinta: 1, luz: 0.2, sucio: 0.05, k: kr, dur: 1.25, viento: [10.5, 1.2, 3.2], sombra: 0 };
    }
    if (t > TB.saleKilo && t < T.no + 0.20) {
      const k = suave(pr(t, TB.saleKilo, 0.40)), v = suave(pr(t, T.no - 0.28, 0.48)), r = radio(t), fin = M.heli ? M.heli.ancla('morro') : S.heli(t).pos, c = mix(mix(r, CK, k), fin, v), z = mx(0.06, 1, k) * mx(1, 0.16, v * v), on = 0.05 * k * (1 - v);
      KILO4.forEach((l, i) => L.push({ ...l, p: c.map((x, j) => x + (l.p[j] - CK[j]) * z + (j === 1 ? on * Math.sin(t * 11 + i * 0.9) : 0)), alto: l.alto * z })); sitios.palabra = c;
    }
    // ------------------------------------------------ 5 y 6 · ICAO en fila; la fila se tumba en columna y de cada inicial sale su palabra, de abajo arriba
    if (t > TB.icao - 0.02 && t < TB.tabla + 0.8) PG.icaoFila.forEach((a, i) => {
      const w = PG.icaoCol[i], b = w[0], k = pr(t, TB.gira, TB.girado - TB.gira), u = pr(t, TB.tabla - 0.02, 0.46), lz = 0.75 * late(t, TW[i] - 0.03, 0.6) + 0.18;
      if (u > 0) { if (u < 1) L.push({ ...cruza(b, PG.tabla[W4[i]][0], suave(u), [-6, 0, 6.5, 0][i]), luz: 0.2 }); } else L.push(k > 0 ? { ...vuelca(a, b, suave(k)), luz: lz } : { ...a, alza: pr(t, TB.icao + i * 0.09, 0.62), luz: lz });
      w.slice(1).forEach((l, j) => { const al = Math.min(pr(t, TW[i] - 0.09 + j * 0.026, 0.40), 1 - pr(t, TB.tabla - 0.26 + j * 0.008, 0.30)); if (al > 0) L.push({ ...l, alza: al, luz: 0.12 }); });
    });
    // ------------------------------------------------ 7 y 8 · las 26, en ola de la A a la Z
    const cae0 = T.iker - 0.42; if (t > TB.tabla && t < TB.vuelve) PG.tabla.forEach((w, i) => {
      const t0 = mx(TB.tabla + 0.27, TB.tablaFin - 0.40, i / 25), m = N4.indexOf(i), vuela = W4.indexOf(i), brillo = 0.55 * late(t, TB.ola - 0.25 + i * 0.012, 0.5);
      w.forEach((l, j) => {
        let al = pr(t, t0 + j * 0.016, 0.50); if (j === 0 && vuela >= 0) al = t < TB.tabla - 0.02 + 0.46 ? 0 : 1; if (al <= 0) return;
        // las cuatro de IKER van a su renglón en pequeño (así ninguna espera donde aterriza otra) y cada una crece al decirla
        if (m >= 0) { const b = PG.iker[m][j], o = PG.iker[m][0], CH = 0.44, k = pr(t, cae0 + 0.20 + m * 0.05 + j * 0.01, 0.42), g = k < 1 ? CH : mx(CH, 1, bk(pr(t, TN[m] - 0.25 + (w.length - 1 - j) * 0.012, 0.36), 1.2)), c = { ...b, p: mix(o.p, b.p, g), alto: b.alto * g }; if (m === 2 && k < 1) { const f = 1 - pr(t, cae0 + j * 0.005, 0.26), r = pr(t, cae0 + 0.62 + j * 0.01, 0.30); if (f > 0) L.push({ ...l, alza: Math.min(al, f) }); else if (r > 0) L.push({ ...c, alza: r }); return; } L.push(k < 1 ? (k > 0 ? { ...viaja(l, c, k, { vueltas: 0, alto: c.alto * 1.2, carril: 0 }), luz: 0.15 } : { ...l, alza: al }) : { ...c, luz: 0.12 + 0.78 * late(t, TN[m] + 0.02, 0.7) }); return; }
        al = Math.min(al, 1 - pr(t, cae0 - 0.06 + (i < 13 ? 12 - i : 25 - i) * 0.010 + j * 0.005, 0.26)); if (al > 0) L.push({ ...l, alza: al, luz: brillo });
      });
    });
    // ------------------------------------------------ 9 y 10 · las cuatro vuelven y se levanta la tabla entera por encima de Iker: espera un nombre
    if (t >= TB.vuelve && t < TB.oferta + 1.0) PG.tabla2.forEach((w, i) => {
      const m = N4.indexOf(i), ola = t > T.radio ? 0.95 * Math.pow(Math.max(0, Math.sin((t - T.radio) * 4.2 - i * 0.24)), 4) : 0;
      w.forEach((l, j) => {
        const b = VAN.get(l), z0 = TB.oferta + 0.05 * h1(i * 7 + j); let e = { ...l, luz: ola * (j ? 0.35 : 1), alza: pr(t, TB.vuelve + 0.34 + i * 0.011 + j * 0.008, 0.38) };
        if (m >= 0) { const f = 1 - pr(t, TB.vuelve + m * 0.03 + j * 0.012, 0.30); if (f > 0) L.push({ ...PG.iker[m][j], alza: f, luz: 0.12 }); }
        if (!b) e.alza = Math.min(e.alza, 1 - pr(t, TB.oferta - 0.19 + 0.07 * h1(i + j * 3), 0.22)); else if (t > z0) { const k = pr(t, z0, 0.58); if (k >= 1) return; e = { ...viaja(l, b, k, { vueltas: 0, alto: b.alto * 1.2, carril: 0.35 * h1(j * 3 + i) }), luz: 0.1 }; }   // lo demás se tumba antes de que vuelen las trece de ÉLITE BOMBEROS
        if (e.alza === undefined || e.alza > 0) L.push(e);
      });
    });
    // ------------------------------------------------ 11 · la oferta
    if (t > TB.oferta) { const x0 = T.mandaselo - 0.08, fuera = (l, n) => 1 - pr(t, x0 + n * 0.004, 0.5);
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
