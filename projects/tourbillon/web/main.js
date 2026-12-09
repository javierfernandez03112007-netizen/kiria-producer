// «El Bugatti Tourbillon por dentro»: EL DIRECTOR. Una sola cámara continua por un solo estudio blanco infinito (formato que pidió Javi
// el 8-12: dron sobre el coche rugiendo → entra en el coche → el motor sale y se explica fuera → vuelve a entrar → el coche ruge y arranca;
// el final = el principio). Realismo de anuncio de producto: luz de fotos HDRI de estudio, materiales PBR, todo en grises.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
//
// LAS PIEZAS (cada una en su archivo; PIEZAS.md dice qué hace cada una) se construyen en COORDENADAS DEL COCHE (layout.js) y exportan:
//   build(S)        → { G | grupos…, anc, set } (los grupos SIN añadir a la escena: este archivo los cuelga donde toca)
//   set(e)          → deja la pieza en el estado e (giros, transparencias, cortes, destellos…); lo llama este archivo en cada fotograma
//   demo(S, n, t)   → (laboratorio) posa la pieza y la cámara para la prueba «n» en el segundo t; devuelve { rotulos, mb, exposicion }
// Aquí se decide TODO lo que pasa en el tiempo: dónde está el coche, cuándo sale el motor, la cámara, los rótulos y los contadores.
//
// Laboratorio: window.LAB = { cargar: ['motor'], pieza: 'motor', demo: 'corte', t0: 0 } → solo esas piezas, sin coche, y renderAt(t)
// llama a demo(S, 'corte', t0 + t). LAB.cam = [px, py, pz, mx, my, mz, fov] fuerza la cámara.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { M, F, FIN, RUGIDO, tramoEn } from './historia.js';
import { LAYOUT } from './layout.js';

const { cl, sm, lerp } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, W / H, 0.01, 900); scene.add(cam);
const S = { scene, cam, renderer, R, V, THREE, U, L: LAYOUT, M, F, FIN, P: {} };
window.S = S;
window.END = FIN;

// ------------------------------------------------------------------ LUZ: fotos HDRI de estudio (Poly Haven) para la luz y los reflejos
const ENTORNOS = {
  blanco: { hdri: 'white_studio_05', rot: 0, int: 1.0 },          // estudio blanco con una caja de luz grande (el de siempre)
  gris: { hdri: 'white_studio_03', rot: 0, int: 1.0 },            // estudio claro algo más contrastado (reflejos más marcados en la pintura)
  mono: { hdri: 'monochrome_studio_02', rot: 0, int: 1.0 },       // estudio neutro de tonos grises
  softbox: { hdri: 'studio_small_09', rot: 0, int: 1.0 },         // cajas de luz neutras (reflejos limpios en el metal)
};
const ENT = {};
async function cargarEntornos(nombres) {
  for (const n of nombres) {
    const d = ENTORNOS[n];
    const e = await R.entorno(renderer, scene, { hdri: d.hdri, rotacion: d.rot, intensidad: d.int, sol: 0, recorte: 1e9, fondo: false });
    e.sol.intensity = 0; e.sol.castShadow = false; e.sol.visible = false; e.def = d; ENT[n] = e;
  }
}
S.entorno = (n, o = {}) => {
  const e = ENT[n]; if (!e) return;
  const d = { ...e.def, ...o };
  scene.environment = e.env; scene.environmentIntensity = d.int ?? 1; scene.environmentRotation.set(0, d.rot || 0, 0);
};

// ------------------------------------------------------------------ EL ESTUDIO BLANCO INFINITO
// Suelo de hormigón pulido muy claro (solo relieve y brillo, sin manchas de color) que se funde con el fondo a lo lejos; una luz cenital
// grande con sombra suave (la caja de luz del techo) y una mancha de contacto bajo el coche y bajo el motor. El fondo es una esfera del
// mismo color que la niebla, así el horizonte no se ve.
const FONDO = 0xf1f1ef;
const EST = {};
function texMancha(w = 256, h = 512, borde = 0.22) {   // rectángulo muy suave (sombra de contacto): 1 en el centro, 0 en los bordes
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1);
    const a = (1 - sm(u, 1 - borde * 2.2, 1)) * (1 - sm(v, 1 - borde * 1.1, 1));
    const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = Math.round(255 * a * a);
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); return t;
}
function buildEstudio() {
  scene.background = new THREE.Color(FONDO);
  scene.fog = new THREE.Fog(FONDO, 26, 150);
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.MeshBasicMaterial({ color: FONDO, side: THREE.BackSide, fog: true }));
  cielo.frustumCulled = false; cielo.renderOrder = -10; scene.add(cielo); EST.cielo = cielo;
  // suelo: sigue a la cámara (infinito) y mueve su textura para que el dibujo se quede quieto en el mundo
  const TILE = 3.0;
  const mat = R.pbr('hormigon', { rep: [1, 1], sinColor: true, color: 0xdededc, rough: 1, normal: 0.18, aoInt: 0 });
  mat.roughness = 0.62; mat.envMapIntensity = 0.9;
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), mat);
  suelo.receiveShadow = true; suelo.renderOrder = -5; scene.add(suelo);
  EST.suelo = suelo; EST.TILE = TILE; EST.mapas = [mat.normalMap, mat.roughnessMap, mat.aoMap].filter(Boolean);
  for (const t of EST.mapas) t.repeat.set(700 / TILE, 700 / TILE);
  // luz cenital con sombra (la caja de luz grande del techo, algo adelantada y a la izquierda)
  const luz = new THREE.DirectionalLight(0xffffff, 1.6);
  luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048);
  const c = luz.shadow.camera; c.left = c.bottom = -4.2; c.right = c.top = 4.2; c.near = 0.5; c.far = 40;
  luz.shadow.bias = -0.0003; luz.shadow.normalBias = 0.015; luz.shadow.radius = 4;
  scene.add(luz); scene.add(luz.target); EST.luz = luz; EST.dirLuz = V(0.22, 1, 0.12).normalize();
  // manchas de contacto (multiplican el suelo): bajo el coche y bajo el conjunto del motor cuando flota
  const mk = (w, h, op) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: texMancha(), transparent: true, opacity: op, depthWrite: false, color: 0x000000, fog: false }));
    m.renderOrder = -4; m.position.y = 0.002; scene.add(m); return m;
  };
  EST.manchaCoche = mk(2.25, 4.9, 0.55);
  EST.manchaTren = mk(1.6, 4.0, 0.0);
}
// el suelo y la luz siguen a la cámara / al centro de atención
function estudioSigue(foco) {
  const s = EST.suelo, TILE = EST.TILE;
  const x = Math.round(cam.position.x / TILE) * TILE, z = Math.round(cam.position.z / TILE) * TILE;
  s.position.set(x, 0, z);
  for (const t of EST.mapas) t.offset.set(x / TILE % 1, -z / TILE % 1);
  EST.cielo.position.copy(cam.position);
  EST.luz.target.position.copy(foco); EST.luz.position.copy(foco).addScaledVector(EST.dirLuz, 15);
}

