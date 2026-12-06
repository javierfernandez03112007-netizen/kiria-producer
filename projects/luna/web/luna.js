// «El programa de la Luna»: LA LUNA Y EL MÓDULO LUNAR «ÁGUILA» (Apolo 11, 20 de julio de 1969). Pieza luna.js.
//   alarma   (CLAVE) «1969»: el módulo baja sobre la Luna con el motor de descenso encendido (en el vacío el chorro casi no se ve), su
//            sombra dura en el suelo, cielo negro y un solo Sol bajo; en «alarma», corte DENTRO de la cabina: el teclado y la pantalla del
//            ordenador (DSKY) con la luz PROG encendida y «1202» parpadeando en los segmentos verdes (hasta el final del plano).
//   aterriza (CLAVE) «+7 MIN»: un plato baja sobre el polvo con la sonda arrastrándose, toca en «houston», el motor se apaga y el polvo
//            (que en el vacío vuela en línea recta y cae enseguida) se asienta; en «base», la Base Tranquilidad: el módulo posado y la
//            Tierra pequeña, azul y blanca, sobre el horizonte.
// Exporta moduloLunar(S, detalle) (metros, +y arriba, platos en y = 0; userData.motor(k)) y sueloLunar(S) (sin luz: quien lo usa pone
// su Sol; las sombras de los cráteres valen para cualquier dirección del Sol) para ordenador.js.
// Medidas del módulo (LM-5): etapa de descenso octogonal de 4,2 m entre caras y 1,65 m de alto; platos de 0,94 m a 9,4 m en diagonal;
// sondas de 1,73 m en tres patas (la de la escalera no la lleva desde el Apolo 11); cabina de 2,34 m; alto total ≈ 7 m.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ruido, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const dirSol = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

// ================================================================== LUZ DE LA LUNA
// Un solo Sol duro y bajo (Apolo 11: ≈ 11° sobre el horizonte) y nada más: el cielo es negro. El regolito apenas devuelve luz a las
// sombras (son casi negras), pero el suelo iluminado sí alumbra el módulo por debajo: eso va en el mapa de entorno propio (envLuna).
const SOL_I = 3.4;          // irradiancia del Sol (unidades de three)
const ALB = 0.30;           // albedo del regolito en el render (gris neutro)
const SOL_EL0 = 13 * PI / 180;

// ================================================================== RUIDO
const PERM = (() => { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd(i * 1.77 + 3.1) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } const o = new Uint8Array(512); for (let i = 0; i < 512; i++) o[i] = p[i & 255]; return o; })();
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, X = xi & 255, Y = yi & 255;
  const a = PERM[PERM[X] + Y], b = PERM[PERM[X + 1] + Y], c = PERM[PERM[X] + Y + 1], d = PERM[PERM[X + 1] + Y + 1];
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv) / 255;
}
function fbm(x, y, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * (vn(x * f + i * 19.1, y * f + i * 7.3) - 0.5); f *= 2.02; a *= 0.5; } return s; }
function vn3(x, y, z) { return (vn(x + z * 1.618, y - z * 0.73) + vn(y * 1.13 - z * 0.91 + 31.7, x * 0.87 + z * 1.27 - 12.1)) * 0.5; }
function fbm3(x, y, z, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * (vn3(x * f + i * 5.1, y * f, z * f - i * 3.7) - 0.5); f *= 2.03; a *= 0.5; } return s; }

// ================================================================== TEXTURAS PROCEDURALES (una vez)
const TEXC = {};
function lienzo(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texCanvas(c, srgb = false) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

// Lámina aislante arrugada (kapton aluminizado). Una lámina estrujada y vuelta a estirar es un mosaico de facetas casi planas, de tamaños
// muy distintos, con pliegues rectos entre ellas: tres escalas de facetas de Voronoi (≈ 22 × 40 cm alargadas, 8 cm y 2,5 cm) cuyas
// inclinaciones se suman (las grandes inclinan más: así brillan a la vez zonas enteras, como en las fotos) y pliegues algo más mates y
// oscuros. La textura cubre 2 × 2 m (repeat 0,5 sobre UV en metros).
function texLamina(N, sem) {
  const key = `lam${N}_${sem}`; if (TEXC[key]) return TEXC[key];
  const escala = (nx, ny, s0, tilt) => {
    const S = new Float32Array(nx * ny * 6);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, h = s0 * 7919 + k * 1.37;
      const a = rnd(h * 1.31) * 2 * PI, m = tilt * (0.15 + 0.85 * Math.sqrt(rnd(h * 2.97)));
      S.set([(i + 0.08 + 0.84 * rnd(h * 3.11)) / nx, (j + 0.08 + 0.84 * rnd(h * 5.73)) / ny, Math.cos(a) * m, Math.sin(a) * m, rnd(h * 7.71), rnd(h * 4.41)], k * 6);
    }
    return { S, nx, ny, px: N / nx };
  };
  const E = [escala(9, 5, sem, 0.34), escala(25, 25, sem + 50, 0.17), escala(80, 80, sem + 90, 0.075)];
  const vor = (e, u, v, out) => {
    const { S, nx, ny } = e, ci = Math.floor(u * nx), cj = Math.floor(v * ny); let d1 = 9, d2 = 9, k1 = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const o = (((cj + dj + ny) % ny) * nx + ((ci + di + nx) % nx)) * 6;
      let dx = S[o] - u, dy = S[o + 1] - v; dx = (dx - Math.round(dx)) * nx; dy = (dy - Math.round(dy)) * ny;
      const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; k1 = o; } else if (d < d2) d2 = d;
    }
    out[0] = k1; out[1] = (Math.sqrt(d2) - Math.sqrt(d1)) * e.px; return out;     // distancia al pliegue, en píxeles
  };
  const cN = lienzo(N), cR = lienzo(N), cC = lienzo(N);
  const iN = cN.getContext('2d').createImageData(N, N), iR = cR.getContext('2d').createImageData(N, N), iC = cC.getContext('2d').createImageData(N, N);
  const o0 = [0, 0], o1 = [0, 0], o2 = [0, 0];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N;
    vor(E[0], u, v, o0); vor(E[1], u, v, o1); vor(E[2], u, v, o2);
    const A = E[0].S, B = E[1].S, C = E[2].S, a = o0[0], b = o1[0], c = o2[0];
    const e0 = sm(o0[1], 0, 3), e1 = sm(o1[1], 0, 2.5), e2 = sm(o2[1], 0, 1.5);
    // junto al pliegue mediano la faceta se dobla algo más (el filo de un pliegue brilla distinto)
    const nx = A[a + 2] + B[b + 2] * (1.3 - 0.3 * e1) + C[c + 2], ny = A[a + 3] + B[b + 3] * (1.3 - 0.3 * e1) + C[c + 3], l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
    iN.data[i] = (nx / l * 0.5 + 0.5) * 255; iN.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; iN.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; iN.data[i + 3] = 255;
    const r = cl(0.17 + 0.20 * A[a + 4] + 0.08 * B[b + 4] + 0.04 * C[c + 4] + 0.14 * (1 - e1) + 0.10 * (1 - e0) + 0.05 * (1 - e2)) * 255;
    iR.data[i] = iR.data[i + 1] = iR.data[i + 2] = r; iR.data[i + 3] = 255;
    const cc = cl(0.84 + 0.10 * A[a + 5] + 0.05 * B[b + 5] - 0.12 * (1 - e1) - 0.08 * (1 - e0) - 0.04 * (1 - e2)) * 255;
    iC.data[i] = iC.data[i + 1] = iC.data[i + 2] = cc; iC.data[i + 3] = 255;
  }
  cN.getContext('2d').putImageData(iN, 0, 0); cR.getContext('2d').putImageData(iR, 0, 0); cC.getContext('2d').putImageData(iC, 0, 0);
  const T = { normal: texCanvas(cN), rough: texCanvas(cR), color: texCanvas(cC, true) };
  for (const k in T) T[k].repeat.set(0.5, 0.5);
  return (TEXC[key] = T);
}

// Paneles de la etapa de ascenso (aluminio con imprimación gris clara): juntas, filas de remaches, cada panel algo combado y de un tono
function texPaneles(N, sem) {
  const key = `pan${N}_${sem}`; if (TEXC[key]) return TEXC[key];
  const h = new Float32Array(N * N).fill(0.5), rough = new Float32Array(N * N).fill(0.5), col = new Float32Array(N * N).fill(1);
  let s = sem * 101 + 7, y0 = 0;
  while (y0 < N) {
    const hh = Math.min(N - y0, Math.round(N * (0.22 + 0.24 * rnd(s++)))); let x0 = 0;
    while (x0 < N) {
      const ww = Math.min(N - x0, Math.round(N * (0.2 + 0.26 * rnd(s++))));
      const tono = 0.92 + 0.12 * rnd(s++), ru = 0.34 + 0.22 * rnd(s++), comba = 0.010 + 0.014 * rnd(s++);
      for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) {
        const u = (x - x0) / ww, v = (y - y0) / hh, i = y * N + x;
        const borde = Math.min(x - x0, x0 + ww - 1 - x, y - y0, y0 + hh - 1 - y);
        let z = 0.5 + comba * Math.sin(PI * u) * Math.sin(PI * v) + 0.006 * fbm(x / N * 14 + sem, y / N * 14, 3);
        if (borde < 1.5) z -= 0.05;                                   // junta
        const rem = borde > 3 && borde < 6.5 && ((x - x0 + y - y0) % 11 === 0) && (borde === 4 || borde === 5);
        if (rem) z += 0.03;                                            // remache
        h[i] = z; rough[i] = ru + (borde < 2 ? 0.15 : 0); col[i] = tono * (borde < 1.5 ? 0.84 : 1);
      }
      x0 += ww;
    }
    y0 += hh;
  }
  const cN = lienzo(N), cR = lienzo(N), cC = lienzo(N);
  const iN = cN.getContext('2d').createImageData(N, N), iR = cR.getContext('2d').createImageData(N, N), iC = cC.getContext('2d').createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x - 1 + N) % N]) * 6, dy = (h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x]) * 6;
    const l = Math.hypot(dx, dy, 1), j = i * 4;
    iN.data[j] = (-dx / l * 0.5 + 0.5) * 255; iN.data[j + 1] = (dy / l * 0.5 + 0.5) * 255; iN.data[j + 2] = (1 / l * 0.5 + 0.5) * 255; iN.data[j + 3] = 255;
    iR.data[j] = iR.data[j + 1] = iR.data[j + 2] = cl(rough[i]) * 255; iR.data[j + 3] = 255;
    iC.data[j] = iC.data[j + 1] = iC.data[j + 2] = cl(col[i] * 0.85) * 255; iC.data[j + 3] = 255;
  }
  cN.getContext('2d').putImageData(iN, 0, 0); cR.getContext('2d').putImageData(iR, 0, 0); cC.getContext('2d').putImageData(iC, 0, 0);
  return (TEXC[key] = { normal: texCanvas(cN), rough: texCanvas(cR), color: texCanvas(cC, true) });
}

