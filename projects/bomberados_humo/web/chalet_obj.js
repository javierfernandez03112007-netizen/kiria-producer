// CHALET QUE ARDE para «¿Y si dentro está tu perro?» (Bomberados). three.js r170; unidades en METROS; nada al azar (solo t).
// Urbanización de chalets en España, de día. Pone TODO el escenario: la foto HDRI y el sol (como barranco_obj.js); el chalet
// de dos plantas (revoco crema, zócalo de piedra, tejado a cuatro aguas de teja árabe con caballetes y tejas de alero, alero,
// canalón, bajante, chimenea y antena; aluminio blanco, persianas enrollables, rejas abajo, porche con dos pilares y el balcón
// encima); HABITACIONES de verdad detrás de cada hueco (el sol entra con sus sombras; la luz de cielo de dentro va horneada
// por vértice según el cielo que se ve por el hueco); el jardín (césped, camino de baldosas, caseta, cuenco, pelota, macetas,
// setos de arizónica); el murete con verja (puerta peatonal ABIERTA, puerta de coche cerrada); aceras, calzada con marcas,
// chalets vecinos, pinos piñoneros, farolas, hidrante, papelera, armario eléctrico y la CINTA policial (ondea con t).
//
//   import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
//   import { makeChalet } from './chalet_obj.js';
//   R.prepararRenderer(renderer, { exposicion: 0.9 });
//   const CH = await makeChalet(R, { renderer, scene });  // HDRI 'wide_street_01' girada: sol de frente-derecha (53° de alto)
//   scene.add(CH.G);  … personas, autobomba, fuego …  await R.listo();
//   cada fotograma: CH.set(t, cam, renderer)              (la cinta; nada de estado)
//   CH.E.seguir(p) centra el mapa de sombras del sol (2048) en p; CH.sombraTam(m) cambia su tamaño (38 m por defecto;
//   para el plano de dron, ≈ 80).
//
// MARCO (G en el origen: local = mundo; Y arriba; la calle a lo largo de X):
//   fachada principal en el plano z = 0 mirando a +Z; casa x ∈ [−5, 5], z ∈ [−9, 0], muros de 0,3; suelo de la planta baja
//   y = 0,15 (Y0), de la alta y = 3,15 (Y1); alero y = 6,15–6,29; cumbrera y ≈ 7,9. Porche y = 0,12: x ∈ [−1,6, 1,6],
//   z ∈ [0, 1,8], con pilares en x = ±1,35 y el balcón encima (losa y ∈ [2,95, 3,13], vuela 1,3 m). Jardín y = 0 de z = 0
//   a 4,85; camino de baldosas x ∈ [−0,6, 0,6]; murete z ∈ [4,85, 5,1] (0,6 m) con verja hasta y = 1,6; puerta peatonal
//   x ∈ [−0,55, 0,55] abierta hacia dentro; puerta de coche x ∈ [4,5, 8] cerrada. Acera y = 0 en z ∈ [5,1, 6,85]; bordillo
//   z ∈ [6,85, 7]; calzada y = −0,14 en z ∈ [7, 14]; acera de enfrente z ∈ [14,15, 16]. Parcelas de 17 m (setos en x = ±8,5);
//   vecinos x ∈ [±12,3, ±21,7] (y más allá) y enfrente (fachadas en z = 21,1 mirando a −Z).
//
// ANCLAJES (THREE.Vector3 del mundo):
//   huecos[]  { nombre, centro (centro del hueco en el plano z = 0), normal (0,0,1), w, h, tipo, cuarto (Box3 del cuarto) }
//             'v_alta_izq' (1,6 × 1,2) y 'v_alta_cen' (puerta del balcón, 1,2 × 2,1): 'llamas' (cuartos quemados, sin
//             cristal, persiana derretida colgando, hollín hasta el alero); 'v_alta_der' (1,6 × 1,2): 'tras_cristal' (la
//             ventana del perro: cerrada, cristal entero ahumado por dentro, persiana a media altura: el hueco libre es la
//             mitad de abajo); 'v_baja_der' (1,6 × 1,3): 'humo' (cristal roto, reja, cuarto oscuro, hollín encima);
//             'puerta' (1,0 × 2,1, abierta hacia dentro, pasillo detrás). v_baja_izq (salón) no va en la lista.
//   puertaUmbral   suelo del porche justo fuera del umbral         bomberoPuerta  suelo del umbral, por fuera (bomberoRotY = π)
//   pasilloFondo   fondo del pasillo a 1,2 m (ahí, el resplandor)  pasilloHueco   { centro, normal (−1,0,0), w, h }: el hueco
//                  de la derecha al fondo del pasillo (cocina oscura detrás)    pasilloTecho   y del techo del pasillo (2,85)
//   ventanaPerro   centro de v_alta_der          salon   centro del salón a 1 m del suelo
//   correa (mitad de la correa colgada del gancho, a la derecha de la puerta), caseta (centro de la base), casetaPuerta,
//   cuenco, pelota, verjaPuerta (centro del hueco de la puerta peatonal), duenoSitio (acera, fuera de la cinta, z = 6,75),
//   curiososSitios[] (10 puntos de suelo fuera de la cinta), autobombaSitio { pos (x = 7, z = 10,5, y = −0,14), rotY: 0 }
//   (la autobomba del kit, morro +X), mandoSitio (porche, a 1,5 m de la puerta), alturaSuelo(x, z).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CACHE = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const fr = x => x - Math.floor(x);
const h1 = i => fr(Math.sin(i * 127.1 + 311.7) * 43758.5453);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PI = Math.PI;

// ------------------------------------------------------------------ medidas
const MUR = 0.3, Y0 = 0.15, Y1 = 3.15, YE = 6.15, YT = 6.29, YP = 0.12, YC = -0.14, YK = 2.85;
const HU = {
  v_baja_izq: { x0: -4.0, x1: -2.0, y0: 0.95, y1: 2.25 }, v_baja_der: { x0: 2.2, x1: 3.8, y0: 0.95, y1: 2.25 },
  puerta: { x0: -0.5, x1: 0.5, y0: Y0, y1: 2.25 },
  v_alta_izq: { x0: -3.8, x1: -2.2, y0: 4.05, y1: 5.25 }, v_alta_cen: { x0: -0.6, x1: 0.6, y0: Y1, y1: 5.25 },
  v_alta_der: { x0: 2.2, x1: 3.8, y0: 4.05, y1: 5.25 },
};
const PERS_D = 0.45;                                           // persiana de la ventana del perro: baja el 45 %
const ST = { z0: -1.2, n: 16, paso: 0.2375, tab: 0.1875 };      // escalera: arranca en z = −1,2 y sube hacia −Z
const yNariz = z => Y0 + ST.tab + (ST.tab / ST.paso) * (ST.z0 - z);   // línea de las narices de los peldaños

