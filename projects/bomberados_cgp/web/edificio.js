// LAS DOS CASAS de «¡Abajo cortan la luz…!»: A (ladrillo rojo, forjados claros) y B (la misma obra, enfoscado crema y paños de ladrillo). Contrato: PLAN_ESCENA.md; medidas: sitios.js; la luz de cada piso: S.lampara.
//   const X = await makeEdificio(THREE, R, ctx) → { G, set(t), V: { A, B }, ancla(nombre, t) }
//   ancla('ventana_A_2_3') → el centro del hueco de la columna 2, planta 3 de la casa A
// Cómo está hecha: edificio_plano.js (la obra, geometría pura) + edificio_kit.js (mallas) + edificio_capas.js (texturas) + edificio_mat.js (materiales) + edificio_ventanas.js (los cuartos). La luz va horneada por
// vértice en edificio_luz.webp y la mugre, en edificio_sucio.webp: las hace  node edificio_hornear.mjs  (hay que repetirlo si cambia la obra; si no casa, la escena avisa y pinta una luz aproximada).
import { obra, mugre } from './edificio_plano.js';
import { hazMateriales } from './edificio_mat.js';
import { imagen } from './edificio_capas.js';
import { ventanas } from './edificio_ventanas.js';
import { bombilla } from './sitios.js';
const ORD = ['fac', 'tel', 'hoj'];
export async function makeEdificio(THREE, R, { E, S, SIT }) {
  const G = new THREE.Group(); G.name = 'edificio'; const Q = await hazMateriales(THREE, import.meta.url), CS = {}, OB = { A: obra('A'), B: obra('B') }, total = ['A', 'B'].reduce((s, k) => s + ORD.reduce((q, n) => q + OB[k][n].nv, 0), 0), L = await leeLuz(total); let i0 = 0;
  for (const id of ['A', 'B']) {
    const o = OB[id], V = ventanas(THREE, E, o.win), H = new THREE.Group(); H.name = 'casa ' + id; G.add(H); V.mesh.renderOrder = 5; V.mesh.matrixAutoUpdate = false; H.add(V.mesh);
    for (const k of ORD) {
      const m = o[k], n = m.nv, g = new THREE.BufferGeometry(), f = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s), mu = new Float32Array(n * 3), nor = new Int8Array(n * 3); for (let i = 0; i < n; i++) { mu.set(mugre(id, m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2], m.n[i * 3], m.n[i * 3 + 1]), i * 3); for (let c = 0; c < 3; c++) nor[i * 3 + c] = Math.round(m.n[i * 3 + c] * 127); }
      g.setAttribute('position', f(m.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('uv', f(m.u, 2)); g.setAttribute('color', f(m.c, 3)); g.setAttribute('capa', f(m.k, 2)); g.setAttribute('mug', new THREE.BufferAttribute(mu, 3)); if (m.n4) g.setAttribute('mov', f(m.a, 4));
      const tr = (a, norm) => new THREE.BufferAttribute(a.subarray(i0 * 3, (i0 + n) * 3), 3, norm); g.setAttribute('luz', tr(L.luz, true)); g.setAttribute('vid', tr(L.vid, false)); g.setAttribute('vpe', tr(L.vpe, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.i), 1)); g.computeBoundingSphere(); i0 += n;
      const x = new THREE.Mesh(g, Q.mat(V.tLuz, { mueve: k === 'tel', hoja: k === 'hoj' })); x.name = 'edificio ' + k + ' ' + id; x.renderOrder = { fac: 4, tel: 2, hoj: 3 }[k]; x.matrixAutoUpdate = false; x.castShadow = x.receiveShadow = false; H.add(x);
    }
    CS[id] = { H, V, win: o.win };
  }
  // las bombillas que revientan, por balcón: su fogonazo alumbra la fachada
  const EST = S.estallidos.map(e => ({ e, p: bombilla(SIT.A, e.c, e.f, e.i) }));
  function set(t) {
    Q.uFa.value = 2 * Math.PI * t / S.T.end;
    for (const id of ['A', 'B']) { const { V, win } = CS[id]; for (let i = 0; i < V.n; i++) { const w = win[i], [c, f] = w.piso, l = S.lampara(id, c, f, t); let da = 0; if (l.rota) for (let j = 1; j <= 6; j++) if (!S.lampara(id, c, f, t - j * 0.07).rota) { da = 1 - (j - 1) / 6; break; } V.pon(i, l.k * w.k, l.blanco, da); } V.sube(); }
    const F = []; for (const { e, p } of EST) { const a = S.edadE(e, t); if (a >= 0 && a < 0.3) F.push([...p, Math.exp(-a / 0.055)]); } F.sort((a, b) => b[3] - a[3]); Q.uFl.value.forEach((v, i) => (F[i] ? v.set(...F[i]) : v.set(0, -99, 0, 0)));
  }
  const ancla = n => { const m = /^ventana_([AB])_([012])_([1-4])$/.exec(n); return m ? [SIT.xCol(SIT[m[1]], +m[2]), SIT.yPiso(+m[3]) + SIT.CASA.puerta.alto / 2, SIT.CASA.z] : null; };
  console.log('edificio: ' + total + ' vértices, ' + (CS.A.V.n + CS.B.V.n) + ' huecos'); return { G, set, V: { A: CS.A.V, B: CS.B.V }, Q, casas: CS, ancla };
}
// la luz horneada, por vértice (sin pérdida): primero los RGB del cielo (raíz cuadrada, de 0 a 1,2), después los tres huecos que lo alumbran y después cuánto (raíz cuadrada). La cuenta de vértices, en el primer píxel
async function leeLuz(n) {
  const luz = new Uint8Array(n * 3), vid = new Uint8Array(n * 3), vpe = new Uint8Array(n * 3);
  try { const d = (await imagen(new URL('edificio_luz.webp', import.meta.url).href)).data, m = d[0] * 65536 + d[1] * 256 + d[2]; if (m === n) { [luz, vid, vpe].forEach((A, k) => { for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) A[i * 3 + c] = d[(1 + k * n + i) * 4 + c]; }); return { luz, vid, vpe }; } console.log('> edificio: la luz horneada es de otra obra (' + m + ' vértices y hay ' + n + '); va una aproximada'); } catch (e) { console.log('> edificio: sin luz horneada; va una aproximada'); }
  luz.fill(118); return { luz, vid, vpe };
}
