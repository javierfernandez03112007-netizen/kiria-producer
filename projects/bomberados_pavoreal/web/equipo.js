// EL EQUIPO de «¿Un pavo real?»: el APARATO de la foto (aparato.js), la MANGUERA de 45 (manguera.js) y la AUTOBOMBA (camion.js). Todo función pura de t.
//   const E = await makeEquipo(THREE, R, { scene, S, T, … })  → { G, set(t, cam), ancla('tubo'), asa(), asaEje(), aparato, manguera, camion }
//   asa(): centro del asa en el mundo (la mano enguantada) · asaEje(): su dirección, de la placa al racor, unitaria · ancla('tubo'): lo alto del tubo.
// La posición del aparato la manda S.aparato(t); lo lleno de la manguera, S.llena(t); lo mojado, S.mojado(t); las luces del camión, S.reloj(t).
import * as THREE from 'three';
import * as SIT from './sitios.js';
import { makeAparato, makeHuella, materiales, M_AP } from './aparato.js';
import { makeManguera } from './manguera.js';
import { makeCamion } from './camion.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// LA AUTOBOMBA, como se enseña a dejarla: paralela a la carretera, con el morro hacia lo despejado (la explanada y la boca a la carretera) y el panel de
// bombeo del lado contrario al fuego; nunca encajonada contra la tienda ni de culo al incendio. Mientras sitios.js traiga la de antes (sin «giro»), mandan
// estas medidas; cuando las traiga puestas, las de sitios.js. «lado»: en qué costado de la cabina va el panel (−1: el izquierdo, para que dé a la gasolinera).
const NUEVA = SIT.CAMION.giro === undefined, CAM = NUEVA ? { x: 12.4, z: 3.2, giro: Math.PI, lado: -1, boca: [14.8, 0.95, 4.52], d: [0, 0, 1] } : SIT.CAMION;
const MANG = NUEVA ? [...SIT.MANGUERA.slice(0, 6), [7.2, 8.55], [10.8, 8.5], [13.6, 7.7], [14.8, 5.9]] : SIT.MANGUERA;
export async function makeEquipo(_T, R, { scene, S }) {
  const G = new THREE.Group(); G.name = 'equipo'; scene.add(G);
  const MT = materiales(), A = makeAparato(MT), hue = makeHuella(); G.add(A.G, hue);
  const H = makeManguera({ MANGUERA: MANG, boca: CAM.boca, d: CAM.d, hT: SIT.hT }); G.add(H.G);
  const C = await makeCamion(R, MT, CAM.lado); C.G.position.set(CAM.x, SIT.hT(CAM.x, CAM.z), CAM.z); C.G.rotation.y = CAM.giro; G.add(C.G);
  const p0 = V(), p1 = V(), d0 = V(), o = V(), et = new THREE.Euler();
  const pon = t => { const a = S.aparato(t); A.G.position.set(a.p[0], a.p[1] + SIT.hT(0, 0), a.p[2]); A.G.rotation.copy(et.set(a.g[0], a.g[1], a.g[2], 'XYZ')); A.G.updateMatrixWorld(true); return a; };
  const mundo = (x, y, z) => V(x, y, z).applyMatrix4(A.G.matrixWorld);
  function set(t) {
    const a = pon(t), al = S.alza(t), r = S.reloj(t), alto = a.p[1];
    A.U.uMoj.value = S.mojado(t); A.U.uFue.value = 0.85 * (S.fuego1 ? cl(S.fuego1(t)) : 0); A.U.uTf.value = r;
    hue.material.opacity = 0.80 * (1 - cl(alto / 0.09)); hue.visible = hue.material.opacity > 0.01; hue.position.x = a.p[0]; hue.position.z = 0.18 + a.p[2]; hue.rotation.y = a.g[1];
    p0.copy(mundo(0, M_AP.yE, M_AP.zCola)); p1.copy(mundo(0, M_AP.yE, M_AP.zEspiga)); d0.copy(p1).sub(p0).normalize();
    H.set({ lleno: S.llena(t), alza: al, p0, d0, p1, t, moj: S.mojado(t), reposo: Math.max(0, t - S.TB.abre) }); C.set(t, S);
  }
  set(0);
  return { G, set, aparato: A, manguera: H, camion: C,
    ancla: n => n === 'tubo' ? mundo(0, M_AP.yE + M_AP.rTubo + 0.004, 0.115) : null,
    asa: () => mundo(A.asa.x, A.asa.y, A.asa.z), asaEje: () => o.set(0, 0, 1).transformDirection(A.G.matrixWorld).clone() };
}
