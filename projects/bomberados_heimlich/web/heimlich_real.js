// «¿Dónde va el puño?» — la MANIOBRA DE HEIMLICH (Adrián, Élite Bomberos; Notion «MARTES 15 DICIEMBRE»). SOLO la ficha:
// detrás, rodeando la cintura; el puño justo encima del ombligo (entre el esternón y el abdomen) y la otra mano
// agarrándolo; hacia dentro y hacia arriba, con fuerza y rapidez (la «J»); comprime los pulmones y el aire expulsa el
// objeto; hasta que salga o pierda la conciencia; en niños, menos fuerza.
// Exterior y de día: el patio de un parque de bomberos con la autobomba aparcada detrás. SOLO dos personas: el bombero
// (el socorrista) y la persona que se atraganta. Sin curiosos y sin historia inventada.
//  1 · ALARMA: ella con las dos manos en el cuello; él llega por detrás con el puño cerrado; «?» en la barriga;
//  2 · MANIOBRA DE HEIMLICH: él se pone DETRÁS y le RODEA LA CINTURA;  3 · el aro del OMBLIGO, el puño JUSTO ENCIMA y la
//      otra mano que lo agarra;  4 · de lado: hacia DENTRO y hacia ARRIBA (la J se dibuja en la barriga), fuerte y rápido;
//  5 · el esquema por dentro: los pulmones se aprietan y el aire sube por la tráquea;  6 · ×1 ×2 ×3 hasta que sale el
//      trozo; EN NIÑOS, MENOS FUERZA;  7 · ¿lo sabías? SÍ / NO;  8 · la venta (como la de la manta).
// Regla de Javi (15 dic): sin cortes; UNA cámara que no para (curva Hermite) y nunca a menos de 2,5 m de las personas
// (para encuadrar de cerca, teleobjetivo). Sin desenfoque, estelas ni brillos. Nada atraviesa nada. Todo es función de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeHeimlich } from './heimlich_pose.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.92 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 700);

// ------------------------------------------------------------------ el parque de bomberos
// Marco: ella en el origen mirando a +Z (su izquierda es +X); la cámara, siempre por su lado izquierdo y delante.
// Detrás (−Z): la fachada de las cocheras (z = −9) con tres puertas seccionales rojas y la autobomba aparcada delante,
// a lo largo de X. A la izquierda de la imagen en el plano de lado (−X): el ala de ladrillo (x = −12).
let E, AB, H, GRP, TROZO, PTS = null, EST = null;
function caja(w, h, d, mat, x, y, z, m = 2.5, padre = scene) {
  const o = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(w, h, d), m), mat);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o;
}
function texPuerta() {      // puerta seccional roja: 8 paneles con nervios y una fila de ventanillas
  const c = lienzo(512, 580), x = c.getContext('2d'), rn = mulberry(9);
  x.fillStyle = '#a51d17'; x.fillRect(0, 0, 512, 580);
  for (let i = 0; i < 8; i++) {
    const y0 = i * 72.5, gr = x.createLinearGradient(0, y0, 0, y0 + 72.5);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.1, 'rgba(255,255,255,0)'); gr.addColorStop(0.86, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.30)');
    x.fillStyle = gr; x.fillRect(0, y0, 512, 72.5);
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, y0 + 70.5, 512, 2);
    x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, y0 + 24, 512, 1.5); x.fillRect(0, y0 + 48, 512, 1.5);
  }
  for (let k = 0; k < 6; k++) { const wx = 22 + k * 80, wy = 72.5 * 2 + 14; x.fillStyle = '#1a1f25'; x.fillRect(wx, wy, 66, 42); x.strokeStyle = '#cfd2d5'; x.lineWidth = 4; x.strokeRect(wx, wy, 66, 42); }
  for (let i = 0; i < 900; i++) { x.fillStyle = rn() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)'; x.fillRect(rn() * 512, rn() * 580, 2 + rn() * 5, 1); }
  x.fillStyle = 'rgba(20,20,20,0.35)'; x.fillRect(0, 560, 512, 20);       // goma de abajo
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function ventana(x, y, z, w, h, eje, mats) {      // ventana: marco claro, vidrio oscuro y alféizar (eje: 'z' en la fachada, 'x' en el ala)
  const [mF, mV] = mats, G = new THREE.Group(); G.position.set(x, y, z); if (eje === 'x') G.rotation.y = Math.PI / 2; scene.add(G);
  caja(w + 0.12, h + 0.12, 0.05, mF, 0, 0, 0.02, 2.5, G);
  caja(w - 0.02, h - 0.02, 0.03, mV, 0, 0, 0.05, 2.5, G);
  caja(0.05, h - 0.02, 0.04, mF, 0, 0, 0.06, 2.5, G);
  caja(w + 0.26, 0.05, 0.14, mF, 0, -h / 2 - 0.08, 0.06, 2.5, G);
  return G;
}
async function parque() {
  const yeso = R.pbr('fachada', { rep: [1, 1], color: 0xf3ecdf, rough: 0.95 });
  const ladr = R.pbr('ladrillo', { rep: [1, 1], color: 0xd8c6bb });
  const hor = R.pbr('hormigon', { rep: [1, 1], color: 0xd2cdc4, rough: 0.92 });
  const zocalo = R.pbr('hormigon', { rep: [1, 1], color: 0x8e8a84 });
  const acera = R.pbr('acera', { rep: [1, 1], color: 0xc4beb4 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.55 });
  const gris = new THREE.MeshStandardMaterial({ color: 0x83888e, roughness: 0.45, metalness: 0.55 });
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0x1a222c, roughness: 0.05, metalness: 0.55, clearcoat: 1 });
  // el patio: hormigón con juntas cada 5 m y una línea amarilla delante de las cocheras
  const suelo = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), 2.6), hor); suelo.receiveShadow = true; scene.add(suelo);
  const junta = new THREE.MeshStandardMaterial({ color: 0x55524d, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (let k = -6; k <= 6; k++) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 60).rotateX(-Math.PI / 2), junta); a.position.set(k * 5 + 2.5, 0.001, 0); a.receiveShadow = true; scene.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.012).rotateX(-Math.PI / 2), junta); b.position.set(0, 0.001, k * 5 + 2.5); b.receiveShadow = true; scene.add(b);
  }
  const amar = new THREE.MeshStandardMaterial({ color: 0xe8c21e, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(15, 0.12).rotateX(-Math.PI / 2), amar); l.position.set(-3.2, 0.002, -4.25); l.receiveShadow = true; scene.add(l); }
  for (const x of [-10.2, 3.9]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4.6).rotateX(-Math.PI / 2), amar); l.position.set(x, 0.002, -6.6); l.receiveShadow = true; scene.add(l); }
  // las cocheras (fachada en z = −9): tres puertas de 3,8 × 4,3 m, pilares, dintel y planta de arriba
  const Z0 = -9, D = 6, zc = Z0 - D / 2;
  caja(6.5, 7.6, D, yeso, -12.75, 3.8, zc, 3); caja(0.8, 4.3, D, yeso, -5.3, 2.15, zc, 3); caja(0.8, 4.3, D, yeso, -0.7, 2.15, zc, 3);
  caja(8.5, 7.6, D, yeso, 7.75, 3.8, zc, 3); caja(13, 3.3, D, yeso, -3, 5.95, zc, 3);
  caja(28.2, 0.16, 0.36, blanco, -2, 7.68, Z0 + 0.03);                                     // albardilla
  caja(28.04, 0.12, 0.08, blanco, -2, 4.36, Z0 + 0.03);                                    // imposta sobre las puertas
  for (const [x0, x1] of [[-16, -9.5], [3.5, 12]]) caja(x1 - x0, 0.5, 0.04, zocalo, (x0 + x1) / 2, 0.25, Z0 + 0.02, 2);
  for (const x of [-0.3 - 0.4, -5.3]) caja(0.84, 0.5, 0.04, zocalo, x, 0.25, Z0 + 0.02, 2);
  const mPuerta = new THREE.MeshStandardMaterial({ map: texPuerta(), roughness: 0.42, metalness: 0.25 });
  for (const xc of [-7.6, -3.0, 1.6]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.3, 0.08), [gris, gris, gris, gris, mPuerta, gris]); p.position.set(xc, 2.15, Z0 - 0.34); p.castShadow = p.receiveShadow = true; scene.add(p);
    caja(0.09, 4.3, 0.12, gris, xc - 1.9 + 0.045, 2.15, Z0 - 0.26); caja(0.09, 4.3, 0.12, gris, xc + 1.9 - 0.045, 2.15, Z0 - 0.26); caja(3.8, 0.12, 0.12, gris, xc, 4.24, Z0 - 0.26);
  }
  const mv = [blanco, vidrio];
  for (const x of [-14.6, -12.2, -8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.2, 10.6]) ventana(x, 5.95, Z0, 1.5, 1.2, 'z', mv);
  for (const x of [-14.6, -12.2, 6.2, 8.4, 10.6]) ventana(x, 1.75, Z0, 1.4, 1.25, 'z', mv);
  { caja(1.1, 2.25, 0.06, gris, 4.65, 1.125, Z0 + 0.02); caja(0.9, 1.3, 0.03, vidrio, 4.65, 1.4, Z0 + 0.06); caja(1.3, 0.08, 0.2, blanco, 4.65, 2.3, Z0 + 0.08); }
  // el ala de ladrillo (cara en x = −12, mirando a +X), con su acera
  const XW = -12;
  caja(8, 6.2, 23, ladr, XW - 4, 3.1, 2.5, 1.8);
  caja(0.36, 0.16, 23.1, blanco, XW + 0.03, 6.28, 2.5);
  for (const z of [-6.4, 0.6, 4.2, 7.8, 11.2]) ventana(XW, 1.7, z, 1.4, 1.3, 'x', mv);
  for (const z of [-6.4, -3.0, 0.6, 4.2, 7.8, 11.2]) ventana(XW, 4.4, z, 1.4, 1.2, 'x', mv);
  { const G = new THREE.Group(); G.position.set(XW, 0, -2.6); G.rotation.y = Math.PI / 2; scene.add(G);
    caja(1.25, 2.4, 0.06, gris, 0, 1.2 + 0.12, 0.02, 2.5, G); caja(0.32, 0.9, 0.02, vidrio, 0.25, 1.75, 0.06, 2.5, G); caja(1.45, 0.08, 0.2, blanco, 0, 2.62, 0.08, 2.5, G); }
  { const rojo = new THREE.MeshPhysicalMaterial({ color: 0xb3201b, roughness: 0.35, clearcoat: 0.6 }), G = new THREE.Group(); G.position.set(XW, 0, -0.9); G.rotation.y = Math.PI / 2; scene.add(G);
    caja(0.72, 0.86, 0.2, rojo, 0, 1.55, 0.1, 2.5, G); caja(0.56, 0.62, 0.02, vidrio, 0, 1.55, 0.21, 2.5, G); }
  caja(1.6, 0.12, 23, acera, XW + 0.8, 0.06, 2.5, 1.5);
  caja(0.14, 0.13, 23, new THREE.MeshStandardMaterial({ color: 0x9a9893, roughness: 0.8 }), XW + 1.62, 0.065, 2.5);
  // mobiliario (escaneado): hidrante, banco, macetas, papelera
  const pon = async (n, x, y, z, ry = 0, s = 1) => { const o = await R.objeto(n); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  await Promise.all([
    pon('fire_hydrant', -9.7, 0, -1.4, 0.6), pon('modular_street_seating', XW + 0.75, 0.12, 3.4, Math.PI / 2),
    pon('potted_plant_02', XW + 0.6, 0.12, -6.3), pon('potted_plant_02', XW + 0.6, 0.12, 6.0, 1.3), pon('metal_trash_can', XW + 0.5, 0.12, -4.4),
    pon('potted_plant_02', 6.0, 0, -8.6, 0.4), pon('potted_plant_02', -10.3, 0, -8.6, 2.1),
  ]);
  // la autobomba aparcada delante de las cocheras (de lado, el morro hacia +X)
  AB = R.autobomba({ luces: false }); AB.position.set(-2.4, 0, -6.4); scene.add(AB);
}

