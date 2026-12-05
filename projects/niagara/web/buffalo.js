// «La central del Niágara»: LA LÍNEA HASTA BUFFALO (plano `buffalo`, frase 7: «Al año siguiente, esa corriente llegó hasta Buffalo, a unos
// 40 kilómetros.»). Noviembre de 1896, de noche, con nieve: de la central (edificio de sillares con los ventanales encendidos) sale la línea de
// postes de madera con dos crucetas, aisladores de vidrio y seis cables de cobre desnudos, que cruza los campos nevados (con el camino de los
// trineos al lado) hasta las luces de Buffalo, a lo lejos.
// LUZ: la luna (direccional, detrás de la cámara; las sombras de los postes y crucetas sobre la nieve se calculan en el sombreador del suelo,
// así llegan hasta el horizonte; la central usa el mapa de sombras), un entorno propio (cielo de noche + nieve iluminada por la luna, que es lo
// que alumbra los postes desde abajo), la luz cálida de las ventanas sobre la nieve y la niebla que se aclara con la altura.
// ESCALA: el plano lejano de la cámara está a 900 unidades y aquí hacen falta ≈ 8 km de fondo: todo el grupo va a escala E = 0,1
// (1 m = 0,1 unidades). DENTRO del grupo todo está en metros. Ejes: suelo y = 0; la línea va por x ≈ 0 hacia −z (hacia Buffalo).
// EL PLANO: un dron alto detrás de la central, a la derecha de la línea: la central abajo a la izquierda y la línea hasta el horizonte.
// «1896» en el cielo en «anio»; en «corriente» la cámara empuja despacio siguiendo la línea; en «buffalo» se encienden las luces de la
// ciudad al final de la línea (así se ve que la corriente ha llegado) con «• BUFFALO»; el contador «40 km» llega a 40 en «kilometros».
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, normalMap, ruido, texDe, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = 0.1;                                   // escala del mundo
const VANO = 40, NP = 176, Z0 = -14, HP = 11.0;  // postes cada 40 m (≈ 7 km), el primero 12 m delante de la central; 11 m de alto
const YC1 = 10.15, YC2 = 9.25, LC = 2.7, ZC = -0.155;          // crucetas: altura, largo, desplazamiento del eje (van en la cara del poste)
const PINES = [[-1.15, YC1], [-0.42, YC1], [0.42, YC1], [1.15, YC1], [-1.15, YC2], [1.15, YC2]];   // aisladores (x, cruceta)
const HAIS = 0.05 + 0.10;                         // del eje de la cruceta a la base del aislador
const GARG = HAIS + 0.125;                        // … y a la garganta (donde va atado el cable)
const R_CABLE = 0.0085;                           // cable de cobre de ≈ 17 mm
// la central (nave de sillares de 16 × 40 m, paredes de 11 m): en sus ejes propios x ∈ [−16, 0] (la pared derecha en x = 0), z ∈ [0, 40]
// (el hastial de delante en z = 0); girada φ alrededor de y (la vemos de tres cuartos) y con la esquina delantera derecha en T
const EST = { x0: -16, x1: 0, z0: 0, z1: 40, h: 11, pend: 30 * Math.PI / 180, phi: -35 * Math.PI / 180, T: V(3, 0, 8) };
const M_EST = new THREE.Matrix4().makeRotationY(EST.phi).setPosition(EST.T);
const CAMINO_X = 9.0;                             // el camino de los trineos va junto a la línea, a ≈ 9 m (con alguna curva suave)
const LUNA = V(0.53, 0.375, 0.76).normalize();    // hacia la luna: detrás y a la derecha de la cámara, 22° sobre el horizonte
const LUNA_COL = new THREE.Color(0.80, 0.88, 1.0);
const CIUDAD = { cx: -150, cz: -6950, sx: 900, sz: 420, entrada: V(0, 0, -6250) };
// cielo (lineal): cenit y horizonte; la niebla tiene el color de la luz de la luna dispersada (algo más clara que el cielo bajo)
const C_ZEN = [0.0028, 0.0042, 0.0098], C_HOR = [0.016, 0.021, 0.034];
const U = {   // uniformes compartidos por todos los materiales de la pieza
  uEsc: { value: E }, uNieblaCol: { value: new THREE.Color(0.019, 0.025, 0.039) }, uNieblaD: { value: 1 / 3200 }, uNieblaH: { value: 180 },
  uLuna: { value: LUNA.clone() }, uLunaI: { value: 0.9 }, uLunaCol: { value: LUNA_COL.clone() },
  uT: { value: 0 }, uResY: { value: 1920 }, uPx: { value: 0.0004 },
  uOn: { value: 1e4 },
  uZen: { value: new THREE.Color(...C_ZEN) }, uHor: { value: new THREE.Color(...C_HOR) },
};
let G, DOMO, LUZ, ENV = null, CABLES, LUCES;

const NIEBLA_GLSL = /* glsl */`
uniform vec3 uNieblaCol; uniform float uNieblaD, uNieblaH, uEsc;
// transmitancia entre la cámara y pW (mundo): niebla de densidad uNieblaD a ras de suelo que se aclara con la altura (escala uNieblaH)
float nieblaT(vec3 pW) {
  vec3 p = pW / uEsc, c = cameraPosition / uEsc;
  float d = length(p - c), dy = p.y - c.y, ec = exp(-max(c.y, 0.0) / uNieblaH);
  float k = abs(dy) > 0.05 ? (ec - exp(-max(p.y, 0.0) / uNieblaH)) * uNieblaH / dy : ec;
  return exp(-uNieblaD * d * max(k, 0.0));
}
vec3 niebla(vec3 col, vec3 pW) { return mix(uNieblaCol, col, nieblaT(pW)); }
`;

// ------------------------------------------------------------------ parches de sombreador (encadenados)
function parche(m, clave, f) {
  if (!m.userData.parches) {
    m.userData.parches = [];
    m.onBeforeCompile = sh => { for (const p of m.userData.parches) p.f(sh); };
    m.customProgramCacheKey = () => 'buffalo:' + m.type + ':' + m.userData.parches.map(p => p.clave).join('+');
  }
  m.userData.parches.push({ clave, f });
  return m;
}
// niebla (antes del tono, en lineal) para los materiales estándar de three
function conNiebla(m) {
  return parche(m, 'nb', sh => {
    for (const k of ['uNieblaCol', 'uNieblaD', 'uNieblaH', 'uEsc']) sh.uniforms[k] = U[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNbP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            q = instanceMatrix * q;
          #endif
          vNbP = (modelMatrix * q).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNbP;\n' + NIEBLA_GLSL)
      .replace('#include <opaque_fragment>', 'outgoingLight = niebla(outgoingLight, vNbP);\n#include <opaque_fragment>');
  });
}
// las normales de una superficie de revolución hacia fuera
function haciaFuera(g) {
  const p = g.attributes.position, n = g.attributes.normal; let s = 0;
  for (let i = 0; i < p.count; i++) s += p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i);
  if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}
// barra (caja) entre dos puntos: ancho w (en el plano que contiene «lado»), grueso t
function barra(a, b, w, t, lado = V(0, 0, 1)) {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.BoxGeometry(w, L, t);
  const y = d.clone().normalize(), z = lado.clone().sub(y.clone().multiplyScalar(lado.dot(y))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5)));
  return g;
}

