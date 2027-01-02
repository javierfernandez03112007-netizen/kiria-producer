// LO QUE SE MUEVE O SE TRANSPARENTA DE LA TORRE: los cristales (torre y barandillas), las puertas correderas de cada planta (dos hojas que se recogen hacia la pared) y el piloto de cada una (ámbar: abierta · verde: cerrada).
//   makeTorre(THREE, R, ctx) → { G, set(t), ancla('puerta3' | 'piloto3' | 'hueco3' | 'planta3', t), cristal(orden) }      Función pura de t (S.puerta, S.verde, S.ambar)
import { mx } from './estado.js';
import { HUE, PUE, RELL as RE, N, PISO, MAQ } from './sitios.js';
import { Lote, rgb, por } from './ciudad_kit.js';
// el cristal: casi invisible de frente, con el cielo en los bordes y dos brillos que corren al moverse el dron. Barato: no lee ni sombras ni entorno
let VID = null; export const cristal = (THREE, E) => VID || (VID = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF: { value: 1 } },
  vertexShader: 'varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vW, vN; uniform float uF; void main() { vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(v, n) > 0.0) n = -n; float c = clamp(-dot(v, n), 0.0, 1.0), fr = 0.03 + 0.97 * pow(1.0 - c, 5.0); vec3 r = reflect(v, n);
    vec3 ci = mix(vec3(1.05, 0.80, 0.52), vec3(0.36, 0.52, 0.84), smoothstep(0.02, 0.50, r.y)); float cas = 0.10 + 0.07 * step(0.5, fract(r.z * 3.1)) + 0.05 * step(0.5, fract(r.z * 7.3 + 0.3)); ci = mix(vec3(0.30, 0.23, 0.18), ci, smoothstep(cas - 0.01, cas + 0.01, r.y));
    float q = r.y * 1.3 + r.z * 0.9 + 0.35, ra = smoothstep(0.30, 0.33, q) * (1.0 - smoothstep(0.47, 0.50, q)) + 0.55 * smoothstep(0.55, 0.57, q) * (1.0 - smoothstep(0.61, 0.63, q));
    gl_FragColor = vec4(ci * 1.05, clamp(0.030 + 0.85 * fr + 0.050 * ra, 0.0, 0.80) * uF);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
