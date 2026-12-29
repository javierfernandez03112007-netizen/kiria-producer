// LA CUERDA, QUIETA en la coronación (eses, montón y subida al pecho). La usan cuerda.js (la escena) y ../hornea_cuerda.mjs (la caída): una sola forma.   reposo(THREE, an) → lista densa de puntos, de LA PUNTA a la anilla de su pecho
import { RC, MONTON, ESES } from './sitios.js';
import { denso } from './tubo.js';
const TAU = Math.PI * 2;
export const VUELTAS = globalThis.VUELTAS_PRUEBA ?? 5.6;
export function reposo(THREE, an) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), n = ESES.length, L = ESES.map(([x, z], i) => V(x, RC + (i === n - 1 ? 0.008 : 0), z)), N = VUELTAS, r = MONTON.r, h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };      // …y el montón: vueltas cada vez más altas, cada una un poco a su aire
  for (let i = 0; i <= N * 14; i++) { const u = i / (N * 14), a = -1.05 + u * N * TAU, v = u * N, j = Math.floor(v), w = v - j, e = w * w * (3 - 2 * w), q = k => (h1(j * 7 + k) * (1 - e) + h1(j * 7 + 7 + k) * e) - 0.5, k = r * (1.0 - 0.16 * u + 0.26 * q(1) + 0.05 * Math.sin(a * 1.31 + 1)); L.push(V(MONTON.x + 0.050 * q(2) + k * Math.cos(a), RC + 0.010 + 0.0095 * v + 0.006 * Math.sin(a * 2.3 + j), MONTON.z + 0.045 * q(3) - 0.006 + k * Math.sin(a) * 0.86)); }
  L.push(V(0.82, 0.050, -0.070), V(0.68, RC + 0.004, -0.036), V(0.52, RC + 0.002, -0.050), V(0.41, 0.055, -0.072)); const p = V(0.41, 0.055, -0.072); L.push(p.clone().lerp(an, 0.35).add(V(0.035, -0.03, 0.01)), p.clone().lerp(an, 0.75).add(V(0.018, -0.01, 0.005)), an.clone());
  return denso(THREE, L, 2400);
}