// ------------------------------------------------------------------ cielo y entorno (los mismos colores en los dos)
function cieloRGB(dx, dy, dz) {
  const e = Math.max(dy, 0), k = sm(Math.pow(e, 0.45), 0, 1);
  const c = [0, 1, 2].map(i => lerp(C_HOR[i], C_ZEN[i], k));
  const cm = Math.max(0, dx * LUNA.x + dy * LUNA.y + dz * LUNA.z);   // más claro hacia la luna
  const g = 0.010 * Math.pow(cm, 6) + 0.004 * cm * cm;
  return [c[0] + g * 0.80, c[1] + g * 0.88, c[2] + g];
}
// la nieve iluminada por la luna y por el cielo (radiancia que ve un objeto mirando al suelo)
function nieveRGB(dy) {
  const alb = 0.85, Ei = U.uLunaI.value * LUNA.y, Ecielo = Math.PI * 0.008;
  const L = [LUNA_COL.r, LUNA_COL.g, LUNA_COL.b].map(c => alb * (Ei * c + Ecielo) / Math.PI);
  const k = sm(-dy, 0, 0.12), f = U.uNieblaCol.value;
  return [lerp(f.r, L[0], k), lerp(f.g, L[1], k), lerp(f.b, L[2], k)];
}
function entornoPropio(renderer) {
  const W = 256, H = 128, d = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const phi = ((i + 0.5) / W - 0.5) * 2 * Math.PI, th = ((j + 0.5) / H - 0.5) * Math.PI;
    const dx = Math.cos(th) * Math.cos(phi), dy = Math.sin(th), dz = Math.cos(th) * Math.sin(phi);
    const c = dy >= 0 ? cieloRGB(dx, dy, dz) : nieveRGB(dy), k = (j * W + i) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 1;
  }
  const tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
  return env;
}
// la bóveda del cielo (sigue a la cámara): degradado, algo más claro hacia la luna, estrellas pequeñas que titilan un poco
function domo() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uZen: U.uZen, uHor: U.uHor, uNieblaCol: U.uNieblaCol, uLuna: U.uLuna, uLunaCol: U.uLunaCol, uT: U.uT, uPx: U.uPx },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec3 uZen, uHor, uNieblaCol, uLuna, uLunaCol; uniform float uT, uPx; varying vec3 vDir;
      float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      void main() {
        vec3 d = normalize(vDir); float e = d.y;
        float k = smoothstep(0.0, 1.0, pow(max(e, 0.0), 0.45));
        vec3 col = mix(uHor, uZen, k);
        float cm = max(dot(d, uLuna), 0.0);
        col += vec3(0.80, 0.88, 1.0) * (0.010 * pow(cm, 6.0) + 0.004 * cm * cm);
        // estrellas: una como mucho por celda de una rejilla 3D cortada por la esfera; casi todas débiles
        vec3 q = d * 300.0, c = floor(q);
        float hs = h13(c);
        if (hs < 0.075 && e > 0.0) {
          vec3 sd = normalize(c + 0.25 + 0.5 * h33(c));
          float a = length(d - sd), s = uPx * 0.62;
          float mag = pow(h13(c + 17.0), 7.0) * 0.9 + 0.035 * h13(c + 5.0);
          float tw = 0.82 + 0.18 * sin(uT * (11.0 + 9.0 * hs) + hs * 300.0);
          float ext = smoothstep(0.02, 0.22, e);
          vec3 tinte = mix(vec3(1.0, 0.86, 0.72), vec3(0.78, 0.86, 1.0), h13(c + 3.0));
          col += tinte * mag * tw * ext * exp(-a * a / (s * s)) * (0.62 * 0.62) / max(s * s / (uPx * uPx), 0.3845);
        }
        col = mix(col, uNieblaCol, smoothstep(0.012, -0.004, e));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false,
  });
  const g = new THREE.SphereGeometry(8000, 64, 32);
  const D = new THREE.Mesh(g, m); D.renderOrder = -10; D.frustumCulled = false;
  return D;
}

// ------------------------------------------------------------------ texturas procedurales
function texturas() {
  const T = {};
  { const w = 256, h = ruido(w, w, 6, 5, 11);   // dunas de nieve (grande) y ondas (mediano)
    T.macroN = normalMap(h, w, w, 6.0); T.macroN.minFilter = THREE.LinearMipmapLinearFilter;
    const v = ruido(w, w, 4, 4, 23); T.macro = texDe(v, w, w, x => x); }
  { // madera de poste: vetas largas (ruido estirado) y grietas
    const w = 64, H = 512, h = new Float32Array(w * H), n1 = ruido(w, 64, 3, 4, 31), n2 = ruido(w, H, 4, 3, 37);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      let v = n1[Math.floor(y / 8) * w + x] * 0.6 + n2[y * w + x] * 0.15 + 0.25 * Math.sin(x * 0.9 + n2[y * w + x] * 4);
      for (const [cx, a] of [[9, 0.9], [27, 0.7], [44, 1.0], [58, 0.6]]) { const ww = 0.9 + 0.6 * Math.sin(y * 0.013 + cx); v -= a * Math.exp(-(((x - cx - 1.5 * Math.sin(y * 0.02 + cx)) / ww) ** 2)) *(0.5 + 0.5 * Math.sin(y * 0.009 + cx * 3)); }
      h[y * w + x] = v;
    }
    T.maderaN = normalMap(h, w, H, 1.6); T.maderaN.wrapS = T.maderaN.wrapT = THREE.RepeatWrapping;
    T.madera = texDe(h, w, H, v => { const k = cl(0.80 + 0.22 * v, 0.35, 1.05); return [0.40 * k, 0.355 * k, 0.31 * k]; }, true);
  }
  { // sillares de piedra caliza gris claro (hiladas de 0,55 m, piezas de 0,8–1,6 m) — 1 baldosa = 6,4 × 6,6 m
    const w = 512, H = 512, h = new Float32Array(w * H), col = new Float32Array(w * H), mx = 6.4, my = 6.6, n = ruido(w, H, 40, 4, 41);
    const filas = 12, fy = my / filas;
    for (let r = 0; r < filas; r++) {
      let x = rnd(r * 3.1) * 1.2; const juntas = [x - mx]; while (x < mx * 2) { x += 0.8 + 0.8 * rnd(r * 7.7 + x); juntas.push(x); }
      for (let py = 0; py < H; py++) { const yy = py / H * my; if (yy < r * fy || yy >= (r + 1) * fy) continue;
        for (let px = 0; px < w; px++) { const xx = px / w * mx; let j = 0; while (juntas[j + 1] !== undefined && juntas[j + 1] <= xx) j++;
          const a = juntas[j], b = juntas[j + 1] ?? a + 1, dx = Math.min(xx - a, b - xx, xx + mx - a > 0 ? 9 : 9), dy = Math.min(yy - r * fy, (r + 1) * fy - yy);
          const borde = Math.min(Math.min(xx - a, b - xx), dy), id = r * 31 + j;
          h[py * w + px] = sm(borde, 0.0, 0.035) * (0.9 + 0.1 * n[py * w + px]) - 0.04 * rnd(id * 1.3);
          col[py * w + px] = borde < 0.012 ? -1 : (rnd(id * 2.9) - 0.5); } }
    }
    T.sillarN = normalMap(h, w, H, 5.0);
    T.sillar = texDe(col, w, H, (v, i) => { if (v < -0.5) return [0.50, 0.49, 0.47]; const k = 0.62 + 0.10 * v + 0.06 * (n[i] - 0.5); return [k * 1.0, k * 0.985, k * 0.95]; }, true);
    T.sillar.anisotropy = 4;
  }
  return T;
}