// variación de tono del suelo a varias escalas (tres ruidos que se repiten, uno por canal)
function texVariacion() {
  if (TEXC.var) return TEXC.var;
  const N = 256, a = ruido(N, N, 64, 4, 11), b = ruido(N, N, 32, 4, 23), c = ruido(N, N, 16, 4, 37);
  const cv = lienzo(N), g = cv.getContext('2d'), im = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { im.data[i * 4] = a[i] * 255; im.data[i * 4 + 1] = b[i] * 255; im.data[i * 4 + 2] = c[i] * 255; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = texCanvas(cv); t.minFilter = THREE.LinearMipmapLinearFilter;
  return (TEXC.var = t);
}

// La Tierra vista desde la Luna: océanos azul oscuro, nubes blancas en remolinos y franjas, algo de tierra parda y los casquetes
function texTierra() {
  if (TEXC.tierra) return TEXC.tierra;
  const W = 512, H = 256, cv = lienzo(W, H), g = cv.getContext('2d'), im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lon = (x + 0.5) / W * 2 * PI, lat = (0.5 - (y + 0.5) / H) * PI;
    const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
    const tierra = fbm3(px * 1.7 + 3, py * 1.7, pz * 1.7, 5) + 0.06 * Math.cos(lat * 2.2);
    let r = 0.025, gg = 0.075, b = 0.21;                                           // océano
    if (tierra > 0.055) { const k = fbm3(px * 6, py * 6, pz * 6, 3); r = 0.36 + 0.12 * k; gg = 0.31 + 0.08 * k; b = 0.20 + 0.04 * k; }   // tierra parda
    const sw = fbm3(px * 2.3 - 7, py * 2.3, pz * 2.3, 3) * 2.2;
    let nube = fbm3(px * 3.2 + Math.sin(py * 6 + sw) * 0.6, py * 5.0 + sw, pz * 3.2, 6) + 0.10 * Math.cos(lat * 6.0) + 0.06;
    nube = sm(nube, 0.0, 0.26);
    if (Math.abs(lat) > 1.22) nube = Math.max(nube, sm(Math.abs(lat), 1.22, 1.32));   // hielo de los polos
    r = lerp(r, 0.92, nube); gg = lerp(gg, 0.93, nube); b = lerp(b, 0.95, nube);
    const i = (y * W + x) * 4; im.data[i] = Math.pow(r, 1 / 2.2) * 255; im.data[i + 1] = Math.pow(gg, 1 / 2.2) * 255; im.data[i + 2] = Math.pow(b, 1 / 2.2) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return (TEXC.tierra = t);
}

// ================================================================== ENTORNO PROPIO: cielo negro y suelo gris iluminado
// Lo que reflejan la lámina dorada y el metal del módulo: arriba, negro; abajo, el regolito al sol (más claro mirando hacia abajo,
// porque el polvo devuelve la luz casi por igual en todas direcciones). Se usa en los materiales del módulo, así no depende del HDRI.
let ENV = null;
function envLuna(renderer) {
  if (ENV) return ENV;
  const W = 128, H = 64, d = new Float32Array(W * H * 4), mu0 = Math.sin(SOL_EL0);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = (j + 0.5) / H, y = Math.sin((v - 0.5) * PI);
    let L = 0;
    if (y < 0) { const mu = -y; L = ALB / PI * SOL_I * mu0 * 2 / (mu0 + mu) * 0.9 * sm(mu, 0, 0.04); }
    d.set([L, L, L, 1], (j * W + i) * 4);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return ENV;
}

// ================================================================== EL REGOLITO A LA LUZ DEL SOL (sombreador)
// La Luna no es mate «de Lambert»: el polvo devuelve la luz hacia donde vino y casi igual mire uno de donde mire (ley de Lommel-Seeliger),
// por eso con el Sol bajo el llano no se ve oscuro y las sombras son negras y duras. Además, las sombras de los cráteres (horizonte de
// cada vértice en 8 direcciones, calculado una vez) valen para cualquier dirección del Sol.
const LS_GLSL = `
#if NUM_DIR_LIGHTS > 0
{
  vec3 Ld = directionalLights[ 0 ].direction, Vd = normalize( vViewPosition );
  float mu0 = max( dot( normal, Ld ), 0.0 ), mu = max( dot( normal, Vd ), 0.0 );
  float al = acos( clamp( dot( Ld, Vd ), -1.0, 1.0 ) );
  float fase = ( 1.0 + 0.45 * exp( -al * 10.0 ) ) * ( 1.0 - 0.30 * al );
  float ls = 2.0 / max( mu0 + mu, 0.22 ) * fase;
  #ifdef HORIZONTE
  vec3 Lw = normalize( ( vec4( Ld, 0.0 ) * viewMatrix ).xyz );
  float f8 = atan( Lw.z, Lw.x ) / ( PI / 4.0 ); f8 = f8 < 0.0 ? f8 + 8.0 : f8;
  vec4 d0 = abs( f8 - vec4( 0.0, 1.0, 2.0, 3.0 ) ), d1 = abs( f8 - vec4( 4.0, 5.0, 6.0, 7.0 ) );
  d0 = min( d0, 8.0 - d0 ); d1 = min( d1, 8.0 - d1 );
  float tanH = dot( vH0, max( 1.0 - d0, 0.0 ) ) + dot( vH1, max( 1.0 - d1, 0.0 ) );
  float tanE = Lw.y / max( length( Lw.xz ), 1e-3 );
  float hor = smoothstep( tanH - 0.04, tanH + 0.04, tanE );
  reflectedLight.directDiffuse *= hor; reflectedLight.directSpecular *= hor;
  #endif
  reflectedLight.directDiffuse *= ls;
  reflectedLight.indirectDiffuse += BRDF_Lambert( diffuseColor.rgb ) * directionalLights[ 0 ].color * 0.022;
}
#endif
`;
function lunarizar(m, horizonte) {
  m.onBeforeCompile = sh => {
    sh.uniforms.tVar = { value: texVariacion() };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n#ifdef HORIZONTE\nattribute vec4 aHor0, aHor1; varying vec4 vH0, vH1;\n#endif')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        { vec4 wp = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          #endif
          vWP = ( modelMatrix * wp ).xyz; }
        #ifdef HORIZONTE
        vH0 = aHor0; vH1 = aHor1;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tVar; varying vec3 vWP;\n#ifdef HORIZONTE\nvarying vec4 vH0, vH1;\n#endif')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float v1 = texture2D( tVar, vWP.xz / 71.0 ).r, v2 = texture2D( tVar, vWP.xz / 17.3 + 0.37 ).g, v3 = texture2D( tVar, vWP.xz / 4.1 + 0.71 ).b;
          diffuseColor.rgb *= 0.80 + 0.28 * v1 + 0.16 * ( v2 - 0.5 ) + 0.10 * ( v3 - 0.5 ); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LS_GLSL);
  };
  if (horizonte) m.defines = { HORIZONTE: '' };
  m.customProgramCacheKey = () => 'regolito' + (horizonte ? 'H' : '');
  return m;
}

// ================================================================== GEOMETRÍA
const Y1 = V(0, 1, 0);
const noIdx = g => (g.index ? g.toNonIndexed() : g);
// UV en metros proyectando cada triángulo según su normal (como una caja)
function uvCaja(g, m = 1) {
  g = noIdx(g); const P = g.attributes.position, uv = new Float32Array(P.count * 2), a = V(), b = V(), c = V(), n = V(), e = V();
  for (let t = 0; t < P.count; t += 3) {
    a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2);
    n.subVectors(c, b).cross(e.subVectors(a, b));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    [a, b, c].forEach((p, k) => { let u, v; if (ay >= ax && ay >= az) { u = p.x; v = p.z; } else if (ax >= az) { u = p.z; v = p.y; } else { u = p.x; v = p.y; } uv[(t + k) * 2] = u / m; uv[(t + k) * 2 + 1] = v / m; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// lotes por material: todo lo fijo de un material se funde en una sola malla
class Lote {
  constructor() { this.g = {}; }
  add(k, geo, m) {
    geo = noIdx(geo); if (m) geo.applyMatrix4(m);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) uvCaja(geo, 1);
    for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
    geo.clearGroups(); (this.g[k] = this.g[k] || []).push(geo); return this;
  }
  mallas(M, G, sombra = true) { const o = {}; for (const k in this.g) { const m = new THREE.Mesh(mergeGeometries(this.g[k], false), M[k]); m.castShadow = sombra; m.receiveShadow = true; G.add(m); o[k] = m; } return o; }
}
const mtx = (p, q, s) => new THREE.Matrix4().compose(p || V(), q || new THREE.Quaternion(), s || V(1, 1, 1));
const qDe = (a, b) => new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
// cilindro de A a B (radio r0 en A, r1 en B), UV en metros (para la lámina)
function cil(A, B, r0, r1 = r0, seg = 14, abierto = false, m = 1) {
  const d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, abierto);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * PI * Math.max(r0, r1) / m, uv.getY(i) * L / m);
  g.translate(0, L / 2, 0); g.applyQuaternion(qDe(Y1, d)); g.translate(A.x, A.y, A.z); return g;
}
// cara abombada (manta aislante): paralelogramo p0 + u·U + v·W, subdividido y empujado hacia fuera
function cara(p0, U, W, bulto = 0.03, nu = 10, nv = 8, mUV = 1, sem = 0) {
  const n = U.clone().cross(W).normalize(), lu = U.length(), lw = W.length(), P = [], UV = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, b = bulto * Math.sin(PI * u) * Math.sin(PI * v) * (1 + 0.25 * (vn(u * 3 + sem, v * 3) - 0.5));
    const p = p0.clone().addScaledVector(U, u).addScaledVector(W, v).addScaledVector(n, b); P.push(p.x, p.y, p.z); UV.push(u * lu / mUV + sem * 0.37, v * lw / mUV);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// sólido de revolución alrededor de y: pts = [[r, y], …]
function rev(pts, n = 32, m = 1) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * PI * 0.5 / m, uv.getY(i) * 0.5 / m); return g; }
// prisma: polígono en el plano xy extruido de z0 a z1 (caras planas)
function prisma(poly, z0, z1, bisel = 0) {
  const s = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * bisel, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, z0 + bisel); return g;
}
function trozoGrupo(g, gi) { const r = noIdx(g), gr = r.groups.filter(x => x.materialIndex === gi), out = []; for (const x of gr) { const s = new THREE.BufferGeometry(); for (const k in r.attributes) { const A = r.attributes[k]; s.setAttribute(k, new THREE.BufferAttribute(A.array.slice(x.start * A.itemSize, (x.start + x.count) * A.itemSize), A.itemSize)); } out.push(s); } return mergeGeometries(out, false); }

