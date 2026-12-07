// «El ascensor de Otis»: el hombre que pidió que le cortaran la cuerda (Nueva York, 1854), su freno por dentro y el paracaídas de tu
// ascensor. Escena REALISTA con el kit de Bomberados (bomberados/plantillas/realismo): luz de fotos HDRI reales, materiales PBR, personas
// MakeHuman, sin desenfoque ni brillos, tono neutro. Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) /
// window.glLost / window.dbgEval.
//
// Cada pieza vive en su archivo (palacio.js, fabrica.js, freno.js, ascensor.js) y exporta:
//   build(S)                    → crea sus mallas DENTRO de un THREE.Group propio (S.scene.add(G)) y devuelve { G }
//   plano(S, nombre, tl, o)     → posa su plano «nombre» en el segundo tl desde que empieza el plano (o.dur = duración del plano,
//                                 o.m = marcas en segundos desde el inicio del plano) y coloca la cámara S.cam.
//                                 Devuelve { entorno, entornoOpc?, rotulos?, fundido?, exposicion?, sat?, mb? }
// gente.js no es una pieza: es el módulo de las personas de 1854 (caballeros, damas, obreros, Otis, el ayudante del hacha) que usan las piezas.
// Laboratorio (para probar una pieza suelta): window.LAB = { pieza: 'freno', plano: 'muelle', o: { dur: 6, m: {…} } } → renderAt(t) pinta ese
// plano en tl = t. Con LAB.cargar = ['freno'] solo se cargan esas piezas; LAB.entornos = ['blanco'] solo esos entornos.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { PLANOS, planoEn, FIN } from './historia.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(35, W / H, 0.005, 900); scene.add(cam);
const S = { scene, cam, renderer, R, V, THREE, P: {} };
window.S = S;
window.END = FIN;

// ------------------------------------------------------------------ ENTORNOS (luz de fotos HDRI reales, Poly Haven; ../preparar.py)
const ENTORNOS = {
  palacio: { hdri: 'leadenhall_market', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },      // mercado victoriano de hierro y cristal (luz de día por el techo)
  taller: { hdri: 'abandoned_workshop', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },      // nave de ladrillo con ventanas de arco y columnas de hierro
  desvan: { hdri: 'industrial_wooden_attic', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 }, // planta de arriba de un molino: vigas de madera, ventanas pequeñas
  blanco: { hdri: 'white_studio_05', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0xf0f0ee },         // estudio blanco con una caja de luz grande (el freno por dentro)
  gris: { hdri: 'white_studio_03', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0xd6d6d4 },           // estudio claro algo más contrastado
  tunel: { hdri: 'concrete_tunnel', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },          // pasillo de obra con focos (el hueco de un ascensor de hoy)
  softbox: { hdri: 'studio_small_09', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },        // estudio con cajas de luz neutras, fondo negro
  mono: { hdri: 'monochrome_studio_02', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },      // estudio neutro de tonos grises
  estudio: { hdri: 'ferndale_studio_11', rot: 0, int: 0.9, sol: 0, recorte: 1e9, fondo: 0x000000 },    // tubos de luz y caja de luz (más cálido)
  nave: { hdri: 'machine_shop_02', rot: 0, int: 1.0, sol: 0, recorte: 1e9, fondo: 0x000000 },           // nave de taller antiguo
};
const ENT = {};
async function cargarEntornos(nombres) {
  for (const n of nombres) {
    const d = ENTORNOS[n];
    const e = await R.entorno(renderer, scene, { hdri: d.hdri, rotacion: d.rot, intensidad: d.int, sol: d.sol || 0, recorte: d.recorte, sombraTam: d.sombraTam || 10, sombraRes: 2048 });
    if (!isFinite(e.sol.intensity) || !(d.sol > 0)) { e.sol.intensity = 0; e.sol.castShadow = false; }
    e.sol.visible = false; e.def = d; ENT[n] = e;
  }
}
// usar(nombre, { rot, int, fondo, fondoInt, sol }) → cambia la luz de la escena (lo que no se pasa, del entorno)
S.entorno = (n, o = {}) => {
  const e = ENT[n]; if (!e) return;
  for (const k in ENT) ENT[k].sol.visible = false;
  const d = { ...e.def, ...o }, rot = d.rot || 0;
  scene.environment = e.env; scene.environmentIntensity = d.int ?? 1; scene.environmentRotation.set(0, rot, 0);
  if (d.fondo === 'hdri') { scene.background = e.hdr; scene.backgroundRotation.set(0, rot, 0); scene.backgroundIntensity = d.fondoInt ?? d.int ?? 1; scene.backgroundBlurriness = 0; }
  else { scene.background = new THREE.Color(d.fondo ?? 0x000000); }
  if ((d.sol || 0) > 0) { e.sol.visible = true; e.sol.intensity = e.sol.userData.i0 ?? (e.sol.userData.i0 = e.sol.intensity); e.sol.intensity *= d.sol / (e.def.sol || 1); }
  return e;
};

