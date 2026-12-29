// LA CUERDA, una sola en todo el vídeo: suelta en eses → se cae el montón y la punta sale disparada → la clava un guante → en las manos de la veterana: U (seno), bucle (gaza), retorcida (coca) → atada con un ocho y ¡clac! en los seguros → el firme, tenso, pared abajo.
//   const K = await makeCuerda(THREE, R, ctx) → { G, set(t), ancla('punta' | 'seno' | 'gaza' | 'coca' | 'nudo' | 'mosqueton' | 'firme', t) }      va DESPUÉS de novato y veterana (sale de su pecho y de las manos de ella)
// La caída está calculada con física en ../hornea_cuerda.mjs (web/cuerda_cae.json); las tres formas, en formas.js. Función pura de t. La longitud no cambia a la vista.
import { cl, mx, sm, kf } from './estado.js';
import { Tubo, denso, iguala, largo, matCuerda } from './tubo.js';
import { makeSaca, makeMosqueton, nudoOcho, OCHO } from './cosas.js';
import { reposo } from './cuerda_forma.js';
import { makeFormas, PU, CH } from './formas.js';
import { RC, MONTON, ESES, SEGURO, CAE, SACA, MOSQ, PT, COLGADO, enPared } from './sitios.js';
const TAU = Math.PI * 2;
export async function makeCuerda(THREE, R, ctx) {
  const { S, T, M, SIT } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = THREE.Matrix4, G = new THREE.Group(); G.name = 'cuerda'; const COL = { base: [236, 86, 14], osc: [140, 40, 6], test: [22, 20, 20] };
  const mat = matCuerda(THREE, { r: RC, retenida: 0.036, colores: COL }), matN = matCuerda(THREE, { r: RC, retenida: 0, colores: COL }), NT = 900, T0 = new Tubo(THREE, { n: NT, nr: 9, r: RC, mat }); G.add(T0.o);
  const F = M.veterana ? M.veterana.F : makeFormas(THREE, S, SIT), marco = (o, y, z, p) => { const Y = y.clone().normalize(), Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize(); o.quaternion.setFromRotationMatrix(new M4().makeBasis(V(0, 0, 0).crossVectors(Y, Z), Y, Z)); o.position.copy(p); };
  // ------------------------------------------------ la saca, el mosquetón de los seguros, el nudo de su pecho y el ocho que ata la veterana (con su gaza y su chicote)
  const saca = makeSaca(THREE, R, SACA); G.add(saca.G); const MO = makeMosqueton(THREE, { esc: MOSQ.esc }); G.add(MO.G); const d0 = V(SEGURO.hacia[0], 0, SEGURO.hacia[1]).normalize(), pS = V(SEGURO.x, 0.0085, SEGURO.z);
  const OC = nudoOcho(THREE, matN, RC, { esc: 0.86 }); G.add(OC);
  const E8 = 0.80, N8 = new THREE.Group(); G.add(N8); N8.add(nudoOcho(THREE, matN, RC, { esc: E8 }));
  { const y0 = -0.105 * E8, a = 0.0098 * E8, zz = 0.010 * E8, fin = -MOSQ.gaza - 0.012, L = [V(RC, y0 + 0.004, zz), V(RC * 1.5, y0 - 0.020, zz * 0.6), V(0.021, y0 - 0.045, 0), V(0.019, fin + 0.020, 0), V(0, fin, 0), V(-0.019, fin + 0.020, 0), V(-0.021, y0 - 0.045, 0), V(-RC * 1.5, y0 - 0.020, zz * 0.6), V(-RC, y0 + 0.004, zz)], g = new Tubo(THREE, { n: 80, nr: 9, r: RC, mat: matN, tapa: false }); void a; g.pon(denso(THREE, L, 120), { v0: 1 }); N8.add(g.o);
    const c = new Tubo(THREE, { n: 50, nr: 9, r: RC, mat }); c.pon(denso(THREE, [V(-0.030, 0.105 * E8 + 0.082, 0.004), V(-0.024, 0.105 * E8 + 0.050, 0.008), V(-RC * 1.2, 0.105 * E8 + 0.014, 0.0096), V(-RC, 0.105 * E8 - 0.004, 0.0096)], 80)); N8.add(c.o); }
  // ------------------------------------------------ LA CAÍDA (tabla)
  const DA = await (await fetch(new URL('./cuerda_cae.json', import.meta.url))).json(), n = DA.n, B8 = Uint8Array.from(atob(DA.datos), c => c.charCodeAt(0)), D16 = new Int16Array(B8.buffer), NF = D16.length / (n * 3), AN0 = V(...DA.an), H = DA.L / (n - 1);
  { const L0 = largo(reposo(THREE, AN0)), fi = JSON.stringify([ESES, MONTON, +L0.toFixed(3)]); if (fi !== DA.firma) console.log('> OJO: la cuerda en reposo ha cambiado: repite  node hornea_cuerda.mjs'); if (Math.hypot(PT[0] - DA.punta[0], PT[2] - DA.punta[2]) > 0.004) console.log('> OJO: PT de sitios.js no es la de cuerda_cae.json: ' + DA.punta.map(q => q.toFixed(4))); }
  const lee = te => { const f = cl((te + DA.antes) * DA.fps, 0, NF - 1.001), i = Math.floor(f), w = f - i, o = []; for (let j = 0; j < n; j++) { const a = (i * n + j) * 3, b = a + n * 3; o.push(V(mx(D16[a], D16[b], w), mx(D16[a + 1], D16[b + 1], w), mx(D16[a + 2], D16[b + 2], w)).multiplyScalar(1 / 4000)); } return o; };
  const HI = DA.hitos, reloj = c => { const e = TB.empuja, K = [[e, 0], [TB.cae, HI.cae], [TB.punta, HI.punta], [TB.clava, HI.clava]]; if (c <= e) return c - e; for (let i = 1; i < K.length; i++) if (c < K[i][0]) return mx(K[i - 1][1], K[i][1], (c - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return HI.clava + c - TB.clava; };
  // ------------------------------------------------ el canto: del suelo a la pared, doblando
  const CA = SIT.ARCO.canto, canto = x => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return V(x, -CA + (CA + RC) * Math.cos(a), -CA + (CA + RC) * Math.sin(a)); });
  const anilla = () => (M.novato && M.novato.anilla ? M.novato.anilla() : AN0.clone());
  // de un punto A (en su mano o en el nudo) al canto y por la pared; lo que sobra cuelga en el vacío y vuelve a subir a su pecho
  function cae(A, an, quedaL, tira = 0, dirA = null, LF = 0, kF = 0) {      // LF, kF: largo forzado hasta el canto, y con cuánto peso
    const X = 1.055, c = canto(X), E = c[0], d = A.distanceTo(E), Lg = mx(d * mx(1.10, 1.002, tira) + 0.10 * (1 - tira) * sm(0.05, 0.6, A.y), Math.max(LF, d * 1.002), kF), g = F.catena(A, E, Lg, 40); if (dirA) { const k = 0.10; for (let i = 1; i < 12; i++) { const s = Lg * i / 40, w = Math.exp(-((s / k) ** 2)); g[i].lerp(A.clone().addScaledVector(dirA, s), w); } }
    for (const p of g) if (p.y < RC && p.z < -CA) p.y = RC; const o = g.slice(0, -1).concat(c), Lu = largo(o), P = V(X, -CA - 0.10, RC); o.push(P); const r = F.catena(P, an, Math.max(P.distanceTo(an) * 1.02, quedaL - Lu - 0.10), 120); for (const p of r) p.z = Math.max(p.z, RC + 0.001); o.push(...r.slice(1)); return o;
  }
  let act = null, EST = '';
  function forma(t, c) {
    const an = anilla(); if (c !== null && c < TB.empuja - DA.antes) return { L: reposo(THREE, an), e: 'suelta' };
    if (c !== null && c < TB.levanta) { const Q = lee(reloj(c)), d = an.clone().sub(AN0), m = Math.round(0.8 / H); for (let i = 0; i < m; i++) Q[n - 1 - i].addScaledVector(d, 1 - i / m); return { L: denso(THREE, Q, 1200), e: 'cae' }; }
    if (c !== null && c < TB.ocho) { // en las manos: chicote, puño derecho, entre las manos, puño izquierdo, y el firme
      const m = F.manos(c), yR = m.R.y, pu = m.R.p.clone(), k = m.k, L = []; { const u = 1 - m.tL; L.push(pu.clone().addScaledVector(yR, CH).add(V(0.006, 0.0, 0.004).multiplyScalar(1 - u)), pu.clone().addScaledVector(yR, CH * 0.66), pu.clone().addScaledVector(yR, PU), pu.clone(), pu.clone().addScaledVector(yR, -PU)); if (u > 0) for (let i = 0; i < 3; i++) L[i].y = Math.max(RC, L[i].y); }
      const cab = denso(THREE, L, 40); let usado = largo(cab), P = cab;
      if (!m.ag) { const A = P[P.length - 1]; P = P.concat(cae(A, an, DA.L - usado, 0).slice(1)); return { L: P, e: 'manos' }; }
      const en = F.entre(c); usado += largo(en); P = P.concat(en.slice(1)); const yL = m.L.y, pL = m.L.p, sa = pL.clone().addScaledVector(yL, PU); P.push(pL.clone(), sa.clone()); const fu = F.ex.clone().multiplyScalar(Math.cos(Math.PI * m.cr) >= 0 ? 1 : -1).lerp(F.ez.clone().multiplyScalar(-1), Math.sin(Math.PI * m.cr) * 0.8).normalize(), hu = sm(0.02, 0.35, k);
      const arco = [sa, sa.clone().addScaledVector(yL, 0.022 * hu).addScaledVector(fu, 0.012 * hu), sa.clone().addScaledVector(yL, 0.022 * hu).addScaledVector(fu, 0.040 * hu), sa.clone().addScaledVector(fu, 0.062 * hu).add(V(0, -0.02, 0)), sa.clone().addScaledVector(fu, 0.070 * hu).add(V(0, -0.10, 0))], da = denso(THREE, arco, 24); P = P.concat(da.slice(1)); usado += 2 * PU + largo(da); const A = P[P.length - 1], A0 = m.R.p.clone().addScaledVector(yR, -PU); P = P.concat(cae(A, an, DA.L - usado, 0, V(0, -1, 0), F.libreL(A0) - (usado - largo(cab)), 1 - sm(0, 0.25, k)).slice(1)); return { L: P, e: 'manos', en };
    }
    if (c !== null && c <= TB.clac) { const N = F.nudo(Math.min(c ?? TB.clac, TB.clac)), x = V(0, 0, 0).crossVectors(N.y, N.z), A = N.p.clone().addScaledVector(N.y, 0.105 * E8 - 0.004).addScaledVector(x, RC).addScaledVector(N.z, 0.0096), k = N.k; const P = [A, A.clone().addScaledVector(N.y, 0.03)].concat(cae(A.clone().addScaledVector(N.y, 0.03), an, DA.L - 1.0, sm(0.9, 1, k)).slice(1)); return { L: P, e: 'ocho', v0: 1.2 }; }
    // atada y tensa: del ocho al canto y pared abajo hasta su descensor
    const N = F.nudo(TB.clac), x = V(0, 0, 0).crossVectors(N.y, N.z), A = N.p.clone().addScaledVector(N.y, 0.105 * E8 - 0.004).addScaledVector(x, RC).addScaledVector(N.z, 0.0096), co = canto(1.055), fi = an.clone(), P = [A]; for (let i = 1; i <= 12; i++) P.push(A.clone().lerp(co[0], i / 12)); P.push(...co.slice(1)); const Q = P[P.length - 1]; const me = M.novato && M.novato.pasa ? M.novato.pasa() : fi.clone().add(V(0, 0.5, 0.19)); for (let i = 1; i <= 60; i++) { const u = i / 60, p = Q.clone().lerp(me, u); p.x += 0.006 * Math.sin(Math.PI * u) * S.brisa(t, 1); P.push(p); } /* de la mano al ocho del pecho, por DELANTE de la chaqueta: el nudo tira hacia la mano y un poco hacia fuera */ const fr = M.novato && M.novato.frente ? M.novato.frente() : V(1, 0, 0), ab = me.clone().add(V(0.002, -0.05, -0.002)), yo = me.clone().sub(fi).normalize().addScaledVector(fr, 0.42).normalize(), oc = fi.clone().addScaledVector(yo, 0.175), c1 = ab.clone().add(V(0, -0.10, 0)).addScaledVector(fr, 0.03), c2 = oc.clone().addScaledVector(yo, 0.10); P.push(ab); for (let i = 1; i <= 20; i++) { const u = i / 20, w = 1 - u; P.push(ab.clone().multiplyScalar(w * w * w).addScaledVector(c1, 3 * w * w * u).addScaledVector(c2, 3 * w * u * u).addScaledVector(oc, u * u * u)); } for (let i = 1; i <= 24; i++) P.push(oc.clone().lerp(fi, i / 24)); return { L: P, e: 'tensa', v0: 1.2 };
  }
  function set(t, cam) {
    const c = S.cuento(t), f = forma(t, c); act = f; EST = f.e; { const L = f.L, m = L.length, cp = cam && f.e === 'tensa' ? cam.position : null; T0.pon(L, { v0: f.v0 || 0, r: cp ? (i, u) => Math.max(RC, 0.00085 * cp.distanceTo(L[Math.min(m - 1, Math.round(u * (m - 1)))])) : RC }); }      /* de lejos no baja de 3 píxeles: se tiene que ver entera */
    // el mosquetón: abierto en el suelo; al entrar la gaza, cierra: ¡clac!
    const tt = c ?? (t < TB.clac + 1 ? t : 99), k = tt > TB.clac + 1 ? 1 : F.baja(Math.min(tt, TB.clac)), dir = d0.clone().lerp(F.dF, k).normalize(), al = 0.030 * Math.sin(Math.PI * cl(k)); marco(MO.G, dir, V(0, 1, 0), pS.clone().add(V(0, al, 0))); MO.abre(tt < TB.ocho ? 1 : tt > 50 ? 0 : 1 - sm(TB.clac - 0.05, TB.clac + 0.01, tt));
    N8.visible = tt >= TB.ocho - 0.02; if (N8.visible) { const N = F.nudo(Math.min(tt, TB.clac)); marco(N8, N.y, N.z, N.p); N8.scale.setScalar(mx(0.62, 1, sm(TB.ocho - 0.02, TB.ocho + 0.08, tt))); }
    // el ocho de su pecho: la cuerda sale por debajo
    { const an = anilla(), L = f.L, y = an.clone().sub(L[L.length - 1 - Math.min(20, L.length - 2)]).normalize().negate(), N3 = M.novato && M.novato.frente ? M.novato.frente() : V(1, 0, 0); OC.visible = !!M.novato; marco(OC, y, N3, an.clone().addScaledVector(y, 0.085)); }
  }
  function ancla(q, t) {
    const c = S.cuento(t); if (!act) return null; if (q === 'punta') return act.e === 'ocho' || act.e === 'tensa' ? null : act.L[0].clone(); if (q === 'mosqueton') return pS.clone().addScaledVector(d0, 0.07); if (q === 'nudopecho') return OC.visible ? OC.position.clone() : null;
    if (q === 'firme' && act.e === 'tensa' && ctx.cam) { /* el punto de la cuerda tensa que cae a la altura del 42 % del cuadro */ const cm = ctx.cam, L = act.L, py = p => p.clone().project(cm).y, yo = 1 - 2 * 0.42; let b = null; for (let i = 14; i < 82 && i + 1 < L.length; i++) { const a0 = L[i].clone().applyMatrix4(cm.matrixWorldInverse).z, a1 = L[i + 1].clone().applyMatrix4(cm.matrixWorldInverse).z; if (a0 > -0.3 || a1 > -0.3) continue; const u = py(L[i]), v = py(L[i + 1]); if ((u - yo) * (v - yo) <= 0 && u !== v) b = L[i].clone().lerp(L[i + 1], (u - yo) / (u - v)); } return b; }
    if (act.e === 'manos' && act.en) { const e = act.en; if (q === 'seno' || q === 'gaza' || q === 'coca') return e[Math.round(e.length / 2)].clone(); } if (q === 'nudo') return N8.visible ? N8.position.clone() : null; void c; return null;
  }
  return { G, set, ancla, forma, MO, N8, estado: () => EST };
}
