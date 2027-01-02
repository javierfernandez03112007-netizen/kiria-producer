// LAS PALOMAS del pretil, encima de la lona: descansan; al soltarse el rollo (TB.cae9) se asustan y salen volando por delante de la pared (su sombra la cruza); cuando la oferta ya está puesta, tres vuelven y se posan.
//   const M = makePalomas(THREE, R, ctx) → { G, set(t) }     Función pura de t: cada una es [posada → vuela por su curva → fuera → (tres) vuelve → posada].
import { cl, mx, sm } from './estado.js';
import { LONA, ALBA } from './sitios.js';
const rn = (i, s = 0) => { const v = Math.sin(i * 91.7 + s * 47.3 + 5.1) * 43758.5453; return v - Math.floor(v); }, TAU = Math.PI * 2;
const DONDE = [-3.35, -2.95, -2.2, -1.62, -1.3, -0.45, 0.28, 0.66, 1.52, 2.05, 2.62, 3.4], VUELVEN = { 3: 0, 6: 1, 8: 2 };
const bez = (p, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [0, 1, 2].map(i => a * p[0][i] + b * p[1][i] + c * p[2][i] + d * p[3][i]); };
export function makePalomas(THREE, R, { S, T }) {
  const TB = S.TB, G = new THREE.Group(); G.name = 'palomas'; const C = h => new THREE.Color(h);
  // ---- el cuerpo (mira a +Z): una lenteja larga, cabeza, pico y cola; gris con el cuello oscuro
  const cuerpo = (() => { const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position, col = new Float32Array(p.count * 3), a = C(0x9aa0a8), b = C(0x3f4c55), d = C(0x6d737b), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i), y = p.getY(i); k.copy(a).lerp(z > 0 ? b : d, sm(0.35, 0.95, Math.abs(z))); p.setXYZ(i, x * 0.066, y * 0.062 + 0.018 * z, z * 0.155); col.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  const plano = (V, I, h1, h2) => { const g = new THREE.BufferGeometry(), a = C(h1), b = C(h2), c = []; V.forEach(v => { const q = v[3] ? b : a; c.push(q.r, q.g, q.b); }); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flatMap(v => v.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const ala = plano([[0, 0, 0.075], [0, 0, -0.075], [0.15, 0.012, 0.085], [0.14, 0.006, -0.07], [0.235, 0.008, 0.055], [0.225, 0.004, -0.055, 1], [0.33, 0, -0.045, 1]], [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5], 0xaab0b8, 0x3c4249);
  const cola = plano([[-0.035, 0, -0.12], [0.035, 0, -0.12], [-0.065, -0.006, -0.27, 1], [0.065, -0.006, -0.27, 1]], [0, 1, 2, 1, 3, 2], 0x9aa0a8, 0x2c3036);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), mat2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), negro = new THREE.MeshStandardMaterial({ color: 0x43525c, roughness: 0.6 }), pico = new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.7 }), pata = new THREE.MeshStandardMaterial({ color: 0xa8504a, roughness: 0.8 });
  const gCab = new THREE.SphereGeometry(0.034, 10, 8), gPic = new THREE.ConeGeometry(0.009, 0.034, 6).rotateX(Math.PI / 2), gPat = new THREE.CylinderGeometry(0.005, 0.005, 0.07, 5);
  const aves = DONDE.map((dz, i) => { const g = new THREE.Group(), b = new THREE.Group(), pon = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; b.add(q); return q; }; g.add(b); pon(cuerpo, mat, 0, 0, 0); pon(cola, mat2, 0, 0.005, 0); const cab = pon(gCab, negro, 0, 0.062, 0.135); pon(gPic, pico, 0, 0.056, 0.176);
    const L = new THREE.Group(), D = new THREE.Group(), al = new THREE.Mesh(ala, mat2), ad = new THREE.Mesh(ala, mat2); ad.scale.x = -1; al.castShadow = ad.castShadow = true; L.position.set(0.045, 0.030, 0.02); D.position.set(-0.045, 0.030, 0.02); L.add(al); D.add(ad); b.add(L, D); const pa = [pon(gPat, pata, 0.022, -0.085, 0.01), pon(gPat, pata, -0.022, -0.085, 0.01)]; G.add(g);
    const z0 = LONA.s + dz, P0 = [30.03 + 0.10 * rn(i, 1), ALBA + 0.115, z0], r = k => rn(i, k);
    return { g, b, L, D, al, ad, cab, pa, P0, z0, yaw0: -Math.PI / 2 + (r(2) - 0.5) * 2.2, t0: TB.cae9 + 0.03 + 0.035 * Math.abs(i - 5.5) + 0.10 * r(3), dur: 2.3 + 0.7 * r(4),
      ida: [P0, [28.3 - 0.9 * r(5), ALBA + 0.55 + 0.7 * r(6), z0 + 0.5 - 0.9 * r(7)], [25.4 - 1.6 * r(8), ALBA + 0.9 + 1.5 * r(9), z0 - 2.6 - 1.8 * r(10)], [23.5 - 3 * r(11), ALBA + 4.2 + 2.6 * r(12), z0 - 10 - 4 * r(13)]],
      tv: i in VUELVEN ? TB.mes + 0.10 + 0.24 * VUELVEN[i] : 1e9, dv: 1.55, vta: [[25.5 - 1.2 * r(14), ALBA + 3.4 + r(15), z0 + 7.5 + 2 * r(16)], [25.8, ALBA + 1.5, z0 + 3.6], [28.6, ALBA + 0.85, z0 + 0.5], P0], f: r(17) * TAU, hz: 7.4 + 1.3 * r(18) }; });
  const V = new THREE.Vector3(), W = new THREE.Vector3();
  function set(t) {
    for (const a of aves) {
      const k = (t - a.t0) / a.dur, v = (t - a.tv) / a.dv; let p = null, q = null, fuerza = 0, posada = false;
      if (k <= 0 || v >= 1) { posada = true; p = a.P0; } else if (k < 1) { const u = Math.pow(k, 1.35); p = bez(a.ida, u); q = bez(a.ida, Math.min(1, u + 0.01)); fuerza = mx(1.0, 0.62, sm(0, 0.5, k)); } else if (v > 0) { const u = 1 - Math.pow(1 - v, 1.5); p = bez(a.vta, u); q = bez(a.vta, Math.min(1, u + 0.01)); fuerza = mx(0.35, 1.0, sm(0.45, 0.9, v)); }
      a.g.visible = !!p; if (!p) continue; a.g.position.set(...p); for (const x of a.pa) x.visible = posada || k < 0.08 || v > 0.75;
      if (posada) { const s = Math.sin(t * S.W(7) + a.f), c = Math.sin(t * S.W(23) + 3 * a.f); a.g.rotation.set(0, a.yaw0 + 0.25 * s, 0); a.b.rotation.set(-0.22, 0, 0); a.cab.position.set(0, 0.076, 0.118 + 0.010 * c); for (const [A, h] of [[a.L, 1], [a.D, -1]]) { A.rotation.set(0.05, h * 1.32, h * -0.95); A.scale.set(0.62, 1, 0.8); } continue; }
      V.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (V.lengthSq() < 1e-10) V.set(-1, 0, 0); a.g.rotation.set(0, 0, 0); a.g.lookAt(W.set(...p).add(V)); const sube = k > 0 && k < 1 ? 0.55 * (1 - sm(0, 0.45, k)) : 0.45 * sm(0.55, 0.95, v); a.b.rotation.set(-sube, 0, 0.35 * Math.sin(t * 3 + a.f) * (1 - sm(0.6, 1, Math.max(k > 0 && k < 1 ? 0 : v, 0)))); a.cab.position.set(0, 0.050, 0.145);
      const w = Math.sin(TAU * a.hz * t + a.f) * 0.95 * fuerza + 0.12, x = 0.25 * Math.cos(TAU * a.hz * t + a.f) * fuerza; for (const [A, h] of [[a.L, 1], [a.D, -1]]) { A.rotation.set(x, 0, h * w); A.scale.set(1, 1, 1); }
    }
  }
  set(0); return { G, set };
}
