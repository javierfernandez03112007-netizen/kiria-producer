// «El motor de 13 kilos»: LABORATORIO DE LA PUERTA (frases 3, 5 y 6: la puerta que sube y se abre, el empuje junto a las bisagras y el
// empuje en el pomo que la hace girar sin parar hasta volverse el plato del motor). Solo para hacer y enseñar puerta.js con el mismo
// render que el director (main.js): estudio negro (estudio.js), HDR acumulado (desenfoque de movimiento real, de foco y antialias por
// sub-píxel), florecido, viñeta, tono Neutral y grano; rótulos encima, nítidos. La cámara es la que traen las coreografías de
// puerta.js. En la frase 6, desde e.traspaso, un disco «del director» (disco.js, aparte) toma el relevo con P.colocar (sin salto).
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
//   PAGE=projects/motor_disco/web/lab_puerta.html PR=0.5 node capture.mjs <salida> 11.5,13.45,25.6,28.3,29.95,30.6
// En la página (LABINIT): window.MBMAX = n (tope de subfotogramas), window.CAMLAB = [px,py,pz, mx,my,mz, fov] (cámara fija, para mirar).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { buildEstudio } from './estudio.js';
import * as DISCO from './disco.js';
import * as PUERTA from './puerta.js';

const { cl } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.004, 60); scene.add(cam);
const HUD = new THREE.Scene();
const S = { scene, cam, renderer, V, THREE, U, M: PUERTA.MP, F: [], P: {} };
window.S = S; window.END = 33.1;

