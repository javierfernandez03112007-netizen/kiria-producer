// «El volante sin barra»: EL DIRECTOR (render). Estudio negro de anuncio de producto (estudio.js), las piezas de la dirección (piezas.js) y
// el coche de luz y cristal (coche.js). Lo que pasa en el tiempo lo decide planos.js (tiempos de la voz: historia.js ← ../tiempos.json).
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
//
// Cada fotograma se pinta en HDR lineal y se ACUMULA (n subfotogramas): desenfoque de movimiento real (obturador de 180° a 60 fps),
// desenfoque de foco real (la cámara se mueve por la apertura apuntando al plano de foco) y antialias (sub-píxel). Después: florecido
// (bloom) de lo que pasa de 1, viñeta, tono (Neutral), grano fino. Los rótulos van encima, nítidos y sin tono (de «El motor de 13 kilos»).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { M, F, FIN, cargarTiempos } from './historia.js';
import { buildEstudio } from './estudio.js';
import * as PZ from './piezas.js';
import { buildCoche } from './coche.js';
import * as PL from './planos.js';

const { cl, sm, lerp, eio } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.004, 60); scene.add(cam);
const HUD = new THREE.Scene();                     // rótulos (encima de todo, después del tono)
const S = { scene, cam, renderer, V, THREE, U, M, F, FIN, P: {} };
window.S = S; window.END = FIN;

// ------------------------------------------------------------------ EL RELOJ (versión 2, Javi: «hay varios parones»): la voz nueva tiene
// las pausas más cortas; la escena sigue en sus segundos (historia.js) y cada fotograma del vídeo (n) se pinta en el segundo o = S(n) de la
// escena (reloj.json, de reloj.py): velocidad 1 mientras se habla; en las pausas, más deprisa y sin tirones (H, velocidad 1 en los bordes).
// Con window.CAMS (depuración y portada) no se usa: el t que se pide es ya el de la escena.
let RELOJ = null;
async function cargarReloj() {
  try {
    const r = await fetch(new URL('./reloj.json', import.meta.url)); if (!r.ok) throw new Error('HTTP ' + r.status);
    RELOJ = await r.json(); window.END = RELOJ.fin_video;
  } catch (e) { console.error('ERROR reloj.json (la escena va con el reloj del vídeo)', e); }
}
function escena(n) {
  if (!RELOJ || window.CAMS) return n;
  const T = RELOJ.tramos;
  if (n <= T[0][0]) return n - T[0][0] + T[0][2];
  for (const [n0, n1, o0, o1] of T) {
    if (n > n1) continue;
    const x = (n - n0) / (n1 - n0), r = (o1 - o0) / (n1 - n0);
    return o0 + (n1 - n0) * ((2 - 2 * r) * x * x * x + (3 * r - 3) * x * x + x);
  }
  return T[T.length - 1][3] + (n - T[T.length - 1][1]);
}
window.escena = escena;

