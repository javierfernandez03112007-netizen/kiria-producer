// LA DOTACIÓN, dentro de la cabina: ella conduce y él va de copiloto. Se les apaga el navegador y los dos se quedan mirando la pantalla negra: ella la toca, él le da un manotazo… y la casa ardiendo pasa por encima sin que la vean.
// Van colgados de la caja del camión (se tumban y cabecean con ella).      const D = await makeDotacion(THREE, R, ctx) → { set(t, cam), ancla('ella' | 'el', t) }      TODO es función pura de t
import { cl, mx, sm } from './estado.js';
import { makeBombero, parpadeo } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { gestos, caras, entre } from './gestos.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
// el puño del guante, ceñido a la muñeca (inflado, sus picos asomaban por la bocamanga)
const cineGuante = P => { const g = P.mesh.geometry, A = g.attributes.position, N = g.attributes.normal, I = g.index, mt = P.mesh.material, gi = g.groups.find(q => mt[q.materialIndex] === P.prendas.guantes), X = P.C.pos, nv = P.C.nv, ya = new Set(); if (gi) for (let k = gi.start; k < gi.start + gi.count; k++) { const i = I.getX(k); if (ya.has(i)) continue; ya.add(i); const n = [N.getX(i), N.getY(i), N.getZ(i)], q = [A.getX(i), A.getY(i), A.getZ(i)], gr = i < nv ? (q[0] - X[i * 3]) * n[0] + (q[1] - X[i * 3 + 1]) * n[1] + (q[2] - X[i * 3 + 2]) * n[2] : 0.040, d = Math.max(0, gr - 0.010); if (d > 0) A.setXYZ(i, q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d); } A.needsUpdate = true; };
export async function makeDotacion(THREE, R, ctx) {
  const { S, T, M } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), CAMI = M.camion, caja = CAMI.caja, W = (x, y, z) => caja.localToWorld(V(x, y, z));
  const BE = await makeBombero(THREE, R, 'veterana', { ropa: { casco: 0xe2ddd0, guantes: 0x4a3420, suciedad: 0.26, color: 0x1d2740 }, cara: { luz: 0.95, piel: 0x8d5f45, sudor: 0.10, tizne: 0.02 } });
  const BN = await makeBombero(THREE, R, 'novato', { ropa: { casco: 0xf2c21a, guantes: 0x5c4222, suciedad: 0.26, color: 0x1d2740 }, cara: { piel: 0xa06f50, luz: 0.95, barba: 0.10, arrugas: 0.10, sudor: 0.14 } });
  const gente = [BE, BN].map((B, i) => { const { G, P, C, CARA } = B, H = makeManos(THREE, C, P); cineGuante(P); caja.add(G); G.traverse(o => { o.frustumCulled = false; }); return { B, G, P, C, CARA, H, Z: gestos(THREE, H), son: makeSonrisa(THREE, P, CARA), b: { x: 2.94, z: i ? 0.62 : -0.62, yaw: 90 * GR }, i }; });
  const SU = 1.06, HC = 0.555;                                                                             // el suelo de la cabina y la cadera, sentados
  const vol = CAMI.vol, aro = (an, t) => { const g = S.timon(t) * 3.4 + an; return vol.localToWorld(V(0.215 * Math.cos(g), 0.0, 0.215 * Math.sin(g))); };      // un punto del aro del volante (en el mundo)
  const NV = () => CAMI.nav.getWorldPosition(V(0, 0, 0));
  function set(t, cam) {
    const c = S.cuento(t), p = S.camion(t), la = cl(p.lado, -7, 7), ac = cl(p.ac, -7, 7); caja.updateMatrixWorld(true);
    const CASA = V(0, 7.5, -24), viaja = c < TB.llega - 0.3, tM = T.mirando - 0.10;
    for (const g of gente) {
      const { P, C, H, Z, b, CARA, B, i } = g, aB = B.aB, w = Math.sin(c * 1.7 + 2 * i), q = { ...b, suelo: SU, y: HC + 0.006 * Math.sin(p.s * 2.9 + i), rods: [] };
      q.pel = [-0.10, 0, 0]; q.tro = [0.10 - 0.012 * ac, 0, -0.020 * la + 0.01 * w]; q.cab = [0, 0, 0.016 * la]; q.pies = { L: { ...C.pie(b, 0.13, 0.46, 0.1) }, R: { ...C.pie(b, -0.13, 0.46, -0.1) } };
      const nav = NV(), fr = W(9, 1.6, i ? 1.5 : -0.6), otro = W(2.98, 2.30, i ? -0.62 : 0.62), CM = cam ? cam.position.clone() : W(4, 3, -4);
      const gol = entre(c, TB.toca + 0.34, TB.toca + 1.05, 0.14, 0.2), toc = entre(c, TB.toca - 0.22, TB.toca + 0.30, 0.16, 0.18), ac2 = sm(tM, tM + 0.45, c) * (1 - sm(TB.pasa + 1.9, TB.pasa + 2.4, c)), gana = sm(TB.da + 0.1, TB.da + 0.5, c);
      q.tro[0] += 0.10 * ac2 + 0.05 * gol * i; q.tro[1] = (i ? 1 : -1) * (0.10 * ac2 + 0.06 * gol);
      // la mirada: la pantalla, siempre la pantalla (un vistazo al otro cuando se apaga)
      q.mira = [[-9, nav], [TB.toca - 0.45 + 0.12 * i, otro, 0.22], [TB.toca - 0.12, nav, 0.22], [TB.veces - 0.25, otro, 0.25], [TB.veces + 0.30, nav, 0.25], [TB.frena - 0.10, fr, 0.25], [TB.atras0, W(-6, 2.2, i ? 2 : -2), 0.3], [TB.sale, fr, 0.35], [TB.da + 0.2, W(4.5, 6.5, 0), 0.4]];
      if (!i) q.mira.splice(3, 0, [T.han + 0.28, W(5.2, 2.05, -4.6), 0.28], [T.cien + 0.02, nav, 0.28]);      // ella busca la salida por su ventanilla (la cara, hacia el dron)… y vuelve a la pantalla
      const an = s => (i ? 0 : (s === 'L' ? -1 : 1) * 1.35), alV = s => H.en({ c: () => aB(aro(an(s) * 1.0 + (0), t)), dir: () => aB(vol.localToWorld(V(0.16, 0.10, s === 'L' ? -0.02 : 0.02))).sub(aB(vol.localToWorld(V(-0.10, 0, s === 'L' ? -0.10 : 0.10)))).normalize(), pal: () => aB(vol.localToWorld(V(0, -1, 0))).sub(aB(vol.localToWorld(V(0, 0, 0)))).normalize(), codo: V(s === 'L' ? 0.9 : -0.9, -1, -0.1), puno: 0.78, tope: 1.25 });
      const tap = Math.max(0, Math.sin((c - TB.toca) * TAU * 3.3)), pun = (s, d) => H.en({ c: P2 => aB(NV()).addScaledVector(aB(NV()).sub(P2._local(`upperarm01.${s}`)).normalize(), -0.115 - d), dir: P2 => aB(NV()).sub(P2._local(`upperarm01.${s}`)).normalize(), pal: V(0, -1, 0.1), codo: V(s === 'L' ? 0.5 : -0.5, -1, 0), puno: 0.92, indice: true, tope: 0.9 });
      const u = ((c - TB.toca - 0.36) * 3.2) % 1, gp = 0.16 * Math.max(0, Math.sin(Math.max(0, u) * Math.PI)), pal = s => H.en({ c: () => aB(NV().add(W(0, 0.24, 0).sub(W(0, 0, 0)))).add(V(0, gp, 0)), dir: P2 => aB(NV()).sub(P2._local(`upperarm01.${s}`)).setY(0.05).normalize(), pal: V(0, -1, 0.05), codo: V(s === 'L' ? 0.8 : -0.8, -0.6, 0), puno: 0.10, tope: 1.1 });
      const muslo = s => H.en({ c: P2 => P2._local(`upperleg01.${s}`).lerp(P2._local(`lowerleg01.${s}`), 0.62).add(V(0, 0.105, 0)), dir: V(s === 'L' ? -0.25 : 0.25, -0.1, 1), pal: V(0, -1, 0), codo: V(s === 'L' ? 0.9 : -0.9, -0.6, -0.2), puno: 0.25, tope: 1.2 }), arr = s => H.dirs({ ua: [0.42, 0.10, 1], la: [0.10, 1, 0.25], dir: [0.05, 1, 0.15], pal: [-1, 0, 0.1], puno: 0.92, hombro: [0, 0, 0.2] });
      if (!i) { q.L = [[1, alV('L')]]; q.R = [[1, alV('R')], [toc, pun('R', 0.05 * tap)]]; } else { q.L = [[1, muslo('L')], [gol, pal('L')], [gana, Z.ok]]; q.R = [[1, muslo('R')], [gana, arr('R')]]; }
      if (window.POSD) Object.assign(q, window.POSD({ t, c, P, C, H, V, GR, S, T, q, aB, Z, i, W, NV, aro })); C.pon(P, q, c);
      const SER = { ceno: 0.15, son: 0.10 }, EH = { abre: 0.35, cejas: 0.9, ojoAbre: 0.6 }, EMB = { abre: 0.22, cejas: 0.55, ojoAbre: 0.35, ceno: 0.1 }, UY = { abre: 0.5, cejas: 0.9, ojoAbre: 0.8, dolor: 0.2 }, ORG = { son: 1, ancha: 0.4, cejas: 0.35, abre: 0.2, dientes: 0.4 };
      const f = { ...caras(c, [[-9, SER], [TB.apaga + 0.08 + 0.1 * i, EH, 0.14], [TB.toca + 0.9, EMB, 0.3], [TB.mal - 0.1, UY, 0.2], [TB.sale, SER, 0.3], [TB.da + 0.2, ORG, 0.3]]) }; f.parpado = parpadeo ? parpadeo(c + 3 * i, 5 + i) : 0; const sn = f.son || 0; delete f.son; f.mira = B.mira ? B.mira(c > TB.frena - 0.1 ? fr : !i && c > T.han + 0.30 && c < T.cien + 0.10 ? W(5.2, 2.05, -4.6) : nav, 0.5, 0.3) : [0, 0]; CARA.set(f); g.son(sn); if (B.detalle && cam) B.detalle(cam); void CASA; void viaja; void CM; void mx;
    }
  }
  const ancla = n => { const g = n === 'ella' ? gente[0] : n === 'el' ? gente[1] : null; return g ? g.P.mesh.localToWorld(g.B.ojosB()) : null; };
  return { set, ancla, gente };
}
