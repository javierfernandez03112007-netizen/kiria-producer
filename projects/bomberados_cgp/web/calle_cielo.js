// EL CIELO para lo mate de la calle (calle.js y acera.js): en vez de consultar el mapa de entorno (lo más caro de cada punto en esta máquina), la luz del cielo va en 9 números (armónicos de la misma foto que usa luz.js)
// y el reflejo rasante del suelo sale de la foto encogida a 128 × 64 (una consulta). También pinta la luz de las farolas de la placita (no son luces de three).
//   const C = cieloDe(THREE, E);  C.viste(material Lambert, { clave, antes(s), color: 'glsl…', final: 'glsl…', mueve })      en el sombreador: vMun (mundo), vNor (normal del mundo), cieRef(r) (cielo borroso en la dirección r), cieTapa(p, r) (0–1: la dirección r da en una casa)
import { LUZ } from './luz.js';
import { CASA, PLACITA } from './sitios.js';
export const FAROLAS = [];                                                                       // [x, y, z, intensidad]: las apunta calle.js; como mucho 3
const NF = 3, uFar = { value: null };
export function cieloDe(THREE, E) {
  if (E.calleCielo) return E.calleCielo;
  const { data, width: W, height: H } = E.hdr.image, rot = E.rot ?? 0, k = (E.cielo ?? 0.234) * (1 - LUZ.dosel * 0.55), c1 = Math.cos(rot), s1 = Math.sin(rot), T = 2 * Math.PI, sh = Array.from({ length: 9 }, () => new THREE.Vector3()), b = new Array(9), d = new THREE.Vector3(), p = 8;
  for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (T / W * p) * (Math.PI / H * p) * Math.cos(th) * k; for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * T, i = (y * W + x) * 4, a = Math.cos(th) * Math.cos(ph), e = Math.cos(th) * Math.sin(ph); d.set(a * c1 + e * s1, Math.sin(th), -a * s1 + e * c1); THREE.SphericalHarmonics3.getBasisAt(d, b); for (let q = 0; q < 9; q++) { const w = b[q] * dO; sh[q].x += data[i] * w; sh[q].y += data[i + 1] * w; sh[q].z += data[i + 2] * w; } } }
  // la foto, encogida (ya con su fuerza): fila 0 abajo
  const w = 128, h = 64, D = new Float32Array(w * h * 4), px = W / w, py = H / h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = [0, 0, 0]; let n = 0; for (let j = -0.5; j < 1.5; j += 0.25) for (let i = -0.5; i < 1.5; i += 0.25) { const X = ((Math.floor((x + i) * px) % W) + W) % W, Y = Math.min(H - 1, Math.max(0, Math.floor((h - 1 - y + j) * py))), q = (Y * W + X) * 4; for (let c = 0; c < 3; c++) o[c] += data[q + c]; n++; } for (let c = 0; c < 3; c++) D[(y * w + x) * 4 + c] = o[c] / n * k; D[(y * w + x) * 4 + 3] = 1; }
  const tRef = new THREE.DataTexture(Uint16Array.from(D, v => THREE.DataUtils.toHalfFloat(Math.min(v, 60000))), w, h, THREE.RGBAFormat, THREE.HalfFloatType); tRef.wrapS = THREE.RepeatWrapping; tRef.minFilter = tRef.magFilter = THREE.LinearFilter; tRef.needsUpdate = true;
  uFar.value = Array.from({ length: NF }, () => new THREE.Vector4());
  const U = { uCie: { value: sh }, tRef: { value: tRef }, uRot: { value: new THREE.Vector2(Math.cos(-rot), Math.sin(-rot)) }, uFar, uT: { value: 0 } };
  const PARS = `
    uniform vec3 uCie[9]; uniform sampler2D tRef; uniform vec2 uRot; uniform vec4 uFar[${NF}]; varying vec3 vMun; varying vec3 vNor;
    vec3 cieRef(vec3 r) { vec3 q = vec3(r.x * uRot.x + r.z * uRot.y, r.y, -r.x * uRot.y + r.z * uRot.x); return textureLod(tRef, vec2(atan(q.z, q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0).rgb; }
    float cieTapa(vec3 p, vec3 r) { if (r.z > -0.02) return 0.0; float k = (${CASA.z.toFixed(2)} - p.z) / r.z; if (k < 0.0) return 0.0; vec2 h = p.xy + r.xy * k; float s = 0.25 + 0.05 * k; return smoothstep(${PLACITA.x1.toFixed(2)} - s, ${PLACITA.x1.toFixed(2)} + s, abs(h.x)) * (1.0 - smoothstep(14.5, 18.0, h.y)) * (1.0 - smoothstep(15.0, 16.5, abs(h.x))); }
    vec3 cieFar(vec3 n) { vec3 s = vec3(0.0); for (int i = 0; i < ${NF}; i++) if (uFar[i].w > 0.0) { vec3 d = uFar[i].xyz - vMun; float l2 = dot(d, d); if (l2 < 260.0) { d *= inversesqrt(l2); s += uFar[i].w * (0.12 + 0.88 * max(0.0, dot(n, d))) * smoothstep(-0.05, 0.75, d.y) / (l2 + 0.6); } } return s * vec3(1.0, 0.68, 0.38); }`;
  // o.color: después del color del mapa (cambia diffuseColor y puede declarar cosas) · o.nor: cambia la normal del mundo nM · o.luz: después de las luces (puede tocar reflectedLight / totalEmissiveRadiance)
  const viste = (m, o = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.uni || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMun; varying vec3 vNor; uniform float uT; ${o.vpars || ''}`).replace('#include <project_vertex>', `
      vec4 wC = vec4(transformed, 1.0); vec3 nC = objectNormal;
      #ifdef USE_INSTANCING
        wC = instanceMatrix * wC; nC = mat3(instanceMatrix) * nC;
      #endif
      wC = modelMatrix * wC; nC = normalize(mat3(modelMatrix) * nC); ${o.vert || ''}
      vMun = wC.xyz; vNor = nC; vec4 mvPosition = viewMatrix * wC; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${o.pars || ''}`).replace('#include <map_fragment>', o.mapa || '#include <map_fragment>').replace('#include <color_fragment>', `#include <color_fragment>\n vec3 nM = normalize(vNor) * (gl_FrontFacing || ${o.dos ? 'false' : 'true'} ? 1.0 : -1.0); ${o.color || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${o.nor || ''} normal = normalize((viewMatrix * vec4(nM, 0.0)).xyz);`)
      .replace('#include <lights_fragment_maps>', `irradiance += max(vec3(0.0), shGetIrradianceAt(nM, uCie)) ${o.oc ? '* oc' : ''}; irradiance += cieFar(nM);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n ${o.luz || ''}`);
    }; m.customProgramCacheKey = () => 'calleC' + (o.clave || ''); return m; };
  return (E.calleCielo = { viste, U, sh, uFar, NF });
}