// ------------------------------------------------------------------ EL SUELO: nieve con el camino de los trineos, las sombras de los postes y la luz de las ventanas
function suelo(S, T, tVent, rVent) {
  const g = new THREE.PlaneGeometry(12000, 10000, 60, 50).rotateX(-Math.PI / 2); g.translate(0, 0, -4000);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.8385, 0.866, 0.920), roughness: 0.82 });
  parche(m, 'suelo', sh => {
    Object.assign(sh.uniforms, { tMacro: { value: T.macro }, tMacroN: { value: T.macroN }, tVent: { value: tVent }, uVentR: { value: rVent }, uVentI: { value: 1.0 }, uLuna: U.uLuna });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSuelo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSuelo = transformed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tMacro, tMacroN, tVent; uniform vec4 uVentR; uniform float uVentI; uniform vec3 uLuna; varying vec3 vSuelo;
      float caminoX(float z) { return ${CAMINO_X.toFixed(2)} + 2.2 * sin(z * 0.0037 + 0.3) + 0.7 * sin(z * 0.0131 + 1.7); }
      vec2 segH(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return vec2(length(pa - ba * h), h); }
      // sombra (analítica) de los postes y sus crucetas: la luna proyecta cada punto a la altura y en el suelo desplazado y·D
      // (antialias: la penumbra nunca es más estrecha que lo que mide el píxel en el suelo, en la dirección que cruza la sombra)
      float sombraPostes(vec2 p, vec2 px, vec2 py, out float ao) {
        vec2 D = -uLuna.xz / uLuna.y; float lit = 1.0; ao = 1.0;
        vec2 nD = normalize(vec2(-D.y, D.x)); float fw = 0.5 * (abs(dot(px, nD)) + abs(dot(py, nD)));
        float kc = floor((${Z0.toFixed(1)} - p.y) / ${VANO.toFixed(1)});
        for (int i = -1; i <= 1; i++) {
          float k = kc + float(i);
          if (k < 0.0 || k > ${(NP - 1).toFixed(1)}) continue;
          vec2 b = vec2(0.12 * sin(k * 7.13), ${Z0.toFixed(1)} - k * ${VANO.toFixed(1)});
          float yaw = 0.035 * sin(k * 12.9898 + 1.3);
          float d0 = length(p - b); ao *= 1.0 - 0.22 * exp(-d0 * d0 / 0.35);
          vec2 f = segH(p, b, b + D * ${HP.toFixed(2)});
          float alto = f.y * ${HP.toFixed(2)}, r = mix(0.15, 0.11, f.y), pen = max(0.006 + alto / uLuna.y * 0.0046, fw);
          lit *= 1.0 - (1.0 - smoothstep(r - pen, r + pen, f.x)) * min(1.0, r / pen);
          vec2 ax = vec2(cos(yaw), -sin(yaw)), az = vec2(sin(yaw), cos(yaw)) * ${ZC.toFixed(3)};
          for (int j = 0; j < 2; j++) {
            float yc = j == 0 ? ${YC1.toFixed(2)} : ${YC2.toFixed(2)};
            vec2 c = b + az + D * yc;
            vec2 q = segH(p, c - ax * ${(LC / 2).toFixed(3)}, c + ax * ${(LC / 2).toFixed(3)});
            vec2 nC = vec2(-ax.y, ax.x); float fwC = 0.5 * (abs(dot(px, nC)) + abs(dot(py, nC)));
            float pc = max(0.006 + yc / uLuna.y * 0.0046, fwC), rc = 0.06;
            lit *= 1.0 - (1.0 - smoothstep(rc - pc, rc + pc, q.x)) * min(1.0, rc / pc) * 0.95;
          }
        }
        return lit;
      }`)
      .replace('#include <map_fragment>', `
      float aoP; float sombraP = sombraPostes(vSuelo.xz, dFdx(vSuelo.xz), dFdy(vSuelo.xz), aoP);
      vec4 mac = texture2D(tMacro, vSuelo.xz / 310.0);
      diffuseColor.rgb *= 0.94 + 0.10 * mac.r;
      // el camino: nieve apisonada, las dos rodadas de los patines del trineo y el pisoteo de los caballos en medio
      float dxC = vSuelo.x - caminoX(vSuelo.z), fwC = fwidth(dxC);
      float via = 1.0 - smoothstep(1.7, 2.6, abs(dxC));
      float wr = max(0.08, fwC * 1.2), rod = exp(-pow((abs(dxC) - 0.62) / wr, 2.0)) * (0.08 / wr) * (0.55 + 0.45 * texture2D(tMacro, vec2(vSuelo.x / 9.0, vSuelo.z / 61.0)).b);
      float wc = max(0.35, fwC * 1.2), cab = exp(-pow(dxC / wc, 2.0)) * (0.35 / wc) * (0.6 + 0.4 * mac.g);
      diffuseColor.rgb *= (1.0 - 0.05 * via) * (1.0 - 0.13 * rod) * (1.0 - 0.08 * cab) * aoP;
      float viaRod = clamp(rod + 0.4 * via, 0.0, 1.0);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.5, viaRod * 0.6);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 a = texture2D(tMacroN, vSuelo.xz / 160.0).xyz * 2.0 - 1.0, b = texture2D(tMacroN, vSuelo.xz / 23.0 + 0.37).xyz * 2.0 - 1.0;
        vec2 sl = (a.xy * 0.035 + b.xy * 0.004) * (1.0 - 0.7 * via);
        vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), nv = normalize((viewMatrix * vec4(sl.x, 1.0, sl.y, 0.0)).xyz);
        normal = normalize(normal + nv - up); }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sombraP;'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec2 q = (vSuelo.xz - uVentR.xy) * uVentR.zw;
        if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) reflectedLight.directDiffuse += material.diffuseColor * texture2D(tVent, q).rgb * uVentI; }`);
  });
  conNiebla(m);
  const M = new THREE.Mesh(g, m); M.receiveShadow = true;
  return M;
}

// luz de las ventanas sobre la nieve: cada ventana echa una mancha cálida que se abre y se apaga al alejarse de la pared
function luzVentanas(vent) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const v of vent) { x0 = Math.min(x0, v.p.x); x1 = Math.max(x1, v.p.x); z0 = Math.min(z0, v.p.z); z1 = Math.max(z1, v.p.z); }
  x0 -= 30; x1 += 30; z0 -= 30; z1 += 30;
  const w = 256, H = Math.round(w * (z1 - z0) / (x1 - x0));
  const h = new Float32Array(w * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) / w * (x1 - x0), z = z1 - (j + 0.5) / H * (z1 - z0);   // fila 0 = z1 (la textura se voltea al subir)
    let s = 0;
    for (const v of vent) {
      const dx = x - v.p.x, dz = z - v.p.z, d = dx * v.n.x + dz * v.n.z, l = dx * v.n.z - dz * v.n.x;
      if (d <= 0) continue;
      s += v.i * Math.exp(-((l / (1.0 + 0.24 * d)) ** 2)) * sm(d, 0.4, 2.6) * Math.exp(-d / 6.0) / (1 + 0.10 * d);
    }
    h[j * w + i] = s;
  }
  const t = texDe(h, w, H, v => [v * 1.0, v * 0.60, v * 0.30]);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { tex: t, rect: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
}

// ------------------------------------------------------------------ LA CENTRAL: nave de sillares con ventanales de arco encendidos y tejado nevado
function central(S, T) {
  const C = new THREE.Group(), { x0, x1, z0, z1, h, pend } = EST, W = x1 - x0, L = z1 - z0, GR = 0.7;
  const piedra = conNiebla(new THREE.MeshStandardMaterial({ map: T.sillar, normalMap: T.sillarN, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.88, color: 0xffffff }));
  const zocalo = conNiebla(new THREE.MeshStandardMaterial({ map: T.sillar, normalMap: T.sillarN, roughness: 0.92, color: 0x8a8884 }));
  const oscuro = conNiebla(new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.8 }));
  const nieve = conNiebla(new THREE.MeshStandardMaterial({ color: 0xe2e8f1, roughness: 0.82, normalMap: T.macroN, normalScale: new THREE.Vector2(0.08, 0.08) }));
  const sv = s => s.map(([x, y]) => new THREE.Vector2(x, y));
  // ventanal de arco de medio punto: centro s0, ancho a, alféizar y0, arranque del arco y1
  const arco = (s0, a, y0, y1, n = 14) => { const P = [[s0 - a / 2, y0], [s0 + a / 2, y0], [s0 + a / 2, y1]]; for (let i = 1; i < n; i++) { const t = Math.PI * i / n; P.push([s0 + Math.cos(t) * a / 2, y1 + Math.sin(t) * a / 2]); } P.push([s0 - a / 2, y1]); return P; };
  const vent = [], geoV = [];
  const muro = (ancho, perfil, huecos) => {   // perfil: contorno (s, y) de la pared; huecos: contornos de ventanas
    const sh = new THREE.Shape(sv(perfil)); for (const hh of huecos) sh.holes.push(new THREE.Path(sv(hh)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: GR, bevelEnabled: false, curveSegments: 12 });
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 6.4, p.getY(i) / 6.6);
    return g;
  };
  // paredes largas (a lo largo de z) con 6 ventanales; los hastiales con 2 ventanales y un óculo
  const nV = 6, paso = L / nV, a = 2.6, y0 = 2.8, y1 = 7.5;
  const huecosL = []; for (let i = 0; i < nV; i++) huecosL.push(arco(paso * (i + 0.5), a, y0, y1));
  const gl = muro(L, [[0, 0], [L, 0], [L, h], [0, h]], huecosL);
  const ri = gl.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).translate(x1, 0, z0);       // derecha (mira a +x)
  const le = gl.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)).translate(x0, 0, z1);        // izquierda (mira a −x)
  const ap = h + (W / 2) * Math.tan(pend);
  const perfilH = [[GR, 0], [W - GR, 0], [W - GR, h], [W, h], [W / 2, ap], [0, h], [GR, h]];
  const huecosH = [arco(W * 0.3, 2.3, y0, y1), arco(W * 0.7, 2.3, y0, y1)];
  const ocu = []; for (let i = 0; i < 20; i++) { const t = -i / 20 * Math.PI * 2; ocu.push([W / 2 + Math.cos(t) * 1.1, h + 1.6 + Math.sin(t) * 1.1]); }
  const gh = muro(W, perfilH, [...huecosH, ocu]);
  const fo = gh.clone().translate(x0, 0, z1 - GR);                                                                   // hastial de atrás (mira a +z)
  const fr = gh.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)).translate(x1, 0, z0 + GR);          // hastial de delante (mira a −z)
  for (const g of [ri, le, fo, fr]) { const m = new THREE.Mesh(g, piedra); m.castShadow = m.receiveShadow = true; C.add(m); }
  // pasamuros de la línea en el hastial de delante (por donde salen los seis cables): ménsula de hierro y aisladores
  const pasamuros = [];
  for (const [px, yc] of PINES) pasamuros.push(V(x0 + W / 2 + px * 0.85, 8.6 + (yc - YC2) * 0.9, z0 - 0.35));
  // ventanas (vidrio con la sala encendida detrás) y su luz sobre la nieve
  const vidrio = (P, s0, y0_, M) => { const sh = new THREE.Shape(sv(P)); const g = new THREE.ShapeGeometry(sh, 12); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) - s0, p.getY(i) - y0_); g.applyMatrix4(M); return g; };
  for (let i = 0; i < nV; i++) {
    const s0 = paso * (i + 0.5), P = arco(s0, a + 0.1, y0 - 0.05, y1);
    geoV.push(vidrio(P, s0, y0, new THREE.Matrix4().makeTranslation(x1 - 0.32, 0, z0).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))));
    geoV.push(vidrio(P, s0, y0, new THREE.Matrix4().makeTranslation(x0 + 0.32, 0, z1).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))));
    vent.push({ p: V(x1, 0, z0 + s0), n: V(1, 0, 0), i: 0.55 }, { p: V(x0, 0, z1 - s0), n: V(-1, 0, 0), i: 0.55 });
  }
  for (const f of [0.3, 0.7]) {
    const P = arco(W * f, 2.4, y0 - 0.05, y1);
    geoV.push(vidrio(P, W * f, y0, new THREE.Matrix4().makeTranslation(x0, 0, z1 - 0.32)));
    geoV.push(vidrio(P, W * f, y0, new THREE.Matrix4().makeTranslation(x1, 0, z0 + 0.32).multiply(new THREE.Matrix4().makeRotationY(Math.PI))));
    vent.push({ p: V(x0 + W * f, 0, z1), n: V(0, 0, 1), i: 0.5 }, { p: V(x1 - W * f, 0, z0), n: V(0, 0, -1), i: 0.5 });
  }
  const mv = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  parche(mv, 'ventana', sh => {
    sh.uniforms.uT = U.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vW; float hv(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <map_fragment>', `
      // vidrieras: maineles cada 0,62 m, travesaños cada 0,55 m; cada vidrio con su tono; la sala más clara arriba (las lámparas)
      vec2 c = vec2((vW.x + 1.3) / 0.62, vW.y / 0.55), id = floor(c), f = abs(fract(c) - 0.5);
      vec2 fw = fwidth(c) * 0.7, bw = vec2(0.045 / 0.62, 0.04 / 0.55);
      float vid = smoothstep(0.5 - bw.x - fw.x, 0.5 - bw.x + fw.x, 0.5 - f.x + 0.5 - 0.5) ;
      float barra = max(1.0 - smoothstep(bw.x - fw.x, bw.x + fw.x, 0.5 - f.x), 1.0 - smoothstep(bw.y - fw.y, bw.y + fw.y, 0.5 - f.y));
      float tono = 0.72 + 0.30 * hv(id) - 0.25 * smoothstep(1.6, 0.6, vW.y + 0.3 * sin(vW.x * 2.3 + id.x));
      diffuseColor.rgb = vec3(1.0, 0.56, 0.24) * 2.4 * tono * (1.0 - 0.92 * barra) * (0.85 + 0.25 * smoothstep(1.0, 4.5, vW.y));`);
  });
  conNiebla(mv);
  const VE = new THREE.Mesh(mergeGeometries(geoV), mv); C.add(VE);
  // zócalo (piedra más oscura) y cornisa
  { const g = new THREE.BoxGeometry(W + 0.36, 1.1, L + 0.36); g.translate((x0 + x1) / 2, 0.55, (z0 + z1) / 2); S.R.uvMundo(g, 6.4);
    const m = new THREE.Mesh(g, zocalo); m.castShadow = m.receiveShadow = true; C.add(m); }
  { const perfil = [[-0.02, 0.62], [0.22, 0.55], [0.5, 0.36], [0.85, 0.14], [1.25, 0.02], [1.5, -0.05]], gs = [];
    const banco = (a, b, n) => {   // a lo largo de la pared de a a b (en el suelo, local), hacia fuera n
      const P = [], I = [], N = 10;
      for (let j = 0; j <= N; j++) { const t = j / N, ox = lerp(a.x, b.x, t), oz = lerp(a.z, b.z, t), hh = 0.75 + 0.35 * Math.sin(t * 9.1 + a.x) * Math.sin(t * 3.3 + a.z);
        for (const [d, y] of perfil) P.push(ox + n.x * (0.18 + d * hh), y * hh, oz + n.z * (0.18 + d * hh)); }
      const m = perfil.length; for (let j = 0; j < N; j++) for (let i = 0; i < m - 1; i++) { const q = j * m + i, r = q + m; I.push(q, q + 1, r, r, q + 1, r + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.setIndex(I); g.computeVertexNormals(); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); gs.push(g);
    };
    const e = 0.18;
    banco(V(x1, 0, z0 - e), V(x1, 0, z1 + e), V(1, 0, 0)); banco(V(x0, 0, z1 + e), V(x0, 0, z0 - e), V(-1, 0, 0));
    banco(V(x0 - e, 0, z0), V(x1 + e, 0, z0), V(0, 0, -1)); banco(V(x1 + e, 0, z1), V(x0 - e, 0, z1), V(0, 0, 1));
    const m = new THREE.Mesh(mergeGeometries(gs), conNiebla(new THREE.MeshStandardMaterial({ color: 0xe2e8f1, roughness: 0.85 }))); m.receiveShadow = true; C.add(m); }
  for (const [x, s] of [[x1, 1], [x0, -1]]) {
    const g = new THREE.BoxGeometry(0.55, 0.45, L + 0.9); g.translate(x + s * 0.12, h - 0.22, (z0 + z1) / 2); S.R.uvMundo(g, 6.4);
    const m = new THREE.Mesh(g, piedra); m.castShadow = m.receiveShadow = true; C.add(m);
  }
  // tejado a dos aguas (cumbrera a lo largo de z) con nieve encima, y el lucernario de la cumbrera
  const sl = (W / 2 + 0.8) / Math.cos(pend);
  for (const s of [1, -1]) {
    const g = new THREE.BoxGeometry(sl, 0.32, L + 1.4);
    const ms = [nieve, nieve, nieve, oscuro, nieve, nieve];   // la capa de nieve se ve en el canto del alero
    const m = new THREE.Mesh(g, ms); m.castShadow = m.receiveShadow = true;
    m.rotation.z = -s * pend; m.position.set((x0 + x1) / 2 + s * (sl / 2) * Math.cos(pend) - s * 0.05, ap - (sl / 2) * Math.sin(pend) + 0.12, (z0 + z1) / 2);
    C.add(m);
  }
  { const lg = L * 0.62, g = new THREE.BoxGeometry(2.2, 1.3, lg); g.translate((x0 + x1) / 2, ap + 0.55, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, oscuro); m.castShadow = true; C.add(m);
    for (const s of [1, -1]) { const sl2 = 1.6 / Math.cos(pend), g2 = new THREE.BoxGeometry(sl2, 0.16, lg + 0.5), m2 = new THREE.Mesh(g2, [oscuro, oscuro, nieve, oscuro, oscuro, oscuro]);
      m2.rotation.z = -s * pend; m2.position.set((x0 + x1) / 2 + s * (sl2 / 2) * Math.cos(pend) * 0.95, ap + 1.25 + 0.4 - (sl2 / 2) * Math.sin(pend), (z0 + z1) / 2); m2.castShadow = true; C.add(m2); } }
  // ménsula de los pasamuros
  { const g = new THREE.BoxGeometry(3.0, 0.12, 0.5); g.translate(x0 + W / 2, 8.45, z0 - 0.25); const m = new THREE.Mesh(g, oscuro); m.castShadow = true; C.add(m);
    const g2 = new THREE.BoxGeometry(3.0, 0.12, 0.5); g2.translate(x0 + W / 2, 8.45 - (YC1 - YC2) * 0.9, z0 - 0.25); C.add(new THREE.Mesh(g2, oscuro)); }
  C.applyMatrix4(M_EST);
  return { C, vent: vent.map(v => ({ p: v.p.clone().applyMatrix4(M_EST), n: v.n.clone().transformDirection(M_EST), i: v.i })), pasamuros: pasamuros.map(p => p.applyMatrix4(M_EST)) };
}

// ------------------------------------------------------------------ LOS POSTES (instanciados) y los cables
const postX = k => 0.12 * Math.sin(k * 7.13), postZ = k => Z0 - k * VANO, postYaw = k => 0.035 * Math.sin(k * 12.9898 + 1.3);
function matPoste(k) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.004 * Math.sin(k * 3.7), postYaw(k), 0.004 * Math.sin(k * 5.3 + 2), 'YXZ'));
  return new THREE.Matrix4().compose(V(postX(k), 0, postZ(k)), q, V(1, 1, 1));
}
function postes(S, T) {
  // madera: fuste con la punta en tejadillo, dos crucetas y los pernos de madera de los aisladores
  const fuste = new THREE.CylinderGeometry(0.11, 0.15, HP, 12, 6, false); fuste.translate(0, HP / 2, 0);
  { const p = fuste.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > HP - 1e-3) p.setY(i, HP - Math.abs(p.getX(i)) * 0.6); fuste.computeVertexNormals();
    const uv = fuste.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 3.0); }
  const gm = [fuste];
  for (const yc of [YC1, YC2]) { const c = new THREE.BoxGeometry(LC, 0.10, 0.09); c.translate(0, yc, ZC); const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.8); gm.push(c); }
  for (const [x, yc] of PINES) { const p = new THREE.CylinderGeometry(0.019, 0.026, 0.13, 7); p.translate(x, yc + 0.05 + 0.065, ZC); gm.push(p); }
  const geoMadera = mergeGeometries(gm.map(g => g.index ? g.toNonIndexed() : g));
  // herrajes: tirantes de pletina de la cruceta al poste y los pernos
  const gh = [];
  for (const yc of [YC1, YC2]) for (const s of [-1, 1]) gh.push(barra(V(s * 0.70, yc - 0.04, ZC + 0.05), V(s * 0.10, yc - 0.72, -0.12), 0.035, 0.007, V(0, 0, 1)));
  for (const yc of [YC1, YC2]) { const b = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6).rotateX(Math.PI / 2); b.translate(0, yc, -0.04); gh.push(b); }
  const geoHierro = mergeGeometries(gh.map(g => g.index ? g.toNonIndexed() : g));
  // aisladores de vidrio (dos faldas), con un poco de nieve encima
  const perfil = [[0.0, 0.170], [0.030, 0.168], [0.044, 0.160], [0.049, 0.148], [0.048, 0.134], [0.043, 0.128], [0.043, 0.116], [0.050, 0.110], [0.060, 0.098], [0.072, 0.072], [0.082, 0.042], [0.085, 0.032], [0.080, 0.028], [0.066, 0.036], [0.056, 0.032], [0.060, 0.012], [0.062, 0.0], [0.054, 0.0], [0.034, 0.010], [0.0, 0.014]];
  const ais = haciaFuera(torno(perfil.map(([r, y]) => [r * 1.1, y * 1.1]), 14).rotateX(-Math.PI / 2));
  const ga = [], gn = [];
  for (const [x, yc] of PINES) {
    ga.push(ais.clone().translate(x, yc + HAIS, ZC));
    const cap = new THREE.SphereGeometry(0.042, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, 0.45, 1); cap.translate(x, yc + HAIS + 0.182, ZC); gn.push(cap);
  }
  for (const yc of [YC1, YC2]) { const n = new THREE.CylinderGeometry(0.046, 0.046, LC - 0.08, 8, 1).rotateZ(Math.PI / 2); n.scale(1, 0.42, 0.95); n.translate(0, yc + 0.05 + 0.006, ZC); gn.push(n); }
  { const mo = torno([[0.0, 0.16], [0.18, 0.15], [0.42, 0.06], [0.75, 0.0]], 16).rotateX(-Math.PI / 2); gn.push(haciaFuera(mo)); }   // la nieve amontonada al pie
  const geoVidrio = mergeGeometries(ga.map(g => g.toNonIndexed())), geoNieve = mergeGeometries(gn.map(g => g.index ? g.toNonIndexed() : g));
  // los postes lejanos (a más de ≈ 500 m, donde un aislador mide menos de un píxel): solo el fuste y las crucetas, con pocas caras
  const fl = new THREE.CylinderGeometry(0.11, 0.15, HP, 6, 1); fl.translate(0, HP / 2, 0);
  const gl = [fl]; for (const yc of [YC1, YC2]) { const c = new THREE.BoxGeometry(LC, 0.10, 0.09); c.translate(0, yc, ZC); gl.push(c); }
  const geoMaderaL = mergeGeometries(gl.map(g => g.toNonIndexed()));
  const mMadera = conNiebla(new THREE.MeshStandardMaterial({ map: T.madera, normalMap: T.maderaN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.86, color: 0xffffff }));
  const mHierro = conNiebla(new THREE.MeshStandardMaterial({ color: 0x2b2a29, metalness: 0.75, roughness: 0.62 }));
  const mVidrio = conNiebla(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.16, 0.38, 0.35), roughness: 0.07, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 1.6 }));
  const mNieve = conNiebla(new THREE.MeshStandardMaterial({ color: 0xe9eef6, roughness: 0.8 }));
  const P = new THREE.Group(), NC = 12;
  for (const [g, m, k0, k1] of [[geoMadera, mMadera, 0, NC], [geoHierro, mHierro, 0, NC], [geoVidrio, mVidrio, 0, NC], [geoNieve, mNieve, 0, NC], [geoMaderaL, mMadera, NC, NP]]) {
    const im = new THREE.InstancedMesh(g, m, k1 - k0);
    for (let k = k0; k < k1; k++) im.setMatrixAt(k - k0, matPoste(k));
    im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; P.add(im);
  }
  return P;
}
// punto de amarre del cable j en el poste k (mundo, metros)
function amarre(k, j) { const [x, yc] = PINES[j]; return V(x, yc + GARG, ZC).applyMatrix4(matPoste(k)); }

// cables: cintas que siempre miran a la cámara, con el ancho real (o al menos ≈ 1 píxel, y entonces más transparentes: así un cable de
// 17 mm a 300 m no parpadea ni desaparece); se iluminan como cilindros de cobre (reflejo del cielo y de la nieve, brillo de la luna)
function cables(pasamuros) {
  const P = [], T = [], L = [], I = []; let n = 0;
  const tramo = (a, b, sag, N) => {
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), y = lerp(a.y, b.y, t) - 4 * sag * t * (1 - t);
      const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y - 4 * sag * (1 - 2 * t);
      for (const lado of [-1, 1]) { P.push(x, y, z); T.push(dx, dy, dz); L.push(lado); }
      if (i < N) { const v = n + i * 2; I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
    n += (N + 1) * 2;
  };
  for (let j = 0; j < 6; j++) {
    const a = pasamuros[j], b = amarre(0, j);
    tramo(a, b, 0.22, 12);
    for (let k = 0; k < NP - 1; k++) tramo(amarre(k, j), amarre(k + 1, j), 0.52 + 0.06 * rnd(k * 7 + j), k < 14 ? 16 : 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(T, 3));
  g.setAttribute('aLado', new THREE.Float32BufferAttribute(L, 1)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uRadio: { value: R_CABLE }, uMinPx: { value: 1.1 }, uNieve: { value: new THREE.Color() } },
    vertexShader: /* glsl */`
      attribute vec3 aTan; attribute float aLado;
      uniform float uEsc, uResY, uRadio, uMinPx;
      varying float vU, vFade; varying vec3 vSide, vView, vMundo;
      void main() {
        vec4 c = modelViewMatrix * vec4(position, 1.0);
        vec3 t = normalize((modelViewMatrix * vec4(aTan, 0.0)).xyz), v = normalize(-c.xyz), s = normalize(cross(t, v));
        float px = 2.0 * max(-c.z, 1e-4) / (projectionMatrix[1][1] * uResY);
        float r = uRadio * uEsc, rr = max(r, 0.5 * uMinPx * px);
        vFade = r / rr; c.xyz += s * aLado * rr;
        gl_Position = projectionMatrix * c;
        vU = aLado; vSide = s; vView = v; vMundo = (modelMatrix * vec4(position, 1.0)).xyz;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uLuna, uLunaCol, uZen, uHor, uNieve; uniform float uLunaI;
      varying float vU, vFade; varying vec3 vSide, vView, vMundo;
      ${NIEBLA_GLSL}
      void main() {
        float u = clamp(vU, -1.0, 1.0);
        vec3 nV = normalize(vSide * u + vView * sqrt(max(0.0, 1.0 - u * u)));
        mat3 iv = transpose(mat3(viewMatrix));
        vec3 n = normalize(iv * nV), vw = normalize(iv * vView);
        vec3 F0 = vec3(0.80, 0.50, 0.37);                               // cobre (algo oscurecido)
        vec3 r = reflect(-vw, n);
        vec3 env = mix(uNieve, mix(uHor, uZen, smoothstep(0.0, 0.6, r.y)), smoothstep(-0.25, 0.25, r.y));
        vec3 h = normalize(uLuna + vw); float nh = max(dot(n, h), 0.0), nl = max(dot(n, uLuna), 0.0);
        vec3 col = F0 * (env + uLunaCol * uLunaI * nl * 0.20 * pow(nh, 110.0) * 14.0);
        col = niebla(col, vMundo);
        gl_FragColor = vec4(col, vFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  { const c = nieveRGB(-1); m.uniforms.uNieve.value.setRGB(c[0], c[1], c[2]); }
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 2;
  return M;
}

// ------------------------------------------------------------------ BUFFALO: las luces de la ciudad (puntos de ≈ 1 píxel, sin halo)
function luces() {
  const N = 1400, P = [], A = [], C = [], I = [], R = [], F = [];
  const ang = 0.31, ca = Math.cos(ang), sa = Math.sin(ang), e = CIUDAD.entrada;
  const g = (i, k) => { let s = 0; for (let j = 0; j < 4; j++) s += rnd(i * 13.7 + k * 3.1 + j * 0.71); return (s - 2) / 0.58; };   // ≈ normal
  for (let i = 0; i < N; i++) {
    const nuc = rnd(i * 2.9) < 0.55;   // el centro, más denso; el resto, barrios que se van aclarando
    let u = g(i, 1) * CIUDAD.sx * (nuc ? 0.22 : 0.5), v = g(i, 2) * CIUDAD.sz * (nuc ? 0.3 : 0.55);
    // calles: casi todas las luces van en una cuadrícula (manzanas de 110 × 85 m), girada respecto a la línea
    if (rnd(i * 5.3) < 0.75) { if (rnd(i * 9.1) < 0.5) u = Math.round(u / 110) * 110 + (rnd(i * 2.2) - 0.5) * 8; else v = Math.round(v / 85) * 85 + (rnd(i * 2.7) - 0.5) * 8; }
    const x = CIUDAD.cx + u * ca - v * sa, z = CIUDAD.cz + u * sa + v * ca;
    const alto = rnd(i * 4.4) < 0.04 ? 18 + 40 * rnd(i * 6.6) : 3 + 7 * rnd(i * 6.6);
    const arco = rnd(i * 8.8) < 0.15;   // lámparas de arco (blancas, fuertes); el resto, gas y bombillas
    const col = arco ? [1.0, 0.93, 0.84] : rnd(i * 3.3) < 0.5 ? [1.0, 0.62, 0.30] : [1.0, 0.74, 0.42];
    const ii = (arco ? 2.4 + 2.2 * rnd(i * 1.9) : 0.45 + 1.1 * rnd(i * 1.9)) * (0.55 + 0.45 * Math.exp(-(u * u) / (2 * 400 * 400)));
    const ret = 0.30 * cl(Math.hypot(x - e.x, z - e.z) / 1500) + 0.10 * rnd(i * 7.7);   // se encienden en ≈ 0,4 s, desde la entrada de la línea
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, alto, z); A.push(cx, cy); C.push(...col); I.push(ii); R.push(ret); F.push(rnd(i * 11.3)); }
  }
  const idx = []; for (let i = 0; i < N; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aEsq', new THREE.Float32BufferAttribute(A, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aI', new THREE.Float32BufferAttribute(I, 1));
  geo.setAttribute('aRet', new THREE.Float32BufferAttribute(R, 1)); geo.setAttribute('aFase', new THREE.Float32BufferAttribute(F, 1)); geo.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uRpx: { value: 2.6 } },
    vertexShader: /* glsl */`
      attribute vec2 aEsq; attribute vec3 aCol; attribute float aI, aRet, aFase;
      uniform float uRpx, uResY, uT, uOn; varying vec2 vE; varying vec3 vCol;
      ${NIEBLA_GLSL}
      void main() {
        vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        float t = uT - uOn - aRet, on = smoothstep(0.0, 0.10, t);
        float tw = 1.0 + 0.16 * sin(uT * (8.0 + 6.0 * aFase) + aFase * 40.0) * sin(uT * 2.7 + aFase * 17.0);
        vCol = aCol * aI * on * tw * nieblaT((modelMatrix * vec4(position, 1.0)).xyz) * mix(vec3(1.0, 0.42, 0.16), vec3(1.0), smoothstep(0.0, 0.3, t));
        vE = aEsq;
        float asp = projectionMatrix[1][1] / projectionMatrix[0][0];
        gl_Position = c + vec4(aEsq.x * uRpx * 2.0 / (uResY / asp), aEsq.y * uRpx * 2.0 / uResY, 0.0, 0.0) * c.w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uRpx; varying vec2 vE; varying vec3 vCol;
      void main() {
        float r2 = dot(vE, vE) * uRpx * uRpx;
        gl_FragColor = vec4(vCol * exp(-r2 / (2.0 * 0.62 * 0.62)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const M = new THREE.Mesh(geo, m); M.frustumCulled = false; M.renderOrder = 3;
  return M;
}

// ------------------------------------------------------------------ ARBOLEDAS: setos y árboles sin hojas entre los campos, hasta el
// horizonte. Una textura de 400 × 25 m con los árboles dibujados rama a rama (líneas de lienzo con su grosor real: lo fino sale suave, no en
// escalera) que se repite en tiras verticales; con la niebla se van aclarando hacia el horizonte
// el pincel: árboles sin hojas dibujados rama a rama en un lienzo (g), con el suelo en y = H, k píxeles por metro y el azar R
function pincel(g, H, k, R) {
  const seg = (x0, y0, x1, y1, w) => { g.lineWidth = Math.max(0.35, w); g.globalAlpha = Math.min(1, w / 0.35); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const rama = (x, y, ang, len, w, d, erguido) => {
    let cx = x, cy = y, a = ang;
    for (let i = 0; i < 3; i++) {
      a += (R() - 0.5) * 0.35; a *= erguido;
      const l = len / 3, nx = cx + Math.sin(a) * l, ny = cy - Math.cos(a) * l, wi = w * (1 - 0.12 * i);
      seg(cx, cy, nx, ny, wi);
      if (d <= 4 && d >= 1 && R() < 0.55) rama(nx, ny, a + (R() < 0.5 ? -1 : 1) * (0.6 + 0.6 * R()), len * 0.4, wi * 0.55, d - 2, erguido);
      cx = nx; cy = ny;
    }
    if (d <= 0) return;
    const nh = 2 + (R() < (d > 4 ? 0.45 : 0.3) ? 1 : 0);
    for (let i = 0; i < nh; i++) {
      const na = a + (i - (nh - 1) / 2) * (0.45 + 0.45 * R()) * 1.15 + (R() - 0.5) * 0.3;
      rama(cx, cy, na, len * (0.70 + 0.16 * R()), w * 0.66, d - 1, erguido);
    }
  };
  return {
    // tipo 0: olmo (copa en vaso, ramas que suben); 1: roble/arce (copa ancha); h en píxeles; d = niveles de ramas
    arbol: (x, h, tipo, d = 6) => rama(x, H, (R() - 0.5) * 0.08, h * (tipo ? 0.30 : 0.38), h * 0.024, d, tipo ? 0.985 : 0.955),
    mata: (x, h) => { const ns = 5 + Math.floor(R() * 6); for (let i = 0; i < ns; i++) rama(x + (R() - 0.5) * 1.6 * k, H, (R() - 0.5) * 1.3, h * 0.45, 0.05 * k, 3, 0.985); },
  };
}
function texArboleda(sem) {
  const W = 4096, H = 256, k = W / 400;   // 10,24 px por metro; 25 m de alto
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineCap = 'round';
  let n = 0; const R = () => rnd(++n * 0.7311 + sem * 171.3);
  const { arbol, mata } = pincel(g, H, k, R);
  let x = R() * 6 * k;
  while (x < W) {
    const r = R(), n0 = n;
    const dibuja = ox => { n = n0; if (r < 0.32) mata(x + ox, (1.8 + 2.4 * R()) * k); else arbol(x + ox, (8 + 13 * R()) * k, R() < 0.5 ? 0 : 1); };
    dibuja(0); if (x > W - 14 * k) dibuja(-W); if (x < 14 * k) dibuja(W);
    x += (r < 0.32 ? 2.5 + 3 * R() : 6 + 11 * R()) * k;
    if (R() < 0.07) x += (15 + 30 * R()) * k;   // un claro
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 2;
  return t;
}
function arboledas() {
  const tex = [texArboleda(1), texArboleda(2)];
  const mat = tx => new THREE.ShaderMaterial({
    uniforms: { ...U, tArb: { value: tx } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vMundo;
      void main() { vUv = uv; vMundo = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tArb; uniform vec3 uLunaCol; uniform float uLunaI; varying vec2 vUv; varying vec3 vMundo;
      ${NIEBLA_GLSL}
      void main() {
        float a = texture2D(tArb, vUv).a;
        if (a < 0.004) discard;
        vec3 col = vec3(0.0055, 0.0058, 0.0064) + uLunaCol * uLunaI * 0.0025;
        gl_FragColor = vec4(niebla(col, vMundo), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const MT = tex.map(mat), A = new THREE.Group();
  const tira = (pts, sem, du = 0) => {   // pts: [[x, z], …] en el suelo; la tira mide 25 m de alto (la altura de la textura)
    const P = [], UV = [], I = []; let s = du;
    const L = 400, Ht = 25;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      P.push(pts[i][0], -0.6, pts[i][1], pts[i][0], Ht, pts[i][1]); UV.push(s / L, -0.6 / Ht, s / L, 1);
      if (i) { const v = (i - 1) * 2; I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const M = new THREE.Mesh(g, MT[sem % 2]); M.frustumCulled = false; M.renderOrder = 1; A.add(M);
  };
  const recta = (x0, x1, z, paso = 25) => { const p = []; for (let x = x0; x <= x1 + 1e-6; x += paso) p.push([x, z + 5 * Math.sin(x * 0.013 + z)]); return p; };
  // setos entre los campos, perpendiculares a la línea, con un hueco donde pasan la línea y el camino
  const filas = [[-420, 1], [-950, 2], [-1600, 3], [-2400, 4], [-3350, 5], [-4400, 6], [-5550, 7]];
  for (const [z, s] of filas) { tira(recta(-2600 - 400 * rnd(s), -18 - 20 * rnd(s * 3), z), s, 37 * s); tira(recta(16 + 25 * rnd(s * 5), 2600 + 400 * rnd(s * 7), z), s + 1, 91 * s); }
  // árboles sueltos cerca (a los lados del camino y de la línea)
  for (const [x, z, l, s] of [[-60, 60, 34, 3], [42, -120, 28, 4], [-75, -260, 40, 5], [36, -610, 30, 6]]) tira([[x - l / 2, z], [x + l / 2, z]], s, 53 * s);
  return A;
}

// ------------------------------------------------------------------ BUILD
export async function build(S) {
  G = new THREE.Group(); G.scale.setScalar(E); S.scene.add(G);
  const T = texturas();
  const { C, vent, pasamuros } = central(S, T); G.add(C);
  const LV = luzVentanas(vent);
  G.add(suelo(S, T, LV.tex, LV.rect));
  G.add(postes(S, T));
  CABLES = cables(pasamuros); G.add(CABLES);
  LUCES = luces(); G.add(LUCES);
  G.add(arboledas());
  DOMO = domo(); G.add(DOMO);
  // la luna: direccional con sombras (solo la central las proyecta; las de los postes las pinta el suelo)
  LUZ = new THREE.DirectionalLight(LUNA_COL, U.uLunaI.value); LUZ.castShadow = true;
  LUZ.shadow.mapSize.set(2048, 2048); LUZ.shadow.bias = -0.0004; LUZ.shadow.normalBias = 0.04 * E; LUZ.shadow.radius = 2;
  const c = LUZ.shadow.camera; c.left = c.bottom = -120 * E; c.right = c.top = 120 * E; c.near = 10 * E; c.far = 1400 * E;
  G.add(LUZ, LUZ.target);
  ENV = entornoPropio(S.renderer);
  return { G };
}

// ------------------------------------------------------------------ EL PLANO
// cámara: un dron detrás de la central, a la derecha de la línea. Deriva despacio desde el principio y en «corriente» empuja siguiendo la
// línea (un solo empujón que frena suave hasta el final). Claves en metros [px, py, pz, tx, ty, tz]; o.cam = { a, b, fov, t0, t1 } las cambia
const CAM = { a: [12, 40, 190, -5.1, -0.5, -160], b: [10, 33, 130, -2.2, -0.7, -220], fov: 42 };
function poseCam(tl, m, dur, o = {}) {
  const K = { ...CAM, ...(o.cam || {}) }, mc = m.corriente ?? 1.41;
  const dv = K.deriva ?? 0.07, k = dv * tl / dur + (1 - dv) * eio(sm(tl, K.t0 ?? mc - 0.3, K.t1 ?? dur + 0.3));
  const f = i => lerp(K.a[i], K.b[i], k);
  return { p: V(f(0), f(1), f(2)), t: V(f(3), f(4), f(5)), fov: K.fov };
}
const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
// un punto del cuadro (nx, ny ∈ [−1, 1]) a d metros de la cámara con la pose «c» (metros) → mundo (unidades)
function enCuadro(c, nx, ny, d) {
  _f.copy(c.t).sub(c.p).normalize(); _r.crossVectors(_f, V(0, 1, 0)).normalize(); _u.crossVectors(_r, _f);
  const t = Math.tan(c.fov * Math.PI / 360);
  return c.p.clone().addScaledVector(_f, d).addScaledVector(_u, ny * d * t).addScaledVector(_r, nx * d * t * 9 / 16).multiplyScalar(E);
}
const anchoCuadro = (c, d) => 2 * d * Math.tan(c.fov * Math.PI / 360) * 9 / 16 * E;

export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 4.62;
  // «kilometros» = el segundo en que suena «cuarenta»: el contador sube antes («a unos…») y llega a 40 justo ahí
  const mA = m.anio ?? 0.26, mB = m.buffalo ?? 2.37, mK = m.kilometros ?? 3.34;   // «corriente» la usa la cámara (poseCam)
  const c = poseCam(tl, m, dur, o), cam = S.cam;
  cam.position.copy(c.p).multiplyScalar(E); cam.up.set(0, 1, 0); cam.lookAt(c.t.clone().multiplyScalar(E));
  if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld(true);
  // uniformes del fotograma
  const tam = S.renderer.getDrawingBufferSize(new THREE.Vector2());
  U.uT.value = tl; U.uResY.value = tam.y; U.uPx.value = cam.fov * Math.PI / 180 / tam.y;
  // la corriente llega a Buffalo en «buffalo»: las luces de la ciudad se encienden (desde la entrada de la línea hacia dentro)
  U.uOn.value = mB;
  // la bóveda sigue a la cámara; la sombra de la luna, centrada delante de la cámara (ajustada a la rejilla de sus téxeles: no tiembla)
  DOMO.position.copy(c.p);
  { const a = c.p.clone().lerp(c.t, 0.25); a.y = 0; const fwd = LUNA.clone().negate(), rt = new THREE.Vector3().crossVectors(V(0, 1, 0), fwd).normalize(), up = new THREE.Vector3().crossVectors(fwd, rt);
    const tx = 240 / 2048, x = Math.round(a.dot(rt) / tx) * tx, y = Math.round(a.dot(up) / tx) * tx, z = a.dot(fwd);
    const q = rt.multiplyScalar(x).add(up.multiplyScalar(y)).add(fwd.multiplyScalar(z));
    LUZ.target.position.copy(q); LUZ.position.copy(q).addScaledVector(LUNA, 600); }
  // rótulos: «1896» en el aire; «• BUFFALO» señalando las luces; el contador «40 km»
  const rot = [];
  const cA = poseCam(mA, m, dur, o), cK = poseCam(mK - 0.55, m, dur, o), cB = poseCam(mB + 0.3, m, dur, o);
  const opA = sm(tl, mA, mA + 0.18) * (1 - sm(tl, mB - 0.3, mB - 0.02));
  if (opA > 0) rot.push({ txt: '1896', grande: true, pos: enCuadro(cA, 0, 0.66, 600), w: anchoCuadro(cA, 600) * 0.95, op: opA });
  const opB = sm(tl, mB + 0.02, mB + 0.25);
  if (opB > 0) { const pc = V(CIUDAD.entrada.x - 120, 12, CIUDAD.entrada.z - 600).multiplyScalar(E), pl = enCuadro(cB, -0.05, 0.40, 900);
    rot.push({ txt: 'BUFFALO', punto: true, pos: pl, w: anchoCuadro(cB, 900) * 0.52, op: opB, linea: pc, lineaDesde: pl.clone().add(V(0, -0.045 * anchoCuadro(cB, 900), 0)) }); }
  const k0 = mK - 0.55, opK = sm(tl, k0 - 0.04, k0 + 0.08);
  if (opK > 0) { const n = Math.round(40 * eo(sm(tl, k0, mK))); rot.push({ txt: `${n} km`, grande: true, pos: enCuadro(cK, 0, 0.70, 600), w: anchoCuadro(cK, 600) * 1.0, op: opK }); }
  // luz: el entorno «noche» (apaga los soles de los demás) y encima el entorno propio (cielo y nieve)
  S.entorno('noche', { int: 1, fondo: 0x000000 });
  if (ENV) { S.scene.environment = ENV; S.scene.environmentIntensity = 1; S.scene.environmentRotation.set(0, 0, 0); }
  return { entorno: '', rotulos: rot, fundido: 0, exposicion: o.exp ?? 1.0 };
}
