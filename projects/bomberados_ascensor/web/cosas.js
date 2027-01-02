// LO QUE LLEVAN EN LA MANO: la emisora y la linterna (con su haz). Marco: +Y, hacia arriba (hacia el pulgar); +Z, hacia la palma (la espalda del aparato). Medidas en metros.
import { Lote, rgb, por } from './ciudad_kit.js';
const I = (x, y, z) => [x, y, z], caja = (L, a, b, c, d, e, f, k) => L.caja(I, [a, c, e], [b, d, f], k);
export function emisora(THREE) {
  const L = new Lote(), N = rgb(0x17191c), G = rgb(0x3a3e43), A = rgb(0xe08a12); caja(L, -0.029, 0.029, -0.062, 0.062, -0.018, 0.018, N); caja(L, -0.025, 0.025, -0.010, 0.050, -0.0215, -0.018, G); for (let i = 0; i < 5; i++) caja(L, -0.020, 0.020, 0.008 + i * 0.008, 0.011 + i * 0.008, -0.0225, -0.0215, N); caja(L, -0.020, 0.020, -0.050, -0.018, -0.0205, -0.018, rgb(0x8fb8a0)); caja(L, -0.0325, -0.029, 0.000, 0.036, -0.010, 0.010, A); L.tubo([0.017, 0.062, 0], [0.017, 0.082, 0], 0.0085, 0.0085, G, 12, true); L.tubo([-0.016, 0.062, 0.002], [-0.016, 0.205, 0.002], 0.0062, 0.0042, N, 10, true);
  const m = new THREE.Mesh(L.geo(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.name = 'emisora'; return m;
}
export function linterna(THREE) {
  const L = new Lote(), N = rgb(0x1b1d20), A = rgb(0xe0a412), G = new THREE.Group(); L.tubo([0, -0.085, 0], [0, 0.055, 0], 0.017, 0.017, A, 18, true); L.tubo([0, 0.055, 0], [0, -0.085, 0], 0.017, 0.017, A, 18, true); for (let i = 0; i < 5; i++) L.tubo([0, -0.060 + i * 0.022, 0], [0, -0.052 + i * 0.022, 0], 0.0185, 0.0185, N, 18); L.tubo([0, 0.055, 0], [0, 0.082, 0], 0.017, 0.027, N, 20); L.tubo([0, 0.082, 0], [0, 0.100, 0], 0.027, 0.027, N, 20); const m = new THREE.Mesh(L.geo(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 })); m.castShadow = true; G.add(m);
  const v = new THREE.Mesh(new THREE.CircleGeometry(0.0245, 20).rotateX(-Math.PI / 2).translate(0, 0.0985, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.6) })); G.add(v); G.matrixAutoUpdate = false; G.traverse(o => { o.frustumCulled = false; }); void por; return G;
}
// el haz: un cono de luz dorada de a a b (Vector3 del mundo). Con sol no basta con sumar luz (sobre una fachada clara no se ve): tiñe lo que tiene detrás
export function haz(THREE, r0 = 0.03, r1 = 0.40) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), U = { uK: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: `uniform vec3 uA, uB; varying float vS; varying vec3 vN, vW; void main() { vec3 d = normalize(uB - uA), x = normalize(cross(d, vec3(0.0, 0.0, 1.0))), y = cross(d, x); vS = position.y; vec3 n = x * position.x - y * position.z; vW = mix(uA, uB, vS) + n * mix(${r0.toFixed(3)}, ${r1.toFixed(3)}, vS); vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: 'uniform float uK; varying float vS; varying vec3 vN, vW; void main() { float c = abs(dot(normalize(cameraPosition - vW), normalize(vN))); gl_FragColor = vec4(mix(vec3(1.9, 1.55, 0.80), vec3(1.45, 1.05, 0.32), vS), uK * smoothstep(0.05, 0.75, c) * mix(0.72, 0.50, vS) * smoothstep(0.0, 0.015, vS)); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 48; o.visible = false; o.pon = (a, b, k) => { U.uA.value.copy(a); U.uB.value.copy(b); U.uK.value = k; o.visible = k > 0.01; }; return o;
}
