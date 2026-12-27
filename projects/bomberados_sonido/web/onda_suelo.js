// LO QUE EL SONIDO Y EL FUEGO LE HACEN AL SUELO: una función GLSL que TODO suelo (campo, terraza) llama al final con su color ya iluminado y su sitio (x, z del mundo).
//   import { OU, ONDA_GLSL } from './onda_suelo.js';  →  uniforms: { …, ...OU }  ·  pega ONDA_GLSL  ·  col = ondaSuelo(col, pos.xz);   (justo antes de <tonemapping_fragment>, en lineal)
// La firma y los uniformes NO cambian; lo de dentro es del módulo «onda». El ensamblador llama a ponOnda(S, t) en cada fotograma.
import { D, DEPOSITO } from './sitios.js';
export const OU = { oFre: { value: 0 }, oFreA: { value: 0 }, oMar: { value: 0 }, oBar: { value: -1 }, oMarA: { value: 0 }, oLuz: { value: 0 }, oNoc: { value: 0 } };
export function ponOnda(S, t) { const b = S.barrido(t); OU.oFre.value = S.frente(t); OU.oFreA.value = S.frenteA(t); OU.oBar.value = b; OU.oMar.value = S.marcas(t); OU.oMarA.value = b < 0 ? 0 : 1; OU.oLuz.value = S.luz(t); OU.oNoc.value = S.vacio(t); }
export const ONDA_GLSL = /* glsl */`
uniform float oFre, oFreA, oMar, oBar, oMarA, oLuz, oNoc;
vec3 ondaSuelo(vec3 c, vec2 p) {
  float r = length(p - vec2(${DEPOSITO.x.toFixed(1)}, ${DEPOSITO.z.toFixed(1)})), w = max(fwidth(r), 0.05);
  c += c * vec3(5.2, 2.1, 0.5) * oLuz / (1.0 + pow(r / 260.0, 2.0));                                              // el fuego alumbra el campo
  float d = oFre - r;                                                                                              // metros que hace que ha pasado
  c = mix(c, c * 0.72 + vec3(0.10, 0.085, 0.06), oFreA * smoothstep(-w - 1.0, 2.0, d) * exp(-max(d, 0.0) / 42.0) * 0.75);
  for (int i = 1; i <= 6; i++) {                                                                                   // las seis marcas
    float R = float(i) * 340.0, l = 1.0 - smoothstep(max(3.0, 1.6 * w), max(3.0, 1.6 * w) + w, abs(r - R));
    c = mix(c, vec3(0.92, 0.95, 1.0), l * oMarA * smoothstep(float(i) - 0.12, float(i) + 0.02, oMar) * 0.9);
  }
  return c * (1.0 - oNoc);
}
`;
