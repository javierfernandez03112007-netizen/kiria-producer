// «¿Llamas, calor, humo o gases?» — TEORÍA DEL FUEGO (Adrián, ficha «DOMINGO 20» en Notion). SOLO la ficha: tres
// preguntas de la plataforma (el mayor factor de riesgo → el humo; el gas con mayor rango de inflamabilidad → el
// hidrógeno; las formas de transmisión del calor → conducción, convección y radiación) y su frase de venta.
// Exterior y de día: el chalet (copia de bomberados_perro) ardiendo por dos huecos de la planta alta, la columna de
// humo negro, la autobomba aparcada junto al bordillo, dos bomberos quietos a su lado y cuatro curiosos detrás de la
// cinta. SIN historia: nadie entra, nadie sale, no hay víctimas.
//  1 · ALARMA: el chalet ardiendo y «¿EL MAYOR FACTOR DE RIESGO?»;  2 · A · LAS LLAMAS (en las llamas), B · EL CALOR (el
//      resplandor), C · EL HUMO (la columna), D · LOS GASES (junto al alero), cada una al oírla; COMENTA TU LETRA;
//  3–4 · la tarjeta del gas (cada opción al oírla) y C ✓;  5–6 · la tarjeta de la transmisión del calor (las cuatro
//      opciones de Adrián, literales) y B ✓; luego CONDUCCIÓN (en la pared), CONVECCIÓN (el humo caliente que sube) y
//      RADIACIÓN (hacia lo de al lado), cada una al oírla;  7 · vuelven las cuatro etiquetas y C · EL HUMO ✓ en verde;
//  8 · el móvil ENTERO con la app BOMBERADOS y estas preguntas dentro (las pantallas cambian dentro del móvil) y, al
//      final, la placa BOMBERADOS con la frase de Adrián.
// Regla de Javi (15 dic): sin cortes; UNA cámara que no para (curva Hermite), el móvil siempre entero y no muy cerca;
// lo que cambia, cambia dentro de la pantalla. Lejos de las personas (≥ 2,5 m). Sin desenfoque, estelas ni brillos.
// Todo es función de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeChalet } from './chalet_obj.js';
import { makeFuegoCasa } from './fuego_casa.js';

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
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil y el velo van colgados de la cámara

// ------------------------------------------------------------------ la escena
// Marco del chalet: fachada en z = 0 mirando a +Z, casa x ∈ [−5, 5]; acera z ∈ [5,1, 6,85] (la cinta en z = 6,3);
// calzada z ∈ [7, 14] (y = −0,14). La cámara va alta, sobre la acera de enfrente (z ≈ 16–19), como un dron.
const AB_POS = V(5.6, -0.14, 9.3);                // centro de la autobomba (8,5 × 2,5 m, el morro hacia +X), junto al bordillo
const BOM_SITIOS = [[1.85, 5.75, 'hombre'], [2.75, 5.68, 'hombre_ancho']];              // quietos en la acera, entre la verja y la autobomba
const CUR_SITIOS = [[-3.95, 6.68, 'movil'], [-4.8, 6.6, 'brazos_cruzados'], [-5.65, 6.7, 'manos_boca'], [-6.6, 6.62, 'movil']];   // detrás de la cinta
let CH, F, AB, PH, VELO, HU = {};
const CUR = [], BOMB = [];

// ------------------------------------------------------------------ el móvil (de bomberados_app_comun, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;          // 1 × 2,13 unidades → 7 × 15 cm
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

