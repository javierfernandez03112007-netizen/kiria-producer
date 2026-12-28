// SUS FANTASMAS: él mismo, subiendo por la escala, en ORO: lo que YA tenía subido. Uno por piso: S.fantasmas(i, t) da la opacidad del de la planta i (1, 2, 3); sale con su ✔.
//   const F = cueceFantasma(THREE, posa, { S, SIT }) → { G, set(t, cam) }      posa(q): pone la postura del segundo q del cuento (0 = fotograma 0) y devuelve { P, G (su grupo), tel (lo que no sale) }
// Las posturas son DOS, de subir (bota derecha arriba y brazo izquierdo estirado; y al revés): se parte de él quieto en la escala, con las manos en las barandas, y se le mueven a mano la pierna y los brazos, siempre a lo largo de la escala (botas en su peldaño, manos en su baranda).
// Se cuecen UNA vez al cargar, en mallas quietas y aligeradas. De cada pieza se guarda cómo es de clara (chaquetón, bandas, casco, cara, guantes, botas): el oro va de ámbar oscuro a casi blanco, como una foto de él virada a dorado. Encima, el sol, un filo claro en el canto y una línea de luz alrededor.
import { aligeraMalla } from './aligera.js';
import { manoReposo } from './epi_electrico.js';
// el peldaño de la bota de abajo del fantasma de la planta i (lo usa también oro.js: hasta ahí se enciende la escala). El de la 3, donde estaba él en el fotograma 0; el de la 1, dos peldaños más arriba de lo que tocaría: si no, el cartel «112» de la escala lo tapa entero
export const botaFantasma = (SIT, i) => SIT.NOVATO.peldano + Math.round((3 - i) * SIT.TORRE.planta / (SIT.EJES.u[1] * SIT.ESCALA.paso)) - (i === 1 ? 2 : 0);
export function cueceFantasma(THREE, posa, { S, SIT }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { ESCALA: ES, EJES: EJ } = SIT, PE = ES.paso, G = new THREE.Group(); G.name = 'fantasma';
  const PEL0 = SIT.NOVATO.peldano, QUIETO = -2;                                                // en el cuento: antes del primer paso, quieto en la escala y mirando hacia ella (hacia arriba)
  // arriba: la bota que va dos peldaños por encima de la otra (y el brazo contrario, estirado). Todo se mueve en el CUERPO a lo largo de la escala
  function sube(P, arriba) {
    const o = P.mesh.worldToLocal(V()), eu = P.mesh.worldToLocal(V(...EJ.u)).sub(o), en = P.mesh.worldToLocal(V(...EJ.n)).sub(o), ew = P.mesh.worldToLocal(V(...EJ.w)).sub(o), otro = arriba === 'L' ? 'R' : 'L', sg = s => (s === 'L' ? 1 : -1);
    const W = {}, QW = {}, FA = {}, A = {}, QF = {}; for (const s of ['L', 'R']) { W[s] = P._local(`wrist.${s}`); QW[s] = P._qCuerpo(`wrist.${s}`); FA[s] = W[s].clone().sub(P._local(`lowerarm01.${s}`)).normalize(); A[s] = P._local(`foot.${s}`); QF[s] = P._qCuerpo(`foot.${s}`); }
    // la cadera, un palmo hacia fuera y hacia el lado de la torre: la baranda del dron queda por delante de él, sin tocarle
    P.bone.root.position.addScaledVector(en, 0.065).addScaledVector(ew, -0.045); P.G.updateMatrixWorld(true);
    // las botas: en el cuento quieto, la L va un peldaño por encima de la R
    const pie = arriba === 'L' ? { L: 1, R: 0 } : { L: -1, R: 2 }; for (const s of ['L', 'R']) { const alto = s === arriba; P._ikPierna(s, A[s].clone().addScaledVector(eu, pie[s] * PE), V(sg(s) * (alto ? 0.04 : 0.10), 0, 1)); P._fijarQ(`foot.${s}`, QF[s]); }
    // el hombro del brazo estirado, adelante (él está un poco girado hacia el dron: al izquierdo le falta más)
    { const g = otro === 'L' ? -0.17 : 0.03, i = otro === 'L' ? 0.075 : 0.02; for (const n of ['spine03', 'spine02', 'spine01']) P.girar(n, i, g, 0); }
    // la mano de abajo corre por su baranda, a la altura del pecho; la de arriba, estirada, agarra un peldaño por encima de la cabeza
    { const s = arriba, g = sg(s); P.ik(s, W[s].clone().addScaledVector(eu, s === 'R' ? -0.32 : -0.04), V(1.0 * g, -0.75, -0.45)); const f = P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)).normalize(); P._fijarQ(`wrist.${s}`, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(FA[s], f), 0.4).multiply(QW[s])); }
    { const s = otro, g = sg(s), M4 = THREE.Matrix4, Q4 = THREE.Quaternion, m = manoReposo(THREE, P, s), n0 = m.n.clone().addScaledVector(m.d, -m.n.dot(m.d)).normalize(), kH = P.info.H / 1.79, off = m.d.clone().multiplyScalar(0.078 * kH).addScaledVector(n0, 0.024 * kH), RI = new Q4().setFromRotationMatrix(new M4().makeBasis(m.d, n0, V().crossVectors(m.d, n0))).invert();
      const d = eu.clone().multiplyScalar(0.80).addScaledVector(en, -0.60).normalize(), n = eu.clone().multiplyScalar(-0.60).addScaledVector(en, -0.80).normalize(), Q = new Q4().setFromRotationMatrix(new M4().makeBasis(d, n, V().crossVectors(d, n))).multiply(RI), c = P.mesh.worldToLocal(V(...SIT.enEscala(SIT.sPeldano(PEL0 - 5), 0.15 * g, 0))).addScaledVector(n, -0.022);
      P.girar(`clavicle.${s}`, 0, 0.16 * g, 0.20 * g); P.ik(s, c.sub(off.applyQuaternion(Q)), V(0.8 * g, -0.7, -0.3)); P._fijarQ(`wrist.${s}`, Q); (G.userData.error ||= {})[arriba] = P._local(`wrist.${s}`).distanceTo(c); }
    P.girar('neck01', 0, arriba === 'R' ? 0.34 : 0.14, 0); P.girar('head', 0, arriba === 'R' ? 0.46 : 0.26, 0);      // la cara, un poco hacia el dron, que va por debajo
    P.G.updateMatrixWorld(true);
  }
  // cómo es de clara cada cosa (0 … 1, a ojo): del color de su material y de sus vértices
  const lum = (r, g, b) => Math.pow(Math.max(0, 0.30 * r + 0.55 * g + 0.15 * b), 0.4545);
  const LIG = new Map();                                            // lo aligerado vale para las dos posturas
  function cuece(src, tel) {
    const v = V(), pos = [], ton = [], ix = [], visible = o => { for (let q = o; q; q = q.parent) if (!q.visible || q === tel) return false; return true; };
    src.updateMatrixWorld(true); src.traverse(o => {
      if (!o.isMesh || !visible(o) || o.name === 'contacto' || o.name === 'arnes' || /fantasma/.test(o.name)) return; const g = o.geometry, mats = Array.isArray(o.material) ? o.material : [o.material], nT = !g.index ? 1e9 : o.name === 'cara' ? 4500 : g.index.count > 45000 ? (o.name === 'traje' ? 10000 : 5000) : g.index.count > 6000 ? 1500 : 1e9; if (!g.index || !g.index.count) return;
      let m = o; if (nT < 1e9) { m = new THREE.Mesh(g, o.material); if (!g.groups.length && Array.isArray(o.material)) return; if (LIG.has(g)) m.geometry = LIG.get(g); else { aligeraMalla(THREE, m, nT); LIG.set(g, m.geometry); } } const h = m.geometry, p = g.attributes.position, C = g.attributes.color; if (o.isSkinnedMesh) o.skeleton.update();
      let inv = o.matrixWorld.determinant() < 0; { const N = g.attributes.normal, a = V(), b = V(), c = V(), n = V(); let s = 0; const nt = Math.floor(g.index.count / 3); if (N) for (let t = 0; t < nt; t += Math.max(1, nt >> 8)) { const i = [0, 1, 2].map(j => g.index.getX(t * 3 + j)); a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]).sub(a); c.fromBufferAttribute(p, i[2]).sub(a); s += Math.sign(b.cross(c).dot(n.fromBufferAttribute(N, i[0]))); } if (s < 0) inv = !inv; }      // las mallas con las caras del revés, al derecho
      const gs = h.groups.length ? h.groups : [{ start: 0, count: h.index.count, materialIndex: 0 }]; for (const q of gs) {
        const mt = mats[q.materialIndex] || mats[0]; if (mt.visible === false || (mt.transparent && mt.opacity < 0.9)) continue; const c = mt.color || { r: 1, g: 1, b: 1 }, id = new Map(), casco = o.parent && o.parent.name === 'casco2', piel = o.name === 'cara' && q.materialIndex === 0;
        const mete = i => { let k = id.get(i); if (k === undefined) { k = pos.length / 3; id.set(i, k); o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); const l = C && mt.vertexColors ? lum(c.r * C.getX(i), c.g * C.getY(i), c.b * C.getZ(i)) : lum(c.r, c.g, c.b); ton.push(casco ? (l > 0.5 ? 0.79 : h.index.count < 1200 * 3 ? 0.70 : l) : piel ? 0.68 : l); } return k; };
        const fin = Math.min(q.start + q.count, h.index.count); for (let i = q.start; i + 2 < fin; i += 3) { const a = [0, 1, 2].map(j => mete(h.index.getX(i + j))); inv ? ix.push(a[0], a[2], a[1]) : ix.push(...a); }
      }
    });
    // las normales, seguidas también donde la malla está cosida (los vértices repetidos comparten la suya si miran parecido)
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('aT', new THREE.Float32BufferAttribute(ton, 1)); f.setIndex(ix); f.computeVertexNormals(); f.computeBoundingSphere();
    const N = f.attributes.normal, de = new Map(); for (let i = 0; i < N.count; i++) { const k = Math.round(pos[i * 3] * 5e3) + ',' + Math.round(pos[i * 3 + 1] * 5e3) + ',' + Math.round(pos[i * 3 + 2] * 5e3); const L = de.get(k); L ? L.push(i) : de.set(k, [i]); }
    const a = V(), b = V(); for (const L of de.values()) if (L.length > 1) { a.set(0, 0, 0); for (const i of L) a.add(b.fromBufferAttribute(N, i)); if (a.lengthSq() > 0.2) { a.normalize(); for (const i of L) if (b.fromBufferAttribute(N, i).dot(a) > 0.3) N.setXYZ(i, a.x, a.y, a.z); } } return f;
  }
  const GEO = {}; ['R', 'L'].forEach((s, i) => { const { G: src, tel, P } = posa(QUIETO - 0.001 * i); src.updateMatrixWorld(true); sube(P, s); GEO[s] = cuece(src, tel); }); posa(QUIETO - 0.01);
  // ---------------------------------------------------------------- cómo se pinta: 1) solo la profundidad (no se le ven las tripas; transparent: true para que vaya DESPUÉS del cielo: si no, al aparecer salía negro) · 2) la línea de luz · 3) el oro
  const vs = e => `${e ? 'uniform float uE;' : 'attribute float aT; varying float vT;'} varying vec3 vN, vV; void main() { vec3 p = position${e ? ' + normal * uE' : ''}; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; ${e ? '' : 'vT = aT;'} gl_Position = projectionMatrix * mv; }`, pie = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const FS = `uniform float uA, uG; uniform vec3 uL, uC; varying float vT; varying vec3 vN, vV;
    vec3 oro(float k) { vec3 a = vec3(0.080, 0.022, 0.001), b = vec3(0.40, 0.145, 0.006), c = vec3(1.30, 0.60, 0.045), d = vec3(2.2, 1.40, 0.36); return k < 0.40 ? mix(a, b, k / 0.40) : k < 0.72 ? mix(b, c, (k - 0.40) / 0.32) : mix(c, d, (k - 0.72) / 0.28); }
    void main() { vec3 n = normalize(vN), e = normalize(vV); if (dot(n, e) < 0.0) n = -n; float r = 1.0 - max(0.0, dot(n, e)), sol = max(0.0, dot(n, uL)), cie = 0.5 + 0.5 * dot(n, uC);
      vec3 c = oro(clamp(vT, 0.0, 1.0)) * (0.42 + 0.34 * cie + 0.95 * sol) + vec3(1.25, 0.66, 0.10) * pow(r, 3.2) * 0.75; c *= 1.0 + 0.9 * uG; gl_FragColor = vec4(c, uA * 0.93);`;
  const TB = S.TB, COP = [1, 2, 3].map(i => {      // la planta i: a (3 − i) pisos por debajo, en peldaños enteros
    const n = botaFantasma(SIT, i) - PEL0, f = GEO[i % 2 ? 'R' : 'L'], u = { uA: { value: 0 }, uE: { value: 0.02 }, uG: { value: 0 }, uL: { value: V(0, 0, 1) }, uC: { value: V(0, 1, 0) } }, g = new THREE.Group(); g.position.set(...EJ.u.map(v => -v * PE * n));
    const prof = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide })), halo = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: vs(true), fragmentShader: 'uniform float uA, uG; void main() { gl_FragColor = vec4(vec3(2.3, 1.15, 0.12) * (1.0 + uG), 0.92 * uA);' + pie }));
    const oro = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vs(false), fragmentShader: FS + pie }));
    prof.renderOrder = 5; halo.renderOrder = 6; oro.renderOrder = 7; for (const o of [prof, halo, oro]) { o.name = 'fantasma'; g.add(o); } g.visible = false; g.name = 'fantasma'; G.add(g); return { i, g, u, cen: f.boundingSphere.center.clone().add(g.position) };
  });
  G.visible = false;
  return { G, tri: [GEO.R.index.count / 3, GEO.L.index.count / 3], set(t, cam) {
    let hay = false; for (const { i, g, u, cen } of COP) { const a = S.fantasmas(i, t); g.visible = a > 0.01; if (!g.visible) continue; hay = true; u.uA.value = 1 - (1 - a) ** 3; const d = t - TB.check[i]; u.uG.value = d > 0 ? Math.exp(-d / 0.16) : 1;      // nace de un golpe de luz
      if (cam) { u.uE.value = 0.0026 * cam.position.distanceTo(cen) * Math.tan(cam.fov * Math.PI / 360); u.uL.value.set(-0.496, 0.327, 0.804).transformDirection(cam.matrixWorldInverse); u.uC.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); } } G.visible = hay; } };
}