export async function makeTorre(THREE, R, { S, M, E }) {
  const G = new THREE.Group(); G.name = 'torre'; const viste = (m, o) => (M.ciudad && M.ciudad.viste ? M.ciudad.viste(m, o) : m), ve = o => viste(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), {});
  // ---------------------------------------------------------------- los cristales
  const vid = cristal(THREE, E), pano = (v, orden) => { const g = new THREE.BufferGeometry(), p = [], n = [], i = []; for (const [a, b, c, d, nn] of v) { const k = p.length / 3; for (const q of [a, b, c, d]) { p.push(...q); n.push(...nn); } i.push(k, k + 1, k + 2, k, k + 2, k + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(i); const m = new THREE.Mesh(g, vid); m.renderOrder = orden; m.castShadow = m.receiveShadow = false; G.add(m); return m; };
  const px = (x, y0, y1, z0, z1) => [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0]], pz = (z, x0, x1, y0, y1) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, -1]], e = 0.05, yA = 0.20, yB = PISO - RE.g - 0.10;
  pano([px(HUE.x1 - e, yA, yB, HUE.z0 + HUE.p, HUE.z1 - HUE.p), pz(HUE.z1 - e, HUE.x0 + HUE.p, HUE.x1 - HUE.p, yA, yB)], 30);                                                      // el fondo y el lado de la avenida
  pano([px(HUE.x0 + e, yA, yB, HUE.z0 + HUE.p, HUE.z1 - HUE.p)], 50);                                                                                                               // el frente: lo último que se pinta de la torre
  pano(N.flatMap((y, f) => [pz(HUE.z0 + e, HUE.x0 + HUE.p, PUE.x0 - 0.09, y, y + PUE.alto + 0.1), ...(f < 4 || true ? [pz(HUE.z0 + e, HUE.x0 + HUE.p, HUE.x1 - HUE.p, y + PUE.alto + 0.2, (f < 4 ? N[f + 1] : PISO) - 0.13)] : [])]), 31);      // junto a las puertas y encima
  pano([1, 2, 3, 4, 5].flatMap(f => { const y = f < 5 ? N[f] : PISO, z1 = f < 5 ? RE.z1 - 0.05 : MAQ.z0 - 0.06; return [px(RE.x0 + 0.042, y + 0.07, y + RE.baran - 0.03, RE.z0 + 0.04, z1), pz(RE.z0 + 0.04, RE.x0 + 0.042, RE.x1, y + 0.07, y + RE.baran - 0.03)]; }), 52);      // las barandillas
  // ---------------------------------------------------------------- las puertas: dos hojas naranjas por planta, en su carril
  const NA = rgb(0xd2461a), OSC = rgb(0x24282c), AC = rgb(0xaab1b5), w = (PUE.x1 - PUE.x0) / 2 + 0.006, h = PUE.alto, ho = new Lote(), I = Object.assign((x, y, z) => [x, y, z], {}), caja = (L, x0, x1, y0, y1, z0, z1, c) => L.caja(I, [x0, y0, z0], [x1, y1, z1], c);
  caja(ho, -w / 2, w / 2, 0, h, -0.014, 0.014, NA); for (const [a, b] of [[0.06, 0.62], [0.70, 1.26], [1.34, 1.96]]) { caja(ho, -w / 2 + 0.05, w / 2 - 0.05, a, b, -0.020, 0.020, por(NA, 1.12)); caja(ho, -w / 2 + 0.05, w / 2 - 0.05, a, a + 0.012, -0.024, 0.024, por(NA, 0.55)); } caja(ho, -w / 2 - 0.004, -w / 2 + 0.018, 0, h, -0.018, 0.018, OSC); caja(ho, w / 2 - 0.012, w / 2 + 0.004, 0, h, -0.018, 0.018, OSC);
  const hojas = new THREE.InstancedMesh(ho.geo(THREE), ve({ roughness: 0.42, metalness: 0.15 }), 10); hojas.castShadow = hojas.receiveShadow = true; hojas.frustumCulled = false; G.add(hojas);
  const car = new Lote(); for (let f = 0; f < 5; f++) { const y = N[f] + h; caja(car, PUE.x0 - 0.09, HUE.x1 + 0.03, y + 0.005, y + 0.14, -0.035, 0.078, OSC); caja(car, PUE.x0 - 0.09, HUE.x1 + 0.03, y + 0.045, y + 0.065, -0.039, -0.035, AC); } const carril = new THREE.Mesh(car.geo(THREE), ve({ roughness: 0.5, metalness: 0.5 })); carril.castShadow = carril.receiveShadow = true; G.add(carril);
  // ---------------------------------------------------------------- los pilotos
  const cu = new Lote(); cu.tubo([0, 0, 0], [-0.07, 0, 0], 0.115, 0.108, OSC, 24, true); const cuerpo = new THREE.InstancedMesh(cu.geo(THREE), ve({ roughness: 0.5, metalness: 0.4 }), 5), luz = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 22, 14).scale(0.45, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 5); luz.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(15), 3); for (const o of [cuerpo, luz]) { o.frustumCulled = false; G.add(o); }
  const PI = f => [HUE.x0 - 0.002, N[f] + PUE.alto + 0.36, HUE.z0 + 0.05], m4 = new THREE.Matrix4(); for (let f = 0; f < 5; f++) { const p = PI(f); cuerpo.setMatrixAt(f, m4.makeTranslation(...p)); luz.setMatrixAt(f, m4.makeTranslation(p[0] - 0.07, p[1], p[2])); }
  const col = new THREE.Color();
  function set(t) {
    for (let f = 0; f < 5; f++) { const k = S.puerta(f, t), ab = PUE.x1 + w / 2 - 0.02; for (let j = 0; j < 2; j++) { const ce = PUE.x0 + (j + 0.5) * (PUE.x1 - PUE.x0) / 2; hojas.setMatrixAt(f * 2 + j, m4.makeTranslation(mx(ab, ce, k), N[f] + 0.004, j ? 0.044 : 0.002)); }
      const v = S.verde(f, t), a = S.ambar(f, t); luz.setColorAt(f, col.setRGB(0.05 + 2.6 * a + 0.05 * v, 0.03 + 0.42 * a + 1.9 * v, 0.02 + 0.04 * a + 0.35 * v)); }
    hojas.instanceMatrix.needsUpdate = true; luz.instanceColor.needsUpdate = true;
  }
  set(0);
  const ancla = (n, t) => { const m = /^(puerta|piloto|hueco|planta)(\d)$/.exec(n); if (!m) return null; const f = +m[2]; void t; return m[1] === 'piloto' ? PI(f) : m[1] === 'puerta' ? [(PUE.x0 + PUE.x1) / 2, N[f] + 1.1, 0] : m[1] === 'hueco' ? [29.08, N[f] + 1.1, 0.93] : [HUE.x0, N[f], HUE.z0]; };
  return { G, set, ancla };
}
