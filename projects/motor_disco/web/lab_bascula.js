// «El motor de 13 kilos»: LABORATORIO DE LA BÁSCULA (frase 2: «Los mismos que el V16 del Bugatti… que pesa como veinte de estos»).
// Solo para hacer y enseñar la pieza bascula.js con el mismo render que el director (main.js): estudio negro (estudio.js), HDR acumulado
// (desenfoque de movimiento real, antialias por sub-píxel), florecido, viñeta, tono Neutral y grano; rótulos encima, nítidos.
// Cámara propia, tranquila, con un acento por idea: (1) el V16 cae y golpea (se ve grande, la cámara encaja el golpe); (2) «veinte de
// estos»: la cámara gira hacia la diagonal de la derecha y baja hasta la altura de los ojos mientras la torre crece (la torre gana
// altura en el cuadro); acaba con la báscula entera, el brazo que SE LEE recto (los dos platos en la misma línea) y la aguja en el cero.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
//   PAGE=projects/motor_disco/web/lab_bascula.html PR=0.5 node capture.mjs <salida> 5.5,6.15,9.0,10.0
// En la página (LABINIT): window.MBMAX = n (subfotogramas), window.CAMLAB = [px,py,pz, mx,my,mz, fov] (cámara fija para mirar), window.INFO = 1.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { M, F, cargarTiempos } from './historia.js';
import { buildEstudio } from './estudio.js';
import * as BASCULA from './bascula.js';

const { cl, sm, lerp } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.004, 60); scene.add(cam);
const HUD = new THREE.Scene();
const S = { scene, cam, renderer, V, THREE, U, M, F, P: {} };
window.S = S; window.END = 10.6;

// ------------------------------------------------------------------ RÓTULOS (los mismos que main.js: Inter, blancos, encima del tono)
let FUENTE_OK = false;
async function cargarFuente() {
  try {
    for (const [fam, f, w] of [['InterK', 'Inter-Bold.otf', 700], ['InterK', 'Inter-Black.otf', 900], ['InterK', 'Inter-SemiBold.otf', 600]]) {
      const ff = new FontFace(fam, `url(../../../engine/fonts/${f})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
    }
    FUENTE_OK = true;
  } catch (e) { console.error('ERROR fuente', e); }
}
const ROT = [];
function rotuloMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 30; m.visible = false; m.frustumCulled = false; HUD.add(m);
  return { m, c, tex, key: '' };
}
function rotuloSet(L, o) {
  if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; return; }
  const key = [o.txt, o.sub, o.grande, o.alin].join('|');
  if (L.key !== key) {
    L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
    const Fn = FUENTE_OK ? 'InterK' : 'Arial', al = o.alin || 'centro', peso = o.grande ? 900 : 700;
    g.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center'; g.textBaseline = 'middle';
    const x0 = al === 'izq' ? 24 : al === 'der' ? w - 24 : w / 2;
    g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#ffffff';
    let fs = o.grande ? 190 : o.sub ? 104 : 112;
    g.font = `${peso} ${fs}px ${Fn}`;
    const ancho = g.measureText(o.txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${Fn}`; }
    g.fillText(o.txt, x0, o.sub ? h * 0.36 : h * 0.52);
    if (o.sub) { g.font = `600 58px ${Fn}`; g.fillStyle = 'rgba(255,255,255,0.86)'; g.fillText(o.sub, x0, h * 0.82); }
    L.tex.needsUpdate = true;
  }
  L.m.visible = true; L.m.material.opacity = o.op ?? 1; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.3);
}
const _p = new THREE.Vector3(), _f = new THREE.Vector3();
// punto de la pantalla junto a p (desplazado dx, dy en coordenadas de pantalla −1…1, sin salirse de los márgenes)
function junto(p, dx = 0, dy = 0.14, mx = 0.62, arriba = 0.80, abajo = -0.80) {
  cam.updateMatrixWorld(); _p.copy(p).project(cam);
  return V(cl(_p.x + dx, -mx, mx), cl(_p.y + dy, abajo, arriba), Math.min(_p.z, 0.9999)).unproject(cam);
}
function anchoEn(pos, fr) { cam.getWorldDirection(_f); const d = _f.dot(_p.copy(pos).sub(cam.position)); return fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect; }