// ------------------------------------------------------------------ build
async function build() {
  CH = await makeChalet(R, { perro: false, renderer, scene });
  if (!CH.G.parent) scene.add(CH.G); CH.G.updateMatrixWorld(true);
  CH.E.seguir(V(0, 0, 4));
  for (const h of CH.huecos) HU[h.nombre] = h;
  await R.cargarCuerpos();
  AB = R.autobomba({ luces: true }); AB.position.copy(AB_POS); scene.add(AB);
  BOM_SITIOS.forEach(([x, z, cu], i) => {
    const b = R.bombero({ traje: 'marino', cuerpo: cu }); b.G.position.set(x, z < 6.9 ? 0 : -0.14, z); scene.add(b.G);
    mirar(b, x + (i ? 0.8 : -0.6), 0); b.posar('depie', { cabeza: [i ? -0.15 : 0.12, 0.14] }); BOMB.push(b);
  });
  CUR_SITIOS.forEach(([x, z, po], i) => {
    const c = R.curioso({ seed: 61 + i * 9 }); c.G.position.set(x, 0, z); scene.add(c.G);
    mirar(c, -1.8 + i * 0.4, 0); c.posar(po, { cabeza: [0, 0.18] }); CUR.push(c);
  });
  F = makeFuegoCasa(R, { scene, renderer, huecos: CH.huecos, viento: V(1.2, 0, -0.8), seed: 3 });
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL.ph0 = T.no8 - 0.5;                                        // el móvil sube
  TL.tap = [mx(T.queremos1, T.horas, 0.55), T.aproveches + 0.15, T.minuto + 0.02];   // toques en la respuesta buena
  TL.sl = [T.queremos2 - 0.08, T.cada - 0.12];                  // las pantallas que entran (dentro del móvil)
  TL.calorOps = [0, 1, 2, 3].map(i => T.transmision + 0.02 + i * 0.17);
  HELP = { V, T, TL };
  setupCamara();
}

// ------------------------------------------------------------------ cámara: [t, posición, foco, desplazamiento del foco en pantalla, fov]
function setupCamara() {
  const K = [
    [-1.0, V(3.3, 6.2, 18.7), V(-0.4, 6.2, -1.5), 0, 50],
    [0.0, V(3.1, 6.2, 18.4), V(-0.4, 6.2, -1.5), 0, 50],
    [T.riesgo1, V(2.3, 6.4, 17.7), V(-0.6, 6.4, -1.5), 0, 50],
    [T.gases, V(1.6, 6.6, 17.3), V(-0.6, 6.8, -1.5), 0, 52],
    [T.respuesta, V(1.4, 6.8, 17.1), V(-0.4, 6.8, -1.5), 0, 52],
    [T.gas + 0.2, V(1.6, 7.6, 16.6), V(0.4, 6.3, -1.0), -0.34, 46],
    [T.etanol, V(2.0, 8.0, 15.9), V(0.8, 6.5, -1.0), -0.34, 44],
    [T.hidrogeno2 + 0.3, V(1.5, 8.0, 15.9), V(0.6, 6.5, -1.0), -0.34, 44],
    [T.formas + 0.2, V(-1.2, 7.6, 16.6), V(-2.2, 6.1, -0.5), -0.3, 50],
    [T.conduccion, V(-2.5, 7.2, 17.0), V(-2.8, 6.1, -0.5), -0.26, 52],
    [T.radiacion, V(-3.1, 7.0, 17.2), V(-3.0, 6.1, -0.5), -0.26, 54],
    [T.y7 + 0.25, V(-1.0, 6.6, 17.6), V(-0.6, 6.6, -1.5), 0, 52],
    [T.humo2, V(0.4, 6.6, 17.8), V(-0.5, 6.8, -1.5), 0, 52],
    [T.no8, V(0.8, 6.8, 18.0), V(-0.5, 7.0, -1.5), 0, 52],
    [T.end + 1.5, V(2.0, 7.4, 18.4), V(-0.5, 7.2, -1.5), 0, 52],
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

// ------------------------------------------------------------------ el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la marca, más pequeño
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = VELO.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, T.marca - 0.12, 0.6)), kv = e2(pr(t, TL.ph0 - 0.25, 0.8));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.4, kfin), ys = mx(1010, 1232, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
  const hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = 0.64 * kv;
}