// ================================================================== MATERIALES DEL MÓDULO
const MLM = {};
function materialesLM(S, det) {
  if (MLM[det]) return MLM[det];
  const N = det === 'alto' ? 1024 : 512, env = envLuna(S.renderer);
  const L1 = texLamina(N, 1), P = texPaneles(det === 'alto' ? 512 : 256, 3);
  const std = o => { const m = new THREE.MeshStandardMaterial(o); m.envMap = env; m.envMapIntensity = o.envMapIntensity ?? 1; return m; };
  const v2 = k => new THREE.Vector2(k, k);
  const M = {
    // kapton aluminizado: el «oro» ámbar del módulo. El aluminio de debajo es un espejo (metal) y el kapton de encima esparce algo de
    // luz ámbar (una parte difusa) y da el brillo blanco de un plástico; con arrugas de todos los tamaños
    oro: std({ color: new THREE.Color(0.86, 0.55, 0.19), metalness: 0.8, roughness: 1, roughnessMap: L1.rough, normalMap: L1.normal, normalScale: v2(1), map: L1.color }),
    oro2: std({ color: new THREE.Color(0.80, 0.50, 0.17), metalness: 0.8, roughness: 1, roughnessMap: L1.rough, normalMap: L1.normal, normalScale: v2(-0.85), map: L1.color }),
    // lámina negra (kapton negro): oscura pero con brillos de plástico
    negro: std({ color: 0x070707, metalness: 0, roughness: 0.8, roughnessMap: L1.rough, normalMap: L1.normal, normalScale: v2(0.9) }),
    // lámina plateada (inconel/mylar) de los escudos de calor y los tanques
    plata: std({ color: new THREE.Color(0.66, 0.66, 0.68), metalness: 0.9, roughness: 1, roughnessMap: L1.rough, normalMap: L1.normal, normalScale: v2(0.8), map: L1.color }),
    // etapa de ascenso: paneles y mantas gris claro, y las zonas pintadas de negro (alrededor de las ventanas)
    panel: std({ color: new THREE.Color(0.60, 0.60, 0.59), metalness: 0.25, roughness: 1, roughnessMap: P.rough, normalMap: P.normal, normalScale: v2(0.8), map: P.color }),
    panelN: std({ color: 0x0c0c0d, metalness: 0.1, roughness: 0.6 }),
    // tubos de las patas, escalera, mástiles: aluminio sin pulir (no cromado)
    metal: std({ color: 0x8e9093, metalness: 0.8, roughness: 0.52 }),
    metalOsc: std({ color: 0x3a3b3e, metalness: 1, roughness: 0.42 }),
    blanco: std({ color: 0xc9c9c6, metalness: 0, roughness: 0.55 }),
    cristal: std({ color: 0x020304, metalness: 0, roughness: 0.03, envMapIntensity: 1.6 }),
    // tobera del motor de descenso (extensión de niobio, gris oscuro). Sin luz propia: en el vacío el motor encendido no se ve brillar
    tobera: std({ color: 0x45464a, metalness: 0.85, roughness: 0.45 }),
    toberaIn: std({ color: 0x1c1c1e, metalness: 0.6, roughness: 0.6, side: THREE.BackSide }),
  };
  return (MLM[det] = M);   // sin onBeforeCompile: los materiales con los mismos mapas comparten programa (menos tiempo de compilación)
}