// ------------------------------------------------------------------ RÓTULOS: texto limpio dentro de la imagen (como en el ascensor)
// { txt, sub, pos: Vector3 (mundo), w: ancho (m), op, punto: true → «• TEXTO», linea: Vector3 (mundo) → línea fina desde el texto a la
//   pieza, lineaDesde, grande: true → número grande (contador), alin: 'izq'|'centro'|'der', color: '#1b1c1e' (texto oscuro, estudio blanco) }
// Las piezas pueden usar en sus canvas las fuentes cargadas aquí: 'InterK' (600/700/900).
let FUENTE_OK = false;
async function cargarFuente() {
  try {
    for (const [fam, f, w, st] of [['InterK', 'Inter-Bold.otf', 700], ['InterK', 'Inter-Black.otf', 900], ['InterK', 'Inter-SemiBold.otf', 600]]) {
      const ff = new FontFace(fam, `url(../../../engine/fonts/${f})`, { weight: String(w), style: st || 'normal' }); await ff.load(); document.fonts.add(ff);
    }
    FUENTE_OK = true;
  } catch (e) { console.error('ERROR fuente', e); }
}
const ROT = [];
function rotuloMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
  m.renderOrder = 30; m.visible = false; m.frustumCulled = false; scene.add(m);
  const lg = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
  const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false, fog: false }));
  ln.renderOrder = 29; ln.visible = false; ln.frustumCulled = false; scene.add(ln);
  return { m, c, tex, ln, key: '' };
}
function rotuloSet(L, o) {
  if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; L.ln.visible = false; return; }
  const key = [o.txt, o.sub, o.punto, o.grande, o.alin, o.color, o.barra == null ? '' : Math.round(o.barra * 200)].join('|');
  if (L.key !== key) {
    L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
    const Fn = FUENTE_OK ? 'InterK' : 'Arial', al = o.alin || 'centro', peso = o.grande ? 900 : 700;
    g.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center'; g.textBaseline = 'middle';
    const x0 = al === 'izq' ? 24 : al === 'der' ? w - 24 : w / 2;
    const oscuro = o.color && o.color !== '#ffffff';
    g.shadowColor = oscuro ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.6)'; g.shadowBlur = oscuro ? 0 : 14; g.shadowOffsetY = oscuro ? 0 : 3; g.fillStyle = o.color || '#ffffff';
    const txt = (o.punto ? '• ' : '') + o.txt;
    let fs = o.grande ? 190 : o.sub ? 104 : 118;
    g.font = `${peso} ${fs}px ${Fn}`;
    const ancho = g.measureText(txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${Fn}`; }
    g.fillText(txt, x0, o.sub || o.barra != null ? h * 0.36 : h * 0.52);
    if (o.sub) { g.font = `600 58px ${Fn}`; g.fillStyle = oscuro ? o.color : 'rgba(255,255,255,0.86)'; g.fillText(o.sub, x0, h * 0.82); }
    if (o.barra != null) {   // barra de «empuje»: marco fino y relleno hasta o.barra (0–1)
      const bx = 70, bw = w - 140, by = h * 0.74, bh = 34, col = o.color || '#ffffff';
      g.shadowColor = 'rgba(0,0,0,0)'; g.lineWidth = 5; g.strokeStyle = col; g.globalAlpha = 0.5; g.strokeRect(bx, by, bw, bh); g.globalAlpha = 1;
      g.fillStyle = col; g.fillRect(bx + 7, by + 7, Math.max(0, (bw - 14) * cl(o.barra)), bh - 14);
    }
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
S.rotuloSet = rotuloSet;

// ------------------------------------------------------------------ PIEZAS
// coche: carrocería, ruedas, cabina (G en coordenadas del coche) · cuadro: volante de buje fijo y cuadro de relojería (va en el coche)
// motor: V16 + caja + turbos fantasma (G) · electrico: ejeDel, motorTras, bateria (tres grupos)
const TODAS = ['coche', 'cuadro', 'motor', 'electrico'];
async function cargarPiezas(lista) {
  for (const n of lista) {
    try { const Mo = await import(`./${n}.js`); const P = await Mo.build(S); S.P[n] = { M: Mo, ...P }; }
    catch (e) { console.error(`ERROR pieza ${n}: ${e.stack || e}`); if (window.LAB) throw e; }
  }
}
// grupos del mundo: COCHE (el coche entero, se mueve por el estudio) y TREN (el conjunto del motor: dentro del coche o fuera, flotando)
const COCHE = new THREE.Group(), TREN = new THREE.Group(), EJE = new THREE.Group(), BAT = new THREE.Group();
COCHE.name = 'COCHE'; TREN.name = 'TREN'; EJE.name = 'EJE'; BAT.name = 'BAT';
scene.add(COCHE, TREN, EJE, BAT);
function colgar() {
  const P = S.P;
  if (P.coche?.G) COCHE.add(P.coche.G);
  if (P.cuadro?.G) COCHE.add(P.cuadro.G);
  if (P.cuadro?.cabina) COCHE.add(P.cuadro.cabina);   // asientos, salpicadero, consola… (mientras no vengan del modelo del coche)
  if (P.motor?.G) TREN.add(P.motor.G);
  if (P.electrico) {
    if (P.electrico.motorTras) TREN.add(P.electrico.motorTras);
    if (P.electrico.ejeDel) EJE.add(P.electrico.ejeDel);
    if (P.electrico.bateria) BAT.add(P.electrico.bateria);
  }
}

// ------------------------------------------------------------------ CÁMARA: claves con Catmull-Rom no uniforme (pasa por cada clave sin
// parones, con la velocidad que marcan los tiempos). Una clave = [t, px, py, pz, mx, my, mz, fov].
function crNU(K, t, j) {   // K: claves ordenadas por t; j: índice de la componente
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
const claveEn = (K, t) => [1, 2, 3, 4, 5, 6, 7].map(j => crNU(K, t, j));

// ================================================================== LA HISTORIA EN EL TIEMPO
// Movimiento del coche por el estudio (z del mundo; el coche siempre mira a +z). v0 = 100 km/h: así entra y así sale (bucle).
const V0 = 100 / 3.6;
const T_FRENA = [7.6, 12.4];           // dentro de la cabina, el coche frena hasta pararse en z = 0
const T_SALE = [14.30, 17.5];          // con el motor ya arriba, el coche se aparta hacia delante y sale del estudio
const T_VUELVE = [45.9, 47.6];         // vuelve marcha atrás hasta quedar debajo del motor
const T_BAJA = [47.6, 48.7];           // el motor (y lo eléctrico) bajan y entran en el coche
const T_ARRANCA = RUGIDO[0] + 0.08;    // arrancada: 0–100 km/h en 2,0 s (dato de Bugatti) y sigue a 100 km/h hasta el final
const A_ARR = V0 / 2.0;
const D_FRENA = V0 * (T_FRENA[1] - T_FRENA[0]) / 2;
const Z_INI = -(V0 * T_FRENA[0] + D_FRENA);
function cocheEn(t) {          // → { z, v } en el mundo
  if (t < T_FRENA[0]) return { z: Z_INI + V0 * t, v: V0 };
  if (t < T_FRENA[1]) {        // v = V0·(1 − smoothstep): integral exacta del smoothstep
    const d = T_FRENA[1] - T_FRENA[0], u = (t - T_FRENA[0]) / d, I = u - (u ** 3 - u ** 4 / 2);
    return { z: Z_INI + V0 * T_FRENA[0] + V0 * d * I, v: V0 * (1 - (3 * u * u - 2 * u ** 3)) };
  }
  if (t < T_SALE[0]) return { z: 0, v: 0 };
  if (t < T_VUELVE[0]) { const s = t - T_SALE[0], a = 5.5; return { z: 0.5 * a * s * s, v: a * s }; }   // se va (fuera de cuadro enseguida)
  if (t < T_VUELVE[1]) { const u = (t - T_VUELVE[0]) / (T_VUELVE[1] - T_VUELVE[0]); return { z: 9.5 * (1 - (3 * u * u - 2 * u ** 3)), v: -9.5 * 6 * u * (1 - u) / (T_VUELVE[1] - T_VUELVE[0]) }; }
  if (t < T_ARRANCA) return { z: 0, v: 0 };
  const s = t - T_ARRANCA;
  if (s < 2.0) return { z: 0.5 * A_ARR * s * s, v: A_ARR * s };
  return { z: 0.5 * A_ARR * 4 + V0 * (s - 2.0), v: V0 };
}
// ángulo de las ruedas (rad) = camino recorrido / radio (sin patinar). El salto de z cuando el coche vuelve (fuera de cuadro) no se ve.
const giroRuedas = (t, r) => cocheEn(t).z / r;
// cuánto ha subido el conjunto del motor (0 = dentro del coche; LAYOUT.levanta = fuera, flotando)
function levantaEn(t) {
  const up = sm(t, M.vamos - 0.05, M.sacarlo + 0.75);
  const down = sm(t, T_BAJA[0], T_BAJA[1]);
  return LAYOUT.levanta * up * (1 - down);
}

// claves de cámara (coordenadas del COCHE mientras el coche se mueve con ella; del mundo cuando está parado o fuera; ver camaraEn)
// [t, px, py, pz, mx, my, mz, fov]
const CAM = [
  // 1 · el dron delante, a la izquierda y bajo: la cara del Bugatti (herradura y faros) que viene hacia ti rugiendo (rumbo 22°, 8,2 m)
  [0.00, 3.03, 1.80, 8.76, 0.00, 0.52, 1.25, 34],
  [0.55, 3.29, 1.87, 8.54, 0.00, 0.52, 1.15, 34],
  // «dieciséis cilindros»: un solo giro alrededor del coche por la izquierda, subiendo (≈ 45 °/s, frena al final); el coche se vuelve de
  // cristal y se ve el V16 con sus destellos. En vertical el coche entero solo cabe mirado a lo largo (de frente o desde atrás y arriba)
  [1.85, 7.47, 3.88, 0.92, 0.00, 0.50, -0.75, 33],      // rumbo 80°: de lado, el V16 en el centro
  [2.95, 5.52, 5.58, -4.63, -0.03, 0.47, -0.40, 32],    // rumbo 128°
  // «tres motores eléctricos»: detrás y arriba (rumbo 148–153°); por la carrocería de cristal se ven los tres a la vez (1 y 2 delante, 3 detrás)
  [3.80, 3.60, 6.24, -6.05, -0.05, 0.45, -0.20, 32],
  [4.60, 2.62, 5.74, -5.43, -0.05, 0.45, -0.20, 32],    // se acerca un poco (sin echarse atrás antes del picado)
  // picado: se lanza por encima del techo y entra en la cabina, al sitio del conductor
  [5.25, 0.46, 1.95, -0.32, 0.36, 0.80, 0.52, 40],
  [5.50, 0.38, 1.12, -0.05, 0.36, 0.76, 0.60, 43],     // ya bajo el techo (y = 1,19): desde aquí se apaga el cristal sin velo
  [5.85, 0.36, 0.99, 0.02, 0.36, 0.72, 0.70, 46],
  // 2 · el cuadro de relojería
  [6.80, 0.37, 0.90, 0.30, 0.36, 0.705, 0.71, 40],
  [8.10, 0.36, 0.84, 0.44, 0.36, 0.70, 0.72, 34],
  [9.40, 0.11, 0.945, 0.41, 0.36, 0.716, 0.647, 40],   // de lado: el despiece se lee por capas (de frente serían anillos)
  [10.70, 0.33, 0.85, 0.42, 0.36, 0.70, 0.72, 34],
  // 3 · «Detrás de ti va el motor»: la cámara se da la vuelta entre los asientos y mira el motor
  [11.60, 0.36, 0.96, 0.12, 0.36, 0.78, 0.80, 44],
  [12.05, 0.14, 1.03, 0.08, -0.70, 0.90, 0.05, 44],    // sube al pasillo por encima de los respaldos y gira por el lado del pasajero
  [12.55, 0.08, 1.06, 0.10, 0.02, 0.58, -0.90, 58],    // (los respaldos acaban en y = 0,976; el pasillo entre ellos, ±0,26)
  [13.40, 0.04, 1.30, 0.30, 0.00, 0.62, -0.90, 50],    // sube por el techo de cristal: el V16 entero detrás de los asientos
  // «Vamos a sacarlo»: el motor sube; la cámara sale por el techo con él
  [14.20, 0.10, 2.05, 0.55, 0.00, 1.55, -0.85, 42],
  [14.95, 0.70, 2.20, 1.05, 0.05, 1.62, -0.70, 36],
  // 4 · un cilindro en corte (motor fuera, flotando: el bloque empieza en z = −0,36 y el cigüeñal está a y = 0,30 + 1,30)
  [15.40, 0.55, 2.00, 0.60, 0.12, 1.72, -0.42, 32],
  [17.20, 0.42, 1.92, 0.36, 0.17, 1.76, -0.44, 30],
  [19.20, 0.40, 1.86, 0.34, 0.15, 1.70, -0.44, 30],
  [21.10, 0.36, 1.70, 0.40, 0.08, 1.62, -0.44, 32],
  // 5 · el V16 entero acelerando
  [22.60, 1.40, 2.40, 1.30, 0.00, 1.68, -0.80, 32],
  [24.60, 2.00, 2.55, 0.80, 0.00, 1.66, -0.85, 32],
  [26.20, 2.20, 2.40, 0.20, 0.00, 1.64, -0.85, 32],
  // 6–8 · los turbos fantasma, el retraso, se van
  [28.40, 2.25, 2.15, -0.56, 0.30, 1.66, -1.06, 38],   // los dos turbos de este lado enteros (x de −0,82 a 0,83), con sus tubos de aire arriba
  [31.00, 2.15, 2.20, -0.47, 0.25, 1.66, -1.12, 38],
  [33.60, 2.05, 2.20, -0.31, 0.20, 1.66, -1.16, 38],
  [36.50, 2.00, 2.30, 0.60, 0.00, 1.66, -0.85, 32],
  [39.50, 2.30, 2.50, 0.30, 0.00, 1.62, -0.75, 34],
  // 9 · llegan los eléctricos y la batería: el dron sube y se ve el sistema entero desde arriba (V16, caja, motor trasero, batería
  //     y eje delantero, todo dentro del cuadro)
  [42.50, 1.90, 5.60, 4.40, -0.15, 1.45, 0.05, 34],
  [45.40, 1.50, 6.50, 5.00, -0.23, 1.40, 0.15, 30],
  // 10 · el coche vuelve y todo entra; contadores
  [47.40, 4.40, 2.70, 3.60, 0.00, 1.00, 0.00, 34],
  [49.40, 4.70, 2.20, 3.40, 0.00, 0.60, 0.10, 34],
  [50.80, 4.80, 2.00, 3.00, 0.00, 0.55, 0.20, 34],
];
// tras la arrancada la cámara se engancha al coche (coordenadas del coche) delante y a la izquierda, y mientras el coche viene hacia ti
// rugiendo gira despacio (≈ 12 → 2 °/s) hasta la clave del primer fotograma: la cara del Bugatti (bucle sin salto, casi quieta en el empalme)
const CAM_FINAL = [
  [52.00, 4.75, 2.05, 3.70, 0.00, 0.55, 0.45, 34],     // rumbo 56°
  [53.90, 3.95, 1.90, 7.15, 0.00, 0.53, 1.00, 34],     // rumbo 33°
  [55.20, 3.22, 1.82, 8.55, 0.00, 0.52, 1.20, 34],     // rumbo 24°
  [FIN, CAM[0][1], CAM[0][2], CAM[0][3], CAM[0][4], CAM[0][5], CAM[0][6], CAM[0][7]],
];
const T_ENGANCHA = T_ARRANCA + 0.75;   // la cámara se queda atrás ≈ 0,5 m en la arrancada (el coche «salta») y se engancha
function matCoche(t) { const c = cocheEn(t); return new THREE.Matrix4().makeTranslation(0, 0, c.z); }
function camaraEn(t) {
  let p, m, fov;
  if (t <= T_FRENA[1] + 0.001) {                    // en coordenadas del coche (que se mueve)
    const k = claveEn(CAM, t), Mc = matCoche(t);
    p = V(k[0], k[1], k[2]).applyMatrix4(Mc); m = V(k[3], k[4], k[5]).applyMatrix4(Mc); fov = k[6];
  } else if (t < T_ARRANCA) {                       // coche parado en z = 0 (o fuera): coordenadas del mundo
    const k = claveEn(CAM, t); p = V(k[0], k[1], k[2]); m = V(k[3], k[4], k[5]); fov = k[6];
  } else {                                          // arrancada: la cámara se queda un poco atrás y se engancha al coche
    const k0 = claveEn(CAM, T_ARRANCA), Mc = matCoche(t), w = sm(t, T_ARRANCA + 0.05, T_ENGANCHA);
    const KF = [[T_ARRANCA, ...k0], ...CAM_FINAL], k = claveEn(KF, t);
    const pl = V(k[0], k[1], k[2]).applyMatrix4(Mc), ml = V(k[3], k[4], k[5]).applyMatrix4(Mc);
    p = V(k0[0], k0[1], k0[2]).lerp(pl, w); m = V(k0[3], k0[4], k0[5]).lerp(ml, w); fov = k[6];
  }
  return { p, m, fov };
}

// ------------------------------------------------------------------ rótulos de la historia (con su entrada y salida suaves)
const OSC = '#1b1c1e';
const fade = (t, a, b, e = 0.18) => sm(t, a - 0.02, a + e) * (1 - sm(t, b - e, b));
// pasa un punto de la pieza (coordenadas del coche) al mundo a través de su grupo
const mundo = (grupo, p) => (p.isVector3 ? p.clone() : V(...p)).applyMatrix4(grupo.matrixWorld);

// ================================================================== UN FOTOGRAMA
function direccion(t) {
  const P = S.P, L = LAYOUT;
  // coche
  const c = cocheEn(t), lev = levantaEn(t);
  COCHE.position.set(0, 0, c.z); COCHE.visible = t < T_SALE[0] + 3.0 || t >= T_VUELVE[0];
  COCHE.updateMatrixWorld(true);
  // conjunto del motor: dentro del coche, o fuera (el coche está en z = 0 cuando sube y cuando baja)
  const zTren = (t >= T_SALE[0] && t < T_VUELVE[1]) ? 0 : c.z;
  TREN.position.set(0, lev, zTren); TREN.updateMatrixWorld(true);
  // eje delantero y batería: dentro del coche (y se van con él); en la frase 9 llegan volando por delante (por donde se fue el coche) a su
  // sitio junto al motor que flota; en la bajada entran con él en el coche
  const enCoche = t < T_SALE[0] + 3.0 || t >= T_BAJA[1];
  const llega = 1 - sm(t, M.eso - 0.2, M.electricos9 + 0.5);   // 1 = aún lejos, delante; 0 = en su sitio
  EJE.visible = BAT.visible = enCoche || t >= M.eso - 0.2;
  if (enCoche) { EJE.position.set(0, 0, c.z); BAT.position.set(0, 0, c.z); EJE.rotation.set(0, 0, 0); BAT.rotation.set(0, 0, 0); }
  else {
    EJE.position.set(0, lev + 1.2 * llega * llega, 7.0 * llega); EJE.rotation.set(0, 0.9 * llega, 0);
    BAT.position.set(0, lev + 2.4 * llega, 3.0 * llega); BAT.rotation.set(0, 0, -0.6 * llega);
  }
  EJE.updateMatrixWorld(true); BAT.updateMatrixWorld(true);

  // ---------- estados de las piezas
  // carrocería de cristal: «tres motores eléctricos», el picado, la salida del motor y la vuelta
  // (el primero dura hasta que la cámara del picado ya está bajo el techo: cruza y = 1,19 a 5,47 s; se apaga entre 5,55 y 5,75)
  // (entre 0 y 1 no se pinta un cristal a medias: renderAt funde la imagen del coche macizo con la del de cristal, ver FUNDIDO)
  const xray = Math.max(fade(t, M.dieciseis - 0.2, 5.75, 0.2), fade(t, M.ti, T_SALE[0] + 0.3, 0.3), fade(t, T_VUELVE[0], 49.3, 0.35));
  const thD = giroRuedas(t, L.ruedas.del.r), thT = giroRuedas(t, L.ruedas.tras.r);
  P.coche?.set?.({ t, thDel: thD, thTras: thT, v: c.v, fantasma: S.fantasmaFijo ?? xray, motorFuera: lev > 0.02 ? 1 : 0, interior: t > 4.6 && t < 14.6 ? 1 : 0 });
  // cuadro: volante que gira con el buje quieto; aguja de velocidad = velocidad del coche; despiece en «seiscientas piezas»
  const kmh = Math.abs(c.v) * 3.6;
  P.cuadro?.set?.({ t, giro: 0.55 * Math.sin((t - M.sus) * 1.6) * fade(t, M.sus, M.relojeros + 0.4, 0.4), vel: kmh,
    rpm: t < 13 ? 1200 + kmh * 42 : 0, despiece: fade(t, M.seiscientas - 0.1, M.zafiros + 0.35, 0.45), engranajes: t * 1.2,
    zafiro: fade(t, M.zafiros, F[1][1] + 0.4), rubi: fade(t, M.rubies, F[1][1] + 0.4) });
  // motor: ángulo del cigüeñal (integral de las vueltas), corte, chispa, llama, destellos, turbos
  const mo = motorEn(t);
  P.motor?.set?.(mo);
  // eléctricos: se marcan en «tres motores eléctricos» y en «ochocientos eléctricos»; en la 9 se ven por dentro (rotor e imanes), la
  // batería abre la tapa (celdas) y, en «desde parado», la energía corre por los cables y los rotores empujan
  P.electrico?.set?.({ t, giroDel: integra(wElecDel, 0, t), giroTras: integra(wElecTras, 0, t),
    fantasma: fade(t, M.turbos9 - 0.2, F[8][1] + 0.35, 0.3), celdas: fade(t, M.hacen - 0.1, F[8][1] + 0.35, 0.3),
    resalte: Math.max(fade(t, M.tres - 0.05, 4.95, 0.2), fade(t, M.ochocientos10 - 0.05, M.mil10b, 0.2)),
    flujo: Math.max(fade(t, M.pero9, F[8][1] + 0.35, 0.15), fade(t, M.ochocientos10 - 0.05, M.mil10b, 0.2)), empuje: empujeElec(t) });

  // ---------- cámara
  const k = camaraEn(t);
  cam.position.copy(k.p); cam.up.set(0, 1, 0); cam.lookAt(k.m);
  if (cam.fov !== k.fov) { cam.fov = k.fov; cam.updateProjectionMatrix(); }
  cam.near = t > 4.6 && t < 14.4 ? 0.01 : 0.05; cam.updateProjectionMatrix();

  // ---------- estudio: suelo, luz, manchas de contacto
  const enEstudio = t >= T_SALE[0] + 0.5 && t < T_VUELVE[1];
  const foco = enEstudio ? V(0, lev + 0.3, -0.8) : V(0, 0.5, c.z);
  estudioSigue(foco);
  EST.manchaCoche.position.set(0, 0.002, c.z); EST.manchaCoche.visible = COCHE.visible;
  EST.manchaTren.material.opacity = 0.16 * sm(lev, 0.2, 1.2); EST.manchaTren.position.set(0, 0.0025, -0.8);

  // ---------- rótulos y contadores
  const rot = rotulosEn(t);
  return { rotulos: rot, mb: mbEn(t, c, mo), exposicion: 1.0, xray };
}

// ángulo = integral de la velocidad angular w(s) (rad/s) de a a t (punto medio, paso 1/120 s): sin saltos cuando la velocidad cambia
function integra(w, a, t, h = 1 / 120) { let ang = 0; for (let s = a; s < t; s += h) { const d = Math.min(h, t - s); ang += w(s + d / 2) * d; } return ang; }
const VUELTA = 2 * Math.PI;
// el motor en el tiempo (ver PIEZAS.md, motor.js). Las vueltas que SE VEN (las de verdad las dicen los contadores) cuentan lo mismo que
// el sonido (compose_tourbillon.py): gira despacio mientras el coche corre (frases 1–2), se apaga en «Vamos a sacarlo», el ciclo a cámara
// lenta en la 4, a tope en la 5, a medio gas con los turbos en la 6, despacio («el turbo tarda en soplar») y deprisa («que el motor ya vaya
// rápido») en la 7, a medio gas en la 8, PARADO en la 9 (los eléctricos empujan desde parado) y arranca otra vez dentro del coche.
function wCig(s) {   // rad/s, del final de la frase 4 en adelante
  let w = 0.6 + 13.4 * sm(s, M.nueve, M.explosiones);          // 5 · a nueve mil vueltas (14 vueltas/s con desenfoque)
  w = lerp(w, 2.0, sm(s, F[4][1], M.cuatro - 0.2));            // 6 · medio régimen: los turbos meten aire
  w = lerp(w, 0.8, sm(s, M.pero7 - 0.1, M.turbo7 + 0.3));      // 7 · despacio: el turbo no sopla…
  w = lerp(w, 10.0, sm(s, M.necesita7, M.rapido));             //     …hasta que el motor ya va rápido
  w = lerp(w, 1.5, sm(s, F[6][1], M.uno));                     // 8 · sin turbos, a medio gas
  w = lerp(w, 0, sm(s, M.eso - 0.1, M.electricos9));           // 9 · parado
  w = lerp(w, 1.0, sm(s, T_BAJA[1], T_BAJA[1] + 0.5));         // dentro del coche otra vez: arranca (ralentí)
  w = lerp(w, 12.0, sm(s, RUGIDO[0], RUGIDO[0] + 0.6));        // el rugido
  return w * VUELTA;
}
function wTurbo(s) {  // rad/s de los turbos fantasma: soplan con el motor a medio gas (6), casi parados (7) hasta que el motor va rápido
  let w = 12 * sm(s, M.meten - 0.6, M.meten);                  // (despacio a la vista: sin desenfoque los álabes no «giran al revés»)
  w = lerp(w, 3, sm(s, M.pero7 - 0.1, M.turbo7 + 0.3));
  w = lerp(w, 30, sm(s, M.necesita7 + 0.4, M.rapido + 0.2));   // tarde: el turbo sopla cuando el motor ya va rápido
  return lerp(w, 8, sm(s, F[6][1], M.uno));
}
// motores eléctricos: giran con las ruedas cuando el coche se mueve y «empujan» (giran deprisa) desde parado en la frase 9 y en la arrancada
const empujeElec = t => Math.max(fade(t, M.desde - 0.05, F[8][1] + 0.35, 0.1), fade(t, T_ARRANCA - 0.05, T_ARRANCA + 2.0, 0.1));
const wElecDel = s => 30 * Math.min(1, Math.abs(cocheEn(s).v) / V0) + 45 * empujeElec(s);
const wElecTras = s => 40 * Math.min(1, Math.abs(cocheEn(s).v) / V0) + 60 * empujeElec(s);
function motorEn(t) {
  const cig = cigEn(t);
  return {
    t, cig,
    fantasma: Math.max(fade(t, M.dieciseis - 0.1, M.necesita + 0.2, 0.2), fade(t, M.nueve - 0.1, T_VUELVE[0] + 0.6, 0.4)),
    corte: sm(t, F[3][0] - 0.35, M.cilindro + 0.25) * (1 - sm(t, M.nueve - 0.1, M.vueltas + 0.2)),
    mezcla: sm(t, M.cilindro, M.chispa - 0.1) * (1 - sm(t, M.explotar - 0.05, M.explotar + 0.35)),
    chispa: fade(t, M.chispa + 0.05, M.chispa + 0.55, 0.06),
    llama: sm(t, M.explotar - 0.05, M.explotar + 0.25) * (1 - sm(t, M.empuja + 0.2, M.piston + 0.2)),
    // destellos de las explosiones mientras el motor gira (se apagan al pararse en la frase 9)
    destellos: Math.max(fade(t, M.dieciseis + 0.05, M.necesita + 0.2, 0.1), fade(t, M.nueve, M.eso + 0.35, 0.3)),
    destelloEsc: 1 + 0.6 * fade(t, M.masaire, M.pero7 + 0.4, 0.4),
    turbos: fade(t, M.cuatro - 0.1, M.uno + 0.2, 0.35),
    turboGiro: integra(wTurbo, M.meten - 0.6, t),
    // aire a presión: fuerte con los turbos (6), casi nada cuando el motor va despacio (7) y otra vez cuando ya va rápido
    aireTurbo: fade(t, M.meten, M.uno, 0.3) * lerp(1, 0.1 + 0.9 * sm(t, M.necesita7 + 0.4, M.rapido + 0.2), sm(t, M.pero7 - 0.1, M.turbo7 + 0.3)),
    escapeTurbo: fade(t, M.meten, M.uno, 0.3),
  };
}
// ángulo del cigüeñal (rad): 0 = cilindro 1 en el punto muerto superior al empezar la explosión
function cigEn(t) {
  // en la frase 4: el cilindro 1 se queda arriba (compresión → chispa → llama) y la explosión lo empuja hacia abajo justo en «empuja»
  const a = M.cilindro, b = M.empuja + 0.05, c = M.girar + 0.35, d = F[3][1] + 0.2;
  // antes: girando despacio mientras el coche corre; se para en «Vamos a sacarlo» y espera quieto al ciclo de la frase 4
  if (t < a) return -1.2 - integra(s => 6 * (1 - sm(s, M.vamos, M.sacarlo + 0.6)), t, a);
  if (t < M.chispa) return -1.2 + 1.0 * sm(t, a, M.chispa);     // sube despacio comprimiendo
  if (t < b) return -0.2 + 0.2 * sm(t, M.chispa, b);            // casi quieto arriba: chispa y llama a cámara lenta
  if (t < c) return Math.PI * sm(t, b, c);                      // la explosión lo empuja hasta abajo (½ vuelta)
  if (t < d) return Math.PI + 1.4 * (t - c) / (d - c);          // sigue (escape) despacio
  return Math.PI + 1.4 + integra(wCig, d, t);                   // del final de la frase 4 en adelante
}
function mbEn(t, c, mo) {
  if (Math.abs(c.v) > 3 && (t < 5.6 || t > T_ARRANCA)) return 6;                                       // ruedas y suelo a 100 km/h
  if (t > F[3][1] && wCig(t) > 3.5 * VUELTA && (mo.fantasma > 0.05 || mo.corte > 0.05)) return 5;     // el V16 deprisa, visto por dentro
  if (mo.turbos > 0.05 && wTurbo(t) > 16) return 5;                                                    // los turbos soplando deprisa
  return 0;
}
// ---------- rótulos: ayudas. Cada rótulo va JUNTO a su pieza (en la imagen, como en las referencias) pero se coloca en la pantalla: se
// proyecta el punto de la pieza, se desplaza (dx, dy) en coordenadas de pantalla (−1…1) y se mete dentro del cuadro útil (sin tapar los
// subtítulos de abajo ni la barra de arriba de Instagram).
const _p = new THREE.Vector3(), _f = new THREE.Vector3();
const LIM = { x: 0.80, arriba: 0.80, abajo: -0.30 };
function ancla(pieza, nombre, grupo, def) {      // punto de una pieza (sus coordenadas → mundo a través de su grupo)
  const P = S.P[pieza]; let a = P && P.anc ? P.anc[nombre] : null;
  if (typeof a === 'function') a = a();
  if (Array.isArray(a) && a.length && (a[0].isVector3 || Array.isArray(a[0]))) {   // varios puntos (p. ej. los 4 turbos) → su centro
    const c = V(0, 0, 0); for (const q of a) c.add(q.isVector3 ? q : V(...q)); a = c.multiplyScalar(1 / a.length);
  }
  if (!a || (a.isVector3 && !isFinite(a.x))) a = def;
  return a ? mundo(grupo, a) : null;
}
function junto(p, dx = 0, dy = 0.14, mx = LIM.x) {   // mx: hasta dónde puede ir el centro (para que el rótulo entero quepa)
  cam.updateMatrixWorld(); _p.copy(p).project(cam);
  return V(cl(_p.x + dx, -mx, mx), cl(_p.y + dy, LIM.abajo, LIM.arriba), Math.min(_p.z, 0.9999)).unproject(cam);
}
// qué parte del ancho del rótulo ocupa su texto (medido como lo pinta rotuloSet): con su mitad se sabe cuánto puede acercarse al borde
const _mc = document.createElement('canvas').getContext('2d');
function fracTexto(o) {
  const Fn = FUENTE_OK ? 'InterK' : 'Arial';
  _mc.font = `${o.grande ? 900 : 700} ${o.grande ? 190 : o.sub ? 104 : 118}px ${Fn}`;
  let w = Math.min(_mc.measureText((o.punto ? '• ' : '') + o.txt).width, 968);
  if (o.sub) { _mc.font = `600 58px ${Fn}`; w = Math.max(w, _mc.measureText(o.sub).width); }
  if (o.barra != null) w = Math.max(w, 884);
  return Math.min(1, w / 1024);
}
function enPantalla(x, y, d = 2) { cam.getWorldDirection(_f); _p.copy(cam.position).addScaledVector(_f, d).project(cam); return V(x, y, _p.z).unproject(cam); }
function anchoEn(pos, fr) { cam.getWorldDirection(_f); const d = _f.dot(_p.copy(pos).sub(cam.position)); return fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect; }
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 9000 → «9.000» (en español con punto)
const cuenta = (t, a, b, hasta) => hasta * sm(t, a, b);                           // contador que sube de 0 a «hasta» entre a y b

function rotulosEn(t) {
  const R_ = [];
  // rótulo con línea a su pieza
  const et = (txt, a, op, o = {}) => {
    if (!a || op <= 0.003) return;
    const fr = o.fr ?? 0.40, punto = o.punto ?? true;
    const mx = Math.min(0.85, Math.max(0, 0.95 - fr * fracTexto({ txt, sub: o.sub, punto, grande: o.grande, barra: o.barra })));
    const dx = o.dx ?? 0, dy = o.dy ?? 0.14, pos = junto(a, dx, dy, mx);
    const r = { txt, sub: o.sub, pos, w: anchoEn(pos, fr), op, color: o.color || OSC, punto, grande: o.grande, barra: o.barra };
    if (o.linea !== false) { r.linea = a; r.lineaDesde = junto(a, dx, dy - (dy >= 0 ? 0.035 : -0.035), mx); }
    R_.push(r);
  };
  // rótulo fijo en la pantalla (contadores)
  const fija = (txt, x, y, op, o = {}) => {
    if (op <= 0.003) return;
    const pos = enPantalla(x, y, 2);
    R_.push({ txt, sub: o.sub, pos, w: anchoEn(pos, o.fr ?? 0.62), op, color: o.color || OSC, grande: o.grande ?? true, barra: o.barra });
  };
  const bloque = ancla('motor', 'bloque', TREN, [0, LAYOUT.motor.eje + 0.25, (LAYOUT.motor.z0 + LAYOUT.motor.z1) / 2]);

  // 1 · «dieciséis cilindros»: el V16 dentro del coche de cristal · «tres motores eléctricos»: se encienden uno a uno (1, 2, 3)
  et('V16', bloque, fade(t, M.dieciseis, M.necesita + 0.1), { dy: 0.20, fr: 0.30 });
  const motores = [['1', ancla('electrico', 'motorDelIzq', EJE, [0.30, 0.354, 1.37]), M.tres],
                   ['2', ancla('electrico', 'motorDelDer', EJE, [-0.30, 0.354, 1.37]), M.motores],
                   ['3', ancla('electrico', 'motorTras', TREN, LAYOUT.motorTrasero.c), M.electricos]];
  for (const [n, a, t0] of motores) et(n, a, fade(t, t0 - 0.02, 4.85, 0.12), { dy: 0.11, fr: 0.30, punto: false, grande: true });

  // 2 · el cuadro: «más de seiscientas piezas» (contador mientras se despieza), «zafiros» y «rubíes»
  fija('+' + fmt(cuenta(t, M.seiscientas - 0.05, M.piezas + 0.25, 600)), 0, 0.58, fade(t, M.seiscientas - 0.05, M.zafiros + 0.1, 0.15), { sub: 'PIEZAS', fr: 0.5, color: '#ffffff' });
  et('ZAFIRO', ancla('cuadro', 'cristal', COCHE, [0.36, 0.72, 0.62]), fade(t, M.zafiros - 0.02, F[1][1] + 0.3, 0.15), { dx: -0.22, dy: 0.30, color: '#ffffff', fr: 0.34 });
  et('RUBÍ', ancla('cuadro', 'rubi', COCHE, [0.40, 0.70, 0.62]), fade(t, M.rubies - 0.02, F[1][1] + 0.3, 0.15), { dx: 0.24, dy: 0.20, color: '#ffffff', fr: 0.28 });

  // 3 · «Detrás de ti va el motor»
  et('MOTOR', bloque, fade(t, M.motor3, M.sacarlo + 0.6, 0.2), { dy: 0.18, fr: 0.32 });

  // 4 · el cilindro en corte: bujía, aire + gasolina, pistón, cigüeñal
  et('BUJÍA', ancla('motor', 'bujia1', TREN, [0.17, 0.74, -0.40]), fade(t, M.chispa - 0.05, M.aire - 0.05, 0.15), { dx: 0.18, dy: 0.16, fr: 0.32 });
  et('AIRE + GASOLINA', ancla('motor', 'camara1', TREN, [0.15, 0.66, -0.40]), fade(t, M.aire - 0.05, M.explosion + 0.05, 0.15), { dx: -0.10, dy: 0.24, fr: 0.52, punto: false });
  et('PISTÓN', ancla('motor', 'piston1', TREN, [0.12, 0.55, -0.40]), fade(t, M.piston - 0.05, M.girar - 0.05, 0.15), { dx: 0.22, dy: 0.10, fr: 0.34 });
  et('CIGÜEÑAL', ancla('motor', 'ciguenal', TREN, [0, LAYOUT.motor.eje, -0.40]), fade(t, M.ciguenal - 0.1, F[3][1] + 0.4, 0.15), { dx: 0.16, dy: -0.14, fr: 0.40 });

  // 5 · contadores: 9.000 vueltas por minuto → 1.200 explosiones por segundo (16 × 9.000 ÷ 2 ÷ 60)
  fija(fmt(cuenta(t, M.nueve - 0.05, M.vueltas + 0.3, 9000)), 0, 0.60, fade(t, M.nueve - 0.05, M.mil5 - 0.05, 0.15), { sub: 'VUELTAS POR MINUTO' });
  fija(fmt(cuenta(t, M.mil5 - 0.05, M.explosiones + 0.2, 1200)), 0, 0.60, fade(t, M.mil5 - 0.05, F[4][1] + 0.3, 0.15), { sub: 'EXPLOSIONES POR SEGUNDO' });

  // 6 · el antecesor: 4 turbos; más aire, más explosión
  const turbos = ancla('motor', 'turbos', TREN, [0, LAYOUT.motor.eje + 0.10, LAYOUT.motor.z1 - 0.15]);
  et('4 TURBOS', turbos, fade(t, M.cuatro - 0.05, M.masaire - 0.1, 0.15), { dy: 0.20, fr: 0.40, sub: 'SU ANTECESOR' });
  fija('+ AIRE = + EXPLOSIÓN', 0, 0.62, fade(t, M.masaire - 0.05, F[5][1] + 0.25, 0.15), { grande: false, fr: 0.62 });

  // 7 · el turbo tarda en soplar: la barra del empuje se llena tarde, cuando el motor ya va rápido
  const llenaTurbo = 0.06 + 0.94 * sm(t, M.necesita7 - 0.1, M.rapido + 0.2);
  fija('EMPUJE DEL TURBO', 0, 0.60, fade(t, M.pero7 + 0.1, F[6][1] + 0.3, 0.2), { grande: false, fr: 0.62, barra: llenaTurbo });

  // 8 · sin turbos: 0 turbos, 150 kg menos, le falta el empujón
  et('0 TURBOS', bloque, fade(t, M.este - 0.05, M.ciento - 0.1, 0.15), { dy: 0.22, fr: 0.36 });
  fija('−150 KG', 0, 0.60, fade(t, M.ciento - 0.05, M.pero8 - 0.05, 0.15), { sub: 'MÁS LIGERO' });
  fija('EMPUJE', 0, 0.60, fade(t, M.pero8 - 0.02, F[7][1] + 0.25, 0.15), { grande: false, fr: 0.62, barra: 0.22 });

  // 9 · los eléctricos llegan; «pero desde parado»: la barra se llena de golpe sin que el motor gire
  const ejeA = ancla('electrico', 'ejeDel', EJE, LAYOUT.ejeDelantero.c), batA = ancla('electrico', 'bateria', BAT, [0, 0.26, 0.4]);
  et('2 MOTORES ELÉCTRICOS', ejeA, fade(t, M.electricos9 - 0.05, M.pero9 - 0.05, 0.15), { dy: 0.16, fr: 0.56 });
  et('BATERÍA', batA, fade(t, M.hacen - 0.05, M.pero9 - 0.05, 0.15), { dy: -0.12, fr: 0.32 });
  fija('EMPUJE', 0, 0.60, fade(t, M.pero9 - 0.02, F[8][1] + 0.25, 0.12), { grande: false, fr: 0.62, barra: 0.06 + 0.94 * sm(t, M.desde - 0.02, M.desde + 0.22) });

  // 10 · 1.000 de gasolina + 800 eléctricos = 1.800 CV
  et(fmt(cuenta(t, M.mil10 - 0.05, M.gasolina10 + 0.2, 1000)) + ' CV', bloque, fade(t, M.mil10 - 0.05, M.mil10b - 0.1, 0.15), { dy: 0.22, fr: 0.42, sub: 'GASOLINA' });
  et(fmt(cuenta(t, M.ochocientos10 - 0.05, M.electricos10 + 0.2, 800)) + ' CV', ejeA, fade(t, M.ochocientos10 - 0.05, M.mil10b - 0.1, 0.15), { dy: 0.20, fr: 0.36, sub: 'ELÉCTRICOS' });
  fija(fmt(cuenta(t, M.mil10b - 0.05, M.caballos + 0.25, 1800)) + ' CV', 0, 0.60, fade(t, M.mil10b - 0.05, RUGIDO[0] - 0.05, 0.15));

  // 11 · el rugido y la arrancada: 0–100 km/h en 2,0 s (la cifra sube con el coche)
  if (t > RUGIDO[0] - 0.1) {
    const kmh = Math.min(100, Math.abs(cocheEn(t).v) * 3.6);
    fija(fmt(kmh) + ' KM/H', 0, 0.60, fade(t, T_ARRANCA - 0.05, T_ARRANCA + 2.9, 0.15), { sub: t > T_ARRANCA + 2.0 ? '0–100 EN 2,0 S' : ' ' });
  }
  return R_;
}

// ------------------------------------------------------------------ DESENFOQUE DE MOVIMIENTO (obturador de 180° a 60 fps; n subfotogramas)
let MB = null;
function mbPreparar() {
  if (MB) return MB;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 }), acc = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, depthBuffer: false });
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const suma = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 } }, vertexShader: vs,
    fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * k, 1.0); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, toneMapped: false });
  const fin = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D t; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), suma); q.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(q);
  MB = { rt, acc, suma, fin, q, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return MB;
}
function renderMB(n, pinta) {
  const Mb = mbPreparar(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(Mb.acc); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setClearColor(cc, ca);
  for (let i = 0; i < n; i++) {
    S.mbSub = i > 0;
    pinta((i / (n - 1) - 0.5) * (0.5 / 60));
    renderer.setRenderTarget(Mb.rt); renderer.render(scene, cam);
    Mb.q.material = Mb.suma; Mb.suma.uniforms.k.value = 1 / n;
    renderer.autoClear = false; renderer.setRenderTarget(Mb.acc); renderer.render(Mb.qs, Mb.qc); renderer.autoClear = ac;
  }
  S.mbSub = false;
  Mb.q.material = Mb.fin; renderer.setRenderTarget(null); renderer.render(Mb.qs, Mb.qc);
}

// ------------------------------------------------------------------ FUNDIDO DE LOS RAYOS X (Javi, 8-12: «bien degradado»)
// Mientras la carrocería pasa de maciza a cristal (o al revés) se pintan las dos imágenes enteras —el coche macizo (fantasma 0) y el
// de cristal (fantasma 1)— y se encadenan en pantalla como en el montaje: la de cristal pesa xray y la maciza 1 − xray. Antes el
// material cambiaba de golpe al empezar el fundido y saltos.py vio cinco saltos de un fotograma (1,15 s, 5,72 s, 12,22 s, 14,57 s y 49,27 s).
let FX = null;
function fxPreparar() {
  if (FX) return FX;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  const tex = new THREE.FramebufferTexture(s.x, s.y);
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, a: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; uniform float a; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, a); }',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(q);
  FX = { tex, mat, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return FX;
}
function pintaUna(r, pinta) { if (r && r.mb > 1) renderMB(r.mb, pinta); else { renderer.setRenderTarget(null); renderer.render(scene, cam); } }
function renderFundido(a, pinta) {
  const F = fxPreparar(), ac = renderer.autoClear;
  S.fantasmaFijo = 0; pintaUna(pinta(0), pinta);                                    // el coche macizo → copia
  renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(F.tex);
  S.fantasmaFijo = 1; pintaUna(pinta(0), pinta);                                    // el de cristal, en pantalla
  S.fantasmaFijo = undefined;
  F.mat.uniforms.a.value = 1 - a;                                                   // y el macizo encima con 1 − a
  renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(F.qs, F.qc); renderer.autoClear = ac;
}

// ------------------------------------------------------------------ arranque y bucle de render
async function build() {
  await cargarFuente();
  const L = window.LAB;
  await cargarEntornos(L && L.entornos ? L.entornos : Object.keys(ENTORNOS));
  S.entorno('blanco');
  buildEstudio();
  for (let i = 0; i < 6; i++) ROT.push(rotuloMesh());
  await cargarPiezas(L && L.cargar ? L.cargar : L ? [L.pieza] : TODAS);
  if (L) {   // laboratorio: cada pieza tal cual, en coordenadas del coche (sin coche que la mueva)
    for (const n in S.P) { const P = S.P[n]; for (const g of [P.G, P.cabina, P.ejeDel, P.motorTras, P.bateria]) if (g) scene.add(g); }
  } else colgar();
}

window.renderAt = t => {
  const L = window.LAB;
  const pinta = (dt = 0) => {
    let r;
    if (L) {
      const P = S.P[L.pieza];
      r = (P && P.M.demo) ? (P.M.demo(S, L.demo, t + dt + (L.t0 || 0)) || {}) : {};
      if (L.cam) { cam.position.set(L.cam[0], L.cam[1], L.cam[2]); cam.up.set(0, 1, 0); cam.lookAt(L.cam[3], L.cam[4], L.cam[5]); if (L.cam[6]) { cam.fov = L.cam[6]; cam.updateProjectionMatrix(); } }
      if (r.entorno) S.entorno(r.entorno, r.entornoOpc || {});
      estudioSigue(r.foco || V(0, 0.5, 0));
      EST.manchaCoche.visible = !!r.mancha; EST.manchaTren.material.opacity = 0;
    } else r = direccion(t + dt);
    renderer.toneMappingExposure = r.exposicion ?? 1.0;
    for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], r.rotulos && r.rotulos[i]);
    return r;
  };
  const r = pinta(0);
  const a = (!L && r && r.xray) || 0;
  if (a > 0.001 && a < 0.999) renderFundido(a, pinta);
  else if (r && r.mb > 1) renderMB(r.mb, pinta);
  else renderer.render(scene, cam);
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
window.tramoEn = tramoEn;
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
