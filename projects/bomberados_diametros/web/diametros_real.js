// «¿Qué manguera subes?» — DIÁMETROS (Adrián, ficha «MARTES 22» en Notion): 25 · 38 · 45 · 70 mm y la venta del temario
// Élite (75 €). Exterior y de día: una calle de pisos; humo negro sale por la balconera de un 2.º piso. La autobomba, un
// hidrante, el cordón y unos pocos curiosos (vivos). LOS BOMBEROS NUNCA ESTÁN QUIETOS:
//   B4 (punta de la de 38, con ERA) corre con la lanza hasta el portal, espera de rodillas el agua y entra;
//   B1 (con ERA) corre con él, vuelve a la autobomba, saca la de 25 de la devanadera y corre con ella (ligera), la deja
//      («menos agua») y se pone detrás de B4: entran los dos con la de 38;
//   B2 coge la lanza de la de 45 y la arrastra al hombro, inclinado y despacio, por la calzada;
//   B3 corre con la punta de la de 70 desde la toma de la autobomba hasta el hidrante, la acopla y abre (alimentación).
//  1 · ALARMA: «¡FUEGO EN UN PISO!», «¿QUÉ MANGUERA SUBES?» y las 4 bocas a escala (A 25 · B 38 · C 45 · D 70 mm);
//      «💬 COMENTA TU LETRA» y «RESPUESTA AL FINAL»;
//  2 · la de 70 enorme en primer plano: «LA MÁS GRANDE NO SIEMPRE ES LA MEJOR»;
//  3 a 5 · cada manguera con lo que pone la ficha (sin números de caudal);
//  6 · «B · 38 mm ✓», «EQUILIBRIO: MANEJO, PESO Y CAUDAL», «LÍNEAS DE ATAQUE»;
//  7 · la tabla de la ficha con la de 38 resaltada y «DEPENDE DE LA INTERVENCIÓN»;
//  8 · el móvil ENTERO: apuntes, el temario Élite se descarga y se abre DENTRO de la pantalla; placa ÉLITE BOMBEROS,
//      «ELABORADO POR BOMBEROS» y 75 €.
// Reglas de Javi: sin cortes; UNA cámara que no para (Hermite, camara.js); el móvil entero y no muy cerca; lo que cambia,
// cambia dentro de la pantalla. Cámara a ≥ 2,5 m de las personas. Nada atraviesa nada. Sin desenfoque, estelas ni brillos.
// TODO es función pura de t (cada máquina empieza en un fotograma distinto).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { construirCalle, cordon, hP, SY, BALC, yPiso } from './calle.js';
import { Manguera, racor, orientaRacor, GB, makeLanza, makeDevanadera, panelBombeo, BOCA, TOMA, makeHidrante, makeLlave, KR } from './equipo.js';
import { makeHumo } from './humo.js';
import { Ruta, correr, andar, vivo, mezcla, local, angMix } from './mov.js';
import { keysCamara } from './camara.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil y el velo van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros): fachada en z = 0, portal en x = 0
const ABP = V(-11.0, 0, 5.3);                     // la autobomba (girada 180°: la trasera, con el panel, mira a +x)
const HID = V(1.6, SY, 14.6);                     // el hidrante de columna (en la otra acera)
const VENT = V(BALC.x, yPiso(BALC.f) + 1.2, 0.2); // la balconera del 2.º que echa humo
const gP = (x, z) => hP(x, z);
let E, AB, CALLE, HUMO, DEV, HIDR, LLAVE, PH, VELO, TAPA;
let B1, B2, B3, B4;
const CUR = [], MG = {}, LZ = {}, RC = {}, W = {};
let AZUL = [], LUZAZUL = null;

// ------------------------------------------------------------------ las personas
async function personas() {
  await R.cargarCuerpos();
  B4 = R.bombero({ cuerpo: 'hombre_alto', era: true, casco: 0xd9d6cf });            // punta de la de 38
  B1 = R.bombero({ cuerpo: 'hombre', era: true });                                   // la de 25 y segundo de la de 38
  B2 = R.bombero({ cuerpo: 'hombre_ancho', visera: false });                         // la de 45
  B3 = R.bombero({ cuerpo: 'hombre', visera: false, casco: 0xd9d6cf });              // la de 70 y el hidrante
  for (const P of [B1, B2, B3, B4]) { scene.add(P.G); P.posar('depie'); }
  // curiosos: cuatro vecinos junto a la panadería, a la izquierda del portal, detrás de un cordón y de cara a la calle (se les
  // ven las caras): miran a los que llegan corriendo, al humo, al de la de 25 cuando pasa por delante… (animCur, mirarCur)
  cordon(scene, [V(-4.45, SY, 1.85), V(-3.3, SY, 1.85), V(-2.15, SY, 1.85)]);
  const C = [
    // x, z, pose, semilla, opciones del kit, hacia dónde mira el cuerpo (punto de la calle)
    [-2.3, 1.05, 'movil', 31, { cuerpo: 'mujer', pelo_largo: true }, [-3.6, 7.0]],
    [-2.85, 1.5, 'señalando', 42, { arriba: 0x8a2f2a }, [1.0, 6.0]],
    [-3.3, 0.95, 'manos_boca', 64, { cuerpo: 'mujer' }, [-0.6, 7.0]],
    [-3.8, 1.4, 'brazos_cruzados', 53, { abrigo: true }, [-3.0, 8.0]],
  ];
  C.forEach(([x, z, pose, seed, o, f], i) => {
    const P = R.curioso({ seed, ...o }); P.G.position.set(x, gP(x, z), z); scene.add(P.G);
    P.G.rotation.y = Math.atan2(f[0] - x, f[1] - z);
    P.G.updateMatrixWorld(true);
    const opc = {};
    if (pose === 'señalando') { const d = local(P, VENT).sub(V(0, 1.45, 0)).normalize(); opc.hacia = d; }
    P.vida = { pose, opc, sem: 1.3 + i * 0.77, x, z, yaw: P.G.rotation.y, seed, i };
    CUR.push(P);
  });
}

// ------------------------------------------------------------------ las mangueras, las lanzas y los racores
const COLM = { 25: 0xb5170f, 38: 0xd9a21b, 45: 0xc2381c, 70: 0xf2f1ec };
function equipo() {
  const tela = c => R.pbr('tela_traje', { color: c, rough: 0.8, rep: [1, 1], normal: 0.6, sinColor: true });
  const goma = new THREE.MeshPhysicalMaterial({ color: COLM[25], roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  MG[25] = new Manguera(goma, 25, { semi: true, NS: 200, nombre: 'm25' });
  MG[38] = new Manguera(tela(COLM[38]), 38, { NS: 220, nombre: 'm38' });
  MG[45] = new Manguera(tela(COLM[45]), 45, { NS: 220, nombre: 'm45' });
  MG[70] = new Manguera(tela(COLM[70]), 70, { NS: 240, nombre: 'm70' });
  for (const d of [25, 38, 45, 70]) { scene.add(MG[d].mesh); RC['i' + d] = racor(d); RC['f' + d] = racor(d); scene.add(RC['i' + d], RC['f' + d]); }
  LZ[25] = makeLanza(0.78); LZ[38] = makeLanza(0.92); LZ[45] = makeLanza(1.0);
  for (const d of [25, 38, 45]) scene.add(LZ[d]);
  // la devanadera de la de 25 (detrás, encima del panel), con sus brazos hasta la carrocería
  DEV = makeDevanadera(goma);
  DEV.G.position.set(-4.72, 2.48, 0); AB.add(DEV.G);
  { const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 });
    for (const z of [-0.44, 0.44]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.03), alu); b.position.set(0.25, 0, z); b.castShadow = true; DEV.G.add(b); } }
  AB.updateMatrixWorld(true);
  W.rod = AB.localToWorld(V(-4.72 - 0.2, 2.48 - 0.47, 0));        // el rodillo por donde sale la de 25
  W.boca = BOCA.map(b => AB.localToWorld(b.clone()));            // [0]: lado de la calzada (la de 45) · [1]: lado de la acera (la de 38)
  W.toma = AB.localToWorld(TOMA.clone());                         // la toma de alimentación (la de 70)
  // el hidrante y su llave en cruz (ya puesta en la tuerca)
  HIDR = makeHidrante(); HIDR.G.position.copy(HID); scene.add(HIDR.G); HIDR.G.updateMatrixWorld(true);
  W.salida = HIDR.G.localToWorld(HIDR.salida.cara.clone());
  W.tuerca = HIDR.G.localToWorld(V(0, 0.985, 0));
  LLAVE = makeLlave(); LLAVE.position.copy(W.tuerca); scene.add(LLAVE);
  TAPA = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.6, metalness: 0.5 }));
  TAPA.castShadow = true; scene.add(TAPA);
}