// ------------------------------------------------------------------ RÓTULOS (como en el Tourbillon, en blanco: estudio negro)
let FUENTE_OK = false;
async function cargarFuente() {
  try {
    for (const [fam, f, w] of [['InterK', 'Inter-Bold.otf', 700], ['InterK', 'Inter-Black.otf', 900], ['InterK', 'Inter-SemiBold.otf', 600]]) {
      const ff = new FontFace(fam, `url(../../../engine/fonts/${f})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
    }
    FUENTE_OK = true; window.FUENTE_OK = true;
  } catch (e) { console.error('ERROR fuente', e); }
}
const ROT = [];
function rotuloMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 30; m.visible = false; m.frustumCulled = false; HUD.add(m);
  const lg = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
  const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false }));
  ln.renderOrder = 29; ln.visible = false; ln.frustumCulled = false; HUD.add(ln);
  const pt = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false }));
  pt.renderOrder = 29; pt.visible = false; pt.frustumCulled = false; HUD.add(pt);
  return { m, c, tex, ln, pt, key: '' };
}
function rotuloSet(L, o) {
  if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; L.ln.visible = false; L.pt.visible = false; return; }
  const key = [o.txt, o.sub, o.punto, o.grande, o.alin, o.color, o.caja].join('|');
  if (L.key !== key) {
    L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
    const Fn = FUENTE_OK ? 'InterK' : 'Arial', al = o.alin || 'centro', peso = o.grande ? 900 : 700;
    g.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center'; g.textBaseline = 'middle';
    const x0 = al === 'izq' ? 24 : al === 'der' ? w - 24 : w / 2;
    g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = o.color || '#ffffff';
    const txt = (o.punto ? '• ' : '') + o.txt;
    let fs = o.grande ? 190 : o.sub ? 104 : 112;
    g.font = `${peso} ${fs}px ${Fn}`;
    const ancho = g.measureText(txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${Fn}`; }
    if (o.caja) {        // pastilla oscura detrás del texto: se lee también sobre una pieza clara (el plato plateado de imanes)
      const aw = Math.min(g.measureText(txt).width, w - 56), xc = al === 'izq' ? x0 + aw / 2 : al === 'der' ? x0 - aw / 2 : x0;
      const rh = fs * 1.32, rw = aw + fs * 0.62, rx = xc - rw / 2, ry = h * 0.52 - rh / 2, rr = rh / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,0)'; g.fillStyle = 'rgba(6,7,9,0.66)';
      g.beginPath(); g.moveTo(rx + rr, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, rr); g.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
      g.arcTo(rx, ry + rh, rx, ry, rr); g.arcTo(rx, ry, rx + rw, ry, rr); g.closePath(); g.fill(); g.restore();
    }
    g.fillText(txt, x0, o.sub ? h * 0.36 : h * 0.52);
    if (o.sub) { g.font = `600 58px ${Fn}`; g.fillStyle = 'rgba(255,255,255,0.86)'; g.fillText(o.sub, x0, h * 0.82); }
    L.tex.needsUpdate = true;
  }
  const op = o.op ?? 1;
  L.m.visible = true; L.m.material.opacity = op; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.3);
  if (o.linea) {
    const p = L.ln.geometry.attributes.position, a = o.lineaDesde || o.pos;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, o.linea.x, o.linea.y, o.linea.z); p.needsUpdate = true;
    L.ln.visible = true; L.ln.material.opacity = op * 0.9;
    // punto en la pieza (un círculo pequeño de tamaño fijo en pantalla)
    const d = cam.position.distanceTo(o.linea), r = 0.0042 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    L.pt.visible = true; L.pt.material.opacity = op; L.pt.position.copy(o.linea); L.pt.quaternion.copy(cam.quaternion); L.pt.scale.setScalar(r);
  } else { L.ln.visible = false; L.pt.visible = false; }
}
const _p = new THREE.Vector3(), _f = new THREE.Vector3();
const LIM = { x: 0.80, arriba: 0.80, abajo: -0.30 };
const _mc = document.createElement('canvas').getContext('2d');
function fracTexto(o) {
  const Fn = FUENTE_OK ? 'InterK' : 'Arial';
  _mc.font = `${o.grande ? 900 : 700} ${o.grande ? 190 : o.sub ? 104 : 112}px ${Fn}`;
  let w = Math.min(_mc.measureText((o.punto ? '• ' : '') + o.txt).width, 968);
  if (o.sub) { _mc.font = `600 58px ${Fn}`; w = Math.max(w, _mc.measureText(o.sub).width); }
  return Math.min(1, w / 1024);
}
function junto(p, dx = 0, dy = 0.14, mx = LIM.x) {
  cam.updateMatrixWorld(); _p.copy(p).project(cam);
  return V(cl(_p.x + dx, -mx, mx), cl(_p.y + dy, LIM.abajo, LIM.arriba), Math.min(_p.z, 0.9999)).unproject(cam);
}
function enPantalla(x, y, d = 2) { cam.getWorldDirection(_f); _p.copy(cam.position).addScaledVector(_f, d).project(cam); return V(x, y, _p.z).unproject(cam); }
function anchoEn(pos, fr) { cam.getWorldDirection(_f); const d = _f.dot(_p.copy(pos).sub(cam.position)); return fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect; }
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fade = (t, a, b, e = 0.18) => sm(t, a - 0.02, a + e) * (1 - sm(t, b - e, b));
// ------------------------------------------------------------------ CÁMARA: claves con Catmull-Rom no uniforme (pasa por cada clave sin
// parones). Una clave = [t, ...valores]. Las de la frase 4 van en coordenadas polares alrededor del eje del motor (θ, ρ, y), así los
// caminos curvan alrededor del disco en vez de cortarlo.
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
const polar = (th, rho, y) => V(rho * Math.cos(th), y, -rho * Math.sin(th));
function integra(w, a, t, h = 1 / 120) { let ang = 0; for (let s = a; s < t; s += h) { const d = Math.min(h, t - s); ang += w(s + d / 2) * d; } return ang; }
const VUELTA = 2 * Math.PI;

