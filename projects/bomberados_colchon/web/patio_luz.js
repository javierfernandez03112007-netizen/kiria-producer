// LUZ BARATA para lo mate del patio (patio.js): en vez de consultar el mapa de entorno en cada punto (lo más caro en esta máquina), la luz del cielo va en 9 números (armónicos de la MISMA foto HDRI que usa luz.js)
// y las sombras de lo grande y lejano (salas, camión, nave, torre), que no caben en el mapa de sombras del montaje, salen de cuatro cajas por las que se tira un rayo al sol: así no se cortan al cambiar el tamaño del mapa.
//   const L = luzDe(THREE, E, SIT, cajas);  L.viste(material Lambert, { clave, color, nor, amb, fin, uni, sombras })   (trozos de GLSL: diffuseColor, normal del mundo nW, ambiente amb, y al final outgoingLight; vMun = punto del mundo)
import { ROT, CIE } from './luz.js';
export function luzDe(THREE, E, cajas) {
  const { data, width: W, height: H } = E.hdr.image, T = 2 * Math.PI, sh = Array.from({ length: 9 }, () => new THREE.Vector3()), b = new Array(9), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), p = 8;
  for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (T / W * p) * (Math.PI / H * p) * Math.cos(th) * CIE; for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * T, i = (y * W + x) * 4; d.set(Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)).applyAxisAngle(Y, ROT); THREE.SphericalHarmonics3.getBasisAt(d, b); for (let q = 0; q < 9; q++) { const w = b[q] * dO; sh[q].x += data[i] * w; sh[q].y += data[i + 1] * w; sh[q].z += data[i + 2] * w; } } }
  const U = { uCie: { value: sh }, uSolD: { value: E.dir.clone() } }, g = v => v.toFixed(3), N = cajas.length;
  const PARS = `uniform vec3 uCie[9], uSolD; varying vec3 vMun, vNor;
    float solCajas(vec3 p) { float s = 1.0; vec3 i = 1.0 / uSolD;
      ${cajas.map(([a, c]) => `{ vec3 a = (vec3(${a.map(g)}) - p) * i, b = (vec3(${c.map(g)}) - p) * i, u = min(a, b), v = max(a, b); float n = max(u.x, max(u.y, u.z)), f = min(v.x, min(v.y, v.z)); if (f > 0.02) s *= 1.0 - smoothstep(0.0, 0.02 + 0.022 * max(n, 0.0), f - max(n, 0.0)); }`).join('\n')}
      return s; }`;
  const LUCES = THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_SPOT_LIGHTS > 0/g, '0 > 1');              // el foco de obra no sale de su sala
  const viste = (m, o = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.uni || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMun, vNor; ${o.vpars || ''}`).replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
        #endif
        vMun = (modelMatrix * w).xyz; vNor = mat3(modelMatrix) * n; ${o.vert || ''} }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS} ${o.pars || ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 nW = normalize(vNor) * (gl_FrontFacing ? 1.0 : -1.0); float amb = 1.0; ${o.color || ''}`)
        .replace('#include <normal_fragment_maps>', `${o.nor || ''} normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);`)
        .replace('#include <lights_fragment_begin>', LUCES + `\n irradiance += shGetIrradianceAt(nW, uCie) * amb; ${o.sombras === false ? '' : 'reflectedLight.directDiffuse *= solCajas(vMun);'}`)
        .replace('#include <opaque_fragment>', `${o.fin || ''}\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'patio_' + (o.clave || ''); return m; };
  return { viste, U, PARS, sh };
}
