// UN BOMBERO listo para actuar (sin ERA): cuerpo + traje + cara, con sus guantes de cuero. Aquí NO hay actuación: eso va en novato.js y veterana.js.
//   const B = await makeBombero(THREE, R, 'novato' | 'veterana', { … })  → { G, P, C, CARA, PF, GO, V, yCad, kH, Y, aB, deB, mira(p, tope), ojos(), detalle(cam) }
import { cl, mx, sm } from './base.js';
import { guantesGoma, pantallaFacial } from './epi_electrico.js';
export async function makeBombero(THREE, R, quien, o = {}) {
  const nov = quien === 'novato', { makeCuerpo } = await import(nov ? './nov_cuerpo.js' : './vet_cuerpo.js'), { makeCara } = await import(nov ? './nov_cara.js' : './vet_cara.js');
  await R.cargarCuerpos([nov ? 'hombre' : 'mujer']); const C = makeCuerpo(THREE, R), { V } = C, G = new THREE.Group(); G.name = quien;
  const P = C.bombero(nov ? { parque: 2, cuerpo: 'hombre', era: false, semilla: 4, suciedad: 0.22, piel: 0xb27a5e, cejas: 0x2a1a10, casco: 0xc48a0a, color: 0x6b5735, ...o.ropa } : { parque: 2, cuerpo: 'mujer', era: false, semilla: 6, suciedad: 0.40, piel: 0xa8714f, cejas: 0x2a1a10, casco: 0x7e0f0a, color: 0x6b5735, ...o.ropa }); G.add(P.G);
  const CARA = await makeCara(THREE, P, nov ? { tizne: 0.05, sudor: 0.16, piel: 0x966c55, luz: 0.30, barba: 0.38, arrugas: 0.35, ...o.cara } : { tizne: 0.12, sudor: 0.12, luz: 0.34, piel: 0x6c4a3a, ...o.cara });
  for (const e of [1, -1]) P.bone[`upperarm01.${e > 0 ? 'L' : 'R'}`].position.x -= (nov ? 0.010 : 0) * e;
  P.G.traverse(q => { if (q.name === 'casco2') { q.rotation.x = nov ? -0.13 : -0.12; q.position.y += nov ? 0.010 : 0.008;
    const c = q.children[0], s = new THREE.Mesh(c.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); s.name = 'tapaluz'; s.position.copy(c.position); s.position.y -= 0.006; s.scale.set(0.975, 1, 0.975); s.castShadow = true; s.receiveShadow = false; q.add(s); } });      // tapaluz: no se ve; da sombra por dentro del casco, para que el sol bajo no se cuele por la rendija del ala y pinte rayitas en la frente
  const GO = o.goma ? guantesGoma(THREE, P, { color: o.guantes ?? 0xb5400c }) : null, PF = o.pantalla ? pantallaFacial(THREE, P, o.pantalla) : null;      // aquí, guantes de cuero de intervención (los del kit) y sin pantalla: { goma: true, pantalla: {…} } los pone
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.016, kH = P.info.H / 1.79, GR = Math.PI / 180;
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  // los OJOS hacia un punto del mundo (después de C.pon): [giro, sube] con el tope de un ojo de verdad
  const mira = (p, tg = 0.48, ts = 0.34) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts, ts)]; };
  const nEsf = new THREE.Vector3(); let fino = null;
  // cuánto detalle hace falta: por los píxeles que ocupa 1 m a su distancia
  const detalle = cam => { nEsf.copy(deB(ojosB())); const px = 960 / (Math.max(0.4, cam.position.distanceTo(nEsf)) * Math.tan(cam.fov * GR / 2)), a = px > 240; if (a !== fino) { fino = a; } P.trajeFino(px > 130); CARA.fino(a); return px; };
  return { G, P, C, CARA, PF, GO, V, yCad, kH, aB, deB, ojosB, mira, detalle, pies: (b, la, za, ga, lb, zb, gb) => ({ L: C.pie(b, la, za, ga), R: C.pie(b, lb, zb, gb) }) };
}
// parpadeo natural (uno cada ≈ 2,6 s) + los que se piden: [t, t, …]
export const parpadeo = (t, sem, pedidos = [], libre = 1) => { const u = (t + sem) / 2.6, i = Math.floor(u), h = Math.sin(i * 91.7 + sem) * 43758.5, h1 = h - Math.floor(h), x = (u - i - 0.2 - 0.6 * h1) * 2.6; let v = Math.max(0, 1 - Math.abs(x) / 0.085) * libre; for (const q of pedidos) v = Math.max(v, 1 - Math.abs(t - q) / 0.075); return cl(v); };
// saltitos de los ojos: nunca están quietos del todo
export const saltitos = (t, sem, k = 0.03) => { const u = (t + sem) / 0.71, i = Math.floor(u), f = u - i, a = j => Math.sin(j * 12.9 + sem), e = sm(0.92, 1, f); return [k * mx(a(i), a(i + 1), e), 0.5 * k * mx(a(i + 40), a(i + 41), e)]; };