// ================================================================== LA HISTORIA EN EL TIEMPO: planos.js
function et(r, txt, a, op, o = {}) {
  if (!a || op <= 0.003) return;
  const fr = o.fr ?? 0.40, punto = o.punto ?? true;
  const mx = Math.min(0.85, Math.max(0, 0.95 - fr * fracTexto({ txt, sub: o.sub, punto })));
  const dx = o.dx ?? 0, dy = o.dy ?? 0.14, pos = junto(a, dx, dy, mx);
  const q = { txt, sub: o.sub, pos, w: anchoEn(pos, fr), op, punto, caja: o.caja };
  q.linea = a; q.lineaDesde = junto(a, dx, dy - (dy >= 0 ? 0.035 : -0.035), mx);
  r.rotulos.push(q);
}
function cartel(r, o) {                          // rótulo fijo en pantalla (x, y en −1…1; fr = ancho en fracción de la pantalla)
  const pos = enPantalla(o.x ?? 0, o.y ?? 0.62, 2);
  r.rotulos.push({ txt: o.txt, sub: o.sub, pos, w: anchoEn(pos, o.fr ?? 0.56), op: o.op ?? 1, grande: o.grande, punto: o.punto, color: o.color });
}
let K = null, E = null, P = null, C = null;
// LUCES que van con la cámara (como en una foto de producto: las piezas son negras sobre negro y se leen por sus bordes): una de contra
// detrás de lo que se mira (recorta las siluetas: el neumático, el aro del volante) y una principal suave arriba a un lado de la cámara
const LUZ = { contra: new THREE.DirectionalLight(0xffffff, 0), clave: new THREE.DirectionalLight(0xffffff, 0), suelo: new THREE.DirectionalLight(0xffffff, 0) };
for (const l of Object.values(LUZ)) { scene.add(l); scene.add(l.target); }
// (versión 2b, Javi: «un poco más vistoso todo») COLOR: la contra (las siluetas) azul eléctrico, la principal cálida y la de abajo violeta,
// con la misma luminancia que antes (k); un punto más de exposición y de florecido. Los colores van en lineal.
const LOOK = {
  contra: new THREE.Color(0.40, 0.70, 1.0), kContra: 1.5, clave: new THREE.Color(1.0, 0.84, 0.66), kClave: 1.15,
  suelo: new THREE.Color(0.62, 0.42, 1.0), kSuelo: 1.9, expo: 1.15, bloom: 1.6,
};
window.LOOK = LOOK;
LUZ.contra.color.copy(LOOK.contra); LUZ.clave.color.copy(LOOK.clave); LUZ.suelo.color.copy(LOOK.suelo);
const _fl = new THREE.Vector3(), _rt = new THREE.Vector3(), _ob = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function luces(r) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_fl);
  _rt.copy(_fl).cross(_up).normalize();
  const L = { contra: 3.2, clave: 0.9, suelo: 0.35, lado: 1, ...(r.luces || {}) };
  _ob.copy(cam.position).addScaledVector(_fl, L.dist ?? 2.2);
  const f = _fl.clone().setY(0).normalize();
  LUZ.contra.position.copy(_ob).addScaledVector(f, 6).addScaledVector(_up, 3.2).addScaledVector(_rt, 2.2 * L.lado); LUZ.contra.target.position.copy(_ob); LUZ.contra.intensity = L.contra * LOOK.kContra;
  LUZ.clave.position.copy(_ob).addScaledVector(f, -4).addScaledVector(_up, 5).addScaledVector(_rt, -3.5 * L.lado); LUZ.clave.target.position.copy(_ob); LUZ.clave.intensity = L.clave * LOOK.kClave;
  LUZ.suelo.position.copy(_ob).addScaledVector(f, -2).addScaledVector(_up, -1.2).addScaledVector(_rt, 1.0 * L.lado); LUZ.suelo.target.position.copy(_ob); LUZ.suelo.intensity = L.suelo * LOOK.kSuelo;
}
function direccion(t, tv = t) {   // t = segundo de la escena; tv = segundo del vídeo (la cámara va con él: planos.js)
  const r = { rotulos: [], mb: 8, exposicion: 1.0, negro: 1, dof: null, tv };
  if (cam.near !== 0.004 || cam.far !== 60) { cam.near = 0.004; cam.far = 60; cam.updateProjectionMatrix(); }
  PL.dirige(t, r, K);
  luces(r);
  return r;
}