// ================================================================== EL MÓDULO LUNAR
// Ejes del módulo: +y arriba, +z hacia delante (la escotilla, el porche y la escalera), +x a la izquierda de la tripulación.
// Origen en el suelo, en el centro: los platos apoyan en y = 0 con las patas extendidas.
const DS = { a: 0.95, R: 2.1, y0: 1.55, y1: 3.20 };    // etapa de descenso: medio ancho de las caras principales, media anchura entre caras, alto
const PATA = { r: 4.45, A: 3.02, yJ: 0.25, sonda: 1.73 };
export function moduloLunar(S, detalle = 'alto') {
  const M = materialesLM(S, detalle), alto = detalle === 'alto';
  const G = new THREE.Group(); G.name = 'moduloLunar';
  const L = new Lote();
  const sg = alto ? 18 : 10;
  // ---------------------------------------------------------------- ETAPA DE DESCENSO: prisma octogonal envuelto en lámina
  const { a, R, y0, y1 } = DS, ym = 2.30;
  const oct = [[a, R], [R, a], [R, -a], [a, -R], [-a, -R], [-R, -a], [-R, a], [-a, R]];   // en xz, empezando por delante-izquierda
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = oct[i], [x1, z1] = oct[(i + 1) % 8];
    const principal = Math.abs(x0 - x1) < 1e-6 || Math.abs(z0 - z1) < 1e-6;
    const P0 = V(x0, y0, z0), U = V(x1 - x0, 0, z1 - z0);
    // las caras principales (las de las patas) en oro; las de las esquinas, negro arriba y oro abajo
    L.add(principal ? 'oro' : 'oro2', cara(P0.clone(), U.clone(), V(0, ym - y0, 0), 0.035, 10, 4, 1, i * 1.7));
    L.add(principal ? 'oro' : 'negro', cara(V(x0, ym, z0), U.clone(), V(0, y1 - ym, 0), 0.045, 10, 5, 1, i * 2.3 + 0.5));
    // cinta plateada en la junta
    L.add('plata', cara(V(x0, ym - 0.025, z0).addScaledVector(U.clone().cross(Y1).normalize().negate(), 0.04), U.clone(), V(0, 0.05, 0), 0.0, 2, 1, 1));
  }
  // cubierta de arriba y escudo de calor de abajo (lámina plateada y negra)
  const octS = new THREE.Shape(oct.map(([x, z]) => new THREE.Vector2(x, -z)));
  { const g = new THREE.ShapeGeometry(octS); g.rotateX(-PI / 2); g.translate(0, y1 + 0.03, 0); L.add('oro2', uvCaja(g, 1)); }
  { const g = new THREE.ShapeGeometry(octS); g.rotateX(PI / 2); g.translate(0, y0, 0); L.add('plata', uvCaja(g, 1)); }
  // escudo de la base alrededor de la tobera (algo más bajo, negro)
  L.add('negro', rev([[0.0, 0], [1.2, 0], [1.25, 0.06], [0.0, 0.06]], 24), mtx(V(0, y0 - 0.12, 0)));
  // herrajes donde se sujetan las patas (arriba de las caras principales)
  for (let k = 0; k < 4; k++) {
    const phi = k * PI / 2, d = V(Math.sin(phi), 0, Math.cos(phi));
    L.add('negro', new THREE.BoxGeometry(0.34, 0.26, 0.22), mtx(d.clone().multiplyScalar(R + 0.08).setY(PATA.A + 0.02), new THREE.Quaternion().setFromAxisAngle(Y1, phi)));
  }
  // MOTOR DE DESCENSO: cámara y tobera (la extensión asoma por debajo)
  const perfil = []; for (let i = 0; i <= 16; i++) { const t = i / 16; perfil.push([0.24 + (0.74 - 0.24) * Math.pow(t, 0.62), y0 + 0.75 - t * 1.25]); }
  const gTob = rev(perfil.slice().reverse(), sg + 14); const tob = new THREE.Mesh(gTob, M.tobera); tob.castShadow = true; G.add(tob);
  const tobIn = new THREE.Mesh(gTob, M.toberaIn); G.add(tobIn);
  { const g = new THREE.TorusGeometry(0.745, 0.012, 6, 48); g.rotateX(PI / 2); g.translate(0, y0 + 0.75 - 1.25, 0); L.add('metalOsc', g); }
  // ---------------------------------------------------------------- PATAS: puntal principal, dos secundarios, tirantes, plato y sonda
  const sondas = [], platos = [];
  for (let k = 0; k < 4; k++) {
    const phi = k * PI / 2, d = V(Math.sin(phi), 0, Math.cos(phi)), s = V(Math.cos(phi), 0, -Math.sin(phi));
    const A = d.clone().multiplyScalar(R + 0.12).setY(PATA.A), B = d.clone().multiplyScalar(PATA.r - 0.02).setY(PATA.yJ);
    const J = lerpV(A, B, 0.70);
    L.add('oro2', cil(A, lerpV(A, B, 0.62), 0.085, 0.085, sg));                 // cilindro exterior del amortiguador (forrado)
    L.add('metal', cil(lerpV(A, B, 0.58), B, 0.058, 0.058, sg));               // cilindro interior
    L.add('negro', cil(lerpV(A, B, 0.60), lerpV(A, B, 0.64), 0.095, 0.095, sg)); // collar
    for (const e of [-1, 1]) {
      const E = d.clone().multiplyScalar(R).addScaledVector(s, e * 0.80).setY(y0 + 0.05);
      L.add('oro2', cil(E, J, 0.05, 0.045, sg - 4));                            // puntal secundario
      const T0 = lerpV(E, J, 0.5), T1 = d.clone().multiplyScalar(R).addScaledVector(s, e * 0.18).setY(y0 + 0.02);
      L.add('metal', cil(T1, T0, 0.024, 0.024, 8));                              // tirante del despliegue
    }
    L.add('metal', new THREE.SphereGeometry(0.075, 12, 8), mtx(J));
    // plato: cuenco poco hondo con el borde levantado y la rótula arriba
    const F = d.clone().multiplyScalar(PATA.r);
    const gPlato = rev([[0.0, 0.0], [0.30, 0.008], [0.42, 0.035], [0.47, 0.085], [0.465, 0.12], [0.43, 0.132], [0.22, 0.16], [0.09, 0.178], [0.0, 0.185]], alto ? 40 : 24, 0.7);
    const pl = new THREE.Mesh(gPlato, M.oro2); pl.position.copy(F); pl.castShadow = pl.receiveShadow = true; G.add(pl); platos.push(pl);
    L.add('metal', new THREE.SphereGeometry(0.07, 12, 8), mtx(B));
    // sonda de contacto (1,73 m) bajo el plato, en las tres patas que no tienen escalera
    if (k !== 0) {
      const so = new THREE.Group(); so.position.copy(F).addScaledVector(d, 0.22).setY(0.03);
      const gS = cil(V(0, 0, 0), V(0, -PATA.sonda, 0), 0.016, 0.014, 8); const ms = new THREE.Mesh(gS, M.metal); ms.castShadow = true; so.add(ms);
      const pie = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6), M.metal); pie.position.y = -PATA.sonda; so.add(pie);
      so.userData.d = d.clone(); G.add(so); sondas.push(so);
    }
    // escalera en la pata delantera (sobre el puntal principal)
    if (k === 0) {
      const off = d.clone().multiplyScalar(0.13), dirL = B.clone().sub(A).normalize();
      const top = lerpV(A, B, 0.03).add(off), bot = lerpV(A, B, 0.80).add(off);
      for (const e of [-1, 1]) L.add('oro2', cil(top.clone().addScaledVector(s, e * 0.24), bot.clone().addScaledVector(s, e * 0.24), 0.022, 0.022, 8));
      for (let r = 0; r < 9; r++) { const p = lerpV(top, bot, (r + 0.6) / 9.6); L.add('metal', cil(p.clone().addScaledVector(s, -0.24), p.clone().addScaledVector(s, 0.24), 0.014, 0.014, 6)); }
      void dirL;
    }
  }
  // ---------------------------------------------------------------- ETAPA DE ASCENSO (gris claro, angulosa)
  const yA = y1 + 0.06;
  // cabina: prisma de cara delantera irregular (la «cara» del módulo) de z = 0,25 a 1,38
  const caraPoly = [[-0.56, yA + 0.30], [0.56, yA + 0.30], [1.04, yA + 0.72], [1.14, yA + 1.72], [0.80, yA + 2.30], [-0.80, yA + 2.30], [-1.14, yA + 1.72], [-1.04, yA + 0.72]];
  const zf = 1.38;
  const gCab = prisma(caraPoly, 0.25, zf, 0.02);
  L.add('panel', uvCaja(trozoGrupo(gCab, 1), 1.6));
  L.add('panel', uvCaja(trozoGrupo(gCab, 0), 1.6));
  // ventanas triangulares (ángulo recto arriba por dentro) sobre una máscara pintada de negro (contra los reflejos)
  const yv = yA + 1.62;
  { const mk = [[-0.98, yv + 0.66], [0.98, yv + 0.66], [0.92, yv + 0.26], [0.20, yv - 0.16], [-0.20, yv - 0.16], [-0.92, yv + 0.26]];
    const gm = new THREE.ShapeGeometry(new THREE.Shape(mk.map(([x, y]) => new THREE.Vector2(x, y)))); gm.translate(0, 0, zf + 0.004); L.add('panelN', uvCaja(gm, 1)); }
  for (const e of [-1, 1]) {
    const tri = [[e * 0.10, yv + 0.56], [e * 0.76, yv + 0.56], [e * 0.10, yv - 0.06]];
    const t2 = e > 0 ? tri : [tri[0], tri[2], tri[1]];
    const gv = new THREE.ShapeGeometry(new THREE.Shape(t2.map(([x, y]) => new THREE.Vector2(x, y)))); gv.translate(0, 0, zf + 0.012); L.add('cristal', gv);
    for (let q = 0; q < 3; q++) L.add('metal', cil(V(t2[q][0], t2[q][1], zf + 0.016), V(t2[(q + 1) % 3][0], t2[(q + 1) % 3][1], zf + 0.016), 0.019, 0.019, 6));   // marco claro: la ventana se lee sobre la máscara
  }
  // escotilla delantera (cuadrada) con su asa
  L.add('panel', new RoundedBoxGeometry(0.82, 0.82, 0.05, 2, 0.03), mtx(V(0, yA + 0.78, zf + 0.02)));
  L.add('metal', cil(V(0.22, yA + 0.62, zf + 0.06), V(0.22, yA + 0.92, zf + 0.06), 0.012, 0.012, 6));
  // parte central y de atrás
  const midPoly = [[-0.98, yA + 0.12], [0.98, yA + 0.12], [1.08, yA + 0.35], [1.08, yA + 1.95], [0.78, yA + 2.32], [-0.78, yA + 2.32], [-1.08, yA + 1.95], [-1.08, yA + 0.35]];
  L.add('panel', uvCaja(prisma(midPoly, -1.05, 0.27, 0.02), 1.6));
  // bahía de equipos de atrás (forrada de negro y oro)
  L.add('negro', uvCaja(new THREE.BoxGeometry(1.75, 1.35, 0.75), 1), mtx(V(0, yA + 0.92, -1.42)));
  L.add('oro', uvCaja(new THREE.BoxGeometry(1.55, 0.5, 0.6), 1), mtx(V(0, yA + 0.42, -1.86)));
  // tanques de combustible: bultos poco salientes a los lados, forrados de lámina plateada
  L.add('plata', new THREE.SphereGeometry(0.62, 16, 10), mtx(V(0.92, yA + 1.12, -0.36), null, V(0.42, 0.95, 1.0)));
  L.add('plata', new THREE.SphereGeometry(0.62, 16, 10), mtx(V(-0.95, yA + 1.05, -0.55), null, V(0.45, 0.9, 0.95)));
  // túnel de atraque arriba (con su anillo) y la ventana del techo
  L.add('oro', cil(V(0, yA + 2.25, -0.30), V(0, yA + 2.70, -0.30), 0.46, 0.42, sg + 6));
  L.add('metal', new THREE.TorusGeometry(0.43, 0.03, 8, 40).rotateX(PI / 2), mtx(V(0, yA + 2.70, -0.30)));
  L.add('panelN', cil(V(0, yA + 2.70, -0.30), V(0, yA + 2.73, -0.30), 0.40, 0.40, sg + 6));
  // radar de encuentro: plato sobre una horquilla, arriba delante
  {
    const base = V(0, yA + 2.32, 0.95), q = qDe(Y1, V(0, 0.75, 0.66));
    L.add('metal', cil(base, base.clone().add(V(0, 0.22, 0)), 0.06, 0.05, 10));
    const gD = rev([[0.0, 0.0], [0.12, 0.012], [0.22, 0.04], [0.31, 0.085], [0.30, 0.09], [0.0, 0.01]], 28); L.add('blanco', gD, mtx(base.clone().add(V(0, 0.28, 0.05)), q));
    L.add('metalOsc', cil(V(0, 0.0, 0), V(0, 0.18, 0), 0.025, 0.015, 8), mtx(base.clone().add(V(0, 0.28, 0.05)), q));
  }
  // antena de banda S orientable: mástil hacia arriba y fuera (lado derecho) con su plato
  {
    const b0 = V(-0.72, yA + 2.28, -0.05), b1 = V(-1.22, yA + 2.95, 0.05);
    L.add('metal', cil(b0, b1, 0.035, 0.03, 8));
    const gD = rev([[0.0, 0.0], [0.14, 0.014], [0.25, 0.045], [0.33, 0.09], [0.32, 0.095], [0.0, 0.012]], 28);
    L.add('blanco', gD, mtx(b1.clone().add(V(-0.05, 0.08, 0.05)), qDe(Y1, V(-0.35, 1, 0.45))));
  }
  // antenas de VHF (varillas) y las dos de banda S fijas (conos)
  L.add('metal', cil(V(0.62, yA + 2.30, -0.85), V(0.95, yA + 2.95, -0.95), 0.012, 0.008, 6));
  L.add('metal', cil(V(-0.4, yA + 0.16, -1.8), V(-0.7, yA - 0.4, -2.1), 0.012, 0.008, 6));
  L.add('blanco', new THREE.ConeGeometry(0.09, 0.22, 12), mtx(V(0.92, yA + 2.05, 1.05), qDe(Y1, V(0.4, 0.5, 0.7))));
  // GRUPOS DE TOBERAS DE CONTROL (RCS): cuatro, en las esquinas, cada uno con 4 toberas (arriba, abajo y dos de lado)
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const Q = V(sx * 1.52, yA + 1.80, sz > 0 ? 1.0 : -1.18);
    L.add('negro', uvCaja(new RoundedBoxGeometry(0.24, 0.34, 0.24, 2, 0.03), 1), mtx(Q, new THREE.Quaternion().setFromAxisAngle(Y1, PI / 4)));
    L.add('metal', cil(Q, V(sx * 1.02, yA + 1.75, Q.z * 0.8), 0.035, 0.035, 8));
    L.add('metal', cil(Q.clone().add(V(0, -0.1, 0)), V(sx * 1.05, yA + 1.35, Q.z * 0.75), 0.03, 0.03, 8));
    const tob = rev([[0.022, 0.0], [0.03, 0.03], [0.05, 0.12], [0.068, 0.2], [0.066, 0.205], [0.02, 0.02]], 16);
    for (const dir of [V(0, 1, 0), V(0, -1, 0), V(sx, 0, 0), V(0, 0, sz)]) L.add('metalOsc', tob.clone(), mtx(Q.clone().addScaledVector(dir, 0.13), qDe(Y1, dir)));
  }
  // porche y pasamanos (de la escotilla a la escalera)
  L.add('oro2', uvCaja(new THREE.BoxGeometry(0.86, 0.05, 0.75), 1), mtx(V(0, yA - 0.03, zf + 0.37)));
  for (const e of [-1, 1]) {
    L.add('oro2', cil(V(e * 0.43, yA, zf + 0.72), V(e * 0.43, yA + 0.55, zf + 0.70), 0.016, 0.016, 6));
    L.add('oro2', cil(V(e * 0.43, yA + 0.55, zf + 0.70), V(e * 0.43, yA + 0.95, zf + 0.04), 0.016, 0.016, 6));
  }
  // deflectores de los chorros de control (conos en las esquinas de la etapa de descenso)
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) L.add('plata', new THREE.ConeGeometry(0.16, 0.3, 14), mtx(V(sx * 1.45, y1 + 0.2, sz > 0 ? 1.0 : -1.18)));
  L.mallas(M, G);

  // ---------------------------------------------------------------- CHORRO DEL MOTOR (casi invisible en el vacío) y POLVO
  const chorro = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 3.2, 9, 32, 1, true).translate(0, -4.5, 0), matChorro());
  chorro.position.y = y0 + 0.75 - 1.25; chorro.renderOrder = 5; chorro.frustumCulled = false; G.add(chorro);
  const polvo = crearPolvo(); G.add(polvo.G);
  let kMotor = 0;
  G.userData = {
    sondas, platos, polvo,
    // enciende el motor (k de 0 a 1). alt = altura de los platos sobre el suelo (si no se da, la y del módulo en el mundo con el suelo en
    // y = 0); t = segundo (para que el polvo corra); apagado = segundos desde que se apagó (el polvo que ya salió sigue volando)
    motor(k = 1, o = {}) {
      const ap = o.apagado ?? -1; kMotor = ap >= 0 ? 0 : cl(k);
      chorro.visible = kMotor > 0.01; chorro.material.uniforms.uK.value = kMotor;
      G.updateMatrixWorld(true);
      const wp = G.getWorldPosition(V()), alt = o.alt ?? wp.y;
      polvo.poner(G, wp, alt, cl(k), o.t ?? 0, ap);
    },
    // sondas: se doblan al tocar el suelo (yS = altura del suelo en el mundo)
    sondasSuelo(yS = 0) {
      G.updateMatrixWorld(true);
      for (const so of sondas) {
        so.rotation.set(0, 0, 0); const p = so.getWorldPosition(V()), h = p.y - yS;
        if (h < PATA.sonda) { const ang = Math.acos(cl(h / PATA.sonda, -1, 1)); const ax = V().crossVectors(Y1, so.userData.d).normalize(); so.quaternion.setFromAxisAngle(ax, -ang); }
      }
    },
  };
  G.userData.motor(0);
  G.traverse(o => { if (o.isMesh && o.material && o.material.map) o.material.map.anisotropy = 1; });
  return G;
}

// chorro: en el vacío casi no se ve. Solo un velo transparente muy tenue junto a la boca de la tobera (mezcla normal, sin sumar luz:
// nada de brillos), que se abre y se desvanece enseguida
function matChorro() {
  return new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 } },
    vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = -position.y / 9.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vY; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = uK * 0.007 * pow(1.0 - vY, 6.0) * f; gl_FragColor = vec4(vec3(0.62, 0.60, 0.58), a); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}

