// LA GENTE de la terraza: el camarero con su bandeja y los clientes, de pie, siguiendo el camión con la cabeza (da vueltas y vueltas) y señalándolo. Personas del kit, a 3 m o más del dron.
//   const M = await makeGente(THREE, R, ctx) → { G, set(t, cam) }      TODO es función pura de t. Solo se mueven (y se pintan) cuando salen en cuadro
import { cl, mx, sm } from './estado.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { gestos, entre } from './gestos.js';
import { ACERA } from './sitios.js';
export async function makeGente(THREE, R, ctx) {
  const { S, T } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, GR = Math.PI / 180, C = makeCuerpo(THREE, R); G.name = 'gente'; void T; void mx; void cl;
  const on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);
  const D = [
    { x: -10.90, z: 14.80, yaw: 140, seed: 42, op: { cuerpo: 'hombre_ancho', manga: 'larga', abrigo: false, arriba: 0xf1efe9, abajo: 0x15161a, pelo: 0x1c1712, movil: false }, haz: 'camarero' },
    { x: -4.15, z: 15.55, yaw: 176, seed: 64, op: { cuerpo: 'hombre_alto', manga: 'larga', abrigo: false, arriba: 0x3f6a4e, abajo: 0x2b3954, movil: false }, haz: 'cabeza' },
    { x: -12.95, z: 16.05, yaw: 138, seed: 53, op: { cuerpo: 'hombre', manga: 'corta', abrigo: false, arriba: 0xb5473c, abajo: 0x39424d, movil: false }, haz: 'senala' },
    { x: -2.20, z: 16.60, yaw: 178, seed: 87, op: { cuerpo: 'hombre', manga: 'corta', abrigo: false, arriba: 0x31577a, abajo: 0x8a7a5e }, haz: 'graba' }];
  for (const d of D) {
    const P = d.P = R.curioso({ seed: d.seed, ...d.op }); G.add(P.G); d.b0 = { x: d.x, z: d.z, yaw: d.yaw * GR }; d.H = makeManos(THREE, C, P); d.Z = gestos(THREE, d.H); d.c = V(d.x, ACERA + 1.0, d.z); d.k = P.info.H / 1.79; d.yC = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.012; d.pies = { L: C.pie(d.b0, 0.13, 0.03, 0.2), R: C.pie(d.b0, -0.13, -0.05, -0.2) };
    if (d.haz === 'camarero') { const mb = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.28 }), b = new THREE.Group(), pl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.150, 0], [0.172, 0.014], [0.175, 0.016], [0.170, 0.012], [0.150, -0.003], [0, -0.003]].map(([a, y]) => new THREE.Vector2(a, y)), 40), mb); mb.side = THREE.DoubleSide; pl.castShadow = true; b.add(pl);
      const vi = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transparent: true, opacity: 0.35 }), nar = new THREE.MeshStandardMaterial({ color: 0xe8871a, roughness: 0.3 }); for (const [x, z, h, m] of [[0.055, 0.03, 0.11, nar], [-0.060, 0.045, 0.08, nar], [0.0, -0.075, 0.12, vi]]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.025, h, 18), m); a.position.set(x, h / 2 + 0.002, z); a.castShadow = true; b.add(a); } G.add(b); d.ban = b;
      const del = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.001, 0.001), mb); del.visible = false; G.add(del); }
  }
  const vp = new THREE.Vector3(), dentro = (cam, c) => { vp.copy(c).project(cam); return vp.z < 1 && Math.abs(vp.x) < 1.5 && Math.abs(vp.y) < 1.5; };
  function set(t, cam) {
    const c = S.cuento(t), p = S.enCamion(t, [1.5, 2.0, 0]), CA = V(...p);
    for (const d of D) {
      const ver = !cam || dentro(cam, d.c); d.P.G.visible = ver; if (d.ban) d.ban.visible = ver; if (!ver) continue; const s = d.seed * 0.137, w = on(c, s, 0.17), { P, Z } = d, aB = q => P.mesh.worldToLocal(q.clone());
      // hacia dónde está el camión, visto desde él: el tronco y la cabeza lo siguen (en el partido de tenis, las gradas)
      const az = Math.atan2(CA.x - d.x, CA.z - d.z) - d.b0.yaw, gi = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(az), Math.cos(az)))), m = d.k; if (d.haz === 'graba') { P.posar('movil', { peso: 0.03 * w, cabeza: [0.0, 0.14] }); P.G.position.set(d.x, ACERA, d.z); P.G.rotation.set(0, d.b0.yaw + 0.8 * gi, 0); continue; }
      const q = { ...d.b0, suelo: ACERA, y: d.yC - 0.022 + 0.003 * Math.sin(c * TAU * 0.27 + s), pel: [0.02, 0.2 * gi, 0.025 * w], tro: [0.04, 0.45 * gi, -0.02 * w], cab: [0, 0, 0.03 * w], pies: d.pies, rods: [], mira: [[-9, CA]], L: [[1, Z.rel]], R: [[1, Z.rel]] };
      const sen = entre((c + s * 3) % 5.2, 0.6, 3.4, 0.35, 0.4), bo = 0.02 * Math.sin(c * 9);
      if (d.haz === 'camarero') { q.L = [[1, d.H.en({ c: V(0.30 * m, 1.33 * m + 0.004 * w, 0.20 * m), dir: V(0.25, 0.10, 1), pal: V(0, 1, -0.05), codo: V(0.9, -1, -0.1), puno: 0.06, tope: 1.2 })]]; q.R = [[1, Z.cad('R')], [sm(0, 1, sen), Z.apunta('R', () => CA, { largo: 0.46, bote: bo })]]; }
      else if (d.haz === 'cabeza') { const o = () => P._local('head').add(V(0, 0.07, 0.08).applyQuaternion(P._qCuerpo('head'))); q.L = [[1, Z.cabeza('L', o)]]; q.R = [[1, Z.cabeza('R', o)], [sen, Z.apunta('R', () => CA, { largo: 0.46, bote: bo })]]; }
      else { q.L = [[1, Z.cad('L')]]; q.R = [[1, Z.apunta('R', () => CA, { largo: 0.47, bote: bo })]]; }
      P.posar('depie'); C.pon(P, q, c); P.G.updateMatrixWorld(true); void aB;
      if (d.ban) { d.ban.position.copy(P.mesh.localToWorld(d.H.centro('L').add(V(0, 0.045, 0.02)))); d.ban.rotation.set(0.02 * w, 0, 0.03 * w); }
    }
    void TB;
  }
  return { G, set };
}