// ------------------------------------------------------------------ CÁMARA: claves con Catmull-Rom no uniforme, en órbita alrededor de un
// punto: [t, az (rad, 0 = de frente, + hacia la derecha), el (rad), r (m), cx, cy, cz, fov]
function crNU(K, t, j) {
  const n = K.length;
  if (t <= K[0][0]) return K[0][j];
  if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const k1 = K[i], k2 = K[i + 1];
  const k0 = i > 0 ? K[i - 1] : [k1[0] - (k2[0] - k1[0]), ...k1.slice(1)];
  const k3 = i + 2 < n ? K[i + 2] : [k2[0] + (k2[0] - k1[0]), ...k2.slice(1)];
  const [t0, t1, t2, t3] = [k0[0], k1[0], k2[0], k3[0]], [p0, p1, p2, p3] = [k0[j], k1[j], k2[j], k3[j]];
  const A1 = ((t1 - t) * p0 + (t - t0) * p1) / (t1 - t0), A2 = ((t2 - t) * p1 + (t - t1) * p2) / (t2 - t1), A3 = ((t3 - t) * p2 + (t - t2) * p3) / (t3 - t2);
  const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
  return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
}
const claveEn = (K, t) => K[0].slice(1).map((_, j) => crNU(K, t, j + 1));
let CAM = null;
function claves(T) {
  const g = T.golpe, re = T.recto;
  return [
    // (1) en diagonal desde delante a la izquierda y algo alta: el plato del V16 cerca y grande, el del disco detrás (se le ve saltar);
    // arriba, sitio para la caída. Un empujón lento hasta el golpe.
    [5.30, -0.95, 0.34, 7.0, -0.42, 1.62, 0.0, 32],
    [g - 0.30, -0.97, 0.335, 6.6, -0.45, 1.62, 0.0, 32],
    // la cámara baja con la caída y llega al golpe con el V16 en el centro; lo encaja (sacudida aparte) y se queda mientras el disco
    // salta y vuelve a caer
    [g, -0.98, 0.33, 6.3, -0.46, 1.40, 0.0, 32],
    [g + 0.85, -0.96, 0.34, 6.2, -0.44, 1.38, 0.0, 32],
    // «que pesa…»: empieza a girar hacia el frente
    [7.70, -0.62, 0.31, 7.0, -0.22, 1.55, 0.0, 32],
    // (2) «veinte de estos»: la torre en el tercio de la derecha, el V16 en el de la izquierda; sigue hacia la diagonal de la derecha y
    // BAJA mientras la torre crece (la torre se hace más alta en el cuadro) hasta quedar a la altura de los ojos (≈ 1,8 m): desde ahí
    // los dos platos caen en la misma línea del cuadro y el brazo SE LEE recto (desde arriba, la perspectiva lo inclinaba 13°)
    [T.lluvia, -0.08, 0.26, 7.6, 0.18, 1.75, 0.0, 32],
    [T.lluvia + 0.73, 0.30, 0.12, 8.7, 0.04, 1.85, 0.0, 32],
    [re + 0.03, 0.52, 0.0, 9.5, -0.04, 1.80, 0.0, 32],
    [re + 0.80, 0.56, -0.01, 9.6, -0.04, 1.80, 0.0, 32],
  ];
}
function camara(t, T) {
  if (window.CAMLAB) { const c = window.CAMLAB; return { p: V(c[0], c[1], c[2]), m: V(c[3], c[4], c[5]), fov: c[6] ?? 33 }; }
  if (!CAM) CAM = claves(T);
  const [az, el, r, cx, cy, cz, fov] = claveEn(CAM, t);
  const m = V(cx, cy, cz), p = U.orbita(m, r, az, el);
  // sacudida del golpe: un tirón hacia abajo que se amortigua en ≈ 0,3 s (cámara y mira juntas: el cuadro entero «encaja» el golpe)
  const tau = t - T.golpe;
  if (tau > 0 && tau < 0.8) {
    const s = 0.045 * Math.exp(-tau / 0.09) * Math.sin(Math.PI * 2 * 9 * tau + 0.2) + 0.012 * Math.exp(-tau / 0.25) * Math.sin(Math.PI * 2 * 4 * tau);
    p.y -= s; m.y -= s * 0.7;
  }
  return { p, m, fov };
}