// POLVO: en el vacío no hay nubes: el chorro levanta una capa fina de polvo que sale en rayas rectas, muy deprisa y pegada al suelo, y
// en cuanto el motor se apaga deja de salir y la que ya salió se va (se limpia desde el centro hacia fuera). Más unos granos sueltos.
function crearPolvo() {
  const G = new THREE.Group(); G.name = 'polvo';
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uFrente: { value: -100 }, uCapa: { value: 1 }, uCol: { value: new THREE.Color(0.40, 0.40, 0.40) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uK, uFrente, uCapa; uniform vec3 uCol; varying vec2 vP;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        float r = length(vP), th = atan(vP.y, vP.x) + 3.14159;
        float a1 = vn(vec2(th * 24.0, r * 0.30 - uT * 7.0)), a2 = vn(vec2(th * 63.0 + 3.0, r * 0.85 - uT * 19.0)), a3 = vn(vec2(th * 140.0 + 7.0, r * 2.0 - uT * 40.0));
        float rayas = smoothstep(0.30, 0.95, a1 * 0.55 + a2 * 0.35 + a3 * 0.25);
        float dens = smoothstep(0.4, 2.2, r) * exp(-r / 11.0) * smoothstep(30.0, 18.0, r);
        float limpio = smoothstep(uFrente - 2.0, uFrente + 2.0, r);
        float a = clamp(uK * dens * rayas * limpio * uCapa, 0.0, 0.85);
        gl_FragColor = vec4(uCol, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const capas = [];
  for (const [y, k] of [[0.03, 1.0], [0.12, 0.7], [0.32, 0.38]]) {
    const m = mat.clone(); m.uniforms.uCapa.value = k;
    const d = new THREE.Mesh(new THREE.CircleGeometry(30, 96).rotateX(-PI / 2), m); d.position.y = y; d.renderOrder = 6; d.frustumCulled = false; G.add(d); capas.push(d);
  }
  // granos: rayitas finas (lo que se mueve tan deprisa sale corrido en el fotograma)
  const NG = 420, gG = new THREE.PlaneGeometry(1, 1);
  const granos = new THREE.InstancedMesh(gG, new THREE.MeshBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), NG);
  granos.frustumCulled = false; granos.renderOrder = 7; G.add(granos);
  const GR = []; for (let i = 0; i < NG; i++) GR.push({ th: rnd(i * 1.3) * 2 * PI, v: 12 + 30 * rnd(i * 2.1), el: (0.5 + 5 * rnd(i * 3.7) * rnd(i * 5.1)) * PI / 180, fase: rnd(i * 4.3), r0: 0.8 + 1.5 * rnd(i * 6.1), w: 0.006 + 0.01 * rnd(i * 7.9) });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), camP = V(), tmp = V();
  return {
    G, capas, granos,
    // pone el polvo bajo el módulo, en el suelo (y = 0 del mundo), con su intensidad según la altura
    poner(LM, wp, alt, k, t, apagado) {
      const kp = k * Math.pow(sm(alt, 14, 1.5), 1.3), kpA = apagado >= 0 ? Math.exp(-apagado / 1.1) : 1;
      const vis = kp > 0.004 && (apagado < 0 || apagado < 3.4) && alt < 14;
      G.visible = vis; if (!vis) return;
      // en el mundo: centrado bajo el módulo y horizontal aunque el módulo se incline
      const pw = V(wp.x, wp.y - alt, wp.z), inv = LM.getWorldQuaternion(new THREE.Quaternion()).invert();
      G.position.copy(LM.worldToLocal(pw.clone())); G.quaternion.copy(inv);
      const kk = kp;
      // tras el apagado la capa se aclara y se limpia desde el centro (lo que ya salió sigue hacia fuera y cae)
      for (const c of capas) { c.material.uniforms.uT.value = t; c.material.uniforms.uK.value = kk * 1.6 * kpA; c.material.uniforms.uFrente.value = apagado >= 0 ? apagado * 10 : -100; }
      // granos: salen del centro en línea recta (sin aire), suben poco y caen con la gravedad de la Luna
      const cam = this.cam; if (cam) camP.copy(cam.position); else camP.set(0, 2, 10);
      G.updateMatrixWorld(true);
      for (let i = 0; i < NG; i++) {
        const g = GR[i], vida = 1.2, tt = ((t / vida + g.fase) % 1) * vida, temis = t - tt;   // segundo en que salió
        const salio = apagado < 0 || temis < t - apagado;                                     // salió antes de apagarse
        const r = g.r0 + g.v * Math.cos(g.el) * tt, y = g.v * Math.sin(g.el) * tt - 0.81 * tt * tt;
        if (!salio || y < -0.02 || kk < 0.01) { m4.makeScale(0, 0, 0); granos.setMatrixAt(i, m4); continue; }
        const dir = V(Math.cos(g.th), 0, Math.sin(g.th)), p = dir.clone().multiplyScalar(r).setY(Math.max(0.01, y));
        const pw2 = G.localToWorld(p.clone()), toCam = tmp.copy(camP).sub(pw2).normalize();
        const ax = G.localToWorld(p.clone().add(dir)).sub(pw2).normalize(), nrm = toCam.clone().sub(ax.clone().multiplyScalar(toCam.dot(ax))).normalize();
        const by = V().crossVectors(nrm, ax), mm = new THREE.Matrix4().makeBasis(ax, by, nrm);
        q.setFromRotationMatrix(mm); q.premultiply(G.getWorldQuaternion(new THREE.Quaternion()).invert());
        const len = g.v / 60 * 0.6;
        m4.compose(p, q, V(len, g.w * (1 + r * 0.02), 1)); granos.setMatrixAt(i, m4);
      }
      granos.instanceMatrix.needsUpdate = true;
      granos.material.opacity = 0.5 * Math.min(1, kk * 1.5) * kpA;
    },
  };
}

