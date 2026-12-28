// LO YA SUBIDO, EN LA ESCALA: los peldaños y un filo en los largueros se encienden en oro desde abajo hasta las botas de cada fantasma, de tres golpes (S.oro(t), 0 … 3 pisos), como una barra de progreso que se llena. El tramo entre la 3 y la 4 se queda SIN encender: es el piso que falta.
//   makeOro(THREE, R, ctx) → { G, set(t, cam) }      Dos InstancedMesh pegadas a los peldaños y largueros de verdad (SIT.enEscala; medidas de los tramos, copiadas de TR en escala.js), un pelo más grandes. Qué instancia está encendida lo decide el sombreador: por fotograma solo cambian tres números. Se apaga con los fantasmas (S.fantasmas).
import { botaFantasma } from './novato_fantasma.js';
export async function makeOro(THREE, R, { S, SIT }) {
  const V = (...a) => new THREE.Vector3(...a), { ESCALA: ES, EJES: EJ, enEscala, sPeldano } = SIT, TB = S.TB, A2 = ES.ancho / 2;
  // [s de arriba, s de abajo, medio ancho, larguero: centro, canto y grueso] de cada tramo: igual que TR en escala.js
  const TR = [[0.02, 6.65, A2, 0, 0.052, 0.036], [5.42, 9.35, 0.318, -0.030, 0.085, 0.044], [8.32, 10.85, 0.388, -0.040, 0.110, 0.050], [9.68, 11.90, 0.462, -0.060, 0.140, 0.056]];
  // hasta qué peldaño llega cada piso: el de la bota de abajo del fantasma de esa planta (novato_fantasma.js)
  const bota = i => botaFantasma(SIT, i); let ult = 0; while (sPeldano(ult + 1) < Math.min(TR[3][1] - 0.02, EJ.L - 0.05)) ult++; const LIM = [ult + 1, bota(1), bota(2), bota(3)];
  const cuando = j => { for (let i = 1; i < 4; i++) if (j >= LIM[i]) return i - 1 + 0.03 + 0.90 * (LIM[i - 1] - j) / (LIM[i - 1] - LIM[i]); return 9; };      // j, peldaño (puede ir con decimales): con cuántos pisos se enciende
  const base = new THREE.Matrix4().makeBasis(V(...EJ.w), V(...EJ.n), V(...EJ.u)), PEL = [], LAR = [], pon = (L, s, a, b, x, y, z, on) => { const m = base.clone().setPosition(...enEscala(s, a, b)); m.scale(V(x, y, z)); L.push([m, on]); };
  for (let j = LIM[3]; j <= ult; j++) { const s = sPeldano(j), k = TR.findIndex(q => s < q[1] - 0.02); pon(PEL, s, 0, 0, 2 * (TR[k][2] - TR[k][5] / 2) - 0.006, 1, 1, cuando(j)); }
  // el filo de los largueros, a trozos de medio peldaño: por fuera en el del lado del dron, por dentro en el otro. Siempre en el tramo de fuera, que es el que se ve
  const D = 2; for (let j = LIM[3] * D; j < ult * D + D; j++) { const s = sPeldano((j + 0.5) / D); let k = 0; while (k < 3 && s > TR[k + 1][0] + 0.02) k++; const [, , w, y0, ca, e] = TR[k]; for (const g of [1, -1]) pon(LAR, s, g > 0 ? w + e / 2 + 0.006 : -(w - e / 2 - 0.004), y0, 0.006, Math.max(0.026, ca * 0.36), ES.paso / D + 0.002, cuando((j + 0.5) / D)); }
  const u = { uF: { value: 0 }, uA: { value: 0 }, uG: { value: 0 }, uL: { value: V(0, 0, 1) } }, mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aOn; uniform float uF; varying float vK, vR; varying vec3 vN; void main() { vK = smoothstep(aOn, aOn + 0.07, uF); vR = exp(-(uF - aOn) * 5.0); vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); gl_Position = vK < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }',
    fragmentShader: 'uniform float uA, uG; uniform vec3 uL; varying float vK, vR; varying vec3 vN; void main() { float l = max(0.0, dot(normalize(vN), uL)); vec3 c = vec3(1.15, 0.37, 0.010) * (0.72 + 0.65 * l) + vec3(1.6, 0.9, 0.25) * uG * vR; gl_FragColor = vec4(c, vK * uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const G = new THREE.Group(); G.name = 'oro'; G.visible = false; const cil = new THREE.CylinderGeometry(0.0222, 0.0222, 1, 10, 1, true).rotateZ(Math.PI / 2), caja = new THREE.BoxGeometry(1, 1, 1);
  for (const [L, g] of [[PEL, cil], [LAR, caja]]) { const m = new THREE.InstancedMesh(g, mat, L.length); L.forEach(([q], i) => m.setMatrixAt(i, q)); g.setAttribute('aOn', new THREE.InstancedBufferAttribute(new Float32Array(L.map(q => q[1])), 1)); m.computeBoundingSphere(); m.renderOrder = 4; m.name = 'oro'; G.add(m); }
  G.traverse(o => { o.matrixAutoUpdate = false; });
  return { G, set(t, cam) {
    const f = S.oro(t), a = t < TB.check[1] + 0.2 ? 1 : S.fantasmas(1, t); G.visible = f > 0.03 && a > 0.01; if (!G.visible) return; u.uF.value = f; u.uA.value = a; u.uG.value = 0; for (let i = 1; i < 4; i++) { const d = t - TB.check[i]; u.uG.value = Math.max(u.uG.value, d > 0 ? Math.exp(-d / 0.18) : d > -0.26 ? 1 : 0); }
    if (cam) u.uL.value.set(-0.496, 0.327, 0.804).transformDirection(cam.matrixWorldInverse);
  } };
}