// ------------------------------------------------------------------ el móvil (el de bomberados_ph, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(s, 6), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
  return { group: G, tex, x };
}
function texCielo() {
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 46, sombraRes: 4096 });
  const quiero = Math.atan2(0.55, 0.83), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;    // el sol por delante de la fachada, algo a la derecha
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(-1, 0, 7));
  scene.fog = new THREE.FogExp2(0xc9d1d8, 0.0042);
  scene.background = texCielo();
  CALLE = await construirCalle(scene, renderer);
  AB = R.autobomba({ luces: true }); AB.position.copy(ABP); AB.rotation.y = Math.PI; scene.add(AB);
  panelBombeo(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 16, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  equipo();
  await personas();
  HUMO = makeHumo({ scene, hueco: { x: BALC.x, y0: yPiso(BALC.f) + 0.02, y1: yPiso(BALC.f) + BALC.h, w: BALC.w, z: 0 }, sol: E.dir, n: 64, vida: 6.5, viento: V(0.3, 0, 0.12) });
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos (todo colgado de las cues)
let T = {}, TL = {}, KEYS = [], HELP = {}, LIN = null;
const RT = {};
const nrm = w => w.toLowerCase().normalize('NFC').replace(/[^0-9a-záéíóúñü]/g, '');
// la hora de una palabra de la voz (línea l, k-ésima vez que sale); si no está, def
function wt(l, w, k = 1, def = 0) { if (!LIN || !LIN[l - 1]) return def; let c = 0; for (const x of LIN[l - 1].words) if (nrm(x.w) === nrm(w) && ++c === k) return x.start - 0.03; return def; }
function setupTimes() {
  T = { ...CUE, end: END };
  TL.b1run = T.d25 - 0.45;                                       // B1 sale corriendo con la de 25
  TL.b1put = T.menos + 0.25;                                     // … y la deja en el suelo al oír «menos agua»
  TL.b1walk = TL.b1put + 0.55;                                   // va con B4
  TL.b2drag = (T.menos + T.d45) / 2 - 0.4;                       // B2 empieza a arrastrar la de 45 (antes, de rodillas con la lanza)
  TL.b2fin = T.alimentacion - 0.4;
  TL.b3d = T.ojo - 8.0;                                          // B3 corre con la de 70 ANTES de empezar y la acopla al hidrante
  TL.b3sen = T.ojo - 0.95;                                       // B3 levanta el brazo: «listo en el hidrante»
  TL.gira = TL.b3sen + 1.05;                                     // B3 gira la llave (a golpes de 90°, hasta la línea 5)
  TL.abre = TL.gira + 0.45;                                      // el hidrante abre: la de 70 se hincha, enorme, hacia la autobomba
  TL.b3atras = T.alimentacion + 0.5;
  TL.c38 = T.d38 - 1.1;                                          // la de 38 se carga
  TL.b4up = T.d38 - 0.65; TL.b4av = T.d38 + 0.05;                // B4 se levanta y avanza
  TL.b1av = TL.b4av + 1.25;
  TL.c45 = TL.b2fin + 0.6;
  TL.ph0 = T.dominarlo - 0.3;                                    // el móvil sube
  TL.dl = T.temario - 0.05; TL.dl1 = T.elite + 0.45; TL.pdf = TL.dl1 + 0.2;
  TL.placa = T.elaborado - 0.35;
  // recorridos (los pies no patinan: la fase del paso sale de la distancia)
  RT.B4 = new Ruta([
    { t0: -0.5, t1: 2.3, pts: [[-5.9, 3.8], [-4.6, 3.25], [-3.3, 2.75], [-2.3, 2.35], [-1.5, 2.1]], acel: [0.3, 0.32], mira: [0.0, -0.2], zancada: 1.8 },
    { t0: TL.b4av, t1: T.ataque + 0.9, pts: [[-1.5, 2.1], [-0.9, 1.3], [-0.35, 0.55], [0.0, -0.3], [0.05, -1.6], [0.05, -3.2]], acel: [0.15, 0.25], zancada: 1.15 },
  ]);
  RT.B1 = new Ruta([
    { t0: -0.4, t1: 2.4, pts: [[-5.4, 4.35], [-4.2, 3.8], [-2.9, 3.25], [-1.7, 2.85], [-0.9, 2.6]], acel: [0.3, 0.32], mira: [0.1, 0.4], zancada: 1.8 },
    { t0: 3.0, t1: 5.6, pts: [[-0.9, 2.6], [-2.3, 3.4], [-3.9, 4.25], [-5.1, 5.0], [-5.55, 5.45]], acel: [0.25, 0.3], mira: [-6.3, 5.3], zancada: 1.9 },
    { t0: 6.5, t1: TL.b1run - 0.15, pts: [[-5.55, 5.45], [-5.25, 5.33], [-4.95, 5.2]], acel: [0.35, 0.35], atras: true, zancada: 0.95 },
    { t0: TL.b1run, t1: TL.b1run + 2.6, pts: [[-4.95, 5.2], [-3.6, 4.6], [-2.2, 3.75], [-0.8, 2.9], [0.4, 2.1], [1.3, 1.25]], acel: [0.2, 0.25], mira: [0.3, 0.0], zancada: 2.1 },
    { t0: TL.b1walk, t1: TL.b1walk + 2.5, pts: [[1.3, 1.25], [0.85, 1.75], [0.1, 2.35], [-0.9, 2.75], [-1.9, 2.95]], acel: [0.3, 0.3], mira: [-0.4, -0.3], zancada: 1.3 },
    { t0: TL.b1av, t1: TL.b1av + 5.6, pts: [[-1.9, 2.95], [-1.45, 2.15], [-0.9, 1.4], [-0.4, 0.65], [-0.05, -0.15], [0.0, -1.0], [0.0, -1.9]], acel: [0.2, 0.3], zancada: 1.15 },
  ]);
  RT.B2 = new Ruta([
    { t0: -0.6, t1: 2.6, pts: [[-11.5, 7.3], [-9.0, 7.28], [-7.2, 7.3], [-5.6, 7.36], [-4.25, 7.3]], acel: [0.15, 0.3], mira: [0.0, 7.1], zancada: 1.9 },
    { t0: TL.b2drag, t1: TL.b2fin, pts: [[-4.25, 7.3], [-2.6, 7.08], [-1.0, 6.97], [0.4, 6.9]], acel: [0.1, 0.14], mira: [0.4, 0.0], zancada: 1.0 },
  ]);
  RT.B3 = new Ruta([
    { t0: -3.2 + TL.b3d, t1: 2.2 + TL.b3d, pts: [[-12.2, 7.6], [-8.0, 9.4], [-4.0, 11.2], [-0.5, 12.6], [1.0, 13.3], [1.8, 13.75], [2.05, 14.0]], acel: [0.12, 0.2], mira: [1.6, 14.3], zancada: 2.0 },
    { t0: 6.2 + TL.b3d, t1: 7.0 + TL.b3d, pts: [[2.05, 14.0], [2.07, 14.2], [2.06, 14.39]], acel: [0.4, 0.4], mira: [1.6, 14.6], zancada: 1.0 },
    { t0: TL.b3atras, t1: TL.b3atras + 1.0, pts: [[2.06, 14.39], [2.35, 14.3], [2.65, 14.15]], acel: [0.4, 0.4], atras: true, mira: [1.6, 14.6], zancada: 1.0 },
  ]);
  HELP = { V, T, TL };
  KEYS = keysCamara(T, V);
}
// el estado de una ruta con la opción «atras» (camina de espaldas: mira al revés)
function estado(ruta, t) {
  const e = ruta.en(t), tr = ruta.T[Math.max(0, e.i)];
  e.atras = e.mov && !!tr.atras; e.zancada = tr.zancada || 1.4;
  return e;
}
function situa(P, e) { P.G.position.set(e.x, gP(e.x, e.z), e.z); P.G.rotation.y = e.yaw; P.G.updateMatrixWorld(true); }
// el camino recorrido (para tender la manguera): puntos [x, z] entre d0 y d1, a «off» m a su derecha
function rastro(ruta, d0, d1, paso = 0.4, off = 0) {
  const out = []; if (d1 <= d0 + 0.05) return out;
  const n = Math.max(1, Math.ceil((d1 - d0) / paso));
  for (let i = 0; i <= n; i++) {
    const d = d0 + (d1 - d0) * i / n, p = ruta.pos(d);
    if (off) { const q = ruta.pos(Math.min(ruta.L, d + 0.2)), r = ruta.pos(Math.max(0, d - 0.2)); let dx = q[0] - r[0], dz = q[1] - r[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; p[0] += -dz * off; p[1] += dx * off; }
    out.push(p);
  }
  return out;
}

// ------------------------------------------------------------------ poses con lanza: la mano derecha en la empuñadura, la izquierda delante
const H0 = 1.79;
const esc = (P, v) => v.clone().multiplyScalar(P.info.H / H0);
const LZP = {                                       // cola y punta de la lanza en el cuerpo (de pie / agachado al avanzar / de rodillas)
  pie: [V(-0.075, 1.03, 0.30), V(-0.045, 1.13, 0.72)],
  avanza: [V(-0.07, 0.95, 0.33), V(-0.04, 0.99, 0.76)],
  rodilla: [V(-0.09, 0.64, 0.30), V(-0.05, 0.6, 0.73)],
  cadera: [V(-0.2, 0.96, 0.08), V(-0.19, 1.0, 0.47)],          // la de 25, en la mano derecha junto a la cadera
  pecho: [V(-0.06, 1.18, 0.26), V(-0.03, 1.26, 0.66)],
};
const lzMix = (P, a, b, k) => [esc(P, LZP[a][0]).lerp(esc(P, LZP[b][0]), k), esc(P, LZP[a][1]).lerp(esc(P, LZP[b][1]), k)];
function colocaLanza(lz, a, b) { const d = b.clone().sub(a).normalize(); lz.position.copy(a).lerp(b, 0.5); lz.quaternion.setFromUnitVectors(V(0, 0, 1), d); lz.updateMatrixWorld(true); }
// las manos en la lanza (A cola, B punta, en el cuerpo) y la lanza en el mundo; una = solo la derecha
function agarra(P, lz, A, B, una = false) {
  P.ik('R', A.clone().lerp(B, 0.2).add(V(0, -0.05, 0))); P.puño('R', 0.8);
  if (!una) { P.ik('L', A.clone().lerp(B, 0.62).add(V(0.03, -0.035, 0))); P.puño('L', 0.75); }
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
  colocaLanza(lz, P.mesh.localToWorld(A.clone()), P.mesh.localToWorld(B.clone()));
}
const cola = lz => lz.localToWorld(lz.userData.cola.clone());
const eje = lz => V(0, 0, 1).applyQuaternion(lz.quaternion);
// de pie/corriendo según la velocidad (0 parado … 1 corriendo)
function piernas(P, e, o = {}) {
  const k = cl(e.vel / (o.vk ?? 1.3)), fase = e.d / e.zancada * (e.atras ? -1 : 1);
  if (o.andar) return mezcla(P, () => P.posar('depie', { cabeza: o.cabeza }), () => andar(P, fase, o), cl(e.vel / 0.35));
  return mezcla(P, () => P.posar('depie', { cabeza: o.cabeza }), () => correr(P, fase, { amp: cl(e.vel / 3.0, 0.5, 1), brazos: o.brazos ?? 'L R', inclina: o.inclina, cabeza: o.cabeza }), k);
}
const resp = (t, s) => Math.sin(t * TAU / (3.4 + s * 0.3) + s);       // respiración
const mira = (t, s, a = 0.25) => a * Math.sin(t * 0.37 + s * 2.1) + 0.4 * a * Math.sin(t * 1.07 + s);

// B4 · punta de la de 38: corre con la lanza al portal, espera de rodillas el agua, se levanta y entra
function animB4(t) {
  const P = B4, e = estado(RT.B4, t); situa(P, e);
  const kr = sm(2.15, 2.95, t), ku = sm(TL.b4up, TL.b4up + 0.6, t);
  let A, B;
  if (t < TL.b4up) {
    const yaw = 0.22 * Math.sin(t * 0.31 + 1.0) - 0.35 * sm(9.6, 10.4, t) * (1 - sm(13.2, 14.0, t)) + 0.3 * sm(16.2, 16.8, t) * (1 - sm(18.0, 18.6, t));
    mezcla(P, () => piernas(P, e, { brazos: '', inclina: 0.1 }), () => { P.posar('rodilla', { inclina: 0.16 + 0.015 * resp(t, 1), cabeza: [yaw, 0.05] }); }, kr);
    [A, B] = lzMix(P, 'pie', 'rodilla', kr);
  } else if (t < TL.b4av + 0.4) {
    mezcla(P, () => P.posar('rodilla', { inclina: 0.16, cabeza: [0, 0.05] }), () => andar(P, e.d / e.zancada, { rodilla: 0.25, inclina: 0.14, braceo: 0 }), ku);
    [A, B] = lzMix(P, 'rodilla', 'avanza', ku);
  } else {
    mezcla(P, () => P.posar('depie', { cabeza: [0, 0.05] }), () => andar(P, e.d / e.zancada, { rodilla: 0.25, inclina: 0.14, braceo: 0, cabeza: [0, 0.05] }), cl(e.vel / 0.3));
    [A, B] = lzMix(P, 'avanza', 'avanza', 0);
  }
  agarra(P, LZ[38], A, B);
}
// B1 · corre con B4, vuelve a la devanadera, corre con la de 25, la deja, se pone con B4 y entra detrás
function animB1(t) {
  const P = B1, e = estado(RT.B1, t); situa(P, e);
  const lz = LZ[25];
  if (t < 5.75) {                                                      // carreras sin nada en las manos; la lanza, colgada del rodillo
    piernas(P, e, { cabeza: [0.1 * Math.sin(t * 0.8), 0] });
    colocaLanza(lz, ...lanzaColgada());
    return;
  }
  if (t < TL.b1run) {                                                  // en la devanadera: coge la lanza y tira (de espaldas)
    const kg = sm(5.75, 6.35, t);
    piernas(P, e, { andar: true, braceo: 0, cabeza: [0, -0.1 * (1 - kg)] });
    const [A, B] = lzMix(P, 'pecho', 'pecho', 0);
    if (kg < 1) {                                                      // las manos suben hasta la lanza colgada
      const lzW = lanzaColgada(), a = local(P, lzW[0]), b = local(P, lzW[1]);
      P.ik('R', a.clone().lerp(A, kg)); P.ik('L', a.clone().lerp(b, 0.6).lerp(A.clone().lerp(B, 0.62), kg)); P.puño('R', 0.4 + 0.4 * kg); P.puño('L', 0.4 + 0.35 * kg);
      P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
      if (kg <= 0.02) colocaLanza(lz, lzW[0], lzW[1]);
      else colocaLanza(lz, lzW[0].clone().lerp(P.mesh.localToWorld(A.clone()), kg), lzW[1].clone().lerp(P.mesh.localToWorld(B.clone()), kg));
    } else agarra(P, lz, A, B);
    return;
  }
  if (t < TL.b1put - 0.75) {                                           // corre con ella, sin esfuerzo (la derecha con la lanza, la izquierda bracea)
    piernas(P, e, { brazos: 'L', inclina: 0.12 });
    const [A, B] = lzMix(P, 'cadera', 'cadera', 0);
    agarra(P, lz, A, B, true);
    return;
  }
  if (t < TL.b1walk) {                                                 // se agacha y la deja en el suelo apuntando al portal
    const kd = sm(TL.b1put - 0.75, TL.b1put - 0.2, t), ks = sm(TL.b1put + 0.05, TL.b1walk, t);
    mezcla(P, () => P.posar('depie', { cabeza: [0, 0.1] }), () => P.posar('agachado', { inclina: 0.5 }), kd * (1 - ks));
    const [A, B] = lzMix(P, 'cadera', 'pie', sm(TL.b1put - 0.9, TL.b1put - 0.55, t));
    const sueloA = V(-0.12, 0.05, 0.42), sueloB = V(-0.08, 0.05, 0.84);
    const kl = sm(TL.b1put - 0.45, TL.b1put - 0.1, t);
    const a = A.clone().lerp(sueloA, kl), b = B.clone().lerp(sueloB, kl);
    if (t < TL.b1put) agarra(P, lz, a, b);
    else colocaLanza(lz, ...lanzaSuelo25());
    return;
  }
  colocaLanza(lz, ...lanzaSuelo25());
  if (t < TL.b1walk + 2.5) { piernas(P, e, { andar: true, cabeza: [0, 0.05] }); return; }
  if (t < TL.b1av) {                                                   // de rodillas junto a B4, esperando
    const kk = sm(TL.b1walk + 2.4, TL.b1walk + 3.0, t);
    mezcla(P, () => P.posar('depie', { cabeza: [0, 0.05] }), () => P.posar('rodilla', { inclina: 0.2 + 0.015 * resp(t, 2), cabeza: [mira(t, 3, 0.3), 0.1] }), kk);
    return;
  }
  // detrás de B4, con la manguera en las manos a la altura de la cadera
  const ku = sm(TL.b1av - 0.5, TL.b1av + 0.3, t);
  mezcla(P, () => P.posar('rodilla', { inclina: 0.2, cabeza: [0, 0.1] }), () => andar(P, e.d / e.zancada, { rodilla: 0.22, inclina: 0.12, braceo: 0 }), ku);
  P.ik('R', esc(P, V(-0.16, 0.92, 0.12))); P.puño('R', 0.85); P.ik('L', esc(P, V(-0.06, 0.95, 0.36))); P.puño('L', 0.85);
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
}
// la lanza de 25 colgada del rodillo (antes de cogerla) y en el suelo (después de dejarla)
function lanzaColgada() { const a = W.rod.clone().add(V(0.09, -0.62, 0)); return [a, a.clone().add(V(0.02, -0.36, 0))]; }
function lanzaSuelo25() {
  const e = RT.B1.en(TL.b1put), f = V(Math.sin(e.yaw), 0, Math.cos(e.yaw)), l = V(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
  const a = V(e.x, 0, e.z).addScaledVector(f, 0.42).addScaledVector(l, -0.12); a.y = gP(a.x, a.z) + 0.05;
  const b = a.clone().addScaledVector(f, 0.4); b.y = gP(b.x, b.z) + 0.05;
  return [a, b];
}
// B2 · la de 45: coge la lanza del suelo, se la echa al hombro y la arrastra, inclinado y despacio
const LZ45 = { a: V(-3.85, 0, 6.98), b: V(-3.45, 0, 6.98) };
function animB2(t) {
  const P = B2, e = estado(RT.B2, t); situa(P, e);
  const lz = LZ[45], t1 = TL.b2drag - 1.7;
  const la = LZ45.a.clone(), lb = LZ45.b.clone(); la.y = gP(la.x, la.z) + 0.05; lb.y = gP(lb.x, lb.z) + 0.05;
  if (t < 2.55) { piernas(P, e, { cabeza: [0, 0.1] }); colocaLanza(lz, la, lb); return; }
  if (t < t1) {
    // de rodillas: coge la lanza del suelo y la revisa (abre y cierra la palanca), mira al portal; vivo
    const kr = sm(2.55, 3.25, t), kg = sm(3.05, 3.6, t);
    mezcla(P, () => P.posar('depie', { cabeza: [0, 0.35] }), () => P.posar('rodilla', { inclina: 0.2 + 0.015 * resp(t, 5), cabeza: [mira(t, 5, 0.35) - 0.25, 0.08] }), kr);
    const [A, B] = lzMix(P, 'rodilla', 'rodilla', 0);
    if (kg <= 0) { colocaLanza(lz, la, lb); P.ik('R', local(P, la).add(V(0, 0.08, 0)).lerp(esc(P, V(-0.2, 0.55, 0.35)), 1 - sm(2.7, 3.05, t))); P.puño('R', 0.5); return; }
    if (kg < 1) { P.ik('R', A.clone().lerp(B, 0.2).add(V(0, -0.05, 0)).lerp(local(P, la), 1 - kg)); P.puño('R', 0.8); P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
      colocaLanza(lz, la.lerp(P.mesh.localToWorld(A.clone()), kg), lb.lerp(P.mesh.localToWorld(B.clone()), kg)); return; }
    agarra(P, lz, A, B);
    return;
  }
  if (t < TL.b2drag) {
    // se levanta y se echa la manguera al hombro (la lanza le cuelga delante)
    const ku = sm(t1, t1 + 0.7, t), kh = sm(t1 + 0.45, t1 + 1.45, t);
    mezcla(P, () => P.posar('rodilla', { inclina: 0.2, cabeza: [-0.25, 0.08] }), () => P.posar('depie', { cabeza: [0, 0.1] }), ku);
    if (kh > 0) P.girar('spine05', 0.26 * kh, 0, 0);
    const F = torso(P), [A0, B0] = lzMix(P, 'rodilla', 'pie', ku), [A, B] = hombro45(F);
    if (kh < 0.5) { agarra(P, lz, A0.lerp(A, kh), B0.lerp(B, kh)); return; }
    colocaLanza(lz, P.mesh.localToWorld(A0.lerp(A, kh)), P.mesh.localToWorld(B0.lerp(B, kh)));
    manos45(P, F);
    return;
  }
  if (t < TL.b2fin) {
    andar(P, e.d / e.zancada, { paso: 0.8, rodilla: 0.12, inclina: 0.3, braceo: 0, cabeza: [0, -0.2] });
    P.girar('spine03', 0.04 * resp(t, 4), 0, 0);
    const F = torso(P), [A, B] = hombro45(F); colocaLanza(lz, P.mesh.localToWorld(A.clone()), P.mesh.localToWorld(B.clone()));
    manos45(P, F);
    return;
  }
  // de rodillas al final, con la lanza hacia la fachada (línea de protección), vivo
  const kk = sm(TL.b2fin - 0.1, TL.b2fin + 0.7, t);
  if (kk < 1) {
    mezcla(P, () => andar(P, e.d / e.zancada, { paso: 0.8, rodilla: 0.12, inclina: 0.3, braceo: 0 }), () => P.posar('rodilla', { inclina: 0.18, cabeza: [0, -0.15] }), kk);
    const F = torso(P), [A0, B0] = hombro45(F), [A1, B1] = lzMix(P, 'rodilla', 'rodilla', 0);
    agarra(P, lz, A0.lerp(A1, kk), B0.lerp(B1, kk));
    return;
  }
  P.posar('rodilla', { inclina: 0.18 + 0.015 * resp(t, 5), cabeza: [mira(t, 5, 0.2), -0.15] });
  const [A1, B1] = lzMix(P, 'rodilla', 'rodilla', 0); agarra(P, lz, A1, B1);
}
// el marco del torso (espacio del cuerpo): el hombro derecho, «arriba» (de la pelvis al cuello) y «delante»
function torso(P) {
  P.G.updateMatrixWorld(true);
  const sh = local(P, P.mundo('upperarm01.R')), nk = local(P, P.mundo('neck01')), pv = local(P, P.mundo('spine05'));
  const up = nk.clone().sub(pv).normalize(), fw = V(1, 0, 0).cross(up).normalize(), x = V(1, 0, 0);
  return { sh, up, fw, x, p: (a, b, c) => sh.clone().addScaledVector(x, a).addScaledVector(up, b).addScaledVector(fw, c) };
}
// la lanza de 45 colgando delante del pecho, por el hombro derecho; las manos en la manguera, delante del hombro
const hombro45 = F => [F.p(0.06, -0.26, 0.3), F.p(0.08, -0.6, 0.36)];
function manos45(P, F) {
  P.ik('R', F.p(0.03, -0.16, 0.27)); P.puño('R', 0.85); P.ik('L', F.p(0.12, -0.22, 0.3)); P.puño('L', 0.85);
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
}
// B3 · la de 70: corre con la punta hasta el hidrante, quita la tapa, acopla, va a la llave, avisa y abre
const KEYR = 0.25, KEYH = 0.33;
function animB3(t) {
  const P = B3, e = estado(RT.B3, t), u = t - TL.b3d; situa(P, e);
  if (u < 2.2) { piernas(P, e, { brazos: 'L', inclina: 0.14 }); manoPunta70(P); return; }
  if (u < 6.2) {
    const kd = sm(2.05, 2.6, u) * (1 - sm(5.4, 6.15, u));
    P.posar('agachado', { inclina: 0.5 + 0.02 * resp(t, 6), cabeza: [0, 0.3] });
    if (kd < 1) mezcla(P, () => P.posar('depie', { cabeza: [0, 0.3] }), () => P.posar('agachado', { inclina: 0.5, cabeza: [0, 0.3] }), kd);
    const s = W.salida;
    if (u < 3.6) {                                                    // la derecha quita la tapa; la izquierda sujeta la punta
      const kc = sm(2.7, 3.0, u), kt = sm(3.0, 3.5, u);
      P.ik('R', local(P, tapaPos(t)).add(V(0, 0, -0.03))); P.puño('R', 0.5 + 0.3 * kc);
      void kt; P.ik('L', local(P, punta70(t).p)); P.puño('L', 0.85);
    } else {                                                          // las dos manos llevan el racor a la salida y lo giran
      const p = punta70(t).p, gi = u > 4.6 && u < 5.4 ? 0.05 * Math.sin((u - 4.6) * 14) : 0;
      P.ik('R', local(P, p).add(V(-0.05, 0.02 + gi, 0))); P.puño('R', 0.85); P.ik('L', local(P, p).add(V(0.05, -0.02 - gi, 0.02))); P.puño('L', 0.85);
    }
    P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
    return;
  }
  // de pie en la llave: espera viva, avisa con el brazo y gira a golpes de 90°
  if (u < 7.0) { piernas(P, e, { andar: true, cabeza: [0, 0.2] }); if (u > 6.6) manosLlave(P, t, sm(6.6, 7.0, u)); return; }
  if (t < TL.b3atras) {
    const ks = sm(TL.b3sen, TL.b3sen + 0.3, t) * (1 - sm(TL.b3sen + 0.7, TL.b3sen + 1.0, t));
    P.posar('depie', { cabeza: [-0.9 * sm(TL.b3sen - 0.3, TL.b3sen, t) * (1 - sm(TL.b3sen + 0.9, TL.b3sen + 1.3, t)) + mira(t, 7, 0.18), 0.12], peso: 0.03 * resp(t * 0.5, 7) });
    P.girar('spine05', 0.08 + 0.012 * resp(t, 7), 0, 0);
    manosLlave(P, t, 1, ks);
    return;
  }
  const kb = sm(TL.b3atras, TL.b3atras + 0.4, t);
  piernas(P, e, { andar: true, cabeza: [-0.6, 0.0] });
  if (kb < 1) manosLlave(P, t, 1 - kb);
  P.girar('neck01', 0, -0.4 * kb, 0);
}
// la cruceta de la llave: gira a golpes de 90° (0,62 s girando y 0,38 s cambiando las manos de brazo)
function giroLlave(t) {
  if (t < TL.gira) return { a: 0, agarre: 1 };
  const u = (t - TL.gira) / 1.0, n = Math.floor(u), f = u - n, fin = Math.floor((TL.b3atras - 0.2 - TL.gira) / 1.0);
  if (n >= fin) return { a: fin * Math.PI / 2, agarre: 1 };
  if (f < 0.62) { const k = e2(f / 0.62); return { a: (n + k) * Math.PI / 2, agarre: 1, k }; }
  return { a: (n + 1) * Math.PI / 2, agarre: 0, k: e2((f - 0.62) / 0.38) };
}
function manosLlave(P, t, k = 1, kSen = 0) {
  if (k <= 0.01) return;
  const g = giroLlave(t), c = W.tuerca.clone().add(V(0, KEYH, 0));
  // las manos van en dos brazos opuestos; perpendiculares a la mirada (−45°) al empezar el golpe y +45° al acabarlo
  const f = V(Math.sin(P.G.rotation.y), 0, Math.cos(P.G.rotation.y)), l = V(Math.cos(P.G.rotation.y), 0, -Math.sin(P.G.rotation.y));
  let ang;
  if (t < TL.gira) ang = -Math.PI / 4;
  else if (g.agarre) ang = -Math.PI / 4 + (g.k ?? 1) * Math.PI / 2;
  else ang = Math.PI / 4 - g.k * Math.PI / 2;
  const dir = l.clone().multiplyScalar(Math.cos(ang)).addScaledVector(f, Math.sin(ang));
  const pL = c.clone().addScaledVector(dir, KEYR - 0.02), pR = c.clone().addScaledVector(dir, -(KEYR - 0.02));
  if (!g.agarre) { pL.y += 0.05 * Math.sin(g.k * Math.PI); pR.y += 0.05 * Math.sin(g.k * Math.PI); }
  const R0 = local(P, pR), L0 = local(P, pL);
  P.ik('R', R0); P.puño('R', 0.8 * k);
  if (kSen > 0) { P.ik('L', L0.clone().lerp(esc(P, V(0.32, 2.05, 0.15)), kSen)); P.puño('L', 0.3); }
  else { P.ik('L', L0); P.puño('L', 0.8 * k); }
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
}
// la punta de la de 70: en la mano derecha (corriendo), en sus manos (acoplando) o en la salida del hidrante
const k70 = KR(70);
let L25 = 1.6;              // lo que cuelga de la de 25 antes de tirar de ella
function manoPunta70(P) { P.ik('R', esc(P, V(-0.24, 0.86, 0.12))); P.puño('R', 0.85); P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); }
function punta70(t) {
  const s = W.salida, dS = V(0, 0, 1), pS = s.clone().addScaledVector(dS, -0.05 * k70);      // acoplada: el tubo acaba 5 cm×k antes de la cara
  const P = B3, u = t - TL.b3d;
  if (u >= 4.6) return { p: pS, d: dS };
  P.G.updateMatrixWorld(true);
  const mano = P.mundo('wrist.R').add(V(0, -0.06, 0)), fw = V(Math.sin(P.G.rotation.y), -0.35, Math.cos(P.G.rotation.y)).normalize();
  if (u < 3.6) return { p: u < 2.2 ? mano.clone().addScaledVector(fw, 0.08) : P.mundo('wrist.L').add(V(0, -0.05, 0.03)), d: fw };
  const k = e3(pr(u, 3.6, 0.95));
  const p0 = P.mundo('wrist.L').add(V(0, -0.05, 0.03));
  return { p: p0.lerp(pS, k), d: fw.lerp(dS, k).normalize() };
}
function tapaPos(t) {          // la tapa de la salida: puesta, en la mano y en el suelo
  t -= TL.b3d;
  const s = W.salida, puesta = s.clone().add(V(0, 0, -0.07)), suelo = V(2.45, gP(2.45, 13.75) + 0.018, 13.75);
  if (t < 3.0) return puesta;
  if (t >= 3.5) return suelo;
  const k = e2(pr(t, 3.0, 0.5)); return puesta.clone().lerp(suelo, k).add(V(0, 0.18 * Math.sin(k * Math.PI), 0));
}
// los curiosos: respiran, cambian el peso, graban, señalan
// a quién miran los curiosos: los que llegan corriendo, el humo, el de la de 25 cuando pasa por delante, el de la de 45 en la
// calzada, los de la de 38 entrando… (cambian de uno a otro en medio segundo, cada uno a su ritmo)
const cabezaDe = P => P.G.position.clone().add(V(0, P.info.H * 0.93, 0));
function mirarCur(i, t) {
  const S = [
    [-9, () => cabezaDe(B4)],
    [2.3 + 0.3 * i, () => (i === 0 ? cabezaDe(B2) : VENT.clone())],
    [TL.b1run + 0.12 * i, () => cabezaDe(B1)],
    [TL.b1put + 0.5 + 0.35 * i, () => (i % 2 ? VENT.clone() : cabezaDe(B2))],
    [T.d38 - 1.2 + 0.25 * i, () => cabezaDe(B4)],
    [T.depende + 0.4 * i, () => (i % 2 ? cabezaDe(B2) : VENT.clone())],
  ];
  let k = 0; while (k + 1 < S.length && S[k + 1][0] <= t) k++;
  const b = S[k][1](), u = k > 0 ? sm(S[k][0], S[k][0] + 0.55, t) : 1;
  return u >= 1 ? b : S[k - 1][1]().lerp(b, u);
}
function animCur(t) {
  CUR.forEach(P => {
    const v = P.vida, m = mirarCur(v.i, t);
    P.G.position.set(v.x, gP(v.x, v.z), v.z);
    // la que graba con el móvil gira el cuerpo hacia lo que graba (el móvil apunta allí); los demás giran la cabeza
    P.G.rotation.y = v.pose === 'movil' ? angMix(v.yaw, Math.atan2(m.x - v.x, m.z - v.z), 0.75) : v.yaw;
    // el «vivo» del kit: respira, pasa el peso de un pie a otro (los pies no se mueven) y mira (mirarCur)
    P.posar(v.pose, { ...v.opc });
    P.vivo(t, { seed: v.seed, mirar: m, kMirar: 0.9 });
  });
}

// ------------------------------------------------------------------ las mangueras de cada fotograma
const dedup = pts => { const o = []; let q = null; for (const p of pts) { const v = p.length === 2 ? V(p[0], NaN, p[1]) : V(p[0], p[1], p[2]); if (q && Math.hypot(v.x - q.x, v.z - q.z) < 0.05 && (isNaN(v.y) === isNaN(q.y))) continue; o.push(p); q = v; } return o; };
const A3 = v => [v.x, v.y, v.z];
// el final de una manguera que acaba en una lanza: sube desde el suelo hasta la cola, alineada con la lanza
function hastaLanza(lz, k, alto = 0.3) {
  const c = cola(lz), d = eje(lz), kk = 0.05 * k;
  const e = c.clone().addScaledVector(d, -kk), m = c.clone().addScaledVector(d, -0.3);
  const g = c.clone().addScaledVector(d, -0.65); g.y = Math.max(gP(g.x, g.z) + 0.01, c.y * alto);
  return { pts: [A3(g), A3(m), A3(e)], fin: e, d };
}
const presion = (t, t0, v, desdeFin = false) => (s, L) => { const fr = (t - t0) * v; if (fr <= 0) return 0; const q = desdeFin ? L - s : s; return sm(fr, fr - 0.6, q); };
function mangueras(t) {
  // ---- 25 (semirrígida): del rodillo de la devanadera a la lanza
  {
    const ro = W.rod, base = [A3(ro), A3(ro.clone().add(V(0.05, -0.1, 0)))];
    let pts;
    if (t < 5.75) { const c = cola(LZ[25]), d = eje(LZ[25]); pts = [...base, A3(c.clone().addScaledVector(d, -0.3)), A3(c.clone().addScaledVector(d, -0.05 * KR(25)))]; }
    else {
      const e = RT.B1.en(t), tr = RT.B1.T[3], d0 = tr.D0, dN = Math.min(e.d, tr.D0 + tr.L);
      const h = hastaLanza(LZ[25], KR(25), t < TL.b1put - 0.4 ? 0.35 : 0.0);
      const enSuelo = t >= TL.b1run && dN > d0 + 1.2;
      const caida = [A3(ro.clone().add(V(0.25, -0.65, -0.02))), [ro.x + 0.55, ro.z - 0.08]];
      if (!enSuelo) pts = [...base, A3(ro.clone().add(V(0.12, -0.35, 0))), ...h.pts];
      else pts = [...base, ...caida, ...rastro(RT.B1, d0 + 0.3, dN - (t < TL.b1put - 0.4 ? 1.0 : 0.6), 0.45, 0.2), ...h.pts];
    }
    MG[25].set(dedup(pts));
    const ini = MG[25].ini; orientaRacor(RC.i25, ini.p, ini.d); RC.i25.visible = false;
    const fin = MG[25].fin; orientaRacor(RC.f25, fin.p, fin.d, GB);
    // la devanadera gira lo que sale de manguera
    const sale = Math.max(0, MG[25].L - L25), rr = DEV.radio(20 - sale);
    DEV.rollo.scale.set(rr, rr, 1); DEV.giro.rotation.z = -sale / 0.25;
  }
  // ---- 38: de la boca (lado de la acera) por donde ha pasado B4 hasta su lanza (y por las manos de B1 al entrar)
  {
    const b = W.boca[1], k = KR(38), s0 = b.clone().add(V(0.05 * k, 0, 0));
    const base = [A3(s0), A3(s0.clone().add(V(0.1, -0.02, -0.03))), [-6.30, 0.74, 4.47], [-6.22, 0.36, 4.36], [-6.15, 4.18], [-6.02, 3.97]];
    const e = RT.B4.en(t), h = hastaLanza(LZ[38], k, 0.4);
    let mid = rastro(RT.B4, 0.15, e.d - 0.85, 0.45, 0.12);
    if (t > TL.b1av - 0.3) {                                          // B1 la levanta a la altura de la cadera
      const ku = sm(TL.b1av - 0.3, TL.b1av + 0.4, t);
      const mR = B1.mesh.localToWorld(esc(B1, V(-0.16, 0.9, 0.16))), mL = B1.mesh.localToWorld(esc(B1, V(-0.06, 0.93, 0.4)));
      // el trozo del rastro que queda detrás de B1
      const b1 = V(B1.G.position.x, 0, B1.G.position.z); let dB = 0, best = 1e9;
      for (let d = 0; d <= e.d; d += 0.1) { const q = RT.B4.pos(d), dd = Math.hypot(q[0] - b1.x, q[1] - b1.z); if (dd < best) { best = dd; dB = d; } }
      mid = rastro(RT.B4, 0.15, Math.max(0.2, dB - 0.75), 0.45, 0.12);
      const gnd = RT.B4.pos(Math.max(0.2, dB - 0.4)), y0 = gP(gnd[0], gnd[1]) + 0.02;
      const sube = [[gnd[0], mx(y0, mR.y * 0.45, ku), gnd[1]], A3(V(mx(gnd[0], mR.x, ku), mx(y0, mR.y, ku), mx(gnd[1], mR.z, ku))), A3(mL.clone().lerp(V(mL.x, y0, mL.z), 1 - ku))];
      const ca = h.pts[0];
      mid = [...mid, ...sube, [mx(mL.x, ca[0], 0.5), Math.max(0.35, (mL.y + ca[1]) / 2 - 0.15) * ku + 0.02, mx(mL.z, ca[2], 0.5)]];
      MG[38].set(dedup([...base, ...mid, h.pts[1], h.pts[2]]), presion(t, TL.c38, 9));
    } else MG[38].set(dedup([...base, ...mid, ...h.pts]), presion(t, TL.c38, 9));
    const ini = MG[38].ini; orientaRacor(RC.i38, ini.p, ini.d, GB);
    const fin = MG[38].fin; orientaRacor(RC.f38, fin.p, fin.d, GB);
  }
  // ---- 45: de la boca (lado de la calzada) por donde arrastra B2, sube por su espalda, por el hombro y baja a la lanza
  {
    const b = W.boca[0], k = KR(45), s0 = b.clone().add(V(0.05 * k, 0, 0));
    const base = [A3(s0), A3(s0.clone().add(V(0.1, -0.02, 0.04))), [-6.3, 0.72, 6.2], [-6.2, 0.35, 6.35], [-6.1, 6.62], [-5.6, 6.88]];
    let pts;
    const kh = t < TL.b2drag ? sm(TL.b2drag - 1.25, TL.b2drag - 0.25, t) : 1;
    if (kh <= 0.02) { const h = hastaLanza(LZ[45], k, 0.0); pts = [...base, [-5.0, 6.97], ...h.pts]; }
    else {
      const P = B2, F = torso(P), L2W = v => A3(P.mesh.localToWorld(v));
      const e = RT.B2.en(t), tr = RT.B2.T[1], dN = Math.min(e.d, tr.D0 + tr.L);
      const gb = V(-0.14, 0, -0.95), gW = P.mesh.localToWorld(gb); gW.y = gP(gW.x, gW.z) + 0.01;
      // por la espalda y por encima del hombro derecho (al levantarse se la echa: de delante a atrás)
      const q = (a, b2, c, a1, b1, c1) => L2W(F.p(a, b2, c).lerp(F.p(a1, b1, c1), 1 - kh));
      pts = [...base, ...rastro(RT.B2, tr.D0 + 0.2, dN - 1.15, 0.5, 0.1), [gW.x, gW.z],
        q(-0.02, -0.66, -0.4, 0.05, -0.7, 0.35), q(-0.01, -0.24, -0.27, 0.06, -0.3, 0.38), q(0.0, 0.1, -0.08, 0.05, -0.05, 0.38), q(0.02, 0.08, 0.13, 0.06, -0.1, 0.36)];
      const h = hastaLanza(LZ[45], k, 1.0); pts.push(h.pts[1], h.pts[2]);
    }
    MG[45].set(dedup(pts), presion(t, TL.c45, 8));
    const ini = MG[45].ini; orientaRacor(RC.i45, ini.p, ini.d, GB);
    const fin = MG[45].fin; orientaRacor(RC.f45, fin.p, fin.d, GB);
  }
  // ---- 70: de la toma de la autobomba por donde ha corrido B3 hasta su mano / la salida del hidrante; se llena desde el hidrante
  {
    const tm = W.toma, k = k70, s0 = tm.clone().add(V(0, 0, 0.05 * k));
    const base = [A3(s0), A3(s0.clone().add(V(0, -0.03, 0.12))), [tm.x, 0.82, tm.z + 0.34], [tm.x + 0.02, 0.36, tm.z + 0.55], [tm.x + 0.08, tm.z + 0.8]];
    const e = RT.B3.en(t), tr = RT.B3.T[0], pu = punta70(t);
    const dC = RT.B3.T[0].L - 1.55;                                    // hasta (1,0, 13,3) más o menos
    const llega = [[1.2, 13.28], [1.47, 13.62], [1.57, 13.95], [1.6, 0.36, 14.13], [1.6, 0.6, 14.24]];
    let pts;
    if (t - TL.b3d < 2.2) {
      const dN = Math.min(e.d, tr.L) - 1.0, g = RT.B3.pos(Math.max(0.3, e.d - 0.55));
      pts = [...base, ...rastro(RT.B3, 0.3, dN, 0.6, 0.2), [g[0], 0.32, g[1]], A3(pu.p.clone().addScaledVector(pu.d, -0.25)), A3(pu.p)];
    } else {
      const kc = e3(pr(t - TL.b3d, 3.6, 0.95)), tr2 = rastro(RT.B3, 0.3, dC, 0.6, 0.2);
      const suelto = [[1.75, 13.6], A3(pu.p.clone().addScaledVector(pu.d, -0.22).lerp(V(1.6, 0.6, 14.24), 0)), A3(pu.p)];
      const unido = [...llega, A3(pu.p)];
      pts = [...base, ...tr2, ...(kc < 0.5 ? suelto : unido)];
      if (kc > 0 && kc < 1) pts = [...base, ...tr2, [mx(1.75, 1.47, kc), mx(13.6, 13.62, kc)], A3(pu.p.clone().addScaledVector(pu.d, -0.25)), A3(pu.p)];
    }
    MG[70].set(dedup(pts), presion(t, TL.abre, 5.5, true));
    const ini = MG[70].ini; orientaRacor(RC.i70, ini.p, ini.d, GB);
    const fin = MG[70].fin; orientaRacor(RC.f70, fin.p, fin.d, GB);
  }
}

// ------------------------------------------------------------------ la cámara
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

// ------------------------------------------------------------------ el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la placa, más pequeño y abajo
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.34, kfin), ys = mx(1010, 1352, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
}
const kTabla = t => sm(T.depende - 0.45, T.depende - 0.1, t) * (1 - sm(TL.ph0 - 0.5, TL.ph0 - 0.1, t));
function colocarVelo(t) {
  const op = Math.max(0.5 * kTabla(t), t > TL.ph0 - 0.25 ? 0.64 * e2(pr(t, TL.ph0 - 0.25, 0.8)) : 0);
  VELO.visible = op > 0.004; if (!VELO.visible) return;
  const tf = Math.tan(cam.fov * Math.PI / 360), hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = op;
}

// ------------------------------------------------------------------ la pantalla del móvil: los apuntes, la descarga y el PDF del temario
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function cabecera(x, titulo, dcha) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 56, SCR_W, 84);
  T2(x, titulo, 36, 112, 50, '#fff', 'left');
  if (dcha) T2(x, dcha, SCR_W - 34, 108, 26, 'rgba(255,255,255,0.75)', 'right', 'Inter', 700);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, SCR_W, 2);
}
function barraEstado(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 56);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, SCR_W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 69, 21, 29, 14);
}
// 1 · los apuntes: páginas y páginas que no se acaban (el scroll se acelera; la barra, cada vez más pequeña)
const PAG_H = 760, PAG_G = 26;
function paginaApuntes(x, n, y) {
  const Wp = SCR_W - 64;
  x.save(); x.translate(24, y);
  rrx(x, 0, 0, Wp, PAG_H, 14); x.fillStyle = '#f2efe6'; x.fill();
  T2(x, `TEMA ${n}`, 28, 62, 42, '#2b2e33', 'left');
  x.fillStyle = '#c8433b'; x.fillRect(28, 76, 110 + rnd(n) * 80, 4);
  for (let i = 0; i < 15; i++) {
    const yy = 116 + i * 42, w2 = (Wp - 56) * (0.45 + 0.5 * rnd(n * 13.1 + i * 2.7));
    if (rnd(n * 3.3 + i * 1.9) > 0.8) { x.fillStyle = 'rgba(255,214,61,0.7)'; x.fillRect(24, yy - 9, w2 * 0.6 + 10, 26); }
    x.fillStyle = 'rgba(60,64,72,0.55)'; x.fillRect(28, yy, w2, 8);
  }
  if (rnd(n * 7.7) > 0.4) { x.save(); x.translate(Wp - 160, 380 + rnd(n * 5.1) * 230); x.rotate(0.07 - rnd(n * 2.2) * 0.14); x.fillStyle = '#ffd84a'; x.fillRect(0, 0, 128, 116); x.fillStyle = 'rgba(80,70,20,0.45)'; for (let k = 0; k < 4; k++) x.fillRect(14, 22 + k * 22, 78 + rnd(n + k) * 24, 6); x.restore(); }
  x.restore();
}
function pantallaApuntes(x, t) {
  const d = Math.max(0, t - TL.ph0), sc = 430 * d + 300 * d * d, paso = PAG_H + PAG_G, n0 = Math.floor(sc / paso);
  x.fillStyle = '#16181c'; x.fillRect(0, 0, SCR_W, SCR_H);
  for (let n = n0; n < n0 + 3; n++) { const y = 156 + n * paso - sc; if (y > SCR_H) break; paginaApuntes(x, n + 1, y); }
  const tot = 8 + 5 * d * d + 6 * d, th = cl(1140 / tot, 16, 240);
  rrx(x, SCR_W - 16, 150, 8, 1140, 4); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill();
  rrx(x, SCR_W - 16, 150 + (1140 - th) * cl((n0 + 1) / tot), 8, th, 4); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fill();
  cabecera(x, 'MIS APUNTES', `PÁG. ${n0 + 1} / ${Math.floor(tot * 3.4) + 12}`);
}
// 2 · la hoja de descarga, dentro de la misma pantalla
function hojaDescarga(x, t) {
  const k = e3(pr(t, TL.dl, 0.4)); if (k <= 0) return;
  x.fillStyle = `rgba(0,0,0,${0.55 * k})`; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  x.save(); x.translate(0, mx(SCR_H, 690, k));
  rrx(x, 0, 0, SCR_W, SCR_H - 650, 34); x.fillStyle = '#1f2228'; x.fill();
  rrx(x, SCR_W / 2 - 40, 14, 80, 8, 4); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fill();
  T2(x, 'DESCARGA', 40, 78, 34, 'rgba(255,255,255,0.6)', 'left');
  rrx(x, 40, 110, 122, 152, 16); x.fillStyle = '#E5483B'; x.fill(); T2(x, 'PDF', 101, 206, 52, '#fff');
  T2(x, 'TEMARIO ÉLITE', 186, 164, 58, '#fff', 'left'); T2(x, 'BOMBEROS · PDF', 186, 216, 38, 'rgba(255,255,255,0.65)', 'left');
  const p = e2(pr(t, T.temario, TL.dl1 - T.temario)), ok = t >= TL.dl1;
  rrx(x, 40, 296, SCR_W - 80, 24, 12); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill();
  rrx(x, 40, 296, Math.max(24, (SCR_W - 80) * p), 24, 12); x.fillStyle = ok ? '#34D399' : '#FF7A1A'; x.fill();
  T2(x, ok ? 'DESCARGADO ✓' : `DESCARGANDO… ${Math.round(p * 100)} %`, 40, 370, 34, ok ? '#34D399' : '#fff', 'left', 'Inter', 700);
  rrx(x, 40, 410, SCR_W - 80, 96, 26); x.fillStyle = ok ? '#FF7A1A' : 'rgba(255,255,255,0.1)'; x.fill(); T2(x, 'ABRIR', SCR_W / 2, 477, 54, ok ? '#160F05' : 'rgba(255,255,255,0.4)');
  const kt = pr(t, TL.pdf - 0.22, 0.4);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.62, 458, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,255,255,${0.45 * (1 - kt)})`; x.fill(); }
  x.restore();
}
// 3 · el PDF del temario: la tabla de la ficha (solo lo que pone la ficha de Adrián)
const FICHA = [[25, 'LIGEREZA Y MANEJABILIDAD'], [38, 'EQUILIBRIO Y VERSATILIDAD'], [45, 'MAYOR CAPACIDAD DE CAUDAL'], [70, 'GRANDES CAUDALES Y ALIMENTACIÓN']];
const COL2 = { 25: '#E5342A', 38: '#F2C230', 45: '#FF7F3A', 70: '#EDEDE8' };
function pantallaPDF(x, ox) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, Wp = SCR_W - 32, Hp = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, Wp, Hp);
  T2(x, 'ÉLITE BOMBEROS · TEMARIO', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'MANGUERAS', X0 + 24, Y0 + 110, 66, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 124, 156, 6);
  T2(x, 'DIÁMETROS Y SU USO', X0 + 24, Y0 + 176, 34, '#3c4148', 'left');
  const top = Y0 + 210;
  x.fillStyle = '#2b2f36'; x.fillRect(X0 + 6, top, Wp - 12, 46);
  T2(x, 'DIÁMETRO', X0 + 22, top + 34, 30, '#fff', 'left'); T2(x, 'DESTACA POR', X0 + 200, top + 34, 30, '#fff', 'left');
  const RH = 150;
  FICHA.forEach(([d, s], j) => {
    const y = top + 50 + j * RH;
    x.fillStyle = d === 38 ? '#fff0a3' : j % 2 ? '#f3f4f6' : '#ffffff'; x.fillRect(X0 + 6, y, Wp - 12, RH);
    x.fillStyle = '#d9dce1'; x.fillRect(X0 + 6, y + RH - 2, Wp - 12, 2);
    const r = d * 0.62; x.beginPath(); x.arc(X0 + 62, y + RH / 2, r, 0, TAU); x.fillStyle = COL2[d]; x.fill(); x.lineWidth = 2; x.strokeStyle = '#9aa0a8'; x.stroke();
    x.beginPath(); x.arc(X0 + 62, y + RH / 2, r * 0.72, 0, TAU); x.fillStyle = '#1b1d21'; x.fill();
    T2(x, `${d} mm`, X0 + 116, y + RH / 2 + 16, 46, '#121417', 'left');
    x.font = '400 30px Bebas'; const L = envolver(x, s, 250);
    L.forEach((l, q) => T2(x, l, X0 + 250, y + RH / 2 + 11 + (q - (L.length - 1) / 2) * 32, 30, d === 38 ? '#0b7a43' : '#3c4148', 'left'));
  });
  T2(x, 'DEPENDE DE LA INTERVENCIÓN', X0 + Wp / 2, top + 50 + 4 * RH + 70, 36, '#E5483B');
  cabecera(x, 'TEMARIO ÉLITE', 'PDF');
  x.restore();
}
function pintarPantalla(t) {
  const x = PH.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const kp = e3(pr(t, TL.pdf, 0.45));
  if (kp < 1) { pantallaApuntes(x, t); hojaDescarga(x, t); }
  if (kp > 0) { if (kp < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kp) - 18, 56, 18, SCR_H); } pantallaPDF(x, SCR_W * (1 - kp)); }
  barraEstado(x);
  PH.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ fotograma
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // las personas
  animB4(t); animB1(t); animB2(t); animB3(t); animCur(t);
  // la llave, la tapa y las mangueras
  LLAVE.position.copy(W.tuerca); LLAVE.rotation.y = giroLlave(t).a + Math.PI / 4;
  TAPA.position.copy(tapaPos(t)); TAPA.rotation.set(t - TL.b3d >= 3.5 ? Math.PI / 2 : 0, 0, 0);
  mangueras(t);
  // las luces azules y el fuego de dentro
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); }); if (LUZAZUL) LUZAZUL.intensity = 8 * Math.max(f, f2 * 0.6);
  const fl = 0.55 + 0.25 * Math.sin(t * 9.1) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 41.3);
  CALLE.brillo.material.opacity = 0.32 * fl; CALLE.luzB.intensity = 6 * fl;
  HUMO.set(t, cam);
  colocarMovil(t);
  colocarVelo(t);
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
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
}
function apoyo(lineas, a, y, px = 50, col = '#FFFFFF') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`;
  const w = Math.max(...lineas.map(s => g.measureText(s).width)) + 64, lh = px * 1.1, h = lineas.length * lh + px * 0.42;
  const s = 0.9 + 0.1 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.8)'; g.fill();
  lineas.forEach((l, i) => txt(l, 0, -h / 2 + px * 0.21 + lh * (i + 0.5) + px * 0.36, px, col, 400, 'center', 'Bebas'));
  g.restore();
}
// un bloque de renglones donde cada palabra aparece al oírla (la caja y el sitio de cada palabra no se mueven)
function bloque(t, a, renglones, o = {}) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const L = renglones.map(rg => { g.font = `400 ${rg.px}px Bebas`; const sp = g.measureText(' ').width, ws = rg.w.map(([p]) => g.measureText(p).width); return { ...rg, sp, ws, W: ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1) }; });
  const Wm = Math.max(...L.map(l => l.W)), es = Wm > 940 ? 940 / Wm : 1;
  const lh = L.map(l => l.px * 1.12 * es), h = lh.reduce((p, q) => p + q, 0) + 30 * es, w = Wm * es + 76;
  const y = o.top !== undefined ? o.top + h / 2 : o.y;
  const t0 = Math.min(...renglones.flatMap(rg => rg.w.map(q => q[1])));
  const s = 0.9 + 0.1 * bk(pr(t, t0, 0.35)); g.translate(o.x ?? 540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  if (o.borde) { g.lineWidth = 5; g.strokeStyle = o.borde; g.stroke(); }
  let yy = -h / 2 + 15 * es;
  L.forEach((l, j) => {
    const px = l.px * es, base = yy + px * 0.92; let x = -l.W * es / 2;
    l.w.forEach(([p, tp], i) => {
      const k = pr(t, tp, 0.16), ww = l.ws[i] * es;
      if (k > 0) { g.save(); g.globalAlpha *= k; const kk = l.key && l.key.includes(p), col = kk ? l.kcol : l.col;
        txt(p, x, base + (1 - e2(k)) * 12, px, col, 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, base + px * 0.14, ww, 8); } g.restore(); }
      x += ww + l.sp * es;
    });
    yy += lh[j];
  });
  g.restore();
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, 480 + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < 470 && by > p.y) { const s = (470 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: 470 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 24, p.y + Math.sin(ang) * 24); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }

