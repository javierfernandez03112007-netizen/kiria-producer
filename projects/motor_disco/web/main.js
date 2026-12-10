// «El motor de 13 kilos»: EL DIRECTOR. Estudio negro de anuncio de producto, el motor de flujo axial (disco.js) y el polvo de hierro que
// dibuja su campo (campo.js). Aquí se decide todo lo que pasa en el tiempo (tiempos de la voz: historia.js ← ../tiempos.json): el
// estado del motor, la cámara, el polvo, las letras de luz del suelo, los rótulos y los contadores.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
//
// Cada fotograma se pinta en HDR lineal y se ACUMULA (n subfotogramas): desenfoque de movimiento real (obturador de 180° a 60 fps),
// desenfoque de foco real (la cámara se mueve por la apertura apuntando al plano de foco) y antialias (sub-píxel). Después: florecido
// (bloom) de lo que pasa de 1, viñeta, tono (Neutral), grano fino. Los rótulos van encima, nítidos y sin tono.
//
// TRAMOS de aquí: frase 1 (0 → 4,5 s: a ras de los imanes → el disco flota, «12,7 KG» en el suelo, «1.000 CV») y frase 4 (14,3 → 19,1 s:
// el motor despiezado, la luz corre por las bobinas, la cámara se mete en el hueco, «BOBINAS», «IMANES»).
// TRAMOS de otros archivos (dir2.js, dir3.js, dir5.js, …): cada pieza dirige su trozo del tiempo con el contrato de «TRAMOS DE ARCHIVO»
// (más abajo); el director los carga solos si existen. Lo que no tenga tramo: el disco girando en el estudio (plano de espera).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { M, F, FIN, cargarTiempos } from './historia.js';
import { buildEstudio } from './estudio.js';
import * as DISCO from './disco.js';
import * as CAMPO from './campo.js';

const { cl, sm, lerp, eio } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.004, 60); scene.add(cam);
const HUD = new THREE.Scene();                     // rótulos y contadores (encima de todo, después del tono)
const S = { scene, cam, renderer, V, THREE, U, M, F, FIN, P: {} };
window.S = S; window.END = FIN;
const Y0 = 0.24;                                    // altura del centro del motor sobre el suelo
const MOTC = V(0, Y0, 0);

// ------------------------------------------------------------------ RÓTULOS (como en el Tourbillon, en blanco: estudio negro)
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