// ================================================================== LA FRASE 2 EN EL TIEMPO
let B = null, E = null;
function direccion(t) {
  const r = { rotulos: [], mb: 8, exposicion: 1.0, negro: 1, dof: null, t };
  const e = BASCULA.estadoFrase2(t, M);
  B.set(e);
  const T = e.T;
  const c = camara(t, T);
  U.camara(S, c.p, c.m, c.fov);
  // luz: la de la báscula gira con la cámara (sus cajas siguen delante, como moverlas en cada plano); el suelo, un charco ancho
  const az = Math.atan2(c.p.x - c.m.x, c.p.z - c.m.z);
  B.luz({ giro: az * 0.3, k: 1.0 });
  E.set({ centro: V(0, 0, 0), altura: 1.4, sombra: 0.0, charco: 2.5, reflejo: 1.0, giroLuz: az * 0.6, luz: 1.0 });
  // desenfoque de movimiento: más subfotogramas cuando algo va deprisa (la caída del V16, el golpe, la lluvia)
  const rapido = (t > T.golpe - 0.6 && t < T.golpe + 0.9) || (t > T.lluvia - 0.6 && t < T.alineado + 0.1);
  const caida = t > T.golpe - 0.45 && t < T.golpe;            // el V16 en caída libre: ≈ 45 px de estela, hacen falta más copias
  r.mb = caida ? 48 : rapido ? 28 : 8;
  // rótulos: «252 KG» encima del V16 (en el hueco de arriba, en todos los planos; al final queda en pareja con el «20» de la torre);
  // el contador encima de la torre
  for (const q of e.rotulos) {
    if (q.op <= 0.003) continue;
    const a = B.ancla.sobreV16(), pos = junto(a, 0, 0.095);
    r.rotulos.push({ txt: q.txt, sub: q.sub, pos, w: anchoEn(pos, 0.54), op: q.op });
  }
  if (e.contador.op > 0.003 && e.contador.n > 0) {
    const a = B.ancla.cimaPila(), pos = junto(a, -0.19, 0.03);   // al lado de la cima de la torre (los discos que caen no lo cruzan)
    r.rotulos.push({ txt: String(e.contador.n), pos, w: anchoEn(pos, 0.30), op: e.contador.op, grande: true });
  }
  return r;
}

