// Músculos del vídeo de la sentadilla: se dibujan EN LA PIEL con el sombreador, a partir de la posición de reposo de cada punto (aRest),
// así se doblan con el cuerpo sin coste y los bordes salen nítidos aunque la malla sea gruesa.
//   · glúteo mayor, cuádriceps (recto femoral, vasto lateral y vasto medial), aductores, erectores lumbares y recto abdominal:
//     cada uno es un contorno (polígono con distancia con signo) en su «carta» (vista de atrás para el glúteo, cilindro alrededor del
//     fémur para el muslo), con sus fibras en la dirección real (estrías finas en relieve), surcos entre vientres y el tendón en blanco,
//   · al encenderse la piel se abre como una ventana desde el centro del músculo (con el corte: tela, piel, grasa amarilla y fascia),
//   · bóxer de compresión oscuro que se vuelve transparente donde se enciende un músculo («rayos X»).
// Coordenadas de reposo del atleta (MakeHuman, 1,80 m): x = su izquierda, y arriba, z hacia delante; el lado derecho se pinta en espejo.
// Anatomía (orígenes, inserciones y dirección de las fibras): Gray's Anatomy, 42.ª ed., y Netter, Atlas de anatomía humana, láminas del muslo y la cadera.
import * as THREE from 'three';

export const COLORES = {
  rojo: new THREE.Color(0.62, 0.045, 0.04),        // el músculo protagonista
  naranja: new THREE.Color(0.86, 0.3, 0.2),        // los secundarios (músculo más pálido)
  ambar: new THREE.Color(1.0, 0.6, 0.06),          // aviso (espalda baja)
};

// ---- contornos (metros en su carta) ----
const R0 = 0.085, LM = 0.443;                       // radio nominal y largo del muslo para la carta (θ·R0, (1−t)·LM)
const mus = (th, t) => [th * Math.PI / 180 * R0, (1 - t) * LM];
const POL = {
  glu: [[0.004, 0.862], [0.05, 0.838], [0.105, 0.815], [0.148, 0.80], [0.168, 0.815], [0.176, 0.88], [0.174, 0.945], [0.163, 0.985],
        [0.128, 1.015], [0.08, 1.045], [0.035, 1.07], [0.012, 1.05], [0.004, 1.0]],
  cua: [[108, 0.2], [111, 0.45], [110, 0.65], [104, 0.84], [72, 0.9], [32, 0.935], [16, 0.985], [-14, 0.985], [-34, 0.968], [-57, 0.935],
        [-72, 0.865], [-71, 0.75], [-60, 0.52], [-48, 0.3], [-38, 0.14], [-12, 0.075], [12, 0.07], [42, 0.105], [80, 0.15]].map(([a, b]) => mus(a, b)),
  adu: [[-62, 0.02], [-100, -0.005], [-128, 0.03], [-138, 0.18], [-136, 0.42], [-126, 0.62], [-112, 0.75], [-100, 0.68], [-88, 0.52],
        [-78, 0.34], [-66, 0.15]].map(([a, b]) => mus(a, b)),
  lum: [[-0.01, 0.99], [0.045, 0.985], [0.07, 1.03], [0.078, 1.12], [0.073, 1.22], [0.062, 1.31], [0.035, 1.335], [0.016, 1.31], [0.012, 1.15], [0.012, 1.02]],
  abd: [[-0.01, 0.925], [0.032, 0.925], [0.052, 0.975], [0.068, 1.07], [0.079, 1.19], [0.084, 1.29], [0.06, 1.33], [-0.01, 1.33]],
};
function poligono(nombre, pts) {
  const n = pts.length, arr = pts.map(([x, y]) => `vec2(${x.toFixed(5)}, ${y.toFixed(5)})`).join(', ');
  return `
float sd_${nombre}(vec2 p) {
  vec2 v[${n}] = vec2[${n}](${arr});
  float d = dot(p - v[0], p - v[0]); float s = 1.; int j = ${n - 1};
  for (int i = 0; i < ${n}; i++) {
    vec2 e = v[j] - v[i], w = p - v[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s *= -1.;
    j = i;
  }
  return s * sqrt(d);
}`;
}