// ------------------------------------------------------------------ RÓTULOS: texto limpio dentro de la imagen (sin brillos)
// { txt, sub, pos: Vector3 (mundo), w: ancho (m), op, punto: true → «• TEXTO», linea: Vector3 (mundo) → línea fina desde el texto a la pieza,
//   grande: true → número grande (contador), alin: 'izq'|'centro'|'der', epoca: true → letra de la época (Cormorant Garamond) }
// Las piezas pueden usar también las fuentes cargadas aquí en sus propios canvas: 'InterK' (700/900/600) y 'EpocaK' (500 normal, 300 cursiva).
let FUENTE_OK = false;
async function cargarFuente() {
  try {
    for (const [fam, f, w, st] of [['InterK', 'Inter-Bold.otf', 700], ['InterK', 'Inter-Black.otf', 900], ['InterK', 'Inter-SemiBold.otf', 600],
      ['EpocaK', 'CormorantGaramond-500-normal.ttf', 500], ['EpocaK', 'CormorantGaramond-300-italic.ttf', 300, 'italic']]) {
      const ff = new FontFace(fam, `url(../../../engine/fonts/${f})`, { weight: String(w), style: st || 'normal' }); await ff.load(); document.fonts.add(ff);
    }
    FUENTE_OK = true;
  } catch (e) { console.error('ERROR fuente', e); }
}
const ROT = [];
function rotuloMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 30; m.visible = false; scene.add(m);
  const lg = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
  const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false }));
  ln.renderOrder = 29; ln.visible = false; ln.frustumCulled = false; scene.add(ln);
  return { m, c, tex, ln, key: '' };
}
function rotuloSet(L, o) {
  if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; L.ln.visible = false; return; }
  const key = [o.txt, o.sub, o.punto, o.grande, o.alin, o.epoca, o.color].join('|');
  if (L.key !== key) {
    L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
    const F = !FUENTE_OK ? 'Arial' : o.epoca ? 'EpocaK' : 'InterK', al = o.alin || 'centro';
    const peso = o.epoca ? 500 : o.grande ? 900 : 700;
    g.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center'; g.textBaseline = 'middle';
    const x0 = al === 'izq' ? 24 : al === 'der' ? w - 24 : w / 2;
    // texto blanco con sombra suave (fondos oscuros) o, en el estudio blanco, color: '#1b1c1e' sin sombra
    const oscuro = o.color && o.color !== '#ffffff';
    g.shadowColor = oscuro ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.6)'; g.shadowBlur = oscuro ? 0 : 14; g.shadowOffsetY = oscuro ? 0 : 3; g.fillStyle = o.color || '#ffffff';
    const txt = (o.punto ? '• ' : '') + o.txt;
    let fs = o.grande ? 190 : o.sub ? 104 : 118;
    if (o.epoca) fs *= 1.15;
    g.font = `${peso} ${fs}px ${F}`;
    const ancho = g.measureText(txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${F}`; }   // que quepa entero
    g.fillText(txt, x0, o.sub ? h * 0.36 : h * 0.52);
    if (o.sub) { g.font = `600 58px ${F}`; g.fillStyle = oscuro ? o.color : 'rgba(255,255,255,0.86)'; g.fillText(o.sub, x0, h * 0.82); }
    L.tex.needsUpdate = true;
    L.ln.material.color.set(o.color || '#ffffff');
  }
  const op = o.op ?? 1;
  L.m.visible = true; L.m.material.opacity = op; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.3);
  if (o.linea) {
    const p = L.ln.geometry.attributes.position, a = o.lineaDesde || o.pos;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, o.linea.x, o.linea.y, o.linea.z); p.needsUpdate = true;
    L.ln.visible = true; L.ln.material.opacity = op * 0.9;
  } else L.ln.visible = false;
}

// fundido a negro (un plano negro pegado a la cámara)
let FILL = null;
function buildFundido() {
  FILL = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  FILL.position.z = -0.02; FILL.renderOrder = 999; FILL.frustumCulled = false; cam.add(FILL);
}

// ------------------------------------------------------------------ PIEZAS
const TODAS = ['palacio', 'fabrica', 'freno', 'ascensor'];
async function cargarPiezas(lista) {
  for (const n of lista) {
    try { const M = await import(`./${n}.js`); const P = await M.build(S); S.P[n] = { M, ...P }; if (P && P.G) P.G.visible = false; }
    catch (e) { console.error(`ERROR pieza ${n}: ${e.stack || e}`); if (window.LAB) throw e; }
  }
}
function ocultarTodo() { for (const n in S.P) if (S.P[n].G) S.P[n].G.visible = false; }

async function build() {
  await cargarFuente();
  const L = window.LAB;
  await cargarEntornos(L && L.entornos ? L.entornos : Object.keys(ENTORNOS));
  for (let i = 0; i < 6; i++) ROT.push(rotuloMesh());
  buildFundido();
  await cargarPiezas(L && L.cargar ? L.cargar : L ? [L.pieza] : TODAS);
}

let ultimoEnt = '';
function pintarPlano(pieza, nombre, tl, o) {
  ocultarTodo();
  const P = S.P[pieza];
  if (!P) { scene.background = new THREE.Color(0x101010); return { entorno: '' }; }
  if (P.G) P.G.visible = true;
  const r = P.M.plano(S, nombre, tl, o || {}) || {};
  if (r.entorno) { S.entorno(r.entorno, r.entornoOpc || {}); ultimoEnt = r.entorno; }
  renderer.toneMappingExposure = r.exposicion ?? 1.0;
  for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], r.rotulos && r.rotulos[i]);
  FILL.material.opacity = r.fundido || 0;
  return r;
}

// DESENFOQUE DE MOVIMIENTO (solo si el plano lo pide con mb: n): la media de n subfotogramas repartidos en medio fotograma
// (obturador de 180° a 60 fps), como una cámara de verdad. SATURACIÓN (sat: 0–1, solo si el plano la pide): 1 = color normal,
// 0 = blanco y negro (el instante congelado y el rebobinado); pasa por el mismo camino (una pasada más a pantalla completa).
let MB = null;
function mbPreparar() {
  if (MB) return MB;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 }), acc = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, depthBuffer: false });
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const suma = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 } }, vertexShader: vs,
    fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * k, 1.0); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, toneMapped: false });
  const fin = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture }, uSat: { value: 1 } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D t; uniform float uSat; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = mix(vec3(l), gl_FragColor.rgb, uSat);
      }`, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), suma); q.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(q);
  MB = { rt, acc, suma, fin, q, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return MB;
}
function renderMB(n, pinta, sat = 1) {
  const M = mbPreparar(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(M.acc); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setClearColor(cc, ca);
  const su = renderer.shadowMap.autoUpdate;
  for (let i = 0; i < n; i++) {
    // las sombras, solo en el primer instante (en 1/120 s apenas cambian; así cada fotograma cuesta mucho menos)
    S.mbSub = i > 0; renderer.shadowMap.autoUpdate = su && i === 0;
    if (n > 1) pinta((i / (n - 1) - 0.5) * (0.5 / 60));
    renderer.setRenderTarget(M.rt); renderer.render(scene, cam);
    M.q.material = M.suma; M.suma.uniforms.k.value = 1 / n;
    renderer.autoClear = false; renderer.setRenderTarget(M.acc); renderer.render(M.qs, M.qc); renderer.autoClear = ac;
  }
  S.mbSub = false; renderer.shadowMap.autoUpdate = su;
  M.fin.uniforms.uSat.value = sat;
  M.q.material = M.fin; renderer.setRenderTarget(null); renderer.render(M.qs, M.qc);
}

window.renderAt = t => {
  const L = window.LAB;
  const pinta = (dt = 0) => {
    let r;
    if (L) {
      r = pintarPlano(L.pieza, L.plano, t + dt + (L.t0 || 0), { dur: 3, ...(L.o || {}) });
      if (L.cam) { cam.position.set(L.cam[0], L.cam[1], L.cam[2]); cam.lookAt(L.cam[3], L.cam[4], L.cam[5]); if (L.cam[6]) { cam.fov = L.cam[6]; cam.updateProjectionMatrix(); } }
    } else {
      const p = planoEn(t);
      r = pintarPlano(p.pieza, p.nombre, t - p.a + dt, { dur: p.b - p.a, t: t + dt, ...(p.o || {}) });
    }
    return r;
  };
  const r = pinta(0), sat = r && r.sat !== undefined ? Math.max(0, Math.min(1, r.sat)) : 1;
  if (r && r.mb > 1) renderMB(r.mb, pinta, sat);
  else if (sat < 0.999) renderMB(1, pinta, sat);
  else renderer.render(scene, cam);
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
window.PLANOS = PLANOS;
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