// ------------------------------------------------------------------ el trozo (lo que la atraganta)
function makeTrozo() {
  const geo = new THREE.IcosahedronGeometry(0.0125, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + 0.2 * Math.sin(v.x * 410 + 1.3) * Math.sin(v.y * 350 + 0.7) * Math.sin(v.z * 380 + 2.1) + 0.08 * Math.sin(v.x * 900 + v.z * 700);
    v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd6bd8c, roughness: 0.72 }));
  m.scale.set(1.3, 0.78, 1.0); m.castShadow = true; m.receiveShadow = true; m.visible = false; scene.add(m); return m;
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'kloofendal_48d_partly_cloudy', rotacion: 0, sombraTam: 22 });
  { // el sol por la izquierda de ella y un poco por delante (de donde está la cámara): se ven las caras y la barriga
    const phi0 = Math.atan2(E.dir.z, E.dir.x), phiT = Math.atan2(0.45, 0.9), rot = phi0 - phiT;
    scene.environmentRotation.set(0, rot, 0); scene.backgroundRotation.set(0, rot, 0); E.dir.applyAxisAngle(V(0, 1, 0), rot);
  }
  E.seguir(V(0, 0, -1.2));
  scene.fog = new THREE.FogExp2(0xc4ccd2, 0.006);
  await R.cargarCuerpos();
  await parque();
  GRP = new THREE.Group(); scene.add(GRP);
  H = makeHeimlich(R, GRP, {});
  TROZO = makeTrozo();
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  // las compresiones rápidas (el pico de la J, ≈ 0,1 s después de cada una)
  TL.fuerte = [T.fuerte + 0.02, T.rapido + 0.02];
  TL.pulm = [T.comprime + 0.05, T.aire + 0.02];
  { const t2 = T.salga + 0.02, t0 = Math.min(T.hasta - 0.22, t2 - 0.92); TL.cuenta = [t0, (t0 + t2) / 2, t2]; }
  TL.sale = TL.cuenta[2] + 0.1;                 // el trozo sale de la boca en el pico de la tercera
  TL.suelta0 = TL.sale + 0.3; TL.alivio0 = TL.sale + 0.6;   // primero suelta él (las manos se van por fuera) y luego ella baja los brazos
  // los pasos del bombero en «detrás»
  TL.paso0 = T.detras - 0.18; TL.paso1 = TL.paso0 + Math.max(0.6, Math.min(0.8, T.rodeando + 0.1 - TL.paso0));
  // la boca de ella cuando sale el trozo (el trozo vuela desde ahí)
  H.set(estado(TL.sale)); { const p = H.puntos(); TL.boca0 = p.boca.clone(); TL.fwd0 = p.adelanteC.clone().setY(0).normalize(); }
  HELP = { V, T, TL };
  setupCamara();
}