// ------------------------------------------------------------------ la pantalla del móvil (la app BOMBERADOS por dentro)
const PREG = [
  { q: '¿Cuál es el mayor factor de riesgo en la mayoría de los incendios?', ops: ['Las llamas', 'El calor', 'El humo', 'Los gases'], ok: 2 },
  { q: '¿Cuál de los siguientes gases posee un mayor rango de inflamabilidad?', ops: ['Metano', 'Butano', 'Hidrógeno', 'Etanol'], ok: 2 },
  { q: 'Las formas de transmisión del calor son:', ops: ['Conducción, sublimación y radiación', 'Conducción, convección y radiación', 'Convección, pirolisis y radiación', 'Conducción, convección y pirólisis'], ok: 1 },
];
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
const OPY = i => 500 + i * 136;
function preguntaApp(x, i, ox, t, luz) {
  const P = PREG[i], W = SCR_W, ok = t > TL.tap[i] + 0.05, kok = bk(pr(t, TL.tap[i] + 0.05, 0.3));
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#0d0e11'; x.fillRect(0, 140, W, SCR_H - 140);
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let a = 12; a < W; a += 26) for (let b = 152; b < SCR_H; b += 26) x.fillRect(a, b, 2, 2);
  rrx(x, 28, 162, 330, 48, 24); x.lineWidth = 3; x.strokeStyle = '#FF7A1A'; x.stroke(); T2(x, 'TEST · TEORÍA DEL FUEGO', 193, 197, 30, '#FF9A4A');
  T2(x, `${i + 1}/3`, W - 32, 197, 34, 'rgba(255,255,255,0.7)', 'right');
  for (let k = 0; k < 3; k++) { rrx(x, 28 + k * 186, 226, 172, 8, 4); x.fillStyle = k <= i ? '#FF7A1A' : 'rgba(255,255,255,0.15)'; x.fill(); }
  // la pregunta
  x.font = '800 40px Inter'; const L = envolver(x, P.q, W - 100);
  rrx(x, 28, 256, W - 56, 50 + L.length * 50, 26); x.fillStyle = 'rgba(21,22,26,0.96)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.13)'; x.stroke();
  L.forEach((s, k) => T2(x, s, 50, 306 + k * 50, 40, '#EEF2F6', 'left', 'Inter', 800));
  // las opciones
  P.ops.forEach((s, k) => {
    const y = OPY(k), bien = ok && k === P.ok, apag = ok && k !== P.ok;
    x.save(); x.globalAlpha = apag ? 0.42 : 1;
    if (bien) { x.translate(W / 2, y + 60); x.scale(0.94 + 0.06 * kok, 0.94 + 0.06 * kok); x.translate(-W / 2, -y - 60); }
    rrx(x, 28, y, W - 56, 120, 24); x.fillStyle = bien ? 'rgba(52,211,153,0.2)' : 'rgba(21,22,26,0.96)'; x.fill();
    x.lineWidth = bien ? 5 : 3; x.strokeStyle = bien ? '#34D399' : 'rgba(255,255,255,0.16)'; x.stroke();
    x.beginPath(); x.arc(84, y + 60, 30, 0, 7); x.fillStyle = bien ? '#34D399' : 'rgba(255,255,255,0.1)'; x.fill();
    if (bien) { x.strokeStyle = '#06140c'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(70, y + 61); x.lineTo(80, y + 72); x.lineTo(99, y + 49); x.stroke(); }
    else T2(x, 'ABCD'[k], 84, y + 75, 42, '#FFFFFF');
    const S = s.toUpperCase(); x.font = '400 52px Bebas';
    if (x.measureText(S).width <= W - 190) T2(x, S, 132, y + 60 + 19, 52, '#FFFFFF', 'left');
    else { x.font = '400 44px Bebas'; envolver(x, S, W - 190).slice(0, 2).forEach((l, j) => T2(x, l, 132, y + 60 + 16 + (j - 0.5) * 44, 44, '#FFFFFF', 'left')); }
    x.restore();
  });
  if (ok) { x.save(); x.globalAlpha = cl(kok); T2(x, '¡CORRECTO!', W / 2, OPY(3) + 200, 60, '#34D399'); x.restore(); }
  // el toque del dedo en la buena
  const kt = pr(t, TL.tap[i] - 0.1, 0.5);
  if (kt > 0 && kt < 1) { const X = W * 0.62, Y = OPY(P.ok) + 60;
    x.beginPath(); x.arc(X, Y, 22 + 70 * kt, 0, 7); x.fillStyle = `rgba(255,122,26,${0.45 * (1 - kt)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 24, 0, 7); x.fillStyle = `rgba(255,255,255,${0.8 * (1 - sm(0.4, 1, kt))})`; x.fill(); }
  x.restore();
  if (luz < 1) { x.fillStyle = `rgba(0,0,0,${0.75 * (1 - luz)})`; x.fillRect(ox, 140, W, SCR_H - 140); }
}
function pintarPantalla(t) {
  const x = PH.x, W = SCR_W, s1 = e3(pr(t, TL.sl[0], 0.4)), s2 = e3(pr(t, TL.sl[1], 0.4));
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#0d0e11'; x.fillRect(0, 0, W, SCR_H);
  if (s1 < 1) preguntaApp(x, 0, -W * 0.3 * s1, t, 1 - s1);
  if (s1 > 0 && s2 < 1) { if (s1 < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(W * (1 - s1) - 18, 140, 18, SCR_H); } preguntaApp(x, 1, W * (1 - s1) - W * 0.3 * s2, t, 1 - s2); }
  if (s2 > 0) { if (s2 < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(W * (1 - s2) - 18, 140, 18, SCR_H); } preguntaApp(x, 2, W * (1 - s2), t, 1); }
  // barra de estado y cabecera (fijas)
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, W, 140);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(W - 69, 21, 29, 14);
  T2(x, 'BOMBERADOS', 36, 112, 50, '#fff', 'left');
  x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 3; i++) x.fillRect(W - 76, 80 + i * 12, 38, 4);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, W, 2);
  PH.tex.needsUpdate = true;
}

const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  CH.set(t, cam, renderer);
  F.set(t, cam, { k: 1 });
  colocarMovil(t);
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', ORANGE2 = '#FF8A3D';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
const pop = (t, t0, d = 0.35) => bk(pr(t, t0, d));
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
function apoyo(lineas, a, y, px = 50, col = '#FFFFFF') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`;
  const w = Math.max(...lineas.map(s => g.measureText(s).width)) + 64, lh = px * 1.1, h = lineas.length * lh + px * 0.42;
  const s = 0.9 + 0.1 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.8)'; g.fill();
  lineas.forEach((l, i) => txt(l, 0, -h / 2 + px * 0.21 + lh * (i + 0.5) + px * 0.36, px, col, 400, 'center', 'Bebas'));
  g.restore();
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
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
// una caja con su línea al punto de la escena; la caja no sale del encuadre ni entra en la franja de los subtítulos (y ≥ 480)
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, 480 + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < 470 && by > p.y) { const s = (470 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: 470 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
// etiqueta de opción: letra en un círculo + texto (est 0 normal · 1 la buena, en verde con ✓ · 2 apagada)
const OPX = 56;
function medidaOp(texto, est) { g.font = `400 ${OPX}px Bebas`; return g.measureText(texto).width + 120 + (est === 1 ? 64 : 0); }
function cajaOp(letra, texto, est, k = 1) {
  const w = medidaOp(texto, est), h = 86, col = est === 1 ? GREEN2 : GOLD2;
  g.save(); g.scale(k, k); if (est === 2) g.globalAlpha *= 0.38;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = est === 1 ? 'rgba(8,34,18,0.94)' : 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  const bx = -w / 2 + 46; g.beginPath(); g.arc(bx, 0, 29, 0, 7); g.fillStyle = col; g.fill();
  txt(letra, bx, 18, 50, '#0A0C10', 400, 'center', 'Bebas');
  txt(texto, bx + 44, 20, OPX, '#FFFFFF', 400, 'left', 'Bebas');
  if (est === 1) check(w / 2 - 40, 1, 1.05, GREEN2);
  g.restore();
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }

// los puntos de la escena
const P_LLAMAS = () => HU.v_alta_izq.centro.clone().add(V(0.1, 0.95, 0.45));
const P_CALOR = () => HU.v_alta_cen.centro.clone().add(V(0, -0.35, 0.15));
const P_GASES = () => V(3.1, 6.3, 0.55);
const COL_BASE = V(-1.2, 7.8, -1.6);
function colPt(y) { const top = F.columnaLocal, k = cl((y - COL_BASE.y) / Math.max(1, top.y - COL_BASE.y)); return COL_BASE.clone().lerp(top, k); }
const P_HUMO = () => colPt(10.2);
// convección: el humo caliente que sube desde el alero de la puerta del balcón (por donde arranca la columna)
const CV = [V(-0.2, 6.5, 0.7), V(-0.45, 8.6, -0.1), V(-0.6, 10.8, -1.2)];
const convPt = s => CV[0].clone().multiplyScalar((1 - s) * (1 - s)).addScaledVector(CV[1], 2 * s * (1 - s)).addScaledVector(CV[2], s * s);

// 2 y 7 · las cuatro etiquetas sobre el fuego
const OPS_FUEGO = [
  ['A', 'LAS LLAMAS', P_LLAMAS, -150, -170, 'llamas'],
  ['B', 'EL CALOR', P_CALOR, 10, 250, 'calor1'],
  ['C', 'EL HUMO', P_HUMO, 150, -90, 'humo1'],
  ['D', 'LOS GASES', P_GASES, 120, 200, 'gases'],
];
function etiquetasFuego(t) {
  const fin1 = T.gas - 0.1, ini2 = T.y7 - 0.05, fin2 = TL.ph0 + 0.1, kC = t > T.c7 - 0.08 ? 1 : 0;
  OPS_FUEGO.forEach(([L, s, P, dx, dy, cue], i) => {
    let a = 0, k = 1, est = 0;
    if (t < fin1 + 0.05) { a = win(t, T[cue] - 0.08, fin1); k = pop(t, T[cue] - 0.08); }
    else if (t > ini2 - 0.05) {
      a = win(t, ini2 + i * 0.09, fin2); k = pop(t, ini2 + i * 0.09);
      if (kC) { est = i === 2 ? 1 : 2; if (i === 2) k = 1 + 0.12 * Math.exp(-Math.pow((t - T.c7 - 0.1) / 0.12, 2)) + 0.06 * Math.exp(-Math.pow((t - T.humo2 - 0.1) / 0.12, 2)); }
    }
    if (a <= 0.01) return;
    rotulo(a, P(), dx, dy, medidaOp(s, est), 86, () => cajaOp(L, s, est, k));
  });
}
// 3–6 · las tarjetas de las preguntas (abajo; el fuego queda arriba)
function tarjeta(a, k, titulo, ops, yBase, colapso = 0, buena = -1, arriba = null) {
  if (a <= 0.01) return;
  const W = 950, pad = 30, lh = 70, rh = 96, gap = 12, n = ops.length;
  const vis = arriba === null ? n : ops.reduce((q, o) => q + e2(cl(o[2] * 1.6)), 0);
  const hT = titulo.length * lh, filas = mx(vis, 1, colapso), h = pad + hT + 18 * Math.min(1, filas) + filas * (rh + gap) - gap * Math.min(1, filas) + pad;
  g.save(); g.globalAlpha = cl(a); g.translate(540, arriba === null ? yBase - h : arriba); const s = 0.88 + 0.12 * k; g.translate(0, h / 2); g.scale(s, s); g.translate(0, -h / 2);
  rr(-W / 2, 0, W, h, 34); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.stroke();
  titulo.forEach((l, i) => txt(l, 0, pad + lh * (i + 0.5) + 22, 64, '#FFFFFF', 400, 'center', 'Bebas'));
  let y = pad + hT + 18;
  ops.forEach(([letra, s2, aop, est], i) => {
    if (aop <= 0.01) return;
    let yy = y + i * (rh + gap); if (colapso > 0 && i === buena) yy = y + mx(i, 0, colapso) * (rh + gap);
    const af = colapso > 0 && i !== buena ? 1 - colapso : 1; if (af <= 0.01) return;
    g.save(); g.globalAlpha = cl(a) * cl(aop) * af * (est === 2 ? 0.36 : 1);
    const kk = bk(cl(aop * 1.3)); g.translate(0, yy + rh / 2); g.scale(0.9 + 0.1 * kk, 0.9 + 0.1 * kk);
    const col = est === 1 ? GREEN2 : GOLD2;
    rr(-W / 2 + 22, -rh / 2, W - 44, rh, 22); g.fillStyle = est === 1 ? 'rgba(61,220,132,0.2)' : 'rgba(255,255,255,0.06)'; g.fill(); g.lineWidth = est === 1 ? 5 : 3; g.strokeStyle = est === 1 ? GREEN2 : 'rgba(255,255,255,0.2)'; g.stroke();
    g.beginPath(); g.arc(-W / 2 + 76, 0, 31, 0, 7); g.fillStyle = col; g.fill(); txt(letra, -W / 2 + 76, 19, 52, '#0A0C10', 400, 'center', 'Bebas');
    let px = 54; g.font = `400 ${px}px Bebas`; while (g.measureText(s2).width > W - 250 && px > 30) { px -= 2; g.font = `400 ${px}px Bebas`; }
    txt(s2, -W / 2 + 126, px * 0.36, px, '#FFFFFF', 400, 'left', 'Bebas');
    if (est === 1) check(W / 2 - 66, 2, 1.15, GREEN2);
    g.restore();
  });
  g.restore();
}
function tarjetaGas(t) {
  const a = win(t, T.gas - 0.25, T.formas - 0.3); if (a <= 0.01) return;
  const ok = t > T.hidrogeno2 - 0.05;
  const ops = [['A', 'METANO', 'metano'], ['B', 'BUTANO', 'butano'], ['C', 'HIDRÓGENO', 'hidrogeno1'], ['D', 'ETANOL', 'etanol']]
    .map(([L, s, c], i) => [L, s, pr(t, T[c] - 0.06, 0.25), ok ? (i === 2 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.gas - 0.25, 0.45), ['¿QUÉ GAS TIENE MAYOR', 'RANGO DE INFLAMABILIDAD?'], ops, 1660, 0, -1, 1046);
}
function tarjetaCalor(t) {
  const a = win(t, T.formas - 0.22, T.y7 - 0.1); if (a <= 0.01) return;
  const ok = t > T.conduccion - 0.05, col = e3(pr(t, T.conduccion - 0.1, 0.4));
  const ops = [['A', 'CONDUCCIÓN, SUBLIMACIÓN Y RADIACIÓN'], ['B', 'CONDUCCIÓN, CONVECCIÓN Y RADIACIÓN'], ['C', 'CONVECCIÓN, PIROLISIS Y RADIACIÓN'], ['D', 'CONDUCCIÓN, CONVECCIÓN Y PIRÓLISIS']]
    .map(([L, s], i) => [L, s, pr(t, TL.calorOps[i], 0.22), ok ? (i === 1 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.formas - 0.22, 0.45), ['LAS FORMAS DE TRANSMISIÓN', 'DEL CALOR SON…'], ops, 1660, col, 1);
}
// 6 · CONDUCCIÓN (por la pared), CONVECCIÓN (el humo caliente sube) y RADIACIÓN (hacia lo de al lado)
function onda(p0, p1, col, a, fase, d = 1) {
  const dx = (p1.x - p0.x) * d, dy = (p1.y - p0.y) * d, L = Math.hypot(dx, dy); if (L < 20) return;
  const nx = -dy / L, ny = dx / L, pts = [];
  for (let i = 0; i <= 44; i++) { const s = i / 44, w = Math.sin(s * L / 46 * 2 * Math.PI - fase) * 13 * Math.min(1, s * 5, (1 - s) * 5 + 0.2); pts.push({ x: p0.x + dx * s + nx * w, y: p0.y + dy * s + ny * w }); }
  flecha(pts, col, 10, 28, a);
}
function transmision(t) {
  const fin = T.y7 - 0.12, ymax = mx(1000, 1330, e3(pr(t, T.conduccion - 0.1, 0.4)));
  // conducción: el calor pasa por la pared, del hueco en llamas hacia el lado
  const ac = win(t, T.conduccion - 0.05, fin);
  if (ac > 0.01) {
    const c = HU.v_alta_izq.centro, y = c.y - 0.25, d = e2(pr(t, T.conduccion - 0.05, 0.4));
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(proj(V(c.x + 0.9 + 1.15 * d * i / 10, y, 0.04)));
    flecha(pts, ORANGE2, 16, 34, ac);
    rotulo(ac, V(c.x + 1.5, y, 0.04), 40, 170, 360, 86, () => { const s = pop(t, T.conduccion - 0.05); g.scale(s, s); etiqueta('CONDUCCIÓN', ORANGE2, 60); }, ymax);
  }
  // convección: el humo caliente sube (flecha por la columna)
  const av = win(t, T.conveccion - 0.05, fin);
  if (av > 0.01) {
    const d = e2(pr(t, T.conveccion - 0.05, 0.45)), pts = [];
    for (let i = 0; i <= 18; i++) { const q = proj(convPt(d * i / 18)); if (q.y < 520) break; pts.push(q); }
    flecha(pts, RED2, 18, 38, av);
    const tip = pts.length > 1 ? { ...pts[pts.length - 1], ok: true } : proj(convPt(0.3));
    rotulo(av, tip, 190, 40, 360, 86, () => { const s = pop(t, T.conveccion - 0.05); g.scale(s, s); etiqueta('CONVECCIÓN', RED2, 60); }, ymax);
  }
  // radiación: ondas desde las llamas hacia lo de al lado (el seto y la casa vecina)
  const ar = win(t, T.radiacion - 0.05, fin);
  if (ar > 0.01) {
    const o = proj(HU.v_alta_izq.centro.clone().add(V(-0.75, 0.3, 0.3))), d = e2(pr(t, T.radiacion - 0.05, 0.4));
    for (const [tx, ty, tz] of [[-8.4, 5.6, 1.2], [-8.4, 3.6, 2.4], [-7.6, 1.6, 3.8]]) onda(o, proj(V(tx, ty, tz)), GOLD2, ar, t * 9, d);
    rotulo(ar, V(-8.0, 3.6, 2.4), 40, 210, 320, 86, () => { const s = pop(t, T.radiacion - 0.05); g.scale(s, s); etiqueta('RADIACIÓN', GOLD2, 60); }, ymax);
  }
}
// 8 · la placa BOMBERADOS y la frase de Adrián
function placa(t) {
  const a = pr(t, T.marca - 0.12, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.12, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  g.font = '400 150px Bebas'; const tw = g.measureText('BOMBERADOS').width, pw = tw + 110, ph = 196;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('BOMBERADOS', 0, 54, 150, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  apoyo(['NO QUEREMOS QUE ESTUDIES MÁS HORAS.', 'QUEREMOS QUE APROVECHES CADA MINUTO.'], pr(t, T.marca + 0.25, 0.35), 756, 46, '#FFFFFF');
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    etiquetasFuego(t);
    transmision(t);
    tarjetaGas(t);
    tarjetaCalor(t);
    // los rótulos grandes (abajo, en TY)
    punchText(['¿EL', 'MAYOR', 'FACTOR', 'DE', 'RIESGO?'], ['RIESGO?'], win(t, -1, T.comenta - 0.1), TY, GOLD2, 104);
    apoyo(['EN LA MAYORÍA DE LOS INCENDIOS'], win(t, -1, T.llamas - 0.1), TY + 150, 48);
    punchText(['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], win(t, T.comenta - 0.1, T.gas - 0.25), TY, GOLD2, 104);
    apoyo(['RESPUESTA AL FINAL'], win(t, T.respuesta - 0.12, T.gas - 0.25), TY + 150, 52);
    punchText(['¿EL', 'MAYOR', 'FACTOR', 'DE', 'RIESGO?'], ['RIESGO?'], win(t, T.y7 - 0.1, T.la7 - 0.1), TY, GOLD2, 104);
    punchText(['LA', 'C:', 'EL', 'HUMO', '✓'], ['C:', 'HUMO', '✓'], win(t, T.la7 - 0.1, TL.ph0 + 0.1), TY, GREEN2, 110);
    placa(t);
  }
  if (window.DBG_MARK) {
    for (const [P, c] of [[P_LLAMAS(), '#f00'], [P_CALOR(), '#fa0'], [P_HUMO(), '#0ff'], [P_GASES(), '#0f0'], [F.columnaLocal, '#f0f'], [COL_BASE, '#fff']]) {
      const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, lookAt, apunta, get CH() { return CH; }, get F() { return F; }, get T() { return T; }, get TL() { return TL; }, get HU() { return HU; }, KEYS: () => KEYS, V, colPt };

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
  } catch (e) { window.failed = 'humo: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