// ------------------------------------------------------------------ ACUMULACIÓN, FLORECIDO Y TONO (copiado de main.js, sin cambios)
let PO = null, INF = {};
function postPreparar() {
  if (PO) return PO;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const rtMS = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 });
  const rt1 = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType });
  const acc = rt(s.x, s.y);
  const niv = []; let w = s.x / 2, h = s.y / 2; for (let i = 0; i < 6; i++) { niv.push({ d: rt(w, h), u: rt(w, h) }); w /= 2; h /= 2; }
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const sh = (fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const suma = sh('uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * k, 1.0); }',
    { t: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const filtro = sh(`uniform sampler2D t; uniform vec2 px; uniform float umbral; varying vec2 vUv;
    void main(){
      vec3 c = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25;
      float b = max(c.r, max(c.g, c.b)), kn = umbral * 0.5;
      float so = clamp(b - umbral + kn, 0.0, 2.0 * kn); so = so * so / (4.0 * kn + 1e-4);
      c *= max(so, b - umbral) / max(b, 1e-4);
      gl_FragColor = vec4(min(c, vec3(60.0)), 1.0);
    }`, { t: { value: null }, px: { value: new THREE.Vector2() }, umbral: { value: 1.2 } });
  const baja = sh(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv).rgb * 4.0;
      c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb;
      gl_FragColor = vec4(c / 8.0, 1.0);
    }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  const sube = sh(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px; uniform float kb; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv).rgb * 4.0;
      c += (texture2D(t, vUv + px * vec2(-1.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(0.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(0.0, 1.0)).rgb) * 2.0;
      c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb;
      gl_FragColor = vec4(c / 16.0 + texture2D(b, vUv).rgb * kb, 1.0);
    }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, kb: { value: 1 } });
  const fin = new THREE.ShaderMaterial({
    uniforms: { tA: { value: acc.texture }, tB: { value: niv[0].u.texture }, kB: { value: 0.06 }, vig: { value: 0.28 }, negro: { value: 1 }, semilla: { value: 0 }, res: { value: new THREE.Vector2(s.x, s.y) } },
    vertexShader: vs,
    fragmentShader: `uniform sampler2D tA, tB; uniform float kB, vig, negro, semilla; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb * kB;
        vec2 q = (vUv - 0.5) * vec2(res.x / res.y, 1.0);
        c *= (1.0 - vig * smoothstep(0.18, 0.78, length(q))) * negro;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float n = h(gl_FragCoord.xy + semilla) + h(gl_FragCoord.yx * 1.37 + semilla * 1.7) - 1.0;
        gl_FragColor.rgb += n * (1.4 / 255.0);
      }`, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), suma); q.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(q);
  PO = { rtMS, rt1, acc, niv, suma, filtro, baja, sube, fin, q, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return PO;
}
function pasa(mat, destino) { const P = PO; P.q.material = mat; renderer.setRenderTarget(destino); renderer.render(P.qs, P.qc); }
const HALTON = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
// Obturador y sub-píxel DESCORRELADOS. Con el sub-píxel (Halton 2,3) en el mismo orden que el tiempo, lo que cae deprisa (el V16, los
// discos) sumaba sus copias en grupos de 3 (la base 3 en y) y dejaba rayas horizontales cada ≈ 3 px, con 12 subfotogramas igual que con
// 48; un desplazamiento en Halton 5 dentro de cada tramo hacía grupos de 5. Arreglo: cada subfotograma en su tramo del obturador con un
// desplazamiento al azar (fijo) y las parejas de sub-píxel en un orden barajado (fijo): el píxel se sigue cubriendo entero (antialias de
// lo quieto igual) y las copias de lo que se mueve quedan repartidas, un grano finísimo. (main.js tiene el mismo emparejamiento.)
const BAR = {};
function barajado(n) {
  if (BAR[n]) return BAR[n];
  let a = (0x9e3779b9 ^ Math.imul(n, 0x85ebca6b)) | 0;
  const rnd = () => {                                                   // mulberry32: determinista, el mismo en cada fotograma
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const p = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = p[i]; p[i] = p[j]; p[j] = x; }
  return (BAR[n] = { p, u: p.map(() => rnd()) });
}
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _fw = new THREE.Vector3(), _foc = new THREE.Vector3();
function apertura(dof, i, n) {
  if (!dof || !(dof.ap > 0) || n < 2) return;
  const k = (i * 7) % n, rr = dof.ap * Math.sqrt((k + 0.5) / n), a = k * 2.39996 + 0.6;
  cam.updateMatrixWorld();
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_fw);
  _foc.copy(cam.position).addScaledVector(_fw, dof.foco);
  cam.position.addScaledVector(_r, rr * Math.cos(a)).addScaledVector(_u, rr * Math.sin(a));
  cam.lookAt(_foc);
}
function renderFrame(r0, pinta) {
  const P = postPreparar(), n = Math.max(1, Math.min(window.MBMAX || 99, r0.mb || 1)), ac = renderer.autoClear;
  const destino = n >= 4 ? P.rt1 : P.rtMS;
  renderer.setRenderTarget(P.acc); renderer.setClearColor(0x000000, 1); renderer.clear();
  const bz = barajado(n);
  for (let i = 0; i < n; i++) {
    S.mbSub = i > 0;
    const r = n > 1 ? pinta(((i + bz.u[i]) / n - 0.5) * (0.5 / 60)) : r0;   // obturador de 1/120 s, por tramos (ver barajado)
    apertura(r.dof, i, n);
    if (n >= 4) { const k = bz.p[i] + 1, jx = HALTON(k, 2) - 0.5, jy = HALTON(k, 3) - 0.5; cam.setViewOffset(W, H, jx / PR, jy / PR, W, H); }
    renderer.setRenderTarget(destino); renderer.render(scene, cam);
    if (i === 0) INF = { tri: renderer.info.render.triangles, llamadas: renderer.info.render.calls };
    if (n >= 4) cam.clearViewOffset();
    P.suma.uniforms.t.value = destino.texture; P.suma.uniforms.k.value = 1 / n;
    renderer.autoClear = false; pasa(P.suma, P.acc); renderer.autoClear = ac;
  }
  S.mbSub = false;
  const kb = r0.bloom ?? 1;
  P.filtro.uniforms.t.value = P.acc.texture; P.filtro.uniforms.px.value.set(0.5 / P.acc.width, 0.5 / P.acc.height); P.filtro.uniforms.umbral.value = r0.umbral ?? 1.2;
  pasa(P.filtro, P.niv[0].d);
  for (let i = 1; i < P.niv.length; i++) { const s = P.niv[i - 1].d; P.baja.uniforms.t.value = s.texture; P.baja.uniforms.px.value.set(1 / s.width, 1 / s.height); pasa(P.baja, P.niv[i].d); }
  for (let i = P.niv.length - 2; i >= 0; i--) {
    const s = i === P.niv.length - 2 ? P.niv[i + 1].d : P.niv[i + 1].u;
    P.sube.uniforms.t.value = s.texture; P.sube.uniforms.b.value = P.niv[i].d.texture; P.sube.uniforms.px.value.set(1 / s.width, 1 / s.height); P.sube.uniforms.kb.value = 1;
    pasa(P.sube, P.niv[i].u);
  }
  P.fin.uniforms.kB.value = 0.05 * kb; P.fin.uniforms.negro.value = r0.negro ?? 1; P.fin.uniforms.semilla.value = (r0.t || 0) * 37.0 % 100;
  renderer.toneMappingExposure = r0.exposicion ?? 1.0;
  pasa(P.fin, null);
}