// uMus: encendido (0–1) de glúteo, cuádriceps, aductores, lumbar · uMus2: abdomen, (libre), (libre), opacidad del bóxer
export function materialAnatomia(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.piel ?? 0xd3a48a, roughness: 0.52, metalness: 0, sheen: 0.35, sheenRoughness: 0.45,
    sheenColor: new THREE.Color(1.0, 0.74, 0.68), clearcoat: 1, clearcoatRoughness: 0.25, specularIntensity: 0.6 });
  const U = {
    uMus: { value: new THREE.Vector4(0, 0, 0, 0) }, uMus2: { value: new THREE.Vector4(0, 0, 0, 1) },
    uCol0: { value: COLORES.rojo.clone() }, uCol1: { value: COLORES.naranja.clone() }, uCol2: { value: COLORES.naranja.clone() }, uCol3: { value: COLORES.ambar.clone() },
    uColAbs: { value: COLORES.naranja.clone() },
    uCad: { value: new THREE.Vector3(0.112, 0.96, -0.002) }, uRod: { value: new THREE.Vector3(0.154, 0.52, 0.032) },
    uRopa: { value: new THREE.Color(0.1, 0.105, 0.112) },
  };
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aRest;\nattribute vec3 aZona;\nvarying vec3 vRest;\nvarying vec3 vZona;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = aRest; vZona = aZona;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        Anat A = anatomia(vRest, diffuseColor.rgb);
        diffuseColor.rgb = A.color;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, A.rugosidad, A.peso);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = relieve(-vViewPosition, normal, A.altura, faceDirection);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat = A.capa;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += A.brillo;`);
  };
  m.customProgramCacheKey = () => 'anatomia-v4';
  return m;
}

const GLSL = /* glsl */`
varying vec3 vRest;
varying vec3 vZona;
uniform vec4 uMus, uMus2;
uniform vec3 uCol0, uCol1, uCol2, uCol3, uColAbs, uCad, uRod, uRopa;
struct Anat { vec3 color; float rugosidad; float peso; float altura; vec3 brillo; float capa; };
float ss(float a, float b, float x) { return smoothstep(a, b, x); }
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float segmento(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
${Object.entries(POL).map(([k, v]) => poligono(k, v)).join('\n')}
// fibras: estrías finas (≈ 3,5 mm) casi rectas, agrupadas en fascículos; se apagan solas cuando quedan más finas que un píxel
float fibras(float u, float v) {
  float w = u / 0.0035 + 0.22 * ruido(vec2(u * 55., v * 7.));
  float s = 0.5 + 0.5 * cos(6.2832 * w);
  s = sqrt(s);
  float g = ruido(vec2(floor(u / 0.016) * 7.31, v * 5.));
  float aa = 1. - ss(0.35, 0.9, fwidth(u) / 0.0035);
  return mix(0.62, s * (0.82 + 0.18 * g), aa);
}
// carta del muslo: x = θ·R0 (θ = 0 delante, + hacia fuera), y = (1 − t)·L (t = 0 cadera … 1 rodilla); z = distancia al eje
vec3 cartaMuslo(vec3 p) {
  vec3 ax = uRod - uCad; float L = length(ax); ax /= L;
  vec3 d = p - uCad; float a = dot(d, ax);
  vec3 rr = d - ax * a;
  vec3 fr = normalize(vec3(0., 0., 1.) - ax * ax.z), la = normalize(cross(fr, ax));
  return vec3(atan(dot(rr, la), dot(rr, fr)) * ${R0}, (1. - a / L) * ${LM}, length(rr));
}
vec3 relieve(vec3 pos, vec3 n, float h, float fd) {
  vec3 dpx = dFdx(pos), dpy = dFdy(pos);
  float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1) * fd;
  vec3 g = sign(det) * (dhx * r1 + dhy * r2);
  return normalize(abs(det) * n - g);
}
// ventana en la piel: se abre desde el centro del músculo hacia su contorno (sd < 0 dentro, k = 0 cerrada … 1 abierta);
// devuelve la distancia con signo del borde de la ventana tal como está ahora
float ventana(float sd, float k) {
  float frente = mix(-0.16, 0.003, k);
  return max(sd, -(-sd + frente)) + (1. - ss(0., 0.02, k)) * 0.2;
}
Anat anatomia(vec3 p0, vec3 base) {
  Anat A; A.color = base; A.rugosidad = 0.55; A.peso = 0.; A.altura = 0.; A.brillo = vec3(0.); A.capa = 0.;
  vec3 p = vec3(abs(p0.x), p0.y, p0.z);
  bool cabeza = vZona.x > 0.5, brazo = vZona.y > 0.5;
  // ---------------- piel: un poco de variación (más rosada en rodillas, codos y nudillos) y poros finos
  float pn = ruido(p.xy * 900. + p.z * 300.) * 0.5 + ruido(p.zy * 2300.) * 0.5;
  vec3 piel = base * (0.96 + 0.07 * ruido(p.xy * 40. + p.z * 13.));
  float rodilla = (1. - ss(0.02, 0.06, length(vec2(p.y - 0.5, p.z - 0.09)))) * (1. - ss(0.05, 0.1, abs(p.x - 0.155)));
  piel = mix(piel, piel * vec3(1.06, 0.88, 0.85), rodilla * 0.6);
  A.color = piel; A.altura = 0.00012 * pn;
  // ---------------- pelo rapado y cejas
  if (cabeza) {
    float hl = mix(1.635, 1.70, ss(-0.01, 0.04, p.z)); hl = mix(hl, 1.745 - 0.02 * ss(0.03, 0.07, p.x), ss(0.085, 0.12, p.z));
    float oreja = ss(0.07, 0.08, p.x) * (1. - ss(1.695, 1.705, p.y)) * ss(1.64, 1.65, p.y);
    float pelo = ss(hl - 0.004, hl + 0.004, p.y + 0.004 * ruido(p.xz * 300.)) * (1. - oreja);
    vec3 cPelo = vec3(0.055, 0.04, 0.032) * (0.75 + 0.5 * ruido(vec2(atan(p.x, p.z) * 400., p.y * 900.)));
    A.color = mix(A.color, mix(piel, cPelo, 0.88), pelo); A.rugosidad = mix(A.rugosidad, 0.75, pelo); A.peso = max(A.peso, pelo);
    float yc = 1.7085 + 0.0055 * sin(3.1416 * clamp((p.x - 0.012) / 0.047, 0., 1.)) - 0.002 * ss(0.03, 0.06, p.x);
    float ceja = (1. - ss(0.0022, 0.0034, abs(p.y - yc))) * ss(0.009, 0.014, p.x) * (1. - ss(0.054, 0.06, p.x)) * ss(0.125, 0.135, p.z);
    ceja *= 0.6 + 0.4 * ruido(vec2(p.x * 2500., p.y * 600.));
    A.color = mix(A.color, vec3(0.05, 0.035, 0.028), ceja * 0.85);
  }
  if (vZona.z > 0.5) {                                 // ojos: blanco, iris castaño y pupila
    float d = length(vec2(p.x - 0.032, p.y - 1.6885)), frente = ss(0.142, 0.146, p.z);
    vec3 ojo = mix(vec3(0.86, 0.84, 0.8), vec3(0.28, 0.16, 0.08) * (0.7 + 0.5 * ruido(vec2(atan(p.y - 1.6885, p.x - 0.032) * 6., d * 900.))), (1. - ss(0.0052, 0.006, d)) * frente);
    ojo = mix(ojo, vec3(0.02), (1. - ss(0.0021, 0.0027, d)) * frente);
    A.color = ojo; A.rugosidad = 0.12; A.peso = 1.; A.capa = 1.; A.altura = 0.;
    return A;
  }
  if (brazo || cabeza) return A;
  vec3 cm = cartaMuslo(p); vec2 C = cm.xy; float t = 1. - C.y / ${LM}, th = degrees(C.x / ${R0}), r = cm.z;
  float enPierna = 1. - ss(0.13, 0.15, r);
  float bolsa = (1. - ss(0.04, 0.055, p.x)) * ss(0.0, 0.02, p.z) * ss(0.80, 0.82, p.y) * (1. - ss(0.95, 0.97, p.y));
  // ---------------- bóxer de compresión
  float topeY = mix(0.992, 1.018, 1. - ss(-0.06, 0.02, p.z));
  float ropa = (1. - ss(topeY - 0.002, topeY + 0.002, p.y)) * (1. - ss(0.437, 0.443, t)) * ss(0.62, 0.66, p.y) * (1. - ss(0.19, 0.21, r));
  float cinturilla = ss(topeY - 0.037, topeY - 0.034, p.y);
  float dobladillo = ss(0.424, 0.427, t);
  vec3 cRopa = uRopa * (1. - 0.4 * cinturilla + 0.22 * dobladillo);
  cRopa *= 0.94 + 0.06 * ruido(vec2(atan(p.x, p.z) * 160., p.y * 480.));
  float costura = (1. - ss(0.0, 0.0014, abs(p0.x))) * (1. - ss(-0.04, 0.0, p.z)) * (1. - cinturilla);
  cRopa *= 1. - 0.35 * costura;
  float opRopa = ropa * uMus2.w;
  A.color = mix(A.color, cRopa, opRopa);
  A.rugosidad = mix(A.rugosidad, 0.8, opRopa); A.peso = max(A.peso, opRopa); A.altura *= 1. - opRopa;
  // ---------------- distancias con signo de cada músculo (m; < 0 dentro)
  float zAtras = 1. - ss(-0.022, 0.008, p.z);
  float dGlu = sd_glu(p.xy) + (1. - zAtras) * 0.3;
  float dCua = enPierna > 0.01 ? sd_cua(C) + (1. - enPierna) * 0.3 + bolsa * 0.3 : 1.;
  float dAdu = enPierna > 0.01 ? sd_adu(C) + (1. - enPierna) * 0.3 + bolsa * 0.3 : 1.;
  float dLum = sd_lum(p.xy) + ss(-0.065, -0.03, p.z) * 0.3;
  float dAbd = sd_abd(p.xy) + (1. - ss(0.02, 0.06, p.z)) * 0.3 + bolsa * 0.3;
  float w0 = ventana(dGlu, uMus.x), w1 = ventana(dCua, uMus.y), w2 = ventana(dAdu, uMus.z), w3 = ventana(dLum, uMus.w), w4 = ventana(dAbd, uMus2.x);
  float wMin = min(min(min(w0, w1), min(w2, w3)), w4);
  if (wMin < 0.002) {
    vec3 col; float u, v, sd, sur = 0., ten = 0.;
    if (wMin == w0) {           // glúteo mayor: del sacro hacia abajo y afuera
      vec2 fd = normalize(vec2(0.145, -0.25));
      col = uCol0; u = dot(p.xy, vec2(-fd.y, fd.x)); v = dot(p.xy, fd); sd = dGlu;
    } else if (wMin == w1) {    // cuádriceps: recto femoral bipenniforme en medio, vastos oblicuos a los lados
      col = uCol1; sd = dCua; v = C.y;
      float xc = radians(2.) * ${R0};
      if (th > 22.) u = C.x + 0.16 * C.y; else if (th < -20.) u = C.x - 0.3 * C.y; else u = abs(C.x - xc) + 0.32 * C.y;
      sur = max(1. - ss(0.0, 0.003, segmento(C, vec2(radians(22.) * ${R0}, 0.8 * ${LM}), vec2(radians(18.) * ${R0}, 0.16 * ${LM}))),
                1. - ss(0.0, 0.003, segmento(C, vec2(radians(-18.) * ${R0}, 0.7 * ${LM}), vec2(radians(-30.) * ${R0}, 0.13 * ${LM}))));
      ten = 0.;   // (el tendón del cuádriceps parecía una pegatina blanca)
    } else if (wMin == w2) {    // aductores: del pubis hacia abajo y hacia atrás (línea áspera del fémur)
      col = uCol2; sd = dAdu; u = dot(C, vec2(0.931, -0.364)); v = dot(C, vec2(-0.364, -0.931));
    } else if (wMin == w3) {    // erectores lumbares: verticales
      col = uCol3; sd = dLum; u = p.x; v = p.y;
    } else {                    // recto del abdomen: línea alba y tres intersecciones tendinosas
      col = uColAbs; sd = dAbd; u = p.x; v = p.y;
      float inter = 0.; for (int k = 0; k < 3; k++) { float yk = 1.115 + 0.073 * float(k) + 0.006 * sin(p.x * 90.); inter = max(inter, 1. - ss(0.0015, 0.005, abs(p.y - yk))); }
      sur = max(1. - ss(0.0015, 0.0045, p.x), inter);
    }
    // el corte: desde el borde de la ventana hacia dentro, tela (si hay bóxer), piel, grasa amarilla y la fascia; luego el músculo
    float e = -wMin;                                     // profundidad dentro de la ventana
    float tela = opRopa > 0.5 ? 0.0011 : 0.;
    float f = fibras(u, v * 3.);
    vec3 cM = col * (0.7 + 0.42 * f) * (1. - 0.5 * sur);
    cM = mix(cM, vec3(0.9, 0.82, 0.76) * (0.9 + 0.1 * f), ten * 0.7);
    float grasaN = ruido(p.xy * 1400. + p.z * 700.);
    vec3 cGrasa = vec3(0.98, 0.79, 0.33) * (0.85 + 0.2 * grasaN);
    vec3 cDermis = vec3(0.94, 0.74, 0.66);
    float b1 = tela, b2 = b1 + 0.0009, b3 = b2 + 0.0022, b4 = b3 + 0.0005;
    cM *= 0.62 + 0.38 * ss(b4, b4 + 0.007, e);          // el músculo está hundido: junto a la pared del corte le llega menos luz
    vec3 cCorte = cM;
    cCorte = mix(cCorte, vec3(0.86, 0.84, 0.8), (1. - ss(b4 - 0.0004, b4 + 0.0004, e)));   // fascia (blanca)
    cCorte = mix(cCorte, cGrasa, 1. - ss(b3 - 0.0004, b3 + 0.0004, e));
    cCorte = mix(cCorte, cDermis, 1. - ss(b2 - 0.0003, b2 + 0.0003, e));
    cCorte = mix(cCorte, uRopa * 0.8, (1. - ss(b1 - 0.0003, b1 + 0.0003, e)) * step(0.0001, tela));
    float dentro = ss(-0.0004, 0.0004, e);
    float musculo = ss(b4, b4 + 0.001, e);
    A.color = mix(A.color, cCorte, dentro);
    A.rugosidad = mix(A.rugosidad, mix(0.5, 0.36 + 0.16 * (1. - f), musculo), dentro); A.peso = max(A.peso, dentro);
    float cupula = ss(0.0, 0.016, -sd);
    // relieve: la ventana se hunde un poco (el corte tiene escalón) y el músculo se abomba con sus fibras
    A.altura = mix(A.altura, -0.0035 * ss(0., b4 + 0.002, e) + musculo * (0.0022 * cupula + 0.0005 * f - 0.0018 * sur), dentro);
    A.capa = 0.6 * musculo;
    A.brillo = col * 0.06 * musculo * (1. - ten);
  }
  return A;
}
`;