// ------------------------------------------------------------------ RÓTULOS (los de main.js: Inter, blancos, encima del tono)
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
  const key = [o.txt, o.grande].join('|');
  if (L.key !== key) {
    L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
    const Fn = FUENTE_OK ? 'InterK' : 'Arial', peso = o.grande ? 900 : 700;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#ffffff';
    let fs = o.grande ? 190 : 112;
    g.font = `${peso} ${fs}px ${Fn}`;
    const ancho = g.measureText(o.txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${Fn}`; }
    g.fillText(o.txt, w / 2, h * 0.52);
    L.tex.needsUpdate = true;
  }
  L.m.visible = true; L.m.material.opacity = o.op ?? 1; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.3);
}
const _p = new THREE.Vector3(), _f = new THREE.Vector3();
const LIM = { x: 0.80, arriba: 0.80, abajo: -0.30 };
function junto(p, dx = 0, dy = 0.14, mx = LIM.x) {
  cam.updateMatrixWorld(); _p.copy(p).project(cam);
  return V(cl(_p.x + dx, -mx, mx), cl(_p.y + dy, LIM.abajo, LIM.arriba), Math.min(_p.z, 0.9999)).unproject(cam);
}
function anchoEn(pos, fr) { cam.getWorldDirection(_f); const d = _f.dot(_p.copy(pos).sub(cam.position)); return fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect; }

// ================================================================== LA PIEZA EN EL TIEMPO
let P = null, E = null, D = null, MOT = null;
function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null, t };
  const e = P.estadoEn(t, PUERTA.MP);
  const c = window.CAMLAB ? { p: V(...window.CAMLAB.slice(0, 3)), m: V(...window.CAMLAB.slice(3, 6)), fov: window.CAMLAB[6] ?? 34, ap: 0 } : e.camara;
  U.camara(S, c.p, c.m, c.fov);
  // traspaso: el disco del director, colocado donde está el plato fundido, con el mismo ángulo (el rotor propio de la puerta se apaga)
  if (e.traspaso) {
    P.colocar(MOT); MOT.visible = true;
    D.set({ ang: e.ang, exp: 0, onda: 0, luz: 0, base: 0, halo: 0, luzPunto: 0 });
    P.set({ ...e, sinRotor: true, camPos: cam.position });
  } else { MOT.visible = false; P.set({ ...e, camPos: cam.position }); }
  E.set({ giroLuz: Math.PI, ...e.estudio });
  r.mb = e.mb; r.negro = e.negro ?? 1;
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.foco ?? c.p.distanceTo(c.m) } : null;
  for (const q of e.rotulos || []) {
    if (!(q.op > 0.003)) continue;
    const pos = junto(q.ancla, q.dx, q.dy);
    r.rotulos.push({ txt: q.txt, pos, w: anchoEn(pos, q.fr), op: q.op, grande: q.grande });
  }
  return r;
}

// ------------------------------------------------------------------ ACUMULACIÓN, FLORECIDO Y TONO (copia de main.js)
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
function pasa(mat, destino) { const P_ = PO; P_.q.material = mat; renderer.setRenderTarget(destino); renderer.render(P_.qs, P_.qc); }
const HALTON = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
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
  const P_ = postPreparar(), n = Math.max(1, Math.min(window.MBMAX || 99, r0.mb || 1)), ac = renderer.autoClear;
  const destino = n >= 4 ? P_.rt1 : P_.rtMS;
  renderer.setRenderTarget(P_.acc); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let i = 0; i < n; i++) {
    S.mbSub = i > 0;
    const r = n > 1 ? pinta((i / (n - 1) - 0.5) * (0.5 / 60)) : r0;
    apertura(r.dof, i, n);
    if (n >= 4) { const jx = HALTON(i + 1, 2) - 0.5, jy = HALTON(i + 1, 3) - 0.5; cam.setViewOffset(W, H, jx / PR, jy / PR, W, H); }
    renderer.setRenderTarget(destino); renderer.render(scene, cam);
    if (n >= 4) cam.clearViewOffset();
    P_.suma.uniforms.t.value = destino.texture; P_.suma.uniforms.k.value = 1 / n;
    renderer.autoClear = false; pasa(P_.suma, P_.acc); renderer.autoClear = ac;
  }
  S.mbSub = false;
  const kb = r0.bloom ?? 1;
  P_.filtro.uniforms.t.value = P_.acc.texture; P_.filtro.uniforms.px.value.set(0.5 / P_.acc.width, 0.5 / P_.acc.height); P_.filtro.uniforms.umbral.value = r0.umbral ?? 1.2;
  pasa(P_.filtro, P_.niv[0].d);
  for (let i = 1; i < P_.niv.length; i++) { const s = P_.niv[i - 1].d; P_.baja.uniforms.t.value = s.texture; P_.baja.uniforms.px.value.set(1 / s.width, 1 / s.height); pasa(P_.baja, P_.niv[i].d); }
  for (let i = P_.niv.length - 2; i >= 0; i--) {
    const s = i === P_.niv.length - 2 ? P_.niv[i + 1].d : P_.niv[i + 1].u;
    P_.sube.uniforms.t.value = s.texture; P_.sube.uniforms.b.value = P_.niv[i].d.texture; P_.sube.uniforms.px.value.set(1 / s.width, 1 / s.height); P_.sube.uniforms.kb.value = 1;
    pasa(P_.sube, P_.niv[i].u);
  }
  P_.fin.uniforms.kB.value = 0.05 * kb; P_.fin.uniforms.negro.value = r0.negro ?? 1; P_.fin.uniforms.semilla.value = (r0.t || 0) * 37.0 % 100;
  renderer.toneMappingExposure = r0.exposicion ?? 1.0;
  pasa(P_.fin, null);
}

// ------------------------------------------------------------------ arranque y bucle de render
async function build() {
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { console.error('ERROR shader', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
  await cargarFuente();
  await PUERTA.cargarMarcas();
  E = await buildEstudio(S);
  P = PUERTA.build(S); scene.add(P.G); S.P.puerta = P;
  E.ocultarEnReflejo(P.partes.cotas); E.ocultarEnReflejo(P.partes.estela);   // (la estela fina sale a puntos en el reflejo borroso)
  // el disco «del director» (el de main.js: D.G dentro de un grupo MOT), para probar el traspaso
  D = DISCO.build(S, { calidad: 1 }); D.partes.estator.visible = false; D.partes.rotSup.visible = false;
  MOT = new THREE.Group(); MOT.name = 'MOTOR'; MOT.add(D.G); MOT.visible = false; scene.add(MOT); S.MOT = MOT;
  for (let i = 0; i < 4; i++) ROT.push(rotuloMesh());
  if (window.TRAS) window.TRAS(P, S, E);                  // (laboratorio: retoques de prueba desde LABINIT)
}

window.renderAt = t => {
  const pinta = (dt = 0) => direccion(t + dt);
  const r = pinta(0); r.t = t;
  renderFrame(r, pinta);
  const rc = pinta(0);                                // rótulos con la cámara del centro del obturador
  for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], rc.rotulos[i]);
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(HUD, cam); renderer.autoClear = ac;
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
