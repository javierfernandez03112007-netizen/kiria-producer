// LO QUE EL SONIDO Y EL FUEGO LE HACEN AL SUELO: una función GLSL que TODO suelo (campo, terraza) llama al final con su color ya iluminado y su sitio (x, z del mundo).
//   import { OU, ONDA_GLSL } from './onda_suelo.js';  →  uniforms: { …, ...OU }  ·  pega ONDA_GLSL  ·  col = ondaSuelo(col, pos.xz);   (justo antes de <tonemapping_fragment>, en lineal)
// La firma y los uniformes NO cambian; lo de dentro es del módulo «onda». El ensamblador llama a ponOnda(S, t) en cada fotograma. Los uniformes se comparten por referencia: no clonarlos.
//   oFre: radio del frente (m) · oFreA: cuánto se ve · oMar: cuántas marcas hay · oBar: por qué marca va la onda de luz · oMarA: 1 si hay marcas · oLuz: fuego · oNoc: vacío
//   oEnc[i]: destello de la marca i + 1 recién encendida (1 → 0) · oBarA: cuánto se ve la onda de luz
import { D, DEPOSITO } from './sitios.js';
export const OU = { oFre: { value: 0 }, oFreA: { value: 0 }, oMar: { value: 0 }, oBar: { value: -1 }, oMarA: { value: 0 }, oLuz: { value: 0 }, oNoc: { value: 0 }, oEnc: { value: [0, 0, 0, 0, 0, 0] }, oBarA: { value: 0 } };
export function ponOnda(S, t) {
  const b = S.barrido(t), e = S.edad(t), { barre: b0, barre2: b1, reb1, fin1 } = S.TB, sm = (a, c, x) => { const k = Math.min(1, Math.max(0, (x - a) / (c - a))); return k * k * (3 - 2 * k); };
  OU.oFre.value = S.frente(t); OU.oFreA.value = S.frenteA(t); OU.oBar.value = b; OU.oMar.value = S.marcas(t); OU.oMarA.value = b < 0 ? 0 : 1; OU.oNoc.value = S.vacio(t);
  OU.oLuz.value = S.luz(t) * (1 + 0.05 * Math.sin(e * 41) + 0.04 * Math.sin(e * 67 + 1.3) + 0.03 * Math.sin(e * 103 + 4));                                  // la llama parpadea (con la edad de la explosión: también hacia atrás)
  for (let i = 0; i < 6; i++) { const q = b0 + (b1 - b0) * (i + 1) / 6; OU.oEnc.value[i] = b < 0 || t < q ? 0 : Math.exp(-(t - q) / 0.16); }
  OU.oBarA.value = b < 0 ? 0 : 1 - sm(b1, b1 + 0.14, t) + 0.6 * sm(reb1, reb1 + 0.1, t) * (1 - sm(fin1 - 0.1, fin1, t));
}
export const ONDA_GLSL = /* glsl */`
uniform float oFre, oFreA, oMar, oBar, oMarA, oLuz, oNoc, oBarA, oEnc[6];
float ondaH(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float ondaN(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(ondaH(i), ondaH(i + vec2(1.0, 0.0)), f.x), mix(ondaH(i + vec2(0.0, 1.0)), ondaH(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 ondaSuelo(vec3 c, vec2 p) {
  vec2 q = p - vec2(${DEPOSITO.x.toFixed(1)}, ${DEPOSITO.z.toFixed(1)});
  float r = length(q), w = max(fwidth(r), 0.02);
  float fu = r / 240.0; c += c * vec3(5.0, 1.75, 0.34) * oLuz / pow(1.0 + fu * fu, 1.15);                          // el fuego alumbra el campo
  float d0 = oFre - r;                                                                                             // metros que hace que ha pasado
  if (oFreA > 0.003 && d0 > -30.0 - 2.0 * w && d0 < 330.0) {                                                          // EL SONIDO PASA: los cultivos se tumban, brillan y se levantan
    float ale = 1.0 - smoothstep(1500.0, 2010.0, oFre), roto = ondaN(vec2(p.y / 41.0 + 3.0, oFre / 380.0)), roto2 = ondaN(vec2(p.y / 13.0 + 21.0, oFre / 150.0));                  // el borde va roto: ni recto ni de una pieza
    float d = d0 + (roto - 0.62) * mix(9.0, 62.0, ale) + (roto2 - 0.5) * mix(4.0, 22.0, ale);                                                                                              // metros que hace que ha pasado
    float A = oFreA * (1.0 - smoothstep(400.0, 700.0, oFre) * smoothstep(-0.2, 0.25, q.x / max(r, 1.0))) * (1.0 - 0.6 * smoothstep(1940.0, 2025.0, r));          // por el lado de allá, cuando ya es grande, no se pinta; y en la terraza, a medias
    float pasa = smoothstep(-0.7 * w - 0.3 - 9.0 * ale, 0.7 * w + 0.3 + 16.0 * ale, d), dp = max(d, 0.0);
    float s = p.y;
    float ra = ondaN(vec2(s / 17.0, dp / 34.0 + oFre / 210.0)) * 0.65 + ondaN(vec2(s / 6.0 + 9.0, dp / 15.0 + oFre / 90.0)) * 0.35;                     // rachas alargadas que corren con el frente
    float tum = pasa * exp(-dp / 46.0) * (0.55 + 0.75 * ra);                                                       // cuánto están tumbados
    float se = pasa * exp(-dp / 60.0) * cos((dp + 9.0 * ra) * 0.42) * (1.0 - smoothstep(2.0, 7.0, w));             // ondas secundarias (se quitan donde no caben en un píxel)
    float f1 = (d - 2.5) / max(2.2, 1.1 * w), f2 = (d + 1.6) / max(1.8, 0.9 * w), fino = exp(-f1 * f1), ant = exp(-f2 * f2) * smoothstep(0.35, 0.75, roto2) * 0.6; ant *= 1.0 - 0.8 * ale; fino *= mix(0.45, 0.12, ale) * smoothstep(0.30, 0.70, roto) * smoothstep(0.25, 0.6, roto2);                                    // el borde de ataque: una raya clara y, justo delante, una oscura
    float lum = dot(c, vec3(0.30, 0.59, 0.11));
    vec3 tumb = mix(c, vec3(lum) * vec3(1.18, 1.10, 0.86), 0.45) * 1.55 + vec3(0.030, 0.026, 0.017);               // la mies tumbada enseña el tallo: más clara y plateada
    c = mix(c, tumb, clamp(tum, 0.0, 1.0) * A);
    c *= 1.0 + A * (0.17 * se - 0.50 * ant);
    c += A * fino * (0.25 * c + vec3(0.10, 0.088, 0.066)) * (0.6 + 0.8 * ra);
    c = mix(c, vec3(lum) * 0.75 + vec3(0.085, 0.070, 0.048), A * pasa * 0.22 * (1.0 - smoothstep(120.0, 330.0, d)));                                 // y queda un velo de polvo
  }
  if (oMarA > 0.001) {                                                                                             // LAS SEIS MARCAS: una cada 340 m, con centro en el depósito
    float n = r / 340.0, k = floor(n), oc = 1.0 - smoothstep(oMar * 340.0 - 6.0 - w, oMar * 340.0 + w, r);
    c = mix(c, c * 0.80, oc * 0.55 * step(n, 6.05));                                                               // lo medido, un punto más hondo: las marcas saltan más
    c = mix(c, c * 1.20 + vec3(0.055, 0.062, 0.070), oc * step(n, 6.0) * mod(k, 2.0) * 0.85);                      // escalones alternos
    for (int i = 0; i < 6; i++) {
      float R = float(i + 1) * 340.0, a = smoothstep(float(i) + 0.90, float(i) + 0.995, oMar), e = oEnc[i], x = abs(r - R);
      float h = clamp(4.4 * w, 1.5, 26.0) * (1.0 + 0.6 * e), l = 1.0 - smoothstep(h - 0.75 * w, h + 0.75 * w, x);
      float bo = 1.0 - smoothstep(h + 0.6 * w, h + 2.6 * w + 2.0, x);
      c = mix(c, c * 0.62, bo * a * 0.6 * (1.0 - e));                                                                          // un filo oscuro alrededor, para que recorte
      c = mix(c, vec3(1.45, 1.50, 1.56) * (1.0 + 1.6 * e), l * a);
      c += vec3(0.30, 0.34, 0.40) * e * a * exp(-x / (26.0 + 5.0 * w));
    }
    float x = r - oBar * 340.0, g = clamp(2.6 * w, 1.0, 16.0);                                                             // LA ONDA DE LUZ que las va encendiendo
    c += oBarA * (vec3(1.5, 1.6, 1.7) * (1.0 - smoothstep(g - 0.7 * w, g + 0.7 * w, abs(x))) + vec3(0.26, 0.30, 0.36) * exp(-max(-x, 0.0) / 55.0) * (1.0 - smoothstep(-w, w, x)));
  }
  return c * (1.0 - oNoc);
}
`;