// ------------------------------------------------------------------ GLSL
const GL_RUIDO = `
float chH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float chN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(chH(i), chH(i + vec2(1.0, 0.0)), f.x), mix(chH(i + vec2(0.0, 1.0)), chH(i + vec2(1.0, 1.0)), f.x), f.y); }
float chF(vec2 p){ return chN(p) * 0.5 + chN(p * 2.07 + 1.3) * 0.3 + chN(p * 4.13 + 2.1) * 0.2; }`;
// hollín de la fachada: un penacho por hueco que se abre hacia arriba (y algo a +X, el viento) hasta su alcance;
// dentro del hueco (jambas, dintel, alféizar) negro. chHol[i] = (cx, y del dintel, ancho, fuerza); chHolB[i] = (y0, alcance, deriva, 0)
const GL_HOLLIN = `
uniform vec4 chHol[4]; uniform vec4 chHolB[4];
float chHollin(vec3 p) {
  if (p.z < -0.34 || p.z > 1.45 || abs(p.x) > 5.7 || p.y < 0.3) return 0.0;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 h = chHol[i], b = chHolB[i];
    float dy = p.y - h.y;
    if (dy > b.y * 1.35 || p.y < b.x - 0.3) continue;
    float n = chF(vec2(p.x * 2.3 + float(i) * 7.13, p.y * 0.8 + p.z * 1.9));
    float dx = abs(p.x - h.x - b.z * max(dy, 0.0));
    float hw = h.z * 0.5 + 0.05 + 0.45 * max(dy, 0.0);
    float lat = 1.0 - smoothstep(hw * (0.45 + 0.35 * n), hw * (0.9 + 0.35 * n), dx);
    float ver = smoothstep(-0.3 - 0.3 * n, 0.05, dy) * (1.0 - smoothstep(b.y * (0.5 + 0.4 * n), b.y * (1.0 + 0.35 * n), dy));
    float v = lat * ver * (1.0 - smoothstep(0.35, 1.4, p.z)) * h.w * (0.6 + 0.55 * n);
    if (p.z < 0.003 && p.z > -0.32 && abs(p.x - h.x) < h.z * 0.5 + 0.015 && p.y > b.x - 0.06 && p.y < h.y + 0.02) v = max(v, h.w * (0.8 + 0.2 * n));
    s = max(s, v);
  }
  return clamp(s, 0.0, 1.0);
}`;
// exteriores: hollín (solo la casa) y quitar el verde del musgo de las tejas (queda líquen gris)
function parcheExt(m, U, key, { hollin = false, musgo = false } = {}) {
  m.onBeforeCompile = s => {
    if (hollin) { s.uniforms.chHol = U.chHol; s.uniforms.chHolB = U.chHolB; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vChP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 w = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  w = instanceMatrix * w;
#endif
  vChP = (modelMatrix * w).xyz; }`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vChP;\n' + GL_RUIDO + (hollin ? GL_HOLLIN : ''));
    let c = 'float chHo = 0.0;\n';
    if (musgo) c += `{ float g = diffuseColor.g - max(diffuseColor.r * 0.8, diffuseColor.b); float l = dot(diffuseColor.rgb, vec3(0.33, 0.5, 0.17));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l * 1.1, l * 0.96, l * 0.84), smoothstep(-0.05, 0.03, g) * 0.92); }\n`;
    if (hollin) c += 'chHo = chHollin(vChP); diffuseColor.rgb *= 1.0 - 0.93 * chHo;\n';
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + c);
    if (hollin) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, chHo);');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// interiores: luz de cielo horneada por vértice (aVis) y hollín por vértice con ruido (aHol)
function parcheInt(m, key) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aVis; attribute float aHol; varying float vChV; varying float vChH; varying vec3 vChP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvChV = aVis; vChH = aHol; vChP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vChV; varying float vChH; varying vec3 vChP;\n' + GL_RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>
float chHo = 0.0;
if (vChH > 0.001) { float n = chF(vChP.xy * 1.7 + vChP.zz * 1.3 + vec2(3.1, 0.0)); chHo = clamp(vChH * (0.65 + 0.7 * n), 0.0, 1.0); diffuseColor.rgb *= 1.0 - 0.95 * chHo; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, chHo);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vChV; reflectedLight.indirectSpecular *= vChV;');
  };
  m.customProgramCacheKey = () => key;
  m.userData.attrs = ['position', 'normal', 'uv', 'aVis', 'aHol'].concat(m.vertexColors ? ['color'] : []);
  return m;
}

// ------------------------------------------------------------------ luz de cielo por los huecos
// fracción (ponderada por coseno) de las direcciones desde p que salen por alguno de los huecos hs (atraviesan el muro de
// la fachada, de z = −0,3 a z = 0, dentro del rectángulo del hueco)
function visHuecos(px, py, pz, nx, ny, nz, hs, N = 40) {
  if (!hs.length) return 0;
  let tx, ty, tz; if (Math.abs(ny) < 0.9) { tx = nz; ty = 0; tz = -nx; } else { tx = 1; ty = 0; tz = 0; }
  const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
  let v = 0;
  for (let i = 0; i < N; i++) {
    const u1 = (i + 0.5) / N, u2 = fr(i * 0.6180339887 + 0.31), r = Math.sqrt(u1), ph = 2 * PI * u2;
    const a = r * Math.cos(ph), c = r * Math.sin(ph), w = Math.sqrt(1 - u1);
    const dx = tx * a + bx * c + nx * w, dy = ty * a + by * c + ny * w, dz = tz * a + bz * c + nz * w;
    if (dz < 1e-3) continue;
    for (const h of hs) {
      let ok = true;
      for (const zp of [-MUR, 0]) {
        if (pz >= zp - 1e-4) continue;
        const s = (zp - pz) / dz, x = px + dx * s, y = py + dy * s;
        if (x < h.x0 || x > h.x1 || y < h.y0 || y > h.y1) { ok = false; break; }
      }
      if (ok) { v++; break; }
    }
  }
  return v / N;
}

// ------------------------------------------------------------------ texturas
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const imagen = src => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; });
const texCanvas = (c, srgb = true, rep = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function texLamas() {           // relieve de las lamas de persiana (normal que se repite en v: una lama)
  const N = 64, d = new Uint8Array(4 * N * 4);
  for (let j = 0; j < N; j++) {
    const v = (j + 0.5) / N, k = v < 0.08 ? -2.6 : v > 0.92 ? 2.6 : Math.cos(PI * (v - 0.08) / 0.84) * 0.9;
    const l = Math.hypot(k, 1);
    for (let i = 0; i < 4; i++) { const q = (j * 4 + i) * 4; d[q] = 128; d[q + 1] = (k / l * 0.5 + 0.5) * 255; d[q + 2] = (1 / l * 0.5 + 0.5) * 255; d[q + 3] = 255; }
  }
  const t = new THREE.DataTexture(d, 4, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function texCinta() {           // cinta de balizamiento: franjas diagonales rojas y blancas (sin textos)
  const c = lienzo(256, 64), x = c.getContext('2d'); x.fillStyle = '#f1f0ec'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#c8191c';
  for (let k = -2; k < 6; k++) { x.beginPath(); x.moveTo(k * 64, 64); x.lineTo(k * 64 + 32, 64); x.lineTo(k * 64 + 96, 0); x.lineTo(k * 64 + 64, 0); x.fill(); }
  const t = texCanvas(c, true, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function texPersianaQuemada(seed) {   // lamas de PVC derretidas: borde de abajo roto, agujeros, chorretones
  const W = 128, H = 256, c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = 'rgb(46,39,32)'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 9) { x.fillStyle = 'rgba(18,15,12,0.85)'; x.fillRect(0, y, W, 2); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${70 + h1(seed + i) * 40},${48 + h1(seed * 2 + i) * 20},30,${0.25 + h1(i * 3 + seed) * 0.35})`; x.beginPath(); x.ellipse(h1(seed * 5 + i) * W, h1(seed * 7 + i) * H * 0.8, 4 + h1(i + seed) * 14, 6 + h1(i * 2 + seed) * 22, 0, 0, 2 * PI); x.fill(); }
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.moveTo(0, H);
  for (let i = 0; i <= 16; i++) { const xx = i / 16 * W, yy = H * (0.55 + 0.42 * h1(seed * 11 + i)) ; x.lineTo(xx, yy); }
  x.lineTo(W, H); x.closePath(); x.fill();
  for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(h1(seed * 13 + i) * W, H * (0.25 + 0.4 * h1(seed * 17 + i)), 3 + h1(i * 5 + seed) * 9, 5 + h1(i * 7 + seed) * 16, 0, 0, 2 * PI); x.fill(); }
  const t = texCanvas(c); return t;
}
function texPelicula() {        // película de hollín por dentro del cristal (más espesa arriba, con churretes)
  const c = lienzo(256, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(30,27,24,0.62)'); g.addColorStop(0.5, 'rgba(34,31,27,0.34)'); g.addColorStop(1, 'rgba(40,36,31,0.16)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(25,22,19,${0.08 + 0.14 * h1(i * 3.7)})`; x.fillRect(h1(i * 1.3) * 256, h1(i * 2.9) * 120, 2 + h1(i) * 5, 40 + h1(i * 5.1) * 120); }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(0,0,0,${0.2 + 0.3 * h1(i * 4.3)})`; x.beginPath(); x.ellipse(h1(i * 7.7) * 256, 120 + h1(i * 9.1) * 136, 10 + h1(i) * 30, 8 + h1(i * 2) * 20, 0, 0, 2 * PI); x.fill(); }
  return texCanvas(c);
}
function texAlfombra() {
  const c = lienzo(256, 384), x = c.getContext('2d');
  x.fillStyle = '#7d2f2a'; x.fillRect(0, 0, 256, 384); x.strokeStyle = '#d9c7a4'; x.lineWidth = 10; x.strokeRect(14, 14, 228, 356);
  x.strokeStyle = '#2d3550'; x.lineWidth = 6; x.strokeRect(30, 30, 196, 324);
  x.fillStyle = '#c9a66b'; for (let i = 0; i < 5; i++) { x.save(); x.translate(128, 70 + i * 61); x.rotate(PI / 4); x.fillRect(-16, -16, 32, 32); x.restore(); }
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${0.05 * h1(i * 1.7)})`; x.fillRect(h1(i * 3.1) * 256, h1(i * 5.3) * 384, 2, 2); }
  return texCanvas(c);
}
function texCuadro() {          // óleo de un paisaje (cielo, monte, mar)
  const c = lienzo(256, 180), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 110);
  g.addColorStop(0, '#6f98c2'); g.addColorStop(1, '#e8d7b0'); x.fillStyle = g; x.fillRect(0, 0, 256, 180);
  x.fillStyle = '#5a6b4a'; x.beginPath(); x.moveTo(0, 110); x.quadraticCurveTo(60, 60, 130, 95); x.quadraticCurveTo(190, 70, 256, 100); x.lineTo(256, 180); x.lineTo(0, 180); x.fill();
  x.fillStyle = '#2f5f7f'; x.fillRect(0, 120, 256, 60); x.fillStyle = '#c9b48a'; x.beginPath(); x.moveTo(0, 150); x.quadraticCurveTo(120, 135, 256, 160); x.lineTo(256, 180); x.lineTo(0, 180); x.fill();
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${0.06 * h1(i * 2.3)})`; x.fillRect(h1(i * 1.1) * 256, h1(i * 4.7) * 180, 3, 1); }
  return texCanvas(c);
}
// atlas de ramas de pino (Poly Haven pine_tree_01, CC0): un racimo en abanico con el color de lo transparente relleno
function recorte(dif, alf, x0, y0, w, h) {
  const c = lienzo(w, h), a = c.getContext('2d', { willReadFrequently: true }), c2 = lienzo(w, h), b = c2.getContext('2d', { willReadFrequently: true });
  a.drawImage(dif, x0, y0, w, h, 0, 0, w, h); b.drawImage(alf, x0, y0, w, h, 0, 0, w, h);
  const D = a.getImageData(0, 0, w, h), A = b.getImageData(0, 0, w, h).data, d = D.data;
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] = A[i * 4] > 90 ? A[i * 4] : 0;
  a.putImageData(D, 0, 0); return c;
}
async function texRamas() {
  const [td, ta] = await Promise.all(['pine_tree_01_twig_diff_2k', 'pine_tree_01_twig_alpha_2k'].map(n => imagen(`${CACHE}ph/extra/${n}.jpg`)));
  const twB = recorte(td, ta, 40, 120, 440, 810), twA = recorte(td, ta, 1320, 680, 620, 380);
  const P = lienzo(512, 512), x = P.getContext('2d');
  const ramita = (cx, cy, ang, largo, k, br) => {
    x.save(); x.translate(cx, cy); x.rotate(ang); x.filter = `brightness(${br})`;
    if (k === 0) { const s = largo / 780; x.scale(s, s); x.drawImage(twB, -230, -790); } else { const s = largo / 600; x.scale(s, s); x.rotate(-PI / 2); x.drawImage(twA, -20, -260); }
    x.restore();
  };
  for (let i = 0; i < 18; i++) ramita(256 + (h1(i * 2.2) - 0.5) * 40, 505 - h1(i * 1.9) * 40, (h1(i * 3.3 + 1) - 0.5) * 2.7, 240 + 170 * h1(i * 5.7 + 2), i % 3 === 0 ? 1 : 0, 0.6 + 0.4 * i / 17);
  const D = x.getImageData(0, 0, 512, 512), d = D.data; let s = [0, 0, 0], n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = s[0] / n; d[i + 1] = s[1] / n; d[i + 2] = s[2] / n; }
  x.putImageData(D, 0, 0);
  const t = texCanvas(P); t.premultiplyAlpha = false; return t;
}