// ------------------------------------------------------------------ LETRAS DE LUZ EN EL SUELO («12,7 KG»): se escriben de izquierda a
// derecha con una punta más caliente, como si una luz las fuera trazando; aditivas (florecen con el bloom)
function letrasSuelo(txt, ancho = 0.40) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 512);
  g.font = `600 ${FUENTE_OK ? 300 : 280}px ${FUENTE_OK ? 'InterK' : 'Arial'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText(txt, 1024, 270);
  // dónde empieza y acaba la tinta (para que la escritura recorra solo las letras)
  const d = g.getImageData(0, 0, 2048, 512).data; let x0 = 2048, x1 = 0;
  for (let x = 0; x < 2048; x += 2) for (let y = 0; y < 512; y += 4) if (d[(y * 2048 + x) * 4] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, prog: { value: 0 }, intens: { value: 0 }, col: { value: new THREE.Color(1.0, 0.96, 0.9) }, x0: { value: x0 / 2048 }, x1: { value: x1 / 2048 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float prog, intens, x0, x1; uniform vec3 col; varying vec2 vUv;
      void main() {
        float a = texture2D(map, vUv).r;
        float px = mix(x0 - 0.01, x1 + 0.01, prog);
        float on = 1.0 - smoothstep(px - 0.015, px + 0.002, vUv.x);
        float dx = (vUv.x - px) / 0.010;
        float hot = exp(-dx * dx) * (1.0 - smoothstep(0.96, 1.0, prog));
        gl_FragColor = vec4(col * a * intens * (on * 1.6 + hot * 7.0), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho / 4), mat);
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  return m;
}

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

// ================================================================== LA HISTORIA EN EL TIEMPO
let D = null, C = null, E = null, KG = null;
// dónde van las letras «12,7 KG» en el suelo: más atrás y algo más pequeñas que al principio (0,40 de ancho a z = 0,035), porque allí caían
// encima de los subtítulos de «trece kilos» (10-12). Se fijan también al crearlas: un trozo de render que empiece en dir2.js las ve igual.
const KG_POS = [0, 0.0012, -0.05];

// ---- FRASE 1 · gancho: a ras de los imanes (motor abierto) → un solo empujón atrás y arriba mientras el motor se cierra → el disco
// flota sobre el suelo negro; «trece kilos» → «12,7 KG» se escribe con luz en el suelo; «con más de mil» → se embala y sube «1.000 CV».
const F1 = {
  // vueltas/s: girando tranquilo desde el fotograma 0 (el mismo giro con el que acaba el vídeo: bucle), y «con más de mil» → se embala
  w: s => VUELTA * (0.25 + 0.05 * sm(s, 0.5, M.motor + 0.7) + 2.4 * sm(s, M.con - 0.05, M.mil + 0.35)),
  // abierto → cerrado: los imanes se atraen (cada vez más deprisa) y el motor se cierra de golpe en «motor» («clac»), con un rebote
  cierra: t => {
    const b = M.motor + 0.10, a = b - 0.75;
    if (t < b) return 1 - Math.pow(cl((t - a) / (b - a)), 2.2);
    const d = t - b; return 0.035 * Math.exp(-d / 0.05) * Math.abs(Math.sin(Math.PI * d / 0.075));
  },
  // cámara: un solo movimiento atrás y arriba alrededor del eje, ya en marcha en el fotograma 0. FOTOGRAMA 0: el motor ABIERTO entero, de
  // tres cuartos y algo bajo: se leen sus tres capas (plato de imanes, anillo de cobre tibio, plato de imanes) con los arcos del polvo de
  // hierro entre ellas. (Antes era un macro a ras de los imanes: no se leía como un motor.) Acaba en el disco entero flotando (≈ 3,4 s).
  // Las claves con t < 0 son la cola del vídeo (dir8.js → frase1(t − FIN)): más cerca, para llegar al fotograma 0 ya alejándose.
  K: [  // [t, az, el, r, y del punto de mira, fov]
    [-1.2, 0.70, 0.36, 0.74, 0.236, 38],
    [0.0, 0.60, 0.42, 0.92, 0.236, 38],
    [1.3, 0.44, 0.48, 1.06, 0.215, 35],
    [2.5, 0.20, 0.55, 1.20, 0.175, 31.5],
    [3.4, 0.06, 0.62, 1.28, 0.152, 30],
    [4.6, 0.02, 0.63, 1.30, 0.150, 30],
    [5.5, 0.00, 0.635, 1.31, 0.150, 30],
  ],
  camara(t) {
    const [az, el, rr, my, fov] = claveEn(F1.K, t);
    const m = V(0, my, 0), p = U.orbita(m, rr, az, el);
    return { p, m, s: eio(sm(t, 0.2, 3.3)), fov, ap: 0.00012 * (1 - sm(t, 0.3, 1.6)) };
  },
};
// t < 0 vale (es la «cola» del vídeo: dir8.js acaba llamando a frase1(t − FIN) y el último fotograma es el fotograma 0)
function frase1(t, r) {
  const ex = F1.cierra(t), ang = t >= 0 ? integra(F1.w, 0, t) : -integra(F1.w, t, 0);
  const w = F1.w(t);
  const c = F1.camara(t);
  // las bobinas, tibias (un brillo de brasa entre los platos); al cerrarse, apagadas; «mil caballos» → se calientan un poco
  D.set({ ang, exp: ex, sep: DISCO.DIM.sep, onda: 0, luz: 0, base: lerp(0.30, 0.16, c.s) + 0.22 * sm(t, M.con, M.caballos), cola: 0.7, halo: 0.0, luzPunto: 0 });
  C.set({ t, arcos: lerp(0.85, 1.0, c.s), hilo: lerp(0.9, 1, c.s), chispas: lerp(0.7, 1, c.s), limaduras: lerp(0.8, 1, c.s), ejes: 0, remolino: sm(t, M.con + 0.1, M.mil + 0.5), motas: 0.7, w });
  U.camara(S, c.p, c.m, c.fov);
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.p.distanceTo(c.m) } : null;
  r.mb = c.ap > 0 ? 16 : 12;
  r.umbral = lerp(0.85, 1.2, c.s); r.bloom = lerp(1.6, 1, c.s);      // los hilos de campo florecen un poco
  // luces: la caja detrás del disco; al principio algo girada (un reflejo que barre los platos mientras la cámara se mueve)
  E.set({ centro: MOTC, altura: Y0, sombra: 0.6 * (1 - ex * 0.5), charco: lerp(2.2, 3.2, c.s), giroLuz: lerp(0.35, 0, c.s) });
  // «12,7 KG» en el suelo, bajo el disco (KG_POS: entre el disco y los subtítulos)
  KG.position.set(...KG_POS);
  KG.material.uniforms.prog.value = eio(sm(t, M.trece - 0.02, M.kilosFin + 0.05));
  KG.material.uniforms.intens.value = sm(t, M.trece - 0.05, M.trece + 0.1);
  // «0 → 1.000 CV»: cae en el 1.000 justo en «mil»
  const cv = 1000 * eio(sm(t, M.con - 0.05, M.mil + 0.02));
  if (t > M.con - 0.1) r.rotulos.push({ txt: fmt(cv) + ' CV', pos: enPantalla(0, 0.62, 2), w: anchoEn(enPantalla(0, 0.62, 2), 0.56), op: sm(t, M.con - 0.08, M.con + 0.1), grande: true });
  r.exposicion = 1.0;
}

// ---- FRASE 4 · idea 1: el motor despiezado; «se encienden una tras otra» → una luz corre por el anillo, bobina a bobina, y el polvo
// atraviesa cada bobina encendida de plato a plato (cámara cerca, a la altura de las bobinas, que se desliza con la luz); «y los imanes»
// → UN movimiento atrás y arriba hasta ver el motor ENTERO de tres cuartos: la luz da vueltas por el anillo y los platos de imanes
// arrancan y se van detrás de ella («persiguen»); en la pausa la cámara sigue girando despacio hacia el frente, donde la recoge la
// frase 5 (dir5.js funde K.F4.camara → la de lata.js entre 20,8 y 21,45). (Antes la cámara se metía en el hueco entre imanes y bobinas:
// 3 s del mismo plano oscuro, no se entendía; 10-12.)
const F4 = {
  t0: 13.9,                                           // sale de la oscuridad (el corte de la puerta)
  ola0: -1.9,                                         // dónde se enciende la primera bobina (delante, a la izquierda de la cámara)
  wOla: s => 0.9 + 0.3 * sm(s, 17.55, 18.2),          // rad/s de la ola: ≈ 2,6 bobinas/s (se ven una tras otra), luego algo más
  wPlatos: s => (0.9 + 0.3 * sm(s, 17.55, 18.2)) * sm(s, M.imanes - 0.2, M.persiguen + 0.25),
  K: [  // [t, θ, ρ, y, θm, ρm, ym, fov, apertura, foco (fracción de la distancia al punto de mira)]
    [13.90, -0.62, 0.98, 0.64, -0.62, 0.00, 0.24, 30, 0, 1],
    [15.13, -0.78, 0.72, 0.47, -0.74, 0.03, 0.225, 31, 0, 1],
    [16.17, -0.92, 0.54, 0.31, -0.80, 0.07, 0.212, 33, 0, 0.8],
    [16.90, -1.00, 0.42, 0.212, -0.95, 0.10, 0.195, 36, 0.0002, 0.6],
    [17.62, -0.90, 0.40, 0.222, -0.74, 0.10, 0.200, 36, 0.0002, 0.6],     // se desliza con la luz (bobina a bobina)
    [18.50, -1.06, 0.86, 0.60, -1.06, 0.00, 0.215, 36.5, 0.00010, 0.95],   // «y los imanes»: atrás y arriba, el motor entero
    [19.35, -1.17, 0.90, 0.62, -1.17, 0.00, 0.220, 36, 0.00008, 0.95],   // «persiguen»: casi quieta (se ve girar los platos)
    [20.45, -1.31, 0.95, 0.645, -1.31, 0.00, 0.230, 35, 0.00008, 0.95],  // la pausa: gira despacio hacia el frente
    [21.60, -1.42, 1.02, 0.68, -1.42, 0.00, 0.240, 34, 0.00008, 0.95],   // (válida hasta 21,5: el fundido de dir5.js)
  ],
  camara(t) {
    const k = claveEn(F4.K, t), p = polar(k[0], k[1], k[2]), m = polar(k[3], k[4], k[5]);
    return { p, m, fov: k[6], ap: k[7], foco: p.distanceTo(m) * k[8], th: k[0] };
  },
};
function frase4(t, r) {
  const onda = F4.ola0 + integra(F4.wOla, M.encienden, t);
  const ang = 0.13 + integra(F4.wPlatos, F4.t0, t);
  const luz = sm(t, M.encienden - 0.04, M.encienden + 0.22);
  const sep = DISCO.DIM.sep;
  D.set({ ang, exp: 1, sep, onda, luz, base: 0.02, cola: 0.8, halo: 0.5, luzPunto: 1 });
  C.set({ t, arcos: 0.8, ejes: 1.0, remolino: 0, motas: 0.5, w: F4.wPlatos(t) });
  const c = F4.camara(t), th = c.th;
  U.camara(S, c.p, c.m, c.fov);
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.foco } : null;
  r.mb = 10;
  // luces: la caja grande detrás del motor visto desde la cámara
  E.set({ centro: MOTC, altura: Y0, sombra: 0.3, giroLuz: th + Math.PI / 2, luz: 0.85 });
  KG.material.uniforms.intens.value = 0;
  r.negro = sm(t, F4.t0, F4.t0 + 0.45);
  // rótulos: «• BOBINAS DE COBRE» (una bobina de delante) y «• IMANES» (los del plato de abajo, delante de la cámara)
  const bob = D.ancla.bobina(14, 1);              // la que está encendida en «encienden una tras otra»
  et(r, 'BOBINAS DE COBRE', bob, fade(t, M.bobinas - 0.05, M.otraFin - 0.1), { dy: 0.22, dx: -0.06, fr: 0.60 });
  const im = D.ancla.punto(0.136, th + 0.35, -DISCO.DIM.cara - sep, 'estator');
  et(r, 'IMANES', im, fade(t, M.imanes - 0.05, 20.6), { dy: 0.12, dx: 0.17, fr: 0.40, caja: true });   // sobre el plato: con pastilla oscura
  r.exposicion = 1.0;
}
function et(r, txt, a, op, o = {}) {
  if (!a || op <= 0.003) return;
  const fr = o.fr ?? 0.40, punto = o.punto ?? true;
  const mx = Math.min(0.85, Math.max(0, 0.95 - fr * fracTexto({ txt, sub: o.sub, punto })));
  const dx = o.dx ?? 0, dy = o.dy ?? 0.14, pos = junto(a, dx, dy, mx);
  const q = { txt, sub: o.sub, pos, w: anchoEn(pos, fr), op, punto, caja: o.caja };
  q.linea = a; q.lineaDesde = junto(a, dx, dy - (dy >= 0 ? 0.035 : -0.035), mx);
  r.rotulos.push(q);
}

// ---- espera (lo que aún no tiene sus piezas): el disco cerrado girando, cámara que orbita despacio
function espera(t, r) {
  D.set({ ang: t * 2.0, exp: 0, onda: 0, luz: 0, base: 0.12 });
  C.set({ t, arcos: 0, ejes: 0, remolino: 0.4, motas: 0.6, w: 2.0 });
  const az = 0.4 + t * 0.05;
  U.camara(S, V(Math.sin(az) * 1.15, 0.80, Math.cos(az) * 1.15), V(0, 0.18, 0), 30);
  E.set({ centro: MOTC, altura: Y0 });
  KG.material.uniforms.intens.value = 0;
  r.mb = 6;
}

// ================================================================== TRAMOS DE ARCHIVO (dirN.js): cada pieza dirige su trozo del tiempo
// Contrato (dir2.js, dir3.js, dir5.js, dir6.js, dir7.js, dir8.js; los que existan se cargan solos, ver ARCHIVOS):
//   export const tramo = { nombre, desde: (M, F) => s, hasta: (M, F) => s }   [desde, hasta) en segundos, con las marcas de la voz M y
//                                       las frases F (historia.js: F[n] = [inicio, fin] de la frase n)
//   export async function preparar(K)   una vez al cargar (con M ya leído de la voz): construye sus piezas, las cuelga en K.scene y las
//                                       registra con K.pieza(nombre, objeto) (así el director las esconde fuera de su tramo)
//   export function dirige(t, r, K)     el instante t (se llama en cada subfotograma, t puede ir ±4 ms): estado de las piezas, cámara
//                                       (K.camara(p, m, fov)), estudio (K.E.set), rótulos (K.et junto a una pieza, K.cartel fijo en pantalla)
//                                       y los ajustes del fotograma en r = { rotulos: [], mb, exposicion, negro, dof: { ap, foco }, umbral, bloom }
// Cada fotograma tiene que salir SOLO de t (los trozos se renderizan sueltos en varias máquinas): nada de estado que pase de un fotograma
// al siguiente. Antes de cada dirige el director deja la escena limpia (limpia()): las piezas registradas escondidas, el motor (K.MOT = disco
// + polvo) visible, en MOTC, sin giro y a escala 1, las letras del suelo apagadas, la cámara con near 0,004 y far 60. Cada tramo enciende y
// mueve lo suyo (y vuelve a poner D.set / C.set / E.set en cada llamada: no guardan nada).
// Un tramo de archivo manda sobre frase1 / frase4 si se pisan (así un archivo puede hacer su transición de entrada sobre el final del
// anterior; K.frase1 / K.frase4 / K.F1 / K.F4 están para eso). Probar con el director:
//   PAGE=projects/motor_disco/web/index.html PR=0.5 node capture.mjs <carpeta> t1,t2,…     (desde la raíz del repo)
const ARCHIVOS = ['dir2.js', 'dir3.js', 'dir5.js', 'dir6.js', 'dir7.js', 'dir8.js'];
const TRAMOS = [], PIEZAS = [];
let K = null;
function cartel(r, o) {                          // rótulo fijo en pantalla (x, y en −1…1; fr = ancho en fracción de la pantalla)
  const pos = enPantalla(o.x ?? 0, o.y ?? 0.62, 2);
  r.rotulos.push({ txt: o.txt, sub: o.sub, pos, w: anchoEn(pos, o.fr ?? 0.56), op: o.op ?? 1, grande: o.grande, punto: o.punto, color: o.color });
}
async function cargarTramos() {
  K = {
    THREE, S, scene, cam, renderer, HUD, U, V, M, F, FIN, MOTC, Y0, DISCO, DIM: DISCO.DIM, D, C, E, KG, MOT: S.MOT,
    piezas: {}, pieza(nombre, ob) { K.piezas[nombre] = ob; PIEZAS.push(ob); return ob; },
    camara: (p, m, fov) => U.camara(S, p, m, fov),
    et, cartel, enPantalla, anchoEn, junto, fade, fmt, polar, claveEn, crNU, integra, VUELTA, sm, eio, lerp, cl,
    frase1, frase4, F1, F4, espera,
  };
  window.K = K;
  for (const a of ARCHIVOS) {
    const url = new URL('./' + a, import.meta.url);
    const hay = await fetch(url, { method: 'HEAD' }).then(x => x.ok).catch(() => false);
    if (!hay) continue;
    const mod = await import(url.href);                    // si el archivo existe y falla, que falle a lo grande
    await mod.preparar(K);
    TRAMOS.push({ nombre: mod.tramo.nombre || a, desde: mod.tramo.desde(M, F), hasta: mod.tramo.hasta(M, F), dirige: mod.dirige });
  }
  TRAMOS.sort((a, b) => a.desde - b.desde);
  console.log('tramos: ' + TRAMOS.map(x => `${x.nombre} ${x.desde.toFixed(2)}–${x.hasta.toFixed(2)}`).join(' · '));
}
function limpia() {
  for (const o of PIEZAS) o.visible = false;
  const MOT = S.MOT; MOT.visible = true; MOT.position.copy(MOTC); MOT.rotation.set(0, 0, 0); MOT.scale.setScalar(1);
  D.G.visible = true; C.G.visible = true;
  KG.material.uniforms.intens.value = 0;
  if (cam.near !== 0.004 || cam.far !== 60) { cam.near = 0.004; cam.far = 60; cam.updateProjectionMatrix(); }
}
function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null };
  limpia();
  const tr = TRAMOS.find(x => t >= x.desde && t < x.hasta);
  if (tr) tr.dirige(t, r, K);
  else if (t < (F[2] ? F[2][0] : 5.3) - 0.2) frase1(t, r);
  else if (t >= F4.t0 && t < 20.8) frase4(t, r);
  else espera(t, r);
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
  D = DISCO.build(S, { calidad: 1 }); S.P.disco = D;
  C = CAMPO.build(S, D); S.P.campo = C;
  const MOT = new THREE.Group(); MOT.name = 'MOTOR'; MOT.position.copy(MOTC); MOT.add(D.G, C.G); scene.add(MOT); S.MOT = MOT;
  KG = letrasSuelo('12,7 KG', 0.32); KG.position.set(...KG_POS); scene.add(KG); E.ocultarEnReflejo(KG);
  for (let i = 0; i < 6; i++) ROT.push(rotuloMesh());
  await cargarTramos();
}

window.renderAt = t => {
  const pinta = (dt = 0) => { const r = direccion(t + dt); r.t = t; return r; };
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