// ------------------------------------------------------------------ el estado de las dos personas en t
function pulsoJ(t, t0) {        // una compresión: dentro y arriba en 0,16 s, aguanta y vuelve en 0,26 s
  if (t < t0 - 0.08 || t > t0 + 0.42) return 0;
  return e2(pr(t, t0 - 0.08, 0.16)) * (1 - e2(pr(t, t0 + 0.13, 0.26)));
}
function jEn(t) {
  // la demostración lenta: «dentro» (0 → 0,45) y «arriba» (0,45 → 1); suelta justo antes de «fuerte»
  const dIn = cl(T.arriba - T.dentro - 0.12, 0.25, 0.55), dUp = cl(T.fuerte - 0.34 - T.arriba, 0.2, 0.55);
  const s = 0.45 * e2(pr(t, T.dentro - 0.02, dIn)) + 0.55 * e2(pr(t, T.arriba - 0.02, dUp));
  let j = s * (1 - e2(pr(t, T.fuerte - 0.3, 0.2))), amp = 1.35, q = 0;
  for (const t0 of [...TL.fuerte, ...TL.pulm, ...TL.cuenta]) q = Math.max(q, pulsoJ(t, t0));
  if (q > j) { j = q; amp = 1.0; }
  return { j, amp, s };
}
const paso = (A, B, k) => { const p = A.clone().lerp(B, e2(k)); p.y += 0.085 * Math.sin(Math.PI * cl(k)); return p; };
// la postura final del bombero (detrás de ella, un poco a su izquierda, con la cabeza asomada por su hombro izquierdo)
const CFG = { A2: [0.238, -0.155, -0.315], yaw: -0.28, cab: 0.26, s5: 0.15, s3: 0.068, s1: 0.02, alabeo: -0.127, ladeo: -0.233, extraPitch: 0,
  R2: [0.03, -0.63], L2: [0.38, -0.21], mgP: 0.072, dyP: 0.08, dxP: 0, dirP: [1, -0.05, 0.68], palP: [0, 1, 0.05], mgA: 0.045, dyA: 0, dxA: 0.02,
  leanV: 0.328, cabV: 0.015, mira: [0.125, 0.975, 0.724], codoR: [-0.85, -0.06, -0.37], codoL: [0.85, -0.224, 0.338] };
function estado(t) {
  const J = jEn(t), F = H.bombero, tob = F._tob, hy = F._cadera.y, C = CFG;
  // ---- el bombero: llega por detrás (a la izquierda de ella), espera con el puño cerrado y en «detrás» se pone a su espalda
  const A0 = V(0.66, hy - 0.015, -1.02), A1 = V(0.38, hy - 0.03, -0.6), A2 = V(C.A2[0], hy + C.A2[1], C.A2[2]);
  const R0 = V(0.5, tob, -1.25), R1 = V(0.31, tob, -0.74), R2 = V(C.R2[0], tob, C.R2[1]);
  const L0 = V(0.78, tob, -0.88), L1 = V(0.47, tob, -0.49), L2 = V(C.L2[0], tob, C.L2[1]);
  const kA = pr(t, -0.3, 1.25), kB = pr(t, TL.paso0, TL.paso1 - TL.paso0), kB2 = e2(kB);
  let cad = A0.clone().lerp(A1, kA); cad.y += 0.012 * Math.sin(kA * Math.PI * 2);
  cad.lerp(A2, kB2); cad.y += 0.01 * Math.sin(kB * Math.PI * 2) * (1 - kB);
  let pieR = paso(R0, R1, pr(t, -0.3, 0.6)), pieL = paso(L0, L1, pr(t, 0.3, 0.6));
  if (kB > 0) { const h = (TL.paso1 - TL.paso0) / 2; pieR = paso(R1, R2, pr(t, TL.paso0, h)); pieL = paso(L1, L2, pr(t, TL.paso0 + h, h)); }
  const ab = e2(pr(t, T.rodeando - 0.12, Math.max(0.45, T.cintura + 0.2 - T.rodeando)));
  const pu = e2(pr(t, T.puno2 - 0.05, Math.max(0.6, T.ombligo + 0.1 - T.puno2)));
  const ag = e2(pr(t, T.otra - 0.05, Math.max(0.5, T.agarrandolo + 0.25 - T.otra)));
  const su = e2(pr(t, TL.suelta0, 0.9)), en = e2(pr(t, TL.suelta0 + 0.3, 1.1));   // en: al soltar, se endereza
  const li = 1 - e2(pr(t, T.detras - 0.25, 0.5));
  const yaw = mx(mx(-0.62, -0.55, kA), C.yaw, kB2);
  const b = {
    cadera: cad.add(V(0, 0.1 * en, -0.012 * J.j - 0.05 * en)), yaw, pieL, pieR, yawPieL: mx(0.15, 0.1, kB), yawPieR: mx(-0.05, -0.25, kB),
    cab: mx(0.06, C.cab, kB2) * (1 - 0.55 * en), s5: mx(0.04, C.s5, kB2) * (1 - 0.5 * en), s3: mx(0.03, C.s3, kB2) * (1 - 0.5 * en) + 0.04 * J.j, s1: mx(0.02, C.s1, kB2),
    alabeo: C.alabeo * kB2, ladeo: C.ladeo * kB2, extraPitch: C.extraPitch * kB2,
    listo: li, abrazo: ab, puno: pu, agarra: ag, j: J.j, amp: J.amp, suelta: su, aprieta: 0.4 * ag,
    mgP: C.mgP, dyP: C.dyP, dxP: C.dxP, mgA: C.mgA, dyA: C.dyA, dxA: C.dxA, dirP: C.dirP, palP: C.palP, dirA: C.dirA, palA: C.palA, codoL: C.codoL, codoR: C.codoR,
    // la mirada, sin saltos: al llegar, a ella (se le ve la cara bajo el casco); detrás, al puño por encima de su hombro;
    // al soltar, otra vez a su cara
    mira: V(0, 1.47, 0.08).lerp(V(...C.mira), e2(pr(t, T.detras - 0.3, 0.9))).lerp(V(0, 1.45, 0.1), su),
  };
  // ---- ella: las manos al cuello (no puede respirar); con cada compresión se dobla un poco; al salir el trozo, alivio
  const al = e2(pr(t, TL.alivio0, 0.9)), sale = pr(t, TL.sale - 0.05, 0.1) * (1 - e2(pr(t, TL.sale + 0.25, 0.5)));
  const v = {
    lean: mx(0.15, C.leanV, ab) + 0.06 * J.j - 0.1 * al + 0.015 * Math.sin(t * 3.1) * (1 - al),
    encoge: 1 - al, ahogo: 1 - al, lucha: t * 1.8, alivio: al,
    cab: [0.06 + C.cabV * ab * (1 - al) + 0.1 * J.j + 0.03 * Math.sin(t * 2.3) * (1 - al) + 0.24 * al, 0.1 * Math.sin(t * 0.9) * (1 - ab) * (1 - al), 0.04 * Math.sin(t * 1.7) * (1 - al)],
    boca: (0.3 + 0.12 * Math.sin(t * 5.3)) * (1 - al) + 0.7 * sale + 0.1 * al,
    y: 0.006 * J.j,
  };
  return { v, b, J };
}

// ------------------------------------------------------------------ el trozo: sale de la boca, cae delante y se queda
function animarTrozo(t) {
  const u = t - TL.sale;
  TROZO.visible = u >= 0; if (u < 0) return;
  const vh = 0.72, vv = 0.45, g0 = 9.8, r = 0.011, y0 = TL.boca0.y;
  const u1 = (vv + Math.sqrt(vv * vv + 2 * g0 * (y0 - r))) / g0;          // toca el suelo
  const f = TL.fwd0, p = TL.boca0.clone().add(f.clone().multiplyScalar(0.01));
  let d, y, rot;
  if (u < u1) { d = vh * u; y = y0 + vv * u - 0.5 * g0 * u * u; rot = u * 14; }
  else {
    const w = u - u1, vb = 0.55, tb = 2 * vb / g0;
    if (w < tb) { d = vh * u1 + 0.45 * vh * w; y = r + vb * w - 0.5 * g0 * w * w; rot = u1 * 14 + w * 8; }
    else { const w2 = w - tb, dd = 0.06 * (1 - Math.exp(-w2 * 6)); d = vh * u1 + 0.45 * vh * tb + dd; y = r; rot = u1 * 14 + tb * 8 + dd / r; }
  }
  TROZO.position.copy(p).addScaledVector(f, d); TROZO.position.y = y;
  TROZO.rotation.set(rot, 0.4, rot * 0.3);
}