// ================================================================== makeChalet
export async function makeChalet(R, opts = {}) {
  const o = { hdri: 'wide_street_01', azimutSol: 62, sombraTam: 38, vecinos: true, arboles: true, ...opts };
  const { renderer, scene } = o;
  const G = new THREE.Group(); G.name = 'chalet';
  const U = { chHol: { value: [] }, chHolB: { value: [] } };

  // ---------------------------------------------------------------- entorno: foto HDRI girada para que el sol dé en la fachada
  let E = null;
  if (renderer && scene) {
    E = await R.entorno(renderer, scene, { hdri: o.hdri, rotacion: 0, sombraTam: o.sombraTam, sombraRes: 2048 });
    const az0 = Math.atan2(E.dir.z, E.dir.x), rot = az0 - o.azimutSol * PI / 180;   // girar rot mueve el sol de az0 a az0 − rot
    E.dir.applyAxisAngle(V(0, 1, 0), rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.rot = rot;
    E.sol.shadow.bias = -0.0003; E.sol.shadow.normalBias = 0.025;
    E.seguir(V(0, 0, 3));
  }
  const sombraTam = m => { if (!E) return; const c = E.sol.shadow.camera; c.left = c.bottom = -m / 2; c.right = c.top = m / 2; c.updateProjectionMatrix(); };

  // ---------------------------------------------------------------- materiales
  const P = (n, op, m = null) => R.pbr(n, op);
  const mRev = parcheExt(P('fachada', { color: 0xf3eadb }), U, 'chRev', { hollin: true });
  const mRevN = parcheExt(P('fachada', {}), U, 'chRevN'); mRevN.vertexColors = true;
  const mZoc = P('piedra', { color: 0xe8e0d4 });
  const mTeja = parcheExt(P('tejas', { color: 0xf2e2d6 }), U, 'chTeja', { hollin: true, musgo: true });
  const mTejaN = parcheExt(P('tejas', { color: 0xf2e2d6 }), U, 'chTejaN', { musgo: true });
  [mTeja, mTejaN].forEach(m => { m.shadowSide = THREE.DoubleSide; });
  const mAlu = parcheExt(new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.36, metalness: 0.1 }), U, 'chAlu', { hollin: true });
  const mAluN = new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.36, metalness: 0.1 });
  const tLamas = texLamas(); tLamas.repeat.set(1, 20);
  const mPers = parcheExt(new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.55, normalMap: tLamas, normalScale: new THREE.Vector2(0.9, 0.9) }), U, 'chPers', { hollin: true });
  const mPersN = new THREE.MeshStandardMaterial({ color: 0xe5ded0, roughness: 0.55, normalMap: tLamas, normalScale: new THREE.Vector2(0.9, 0.9) });
  const mCrist = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, metalness: 0, ior: 1.52, specularIntensity: 1.6, transparent: true, opacity: 0.16,
    depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  mCrist.userData.sinSombra = true;
  const mCristN = new THREE.MeshStandardMaterial({ color: 0x10151a, roughness: 0.05, metalness: 0.85 });
  const mPeli = new THREE.MeshStandardMaterial({ map: texPelicula(), transparent: true, depthWrite: false, roughness: 0.9, color: 0xffffff }); mPeli.userData.sinSombra = true;
  const mHierro = new THREE.MeshStandardMaterial({ color: 0x1d1e1f, roughness: 0.5, metalness: 0.55 });
  const mSillM = parcheExt(new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.42 }), U, 'chSill', { hollin: true });
  const mSill = new THREE.MeshStandardMaterial({ color: 0xe2dccf, roughness: 0.45 });
  const mQex = new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.8 });
  const mMadera = P('madera', { color: new THREE.Color(1.5, 1.22, 0.92), rough: 0.9 });
  const mPuertaH = P('madera', { color: new THREE.Color(0.95, 0.68, 0.48), rough: 0.6 });
  const mMarco = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.55 });
  const mZinc = new THREE.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide });
  const mMetal = new THREE.MeshStandardMaterial({ color: 0xc8cbcf, roughness: 0.22, metalness: 1 });
  const mPorche = P('terrazo', { color: 0xd9c2a8 });
  const mAsf = P('asfalto', {}), mAcera = P('acera', {}), mBord = P('hormigon', { color: 0xd6d1c8 });
  const mPint = new THREE.MeshStandardMaterial({ color: 0xe9e8e2, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mHierba = P('hierba', { color: new THREE.Color(0.78, 1.0, 0.6) });
  const mBaldosa = P('baldosa', {}), mLejos = P('hierba', { color: new THREE.Color(0.85, 0.92, 0.62) });
  const mOscuro = new THREE.MeshStandardMaterial({ color: 0x1a140f, roughness: 1, envMapIntensity: 0.15, side: THREE.BackSide });
  const mRojo = new THREE.MeshStandardMaterial({ color: 0xa8141a, roughness: 0.55 });
  const mFelpudo = P('tela_traje', { color: 0x7a5a36, rough: 1, normal: 2 });
  const mTela = P('asfalto', { color: 0x4a2a22, rough: 0.8 });
  const mPoste = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5 });
  const mSeto = new THREE.MeshStandardMaterial({ color: 0x18230f, roughness: 1 });
  const mSetoN = P('hierba', { color: new THREE.Color(0.32, 0.55, 0.22), normal: 2.5 });
  const mCinta = new THREE.MeshStandardMaterial({ map: texCinta(), side: THREE.DoubleSide, roughness: 0.45 }); mCinta.shadowSide = THREE.DoubleSide;
  // interiores
  const mIP = parcheInt(P('fachada', { color: 0xeee6d8 }), 'chIP'), mIT = parcheInt(P('fachada', { color: 0xf2eee6 }), 'chIT');
  const mIS = parcheInt(P('terrazo', {}), 'chIS'), mEsc = parcheInt(P('terrazo', { color: 0xf0e8dc, rough: 0.6 }), 'chEsc');
  const mQ = parcheInt(P('fachada2', { color: 0x2a2520 }), 'chQ'), mQS = parcheInt(P('terrazo', { color: 0x2b2622 }), 'chQS');
  const mSofa = parcheInt(P('tela_traje', { color: 0x9a9fa6, rough: 0.95 }), 'chSofa');
  const mMueble = parcheInt(P('madera', { color: new THREE.Color(1.35, 1.05, 0.78), rough: 0.6 }), 'chMueble');
  const mNegroB = parcheInt(new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 0.12, metalness: 0.3 }), 'chNegroB');
  const mLibros = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true }); parcheInt(mLibros, 'chLibros');
  const mAlf = parcheInt(new THREE.MeshStandardMaterial({ map: texAlfombra(), roughness: 1 }), 'chAlf');
  const mCuadro = parcheInt(new THREE.MeshStandardMaterial({ map: texCuadro(), roughness: 0.55 }), 'chCuadro');
  const mPantalla = parcheInt(new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.9, side: THREE.DoubleSide }), 'chPant');
  const mCortina = parcheInt(new THREE.MeshStandardMaterial({ color: 0xebe6da, roughness: 0.95, side: THREE.DoubleSide }), 'chCort');
  const mMetI = parcheInt(new THREE.MeshStandardMaterial({ color: 0x8c8a86, roughness: 0.35, metalness: 0.85 }), 'chMetI');
  const mPlanta = parcheInt(new THREE.MeshStandardMaterial({ color: 0x3d5a2a, roughness: 0.8 }), 'chPlanta');
  const mHumo = new THREE.MeshBasicMaterial({ color: 0x3b3835, transparent: true, opacity: 0.55, depthWrite: false }); mHumo.userData.sinSombra = true;
  [mIP, mIT, mIS, mEsc, mQ, mQS, mCortina, mPantalla].forEach(m => { m.shadowSide = THREE.DoubleSide; });

  // ---------------------------------------------------------------- acumulador de piezas (se funden por material)
  const L = new Map(); let MT = null, COL = null;
  const add = (mat, geo) => {
    if (MT) geo.applyMatrix4(MT);
    if (mat.vertexColors && !geo.attributes.color) { const n = geo.attributes.position.count, c = new Float32Array(n * 3), k = COL || new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    if (!L.has(mat)) L.set(mat, []); L.get(mat).push(geo); return geo;
  };
  const conM = (m, fn) => { const p = MT; MT = p ? p.clone().multiply(m) : m; fn(); MT = p; };
  const M4 = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const caja = (mat, x0, x1, y0, y1, z0, z1, m = 1, vis) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    R.uvMundo(g, m); if (vis) conVis(g, vis[0], vis[1]); return add(mat, g);
  };
  const cil = (mat, r, h, x, y, z, seg = 12, r2 = r) => add(mat, new THREE.CylinderGeometry(r2, r, h, seg).translate(x, y + h / 2, z));
  const barra = (mat, A, B, r, seg = 8, r2 = r) => {
    const d = B.clone().sub(A), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, seg, 1).translate(0, l / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); return add(mat, g);
  };
  function conVis(geo, hs, hol, k = [0.035, 1.7]) {
    const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count), b = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      a[i] = Math.min(1, k[0] + k[1] * visHuecos(x, y, z, n.getX(i), n.getY(i), n.getZ(i), hs)); b[i] = hol ? hol(x, y, z) : 0;
    }
    geo.setAttribute('aVis', new THREE.BufferAttribute(a, 1)); geo.setAttribute('aHol', new THREE.BufferAttribute(b, 1)); return geo;
  }
  // plano subdividido (para que la luz horneada y el hollín varíen) con la normal hacia orient
  const plano = (mat, w, h, orient, cx, cy, cz, hs, hol, m = 2) => {
    const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / 0.3)), Math.max(1, Math.ceil(h / 0.3)));
    if (orient === '+y') g.rotateX(-PI / 2); else if (orient === '-y') g.rotateX(PI / 2);
    else if (orient === '+x') g.rotateY(PI / 2); else if (orient === '-x') g.rotateY(-PI / 2); else if (orient === '-z') g.rotateY(PI);
    g.translate(cx, cy, cz); R.uvMundo(g, m); if (hs) conVis(g, hs, hol); return add(mat, g);
  };
  // muro en el plano XY (de z0 a z1) con huecos rectangulares: se parte en cajas alrededor de los huecos
  const muro = (mat, x0, x1, y0, y1, z0, z1, hs, m = 2) => {
    const xs = [...new Set([x0, x1, ...hs.flatMap(h => [h.x0, h.x1])])].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...hs.flatMap(h => [h.y0, h.y1])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      let run = null;
      for (let i = 0; i < xs.length - 1; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2, hu = hs.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1);
        if (!hu) { if (run === null) run = xs[i]; } else if (run !== null) { caja(mat, run, xs[i], ys[j], ys[j + 1], z0, z1, m); run = null; }
      }
      if (run !== null) caja(mat, run, xs[xs.length - 1], ys[j], ys[j + 1], z0, z1, m);
    }
  };
  // habitación: caras hacia dentro (sin la de la fachada); hs: huecos por los que entra la luz; hol(x, y, z): hollín
  const cuarto = (Mt, x0, x1, y0, y1, z0, z1, hs, hol, sin = '') => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    if (!sin.includes('S')) plano(Mt.s, w, d, '+y', cx, y0, cz, hs, hol);
    if (!sin.includes('T')) plano(Mt.t, w, d, '-y', cx, y1, cz, hs, hol);
    if (!sin.includes('A')) plano(Mt.p, w, h, '+z', cx, cy, z0, hs, hol);
    if (!sin.includes('I')) plano(Mt.p, d, h, '+x', x0, cy, cz, hs, hol);
    if (!sin.includes('D')) plano(Mt.p, d, h, '-x', x1, cy, cz, hs, hol);
  };

  // ---------------------------------------------------------------- tejado a cuatro aguas (alero en x0..x1, z0..z1, altura yb)
  function tejado(mat, x0, x1, z0, z1, yb, pend, o2 = {}) {
    const W = x1 - x0, D = z1 - z0, a = Math.min(W, D) / 2, yr = yb + a * pend, ls = Math.hypot(1, pend);
    const pos = [], uv = [];
    const tri = (A, B, C, e) => {
      const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)); if (n.y < 0) [B, C] = [C, B];
      for (const p of [A, B, C]) { pos.push(p.x, p.y, p.z); uv.push(p.dot(e) / 3.5, (p.y - yb) / pend * ls / 3.5); }
    };
    let cab;
    if (W >= D) {
      const rz = (z0 + z1) / 2, ra = x0 + a, rb = x1 - a, A = V(x0, yb, z1), B = V(x1, yb, z1), C = V(x1, yb, z0), Dd = V(x0, yb, z0), Ra = V(ra, yr, rz), Rb = V(rb, yr, rz);
      tri(A, B, Rb, V(1, 0, 0)); if (rb > ra) tri(A, Rb, Ra, V(1, 0, 0));
      tri(C, Dd, Ra, V(-1, 0, 0)); if (rb > ra) tri(C, Ra, Rb, V(-1, 0, 0));
      tri(Dd, A, Ra, V(0, 0, 1)); tri(B, C, Rb, V(0, 0, -1));
      cab = [[A, Ra], [Dd, Ra], [B, Rb], [C, Rb]]; if (rb > ra) cab.push([Ra, Rb]);
    } else {
      const rx = (x0 + x1) / 2, ra = z0 + a, rb = z1 - a, A = V(x0, yb, z1), B = V(x1, yb, z1), C = V(x1, yb, z0), Dd = V(x0, yb, z0), Ra = V(rx, yr, ra), Rb = V(rx, yr, rb);
      tri(A, B, Rb, V(1, 0, 0)); tri(C, Dd, Ra, V(-1, 0, 0));
      tri(Dd, A, Rb, V(0, 0, 1)); if (rb > ra) tri(Dd, Rb, Ra, V(0, 0, 1));
      tri(B, C, Ra, V(0, 0, -1)); if (rb > ra) tri(B, Ra, Rb, V(0, 0, -1));
      cab = [[A, Rb], [B, Rb], [C, Ra], [Dd, Ra]]; if (rb > ra) cab.push([Ra, Rb]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    add(mat, g);
    // caballetes (cumbrera y limatesas): tejas curvas solapadas
    for (const [P0, P1] of cab) {
      const d = P1.clone().sub(P0), l = d.length(); d.normalize();
      const up = V(0, 1, 0).sub(d.clone().multiplyScalar(d.y)).normalize(), z = new THREE.Vector3().crossVectors(up, d);
      const n = Math.max(1, Math.round(l / 0.34)), st = l / n;
      for (let i = 0; i < n; i++) {
        const c = new THREE.CylinderGeometry(0.085, 0.105, st + 0.06, 7, 1, true, 0, PI);
        c.applyMatrix4(new THREE.Matrix4().makeBasis(up, d, z)); const q = P0.clone().addScaledVector(d, (i + 0.5) * st).addScaledVector(up, -0.035);
        c.translate(q.x, q.y, q.z); add(mat, c);
      }
    }
    // tejas del alero (las bocas de las cobijas, un poco por fuera)
    if (o2.alero) {
      const bordes = [[V(x0, yb, z1), V(x1, yb, z1), V(0, 0, 1)], [V(x1, yb, z0), V(x0, yb, z0), V(0, 0, -1)], [V(x0, yb, z0), V(x0, yb, z1), V(-1, 0, 0)], [V(x1, yb, z1), V(x1, yb, z0), V(1, 0, 0)]];
      for (const [A, B, nn] of bordes) {
        const d = B.clone().sub(A), l = d.length(); d.normalize(); const n = Math.floor(l / 0.165);
        const ab = nn.clone().multiplyScalar(-1).add(V(0, pend, 0)).normalize();       // hacia arriba por el faldón
        const upn = new THREE.Vector3().crossVectors(ab, d).negate().normalize();
        for (let i = 1; i < n; i++) {
          const q = A.clone().addScaledVector(d, i * l / n), c = new THREE.CylinderGeometry(0.075, 0.068, 0.2, 6, 1, true, 0, PI);
          c.applyMatrix4(new THREE.Matrix4().makeBasis(upn.clone().negate().multiplyScalar(-1), ab, new THREE.Vector3().crossVectors(upn, ab)));
          const qq = q.clone().addScaledVector(ab, 0.06).addScaledVector(upn, -0.03); c.translate(qq.x, qq.y, qq.z); add(mat, c);
        }
      }
    }
    return { yr };
  }

  // ---------------------------------------------------------------- ventanas
  const ventana = (h, op = {}) => {
    const { x0, x1, y0, y1 } = h, cx = (x0 + x1) / 2, b = 0.055, zf0 = -0.2, zf1 = -0.135, mA = op.quem ? mQex : (op.mAlu || mAlu);
    if (!op.puerta) caja(op.mSill || mSillM, x0 - 0.05, x1 + 0.05, y0 - 0.035, y0 + 0.004, -0.2, 0.045);
    if (op.marco !== false) {
      caja(mA, x0, x0 + b, y0, y1, zf0, zf1); caja(mA, x1 - b, x1, y0, y1, zf0, zf1); caja(mA, x0 + b, x1 - b, y1 - b, y1, zf0, zf1);
      if (!op.quem) caja(mA, x0 + b, x1 - b, y0, y0 + b, zf0, zf1);
      if (op.hojas === 2) caja(mA, cx - 0.035, cx + 0.035, y0 + b, y1 - b - (op.quem ? 0.35 : 0), zf0 - 0.005, zf1 + 0.005);
    }
    for (const xg of [x0, x1 - 0.03]) caja(mA, xg, xg + 0.03, y0, y1, -0.1, -0.065);       // guías de la persiana
    if (op.cristal) { const g = new THREE.PlaneGeometry(x1 - x0 - 2 * b, y1 - y0 - 2 * b).translate(cx, (y0 + y1) / 2, -0.168); add(op.cristal, g); }
    if (!op.quem) {
      const yp = y1 - (y1 - y0) * (op.pers ?? 0.06);
      if (y1 - yp > 0.02) caja(op.mPers || mPers, x0 + 0.02, x1 - 0.02, yp, y1, -0.088, -0.078, 1);
      caja(op.mAlu || mAlu, x0 + 0.02, x1 - 0.02, yp - 0.045, yp, -0.094, -0.072);           // lama final
    }
  };
  const reja = h => {
    const { x0, x1, y0, y1 } = h, z = -0.035;
    for (let x = x0 + 0.09; x < x1 - 0.05; x += 0.115) caja(mHierro, x - 0.008, x + 0.008, y0 + 0.004, y1 - 0.004, z - 0.008, z + 0.008);
    for (const y of [y0 + 0.09, (y0 + y1) / 2, y1 - 0.09]) caja(mHierro, x0, x1, y - 0.02, y + 0.02, z - 0.004, z + 0.004);
  };

  // ================================================================ EL CHALET
  muro(mRev, -5, 5, -0.05, YE, -MUR, 0, Object.values(HU), 2);
  caja(mRev, -5, -5 + MUR, -0.05, YE, -9, -MUR, 2); caja(mRev, 5 - MUR, 5, -0.05, YE, -9, -MUR, 2); caja(mRev, -5 + MUR, 5 - MUR, -0.05, YE, -9, -9 + MUR, 2);
  // zócalo de piedra (0,72 m) con su remate
  for (const [a, b, c, d] of [[-5.035, -0.5, 0, 0.035], [0.5, 5.035, 0, 0.035], [-5.035, -5, -9.035, 0], [5, 5.035, -9.035, 0], [-5.035, 5.035, -9.035, -9]]) {
    caja(mZoc, a, b, -0.05, 0.72, c, d, 1.5);
    caja(mSill, a - (a < -5 ? 0.012 : 0), b + (b > 5 ? 0.012 : 0), 0.72, 0.75, c - (c < -9 ? 0.012 : 0), d + (d > 0.01 ? 0.012 : 0), 1);
  }
  // alero (losa volada de 0,45 con el revoco) y tejado
  const AO = 0.45;
  caja(mRev, -5 - AO, 5 + AO, YE, YT, -MUR, AO, 1); caja(mRev, -5 - AO, 5 + AO, YE, YT, -9 - AO, -9 + MUR, 1);
  caja(mRev, -5 - AO, -5 + MUR, YE, YT, -9 + MUR, -MUR, 1); caja(mRev, 5 - MUR, 5 + AO, YE, YT, -9 + MUR, -MUR, 1);
  const { yr: YR } = tejado(mTeja, -5.5, 5.5, -9.5, 0.5, YT, 0.36, { alero: true });
  // canalón y bajante
  { const g = new THREE.CylinderGeometry(0.065, 0.065, 11.1, 10, 1, true, PI, PI).rotateZ(PI / 2).translate(0, YT - 0.02, 0.56); add(mZinc, g);
    for (const s of [-1, 1]) { const g2 = new THREE.CylinderGeometry(0.065, 0.065, 10.1, 10, 1, true, PI, PI).rotateZ(PI / 2).rotateY(PI / 2).translate(s * 5.56, YT - 0.02, -4.5); add(mZinc, g2); }
    barra(mZinc, V(4.75, YT - 0.06, 0.56), V(4.75, YE - 0.32, 0.095), 0.045, 10); cil(mZinc, 0.045, YE - 0.32, 4.75, 0, 0.095, 10);
    for (const y of [0.9, 2.6, 4.4]) caja(mZinc, 4.7, 4.8, y, y + 0.03, 0, 0.1); }
  // chimenea y antena
  caja(mRev, -3.35, -2.65, YT, YR + 0.9, -7.4, -6.7, 1); caja(mSill, -3.43, -2.57, YR + 0.9, YR + 0.97, -7.48, -6.62, 1);
  for (const s of [-1, 1]) caja(mRev, -3.35, -2.65, YR + 0.97, YR + 1.17, -7.05 + s * 0.26 - 0.08, -7.05 + s * 0.26 + 0.08, 1);
  caja(mSill, -3.42, -2.58, YR + 1.17, YR + 1.22, -7.47, -6.63, 1);
  barra(mZinc, V(1.6, YR - 0.6, -5.2), V(1.6, YR + 1.6, -5.2), 0.022);
  barra(mZinc, V(1.6, YR + 1.3, -5.65), V(1.6, YR + 1.3, -4.55), 0.012);
  for (let i = 0; i < 6; i++) barra(mZinc, V(1.6 - 0.3 + i * 0.02, YR + 1.3, -5.6 + i * 0.2), V(1.6 + 0.3 - i * 0.02, YR + 1.3, -5.6 + i * 0.2), 0.006, 5);

  // --- ventanas de los lados y de atrás (persianas bajadas, sin hueco)
  const falsa = (eje, s, a0, a1, y0, y1) => {
    if (eje === 'x' && s > 0) [a0, a1] = [-a1, -a0];          // a0..a1: z del mundo a lo largo del muro lateral
    const m = eje === 'x' ? M4(s * 5, 0, 0, s * PI / 2) : M4(0, 0, -9, PI);
    conM(m, () => {
      caja(mSill, a0 - 0.05, a1 + 0.05, y0 - 0.035, y0, -0.02, 0.045);
      caja(mAlu, a0 - 0.05, a0, y0, y1, -0.01, 0.03); caja(mAlu, a1, a1 + 0.05, y0, y1, -0.01, 0.03); caja(mAlu, a0 - 0.05, a1 + 0.05, y1, y1 + 0.18, -0.01, 0.025);
      caja(mPers, a0, a1, y0, y1, -0.012, 0.004, 1);
    });
  };
  falsa('x', 1, -2.5, -1.3, 0.95, 2.25); falsa('x', 1, -6.2, -5.0, 4.05, 5.25); falsa('x', 1, -2.5, -1.3, 4.05, 5.25);
  falsa('x', -1, -2.5, -1.3, 4.05, 5.25); falsa('x', -1, -6.6, -5.4, 0.95, 2.25);
  falsa('z', 1, -3.4, -2.0, 4.05, 5.25); falsa('z', 1, 1.8, 3.4, 0.95, 2.25); falsa('z', 1, 1.8, 3.4, 4.05, 5.25);

  // --- porche y balcón
  caja(mPorche, -1.6, 1.6, -0.05, YP, 0, 1.8, 2);
  for (const sx of [-1.35, 1.35]) { caja(mRev, sx - 0.13, sx + 0.13, YP, 2.95, 0.95, 1.21, 1); caja(mSill, sx - 0.15, sx + 0.15, YP, YP + 0.1, 0.93, 1.23, 1); }
  caja(mRev, -1.55, 1.55, 2.95, Y1 - 0.02, 0, 1.3, 1);
  caja(mSill, -1.58, 1.58, Y1 - 0.02, Y1, -0.02, 1.33, 1);
  { const yb = Y1, zb = 1.27, xb = 1.5;
    caja(mHierro, -xb, xb, yb + 0.95, yb + 1.0, zb - 0.045, zb, 1); caja(mHierro, -xb, xb, yb + 0.08, yb + 0.11, zb - 0.035, zb - 0.01, 1);
    for (let x = -xb + 0.04; x <= xb - 0.03; x += 0.11) caja(mHierro, x - 0.008, x + 0.008, yb, yb + 0.95, zb - 0.03, zb - 0.014, 1);
    for (const s of [-1, 1]) {
      caja(mHierro, s * xb - 0.022, s * xb + 0.022, yb + 0.95, yb + 1.0, 0.0, zb, 1); caja(mHierro, s * xb - 0.015, s * xb + 0.015, yb + 0.08, yb + 0.11, 0, zb, 1);
      for (let z = 0.09; z < zb - 0.04; z += 0.11) caja(mHierro, s * xb - 0.008, s * xb + 0.008, yb, yb + 0.95, z - 0.008, z + 0.008, 1);
    } }

  // --- carpinterías de la fachada
  ventana(HU.v_baja_izq, { hojas: 2, cristal: mCrist, pers: 0.12 }); reja(HU.v_baja_izq);
  ventana(HU.v_alta_der, { hojas: 2, cristal: mCrist, pers: PERS_D });
  { const h = HU.v_alta_der, g = new THREE.PlaneGeometry(h.x1 - h.x0 - 0.11, h.y1 - h.y0 - 0.11).translate((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, -0.176); add(mPeli, g); }
  ventana(HU.v_baja_der, { hojas: 2, pers: 0.08 }); reja(HU.v_baja_der);
  { // cristal roto: quedan picos pegados al marco
    const h = HU.v_baja_der, b = 0.055, w = h.x1 - h.x0 - 2 * b, hh = h.y1 - h.y0 - 2 * b, s = new THREE.Shape();
    s.moveTo(-w / 2, -hh / 2); s.lineTo(w / 2, -hh / 2); s.lineTo(w / 2, hh / 2); s.lineTo(-w / 2, hh / 2); s.lineTo(-w / 2, -hh / 2);
    const hole = new THREE.Path(), n = 22;
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, r = 0.62 + 0.3 * h1(i * 3.7) * (i % 2 ? 1 : 0.4); const px = Math.cos(a) * r * w / 2, py = Math.sin(a) * r * hh / 2;
      (i ? hole.lineTo : hole.moveTo).call(hole, cl(px, -w / 2 + 0.02, w / 2 - 0.02), cl(py, -hh / 2 + 0.02, hh / 2 - 0.02)); }
    s.holes.push(hole);
    const g = new THREE.ShapeGeometry(s); g.translate((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, -0.168); add(mCrist, g);
    // trozos de cristal en el alféizar
    for (let i = 0; i < 5; i++) { const t = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.05 + 0.06 * h1(i), 0.01), new THREE.Vector2(0.02, 0.04 + 0.05 * h1(i * 3))]));
      t.rotateX(-PI / 2).rotateY(h1(i * 7) * 6).translate(h.x0 + 0.2 + i * 0.27, h.y0 + 0.006, -0.05 + 0.08 * h1(i * 5)); add(mCrist, t); }
  }
  for (const k of ['v_alta_izq', 'v_alta_cen']) ventana(HU[k], { hojas: 2, quem: true, puerta: k === 'v_alta_cen' });
  // persianas derretidas colgando
  const persianasQ = [];
  for (const [k, sd] of [['v_alta_izq', 3], ['v_alta_cen', 7]]) {
    const h = HU[k], w = h.x1 - h.x0 - 0.05, H = (h.y1 - h.y0) * (k === 'v_alta_cen' ? 0.42 : 0.62), g = new THREE.PlaneGeometry(w, H, 18, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), t = (H / 2 - y) / H;
      p.setZ(i, t * t * (0.07 + 0.08 * h1(sd)) + t * (0.025 * Math.sin(x * 9 + sd) + 0.012 * Math.sin(x * 23 + sd * 2)) + 0.03 * t * Math.sin(x * 4.1 + sd));
      p.setY(i, y - t * t * 0.07 * (0.5 + 0.5 * Math.sin(x * 5.3 + sd)));
    }
    g.computeVertexNormals(); g.translate((h.x0 + h.x1) / 2, h.y1 - H / 2 - 0.01, -0.085);
    const m = new THREE.MeshStandardMaterial({ map: texPersianaQuemada(sd), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }); m.shadowSide = THREE.DoubleSide;
    add(m, g); persianasQ.push(m);
  }
  // hollín: penachos (cx, y dintel, ancho, fuerza) + (y0, alcance, deriva)
  { const H4 = [['v_alta_izq', 0.96, 1.3], ['v_alta_cen', 0.96, 1.3], ['v_baja_der', 0.78, 1.15], ['puerta', 0.42, 0.72]];
    U.chHol.value = H4.map(([k, f]) => { const h = HU[k]; return new THREE.Vector4((h.x0 + h.x1) / 2, h.y1, h.x1 - h.x0, f); });
    U.chHolB.value = H4.map(([k, , a]) => new THREE.Vector4(HU[k].y0, a, 0.12, 0)); }

  // --- puerta: marco, umbral, hoja abierta hacia dentro (bisagras a la derecha), felpudo, gancho y correa
  caja(mMarco, -0.5, -0.45, Y0, 2.25, -MUR, -0.02, 1); caja(mMarco, 0.45, 0.5, Y0, 2.25, -MUR, -0.02, 1); caja(mMarco, -0.5, 0.5, 2.19, 2.25, -MUR, -0.02, 1);
  caja(mSill, -0.56, 0.56, YP - 0.02, Y0, -MUR, 0.06, 1);
  conM(M4(0.45, Y0 + 0.006, -0.255, -1.38), () => {
    caja(mPuertaH, -0.9, 0, 0, 2.03, -0.045, 0, 1);
    for (const [a, b] of [[1.12, 1.88], [0.16, 1.0]]) {
      caja(mPuertaH, -0.78, -0.12, a, a + 0.03, 0, 0.012, 1); caja(mPuertaH, -0.78, -0.12, b - 0.03, b, 0, 0.012, 1);
      caja(mPuertaH, -0.78, -0.75, a, b, 0, 0.012, 1); caja(mPuertaH, -0.15, -0.12, a, b, 0, 0.012, 1);
    }
    caja(mMetal, -0.84, -0.81, 0.98, 1.12, 0, 0.018, 1); caja(mMetal, -0.85, -0.8, 1.05, 1.07, 0.018, 0.07, 1);
    caja(mMetal, -0.84, -0.81, 0.98, 1.12, -0.063, -0.045, 1);
  });
  caja(mFelpudo, -0.42, 0.42, YP, YP + 0.016, 0.08, 0.6, 0.3);
  // gancho de la correa (a la derecha de la puerta) y la correa roja de nailon con su mosquetón
  const GAN = V(0.86, 1.58, 0);
  cil(mMetal, 0.006, 0.01, GAN.x, GAN.y - 0.03, 0.005, 8); barra(mMetal, V(GAN.x, GAN.y - 0.025, 0.0), V(GAN.x, GAN.y - 0.025, 0.045), 0.005, 6); barra(mMetal, V(GAN.x, GAN.y - 0.025, 0.045), V(GAN.x, GAN.y + 0.01, 0.05), 0.005, 6);
  const cinta3 = (pts, ancho, esp, mat) => {      // tira plana a lo largo de una curva, de cara a +Z (pegada a la pared)
    const c = new THREE.CatmullRomCurve3(pts), N = 80, pos = [], nor = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const p = c.getPoint(i / N), t = c.getTangent(i / N), w = new THREE.Vector3().crossVectors(t, V(0, 0, 1)).normalize().multiplyScalar(ancho / 2);
      for (const [s, zz] of [[-1, 0], [1, 0], [1, esp], [-1, esp]]) { pos.push(p.x + w.x * s, p.y + w.y * s, p.z + zz); nor.push(0, 0, zz ? 1 : -1); }
      if (i < N) { const a = i * 4, b = a + 4; idx.push(a + 3, a + 2, b + 2, a + 3, b + 2, b + 3, a, b, b + 1, a, b + 1, a + 1, a + 1, b + 1, b + 2, a + 1, b + 2, a + 2, a, a + 3, b + 3, a, b + 3, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return add(mat, g);
  };
  cinta3([V(0.85, 1.6, 0.05), V(0.835, 1.5, 0.03), V(0.825, 1.25, 0.018), V(0.835, 1.02, 0.016), V(0.88, 0.95, 0.017), V(0.915, 1.05, 0.018), V(0.905, 1.3, 0.022), V(0.885, 1.5, 0.032), V(0.87, 1.6, 0.05)], 0.02, 0.003, mRojo);
  cinta3([V(0.862, 1.6, 0.05), V(0.85, 1.53, 0.035), V(0.86, 1.44, 0.03), V(0.885, 1.43, 0.031), V(0.887, 1.52, 0.04), V(0.873, 1.6, 0.052)], 0.019, 0.003, mRojo);
  { const mq = V(0.9, 1.555, 0.05); add(mMetal, new THREE.TorusGeometry(0.012, 0.003, 6, 14).translate(mq.x, mq.y, mq.z));
    barra(mMetal, V(mq.x, mq.y - 0.012, mq.z), V(mq.x + 0.004, mq.y - 0.06, mq.z - 0.012), 0.0045, 6); barra(mMetal, V(mq.x + 0.004, mq.y - 0.06, mq.z - 0.012), V(mq.x - 0.005, mq.y - 0.1, mq.z - 0.02), 0.006, 6);
    add(mMetal, new THREE.TorusGeometry(0.014, 0.0032, 6, 14, PI * 1.5).rotateY(0.4).translate(mq.x - 0.005, mq.y - 0.115, mq.z - 0.02)); }
  // aplique junto a la puerta
  caja(mHierro, -0.92, -0.78, 2.0, 2.27, 0, 0.13, 1); caja(mCristN, -0.905, -0.795, 2.03, 2.22, 0.13, 0.135, 1);

  // ================================================================ DENTRO
  // --- salón (intacto)
  const hsS = [{ ...HU.v_baja_izq, y1: 2.08 }], holS = (x, y) => 0.06 * sm(2.0, 2.85, y);
  const SAL = { x0: -4.7, x1: -1.75, z0: -5.6, z1: -MUR };
  cuarto({ s: mIS, t: mIT, p: mIP }, SAL.x0, SAL.x1, Y0, YK, SAL.z0, SAL.z1, hsS, holS);
  const vS = [hsS, holS];
  {
    // mueble de salón en la pared del fondo: bajo, tele, torres con libros, estante de arriba
    const zf = SAL.z0, zb = zf + 0.45;
    caja(mMueble, -4.15, -2.3, Y0, Y0 + 0.5, zf, zb, 1, vS); caja(mMueble, -4.15, -2.3, Y0 + 0.5, Y0 + 0.52, zf, zb + 0.02, 1, vS);
    for (const [a, b] of [[-4.65, -4.15], [-2.3, -1.8]]) {
      caja(mMueble, a, b, Y0, Y0 + 2.0, zf, zf + 0.02, 1, vS); caja(mMueble, a, a + 0.02, Y0, Y0 + 2.0, zf, zf + 0.38, 1, vS); caja(mMueble, b - 0.02, b, Y0, Y0 + 2.0, zf, zf + 0.38, 1, vS);
      for (let k = 0; k <= 5; k++) { const y = Y0 + 0.05 + k * 0.38; caja(mMueble, a, b, y, y + 0.022, zf, zf + 0.38, 1, vS);
        if (k < 5) { let x = a + 0.03; let i = 0; while (x < b - 0.06) { const w = 0.025 + 0.025 * h1(k * 17 + i + a), hh = 0.2 + 0.1 * h1(k * 9 + i * 3 + a); if (h1(k * 5 + i * 11 + a) < 0.82) { COL = new THREE.Color().setHSL(h1(i * 2.3 + k + a), 0.35, 0.22 + 0.3 * h1(i * 1.7 + k)); caja(mLibros, x, x + w, y + 0.022, y + 0.022 + hh, zf + 0.03, zf + 0.25 + 0.06 * h1(i), 1, vS); COL = null; } x += w + 0.004; i++; } } }
    }
    caja(mMueble, -4.65, -1.8, Y0 + 2.0, Y0 + 2.04, zf, zf + 0.38, 1, vS);
    caja(mNegroB, -3.82, -2.62, Y0 + 0.62, Y0 + 1.3, zb - 0.32, zb - 0.27, 1, vS); caja(mNegroB, -3.3, -3.14, Y0 + 0.52, Y0 + 0.62, zb - 0.32, zb - 0.22, 1, vS);
    // cuadro en la pared de la izquierda
    { const g = new THREE.PlaneGeometry(0.9, 0.63).rotateY(PI / 2).translate(SAL.x0 + 0.03, Y0 + 1.5, -3.4); conVis(g, ...vS); add(mCuadro, g); caja(mMueble, SAL.x0, SAL.x0 + 0.028, Y0 + 1.15, Y0 + 1.85, -3.88, -2.92, 1, vS); }
    // sofá de espaldas a la ventana, alfombra, mesa baja, lámpara de pie, lámpara de techo, cortinas
    const sx0 = -4.1, sx1 = -2.15, sz0 = -2.55, sz1 = -1.65, rb = (mat, x0, x1, y0, y1, z0, z1, r = 0.05) => { const g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, r).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); R.uvMundo(g, 0.3); conVis(g, ...vS); return add(mat, g); };
    rb(mSofa, sx0, sx1, Y0 + 0.08, Y0 + 0.42, sz0, sz1); rb(mSofa, sx0, sx1, Y0 + 0.3, Y0 + 0.88, sz1 - 0.24, sz1);
    for (const s of [0, 1]) rb(mSofa, s ? sx1 - 0.2 : sx0, s ? sx1 : sx0 + 0.2, Y0 + 0.08, Y0 + 0.63, sz0, sz1);
    for (let i = 0; i < 3; i++) { const a = sx0 + 0.2 + i * (sx1 - sx0 - 0.4) / 3; rb(mSofa, a + 0.01, a + (sx1 - sx0 - 0.4) / 3 - 0.01, Y0 + 0.42, Y0 + 0.55, sz0 + 0.02, sz1 - 0.24, 0.06); rb(mSofa, a + 0.03, a + (sx1 - sx0 - 0.4) / 3 - 0.03, Y0 + 0.5, Y0 + 0.86, sz1 - 0.38, sz1 - 0.22, 0.08); }
    { const g = new THREE.PlaneGeometry(1.7, 2.3).rotateX(-PI / 2).translate(-3.15, Y0 + 0.006, -3.95); conVis(g, ...vS); add(mAlf, g); }
    caja(mMueble, -3.6, -2.7, Y0 + 0.36, Y0 + 0.4, -4.1, -3.55, 1, vS); for (const [x, z] of [[-3.55, -4.05], [-2.75, -4.05], [-3.55, -3.6], [-2.75, -3.6]]) caja(mMueble, x - 0.02, x + 0.02, Y0, Y0 + 0.36, z - 0.02, z + 0.02, 1, vS);
    { const lx = -1.98, lz = -2.2; const g1 = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20).translate(lx, Y0 + 0.015, lz); conVis(g1, ...vS); add(mMetI, g1);
      const g2 = new THREE.CylinderGeometry(0.012, 0.012, 1.45, 8).translate(lx, Y0 + 0.75, lz); conVis(g2, ...vS); add(mMetI, g2);
      const g3 = new THREE.CylinderGeometry(0.16, 0.22, 0.3, 24, 1, true).translate(lx, Y0 + 1.55, lz); conVis(g3, ...vS); add(mPantalla, g3); }
    { const g = new THREE.CylinderGeometry(0.2, 0.26, 0.2, 24, 1, true).translate(-3.2, YK - 0.55, -3.2); conVis(g, ...vS); add(mPantalla, g); const g2 = new THREE.CylinderGeometry(0.004, 0.004, 0.45, 5).translate(-3.2, YK - 0.225, -3.2); conVis(g2, ...vS); add(mMetI, g2); }
    for (const s of [-1, 1]) {      // cortinas recogidas a los lados de la ventana
      const g = new THREE.PlaneGeometry(0.42, 2.45, 16, 4), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 0.035 * Math.sin((x + 0.21) / 0.42 * PI * 6) * (0.6 + 0.4 * Math.sin(p.getY(i) * 2))); }
      g.computeVertexNormals(); g.translate(s < 0 ? HU.v_baja_izq.x0 - 0.12 : HU.v_baja_izq.x1 + 0.12, Y0 + 1.33, -MUR - 0.12); conVis(g, ...vS); add(mCortina, g);
    }
    caja(mMetI, HU.v_baja_izq.x0 - 0.4, HU.v_baja_izq.x1 + 0.4, 2.58, 2.6, -MUR - 0.14, -MUR - 0.1, 1, vS);
    // planta en un rincón
    { const g = new THREE.CylinderGeometry(0.16, 0.12, 0.34, 16).translate(-4.45, Y0 + 0.17, -1.0); conVis(g, ...vS); add(mMueble, g);
      for (let i = 0; i < 7; i++) { const a = i * 2.4, g2 = new THREE.SphereGeometry(0.16, 8, 6).scale(1, 1.6, 1).translate(-4.45 + 0.1 * Math.cos(a), Y0 + 0.62 + 0.12 * h1(i), -1.0 + 0.1 * Math.sin(a)); conVis(g2, ...vS); add(mPlanta, g2); } }
  }

  // --- pasillo, escalera y cocina (el fondo, oscuro y con humo)
  const hsP = [HU.puerta];
  const holP = (x, y, z) => cl(0.1 + 0.85 * sm(1.2, 2.75, y) + 0.3 * sm(-2.5, -4.8, z) + 0.6 * sm(2.0, 3.5, y));
  const vP = [hsP, holP];
  plano(mIS, 1.2, 4.7, '+y', 0, Y0, -2.65, hsP, (x, y, z) => 0.18 + 0.4 * sm(-1.5, -4.8, z));
  plano(mIT, 1.2, 4.7, '-y', 0, YK, -2.65, hsP, () => 0.95);
  plano(mIP, 1.2, YK - Y0, '+z', 0, (Y0 + YK) / 2, -5.0, hsP, holP);
  plano(mIP, 3.5, YK - Y0, '-x', 0.6, (Y0 + YK) / 2, -2.05, hsP, holP);
  plano(mIP, 0.8, YK - 2.2, '-x', 0.6, (2.2 + YK) / 2, -4.2, hsP, holP);
  plano(mIP, 0.4, YK - Y0, '-x', 0.6, (Y0 + YK) / 2, -4.8, hsP, holP);
  plano(mIP, 0.9, YK - Y0, '+x', -0.6, (Y0 + YK) / 2, -0.75, hsP, holP);
  for (const [z, o2] of [[-4.6, '+z'], [-3.8, '-z']]) plano(mIP, 0.12, 2.2 - Y0, o2, 0.66, (Y0 + 2.2) / 2, z, hsP, holP);
  plano(mIP, 0.12, 0.8, '-y', 0.66, 2.2, -4.2, hsP, holP); plano(mIS, 0.12, 0.8, '+y', 0.66, Y0, -4.2, hsP, () => 0.6);
  plano(mIP, 0.1, 2.25 - Y0, '-z', -0.55, (Y0 + 2.25) / 2, -MUR - 0.001, hsP, holP); plano(mIP, 0.1, 2.25 - Y0, '-z', 0.55, (Y0 + 2.25) / 2, -MUR - 0.001, hsP, holP);
  plano(mIP, 1.2, YK - 2.25, '-z', 0, (2.25 + YK) / 2, -MUR - 0.001, hsP, holP);
  { const a = Math.atan2(ST.tab, ST.paso), l = (ST.z0 + 5.0) / Math.cos(a) + 0.1, g = new THREE.BoxGeometry(0.06, 0.07, l).rotateX(a)
      .translate(-0.61, (yNariz(ST.z0) + yNariz(-5.0)) / 2 + 0.09 + 0.035 / Math.cos(a), (ST.z0 - 5.0) / 2); R.uvMundo(g, 1); conVis(g, hsP, () => 0.6); add(mMueble, g); }
  { // pared bajo la escalera (hasta la zanca)
    const g = new THREE.PlaneGeometry(5.0 + ST.z0, 1, 14, 6).rotateY(PI / 2), p = g.attributes.position;
    g.translate(-0.6, 0.5, (ST.z0 - 5.0) / 2);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = p.getY(i); p.setY(i, Y0 + t * (Math.min(YK, yNariz(z) + 0.09) - Y0)); }
    g.computeVertexNormals(); R.uvMundo(g, 2); conVis(g, hsP, holP); add(mIP, g);
  }
  // peldaños, pasamanos y balaustres
  for (let i = 0; i < ST.n; i++) { const z1 = ST.z0 - i * ST.paso, top = Y0 + (i + 1) * ST.tab; caja(mEsc, -1.6, -0.62, top - 0.42, top, z1 - ST.paso, z1 + 0.02, 1, [hsP, (x, y, z) => cl(0.25 + 0.7 * sm(1.5, 3.0, y))]); }
  { const A = V(-0.64, yNariz(ST.z0) + 0.9, ST.z0 + 0.05), B = V(-0.64, yNariz(-5.0) + 0.9, -5.0); const g = new THREE.CylinderGeometry(0.025, 0.025, A.distanceTo(B), 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); conVis(g, hsP, () => 0.6); add(mMueble, g);
    for (let z = ST.z0 - 0.06; z > -5.0; z -= 0.13) { const g2 = new THREE.BoxGeometry(0.016, 0.9, 0.016).translate(-0.64, yNariz(z) + 0.09 + 0.405, z); R.uvMundo(g2, 1); conVis(g2, hsP, () => 0.6); add(mMetI, g2); } }
  // hueco de la escalera
  const holE = (x, y) => cl(0.3 + 0.8 * sm(1.0, 3.0, y));
  plano(mIP, 5.6 + ST.z0 + 0.0, 5.85 - Y0, '+x', -1.6, (Y0 + 5.85) / 2, (ST.z0 - 5.6) / 2, hsP, holE);
  plano(mIP, 1.0, 5.85 - Y0, '+z', -1.1, (Y0 + 5.85) / 2, -5.6, hsP, holE);
  plano(mIP, 1.0, YK - Y0, '-z', -1.1, (Y0 + YK) / 2, ST.z0, hsP, holE);
  plano(mIT, 1.0, 0.7, '-y', -1.1, YK, -1.55, hsP, holE);
  plano(mIP, 1.0, 5.85 - YK, '-z', -1.1, (YK + 5.85) / 2, -1.9, hsP, holE);
  plano(mIP, 3.7, 5.85 - YK, '-x', -0.6, (YK + 5.85) / 2, -3.75, hsP, holE);
  plano(mIT, 1.0, 3.7, '-y', -1.1, 5.85, -3.75, hsP, holE);
  plano(mIS, 1.0, 0.6, '+y', -1.1, Y1, -5.3, hsP, holE);
  // cocina (detrás del hueco del fondo a la derecha): negra
  const COC = { x0: 0.72, x1: 4.0, z0: -6.4, z1: -3.7 }, holK = () => 0.85;
  plano(mQS, COC.x1 - COC.x0, COC.z1 - COC.z0, '+y', (COC.x0 + COC.x1) / 2, Y0, (COC.z0 + COC.z1) / 2, [], holK);
  plano(mQ, COC.x1 - COC.x0, COC.z1 - COC.z0, '-y', (COC.x0 + COC.x1) / 2, YK, (COC.z0 + COC.z1) / 2, [], holK);
  plano(mQ, COC.x1 - COC.x0, YK - Y0, '+z', (COC.x0 + COC.x1) / 2, (Y0 + YK) / 2, COC.z0, [], holK);
  plano(mQ, COC.x1 - COC.x0, YK - Y0, '-z', (COC.x0 + COC.x1) / 2, (Y0 + YK) / 2, COC.z1, [], holK);
  plano(mQ, COC.z1 - COC.z0, YK - Y0, '-x', COC.x1, (Y0 + YK) / 2, (COC.z0 + COC.z1) / 2, [], holK);
  plano(mQ, 1.8, YK - Y0, '+x', COC.x0, (Y0 + YK) / 2, -5.5, [], holK); plano(mQ, 0.1, YK - Y0, '+x', COC.x0, (Y0 + YK) / 2, -3.75, [], holK);
  plano(mQ, 0.8, YK - 2.2, '+x', COC.x0, (2.2 + YK) / 2, -4.2, [], holK);
  caja(mQ, 1.2, 3.95, Y0, Y0 + 0.88, COC.z0, COC.z0 + 0.6, 1, [[], holK]); caja(mQ, 1.2, 3.95, Y0 + 1.45, Y0 + 2.1, COC.z0, COC.z0 + 0.35, 1, [[], holK]);
  caja(mQ, 3.35, 3.95, Y0, Y0 + 0.88, COC.z0 + 0.6, -4.3, 1, [[], holK]);

  // --- cuarto de abajo a la derecha (humo)
  const hsB = [HU.v_baja_der], holB = (x, y) => cl(0.5 + 0.45 * sm(0.9, 2.6, y));
  cuarto({ s: mQS, t: mQ, p: mQ }, 0.72, 4.7, Y0, YK, -3.55, -MUR, hsB, holB);
  caja(mQ, 3.3, 4.65, Y0 + 0.72, Y0 + 0.76, -3.5, -2.8, 1, [hsB, holB]); for (const [x, z] of [[3.35, -3.45], [4.6, -3.45], [3.35, -2.85], [4.6, -2.85]]) caja(mQ, x - 0.02, x + 0.02, Y0, Y0 + 0.72, z - 0.02, z + 0.02, 1, [hsB, holB]);
  caja(mQ, 1.0, 2.0, Y0, Y0 + 0.45, -3.5, -1.5, 1, [hsB, holB]);

  // --- arriba: los dos cuartos quemados y el del perro
  const holQ = (x, y) => cl(0.55 + 0.35 * sm(Y1 + 0.6, 5.6, y));
  const Rai = { x0: -4.7, x1: -1.75, z0: -4.2, z1: -MUR }, Rac = { x0: -0.6, x1: 1.2, z0: -3.3, z1: -MUR }, Rad = { x0: 1.35, x1: 4.7, z0: -4.2, z1: -MUR };
  cuarto({ s: mQS, t: mQ, p: mQ }, Rai.x0, Rai.x1, Y1, 5.85, Rai.z0, Rai.z1, [HU.v_alta_izq], holQ);
  cuarto({ s: mQS, t: mQ, p: mQ }, Rac.x0, Rac.x1, Y1, 5.85, Rac.z0, Rac.z1, [HU.v_alta_cen], holQ);
  { const vq = [[HU.v_alta_izq], holQ];       // restos: somier quemado, viguetas del techo caídas
    caja(mQex, -4.6, -3.2, Y1, Y1 + 0.32, -3.9, -1.9, 1); caja(mQex, -4.62, -4.55, Y1, Y1 + 0.9, -3.95, -1.85, 1);
    const g = new THREE.BoxGeometry(0.08, 0.12, 3.2).rotateX(0.62).translate(-2.6, 4.55, -2.4); add(mQex, g);
    const g2 = new THREE.BoxGeometry(0.06, 0.1, 2.6).rotateX(-0.4).rotateY(0.3).translate(-3.6, 4.9, -2.9); add(mQex, g2);
    caja(mQex, -0.4, 1.0, Y1, Y1 + 0.25, -3.1, -2.2, 1); const g3 = new THREE.BoxGeometry(0.07, 0.11, 2.3).rotateX(0.75).translate(0.45, 4.6, -1.9); add(mQex, g3);
    for (let i = 0; i < 14; i++) { const a = h1(i * 3.1), b2 = h1(i * 5.7), x = i < 8 ? -4.5 + 2.6 * a : -0.5 + 1.6 * a, z = i < 8 ? -4.0 + 3.5 * b2 : -3.1 + 2.6 * b2;
      const gg = new THREE.BoxGeometry(0.1 + 0.25 * h1(i), 0.03 + 0.05 * h1(i * 2), 0.08 + 0.3 * h1(i * 9)).rotateY(h1(i * 4) * 3).translate(x, Y1 + 0.03, z); add(mQex, gg); } void vq; }
  // el cuarto del perro: humo, persiana a media altura, película de hollín en el cristal
  const hsD = [{ ...HU.v_alta_der, y1: HU.v_alta_der.y1 - PERS_D * (HU.v_alta_der.y1 - HU.v_alta_der.y0) }], holD = (x, y) => cl(0.42 + 0.45 * sm(4.3, 5.8, y));
  cuarto({ s: mIS, t: mIT, p: mIP }, Rad.x0, Rad.x1, Y1, 5.85, Rad.z0, Rad.z1, hsD, holD);
  caja(mMueble, 1.4, 2.0, Y1, Y1 + 2.2, -4.15, -2.6, 1, [hsD, holD]);
  caja(mMueble, 2.5, 4.1, Y1, Y1 + 0.45, -4.15, -2.1, 1, [hsD, holD]); caja(mSofa, 2.55, 4.05, Y1 + 0.45, Y1 + 0.62, -4.1, -2.15, 1, [hsD, holD]);
  { const g = new THREE.PlaneGeometry(Rad.x1 - Rad.x0, 5.85 - Y1).translate((Rad.x0 + Rad.x1) / 2, (Y1 + 5.85) / 2, -1.6); add(mHumo, g);
    const g2 = new THREE.PlaneGeometry(4.0, YK - Y0).translate(2.7, (Y0 + YK) / 2, -1.7); add(mHumo, g2); }

  // ================================================================ JARDÍN, VALLA, ACERA, CALZADA
  const pl = (mat, x0, x1, z0, z1, y, m = 2) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2); R.uvMundo(g, m); return add(mat, g); };
  pl(mHierba, -150, 150, -60, 4.85, 0, 2.2); pl(mHierba, -150, 150, 16.25, 70, 0, 2.2);
  pl(mBaldosa, -0.6, 0.6, 1.8, 4.85, 0.015, 1.2);
  pl(mBaldosa, -5.6, -1.6, 0, 0.6, 0.012, 1.2); pl(mBaldosa, 1.6, 5.6, 0, 0.6, 0.012, 1.2);
  pl(mBaldosa, 5.0, 5.6, -9.6, 0, 0.012, 1.2); pl(mBaldosa, -5.6, -5.0, -9.6, 0, 0.012, 1.2); pl(mBaldosa, -5.0, 5.0, -9.6, -9.0, 0.012, 1.2);
  pl(mBaldosa, 5.6, 7.9, -7.5, 4.85, 0.013, 1.2);
  pl(mAcera, -150, 150, 5.1, 6.85, 0, 2); pl(mAcera, -150, 150, 14.15, 16.0, 0, 2);
  caja(mBord, -150, 150, YC - 0.12, 0.004, 6.85, 7.0, 0.9); caja(mBord, -150, 150, YC - 0.12, 0.004, 14.0, 14.15, 0.9);
  pl(mAsf, -150, 150, 7.0, 14.0, YC, 3.5);
  for (let x = -147; x < 150; x += 7.5) { const g = new THREE.PlaneGeometry(3.0, 0.12).rotateX(-PI / 2).translate(x, YC + 0.003, 10.5); add(mPint, g); }
  for (const z of [7.25, 13.75]) { const g = new THREE.PlaneGeometry(300, 0.1).rotateX(-PI / 2).translate(0, YC + 0.003, z); add(mPint, g); }
  { const g = new THREE.PlaneGeometry(1600, 1600).rotateX(-PI / 2).translate(0, -0.3, 0); R.uvMundo(g, 7); add(mLejos, g); }
  pl(mAsf, -150, 150, -48, -41, -0.01, 3.5);

  // --- valla: murete con albardilla, pilares y verja; puertas
  const verjaPanel = (x0, x1, z, y0, y1) => {
    caja(mHierro, x0, x1, y1 - 0.045, y1, z - 0.02, z + 0.02, 1); caja(mHierro, x0, x1, y0, y0 + 0.04, z - 0.02, z + 0.02, 1);
    for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.12) { caja(mHierro, x - 0.009, x + 0.009, y0, y1 + 0.06, z - 0.009, z + 0.009, 1); }
  };
  const valla = (x0, x1, zz, huecosV, op = {}) => {    // zz: cara de dentro del murete (el murete va de zz a zz + 0.25)
    const z0 = zz, z1 = zz + 0.25, zc = (z0 + z1) / 2, pilares = [x0];
    for (let x = x0 + 2.6; x < x1 - 1; x += 2.6) pilares.push(x); pilares.push(x1);
    const tramos = []; let a = x0;
    for (const [h0, h1_] of huecosV) { tramos.push([a, h0]); a = h1_; } tramos.push([a, x1]);
    for (const [ta, tb] of tramos) {
      if (tb - ta < 0.05) continue;
      caja(op.mMur || mRev, ta, tb, -0.05, 0.6, z0, z1, 1.5); caja(mSill, ta - 0.01, tb + 0.01, 0.6, 0.65, z0 - 0.03, z1 + 0.03, 1);
      const ps = [ta, ...pilares.filter(x => x > ta + 0.6 && x < tb - 0.6), tb];
      for (let i = 0; i < ps.length; i++) {
        const px = cl(ps[i], ta + 0.2, tb - 0.2);
        caja(op.mMur || mRev, px - 0.2, px + 0.2, -0.05, 1.78, z0 - 0.075, z1 + 0.075, 1); caja(mSill, px - 0.23, px + 0.23, 1.78, 1.84, z0 - 0.105, z1 + 0.105, 1);
        if (op.barras !== false && i < ps.length - 1) { const nx = cl(ps[i + 1], ta + 0.2, tb - 0.2); if (nx - px > 0.5) verjaPanel(px + 0.2, nx - 0.2, zc, 0.65, 1.55); }
      }
    }
  };
  valla(-8.5, 8.5, 4.85, [[-0.55, 0.55], [4.5, 8.0]]);
  // puerta peatonal abierta hacia el jardín (bisagras en el pilar de la derecha)
  conM(M4(0.55, 0, 4.975, -1.45), () => {
    caja(mHierro, -1.06, 0, 0.05, 0.09, -0.02, 0.02, 1); caja(mHierro, -1.06, 0, 1.56, 1.6, -0.02, 0.02, 1); caja(mHierro, -1.06, -1.02, 0.05, 1.6, -0.02, 0.02, 1); caja(mHierro, -0.04, 0, 0.05, 1.6, -0.02, 0.02, 1);
    for (let x = -0.98; x < -0.05; x += 0.12) caja(mHierro, x - 0.009, x + 0.009, 0.09, 1.66, -0.009, 0.009, 1);
    caja(mHierro, -1.02, -0.04, 0.8, 0.83, -0.015, 0.015, 1); caja(mMetal, -1.0, -0.96, 1.0, 1.13, 0.02, 0.05, 1);
  });
  // puerta de coche corredera, cerrada (chapa abajo, barrotes arriba), con su carril
  { const x0 = 4.5, x1 = 8.0, z = 4.975;
    caja(mHierro, x0, x1, 0.06, 0.95, z - 0.012, z + 0.012, 1); verjaPanel(x0 + 0.02, x1 - 0.02, z, 0.95, 1.6);
    for (const x of [x0, x1 - 0.05]) caja(mHierro, x, x + 0.05, 0.03, 1.62, z - 0.025, z + 0.025, 1);
    caja(mHierro, x0, x1, 0.02, 0.07, z - 0.03, z + 0.03, 1); caja(mMetal, x0 - 0.1, x1 + 0.1, 0.0, 0.02, z - 0.015, z + 0.015, 1); }
  // buzón en el pilar izquierdo de la puerta y armario eléctrico
  caja(mHierro, -0.95, -0.62, 1.05, 1.38, 5.1 + 0.075, 5.1 + 0.16, 1);
  caja(mSill, -0.98, -0.59, 1.38, 1.4, 5.17, 5.19, 1);

  // --- setos de arizónica entre parcelas (tarjetas de ramas) y setos lejanos (cajas)
  const tRamas = await texRamas();
  const mHoja = new THREE.MeshStandardMaterial({ map: tRamas, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true, color: new THREE.Color(0.62, 0.74, 0.55) });
  const A_SETO = { pos: [], nor: [], uv: [], col: [], idx: [] };
  const tarjeta = (A, base, up, side, w, h, nrm, ao) => {
    const k0 = A.pos.length / 3, P4 = [base.clone().addScaledVector(side, -w / 2), base.clone().addScaledVector(side, w / 2), base.clone().addScaledVector(side, w / 2).addScaledVector(up, h), base.clone().addScaledVector(side, -w / 2).addScaledVector(up, h)];
    const UV4 = [[0.02, 0], [0.98, 0], [0.98, 1], [0.02, 1]];
    P4.forEach((q, i) => { A.pos.push(q.x, q.y, q.z); A.uv.push(...UV4[i]); const nn = typeof nrm === 'function' ? nrm(q) : nrm; A.nor.push(nn.x, nn.y, nn.z); const a = typeof ao === 'function' ? ao(q) : ao; A.col.push(a, a, a); });
    A.idx.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
  };
  const geoDe = A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3)); g.setIndex(A.idx); return g; };
  const seto = (x0, x1, z0, z1, h, sd) => {
    caja(mSeto, x0 + 0.08, x1 - 0.08, 0, h - 0.12, z0 + 0.08, z1 - 0.08, 1);
    const lx = x1 - x0, lz = z1 - z0; let k = 0;
    const caras = [[V(1, 0, 0), lz, h], [V(-1, 0, 0), lz, h], [V(0, 0, 1), lx, h], [V(0, 0, -1), lx, h], [V(0, 1, 0), Math.max(lx, lz), Math.min(lx, lz)]];
    for (const [nn, a, b] of caras) {
      const n = Math.round(a * b * 2.6);
      for (let i = 0; i < n; i++) {
        k++; const u = h1(sd * 31 + k * 1.37), v = h1(sd * 17 + k * 2.71);
        let p;
        if (nn.y > 0.5) p = V(x0 + (lx >= lz ? u * lx : v * lx), h - 0.15, z0 + (lx >= lz ? v * lz : u * lz));
        else if (nn.x !== 0) p = V(nn.x > 0 ? x1 - 0.12 : x0 + 0.12, v * (h - 0.35), z0 + u * lz);
        else p = V(x0 + u * lx, v * (h - 0.35), nn.z > 0 ? z1 - 0.12 : z0 + 0.12);
        const up = nn.y > 0.5 ? V((h1(k * 3.3) - 0.5) * 0.9, 1, (h1(k * 4.4) - 0.5) * 0.9).normalize() : nn.clone().multiplyScalar(0.55).add(V((h1(k * 3.3) - 0.5) * 0.6, 0.75, (h1(k * 4.4) - 0.5) * 0.6)).normalize();
        const side = new THREE.Vector3().crossVectors(up, nn.y > 0.5 ? V(h1(k) - 0.5, 0, h1(k * 2) - 0.5).normalize() : nn).normalize().applyAxisAngle(up, (h1(k * 7.7) - 0.5) * 1.2);
        const s = 0.55 + 0.25 * h1(k * 9.1), nrm = nn.clone().add(V(0, 0.35, 0)).normalize();
        tarjeta(A_SETO, p, up, side, s, s * 1.05, nrm, q => 0.45 + 0.55 * cl(q.y / h) * (0.85 + 0.3 * h1(k * 5.5)));
      }
    }
  };
  seto(-8.85, -8.15, -18, 4.6, 2.0, 1); seto(8.15, 8.85, -18, 4.6, 2.1, 2);
  const setoLejos = (x0, x1, z0, z1, h) => { const g = new THREE.BoxGeometry(x1 - x0, h, z1 - z0, 1, 1, 1).translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2); R.uvMundo(g, 1.2); add(mSetoN, g); };

  // --- caseta de perro (madera, tejadillo a dos aguas de tela asfáltica), cuenco y pelota mordida
  const CAS = V(-3.6, 0, 2.55), CAS_R = 0.32;
  const MC = M4(CAS.x, 0, CAS.z, CAS_R);
  if (o.perro !== false) conM(MC, () => {       // sin perro (vídeo del humo): ni caseta, ni cuenco, ni pelota
    const W = 0.9, D = 0.7, Hw = 0.55, Hr = 0.82, e = 0.022;
    for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) caja(mMadera, x - 0.03, x + 0.03, 0, 0.06, z - 0.03, z + 0.03, 1);
    caja(mMadera, -W / 2, W / 2, 0.06, 0.085, -D / 2, D / 2, 1);
    muro(mMadera, -W / 2, W / 2, 0.085, Hw, D / 2 - e, D / 2, [{ x0: -0.17, x1: 0.17, y0: 0.085, y1: 0.47 }], 1);
    caja(mMadera, -W / 2, W / 2, 0.085, Hw, -D / 2, -D / 2 + e, 1);
    caja(mMadera, -W / 2, -W / 2 + e, 0.085, Hw, -D / 2 + e, D / 2 - e, 1); caja(mMadera, W / 2 - e, W / 2, 0.085, Hw, -D / 2 + e, D / 2 - e, 1);
    for (const zz of [D / 2 - e, -D / 2]) {      // frontones
      const s = new THREE.Shape([new THREE.Vector2(-W / 2, Hw), new THREE.Vector2(W / 2, Hw), new THREE.Vector2(0, Hr)]);
      const g = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }); g.translate(0, 0, zz); R.uvMundo(g, 1); add(mMadera, g);
    }
    caja(mMadera, -0.2, 0.2, 0.47, 0.5, D / 2, D / 2 + 0.012, 1); caja(mMadera, -0.2, -0.17, 0.085, 0.5, D / 2, D / 2 + 0.012, 1); caja(mMadera, 0.17, 0.2, 0.085, 0.5, D / 2, D / 2 + 0.012, 1);
    const ang = Math.atan2(Hr - Hw, W / 2), lr = Math.hypot(W / 2, Hr - Hw) + 0.1;
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(lr, 0.025, D + 0.16).translate(s * lr / 2, 0, 0).rotateZ(-s * ang).translate(0, Hr + 0.012, 0); R.uvMundo(g, 1); add(mTela, g);
    }
    caja(mTela, -0.03, 0.03, Hr + 0.005, Hr + 0.04, -D / 2 - 0.08, D / 2 + 0.08, 1);
    const fo = new THREE.BoxGeometry(W - 2 * e - 0.004, Hw - 0.09, D - 2 * e - 0.004).translate(0, (Hw + 0.085) / 2, 0); add(mOscuro, fo);
  });
  // cuenco de acero delante de la puerta y la pelota de tenis mordida
  const posCas = (x, y, z) => V(x, y, z).applyMatrix4(MC);
  const CUEN = posCas(0.06, 0, 0.72), PEL = posCas(0.42, 0.033, 0.9);
  if (o.perro !== false) { const pr = [[0, 0.002], [0.1, 0.002], [0.108, 0.006], [0.085, 0.062], [0.078, 0.066], [0.074, 0.064], [0.088, 0.012], [0.0, 0.012]].map(([r, h]) => new THREE.Vector2(r, h));
    const g = new THREE.LatheGeometry(pr, 32).translate(CUEN.x, 0, CUEN.z); add(mMetal, g); }
  if (o.perro !== false) { const g = new THREE.SphereGeometry(0.033, 24, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), d = 1 - 0.18 * Math.max(0, Math.sin(v.x * 90 + 1) * Math.sin(v.y * 80) - 0.4) - 0.1 * sm(0.015, 0.03, v.z); p.setXYZ(i, v.x * d, v.y * d, v.z * d); }
    g.computeVertexNormals(); g.translate(PEL.x, PEL.y, PEL.z);
    add(new THREE.MeshStandardMaterial({ color: 0xa9b04e, roughness: 1, normalMap: R.pbr('tela_traje').normalMap }), g); }
  // macetas en el porche
  for (const [x, z, s] of [[-1.12, 0.42, 0.95], [1.15, 0.42, 1.05]]) { const pt = await R.objeto('potted_plant_02'); pt.position.set(x, YP, z); pt.scale.setScalar(s); pt.rotation.y = x; G.add(pt); }

  // ================================================================ CALLE: farolas, hidrante, papelera, armario, tapas, postes
  const objs = [];
  const poner = async (n, x, y, z, ry = 0, s = 1) => { const ob = await R.objeto(n); ob.position.set(x, y, z); ob.rotation.y = ry; ob.scale.setScalar(s); G.add(ob); objs.push(ob); return ob; };
  await poner('street_lamp_01', -9.05, 0, 6.3, PI / 2); await poner('street_lamp_01', 9.05, 0, 6.3, PI / 2);
  for (const [x, z, r] of [[-34, 6.5, PI / 2], [34, 6.5, PI / 2], [-21, 14.5, -PI / 2], [17, 14.5, -PI / 2], [51, 14.5, -PI / 2], [-55, 14.5, -PI / 2]]) await poner('street_lamp_01', x, 0, z, r);
  await poner('fire_hydrant', -12.6, 0, 6.35, 0.4); await poner('metal_trash_can', 13.3, 0, 6.45, 1.1);
  await poner('utility_box_01', -6.6, 0, 5.33, 0); await poner('water_manhole_cover', -4.5, YC + 0.005, 10.9, 0.3); await poner('water_manhole_cover', 12.5, YC + 0.005, 8.8, 1.1);
  for (const x of [-3.4, 3.4]) { cil(mHierro, 0.18, 0.05, x, 0, 6.3, 20, 0.15); cil(mPoste, 0.022, 1.0, x, 0.05, 6.3, 10); for (const y of [0.35, 0.75]) cil(mRojo, 0.0225, 0.1, x, y, 6.3, 10); }

  // ================================================================ VECINOS
  const TINTES = [0xf4eee2, 0xf1e1c3, 0xefd3b9, 0xe9e6de, 0xf3e7c6, 0xe7d8c8].map(c => new THREE.Color(c));
  const chaletSimple = (cx, cz, ry, k, op = {}) => {
    const a = 9 + 1.2 * h1(k * 3.1), f = 8 + 1.5 * h1(k * 5.3), hx = a / 2, ye = 6.0 + 0.15 * h1(k * 7);
    COL = TINTES[k % TINTES.length];
    conM(M4(cx, 0, cz, ry), () => {
      const hs = [];
      for (let p = 0; p < 2; p++) for (let i = 0; i < 3; i++) {
        const xc = -hx + a * (i + 0.5) / 3, pu = p === 0 && i === (k % 2 ? 1 : 0), w = pu ? 1.0 : 1.3;
        hs.push({ x0: xc - w / 2, x1: xc + w / 2, y0: pu ? 0.15 : p ? 3.95 : 0.95, y1: p ? 5.15 : 2.25, pu });
      }
      muro(mRevN, -hx, hx, -0.05, ye, -0.3, 0, hs, 2);
      caja(mRevN, -hx, -hx + 0.3, -0.05, ye, -f, -0.3, 2); caja(mRevN, hx - 0.3, hx, -0.05, ye, -f, -0.3, 2); caja(mRevN, -hx + 0.3, hx - 0.3, -0.05, ye, -f, -f + 0.3, 2);
      for (const h of hs) {
        if (h.pu) { caja(mMarco, h.x0, h.x1, h.y0, h.y1, -0.2, -0.15, 1); caja(mSill, h.x0 - 0.05, h.x1 + 0.05, 0, 0.15, -0.3, 0.3, 1); continue; }
        ventana(h, { hojas: 2, cristal: mCristN, pers: 0.15 + 0.6 * h1(k * 13 + h.x0 * 3 + h.y0), mSill, mAlu: mAluN, mPers: mPersN });
        if (h.y0 < 2 && k % 3 === 0) reja(h);
        caja(mCristN, h.x0, h.x1, h.y0, h.y1, -0.31, -0.3, 1);
      }
      caja(mZoc, -hx - 0.03, hx + 0.03, -0.05, 0.6, -f - 0.03, 0.03, 1.5);
      const ao = 0.45, yt = ye + 0.14;
      caja(mRevN, -hx - ao, hx + ao, ye, yt, -0.3, ao, 1); caja(mRevN, -hx - ao, hx + ao, ye, yt, -f - ao, -f + 0.3, 1);
      caja(mRevN, -hx - ao, -hx + 0.3, ye, yt, -f + 0.3, -0.3, 1); caja(mRevN, hx - 0.3, hx + ao, ye, yt, -f + 0.3, -0.3, 1);
      tejado(mTejaN, -hx - ao - 0.05, hx + ao + 0.05, -f - ao - 0.05, ao + 0.05, yt, 0.3 + 0.04 * h1(k));
      if (k % 2 === 0) { caja(mRevN, -1.4, 1.4, 2.95, 3.13, 0, 1.0, 1); verjaPanel(-1.35, 1.35, 0.96, 3.13, 4.08); }
      for (const [s, z0] of [[1, -2.0], [-1, -5.0]]) { conM(M4(s * hx, 0, z0, s * PI / 2), () => { caja(mPersN, -0.6, 0.6, 3.95, 5.15, -0.012, 0.006, 1); caja(mAluN, -0.65, 0.65, 5.15, 5.3, -0.01, 0.03, 1); caja(mSill, -0.65, 0.65, 3.91, 3.95, -0.01, 0.05, 1); }); }
      if (op.valla !== false) valla(-8.5, 8.5, 4.85, k % 2 ? [[-0.55 + a / 6 - hx + a / 6, 0.55 + a / 6 - hx + a / 6], [4.5, 8.0]] : [[-hx + a / 6 - 0.55, -hx + a / 6 + 0.55], [4.5, 8.0]], { mMur: mRevN, barras: op.barras });
      if (op.valla !== false) { for (const s of [-1, 1]) caja(op.barras === false ? mRevN : mHierro, 4.5, 8.0, op.barras === false ? -0.05 : 0.06, op.barras === false ? 1.5 : 1.55, 4.96, 4.99, 1); }
    });
    COL = null;
  };
  if (o.vecinos) {
    for (const [x, k] of [[-17, 1], [17, 2], [-34, 3], [34, 4], [-51, 5], [51, 6], [-68, 7], [68, 8], [-85, 9], [85, 10]]) chaletSimple(x + 0.3 * h1(k), 0, 0, k, { barras: Math.abs(x) < 45 });
    for (const [x, k] of [[-25.5, 11], [-8.5, 12], [8.5, 13], [25.5, 14], [-42.5, 15], [42.5, 16], [-59.5, 17], [59.5, 18], [76.5, 19], [-76.5, 20]]) chaletSimple(x, 21.1, PI, k, { barras: Math.abs(x) < 45 });
    for (const [x, k] of [[-25.5, 21], [-8.5, 22], [8.5, 23], [25.5, 24], [-42.5, 25], [42.5, 26], [-59.5, 27], [59.5, 28]]) chaletSimple(x, -36, PI, k, { valla: false });
    for (const [x, k] of [[-17, 31], [0, 32], [17, 33], [-34, 34], [34, 35], [-51, 36], [51, 37]]) chaletSimple(x, -53, 0, k, { valla: false });
    for (let x = -127.5; x <= 127.5; x += 17) { if (Math.abs(x) < 9) continue; setoLejos(x - 0.35, x + 0.35, -18, 4.6, 1.9); }
    for (let x = -119; x <= 119; x += 17) setoLejos(x - 0.35, x + 0.35, 16.5, 38, 1.9);
    setoLejos(-127.5, 127.5, -18.35, -17.65, 1.9);
  }

  // ================================================================ PINOS PIÑONEROS (copa en parasol de tarjetas de ramas)
  let pinos = null;
  if (o.arboles) {
    const pinoGeo = sd => {
      const H = 12, yc = 7.6, Rc = 4.4, cima = V(0.7, yc - 0.4, 0.25), mad = [];
      const tramo = (A, B, r0, r1) => { const d = B.clone().sub(A), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, 9, 1).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); R.uvMundo(g, 1.0); mad.push(g); };
      const pts = [V(0, -0.3, 0), V(0.2, 2.4, 0.08), V(0.5, 4.8, 0.18), cima];
      for (let i = 0; i < 3; i++) tramo(pts[i], pts[i + 1], 0.3 - i * 0.06, 0.24 - i * 0.06);
      const A = { pos: [], nor: [], uv: [], col: [], idx: [] }, cen = V(0.7, yc + 0.2, 0.25);
      for (let b = 0; b < 6; b++) { const az = b / 6 * 2 * PI + sd, tip = V(cima.x + Math.cos(az) * 2.6, yc + 0.6 + 0.4 * h1(sd + b), cima.z + Math.sin(az) * 2.6); tramo(cima, tip, 0.12, 0.05); }
      const N = 190;
      for (let k = 0; k < N; k++) {
        const az = k * 2.39996 + sd, r = Rc * Math.sqrt((k + 0.5) / N), capa = h1(sd * 7 + k) < 0.3 ? -0.55 : 0;
        const y = yc + 1.5 * (1 - (r / Rc) ** 2) + capa + 0.25 * (h1(k * 3.3 + sd) - 0.5);
        const p = V(cen.x + Math.cos(az) * r, y - 0.35, cen.z + Math.sin(az) * r);
        const rad = V(Math.cos(az), 0, Math.sin(az)), up = rad.clone().multiplyScalar(0.55 * r / Rc).add(V((h1(k * 5.1) - 0.5) * 0.5, 0.9, (h1(k * 6.3) - 0.5) * 0.5)).normalize();
        const side = new THREE.Vector3().crossVectors(up, rad).normalize().applyAxisAngle(up, (h1(k * 7.7) - 0.5) * 2.0);
        const s = 1.45 + 0.6 * h1(k * 9.1);
        tarjeta(A, p, up, side, s, s * 0.95, q => q.clone().sub(V(cen.x, yc - 1.0, cen.z)).normalize().add(V(0, 0.4, 0)).normalize(), q => 0.5 + 0.5 * sm(yc - 0.6, yc + 1.4, q.y));
      }
      return { madera: mergeGeometries(mad.map(g => g.toNonIndexed())), copa: geoDe(A) };
    };
    const SITIOS = [[-6.2, -13.5], [5.5, -15.5], [-14.5, 2.2], [21, -12], [-12, 34.5], [6.5, 33], [24, 35.5], [-26, -10], [30, 2.5], [-30, 30], [42, -8], [0, -28]];
    const mCort = R.pbr('corteza_pino', {});
    const gp = [pinoGeo(1.3), pinoGeo(4.1)];
    pinos = gp.map((g, v) => {
      const L2 = SITIOS.filter((_, i) => i % 2 === v), mk = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, L2.length); im.castShadow = im.receiveShadow = true; G.add(im); return im; };
      const im1 = mk(g.madera, mCort), im2 = mk(g.copa, mHoja), m = new THREE.Matrix4();
      L2.forEach(([x, z], i) => { const s = 0.8 + 0.35 * h1(x * 3 + z), ry = h1(x + z * 7) * 6.28; m.compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s * (0.9 + 0.2 * h1(x * 9)), s)); im1.setMatrixAt(i, m); im2.setMatrixAt(i, m); });
      return [im1, im2];
    });
  }
  add(mHoja, geoDe(A_SETO));

  // ================================================================ fundir por material
  const DIM = { uv: 2, aVis: 1, aHol: 1, color: 3 }, DEF = { uv: 0, aVis: 1, aHol: 0, color: 1 };
  let tris = 0;
  for (const [mat, geos] of L) {
    const need = mat.userData.attrs || ['position', 'normal', 'uv'].concat(mat.vertexColors ? ['color'] : []);
    const gs = geos.map(g0 => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      for (const k of Object.keys(g.attributes)) if (!need.includes(k)) g.deleteAttribute(k);
      for (const k of need) if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * DIM[k]).fill(DEF[k]), DIM[k]));
      g.morphAttributes = {}; g.clearGroups(); return g;
    });
    const geo = mergeGeometries(gs); if (!geo) { console.log('ERROR fundir', mat.name, need); continue; }
    const me = new THREE.Mesh(geo, mat); me.castShadow = !mat.userData.sinSombra; me.receiveShadow = true;
    if (mat.transparent) me.renderOrder = 2;
    G.add(me); tris += geo.attributes.position.count / 3;
  }

  // ================================================================ CINTA POLICIAL (ondea con el viento; solo depende de t)
  const CI = { sop: [-9.05, -3.4, 3.4, 9.05], ys: [1.04, 0.97, 0.97, 1.04], z: 6.3, w: 0.075, n: 240 };
  const nC = CI.n, pC = new Float32Array((nC + 1) * 6), nCn = new Float32Array((nC + 1) * 6), uC = new Float32Array((nC + 1) * 4), iC = [];
  for (let i = 0; i <= nC; i++) { const x = CI.sop[0] + (CI.sop[3] - CI.sop[0]) * i / nC; uC.set([x / 0.32, 0, x / 0.32, 1], i * 4); if (i < nC) { const a = i * 2; iC.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(pC, 3)); gC.setAttribute('normal', new THREE.BufferAttribute(nCn, 3)); gC.setAttribute('uv', new THREE.BufferAttribute(uC, 2)); gC.setIndex(iC);
  const cinta = new THREE.Mesh(gC, mCinta); cinta.castShadow = cinta.receiveShadow = true; cinta.frustumCulled = false; G.add(cinta);
  function moverCinta(t) {
    for (let i = 0; i <= nC; i++) {
      const x = CI.sop[0] + (CI.sop[3] - CI.sop[0]) * i / nC; let j = 0; while (j < 2 && x > CI.sop[j + 1]) j++;
      const Ls = CI.sop[j + 1] - CI.sop[j], u = (x - CI.sop[j]) / Ls, b = 4 * u * (1 - u);
      const y = CI.ys[j] + (CI.ys[j + 1] - CI.ys[j]) * u - 0.03 * Ls * b + 0.022 * b * Math.sin(1.9 * t + 0.8 * x);
      const z = CI.z + b * (0.07 * Math.sin(0.83 * t + 0.45 * x + j) + 0.014 * Math.sin(3.7 * t + 2.3 * x));
      const ph = Math.sqrt(b) * (0.45 * Math.sin(1.6 * t + 1.7 * x + j * 2.1) + 0.22 * Math.sin(3.9 * t - 3.1 * x));
      const cy = Math.cos(ph) * CI.w / 2, cz = Math.sin(ph) * CI.w / 2;
      pC.set([x, y - cy, z - cz, x, y + cy, z + cz], i * 6); nCn.set([0, -Math.sin(ph), Math.cos(ph), 0, -Math.sin(ph), Math.cos(ph)], i * 6);
    }
    gC.attributes.position.needsUpdate = true; gC.attributes.normal.needsUpdate = true;
  }
  moverCinta(0);

  // ================================================================ API
  const cajaCuarto = (r, y0, y1) => new THREE.Box3(V(r.x0, y0, r.z0), V(r.x1, y1, r.z1));
  const hueco = (nombre, tipo, cuartoB) => { const h = HU[nombre]; return { nombre, centro: V((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, 0), normal: V(0, 0, 1), w: h.x1 - h.x0, h: h.y1 - h.y0, tipo, cuarto: cuartoB }; };
  const huecos = [
    hueco('v_alta_izq', 'llamas', cajaCuarto(Rai, Y1, 5.85)), hueco('v_alta_cen', 'llamas', cajaCuarto(Rac, Y1, 5.85)),
    hueco('v_alta_der', 'tras_cristal', cajaCuarto(Rad, Y1, 5.85)), hueco('v_baja_der', 'humo', new THREE.Box3(V(0.72, Y0, -3.55), V(4.7, YK, -MUR))),
    hueco('puerta', 'puerta', new THREE.Box3(V(-0.6, Y0, -5.0), V(0.6, YK, -MUR))),
  ];
  function alturaSuelo(x, z) {
    if (z > 7.0 && z < 14.0) return YC;
    if (x > -5 && x < 5 && z > -9 && z < 0) return Y0;
    if (x > -1.6 && x < 1.6 && z >= 0 && z < 1.8) return YP;
    return 0;
  }
  function set(t, cam, rend) { moverCinta(t); }
  console.log(`chalet: ${Math.round(tris)} triángulos fundidos, ${L.size} materiales`);
  return {
    G, E, set, sombraTam, alturaSuelo, huecos,
    puertaUmbral: V(0, YP, 0.12), bomberoPuerta: V(0, YP, 0.2), bomberoRotY: PI,
    pasilloFondo: V(0.05, 1.2, -4.75), pasilloHueco: { centro: V(0.6, (Y0 + 2.2) / 2, -4.2), normal: V(-1, 0, 0), w: 0.8, h: 2.2 - Y0 }, pasilloTecho: YK,
    ventanaPerro: V(3.0, (HU.v_alta_der.y0 + HU.v_alta_der.y1) / 2, 0), salon: V(-3.2, Y0 + 1.0, -3.0),
    cristalFondo: 0.168, correa: V(0.87, 1.25, 0.03), caseta: CAS.clone(), casetaPuerta: posCas(0, 0.25, 0.36), cuenco: CUEN.clone(), pelota: PEL.clone(),
    verjaPuerta: V(0, 0.83, 4.975), duenoSitio: V(0.35, 0, 6.75),
    curiososSitios: [V(-7.5, 0, 15.1), V(-5.2, 0, 15.5), V(-2.6, 0, 15.0), V(-0.4, 0, 15.6), V(1.9, 0, 15.2), V(4.6, 0, 15.5), V(-10.6, 0, 6.2), V(-11.6, 0, 5.6), V(10.4, 0, 5.9), V(11.8, 0, 6.5)],
    autobombaSitio: { pos: V(7, YC, 10.5), rotY: 0 }, mandoSitio: V(0.15, YP, 1.5),
    medidas: { Y0, Y1, YE, YT, YR, YP, YC, techoBajo: YK, muro: MUR },
    materiales: { persianasQuemadas: persianasQ }, pinos,
  };
}