// la boca de una manguera a escala (d en mm): el tejido (su color), el forro y el hueco; un brillo
function boca2D(x, y, d, s = 1.32) {
  const r = d * s;
  g.beginPath(); g.arc(x, y + r * 0.08, r * 1.02, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = COL2[d]; g.fill();
  g.lineWidth = Math.max(2, r * 0.05); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.8, 0, TAU); g.fillStyle = d === 25 ? '#5a0a07' : '#2a2b2e'; g.fill();
  const gr = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r * 0.72); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#141518');
  g.beginPath(); g.arc(x, y, r * 0.72, 0, TAU); g.fillStyle = gr; g.fill();
}
const LETRA = { 25: 'A', 38: 'B', 45: 'C', 70: 'D' };
// 1 · las cuatro bocas a escala con su letra
function cuatroBocas(t, a, yc = 1185) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const s = 0.88 + 0.12 * bk(pr(t, T.manguera - 0.1, 0.4));
  g.translate(540, yc); g.scale(s, s);
  rr(-410, -150, 820, 336, 30); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill();
  const ds = [25, 38, 45, 70], rs = ds.map(d => d * 1.32), gap = 70, tot = rs.reduce((p, q) => p + 2 * q, 0) + gap * 3;
  let x = -tot / 2;
  ds.forEach((d, i) => {
    const r = rs[i], cx = x + r, k = pr(t, T.manguera - 0.1 + i * 0.1, 0.25);
    if (k > 0) { g.save(); g.globalAlpha *= k; g.translate(cx, -12); g.scale(mx(0.6, 1, bk(k)), mx(0.6, 1, bk(k))); boca2D(0, 0, d); g.restore();
      g.save(); g.globalAlpha *= k; pastilla(cx, 112, LETRA[d], COL2[d], '#0A0C10', 56); g.restore();
      g.save(); g.globalAlpha *= k; txt(`${d} mm`, cx, 166, 46, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
    x += 2 * r + gap;
  });
  g.restore();
}
// la tarjeta de una manguera (en el rótulo): su boca, «25 mm» y lo que pone la ficha, cada palabra al oírla
function tarjeta(t, d, renglones, o = {}) {
  const w = o.w ?? 600, filas = renglones.length, h = 118 + filas * 64;
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = o.borde ?? COL2[d]; g.stroke();
  boca2D(-w / 2 + 70, -h / 2 + 62, d, 0.62);
  txt(o.titulo ?? `${d} mm`, -w / 2 + 128, -h / 2 + 88, 76, '#FFFFFF', 400, 'left', 'Bebas');
  if (o.ok) check(w / 2 - 50, -h / 2 + 60, 1.4, GREEN2);
  renglones.forEach((rg, j) => {
    let x = -w / 2 + 34; const y = -h / 2 + 118 + 48 + j * 64; g.font = '400 54px Bebas'; const sp = g.measureText(' ').width;
    rg.w.forEach(([p, tp]) => { const k = pr(t, tp, 0.16), ww = g.measureText(p).width; if (k > 0) { g.save(); g.globalAlpha *= k; txt(p, x, y + (1 - e2(k)) * 10, 54, rg.col ?? '#FFFFFF', 400, 'left', 'Bebas'); g.restore(); } x += ww + sp; });
  });
}
// 7 · la tabla de la ficha, con la de 38 resaltada
function tabla(t) {
  const a = kTabla(t); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a;
  const top = 500, RHt = 176, w = 940;
  rr(540 - w / 2, top, w, 70 + RHt * 4 + 20, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill();
  txt('LA FICHA · MANGUERAS', 540 - w / 2 + 40, top + 52, 44, 'rgba(255,255,255,0.7)', 400, 'left', 'Bebas');
  const kd = sm(T.destaca - 0.15, T.destaca + 0.2, t);
  FICHA.forEach(([d, s], j) => {
    const k = pr(t, T.depende - 0.3 + j * 0.12, 0.25); if (k <= 0) return;
    const y = top + 76 + j * RHt;
    g.save(); g.globalAlpha *= k;
    if (d === 38) { const pul = 1 + 0.03 * kd * Math.sin((t - T.destaca) * 7) * (1 - sm(T.versatilidad + 0.6, T.versatilidad + 1.2, t));
      g.save(); g.translate(540, y + RHt / 2); g.scale(pul, pul); rr(-w / 2 + 14, -RHt / 2 + 6, w - 28, RHt - 12, 22); g.fillStyle = `rgba(242,194,48,${0.16 + 0.1 * kd})`; g.fill(); g.lineWidth = 6; g.strokeStyle = GOLD2; g.stroke(); g.restore(); }
    boca2D(540 - w / 2 + 96, y + RHt / 2, d, 0.92);
    txt(`${d} mm`, 540 - w / 2 + 190, y + RHt / 2 + 24, 76, '#FFFFFF', 400, 'left', 'Bebas');
    g.font = '400 50px Bebas'; const L = [];
    { let cur = ''; for (const p of s.split(' ')) { const q = cur ? cur + ' ' + p : p; if (g.measureText(q).width > 400 && cur) { L.push(cur); cur = p; } else cur = q; } if (cur) L.push(cur); }
    L.forEach((l, q) => txt(l, 540 - w / 2 + 420, y + RHt / 2 + 18 + (q - (L.length - 1) / 2) * 52, 50, d === 38 ? GOLD2 : '#FFFFFF', 400, 'left', 'Bebas'));
    if (d === 38) check(540 + w / 2 - 60, y + RHt / 2, 1.3 * (0.6 + 0.4 * kd), GREEN2);
    g.restore();
  });
  g.restore();
}
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  let px = 132; g.font = `400 ${px}px Bebas`; let tw = g.measureText('ÉLITE BOMBEROS').width;
  if (tw > 860) { px = Math.floor(px * 860 / tw); g.font = `400 ${px}px Bebas`; tw = g.measureText('ÉLITE BOMBEROS').width; }
  const pw = tw + 110, ph = px * 1.42;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  bloque(t, pr(t, T.elaborado - 0.15, 0.25), [{ px: 54, col: '#FFFFFF', key: ['BOMBEROS'], kcol: GOLD2,
    w: [['ELABORADO', T.elaborado - 0.1], ['POR', T.porbomberos - 0.2], ['BOMBEROS', T.porbomberos - 0.1]] }], { y: 748 });
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 892); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 76); g.restore(); }
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    // 1 · el gancho
    rotulo(win(t, -1, T.manguera - 0.1), VENT.clone().add(V(-0.5, 0.2, 0)), -300, 120, 560, 100, () => etiqueta('¡FUEGO EN UN PISO!', RED2, 64));
    // (arriba, debajo de los subtítulos: abajo están los bomberos corriendo)
    cuatroBocas(t, win(t, T.manguera - 0.15, T.ojo - 0.25), 870);
    punchText(['¿QUÉ', 'MANGUERA', 'SUBES?'], ['MANGUERA'], win(t, wt(1, 'qué', 1, T.manguera - 0.2) - 0.1, T.comenta - 0.1), 570, GOLD2, 112);
    bloque(t, win(t, T.comenta - 0.1, T.ojo - 0.25), [
      { px: 100, col: '#FFFFFF', key: ['LETRA'], kcol: GOLD2, w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.1], ['TU', wt(1, 'tu', 1, T.letra - 0.2) - 0.06], ['LETRA', T.letra - 0.08]] },
      { px: 54, col: '#C9CED6', w: [['LA', wt(1, 'la', 1, T.respuesta - 0.15) - 0.06], ['RESPUESTA,', T.respuesta - 0.06], ['AL', wt(1, 'al', 1, T.final - 0.15) - 0.06], ['FINAL', T.final - 0.06]] }], { top: 472 });
    // 2 · la de 70 en primer plano
    bloque(t, win(t, T.ojo - 0.1, T.d25 - 0.25), [
      { px: 92, col: '#FFFFFF', key: ['GRANDE'], kcol: GOLD2, w: [['LA', wt(2, 'la', 1, T.grande - 0.4) - 0.06], ['MÁS', wt(2, 'más', 1, T.grande - 0.2) - 0.06], ['GRANDE', T.grande - 0.06]] },
      { px: 92, col: '#FFFFFF', key: ['MEJOR'], kcol: GOLD2, w: [['NO', wt(2, 'no', 1, T.grande + 0.45) - 0.06], ['SIEMPRE', wt(2, 'siempre', 1, T.grande + 0.7) - 0.06], ['ES', wt(2, 'es', 1, T.mejor - 0.45) - 0.06], ['LA', wt(2, 'la', 2, T.mejor - 0.25) - 0.06], ['MEJOR', T.mejor - 0.06]] }], { top: 472 });
    rotulo(win(t, T.ojo + 0.1, T.d25 - 0.25), MG[70].punto(Math.max(0.5, MG[70].L - 6.0)), 140, -170, 260, 90, () => { g.save(); pastilla(0, 0, 'D · 70 mm', COL2[70], '#0A0C10', 56); g.restore(); });
    // 3 · la de 25
    rotulo(win(t, T.d25 - 0.1, T.d45 - 0.25), LZ[25].localToWorld(V(0, 0, 0)), 0, -330, 600, 246, () => tarjeta(t, 25, [
      { w: [['MUY', wt(3, 'muy', 1, T.ligera - 0.2) - 0.06], ['LIGERA', T.ligera - 0.06], ['Y', wt(3, 'y', 1, T.manejable - 0.15) - 0.06], ['MANEJABLE', T.manejable - 0.06]] },
      { col: RED2, w: [['PERO', wt(3, 'pero', 1, T.menos - 0.5) - 0.06], ['MENOS', T.menos - 0.06], ['AGUA', T.agua - 0.06]] }]), 1000);
    // 4 · la de 45
    rotulo(win(t, T.d45 - 0.1, T.d70 - 0.25), B2.mundo('upperarm01.R').add(V(0, 0.15, 0)), 60, -380, 600, 246, () => tarjeta(t, 45, [
      { w: [['MÁS', wt(4, 'más', 1, T.caudal4 - 0.25) - 0.06], ['CAUDAL', T.caudal4 - 0.06]] },
      { col: RED2, w: [['MÁS', T.cuesta - 0.06], ['ESFUERZO', wt(4, 'más', 2, T.manejarla - 0.3) - 0.06]] }]), 1000);
    // 5 · la de 70
    rotulo(win(t, T.d70 - 0.1, T.d38 - 0.25), MG[70].punto(Math.max(0.5, MG[70].L - 3.2)), -40, -620, 600, 310, () => tarjeta(t, 70, [
      { w: [['GRANDES', T.grandes5 - 0.06], ['CAUDALES', T.caudales5 - 0.06]] },
      { col: GOLD2, w: [['SOBRE', wt(5, 'sobre', 1, T.alimentacion - 0.6) - 0.06], ['TODO', wt(5, 'todo', 1, T.alimentacion - 0.35) - 0.06], ['EN', wt(5, 'en', 1, T.alimentacion - 0.15) - 0.06]] },
      { col: GOLD2, w: [['ALIMENTACIÓN', T.alimentacion - 0.06]] }]), 1000);
    // 6 · la de 38: la respuesta
    bloque(t, win(t, T.d38 - 0.1, T.depende - 0.25), [{ px: 110, col: '#FFFFFF', key: ['B', '38'], kcol: GREEN2,
      w: [['B', T.d38 - 0.08], ['·', T.d38 - 0.08], ['38', T.d38 - 0.06], ['MM', T.d38 + 0.05], ['✓', T.d38 + 0.12]] }], { y: TY - 30, borde: GREEN2 });
    rotulo(win(t, T.equilibrio - 0.15, T.depende - 0.25), LZ[38].localToWorld(V(0, 0, 0)), 80, -360, 640, 310, () => tarjeta(t, 38, [
      { col: GOLD2, w: [['EQUILIBRIO:', T.equilibrio - 0.06]] },
      { w: [['MANEJO,', T.manejo - 0.06], ['PESO', T.peso - 0.06], ['Y', wt(6, 'y', 2, T.caudal6 - 0.15) - 0.06], ['CAUDAL', T.caudal6 - 0.06]] },
      { col: GREEN2, w: [['LÍNEAS', T.lineas - 0.06], ['DE', wt(6, 'de', 2, T.ataque - 0.15) - 0.06], ['ATAQUE', T.ataque - 0.06]] }], { titulo: 'B · 38 mm', ok: true, borde: GREEN2, w: 640 }), 820);
    // 7 · la tabla
    tabla(t);
    bloque(t, win(t, T.depende - 0.1, TL.ph0 - 0.1), [{ px: 92, col: '#FFFFFF', key: ['INTERVENCIÓN'], kcol: GOLD2,
      w: [['DEPENDE', T.depende - 0.06], ['DE', wt(7, 'de', 1, T.intervencion - 0.3) - 0.06], ['LA', wt(7, 'la', 1, T.intervencion - 0.15) - 0.06], ['INTERVENCIÓN', T.intervencion - 0.06]] }], { y: TY + 60 });
    // 8 · la venta
    placa(t);
  }
  if (window.DBG_MARK) { for (const [P, c] of [[LZ[25].position, '#ff0'], [LZ[38].position, '#0ff'], [LZ[45].position, '#f0f'], [W.salida, '#0f0']]) { const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); } }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones: la cámara a ≥ 2,5 m de las personas
function distancias(paso = 0.05) {
  const L = [['B1', B1], ['B2', B2], ['B3', B3], ['B4', B4], ...CUR.map((c, i) => ['C' + i, c])], out = {};
  for (let t = -0.2; t <= T.end; t += paso) {
    update(t);
    for (const [n, P] of L) {
      const p = P.G.position, c = cam.position, y = cl(c.y, p.y, p.y + P.info.H), d = Math.hypot(c.x - p.x, c.y - y, c.z - p.z);
      if (!out[n] || d < out[n].d) out[n] = { d: +d.toFixed(2), t: +t.toFixed(2) };
    }
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { get E() { return E; }, scene, cam, THREE, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, RT, MG, LZ, W, proj, distancias,
  get B() { return { B1, B2, B3, B4 }; }, get CUR() { return CUR; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'diametros: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
