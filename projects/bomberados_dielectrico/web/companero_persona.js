// EL TERCERO, cómo es: bombero del parque, unos 30 años, atlético, en camiseta azul marino y pantalón de faena, con los brazos y las MANOS DESNUDAS. Aquí NO hay actuación: eso va en companero.js.
//   const N = await makeTercero(THREE, R) → { G, P, C, H, CARA, V, yCad, kH, aB, deB, ojosB, mira(p, tope), detalle(cam), pies(b, la, za, ga, lb, zb, gb), tri }      la misma forma que makeBombero (persona.js)
//   C.pon(N.P, q, t) y todo lo de nov_cuerpo.js · H = makeManos (H.en, H.dirs, H.cierra …): las capas de los brazos · CARA.set({ abre, ancha, eleva, cuello, u, cejas, dolor, ceno, ojoAbre, entorna, cierra, parpado, sonrie (−1 … 1), dientes, tension, mira: N.mira(p) })
//   companero_persona_cuerpo.js (cuerpo y ropa) · companero_persona_cara.js + .json (cabeza; la hornea ../companero_hornear.py) · esqueleto: nov_cuerpo.js, el del joven
import { cl } from './base.js';
import { makeCuerpo } from './nov_cuerpo.js';
import { makeManos } from './novato_manos.js';
import { makePersona } from './companero_persona_cuerpo.js';
const CODO = 0.35;                                                                                   // cuánto del giro de la muñeca empieza ya en el codo: el antebrazo va DESNUDO y no puede retorcerse como un trapo
export async function makeTercero(THREE, R) {
  await R.cargarCuerpos(['hombre']); const G = new THREE.Group(), C0 = makeCuerpo(THREE, R), { V } = C0, PE = await makePersona(THREE, R), { P, cara: CARA } = PE; G.name = 'companero'; G.add(P.G); P.trajeFino ||= () => {};
  // el giro del antebrazo, repartido entre el codo, el medio y la muñeca (la mano no se mueve)
  const Q4 = THREE.Quaternion, EJ = {}; for (const s of ['L', 'R']) EJ[s] = P.rest[`wrist.${s}`].h.clone().sub(P.rest[`lowerarm01.${s}`].h).normalize();
  const reparte = P => { for (const s of ['L', 'R']) { const a = P.bone[`lowerarm01.${s}`].quaternion, b = P.bone[`lowerarm02.${s}`].quaternion, u = EJ[s], w = 2 * Math.atan2(b.x * u.x + b.y * u.y + b.z * u.z, b.w), tw = Math.atan2(Math.sin(w), Math.cos(w)) * CODO; if (Math.abs(tw) < 1e-4) continue; const nW = `wrist.${s}`, Q = P._qCuerpo(nW); a.multiply(new Q4().setFromAxisAngle(u, tw)); b.premultiply(new Q4().setFromAxisAngle(u, -tw)); P._fijarQ(nW, Q); } P.G.updateMatrixWorld(true); };
  const C = { ...C0, pon: (p, q, t) => { C0.pon(p, q, t); if (p === P) reparte(P); return p; } }, H = makeManos(THREE, C, P);
  const kH = P.info.H / 1.79, GR = Math.PI / 180, yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.016;
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  // los OJOS hacia un punto del mundo (después de C.pon): [giro, sube] con el tope de un ojo de verdad
  const mira = (p, tg = 0.48, ts = 0.34) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts, ts)]; };
  const nE = V(0, 0, 0), detalle = cam => { nE.copy(deB(ojosB())); return 960 / (Math.max(0.4, cam.position.distanceTo(nE)) * Math.tan(cam.fov * GR / 2)); };
  CARA.set({}); return { G, P, C, CARA, H, PF: null, GO: null, V, yCad, kH, aB, deB, ojosB, mira, detalle, pies: (b, la, za, ga, lb, zb, gb) => ({ L: C.pie(b, la, za, ga), R: C.pie(b, lb, zb, gb) }), tri: PE.tri, ropa: PE.ropa };
}