// ------------------------------------------------------------------ cámara: [t, posición, foco, desplazamiento del foco en pantalla, fov]
function setupCamara() {
  const K = [
    [-1.0, V(1.75, 1.5, 4.35), V(0.25, 1.0, -0.3), 0, 26.5],
    [0.0, V(1.75, 1.5, 4.3), V(0.25, 1.0, -0.3), 0, 26.5],
    [T.puno1, V(1.62, 1.5, 4.1), V(0.2, 1.03, -0.25), 0, 26],
    [T.detras, V(1.8, 1.47, 3.95), V(0.08, 1.08, -0.12), 0, 26],
    [T.cintura + 0.3, V(1.6, 1.38, 3.7), V(0.05, 1.06, 0.0), 0, 23],
    [T.ombligo, V(1.15, 1.12, 3.35), V(0.0, 1.03, 0.1), 0, 17.5],
    [T.agarrandolo, V(1.3, 1.12, 3.3), V(0.0, 1.03, 0.1), 0, 16.5],
    [T.dentro, V(2.47, 1.24, 2.52), V(0.0, 1.03, 0.08), 0, 18],
    [T.j, V(2.4, 1.28, 2.62), V(0.0, 1.06, 0.08), 0, 19.5],
    [T.comprime, V(2.65, 1.45, 2.7), V(0.0, 1.27, 0.1), 0, 23],
    [T.expulsa, V(2.45, 1.48, 3.0), V(0.0, 1.29, 0.12), 0, 24],
    [T.salga, V(2.45, 1.5, 3.3), V(0.0, 1.2, 0.25), 0, 28],
    [T.conciencia, V(2.55, 1.6, 3.6), V(0.0, 1.0, 0.35), 0, 33],
    [T.ninos, V(2.65, 1.7, 3.85), V(0.0, 1.0, 0.15), 0, 36],
    [T.sabias, V(2.8, 1.9, 4.2), V(0.0, 1.0, 0.0), 0, 38],
    [T.end + 1.5, V(3.2, 2.4, 5.0), V(0.0, 1.0, 0.0), 0, 40],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  KEYS = K;
}
function hermite(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  const p0 = get(K[i]), p1 = get(K[i + 1]), m0 = sl(i).multiplyScalar(h), m1 = sl(i + 1).multiplyScalar(h);
  if (u < 0) return p0.clone().addScaledVector(m0, u);
  if (u > 1) return p1.clone().addScaledVector(m1, u - 1);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m0, u3 - 2 * u2 + u).addScaledVector(p1, -2 * u3 + 3 * u2).addScaledVector(m1, u3 - u2);
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermite(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  return apunta(P, Fo, s.x, s.y);
}
const _m = new THREE.Matrix4();
function update(t) {
  EST = estado(t);
  H.set(EST);
  PTS = H.puntos();
  animarTrozo(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', PINK2 = '#FF8FA3';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return null;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
  return { w: Wd2 * s, px: px * s };
}
// una o dos líneas de apoyo, más pequeñas, debajo del rótulo grande
function apoyo(lineas, a, y, px = 50, col = '#FFFFFF') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`;
  const w = Math.max(...lineas.map(s => g.measureText(s).width)) + 64, lh = px * 1.1, h = lineas.length * lh + px * 0.42;
  const s = 0.9 + 0.1 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.8)'; g.fill();
  lineas.forEach((l, i) => txt(l, 0, -h / 2 + px * 0.21 + lh * (i + 0.5) + px * 0.36, px, col, 400, 'center', 'Bebas'));
  g.restore();
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function etiqueta(x, y, lab, col, px = 66) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(lab).width; caja2D(x, y, tw + 70, px * 1.42, col); txt(lab, x, y + px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return tw + 70; }
function pastilla(x, y, texto, colFondo, colTexto, px = 46) {
  g.font = `400 ${px}px Bebas`; const wt = g.measureText(texto).width + 48;
  rr(x - wt / 2, y - px * 0.66, wt, px * 1.3, 16); g.fillStyle = colFondo; g.fill();
  txt(texto, x, y + px * 0.37, px, colTexto, 400, 'center', 'Bebas');
}
// un rótulo con su línea al punto de la escena (fuera de la franja de los subtítulos: y ≥ 480)
function rotulo(a, world, dx, dy, dibuja, xmin = 190, xmax = 890, ymin = 480, ymax = 1260) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, xmin, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
const pop = (t, t0, d = 0.35) => bk(pr(t, t0, d));
// píxeles por metro a la distancia de un punto (para que los dibujos sobre el cuerpo tengan su tamaño)
const pxm = w => H2 / (2 * w.distanceTo(cam.position) * Math.tan(cam.fov * Math.PI / 360));
// flecha gruesa por una lista de puntos de pantalla (con borde oscuro y punta)
function flecha(pts, col, lw = 18, punta = 34, a = 1) {
  if (pts.length < 2 || a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.lineCap = 'round'; g.lineJoin = 'round';
  const n = pts.length, e = pts[n - 1], q = pts[Math.max(0, n - 4)], an = Math.atan2(e.y - q.y, e.x - q.x);
  const cuerpo = () => { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < n; i++) g.lineTo(pts[i].x, pts[i].y); };
  const cabeza = () => { g.beginPath(); g.moveTo(e.x + Math.cos(an) * punta * 0.75, e.y + Math.sin(an) * punta * 0.75); g.lineTo(e.x + Math.cos(an + 2.4) * punta, e.y + Math.sin(an + 2.4) * punta); g.lineTo(e.x + Math.cos(an - 2.4) * punta, e.y + Math.sin(an - 2.4) * punta); g.closePath(); };
  g.strokeStyle = 'rgba(8,10,14,0.9)'; g.lineWidth = lw + 10; cuerpo(); g.stroke(); cabeza(); g.lineWidth = 10; g.stroke();
  g.strokeStyle = col; g.lineWidth = lw; cuerpo(); g.stroke(); g.fillStyle = col; cabeza(); g.fill();
  g.restore();
}

// 1 · ¿DÓNDE VA EL PUÑO? · el «?» en la barriga y el puño cerrado del bombero
function interrogante(t) {
  const a = win(t, -1, T.maniobra + 0.3); if (a <= 0.01 || !PTS) return;
  const p = proj(PTS.sobreOmbligo); if (!p.ok) return;
  const s = mx(1, 0.9, sm(T.maniobra - 0.2, T.maniobra + 0.3, t)) * (1 + 0.05 * Math.sin(t * 6)) * (t < 0.05 ? 1 : 1);
  g.save(); g.globalAlpha = a; g.translate(cl(p.x, 200, 880), cl(p.y, 560, 1240)); g.rotate(0.08 * Math.sin(t * 2.3)); g.scale(s, s);
  g.beginPath(); g.arc(0, 0, 88, 0, 7); g.fillStyle = GOLD2; g.fill(); g.lineWidth = 8; g.strokeStyle = '#0A0C10'; g.stroke();
  txt('?', 0, 52, 150, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
}
function punoCerrado(t) {      // «puño?»: el aro en su puño y la flecha de puntos hasta el «?»
  const a = win(t, T.puno1 - 0.12, T.maniobra + 0.3); if (a <= 0.01 || !PTS) return;
  const pf = proj(PTS.puno), pb = proj(PTS.sobreOmbligo); if (!pf.ok || !pb.ok) return;
  const k = pop(t, T.puno1 - 0.12), pul = 1 + 0.08 * Math.max(0, Math.sin((t - T.puno1) * 9));
  g.save(); g.globalAlpha = a; g.strokeStyle = GOLD2; g.lineWidth = 7;
  g.beginPath(); g.arc(pf.x, pf.y, 62 * k * pul, 0, 7); g.stroke();
  // flecha de puntos curvada del puño al «?» (se dibuja en 0,4 s)
  const d = e2(pr(t, T.puno1, 0.4)), bx = cl(pb.x, 200, 880), by = cl(pb.y, 560, 1240);
  const mxp = (pf.x + bx) / 2 + 60, myp = Math.min(pf.y, by) - 90, pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24 * d; pts.push({ x: (1 - u) * (1 - u) * pf.x + 2 * u * (1 - u) * mxp + u * u * bx, y: (1 - u) * (1 - u) * pf.y + 2 * u * (1 - u) * myp + u * u * by }); }
  const fin = pts.length > 3 ? pts.slice(0, Math.max(2, pts.length - 3)) : pts;
  g.setLineDash([16, 14]); g.lineCap = 'round'; g.strokeStyle = '#FFFFFF'; g.lineWidth = 7;
  g.beginPath(); fin.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke(); g.setLineDash([]);
  g.restore();
  rotulo(win(t, T.puno1 - 0.12, T.maniobra - 0.1), PTS.puno, 120, -150, (x, y) => { const s = pop(t, T.puno1 - 0.12); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'PUÑO', GOLD2, 60); }, 190, 890, 520, 1240);
}
// 2 · DETRÁS · RODEA LA CINTURA (la elipse de la cintura, delante continua y detrás discontinua)
function cintura(t) {
  if (!PTS) return;
  rotulo(win(t, T.detras - 0.08, T.rodeando + 0.45), PTS.hombroB, 170, -160, (x, y) => { const s = pop(t, T.detras - 0.08); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'DETRÁS', CYAN2, 64); });
  const a = win(t, T.rodeando - 0.05, T.puno2 + 0.2); if (a <= 0.01) return;
  const L = H.anillo(0, 0.05, 64), C = PTS.caderaV.clone(), dirCam = cam.position.clone().sub(C).setY(0).normalize();
  const d = e2(pr(t, T.rodeando - 0.05, Math.max(0.5, T.cintura + 0.1 - T.rodeando)));
  g.save(); g.globalAlpha = a; g.lineCap = 'round';
  // empieza detrás (donde están sus brazos) y se cierra por delante
  const n = L.length, i0 = n / 2, cuenta = Math.round(n * d);
  for (let k = 0; k < cuenta; k++) {
    const i = (i0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) + n) % n, j = (i + (k % 2 ? 1 : -1) + n) % n;
    const pa = proj(L[i]), pbb = proj(L[j]); if (!pa.ok || !pbb.ok) continue;
    const delante = L[i].clone().sub(C).setY(0).dot(dirCam) > -0.02;
    g.strokeStyle = delante ? CYAN2 : 'rgba(72,214,255,0.45)'; g.lineWidth = delante ? 9 : 6; g.setLineDash(delante ? [] : [10, 10]);
    g.beginPath(); g.moveTo(pa.x, pa.y); g.lineTo(pbb.x, pbb.y); g.stroke();
  }
  g.setLineDash([]); g.restore();
  rotulo(win(t, T.cintura - 0.1, T.puno2 + 0.2), PTS.cinturaL, 150, 170, (x, y) => { const s = pop(t, T.cintura - 0.1); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'RODEA LA CINTURA', CYAN2, 60); });
}
// 3 · el OMBLIGO, el puño JUSTO ENCIMA y la otra mano que lo agarra
function ombligo(t) {
  if (!PTS) return;
  const a = win(t, T.justo - 0.1, T.hacia1 + 0.25); if (a <= 0.01) return;
  const o = proj(PTS.ombligo); if (!o.ok) return;
  const r = Math.max(16, 0.018 * pxm(PTS.ombligo)), k = pop(t, T.justo - 0.1);
  g.save(); g.globalAlpha = a; g.strokeStyle = CYAN2; g.lineWidth = 7;
  g.beginPath(); g.arc(o.x, o.y, r * k, 0, 7); g.stroke();
  // «justo encima»: una flecha hacia arriba al lado (a su derecha en pantalla), de la altura del ombligo a la del puño
  const ke = e2(pr(t, T.encima - 0.08, 0.35));
  if (ke > 0.01) {
    const p = proj(PTS.puno), xA = Math.min(o.x, p.x) - 0.085 * pxm(PTS.puno), yT = Math.min(o.y - 30, p.y);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.setLineDash([10, 8]);
    g.beginPath(); g.moveTo(xA - 14, o.y); g.lineTo(o.x - r - 4, o.y); g.stroke(); g.setLineDash([]);
    flecha([{ x: xA, y: o.y }, { x: xA, y: mx(o.y, yT, ke) }], GOLD2, 12, 28, 1);
  }
  const kp = pop(t, T.ombligo - 0.05);
  if (kp > 0.01) { const p = proj(PTS.puno); g.strokeStyle = GOLD2; g.lineWidth = 7; g.beginPath(); g.arc(p.x, p.y, 0.046 * pxm(PTS.puno) * kp, 0, 7); g.stroke(); }
  g.restore();
  rotulo(win(t, T.justo - 0.1, T.otra - 0.15), PTS.ombligo, -230, 190, (x, y) => { const s = pop(t, T.justo - 0.1); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'OMBLIGO', CYAN2, 58); });
  rotulo(win(t, T.otra - 0.08, T.hacia1 + 0.25), PTS.manoL, 190, -200, (x, y) => { const s = pop(t, T.otra - 0.08); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'LA OTRA MANO', GOLD2, 58); });
}
// 4 · la J: hacia DENTRO y hacia ARRIBA, dibujada sobre la barriga (×2,6 el recorrido real para que se lea)
function caminoJ(base, fwd, up, s1, k = 2.6) {
  const pts = [], n = 40;
  for (let i = 0; i <= n; i++) {
    const s = i / n * s1, ins = sm(0, 0.45, s) * 0.032 * 1.35 * k, upv = (sm(0.3, 1, s) * 0.055 * 1.35 - 0.012 * (1 - sm(0, 0.3, s))) * k;
    pts.push(proj(base.clone().addScaledVector(fwd, -ins).addScaledVector(up, upv)));
  }
  return pts;
}
let JBASE = null;
function laJ(t) {
  if (!PTS) return;
  const a = win(t, T.dentro - 0.1, T.comprime - 0.1); if (a <= 0.01) return;
  // el punto de partida: el puño antes de empezar (se fija al empezar la J para que la flecha no baile con el cuerpo)
  const base = PTS.punoBase.clone().addScaledVector(PTS.adelante, 0.02);
  const s1 = Math.max(0.02, EST.J.s), pts = caminoJ(base, PTS.adelante, PTS.arriba, s1);
  const fl = t > T.j - 0.05 ? 1 + 0.1 * Math.max(0, Math.sin((t - T.j) * 12)) * (1 - pr(t, T.j, 0.8)) : 1;
  flecha(pts, GOLD2, 20 * fl, 40 * fl, a);
  // DENTRO y ARRIBA junto a cada tramo
  const pi = caminoJ(base, PTS.adelante, PTS.arriba, 0.4), pu = caminoJ(base, PTS.adelante, PTS.arriba, 1);
  const ad = win(t, T.dentro - 0.06, T.comprime - 0.1), aa = win(t, T.arriba - 0.06, T.comprime - 0.1);
  const q1 = pi[pi.length - 1], q2 = pu[pu.length - 1];
  if (ad > 0.01) { g.save(); g.globalAlpha = ad; const s = pop(t, T.dentro - 0.06); g.translate(cl(q1.x + 40, 220, 860), cl(q1.y + 120, 500, 1260)); g.scale(s, s); etiqueta(0, 0, 'DENTRO', GOLD2, 56); g.restore(); }
  if (aa > 0.01) { g.save(); g.globalAlpha = aa; const s = pop(t, T.arriba - 0.06); g.translate(cl(q2.x + 150, 220, 860), cl(q2.y - 40, 500, 1260)); g.scale(s, s); etiqueta(0, 0, 'ARRIBA', GOLD2, 56); g.restore(); }
  // «como una J»: la letra grande delante de ella
  const kj = pop(t, T.como - 0.05, 0.4);
  if (kj > 0.01) {
    const ax = cl(pts[0].x - 230, 200, 860), ay = cl(q2.y - 60, 520, 1150);
    g.save(); g.globalAlpha = a * cl(kj); g.translate(ax, ay); g.scale(kj, kj); g.rotate(-0.06);
    g.font = '400 300px Bebas'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#0A0C10'; g.strokeText('J', 0, 100);
    txt('J', 0, 100, 300, GOLD2, 400, 'center', 'Bebas'); g.restore();
  }
  // golpes de «fuerte y rápido»: un destello corto en el puño en cada compresión
  for (const t0 of TL.fuerte) {
    const kk = pr(t, t0 + 0.02, 0.28); if (kk <= 0 || kk >= 1) continue;
    const p = proj(PTS.puno); g.save(); g.globalAlpha = (1 - kk) * a; g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const an = i / 8 * 2 * Math.PI + 0.4, r0 = 50 + 50 * kk, r1 = r0 + 30; g.beginPath(); g.moveTo(p.x + Math.cos(an) * r0, p.y + Math.sin(an) * r0); g.lineTo(p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1); g.stroke(); }
    g.restore();
  }
}
// 5 · el esquema por dentro: pulmones que se aprietan, el aire que sube por la tráquea y saca el trozo
function apriete(t) { let q = 0; for (const t0 of TL.pulm) q = Math.max(q, pulsoJ(t, t0)); return q; }
function esquema(t) {
  if (!PTS) return;
  const a = win(t, T.comprime - 0.3, Math.min(T.hasta - 0.1, T.expulsa + 0.95)); if (a <= 0.01) return;
  const C = PTS.pulmon, U = PTS.arribaP, L = PTS.izquierdaP;
  const c = proj(C), cu = proj(C.clone().addScaledVector(U, 0.1)), cl2 = proj(C.clone().addScaledVector(L, 0.1)); if (!c.ok) return;
  const sq = apriete(t);
  g.save(); g.globalAlpha = a;
  // marco local: x hacia su izquierda (dm), y hacia arriba (dm)
  g.save(); g.transform(cl2.x - c.x, cl2.y - c.y, -(cu.x - c.x), -(cu.y - c.y), c.x, c.y);
  // y (local) hacia arriba → en pantalla, la base (cu − c) ya va hacia arriba: invertimos y para dibujar con y+ = abajo
  const pulmon = sg => {
    g.save(); g.scale(sg, 1); g.translate(0, -1.05 + 0); g.scale(1 - 0.06 * sq, 1 - 0.2 * sq); g.translate(0, 1.05);
    g.beginPath(); g.moveTo(0.32, -1.0);
    g.bezierCurveTo(0.75, -1.15, 1.3, -0.5, 1.32, 0.35); g.bezierCurveTo(1.34, 0.85, 1.05, 1.08, 0.62, 1.02);
    g.bezierCurveTo(0.38, 0.98, 0.22, 0.85, 0.24, 0.55); g.bezierCurveTo(0.3, 0.2, 0.12, -0.2, 0.18, -0.55); g.bezierCurveTo(0.2, -0.8, 0.22, -0.95, 0.32, -1.0); g.closePath();
    g.restore();
  };
  for (const sg of [1, -1]) { pulmon(sg); g.fillStyle = 'rgba(255,120,140,0.82)'; g.fill(); g.lineWidth = 0.07; g.strokeStyle = '#FFFFFF'; g.stroke(); }
  // bronquios
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.09; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -1.0); g.lineTo(0, -0.6); g.lineTo(0.45, -0.2); g.moveTo(0, -0.6); g.lineTo(-0.45, -0.2); g.stroke();
  // flechas del diafragma que empuja hacia arriba (con cada compresión)
  if (sq > 0.02) { g.globalAlpha = a * sq; for (const x of [-0.6, 0.6]) { g.fillStyle = GOLD2; g.beginPath(); g.moveTo(x, 1.15); g.lineTo(x - 0.22, 1.5); g.lineTo(x + 0.22, 1.5); g.closePath(); g.fill(); g.fillRect(x - 0.07, 1.5, 0.14, 0.3); } g.globalAlpha = a; }
  g.restore();
  // la tráquea: de los bronquios a la boca (por los puntos del cuello)
  const top = proj(C.clone().addScaledVector(U, 0.1)), p0 = proj(PTS.traq0), p1 = proj(PTS.traq1), pb = proj(PTS.bocaIn);
  const tub = [top, p0, p1, pb];
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 30; g.beginPath(); tub.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
  g.strokeStyle = 'rgba(255,190,200,0.95)'; g.lineWidth = 20; g.beginPath(); tub.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
  // el aire (cian) que sube con «aire» y el trozo que sale con «expulsa»
  const ka = e2(pr(t, T.aire - 0.05, Math.max(0.3, T.expulsa + 0.05 - T.aire))), seg = [];
  const lens = [0]; for (let i = 1; i < tub.length; i++) lens.push(lens[i - 1] + Math.hypot(tub[i].x - tub[i - 1].x, tub[i].y - tub[i - 1].y));
  const enTubo = u => { const d = u * lens[lens.length - 1]; let i = 1; while (i < lens.length - 1 && lens[i] < d) i++; const k = (d - lens[i - 1]) / Math.max(1e-3, lens[i] - lens[i - 1]); return { x: mx(tub[i - 1].x, tub[i].x, k), y: mx(tub[i - 1].y, tub[i].y, k) }; };
  if (ka > 0.01) { for (let i = 0; i <= 20; i++) seg.push(enTubo(i / 20 * ka * 0.92)); flecha(seg, CYAN2, 12, 26, 1); }
  // el trozo: atascado en la tráquea (a la altura del cuello); con «expulsa» sale por la boca y vuela
  const ke = e2(pr(t, T.expulsa - 0.05, 0.35)), q = enTubo(mx(0.68, 1, ke));
  let x = q.x, y = q.y;
  if (ke >= 1) { const w = t - (T.expulsa + 0.3), b0 = proj(PTS.bocaIn), b1 = proj(PTS.bocaIn.clone().addScaledVector(PTS.adelanteC, 0.2));
    const dx = b1.x - b0.x, dy = b1.y - b0.y, dl = Math.max(1, Math.hypot(dx, dy)); x += 300 * w * dx / dl; y += 300 * w * dy / dl - 120 * w + 700 * w * w; }
  const fuera = ke >= 1 ? 1 - pr(t, T.expulsa + 0.3, 0.6) : 1;
  if (fuera > 0.01) { g.globalAlpha = a * fuera; g.beginPath(); g.ellipse(x, y, 15, 11, 0.3, 0, 7); g.fillStyle = '#E4C892'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke(); }
  g.restore();
  // los rótulos del esquema
  rotulo(win(t, T.pulmones - 0.15, Math.min(T.hasta - 0.1, T.expulsa + 0.95)), C.clone().addScaledVector(L, 0.09), 200, 120, (x2, y2) => { const s = pop(t, T.pulmones - 0.15); g.translate(x2, y2); g.scale(s, s); etiqueta(0, 0, 'PULMONES', PINK2, 54); });
}
// 6 · ×1 ×2 ×3 hasta que sale · O PIERDA LA CONCIENCIA · EN NIÑOS, MENOS FUERZA
function contador(t) {
  const a = win(t, TL.cuenta[0] - 0.1, T.pierda + 0.2); if (a <= 0.01) return;
  let n = 0; TL.cuenta.forEach((t0, i) => { if (t >= t0 - 0.02) n = i + 1; }); if (!n) return;
  const k = pop(t, TL.cuenta[n - 1] - 0.02, 0.28);
  g.save(); g.globalAlpha = a; g.translate(852, 640); g.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
  rr(-112, -88, 224, 176, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 6; g.strokeStyle = GOLD2; g.stroke();
  txt('×' + n, 0, 50, 150, GOLD2, 400, 'center', 'Bebas'); g.restore();
}
function trozoFuera(t) {
  if (!TROZO.visible) return;
  const vuela = 1 - pr(t, TL.sale + 0.9, 0.3);
  if (vuela > 0.01) { const p = proj(TROZO.position); if (p.ok) { g.save(); g.globalAlpha = vuela; g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, 34, 0, 7); g.stroke(); g.restore(); } }
  rotulo(win(t, TL.sale + 0.55, T.ninos - 0.1), TROZO.position, 200, -170, (x, y) => {
    const s = pop(t, TL.sale + 0.55); g.translate(x, y); g.scale(s, s);
    g.font = '400 60px Bebas'; const tw = g.measureText('FUERA').width, w = tw + 150; caja2D(0, 0, w, 90, GREEN2); txt('FUERA', -34, 22, 60, '#FFFFFF', 400, 'center', 'Bebas');
    g.beginPath(); g.arc(w / 2 - 46, 0, 29, 0, 7); g.fillStyle = GREEN2; g.fill(); check(w / 2 - 46, 1, 0.95, '#08120c'); }, 190, 890, 520, 1260);
}
function ninos(t) {
  const a = win(t, T.ninos - 0.3, T.lo - 0.08); if (a <= 0.01) return;
  const k = pop(t, T.ninos - 0.3, 0.4), nino = e2(pr(t, T.ninos + 0.05, 0.25)), baja = e2(pr(t, T.menos - 0.1, Math.max(0.35, T.fuerza + 0.25 - T.menos)));
  g.save(); g.globalAlpha = a; g.translate(540, 800); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k);
  rr(-400, -280, 800, 560, 34); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke();
  // la J: grande (adulto) → pequeña (niño)
  const sJ = mx(1, 0.55, baja);
  g.save(); g.translate(-150, 80); g.scale(sJ, sJ);
  const pts = []; for (let i = 0; i <= 30; i++) { const s = i / 30, x = 150 * sm(0, 0.45, s) - 75, y = -(260 * sm(0.3, 1, s) - 50 * (1 - sm(0, 0.3, s))) + 60; pts.push({ x, y }); }
  g.restore();
  const tp = pts.map(p => ({ x: -150 + p.x * sJ, y: 80 + p.y * sJ }));
  flecha(tp, GOLD2, 26 * sJ + 4, 48 * sJ + 8, 1);
  g.globalAlpha = a * (1 - nino); txt('ADULTO', -150, -205, 64, '#FFFFFF', 400, 'center', 'Bebas');
  g.globalAlpha = a * nino; txt('NIÑO', -150, -205, 72, GOLD2, 400, 'center', 'Bebas');
  g.globalAlpha = a;
  // el medidor de FUERZA (baja)
  const nv = mx(0.92, 0.42, baja), bx = 150, by0 = 200, bh = 380;
  rr(bx - 55, by0 - bh, 110, bh, 20); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.stroke();
  const hh = (bh - 16) * nv, gr = g.createLinearGradient(0, by0, 0, by0 - bh); gr.addColorStop(0, GREEN2); gr.addColorStop(0.55, GOLD2); gr.addColorStop(1, RED2);
  rr(bx - 47, by0 - 8 - hh, 94, hh, 14); g.fillStyle = gr; g.fill();
  txt('FUERZA', bx, by0 + 62, 54, '#FFFFFF', 400, 'center', 'Bebas');
  if (baja > 0.05) { g.globalAlpha = a * cl(baja * 2); flecha([{ x: bx + 105, y: by0 - bh + 40 }, { x: bx + 105, y: by0 - 120 }], RED2, 12, 26, 1); }
  g.restore();
}
// 7 · ¿LO SABÍAS? · COMENTA SÍ O NO
function comenta(t) {
  punchText(['¿LO', 'SABÍAS?'], ['SABÍAS?'], win(t, T.lo - 0.1, T.comenta - 0.08), TY, GOLD2, 104);
  const a = win(t, T.comenta - 0.1, T.apuntes - 0.12); if (a <= 0.01) return;
  punchText(['💬', 'COMENTA', 'SÍ', 'O', 'NO'], ['SÍ', 'NO'], a, TY, GOLD2, 100);
  [['SÍ', GREEN2, T.si, -170], ['NO', RED2, T.no, 170]].forEach(([lab, col, t0, dx]) => {
    const k = bk(pr(t, t0 - 0.06, 0.3)); if (k <= 0.01) return;
    const hl = 1 + 0.06 * Math.max(0, Math.sin((t - t0) * 7));
    g.save(); g.globalAlpha = a; g.translate(540 + dx, 1250); g.scale(k * hl, k * hl);
    rr(-125, -70, 250, 140, 70); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0A0C10'; g.stroke();
    txt(lab, 0, 38, 108, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
  });
}
// 8 · LA VENTA: el tocho de apuntes → ÉLITE BOMBEROS → la ficha del temario → 75 €/mes, todo desde el minuto 1, en PDF
function velo(t) {
  const a = e2(pr(t, T.apuntes - 0.15, 0.45)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; const sg = g.createLinearGradient(0, 0, 0, H2);
  sg.addColorStop(0, 'rgba(4,6,9,0.55)'); sg.addColorStop(0.45, 'rgba(4,6,9,0.74)'); sg.addColorStop(1, 'rgba(4,6,9,0.66)');
  g.fillStyle = sg; g.fillRect(0, 0, W2, H2); g.restore();
}
function tocho(t) {
  const a = win(t, T.apuntes - 0.1, T.temario + 0.35); if (a <= 0.01) return;
  const enc = e3(pr(t, T.temario - 0.12, 0.42));
  const crece = pr(t, T.apuntes - 0.1, Math.max(0.6, T.nunca + 0.4 - T.apuntes));
  const n = Math.round(mx(6, 120, Math.pow(crece, 1.4)));
  g.save(); g.globalAlpha = a * (1 - enc * 0.9);
  const base = 1430, hh = 9 * (1 - enc * 0.85);
  for (let i = 0; i < n; i++) {
    const y = base - i * hh, dx = Math.sin(i * 1.7) * 14 * (1 - enc), w = 560 - 40 * enc;
    if (y < 640) break;            // el tocho no sube hasta la placa
    rr(540 - w / 2 + dx, y - 7, w, 8, 2); g.fillStyle = i % 2 ? '#F2EFE7' : '#E4E0D6'; g.fill();
  }
  g.restore();
  punchText(['¿APUNTES', 'QUE', 'NO', 'TERMINAN', 'NUNCA?'], ['NUNCA?'], win(t, T.apuntes - 0.1, T.marca - 0.06), 560, RED2, 92);
}
function temario(t) {
  const a = win(t, T.temario - 0.12, T.por - 0.05); if (a <= 0.01) return;
  const s = 0.7 + 0.3 * bk(pr(t, T.temario - 0.12, 0.5));
  g.save(); g.globalAlpha = a; g.translate(540, 1185); g.rotate(-0.03); g.scale(s * 0.86, s * 0.86);
  const w = 660, h = 720;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · MANIOBRA DE HEIMLICH', -w / 2 + 32, -h / 2 + 62, 40, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 104, -h / 2 + 22, 78, 48, 8); g.fill(); txt('PDF', w / 2 - 65, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('¿CÓMO SE REALIZA?', -w / 2 + 36, -h / 2 + 168, 62, '#1E232A', 400, 'left', 'Bebas');
  const L = ['DETRÁS, RODEANDO LA CINTURA', 'PUÑO JUSTO ENCIMA DEL OMBLIGO', 'LA OTRA MANO, AGARRÁNDOLO', 'HACIA DENTRO Y HACIA ARRIBA (J)', 'HASTA QUE SALGA', 'EN NIÑOS, MENOS FUERZA'];
  { const by = -h / 2 + 200, bh = 470; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = 'rgba(255,200,61,0.32)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    L.forEach((s2, i) => txt(s2, 0, by + 66 + i * 72, 46, i === 1 || i === 3 ? '#7A4E00' : '#1E232A', 400, 'center', 'Bebas')); }
  g.restore();
}
function venta(t) {
  const a = pr(t, T.marca - 0.12, 0.35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.12, 0.55)));
  g.save(); g.translate(540, 538); g.scale(s, s);      // arriba, como mucho en y ≈ 439 (con el rebote): libre la franja 250–420
  g.font = '400 128px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 100, ph = 190;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 46, 128, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  [['RESUMIDO', 'resumido'], ['ORGANIZADO', 'organizado'], ['ACTUALIZADO', 'actualizado']].forEach(([lab, c], i) => {
    const k = bk(pr(t, T[c] - 0.06, 0.3)); if (k <= 0.01) return;
    g.save(); g.globalAlpha = a * cl(k); g.translate(540 + (i - 1) * 330, 700); g.scale(k, k); pastilla(0, 0, lab, '#F4F6F8', '#0A0C10', 58); g.restore();
  });
  const pa = pr(t, T.prueba - 0.06, 0.45);
  if (pa > 0) {
    const ps = bk(pa); g.globalAlpha = a * cl(pa * 2);
    g.save(); g.translate(540, 1000); g.scale(ps, ps);
    rr(-300, -86, 600, 172, 86); g.fillStyle = '#FF7A2F'; g.fill();
    txt('75 €/MES', 0, 40, 120, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
  const km = bk(pr(t, T.mes - 0.12, 0.35));
  if (km > 0.01) { g.save(); g.globalAlpha = a * cl(km); g.translate(540, 1185); g.scale(km, km);
    g.font = '400 76px Bebas'; const lt = 'TODO DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 110;
    rr(-w / 2, -62, w, 124, 30); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
    txt(lt, 0, 27, 76, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  const kp = bk(pr(t, T.mes + 0.22, 0.35));
  if (kp > 0.01) { g.save(); g.globalAlpha = a * cl(kp); g.translate(540, 1360); g.scale(kp, kp);
    rr(-120, -78, 240, 156, 20); g.fillStyle = '#D23A2A'; g.fill(); txt('PDF', 0, 34, 104, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    interrogante(t);
    punoCerrado(t);
    cintura(t);
    ombligo(t);
    laJ(t);
    esquema(t);
    trozoFuera(t);
    contador(t);
    ninos(t);
    // los rótulos grandes (abajo, en TY)
    punchText(['¿DÓNDE', 'VA', 'EL', 'PUÑO?'], ['PUÑO?'], win(t, -1, T.maniobra - 0.1), TY, GOLD2, 108);
    punchText(['MANIOBRA', 'DE', 'HEIMLICH'], ['HEIMLICH'], win(t, T.maniobra - 0.1, T.puno2 - 0.12), TY, CYAN2, 104);
    apoyo(['COMPRESIONES ABDOMINALES', 'ASFIXIA POR UN CUERPO EXTRAÑO'], win(t, T.heimlich - 0.05, T.puno2 - 0.12), TY + 170, 46);
    punchText(['ENCIMA', 'DEL', 'OMBLIGO'], ['ENCIMA'], win(t, T.encima - 0.1, T.otra - 0.1), TY, GOLD2, 104);
    apoyo(['ENTRE ESTERNÓN Y ABDOMEN'], win(t, T.ombligo - 0.1, T.otra - 0.1), TY + 150, 48);
    punchText(['LA', 'OTRA', 'MANO,', 'AGARRÁNDOLO'], ['AGARRÁNDOLO'], win(t, T.otra - 0.1, T.hacia1 - 0.1), TY, GOLD2, 100);
    punchText(['HACIA', 'DENTRO', 'Y', 'HACIA', 'ARRIBA'], t < T.arriba - 0.08 ? ['DENTRO'] : ['DENTRO', 'ARRIBA'], win(t, T.hacia1 - 0.1, T.fuerte - 0.1), TY, GOLD2, 100);
    punchText(['FUERTE', 'Y', 'RÁPIDO'], ['FUERTE', 'RÁPIDO'], win(t, T.fuerte - 0.1, T.como - 0.1), TY, RED2, 108);
    punchText(['COMO', 'UNA', 'J'], ['J'], win(t, T.como - 0.1, T.comprime - 0.15), TY, GOLD2, 110);
    punchText(['COMPRIME', 'LOS', 'PULMONES'], ['PULMONES'], win(t, T.comprime - 0.15, T.aire - 0.1), TY, PINK2, 104);
    punchText(['EL', 'AIRE', 'LO', 'EXPULSA'], ['AIRE', 'EXPULSA'], win(t, T.aire - 0.1, T.hasta - 0.1), TY, CYAN2, 104);
    punchText(['HASTA', 'QUE', 'SALGA', '✓'], ['SALGA', '✓'], win(t, T.hasta - 0.1, T.ninos - 0.3), TY, GREEN2, 104);
    apoyo(['O PIERDA LA CONCIENCIA'], win(t, T.pierda - 0.25, T.ninos - 0.3), TY + 150, 52);
    punchText(['EN', 'NIÑOS:', 'MENOS', 'FUERZA'], ['MENOS', 'FUERZA'], win(t, T.ninos - 0.3, T.lo - 0.1), TY, GOLD2, 104);
    comenta(t);
    velo(t);
    tocho(t);
    temario(t);
    venta(t);
  }
  if (window.DBG_MARK && PTS) {     // pruebas: los puntos de la pose
    for (const [k, c] of [['puno', '#f00'], ['manoL', '#0f0'], ['ombligo', '#0ff'], ['sobreOmbligo', '#ff0'], ['munecaR', '#f0f'], ['munecaL', '#00f'], ['cabezaB', '#fff'], ['cabezaV', '#000']]) {
      const p = proj(PTS[k]); g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, estado, CFG, get H() { return H; }, get T() { return T; }, get TL() { return TL; }, get E() { return E; }, get PTS() { return PTS; }, get EST() { return EST; }, KEYS: () => KEYS, V };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'heimlich: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