// ------------------------------------------------------------------ arranque y bucle de render
async function build() {
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { console.error('ERROR shader', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
  await cargarFuente();
  await cargarTiempos();
  E = await buildEstudio(S);
  B = await BASCULA.build(S, { calidad: window.CALIDAD || 0.3 }); S.P.bascula = B;   // 0,3: de lejos no se distingue del 0,5 (½ de triángulos)
  scene.add(B.G);
  for (let i = 0; i < 3; i++) ROT.push(rotuloMesh());
  E.ocultarEnReflejo(B.partes.sombraSuelo);
  if (window.INFO) console.error('INFO báscula: V16 sin caja (triángulos quitados) ' + B.v16Caja.quitados + ', caja V16 ' + JSON.stringify(B.v16Caja) + ', triángulos por disco ' + B.triDisco);
}

window.renderAt = t => {
  const t0 = performance.now();
  const pinta = (dt = 0) => { const r = direccion(t + dt); r.t = t; return r; };
  const r = pinta(0);
  renderFrame(r, pinta);
  const rc = pinta(0);
  for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], rc.rotulos[i]);
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(HUD, cam); renderer.autoClear = ac;
  if (window.INFO) console.error(`INFO t=${t.toFixed(3)} sub=${Math.min(window.MBMAX || 99, r.mb)} tri=${INF.tri} llamadas=${INF.llamadas} ${((performance.now() - t0) / 1000).toFixed(1)} s`);
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