// ------------------------------------------------------------------ ACUMULACIÓN, FLORECIDO Y TONO
let PO = null;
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
// Obturador y sub-píxel DESCORRELADOS (de lab_bascula.js): con el sub-píxel (Halton 2,3) en el mismo orden que el tiempo, lo que cae
// deprisa sumaba sus copias en grupos de 3 y dejaba rayas horizontales cada ≈ 3 px. Cada subfotograma va en su tramo del obturador con un
// desplazamiento al azar (fijo) y las parejas de sub-píxel en un orden barajado (fijo): el antialias de lo quieto queda igual.
const BAR = {};
function barajado(n) {
  if (BAR[n]) return BAR[n];
  let a = (0x9e3779b9 ^ Math.imul(n, 0x85ebca6b)) | 0;
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = p[i]; p[i] = p[j]; p[j] = x; }
  return (BAR[n] = { p, u: p.map(() => rnd()) });
}
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _fw = new THREE.Vector3(), _foc = new THREE.Vector3();
// mueve la cámara por la apertura (desenfoque de foco) para el subfotograma i de n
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
    if (n >= 4) cam.clearViewOffset();
    P.suma.uniforms.t.value = destino.texture; P.suma.uniforms.k.value = 1 / n;
    renderer.autoClear = false; pasa(P.suma, P.acc); renderer.autoClear = ac;
  }
  S.mbSub = false;
  // florecido
  const kb = r0.bloom ?? 1;
  P.filtro.uniforms.t.value = P.acc.texture; P.filtro.uniforms.px.value.set(0.5 / P.acc.width, 0.5 / P.acc.height); P.filtro.uniforms.umbral.value = r0.umbral ?? 1.2;
  pasa(P.filtro, P.niv[0].d);
  for (let i = 1; i < P.niv.length; i++) { const s = P.niv[i - 1].d; P.baja.uniforms.t.value = s.texture; P.baja.uniforms.px.value.set(1 / s.width, 1 / s.height); pasa(P.baja, P.niv[i].d); }
  for (let i = P.niv.length - 2; i >= 0; i--) {
    const s = i === P.niv.length - 2 ? P.niv[i + 1].d : P.niv[i + 1].u;
    P.sube.uniforms.t.value = s.texture; P.sube.uniforms.b.value = P.niv[i].d.texture; P.sube.uniforms.px.value.set(1 / s.width, 1 / s.height); P.sube.uniforms.kb.value = 1;
    pasa(P.sube, P.niv[i].u);
  }
  P.fin.uniforms.kB.value = 0.05 * kb * LOOK.bloom; P.fin.uniforms.negro.value = r0.negro ?? 1; P.fin.uniforms.semilla.value = (r0.t || 0) * 37.0 % 100;
  renderer.toneMappingExposure = (r0.exposicion ?? 1.0) * LOOK.expo;
  pasa(P.fin, null);
}

// ------------------------------------------------------------------ arranque y bucle de render
async function build() {
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { console.error('ERROR shader', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
  await cargarFuente();
  await cargarTiempos();
  await cargarReloj();
  E = await buildEstudio(S);
  P = PZ.build(S, { calidad: 1 }); scene.add(P.G); S.P.piezas = P;
  C = buildCoche(S, P.G); S.P.coche = C;
  for (let i = 0; i < 8; i++) ROT.push(rotuloMesh());
  K = {
    THREE, S, scene, cam, renderer, HUD, U, V, M, F, FIN, E, P, C, D: PZ.D, PZ,
    camara: (p, m, fov) => U.camara(S, p, m, fov),
    et, cartel, enPantalla, anchoEn, junto, fade, fmt, polar, claveEn, crNU, integra, VUELTA, sm, eio, lerp, cl,
  };
  window.K = K;
  await PL.preparar(K);
}

window.renderAt = t => {          // t = segundo del vídeo (el obturador también: en las pausas la estela de movimiento sale más larga)
  const pinta = (dt = 0) => { const r = direccion(escena(t + dt), t + dt); r.t = t; return r; };
  const r = pinta(0);
  renderFrame(r, pinta);
  // rótulos (con la cámara del centro del obturador)
  const rc = pinta(0);
  for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], rc.rotulos && rc.rotulos[i]);
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(HUD, cam); renderer.autoClear = ac;
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