// ================================================================== EL SUELO DE LA LUNA
// Llano de polvo con cráteres de todos los tamaños (muchos pequeños, pocos grandes), piedras sueltas y ondulaciones suaves; alrededor del
// sitio de aterrizaje (el origen) el suelo es llano. Malla polar: muy densa junto al módulo (1–5 cm) y cada vez más gruesa hasta 950 m.
const CR = { lista: null, grid: null, NC: 240, C: 8, grandes: [] };
const R_CURVA = 40000;      // curvatura (exagerada: el horizonte de la Luna está cerca)
function crearCrateres() {
  if (CR.lista) return;
  const L = []; let s = 1;
  const tramo = (N, R0, R1, Rad, rMin, prof = 1) => {
    for (let i = 0; i < N; i++, s++) {
      const a = rnd(s * 1.71) * 2 * PI, rr = Math.sqrt(rnd(s * 2.37)) * Rad, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const R = R0 * Math.pow(R1 / R0, Math.pow(rnd(s * 3.13), 1.7));
      if (Math.hypot(x, z) < rMin + R * 1.6) continue;
      const fr = rnd(s * 4.07);
      const d = 2 * R * (0.04 + 0.13 * fr * fr) * prof, h = d * (0.10 + 0.22 * fr);
      L.push({ x, z, R, d, h, fr });
    }
  };
  tramo(1700, 0.10, 0.55, 40, 5.8);
  tramo(900, 0.55, 2.4, 170, 7.0);
  tramo(1400, 2.4, 9, 800, 12);
  tramo(420, 9, 40, 950, 35, 0.8);
  tramo(40, 40, 110, 950, 160, 0.6);
  // cráteres que se ven en los planos: uno mediano detrás del módulo y otro grande más lejos
  L.push({ x: -26, z: -34, R: 7.5, d: 1.6, h: 0.35, fr: 0.8 }, { x: 35, z: -95, R: 18, d: 3.2, h: 0.6, fr: 0.6 }, { x: -70, z: -180, R: 32, d: 4.5, h: 0.9, fr: 0.5 });
  CR.lista = L;
  const NC = CR.NC, C = CR.C, h0 = NC * C / 2; CR.grid = Array.from({ length: NC * NC }, () => []);
  for (const c of L) {
    const ri = 2.3 * c.R;
    if (ri > 30) { CR.grandes.push(c); continue; }
    const i0 = Math.max(0, Math.floor((c.x - ri + h0) / C)), i1 = Math.min(NC - 1, Math.floor((c.x + ri + h0) / C));
    const j0 = Math.max(0, Math.floor((c.z - ri + h0) / C)), j1 = Math.min(NC - 1, Math.floor((c.z + ri + h0) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) CR.grid[j * NC + i].push(c);
  }
}
function craterH(c, x, z) {
  const q = Math.hypot(x - c.x, z - c.z) / c.R;
  if (q >= 2.3) return 0;
  if (q < 1) { const p = 2 + 1.5 * c.fr; return -c.d + (c.d + c.h) * Math.pow(q, p); }
  const t = (q - 1) / 1.3; return c.h * (1 - t) * (1 - t) * (1 - t * 0.5);
}
function crateresEn(x, z) { const NC = CR.NC, C = CR.C, h0 = NC * C / 2, i = Math.floor((x + h0) / C), j = Math.floor((z + h0) / C); const L = i >= 0 && j >= 0 && i < NC && j < NC ? CR.grid[j * NC + i] : []; return CR.grandes.length ? L.concat(CR.grandes) : L; }
function ondul(x, z) {
  const r = Math.hypot(x, z), llano = sm(r, 7, 26);
  return llano * (2.2 * fbm(x / 260, z / 260, 3) + 0.35 * fbm(x / 41, z / 41, 3) + 0.06 * fbm(x / 7, z / 7, 2)) + 0.012 * fbm(x / 1.3, z / 1.3, 2);
}
const H0 = { v: null };
export function alturaSuelo(x, z) {
  crearCrateres();
  if (H0.v === null) { H0.v = 0; H0.v = alturaSuelo(0, 0); }
  let h = ondul(x, z) - H0.v - (x * x + z * z) / (2 * R_CURVA);
  for (const c of crateresEn(x, z)) h += craterH(c, x, z);
  return h;
}

let SUELO = null;
function geoSuelo() {
  if (SUELO) return SUELO;
  crearCrateres();
  const nT = 448, r0 = 0.06, k = 0.0265, Rmax = 950, nR = Math.ceil(Math.log(Rmax / r0) / k) + 1;
  const nv = 1 + nR * nT, P = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), H0a = new Float32Array(nv * 4), H1a = new Float32Array(nv * 4);
  const setV = (i, x, z) => { const y = alturaSuelo(x, z); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; UV[i * 2] = x / 3.1; UV[i * 2 + 1] = z / 3.1; };
  setV(0, 0, 0);
  for (let i = 0; i < nR; i++) { const r = r0 * Math.exp(k * i); for (let j = 0; j < nT; j++) { const a = (j + 0.5 * (i & 1)) / nT * 2 * PI; setV(1 + i * nT + j, Math.cos(a) * r, Math.sin(a) * r); } }
  const I = new Uint32Array((nT + (nR - 1) * nT * 2) * 3); let o = 0;
  for (let j = 0; j < nT; j++) { I[o++] = 0; I[o++] = 1 + (j + 1) % nT; I[o++] = 1 + j; }
  for (let i = 0; i < nR - 1; i++) for (let j = 0; j < nT; j++) {
    const a = 1 + i * nT + j, b = 1 + i * nT + (j + 1) % nT, c = 1 + (i + 1) * nT + j, d = 1 + (i + 1) * nT + (j + 1) % nT;
    if (i & 1) { I[o++] = a; I[o++] = b; I[o++] = d; I[o++] = a; I[o++] = d; I[o++] = c; } else { I[o++] = a; I[o++] = b; I[o++] = c; I[o++] = b; I[o++] = d; I[o++] = c; }
  }
  // horizonte de cada vértice en 8 direcciones (solo lo que levantan los cráteres: es lo que da las sombras negras con el Sol bajo)
  const DIR = Array.from({ length: 8 }, (_, kk) => [Math.cos(kk * PI / 4), Math.sin(kk * PI / 4)]);
  for (let i = 0; i < nv; i++) {
    const x = P[i * 3], z = P[i * 3 + 2];
    const hor = [0, 0, 0, 0, 0, 0, 0, 0];
    const rv = Math.hypot(x, z), rMinC = 0.034 * rv;          // un cráter más pequeño que ≈ 1,3 pasos de malla no da sombra (saldría una mancha)
    for (const c of crateresEn(x, z)) {
      if (c.R < rMinC) continue;
      const q = Math.hypot(x - c.x, z - c.z) / c.R; if (q > 1.35) continue;
      const hp = craterH(c, x, z);
      for (let kk = 0; kk < 8; kk++) {
        const [dx, dz] = DIR[kk]; let mx = hor[kk];
        for (let st = 1; st <= 12; st++) { const t = c.R * 2.6 * Math.pow(st / 12, 1.6); const tg = (craterH(c, x + dx * t, z + dz * t) - hp) / t; if (tg > mx) mx = tg; }
        hor[kk] = mx;
      }
    }
    for (let kk = 0; kk < 4; kk++) { H0a[i * 4 + kk] = hor[kk]; H1a[i * 4 + kk] = hor[kk + 4]; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('aHor0', new THREE.BufferAttribute(H0a, 4)); g.setAttribute('aHor1', new THREE.BufferAttribute(H1a, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(V(0, 0, 0), Rmax);
  return (SUELO = g);
}
// piedras: unas pocas formas irregulares repetidas (InstancedMesh), muchas pequeñas cerca del módulo y alguna roca más lejos
let PIEDRAS = null;
function geoPiedras() {
  if (PIEDRAS) return PIEDRAS;
  const formas = [];
  for (let f = 0; f < 4; f++) {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = v.clone().normalize();
      const k = 0.75 + 0.5 * (vn(n.x * 1.6 + f * 7, n.y * 1.6 + n.z * 1.1) - 0.5) * 1.6 + 0.2 * (vn(n.x * 4 + f, n.z * 4 - n.y * 2) - 0.5);
      // caras algo planas (roca partida)
      const pl = Math.max(0, n.dot(V(rnd(f * 3.1) - 0.5, 0.6, rnd(f * 4.7) - 0.5).normalize()) - 0.55);
      v.copy(n).multiplyScalar(k * (1 - pl * 0.6)); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); formas.push(noIdx(g));
  }
  const I = [[], [], [], []];
  let s = 7;
  const pon = (N, rmin, rmax, smin, smax, pot) => {
    for (let i = 0; i < N; i++, s++) {
      const a = rnd(s * 1.91) * 2 * PI, r = rmin + (rmax - rmin) * Math.pow(rnd(s * 2.73), 0.75), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const sz = smin * Math.pow(smax / smin, Math.pow(rnd(s * 3.37), pot));
      if (Math.hypot(x, z) < 5.6 + sz && sz > 0.06) continue;
      const y = alturaSuelo(x, z) - sz * 0.22;
      I[s % 4].push({ p: V(x, y, z), s: V(sz * (0.8 + 0.4 * rnd(s * 5.1)), sz * (0.7 + 0.5 * rnd(s * 6.3)), sz * (0.8 + 0.4 * rnd(s * 7.7))), r: rnd(s * 8.9) * 2 * PI, t: rnd(s * 9.7) * 0.4 });
    }
  };
  pon(2600, 0.6, 22, 0.012, 0.14, 2.6);
  pon(900, 8, 70, 0.04, 0.45, 3.0);
  pon(160, 25, 260, 0.3, 1.6, 2.4);
  return (PIEDRAS = { formas, I });
}
const MS = {};
function materialesSuelo(S) {
  if (MS.suelo) return MS;
  const base = S.R.pbr('regolito', { rep: [1, 1] });
  const env = envLuna(S.renderer);
  const ao = base.aoMap; ao.colorSpace = THREE.NoColorSpace;
  MS.suelo = lunarizar(new THREE.MeshStandardMaterial({ color: new THREE.Color(ALB, ALB, ALB * 0.985), map: ao, normalMap: base.normalMap, normalScale: new THREE.Vector2(1.15, 1.15), roughness: 1, metalness: 0 }), true);
  MS.suelo.envMap = env; MS.suelo.envMapIntensity = 0.03;
  const nP = S.R.pbr('regolito', { rep: [2.5, 2.5] }).normalMap;
  MS.piedra = lunarizar(new THREE.MeshStandardMaterial({ color: new THREE.Color(ALB * 0.95, ALB * 0.95, ALB * 0.94), normalMap: nP, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.95, metalness: 0 }), false);
  MS.piedra.envMap = env; MS.piedra.envMapIntensity = 0.05;
  return MS;
}
// el suelo de la Luna (sin luz: quien lo usa pone un DirectionalLight como Sol; con el Sol bajo, 8–15° sobre el horizonte)
export function sueloLunar(S) {
  const Ms = materialesSuelo(S), G = new THREE.Group(); G.name = 'sueloLunar';
  const suelo = new THREE.Mesh(geoSuelo(), Ms.suelo); suelo.receiveShadow = true; suelo.frustumCulled = false; G.add(suelo);
  const { formas, I } = geoPiedras();
  formas.forEach((f, k) => {
    const L = I[k], im = new THREE.InstancedMesh(f, Ms.piedra, L.length), m4 = new THREE.Matrix4();
    L.forEach((it, i) => { m4.compose(it.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(it.t, it.r, it.t * 0.5)), it.s); im.setMatrixAt(i, m4); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; G.add(im);
  });
  G.userData = { suelo, altura: alturaSuelo };
  return G;
}

// la Tierra: pequeña (≈ 1,9° de diámetro, como se ve desde la Luna), lejos (a 800 m, dentro del plano lejano de la cámara), con su fase
// según el Sol (la ilumina el mismo DirectionalLight)
const TIERRA = { d: 800, r: 800 * Math.tan(0.95 * PI / 180) };
function crearTierra(S) {
  const m = new THREE.MeshStandardMaterial({ map: texTierra(), roughness: 0.75, metalness: 0 });
  m.envMap = envLuna(S.renderer); m.envMapIntensity = 0;
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float fr = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); reflectedLight.directDiffuse *= 1.0 + 0.6 * pow(fr, 3.0) * vec3(0.55, 0.75, 1.3); }'); };
  m.customProgramCacheKey = () => 'tierra';
  const t = new THREE.Mesh(new THREE.SphereGeometry(TIERRA.r, 48, 32), m); t.renderOrder = -1;
  return t;
}

// ================================================================== LA CABINA: EL DSKY (teclado y pantalla del ordenador)
// Medidas reales (≈ 20 × 21 cm): arriba, a la izquierda, 14 luces de aviso (2 columnas × 7) y a la derecha la pantalla
// electroluminiscente verde (COMP ACTY, PROG, VERB, NOUN y tres filas de 5 cifras con signo); abajo, 19 teclas: VERB y NOUN a la
// izquierda, ENTR y RSET a la derecha, y en medio + 7 8 9 CLR / − 4 5 6 PRO / 0 1 2 3 KEY REL.
const DK = { W: 0.203, H: 0.215, paso: 0.0265, tecla: 0.0222 };
const VERDE = '#7dff5a';
function seg7(g, x, y, w, h, ch, on, off) {
  // segmentos: a arriba, b arriba dcha., c abajo dcha., d abajo, e abajo izq., f arriba izq., g medio
  const S = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '' };
  const t = w * 0.17, m = t * 0.5, hh = h / 2;
  const hor = (cx, cy) => { g.beginPath(); g.moveTo(cx - w / 2 + m, cy); g.lineTo(cx - w / 2 + m + t / 2, cy - t / 2); g.lineTo(cx + w / 2 - m - t / 2, cy - t / 2); g.lineTo(cx + w / 2 - m, cy); g.lineTo(cx + w / 2 - m - t / 2, cy + t / 2); g.lineTo(cx - w / 2 + m + t / 2, cy + t / 2); g.closePath(); g.fill(); };
  const ver = (cx, cy) => { g.beginPath(); g.moveTo(cx, cy - hh / 2 + m); g.lineTo(cx + t / 2, cy - hh / 2 + m + t / 2); g.lineTo(cx + t / 2, cy + hh / 2 - m - t / 2); g.lineTo(cx, cy + hh / 2 - m); g.lineTo(cx - t / 2, cy + hh / 2 - m - t / 2); g.lineTo(cx - t / 2, cy - hh / 2 + m + t / 2); g.closePath(); g.fill(); };
  const cx = x + w / 2, cy = y + h / 2, P = { a: () => hor(cx, y + t / 2), d: () => hor(cx, y + h - t / 2), g: () => hor(cx, cy), f: () => ver(x + t / 2, y + hh / 2 + t / 4), b: () => ver(x + w - t / 2, y + hh / 2 + t / 4), e: () => ver(x + t / 2, cy + hh / 2 - t / 4), c: () => ver(x + w - t / 2, cy + hh / 2 - t / 4) };
  const lit = S[ch] ?? '';
  for (const k of 'abcdefg') { g.fillStyle = lit.includes(k) && on ? VERDE : off; P[k](); }
}
function signo(g, x, y, w, h, ch, on, off) {
  const t = w * 0.17, cx = x + w / 2, cy = y + h / 2;
  g.fillStyle = (ch === '+' || ch === '-') && on ? VERDE : off; g.fillRect(cx - w * 0.38, cy - t / 2, w * 0.76, t);
  g.fillStyle = ch === '+' && on ? VERDE : off; g.fillRect(cx - t / 2, cy - h * 0.3, t, h * 0.6);
}
// pantalla EL: estado = { prog, verb, noun, r: [r1, r2, r3] (cadenas de 6: signo + 5), comp }. Cinco filas de cifras iguales: PROG,
// VERB/NOUN y R1–R3 (cada registro bajo una barra verde); los segmentos apagados apenas se adivinan.
function texPantallaEL(e) {
  const W = 480, H = 560, c = lienzo(W, H), g = c.getContext('2d'), off = '#0a120a';
  g.fillStyle = '#040604'; g.fillRect(0, 0, W, H);
  const lab = (txt, x, y, w, h) => { g.fillStyle = VERDE; g.fillRect(x, y, w, h); g.fillStyle = '#061006'; g.font = `700 ${Math.round(h * 0.66)}px InterK, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h / 2 + 1); };
  const dw = 60, dh = 82, gap = 12;
  const dos = (s, x, y) => { seg7(g, x, y, dw, dh, s[0], true, off); seg7(g, x + dw + gap, y, dw, dh, s[1], true, off); };
  // fila A: COMP ACTY (izq.) y PROG con sus dos cifras (dcha.)
  g.fillStyle = e.comp ? VERDE : off; g.fillRect(30, 18, 132, 112);
  if (e.comp) { g.fillStyle = '#061006'; g.font = '700 30px InterK, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMP', 96, 58); g.fillText('ACTY', 96, 92); }
  lab('PROG', 318, 18, 132, 26); dos(e.prog, 318, 50);
  // fila B: VERB y NOUN
  lab('VERB', 30, 146, 132, 26); lab('NOUN', 318, 146, 132, 26);
  dos(e.verb, 30, 178); dos(e.noun, 318, 178);
  // R1–R3
  for (let r = 0; r < 3; r++) {
    const y = 276 + r * 96;
    g.fillStyle = VERDE; g.fillRect(30, y, W - 60, 5);
    const sR = e.r[r] || '      ';
    signo(g, 34, y + 12, 52, dh * 0.9, sR[0], sR[0] !== ' ', off);
    for (let k = 1; k < 6; k++) seg7(g, 98 + (k - 1) * (dw + gap + 3), y + 12, dw, dh * 0.9, sR[k], sR[k] !== ' ', off);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function texAvisos(progOn) {
  const W = 256, H = 304 * 2 - 4, c = lienzo(W, H), g = c.getContext('2d');
  g.fillStyle = '#121212'; g.fillRect(0, 0, W, H);
  const L = [['UPLINK', 'ACTY'], ['NO ATT'], ['STBY'], ['KEY REL'], ['OPR ERR'], [], [], ['TEMP'], ['GIMBAL', 'LOCK'], ['PROG'], ['RESTART'], ['TRACKER'], ['ALT'], ['VEL']];
  const cw = 118, ch = 76, gx = 8, gy = 8;
  for (let i = 0; i < 14; i++) {
    const col = i < 7 ? 0 : 1, row = i % 7, x = 6 + col * (cw + gx), y = 6 + row * (ch + gy);
    const lit = progOn && L[i][0] === 'PROG';
    g.fillStyle = lit ? '#ffb02e' : '#3a3936'; g.fillRect(x, y, cw, ch);
    g.fillStyle = lit ? '#1c1004' : '#2a2927'; g.font = '700 22px InterK, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ls = L[i]; ls.forEach((s, k) => g.fillText(s, x + cw / 2, y + ch / 2 + (k - (ls.length - 1) / 2) * 24));
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function texTeclas() {
  const K = ['VERB', 'NOUN', '+', '−', '0', '7', '4', '1', '8', '5', '2', '9', '6', '3', 'CLR', 'PRO', 'KEY\nREL', 'ENTR', 'RSET'];
  const n = 5, s = 128, c = lienzo(n * s, 4 * s), g = c.getContext('2d');
  g.fillStyle = '#d2d1cb'; g.fillRect(0, 0, c.width, c.height);
  K.forEach((k, i) => {
    const x = (i % n) * s, y = Math.floor(i / n) * s;
    const grad = g.createRadialGradient(x + s / 2, y + s / 2, s * 0.1, x + s / 2, y + s / 2, s * 0.75); grad.addColorStop(0, '#dcdbd5'); grad.addColorStop(1, '#bdbcb5');
    g.fillStyle = grad; g.fillRect(x, y, s, s);
    g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ls = k.split('\n'), big = /^[0-9+−]$/.test(k);
    g.font = `700 ${big ? 70 : ls.length > 1 ? 30 : 34}px InterK, Arial`;
    ls.forEach((l, j) => g.fillText(l, x + s / 2, y + s / 2 + 3 + (j - (ls.length - 1) / 2) * 34));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, K, n };
}
let CAB = null;
function construirCabina(G) {
  const C = new THREE.Group(); C.name = 'cabina'; G.add(C);
  const L = new Lote();
  const M = {
    gris: new THREE.MeshStandardMaterial({ color: 0x6f7174, roughness: 0.62, metalness: 0.05 }),
    consola: new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.7, metalness: 0.05 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5, metalness: 0.1 }),
    tecla: new THREE.MeshStandardMaterial({ color: 0xc7c6bf, roughness: 0.45 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9a9ca0, roughness: 0.32, metalness: 1 }),
    blanco: new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.6 }),
  };
  const { W, H, paso, tecla } = DK;
  // cuerpo del DSKY y la consola de alrededor
  L.add('gris', new RoundedBoxGeometry(W, H, 0.07, 3, 0.006), mtx(V(0, 0, -0.035)));
  L.add('consola', new THREE.BoxGeometry(0.62, 1.05, 0.04), mtx(V(0, 0.05, -0.065)));
  // ventanas de las luces de aviso y de la pantalla (marcos negros hundidos)
  L.add('negro', new THREE.BoxGeometry(0.092, 0.107, 0.004), mtx(V(-0.0495, 0.0545, 0.0005)));
  L.add('negro', new THREE.BoxGeometry(0.095, 0.107, 0.004), mtx(V(0.0490, 0.0545, 0.0005)));
  // tornillos de las esquinas
  for (const sx of [-1, 1]) L.add('metal', new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 14).rotateX(PI / 2), mtx(V(sx * 0.0925, -0.0995, 0.0015)));   // (arriba están las ventanas)
  // teclas (cuerpo) y sus caras con el rótulo (atlas)
  const TT = texTeclas(), pos = {};
  const col = c => (c - 3) * paso, fila = r => -0.052 + (1 - r) * paso;
  pos.VERB = [col(0), (fila(0) + fila(1)) / 2]; pos.NOUN = [col(0), (fila(1) + fila(2)) / 2]; pos.ENTR = [col(6), (fila(0) + fila(1)) / 2]; pos.RSET = [col(6), (fila(1) + fila(2)) / 2];
  [['+', '7', '8', '9', 'CLR'], ['−', '4', '5', '6', 'PRO'], ['0', '1', '2', '3', 'KEY\nREL']].forEach((row, r) => row.forEach((k, c) => { pos[k] = [col(c + 1), fila(r)]; }));
  const caras = [];
  TT.K.forEach((k, i) => {
    const [x, y] = pos[k];
    L.add('tecla', new RoundedBoxGeometry(tecla, tecla, 0.009, 2, 0.0022), mtx(V(x, y, 0.0045)));
    const g = new THREE.PlaneGeometry(tecla * 0.86, tecla * 0.86), uv = g.attributes.uv, u0 = (i % TT.n) / TT.n, v0 = 1 - (Math.floor(i / TT.n) + 1) / 4;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + uv.getX(j) / TT.n, v0 + uv.getY(j) / 4);
    g.translate(x, y, 0.0092); caras.push(g);
  });
  const mCaras = new THREE.Mesh(mergeGeometries(caras), new THREE.MeshStandardMaterial({ map: TT.t, roughness: 0.42 })); mCaras.receiveShadow = true; C.add(mCaras);
  // alrededor: interruptores de palanca con guardas, mandos y una fila de disyuntores (para que se lea «cabina»)
  for (let i = 0; i < 5; i++) {
    const x = -0.16 + i * 0.08, y = 0.20;
    L.add('negro', new THREE.CylinderGeometry(0.008, 0.008, 0.006, 12).rotateX(PI / 2), mtx(V(x, y, -0.042)));
    L.add('metal', cil(V(x, y, -0.04), V(x, y + 0.012, -0.012), 0.0025, 0.0018, 8));
    L.add('blanco', new THREE.BoxGeometry(0.03, 0.006, 0.001), mtx(V(x, y + 0.03, -0.0445)));
    for (const e of [-1, 1]) L.add('metal', new THREE.BoxGeometry(0.002, 0.012, 0.028), mtx(V(x + e * 0.012, y, -0.031)));
  }
  for (let i = 0; i < 9; i++) { const x = -0.2 + i * 0.05, y = -0.19; L.add('negro', new THREE.CylinderGeometry(0.0065, 0.0065, 0.016, 12).rotateX(PI / 2), mtx(V(x, y, -0.037))); L.add('blanco', new THREE.CylinderGeometry(0.0067, 0.0067, 0.002, 12).rotateX(PI / 2), mtx(V(x, y, -0.035))); L.add('blanco', new THREE.BoxGeometry(0.028, 0.005, 0.001), mtx(V(x, y - 0.022, -0.0445))); }
  for (const x of [-0.24, 0.24]) { L.add('negro', new THREE.CylinderGeometry(0.018, 0.02, 0.016, 24).rotateX(PI / 2), mtx(V(x, 0.0, -0.037))); L.add('metal', new THREE.BoxGeometry(0.004, 0.026, 0.004), mtx(V(x, 0.0, -0.028))); }
  L.mallas(M, C);
  // luces de aviso (textura con PROG apagada y encendida) y pantalla EL (texturas por estado)
  const tAv0 = texAvisos(false), tAv1 = texAvisos(true);
  const mAv = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.35, emissive: 0xffffff, emissiveMap: tAv0, emissiveIntensity: 0.18 });
  const av = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.102), mAv); av.position.set(-0.0495, 0.0545, 0.003); C.add(av);
  const mEL = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 1.15, emissiveMap: null });
  const el = new THREE.Mesh(new THREE.PlaneGeometry(0.090, 0.105), mEL); el.position.set(0.0490, 0.0545, 0.003); C.add(el);
  const EST = {
    normal: texPantallaEL({ prog: '63', verb: '06', noun: '63', r: ['      ', '      ', '      '], comp: false }),
    alarma: texPantallaEL({ prog: '63', verb: '05', noun: '09', r: [' 01202', '      ', '      '], comp: true }),
    alarmaOff: texPantallaEL({ prog: '63', verb: '05', noun: '09', r: ['      ', '      ', '      '], comp: true }),
    comp: texPantallaEL({ prog: '63', verb: '06', noun: '63', r: ['      ', '      ', '      '], comp: true }),
  };
  mEL.emissiveMap = EST.normal;
  // cristal delante de la pantalla y las luces (reflejo flojo)
  const vid = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.096), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18 }));
  vid.position.set(-0.0003, 0.0545, 0.0058); C.add(vid);
  // luces de la cabina: el Sol que entra por la ventana (duro) y un relleno flojo
  const sol = new THREE.SpotLight(0xfff4e6, 9, 0, 0.32, 0.12, 2); sol.position.set(-0.9, 0.95, 0.75); sol.target.position.set(0.02, 0.0, 0); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0002; sol.shadow.normalBias = 0.002; sol.shadow.camera.near = 0.6; sol.shadow.camera.far = 2.4;
  const rel = new THREE.SpotLight(0xdfe6f0, 1.2, 0, 0.7, 0.9, 2); rel.position.set(0.6, -0.2, 0.9); rel.target.position.set(0, 0, 0);
  C.add(sol, sol.target, rel, rel.target);
  C.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
  return (CAB = { C, mAv, mEL, tAv0, tAv1, EST, sol });
}

// ================================================================== BUILD
let G = null, GL = null, LM = null, SUE = null, TIE = null, SOLL = null;
export async function build(S) {
  G = new THREE.Group(); G.name = 'luna'; S.scene.add(G);
  GL = new THREE.Group(); G.add(GL);
  SUE = sueloLunar(S); GL.add(SUE);
  LM = moduloLunar(S, 'alto'); GL.add(LM);
  LM.userData.polvo.cam = S.cam;
  TIE = crearTierra(S); GL.add(TIE);
  // el Sol: una sola luz dura, con sombra
  SOLL = new THREE.DirectionalLight(0xfffaf2, SOL_I); SOLL.castShadow = true; SOLL.shadow.mapSize.set(2048, 2048);
  SOLL.shadow.bias = -0.0004; SOLL.shadow.normalBias = 0.02; GL.add(SOLL, SOLL.target);
  construirCabina(G);
  return { G };
}

// ================================================================== CÁMARA Y RÓTULOS
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true); }
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
// pone el Sol (dirección az/el) y su caja de sombra alrededor de c (tam = lado en m)
function ponerSol(dir, c, tam) {
  SOLL.position.copy(c).addScaledVector(dir, 420); SOLL.target.position.copy(c);
  const sc = SOLL.shadow.camera; sc.left = sc.bottom = -tam / 2; sc.right = sc.top = tam / 2; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
  SOLL.shadow.normalBias = 0.004 * tam; SOLL.target.updateMatrixWorld(); SOLL.updateMatrixWorld();
}
function ponerTierra(cam, az, el) { const d = dirSol(az, el); TIE.position.copy(cam.position).addScaledVector(d, TIERRA.d); TIE.rotation.set(0.35, 2.3, 0.1); }

// ================================================================== PLANOS
export function plano(S, nombre, tl, o = {}) {
  if (nombre === 'aterriza') return planoAterriza(S, tl, o.m || {}, o.dur || 5.72);
  return planoAlarma(S, tl, o.m || {}, o.dur || 8.9);
}

// «El 20 de julio (0,27) de 1969 (1,19), a minutos (3,09) de posarse (3,60) en la Luna (4,32), saltó una alarma (5,68): 1202 (6,44).»
// El módulo está SIEMPRE en el aire (solo se posa en «aterriza»): las sondas cuelgan y su sombra cae en el suelo, lejos, debajo. El Sol,
// algo más alto que al posarse (esto es minutos antes), para que esa sombra quepa en el cuadro con el módulo.
const SOL_ELA = 20 * PI / 180;
// capas del polvo: en el primer plano del plato (cámara a medio metro del suelo) solo la de abajo, pegada al suelo; las de 0,12 y 0,32 m
// cortaban el plato y la rótula con una raya dura (Javi, 6-12: «que no haya cosas que atraviesen»). En los demás planos, las tres.
function capasPolvo(cerca) {
  const c = LM.userData.polvo.capas;
  c[0].position.y = cerca ? 0.012 : 0.03; c[1].visible = c[2].visible = !cerca;
}
function planoAlarma(S, tl, m, dur) {
  const mA = m.anio ?? 1.19, mM = m.minutos ?? 3.09, mP = m.posarse ?? 3.60, mL = m.luna ?? 4.32, mAl = m.alarma ?? 5.68, mC = m.codigo ?? 6.44;
  const tCab = mAl - 0.04;
  if (tl >= tCab) return planoDSKY(S, tl - tCab, mAl - tCab, mC - tCab, dur - tCab);
  G.visible = true; GL.visible = true; CAB.C.visible = false; capasPolvo(false);
  const rot = [];
  if (tl < mM - 0.04) {
    // 1) «1969»: el módulo baja hacia la cámara con el motor encendido, recortado contra el cielo negro, por encima del horizonte curvo;
    //    debajo, en el suelo, su sombra (el Sol, bajo, casi a la espalda de la cámara). La cámara se le acerca un poco.
    const k = eio(sm(tl, 0, mM)), dS = dirSol(2.3, SOL_ELA), dh = V(dS.x, 0, dS.z).normalize();
    const dc = dh.clone().applyAxisAngle(Y1, -0.13);                         // del módulo a la cámara
    const h = 24 - 1.9 * tl, F = dc.clone().multiplyScalar(1.0 * tl - 2), y0 = alturaSuelo(F.x, F.z);   // F: el punto del suelo bajo él
    const LMp = F.clone().setY(y0 + h);
    LM.position.copy(LMp); LM.rotation.set(-0.07, Math.atan2(dc.x, dc.z) + 0.55, 0.02, 'YXZ');
    LM.userData.motor(1, { t: tl, alt: h }); LM.userData.sondasSuelo(-1000);
    const C = dc.clone().multiplyScalar(52 - 9 * k).setY(16);
    const LMc = LMp.clone().add(V(0, 3.4, 0)), ld = V(-dc.z, 0, dc.x);
    const tgt = LMc.clone().add(V(0, -0.115 * LMc.distanceTo(C), 0)).addScaledVector(ld, -2.2);
    camara(S, C, tgt, 40);
    ponerSol(dS, LMc, 14);
    ponerTierra(S.cam, Math.atan2(dc.x, dc.z), 0.5);                        // detrás de la cámara (fuera de cuadro)
    const op = sm(tl, mA - 0.03, mA + 0.18);
    if (op > 0) rot.push({ txt: '1969', grande: true, pos: enPantalla(S.cam, 0, 0.70, 3), w: anchoPant(S.cam, 0.78, 3), op });
  } else {
    // 2) más cerca y más abajo (≈ 13 → 8 m), desde el otro lado: el módulo, grande, sigue bajando hacia el horizonte con las sondas
    //    colgando; debajo, su sombra, ya más cerca; al final el chorro empieza a levantar polvo, que sale disparado a ras de suelo
    const t2 = tl - mM, k = eio(sm(tl, mP - 0.1, mAl)), dS = dirSol(2.3, SOL_ELA), dh = V(dS.x, 0, dS.z).normalize();
    const dc = dh.clone().applyAxisAngle(Y1, 0.15);
    const h = 12.6 - 2.3 * t2, F = dc.clone().multiplyScalar(0.8 * t2 - 1), y0 = alturaSuelo(F.x, F.z);
    const LMp = F.clone().setY(y0 + h);
    LM.position.copy(LMp); LM.rotation.set(-0.06, Math.atan2(dc.x, dc.z) - 0.62, -0.02, 'YXZ');
    LM.userData.motor(1, { t: tl, alt: h }); LM.userData.sondasSuelo(-1000);
    const C = dc.clone().multiplyScalar(23 - 3 * k).setY(4.6 - 0.4 * k);
    const LMc = LMp.clone().add(V(0, 3.4, 0)), ld = V(-dc.z, 0, dc.x);          // ld: hacia la izquierda de la pantalla
    const tgt = LMc.clone().add(V(0, -0.20 * LMc.distanceTo(C), 0)).addScaledVector(ld, -1.4);
    camara(S, C, tgt, 46);
    ponerSol(dS, LMc, 14);
    ponerTierra(S.cam, Math.atan2(dc.x, dc.z), 0.5);
  }
  return { entorno: 'softbox', entornoOpc: { int: 0, fondo: 0x000000 }, rotulos: rot, exposicion: 1.0 };
}

// dentro de la cabina: el DSKY. La luz PROG se enciende nada más cortar; en «código» sale 01202 parpadeando hasta el final del plano
function planoDSKY(S, t, tAl, tC, dur) {
  GL.visible = false; CAB.C.visible = true;
  const prog = t > tAl + 0.10;
  CAB.mAv.emissiveMap = prog ? CAB.tAv1 : CAB.tAv0; CAB.mAv.emissiveIntensity = prog ? 0.95 : 0.18;
  const parpadeo = Math.floor((t - tC) * 2.6) % 2 === 0;
  let e = CAB.EST.normal;
  if (t > tC) e = parpadeo ? CAB.EST.alarma : CAB.EST.alarmaOff; else if (prog) e = Math.floor(t * 9) % 3 ? CAB.EST.comp : CAB.EST.normal;
  CAB.mEL.emissiveMap = e;
  // cámara: de 3/4 desde arriba a la izquierda; en «código», empujón hacia la pantalla
  const k = eo(sm(t, tC - 0.05, tC + 1.1));
  const tgt = lerpV(V(0.005, 0.0, 0), V(0.035, 0.045, 0), k), pos = lerpV(V(-0.12, 0.14, 0.52), V(-0.03, 0.12, 0.31), k).add(V(0.006 * t, 0, 0));
  camara(S, pos, tgt, 38);
  const rot = [];
  const op = sm(t, tC - 0.02, tC + 0.15);
  if (op > 0) rot.push({ txt: '1202', grande: true, pos: enPantalla(S.cam, 0, 0.70, 0.2), w: anchoPant(S.cam, 0.62, 0.2), op });
  return { entorno: 'softbox', entornoOpc: { int: 0.22, rot: 0.8, fondo: 0x000000 }, rotulos: rot, exposicion: 1.0 };
}

// «Siete minutos después (0,15): "Houston (1,70), aquí Base (2,64) Tranquilidad. El Águila (4,13) ha aterrizado (4,80)".»
function planoAterriza(S, tl, m, dur) {
  const mS = m.siete ?? 0.15, mH = m.houston ?? 1.70, mB = m.base ?? 2.64, mAg = m.aguila ?? 4.13, mAt = m.aterrizado ?? 4.80;
  G.visible = true; GL.visible = true; CAB.C.visible = false;
  const rot = [];
  const tToque = mH, tApaga = mH + 0.06;
  // altura de los platos: baja frenando y toca en «houston»; se hunde 1,2 cm en el polvo (justo hasta la capa de polvo de abajo: así
  // la capa no corta el plato)
  const alt = tl < tToque ? 1.25 * Math.pow(1 - tl / tToque, 1.35) : -0.012 * sm(tl, tToque, tToque + 0.25);
  const apagado = tl >= tApaga ? tl - tApaga : -1;   // tras el apagado, motor(1, {apagado}): el polvo que ya salió sigue su vuelo
  LM.position.set(0, alt, 0); LM.rotation.set(0, 0, 0);
  LM.userData.motor(1, { t: tl, alt: Math.max(0, alt), apagado }); LM.userData.sondasSuelo(0);
  capasPolvo(tl < mB - 0.03);
  if (tl < mB - 0.03) {
    // 1) el plato de la pata derecha baja sobre el polvo; la sonda ya se arrastra; toca en «houston»; el polvo se va
    const F = V(-PATA.r, 0, 0), k = sm(tl, 0, mB);
    const tgt = F.clone().add(V(0.25, 0.42 - 0.12 * k, 0)), pos = F.clone().add(V(-2.6 + 0.25 * k, 0.55, 1.7 - 0.1 * k));
    camara(S, pos, tgt, 36);
    ponerSol(dirSol(0.75, SOL_EL0), F.clone(), 7);
    ponerTierra(S.cam, -0.8, 0.5);
    const op = sm(tl, mS - 0.03, mS + 0.18);
    rot.push({ txt: '+7 MIN', grande: true, pos: enPantalla(S.cam, 0, 0.68, 1.0), w: anchoPant(S.cam, 0.72, 1.0), op });
  } else {
    // 2) la Base Tranquilidad: el módulo posado, su sombra larga, la Tierra sobre el horizonte; la cámara se acerca muy despacio
    const t2 = tl - mB, k = eio(sm(tl, mB, dur));
    const tgt = V(0, 3.6 + 0.5 * k, 0), pos = V(14.5 - 1.2 * k, 1.7 + 0.25 * k, 20.5 - 1.8 * k);
    camara(S, pos, tgt, 38);
    ponerSol(dirSol(1.55, SOL_EL0), V(-6, 0, 0), 40);
    ponerTierra(S.cam, Math.atan2(-pos.x, -pos.z) - 0.10, 0.31);
    void t2; void mAg; void mAt;
  }
  return { entorno: 'softbox', entornoOpc: { int: 0, fondo: 0x000000 }, rotulos: rot, exposicion: 1.0 };
}

export const DBG = { get LM() { return LM; }, get SUE() { return SUE; }, get CAB() { return CAB; }, get SOLL() { return SOLL; }, alturaSuelo };
