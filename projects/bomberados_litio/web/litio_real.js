// «¿Por qué vuelve a arder?» — el fuego de clase L (ISO 3941:2026, baterías de litio), 7 dic. Escena REALISTA de día: un
// patinete eléctrico ardiendo en la acera, delante de un portal (patinete_obj.js); un bombero lo apaga con el extintor de
// polvo… y la batería vuelve a arder sola, con chorros de fuego (fuego_litio.js). Lupa de rayos X: las pilas de dentro, que
// se calientan solas y encienden la de al lado (makeBateria, en su propia escena). La norma y su letra nueva, L; otro bombero
// la enfría con la manguera mucho rato (vapor). Curiosos tras la cinta, la autobomba con las luces. Sin desenfoque, sin
// estelas, sin brillos; la cámara no para. Todo es función pura de t (el vídeo se renderiza a trozos en muchas máquinas).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let PAM = {}, FUM = {};
try { PAM = await import('./patinete_obj.js'); } catch (e) { console.log('aviso: sin patinete_obj.js (provisional)', e); }
try { FUM = await import('./fuego_litio.js'); } catch (e) { console.log('aviso: sin fuego_litio.js (provisional)', e); }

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

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.95 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 600);

// ------------------------------------------------------------------ el mundo
// Marco (como «el guante»): la calle a lo largo de X, calzada z ∈ [−3,5, 3,5], aceras (a 0,14 m) z ∈ [−6,5, −3,5] y
// [3,5, 6,5], fachadas en z = ±6,5. El portal, en la fachada de z = −6,5 (mira a +Z); el patinete, en la acera, delante.
const SY = 0.14, FZ = -6.5, HDRI_ROT = 0.283;
const PORTAL = V(-0.2, SY, FZ);
const PATPOS = V(0.0, SY, -5.12), PATROT = 0.1;          // el patinete: de perfil a la calle, el morro hacia +X
const B1POS = V(-0.42, SY, -3.72);                         // el del extintor, en la acera, del lado de la calzada
const B2POS = V(2.45, SY, -4.12);                          // el de la manguera, al otro lado
const ABPOS = V(8.7, 0, -1.8);                             // la autobomba, en la calzada, mirando a −X (hacia el portal)
let E, PAT, PP, FU, AB, B1, B2, EXT, BOQ, LANZA, BAT;
const CUR = [];
let AZUL = [], LUZAZUL = null;
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
const enCuerpo = (P, w) => { P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); return P.mesh.worldToLocal(w.clone()); };
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1, padre = scene) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; padre.add(b); return b; }

// --- provisionales (mientras los ayudantes acaban patinete_obj.js y fuego_litio.js): misma API
function stubPatinete() {
  const G = new THREE.Group();
  const gris = new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.6, roughness: 0.45 }), goma = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 });
  const d = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.15), gris); d.position.y = 0.14; d.castShadow = true; G.add(d);
  for (const x of [-0.42, 0.42]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 10, 24), goma); w.position.set(x, 0.115, 0); w.castShadow = true; G.add(w); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 12), gris); st.position.set(0.4, 0.62, 0); st.rotation.z = 0.12; G.add(st);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 10), gris); hb.rotation.x = Math.PI / 2; hb.position.set(0.34, 1.1, 0); G.add(hb);
  return { G, puntos: { cubierta: V(0, 0.17, 0), bateria: V(0, 0.14, 0), rejillas: [{ p: V(0.12, 0.14, 0.077), d: V(0, 0.15, 1).normalize() }, { p: V(-0.18, 0.12, -0.077), d: V(0, 0.1, -1).normalize() }, { p: V(-0.28, 0.13, 0), d: V(-1, 0.2, 0).normalize() }],
    manillar: V(0.34, 1.1, 0), ruedaDel: V(0.42, 0.115, 0), ruedaTras: V(-0.42, 0.115, 0), suelo: V(0, 0, 0) }, set() {} };
}
function stubBateria() {
  const G = new THREE.Group(), n = 40, cel = [], pos = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / 10), c = r % 2 ? 9 - (i % 10) : i % 10;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.065, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a8f86, roughness: 0.4 }));
    m.position.set(-0.0855 + c * 0.019, 0, -0.1 + r * 0.068); G.add(m); cel.push(m); pos.push(m.position.clone());
  }
  return { G, n, celda: i => pos[i].clone(), set(t, calor) { cel.forEach((m, i) => { const k = calor[i] || 0; m.material.color.setHex(k > 0.9 ? 0x1a1410 : 0x2a8f86); m.material.emissive.setRGB(2 * k, 0.6 * k * k, 0); }); } };
}
function stubFuego() {
  const G = new THREE.Group(); const L = new THREE.PointLight(0xff7a2a, 6, 12, 2); G.add(L);
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), new THREE.MeshBasicMaterial({ color: 0xff8c2a })); G.add(m);
  return { G, luces: [L], set(t, c, e) { const k = Math.max(e.llamas ? e.llamas.k : 0, ...(e.chorros || []).map(j => j.k * 0.8)); const p = e.llamas ? e.llamas.p : V(); L.position.copy(p).add(V(0, 0.5, 0.3)); L.intensity = 6 * k; m.position.copy(p).add(V(0, 0.35, 0)); m.scale.setScalar(Math.max(0.001, k)); } };
}

// ------------------------------------------------------------------ objetos pequeños
function makeLanza() {   // lanza de pistola: cuerpo, cabeza con parachoques de goma, empuñadura y palanca (eje +Z hacia delante)
  const G = new THREE.Group();
  const al = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.85, roughness: 0.35 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xa01812, roughness: 0.45, metalness: 0.2 });
  const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24).rotateX(Math.PI / 2), m); c.position.z = z; c.castShadow = true; G.add(c); return c; };
  cyl(0.026, 0.028, 0.2, al, 0.0); cyl(0.032, 0.03, 0.06, rojo, 0.12); cyl(0.05, 0.046, 0.075, goma, 0.185); cyl(0.03, 0.03, 0.05, al, -0.12);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.045), goma); grip.position.set(0, -0.075, -0.06); grip.rotation.x = 0.25; grip.castShadow = true; G.add(grip);
  const pal = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 24, Math.PI), rojo); pal.position.set(0, 0.0, 0.02); pal.rotation.set(0, Math.PI / 2, 0); G.add(pal);
  return G;
}
function makeManguera(pts, r = 0.034, col = 0xb2261c) {
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const m = R.pbr('tela_traje', { color: col, rough: 0.85, rep: [60, 1], normal: 0.6 });
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(60, Math.round(curva.getLength() * 40)), r, 12, false), m);
  tubo.castShadow = tubo.receiveShadow = true; return tubo;
}
// extintor de polvo de 6 kg: botella roja (Ø 15 cm) con etiqueta, válvula cromada con maneta y palanca, manómetro.
// Origen en la empuñadura (donde la agarra la mano); la botella cuelga hacia −Y; la salida de la válvula mira a +Z.
function makeExtintor() {
  const G = new THREE.Group();
  const rojo = new THREE.MeshPhysicalMaterial({ color: 0xb0121a, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd4d6d8, metalness: 1, roughness: 0.22 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xeeebe3, roughness: 0.65 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; G.add(o); return o; };
  const prof = [[0.0, -0.6], [0.04, -0.598], [0.064, -0.588], [0.075, -0.57], [0.075, -0.17], [0.071, -0.14], [0.058, -0.118], [0.036, -0.103], [0.022, -0.098]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(prof, 48), rojo, 0, 0, 0);
  add(new THREE.CylinderGeometry(0.0758, 0.0758, 0.2, 48, 1, true, Math.PI * 0.5 - 1.0, 2.0), blanco, 0, -0.36, 0);          // etiqueta
  const ban = add(new THREE.CylinderGeometry(0.0761, 0.0761, 0.03, 48, 1, true, Math.PI * 0.5 - 1.0, 2.0), new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.6 }), 0, -0.28, 0); ban.castShadow = false;
  add(new THREE.CylinderGeometry(0.022, 0.024, 0.05, 24), cromo, 0, -0.08, 0);                                                    // cuello
  add(new THREE.BoxGeometry(0.045, 0.05, 0.065), cromo, 0, -0.035, 0.008);                                                         // cuerpo de la válvula
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.04, 16).rotateX(Math.PI / 2), cromo, 0, -0.04, 0.055);                           // salida
  add(new THREE.BoxGeometry(0.03, 0.012, 0.13), negro, 0, -0.006, -0.055);                                                          // maneta fija
  const pal = add(new THREE.BoxGeometry(0.028, 0.01, 0.13), cromo, 0, 0.02, -0.05); pal.rotation.x = 0.06;                         // palanca (apretada)
  const man = add(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 24).rotateZ(Math.PI / 2), cromo, 0.03, -0.03, 0.0);              // manómetro (de lado)
  add(new THREE.CircleGeometry(0.017, 24).rotateY(Math.PI / 2), blanco, 0.0367, -0.03, 0.0);
  const verde = add(new THREE.RingGeometry(0.009, 0.014, 20, 1, 0.3, 1.2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2fa84f, roughness: 0.5 }), 0.0372, -0.03, 0.0); verde.castShadow = false;
  void man;
  return { G, salida: V(0, -0.04, 0.075) };
}
// boquilla de la manguera del extintor: tubo rígido y cono de goma (eje +Z hacia delante, origen detrás)
function makeBoquilla() {
  const G = new THREE.Group(), negro = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.7 });
  const prof = [[0.0, 0.0], [0.011, 0.0], [0.012, 0.06], [0.016, 0.075], [0.026, 0.15], [0.028, 0.155], [0.024, 0.156]].map(([x, y]) => new THREE.Vector2(x, y));
  const c = new THREE.Mesh(new THREE.LatheGeometry(prof, 32).rotateX(Math.PI / 2), negro); c.castShadow = true; G.add(c);
  return { G, punta: V(0, 0, 0.156) };
}
// el portal: jambas y dintel de piedra, puerta de aluminio y cristal de dos hojas, montante, escalón, portero automático y farol
function makePortal() {
  const G = new THREE.Group(), x0 = PORTAL.x, z0 = FZ;
  const piedra = R.pbr('caliza', { color: 0xe3dccd, rep: [1, 1] });
  const alu = new THREE.MeshStandardMaterial({ color: 0x3b3833, metalness: 0.85, roughness: 0.38 });
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0xaeb8bf, roughness: 0.03, metalness: 0.0, transparent: true, opacity: 0.3, depthWrite: false });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.2 });
  const W = 1.7, Hh = 2.75;
  caja(0.26, Hh + 0.36, 0.16, piedra, x0 - W / 2 - 0.13, SY + (Hh + 0.36) / 2, z0 + 0.08, 0.6, G);
  caja(0.26, Hh + 0.36, 0.16, piedra, x0 + W / 2 + 0.13, SY + (Hh + 0.36) / 2, z0 + 0.08, 0.6, G);
  caja(W + 0.52, 0.36, 0.18, piedra, x0, SY + Hh + 0.18, z0 + 0.09, 0.6, G);
  caja(W + 0.7, 0.1, 0.5, piedra, x0, SY + 0.05, z0 + 0.25, 0.6, G);                                       // escalón
  // fondo del hueco (la puerta va metida 12 cm)
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshStandardMaterial({ map: vestibulo(), roughness: 0.85 })); fondo.position.set(x0, SY + Hh / 2 + 0.1, z0 + 0.012); G.add(fondo);
  const zp = z0 + 0.04, y0 = SY + 0.1;
  const marco = (w, h, x, y) => { caja(w, 0.05, 0.06, alu, x, y + h / 2 - 0.025, zp, 1, G); caja(w, 0.05, 0.06, alu, x, y - h / 2 + 0.025, zp, 1, G); caja(0.05, h, 0.06, alu, x - w / 2 + 0.025, y, zp, 1, G); caja(0.05, h, 0.06, alu, x + w / 2 - 0.025, y, zp, 1, G); };
  const hh = 2.18, hy = y0 + hh / 2;
  for (const s of [-1, 1]) {
    const cx = x0 + s * W / 4;
    marco(W / 2, hh, cx, hy);
    caja(W / 2 - 0.09, hh - 0.09, 0.012, cristal, cx, hy, zp, 1, G);
    caja(W / 2 - 0.09, 0.22, 0.02, alu, cx, y0 + 0.16, zp + 0.005, 1, G);                                  // zócalo de la hoja
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, W / 2 - 0.2, 16).rotateZ(Math.PI / 2), cromo); bar.position.set(cx, y0 + 1.02, zp + 0.07); bar.castShadow = true; G.add(bar);
    for (const k of [-1, 1]) { const so = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10).rotateX(Math.PI / 2), cromo); so.position.set(cx + k * (W / 4 - 0.12), y0 + 1.02, zp + 0.045); G.add(so); }
  }
  marco(W, Hh - hh - 0.02, x0, y0 + hh + (Hh - hh - 0.02) / 2 + 0.01);                                          // montante
  caja(W - 0.09, Hh - hh - 0.11, 0.012, cristal, x0, y0 + hh + (Hh - hh) / 2, zp, 1, G);
  // portero automático: placa con botones y cámara
  const pl = caja(0.17, 0.34, 0.025, cromo, x0 + W / 2 + 0.42, SY + 1.42, z0 + 0.013, 1, G); pl.material = new THREE.MeshStandardMaterial({ color: 0x9da1a6, metalness: 0.9, roughness: 0.3 });
  const bt = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) caja(0.05, 0.025, 0.008, bt, x0 + W / 2 + 0.385 + j * 0.07, SY + 1.5 - i * 0.04, z0 + 0.028, 1, G);
  caja(0.11, 0.05, 0.01, new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, roughness: 0.05 }), x0 + W / 2 + 0.42, SY + 1.555, z0 + 0.028, 1, G);
  // número del portal (placa esmaltada)
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x2 = c.getContext('2d');
  x2.fillStyle = '#1f3f8a'; x2.fillRect(0, 0, 128, 96); x2.strokeStyle = '#f4f4f0'; x2.lineWidth = 6; x2.strokeRect(7, 7, 114, 82);
  x2.fillStyle = '#f4f4f0'; x2.font = 'bold 60px Arial'; x2.textAlign = 'center'; x2.fillText('14', 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.35 })); num.position.set(x0 + W / 2 + 0.42, SY + 2.25, z0 + 0.012); G.add(num);
  // farol de pared
  const far = new THREE.Group(); far.position.set(x0 - W / 2 - 0.45, SY + 2.45, z0);
  caja(0.1, 0.16, 0.03, alu, 0, 0, 0.015, 1, far); caja(0.03, 0.03, 0.16, alu, 0, 0.02, 0.1, 1, far);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.2, 6), new THREE.MeshPhysicalMaterial({ color: 0xf4efe2, roughness: 0.3, transmission: 0, transparent: true, opacity: 0.85 })); fl.position.set(0, -0.06, 0.2); far.add(fl);
  caja(0.14, 0.03, 0.14, alu, 0, 0.055, 0.2, 1, far); G.add(far);
  return G;
}
// el vestíbulo que se ve tras el cristal del portal (en penumbra): suelo de terrazo, pared, buzones y el arranque de la escalera
function vestibulo() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 412; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 412); gr.addColorStop(0, '#2a2622'); gr.addColorStop(0.62, '#4a423a'); gr.addColorStop(0.64, '#5c5650'); gr.addColorStop(1, '#3a3632'); x.fillStyle = gr; x.fillRect(0, 0, 256, 412);
  x.fillStyle = 'rgba(255,236,200,0.10)'; x.beginPath(); x.ellipse(128, 40, 70, 22, 0, 0, 7); x.fill();               // luz del techo
  x.fillStyle = '#6b5a45'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) x.fillRect(22 + j * 22, 150 + i * 26, 18, 20);   // buzones
  x.fillStyle = '#2c2925'; for (let k = 0; k < 6; k++) x.fillRect(150 + k * 14, 255 - k * 18, 106 - k * 14, 18);                       // escalera
  x.strokeStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(0, 270 + k * 18); x.lineTo(256, 270 + k * 18); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// mancha de hollín bajo el patinete (estaba ardiendo antes de empezar el vídeo)
function makeHollin(r = 0.95) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x2 = c.getContext('2d');
  // mancha de hollín: borde irregular y densidad a parches (ruido de valor con semilla fija), sin lunares
  let s = 7; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const NG = 32, tab = new Float32Array((NG + 1) * (NG + 1)); for (let i = 0; i < tab.length; i++) tab[i] = rn();
  const vn = (x, y) => { const xi = Math.floor(x) % NG, yi = Math.floor(y) % NG, fx = x - Math.floor(x), fy = y - Math.floor(y), u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = tab[yi * (NG + 1) + xi], b = tab[yi * (NG + 1) + xi + 1], c2 = tab[(yi + 1) * (NG + 1) + xi], d = tab[(yi + 1) * (NG + 1) + xi + 1]; return a + (b - a) * u + (c2 - a) * v + (a - b - c2 + d) * u * v; };
  const fbm = (x, y) => 0.5 * vn(x * 4, y * 4) + 0.3 * vn(x * 9 + 5, y * 9 + 3) + 0.2 * vn(x * 21 + 9, y * 21 + 7);
  const im = x2.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const x = i / 256, y = j / 256, rr = Math.hypot((x - 0.5) * 2, (y - 0.5) * 2) + (fbm(x, y) - 0.5) * 0.6;
    const a = (1 - sm(0.2, 0.92, rr)) * (0.35 + 0.65 * fbm(x * 0.8 + 0.31, y * 0.8 + 0.57)) * 0.9;
    im.data[(j * 256 + i) * 4 + 3] = Math.round(cl(a) * 255);
  }
  x2.putImageData(im, 0, 0);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r * 1.3, 2 * r).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b0907, map: tx, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true; return m;
}
// cinta de balizamiento entre dos postes
let CINTA = null;
function cinta(a, b, padre = scene) {
  if (!CINTA) { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d'); for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); } CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; }
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  for (const p of [a, b]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.y + 0.5, p.z); m.castShadow = true; padre.add(m); const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 })); pie.position.set(p.x, p.y + 0.02, p.z); pie.castShadow = true; padre.add(pie); }
  const L = a.distanceTo(b), t = CINTA.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
  // la cinta cae un poco en el centro: tres tramos
  const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), pts = [a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0))];
  const curva = new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]), N = 16, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = curva.getPoint(i / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(i / N, 1, i / N, 0); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = true; padre.add(m);
}

async function build() {
  // el sol (53° de altura en la foto) entra a lo largo de la calle desde +X y algo desde la calzada: la acera y el portal, al
  // sol; las sombras de los edificios de enfrente se quedan en la calzada
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: HDRI_ROT, sombraTam: 30 });
  E.seguir(V(1.5, 0, -3));
  await R.cargarCuerpos();
  // suelo: calzada, bordillos, aceras, pasos de pintura
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('acera', { rep: [1, 1] });
  plano(160, 7, asf, 0, 0, 0, 3.5);
  plano(160, 3, acera, 0, SY, -5, 2.0); plano(160, 3, acera, 0, SY, 5, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(160, 0.15, 0.25, bord, 0, 0.075, -3.55, 0.8); caja(160, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -78; x < 80; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 0); m.receiveShadow = true; scene.add(m); }
  // fachadas: revoco PBR, ventanas que reflejan el cielo real, balcones, bajos con persiana (sin bajos donde va el portal)
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, rep: [1, 1], color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 }), R.pbr('ladrillo', {})];
  const losa = R.pbr('hormigon', { color: 0xd8d4cc });
  const edificio = (x0, w, h, z, dir, k) => {
    const m = fach[k % fach.length];
    caja(w, h, 10, m, x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      const libre = !(dir > 0 && Math.abs(px - PORTAL.x) < 2.6);
      if (libre) { if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6); else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1); }
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) { caja(1.9, 0.12, 0.8, losa, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1); }
      }
    }
  };
  let x = -70, k = 0; while (x < 70) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 6.5, -1, k); x += w; k++; }
  x = -70; k = 2; while (x < 70) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, FZ, 1, k); x += w; k++; }
  scene.add(makePortal());
  // farolas y objetos de la calle
  const add = async (n, px, pz, ry = 0, s = 1, py = SY) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-16, -32, 14, 30]) await add('street_lamp_01', lx, 6.1, Math.PI);
  for (const lx of [-9, 9, 26]) await add('street_lamp_01', lx, -6.1, 0);
  await add('potted_plant_02', PORTAL.x - 1.75, -6.15, 0); await add('metal_trash_can', 2.1, -6.12, 0.3);
  await add('fire_hydrant', -2.7, -3.92, 0.4); await add('utility_box_01', -6.5, 6.1, Math.PI); await add('power_box_01', -11, -6.2, 0);
  await add('modular_street_seating', 11.5, 5.4, 0); await add('potted_plant_02', 4.2, 6.1, 0);
  // la mancha de hollín y el patinete
  const ho = makeHollin(0.9); ho.position.set(PATPOS.x - 0.05, SY + 0.004, PATPOS.z + 0.04); scene.add(ho);
  try { PAT = PAM.makePatinete ? PAM.makePatinete(R, {}) : null; } catch (e) { console.log('aviso: patinete_obj.js falla, provisional', e); PAT = null; }
  if (!PAT) PAT = stubPatinete();
  PAT.G.position.copy(PATPOS); PAT.G.rotation.y = PATROT; scene.add(PAT.G); PAT.G.updateMatrixWorld(true);
  PP = PAT.puntos;
  // la autobomba con las luces (el azul destella: función de t)
  AB = R.autobomba({ luces: true }); AB.position.copy(ABPOS); AB.rotation.y = Math.PI; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 18, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // la cinta: de la fachada al bordillo, a los dos lados
  cinta(V(-3.7, SY, -6.25), V(-3.7, SY, -3.78)); cinta(V(5.0, SY, -6.25), V(5.0, SY, -3.78));
  // curiosos: tras la cinta a los dos lados, y en la acera de enfrente (a más de 3 m de las cámaras cercanas)
  const C = [[61, 'movil', -4.5, -4.35], [62, 'manos_boca', -5.0, -5.4], [63, 'brazos_cruzados', -5.8, -4.7], [64, 'movil', -6.6, -5.6], [73, 'manos_bolsillos', -7.4, -4.6],
    [65, 'movil', 5.8, -4.45], [66, 'señalando', 6.4, -5.5], [67, 'manos_bolsillos', 7.3, -4.9], [74, 'movil', 8.1, -5.7],
    [68, 'movil', -2.2, 4.55], [69, 'brazos_cruzados', -1.0, 5.25], [70, 'manos_boca', 0.3, 4.65], [71, 'movil', 1.6, 5.35], [72, 'movil', 2.9, 4.75]];
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, SY, pz); mirar(c, PATPOS.x + 0.3 * ((s % 3) - 1), PATPOS.z);
    const dd = V(PATPOS.x - px, 0.25, PATPOS.z - pz).normalize(); c.G.updateMatrixWorld(true); dd.applyQuaternion(c.G.quaternion.clone().invert());
    c.posar(pose, { hacia: pose === 'señalando' ? dd : V(0.2, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), 0.05] }); scene.add(c.G); CUR.push(c);
  }
  // el bombero del extintor: la botella en la mano izquierda (a la cadera), la boquilla en la derecha, apuntando a la base de
  // las llamas
  const DECK = PAT.G.localToWorld(PP.cubierta.clone());
  B1 = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); B1.G.position.copy(B1POS); scene.add(B1.G);
  mirar(B1, DECK.x + 0.15, DECK.z);
  B1.posar('depie', { cabeza: [0, 0.32] });
  B1.ik('L', V(0.26, 0.86, 0.12), V(0.6, -0.5, -0.3)); B1.puño('L', 0.8);
  B1.ik('R', V(-0.1, 1.0, 0.46), V(-0.7, -0.5, -0.1)); B1.puño('R', 0.75);
  B1.G.updateMatrixWorld(true);
  EXT = makeExtintor(); scene.add(EXT.G);
  { const wl = B1.mundo('wrist.L'), f = V(Math.sin(B1.G.rotation.y), 0, Math.cos(B1.G.rotation.y)); EXT.G.position.copy(wl).add(V(0, -0.075, 0)).addScaledVector(f, 0.015); EXT.G.rotation.y = B1.G.rotation.y; }
  BOQ = makeBoquilla(); scene.add(BOQ.G);
  { const wr = B1.mundo('wrist.R'), fr = B1.mundo('finger3-1.R'), dir = fr.clone().sub(wr).normalize(); BOQ.G.position.copy(wr).addScaledVector(dir, 0.03).add(V(0, -0.02, 0)); BOQ.G.lookAt(DECK.clone().add(V(0, 0.02, 0))); BOQ.G.updateMatrixWorld(true); }
  { EXT.G.updateMatrixWorld(true); const a = EXT.G.localToWorld(EXT.salida.clone()), b = BOQ.G.localToWorld(V(0, 0, 0)), fb = BOQ.G.localToWorld(V(0, 0, -0.1)).sub(b).normalize();
    const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - 0.22;
    scene.add(makeManguera([a, a.clone().add(V(0, -0.02, 0)).addScaledVector(V(Math.sin(B1.G.rotation.y), 0, Math.cos(B1.G.rotation.y)), 0.06), mid, b.clone().addScaledVector(fb, 0.12).add(V(0, -0.04, 0)), b], 0.011, 0x141414)); }
  // el bombero de la manguera: la lanza con las dos manos, apuntando a la plataforma del patinete
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho', era: false }); B2.G.position.copy(B2POS); scene.add(B2.G);
  mirar(B2, DECK.x, DECK.z);
  B2.posar('sujetar', { manos: V(0, 1.08, 0.44), ancho: 0.16, cabeza: [0, 0.22] });
  LANZA = makeLanza(); scene.add(LANZA);
  { const a = B2.mundo('wrist.L'), b = B2.mundo('wrist.R'), c = a.clone().lerp(b, 0.5); LANZA.position.copy(c).add(V(0, -0.02, 0)); LANZA.lookAt(DECK.clone().add(V(0, 0.45, 0))); LANZA.updateMatrixWorld(true); }
  // la manguera: de la autobomba, por la calzada junto al bordillo, sube a la acera y llega a la lanza
  { const lz = LANZA.localToWorld(V(0, 0, -0.16)), sal = AB.localToWorld(V(-1.9, 0.75, 1.32)), fw = V(Math.sin(B2.G.rotation.y), 0, Math.cos(B2.G.rotation.y));
    const pts = [sal, sal.clone().add(V(0, -0.45, -0.25)), V(sal.x - 0.4, 0.035, -3.28), V(6.0, 0.035, -3.25), V(4.2, 0.04, -3.22), V(3.75, 0.19, -3.55), V(3.45, SY + 0.035, -3.85),
      V(B2POS.x + 0.55, SY + 0.035, B2POS.z + 0.15), B2POS.clone().add(V(0, 0.035, 0)).addScaledVector(fw, -0.35), lz.clone().addScaledVector(fw, -0.25).add(V(0, -0.6, 0)), lz];
    scene.add(makeManguera(pts)); }
  // el fuego, el humo, el polvo, el agua y el vapor
  try { FU = FUM.makeFuegoLitio ? FUM.makeFuegoLitio(R, { scene, renderer, seed: 5, viento: V(0.5, 0, 0.25), suelo: SY, eje: V(Math.cos(PATROT), 0, -Math.sin(PATROT)) }) : null; } catch (e) { console.log('aviso: fuego_litio.js falla', e); FU = null; }
  if (!FU) FU = stubFuego();
  if (FU.G && !FU.G.parent) scene.add(FU.G);
  buildLupa();
}

// ------------------------------------------------------------------ la lupa de rayos X: la batería en su propia escena
let bscene, bcam, rt, hud, hudCam, LUPA, BBOX = null;
function buildLupa() {
  bscene = new THREE.Scene();
  bscene.background = new THREE.Color(0x0c1218);
  bscene.environment = scene.environment; bscene.environmentIntensity = 0.55; bscene.environmentRotation.set(0, HDRI_ROT, 0);
  const key = new THREE.DirectionalLight(0xfff4e8, 2.4); key.position.set(0.5, 1.0, 0.7); bscene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 1.3); rim.position.set(-0.7, 0.6, -0.8); bscene.add(rim);
  bscene.add(new THREE.HemisphereLight(0xdfe8f2, 0x2a2622, 0.5));
  try { BAT = PAM.makeBateria ? PAM.makeBateria({}) : null; } catch (e) { console.log('aviso: makeBateria falla', e); BAT = null; }
  if (!BAT) BAT = stubBateria();
  bscene.add(BAT.G); BAT.G.updateMatrixWorld(true);
  BBOX = new THREE.Box3().setFromObject(BAT.G);
  bcam = new THREE.PerspectiveCamera(30, 1, 0.003, 20);
  const S = Math.round(720 * PRX);
  rt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, samples: 4 });
  hud = new THREE.Scene(); hudCam = new THREE.OrthographicCamera(-W2 / 2, W2 / 2, H2 / 2, -H2 / 2, -10, 10);
  LUPA = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false }));
  hud.add(LUPA);
}
// la cadena: la celda 0 se calienta sola; en «enciende» prende la 1; luego, una tras otra
let CAD = [];
function calorCeldas(t) {
  const n = BAT.n || 40, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = CAD[i]; if (!s) continue;
    let k = 0;
    if (t >= s.t0) k = 0.72 * e2(pr(t, s.t0, s.t1 - s.t0));
    if (t >= s.t1) k = mx(0.72, 1, e3(pr(t, s.t1, 0.12)));
    c[i] = k;
  }
  return c;
}
// la lupa: dónde está (pantalla) y cómo de grande (radio en px)
function lupaEstado(t) {
  const t0 = T.bateria - 0.08, tg = T.por3 - 0.3, t1 = T.por4 - 0.32;
  if (t < t0 || t > t1 + 0.32) return null;
  const ab = bk(pr(t, t0, 0.4)), gr = e3(pr(t, tg, 0.6)), ci = e3(pr(t, t1, 0.3));
  const r = mx(250, 345, gr) * ab * (1 - ci);
  if (r < 2) return null;
  return { cx: 540, cy: mx(770, 800, gr), r, a: cl(ab * 1.5) * (1 - ci) };
}
// cámara de la lupa: el paquete entero; luego se acerca a la celda 0 y sigue el frente de la cadena
function bcamVec(t) {
  const c = BBOX.getCenter(V()), sz = BBOX.getSize(V()), R0 = Math.max(sz.x, sz.z) * 0.98;
  const a0 = -0.5 + 0.08 * (t - T.bateria);
  const lejos = [c.x + R0 * Math.sin(a0), c.y + R0 * 0.95, c.z + R0 * Math.cos(a0), c.x, c.y, c.z];
  // el frente: entre las celdas 0..4 según el tiempo
  const fi = Math.min((BAT.n || 40) - 1, mx(0, 0.75, e2(pr(t, T.enciende - 0.3, 0.7))) + mx(0, 1.4, e2(pr(t, T.lado - 0.3, 0.7)))), i0 = Math.floor(fi), u = fi - i0;   // en la celda 0; al «enciende», hacia la 1; luego sigue el frente
  const p = BAT.celda(i0).lerp(BAT.celda(Math.min((BAT.n || 40) - 1, i0 + 1)), u); BAT.G.localToWorld(p);
  const d = 0.17, a1 = -0.45 + 0.05 * (t - T.celda);
  const cerca = [p.x + d * Math.sin(a1), p.y + d * 0.95, p.z + d * Math.cos(a1), p.x, p.y, p.z];
  const k = e3(pr(t, T.por3 - 0.35, 1.1));
  return lejos.map((v, i) => mx(v, cerca[i], k));
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const HELP = {};
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag, corte = false) { SH.push({ t0, fn, tag, corte }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
// cámara en P; «foco» sale «despl» por debajo del centro (fracción de media pantalla; 0,27 ≈ y 1220 px, entre las tarjetas y el rótulo)
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
let DECK, BATW, NOZ, NOZD, LZP, DECKA, REJ = [], JETS = [];
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };   // destello doble de las luces azules

function estadoFuego(t) {
  const pop = T.pop, enf = T.hay - 0.3;
  const kLl = Math.max(1 - sm(0.3, 1.45, t), sm(pop - 0.02, pop + 0.9, t)) * (1 - sm(T.hay + 0.3, T.se6 + 0.2, t));
  const chorros = [];
  for (const j of JETS) {
    if (t < j.t0) continue;
    const k = 1 - sm(j.t1 - 0.45, j.t1, t);
    if (k <= 0.001) continue;
    const r = REJ[j.r % REJ.length];
    chorros.push({ p: r.p, d: r.d, k: k * j.f, t0: j.t0 });
  }
  const ultPop = JETS.reduce((m, j) => (t >= j.t0 && j.t0 > m ? j.t0 : m), -9);
  const chispas = cl((chorros.length ? 0.35 : 0) + Math.exp(-(t - ultPop) * 4) * 0.8) * (1 - sm(T.hay, T.hay + 0.8, t));
  // humo: oscuro mientras arde el plástico, blanco cuando la batería ventea y con el agua
  const humoK = mx(0.85, 0.62, sm(1.0, 1.8, t)) * (1 - sm(pop - 0.1, pop + 0.4, t)) + sm(pop - 0.1, pop + 0.4, t) * mx(1.0, 0.55, sm(T.hay, T.se6 + 1, t)) * mx(1, 0.75, sm(T.que6, T.compartir, t));
  const oscuro = mx(0.55, 0.12, sm(0.5, 1.6, t)) * (1 - sm(pop - 0.1, pop + 0.3, t)) + sm(pop - 0.1, pop + 0.3, t) * mx(0.42, 0.06, sm(T.hay, T.se6, t));
  const aguaK = sm(enf, enf + 0.25, t) * (1 - sm(T.que6 - 0.15, T.que6 + 0.3, t));
  return {
    llamas: { p: DECK, k: kLl },
    chorros, chispas,
    humo: { p: BATW, k: humoK, oscuro },
    polvo: { p: NOZ, d: NOZD, k: 1, t0: -0.3, t1: T.y1 - 0.2, suelo: sm(0.1, 1.4, t) },
    agua: { p0: LZP, p1: DECKA, k: aguaK, mojado: sm(enf + 0.2, enf + 2.5, t) },
    vapor: { p: DECK, k: sm(enf + 0.15, enf + 0.7, t) * mx(1, 0.35, sm(T.que6, T.que6 + 2.0, t)) },
  };
}
function animar(t) {
  PAT.set && PAT.set(t, { quemado: mx(0.35, 1, sm(0, T.se6, t)), tapaSaltada: sm(T.pop - 0.02, T.pop + 0.07, t) });
  FU.set && FU.set(t, cam, estadoFuego);          // la función entera: el humo y las chispas recuerdan cómo salieron
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (LUZAZUL) LUZAZUL.intensity = 9 * Math.max(f, f2 * 0.6);
}
function setupTimes() {
  T = { ...CUE, end: END };
  T.pop = T.arder - 0.06;
  DECK = PAT.G.localToWorld(PP.cubierta.clone()); BATW = PAT.G.localToWorld(PP.bateria.clone());
  NOZ = BOQ.G.localToWorld(BOQ.punta.clone()); NOZD = DECK.clone().add(V(0, 0.03, 0)).sub(NOZ).normalize();
  LZP = LANZA.localToWorld(V(0, 0, 0.23)); DECKA = DECK.clone().add(V(0, 0.02, 0));
  REJ = (PP.rejillas || []).map(r => ({ p: PAT.G.localToWorld(r.p.clone()), d: r.d.clone().transformDirection(PAT.G.matrixWorld) }));
  if (!REJ.length) REJ = [{ p: BATW.clone(), d: V(0, 0.3, 1).normalize() }];
  // los chorros de fuego: el «pop» de la recaída y los que se encienden con las celdas de la lupa; se apagan con el agua
  const fin = T.hay + 0.4;
  JETS = [{ r: 0, t0: T.pop, t1: fin + 0.5, f: 1 }, { r: 1, t0: T.el1 - 0.05, t1: T.normal, f: 0.9 }, { r: 2, t0: T.solo1 + 0.12, t1: T.lado + 0.05, f: 0.85 },
    { r: 1, t0: T.bateria - 0.06, t1: fin + 0.2, f: 1 }, { r: 3, t0: T.y3 - 0.02, t1: fin, f: 0.8 }, { r: 2, t0: T.lado, t1: fin - 0.2, f: 0.7 }];
  // la cadena de la lupa
  CAD = [];
  CAD[0] = { t0: T.celda - 0.12, t1: T.y3 - 0.04 };
  CAD[1] = { t0: T.y3 - 0.1, t1: T.lado - 0.05 };
  for (let i = 2; i < (BAT.n || 40); i++) { const s = T.lado - 0.25 + (i - 2) * 0.28; CAD[i] = { t0: s, t1: s + 0.55 }; }
  const deck = DECK, b1 = () => B1.mundo('head'), b2 = () => B2.mundo('head'), lz = () => LANZA.localToWorld(V(0, 0, 0.2));
  Object.assign(HELP, { deck, b1, b2, lz, look, lookAt, lerpA, V, PORTAL, ABPOS });   // para probar cámaras (window.CAM_OVR)
  const f1 = V(Math.sin(B1.G.rotation.y), 0, Math.cos(B1.G.rotation.y)), r1 = V(-f1.z, 0, f1.x);   // al frente y a la derecha del bombero 1
  const f2 = V(Math.sin(B2.G.rotation.y), 0, Math.cos(B2.G.rotation.y)), r2 = V(-f2.z, 0, f2.x);
  const tiembla = t => { const a = Math.exp(-Math.max(0, t - T.pop) * 5) * (t > T.pop ? 1 : 0); return V(Math.sin(t * 71) * 0.03 * a, Math.sin(t * 53 + 1) * 0.025 * a, Math.sin(t * 61 + 2) * 0.03 * a); };
  SH = [];
  // 0 · GANCHO: por encima del hombro derecho del bombero que apaga el patinete con el extintor; empuja hacia las llamas y,
  //     en la recaída, la cámara da un respingo
  const homb = B1.mundo('upperarm01.R');
  shot(-1, t => { const k = e2(pr(t, 0, T.no2)), h = homb; const p = h.clone().addScaledVector(f1, mx(-0.85, -0.55, k)).addScaledVector(r1, mx(0.5, 0.4, k)).add(V(0, mx(0.48, 0.36, k), 0)).add(tiembla(t));
    return lookAt(p, deck.clone().add(V(0, mx(0.42, 0.32, k), 0)).add(tiembla(t + 0.3)), mx(48, 44, k)); }, 'gancho', true);
  // 1 · «No es un fuego normal: es su batería de litio»: a ras de acera, junto a la plataforma; se desliza de atrás adelante
  shot(T.no2 - 0.3, t => { const k = e2(pr(t, T.no2 - 0.3, T.por3 - T.no2)), a = mx(0.95, 0.35, k);
    return lookAt(V(deck.x + 1.55 * Math.sin(a), mx(0.42, 0.62, k), deck.z + 1.55 * Math.cos(a)), deck.clone().add(V(0, mx(0.28, 0.42, k), 0)), mx(46, 44, k)); }, 'cerca', true);
  // 2 · la lupa: la cámara sigue girando despacio y sube; el patinete abajo del encuadre
  shot(T.por3 - 0.3, t => { const k = e2(pr(t, T.por3 - 0.3, T.por4 - T.por3)), a = mx(0.35, 0.95, k);
    return lookAt(V(deck.x + mx(1.7, 2.1, k) * Math.sin(a), mx(0.75, 1.05, k), deck.z + mx(1.7, 2.1, k) * Math.cos(a)), deck.clone().add(V(0, mx(0.95, 1.05, k), 0)), 46); }, 'lupa');
  // 3 · «Por eso, desde 2026, la norma le da letra propia: clase L»: el dron sube sobre la calle
  shot(T.por4 - 0.3, t => { const k = e3(pr(t, T.por4 - 0.3, T.y5 - T.por4)); const P = V(mx(1.25, 1.4, k), mx(2.0, 12.5, k), mx(0.8, 3.4, k)), F = V(mx(0.2, 0.5, k), mx(0.5, 0.2, k), mx(-4.9, -4.3, k));
    // con la ficha de la norma en pantalla, el patinete baja al tercio de abajo (entre la ficha y el rótulo): se apunta un poco por encima
    const D = F.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
    const th = 0.112 * e2(pr(t, T.desde - 0.35, 0.7));
    return lookAt(P, F.clone().addScaledVector(U, dist * Math.tan(th)), mx(46, 50, k)); }, 'dron', true);   // sale por el hueco entre los dos bomberos (nadie tapa el patinete)
  // 4 · «Y no basta con ahogar las llamas: hay que enfriarla»: por detrás del bombero de la manguera
  shot(T.y5 - 0.3, t => { const k = e2(pr(t, T.y5 - 0.3, T.se6 - T.y5)), h = b2();
    return lookAt(h.clone().addScaledVector(f2, mx(-1.25, -0.85, k)).addScaledVector(r2, mx(0.72, 0.6, k)).add(V(0, mx(0.3, 0.18, k), 0)), deck.clone().add(V(0, mx(0.45, 0.32, k), 0)), mx(46, 42, k)); }, 'agua', true);
  // 5 · «Se apagan las llamas. ¿Qué haces?»: cerca del patinete que humea, girando
  shot(T.se6 - 0.3, t => { const k = e2(pr(t, T.se6 - 0.3, T.a - T.se6)), a = mx(0.45, 0.8, k), r = mx(2.1, 2.25, k);   // el patinete entero, humeando
    return apunta(V(deck.x + r * Math.sin(a), mx(1.2, 1.38, k), deck.z + r * Math.cos(a)), deck.clone().add(V(0, 0.28, 0)), 0.12, 42); }, 'humea', true);
  // 6 · las tres respuestas: el dron alrededor, el patinete abajo
  shot(T.a - 0.3, t => { const k = e2(pr(t, T.a - 0.3, T.compartir - T.a)), a = mx(0.75, 0.2, k), d = mx(4.2, 4.8, k);   // por el hueco entre los bomberos
    return apunta(V(deck.x + d * Math.sin(a), mx(2.6, 3.4, k), deck.z + d * Math.cos(a)), deck.clone().add(V(0, 0.3, 0)), 0.27, 46); }, 'pregunta', true);
  // 7 · ¡mándaselo! y la marca: el dron se va calle arriba
  shot(T.compartir - 0.3, t => { const k = e3(pr(t, T.compartir - 0.3, T.end - T.compartir)); return lookAt(V(mx(3.2, 8.5, k), mx(4.5, 14, k), mx(3.8, 4.4, k)), V(mx(0.2, -1, k), mx(1.2, 1.0, k), -4.6), mx(48, 52, k)); }, 'cierre', true);
}
const MOVE = 0.7;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0 && !s.corte) { const a = SH[i - 1].fn(s.t0), d = Math.hypot(a[0] - v[0], a[1] - v[1], a[2] - v[2]); if (d < 5) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(a, v, u); } }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  animar(t);
}
let LUPAS = null;   // estado de la lupa en este fotograma (lo usa la capa 2D)
function render3D(t) {
  update(t);
  renderer.render(scene, cam);
  LUPAS = lupaEstado(t);
  if (LUPAS) {
    const v = bcamVec(t); bcam.position.set(v[0], v[1], v[2]); bcam.lookAt(v[3], v[4], v[5]); bcam.updateMatrixWorld();
    BAT.set(t, calorCeldas(t));
    renderer.setRenderTarget(rt); renderer.render(bscene, bcam); renderer.setRenderTarget(null);
    LUPA.position.set(LUPAS.cx - W2 / 2, H2 / 2 - LUPAS.cy, 0); LUPA.scale.setScalar(LUPAS.r);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(hud, hudCam); renderer.autoClear = true;
  }
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A', GRIS2 = '#B9BEC6';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100, tachar = null) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => {
    const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas');
    if (kk && !(tachar && tachar.w === w)) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); }
    if (tachar && tachar.w === w && tachar.k > 0) { g.strokeStyle = col; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 8, -px * 0.25); g.lineTo(x - 8 + (ws[i] + 16) * e3(tachar.k), -px * 0.25 - 10 * e3(tachar.k)); g.stroke(); }
    x += ws[i] + sp;
  });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['APAGAS', 'EL', 'FUEGO'], ['FUEGO'], -1, T.y1 - 0.1, ORANGE2],
    [['Y', 'VUELVE', 'A', 'ARDER'], ['ARDER'], T.y1 - 0.1, T.el1 - 0.1, RED2],
    [['ÉL', 'SOLO'], ['SOLO'], T.el1 - 0.1, T.no2 - 0.3, RED2],
    [['NO', 'ES', 'UN', 'FUEGO', 'NORMAL'], ['NORMAL'], T.no2 - 0.3, T.es2 - 0.12, GOLD2],
    [['ES', 'SU', 'BATERÍA', 'DE', 'LITIO'], ['LITIO'], T.es2 - 0.12, T.por3 - 0.3, CYAN2],
    [['CADA', 'CELDA', 'SE', 'CALIENTA', 'SOLA'], ['SOLA'], T.por3 - 0.3, T.y3 - 0.1, ORANGE2],
    [['Y', 'ENCIENDE', 'LA', 'DE', 'AL', 'LADO'], ['ENCIENDE'], T.y3 - 0.1, T.por4 - 0.3, RED2],
    [['DESDE', '2026'], ['2026'], T.por4 - 0.3, T.norma - 0.2, GOLD2],
    [['LETRA', 'PROPIA:', 'CLASE', 'L'], ['L'], T.norma - 0.2, T.y5 - 0.3, GOLD2],
    [['NO', 'BASTA', 'CON', 'AHOGAR'], ['AHOGAR'], T.y5 - 0.3, T.hay - 0.1, RED2, { w: 'AHOGAR', k: pr(t, T.llamas5 + 0.05, 0.35) }],
    [['HAY', 'QUE', 'ENFRIARLA'], ['ENFRIARLA'], T.hay - 0.1, T.se6 - 0.3, CYAN2],
    [['SE', 'APAGAN', 'LAS', 'LLAMAS'], ['LLAMAS'], T.se6 - 0.3, T.que6 - 0.1, GREEN2],
    [['¿QUÉ', 'HACES?'], ['¿QUÉ', 'HACES?'], T.que6 - 0.1, T.c - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.c - 0.05, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col, ta] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100, ta || null);
}
function callout(t, t0, t1, world, text, col, dx = 230, dy = -230) {
  const a = win(t, t0, t1); if (a <= 0.01 || !world) return;
  const p = proj(world); if (!p.ok) return;
  const k = e3(pr(t, t0 - 0.05, 0.35)), bx = cl(p.x + dx, 170, 910), by = cl(p.y + dy, 480, 1320);
  g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 30 + 8 * (1 - k), 0, 7); g.stroke();
  const ex = mx(p.x, bx, k), ey = mx(p.y, by, k), ang = Math.atan2(by - p.y, bx - p.x);
  g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 34, p.y + Math.sin(ang) * 34); g.lineTo(ex, ey); g.stroke();
  if (k > 0.6) { g.font = '400 72px Bebas'; const w = g.measureText(text).width + 52; rr(bx - w / 2, by - 52, w, 90, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke(); txt(text, bx, by + 20, 72, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
}
function etiqueta(x, y, text, col, px = 48, a = 1, fondo = 'rgba(8,10,14,0.88)') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`; const w = g.measureText(text).width + px * 0.9;
  rr(x - w / 2, y - px * 0.78, w, px * 1.25, px * 0.32); g.fillStyle = fondo; g.fill(); g.lineWidth = 4; g.strokeStyle = col; g.stroke();
  txt(text, x, y + px * 0.27, px, col, 400, 'center', 'Bebas'); g.restore();
}
// LA LUPA: aro, el circulito sobre la plataforma y las dos tangentes; dentro, la celda que se calienta y la flecha a la de al lado
function lupa2D(t) {
  const L = LUPAS; if (!L) return;
  const dp = proj(DECK.clone().add(V(0, -0.02, 0)));
  g.save(); g.globalAlpha = L.a;
  // las tangentes del circulito (r0) al aro (R)
  if (dp.ok) {
    const r0 = 44, dx = L.cx - dp.x, dy = L.cy - dp.y, d = Math.hypot(dx, dy);
    if (d > L.r + r0) {
      const ang = Math.atan2(dy, dx), al = Math.asin(cl((L.r - r0) / d, -1, 1));
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
      for (const s of [-1, 1]) { const a2 = ang + s * (Math.PI / 2 + al); g.beginPath(); g.moveTo(dp.x + Math.cos(a2) * r0, dp.y + Math.sin(a2) * r0); g.lineTo(L.cx + Math.cos(a2) * L.r, L.cy + Math.sin(a2) * L.r); g.stroke(); }
      g.lineWidth = 6; g.beginPath(); g.arc(dp.x, dp.y, r0, 0, 7); g.stroke();
    }
  }
  // el aro
  g.lineWidth = 16; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.beginPath(); g.arc(L.cx, L.cy, L.r + 6, 0, 7); g.stroke();
  g.lineWidth = 8; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.arc(L.cx, L.cy, L.r + 2, 0, 7); g.stroke();
  // dentro: la celda que se calienta sola (aro naranja que late) y la flecha a la de al lado
  const pc = i => { const p = BAT.celda(i); BAT.G.localToWorld(p); const q = p.project(bcam); return { x: L.cx + q.x * L.r, y: L.cy - q.y * L.r }; };
  if (t > T.calienta - 0.1 && t < T.por4 - 0.32) {
    const c0 = pc(0), pulso = 0.5 + 0.5 * Math.sin(t * 9);
    g.save(); g.beginPath(); g.arc(L.cx, L.cy, L.r, 0, 7); g.clip();
    g.strokeStyle = ORANGE2; g.lineWidth = 6; g.globalAlpha = L.a * win(t, T.calienta - 0.1, T.por4 - 0.32);
    g.beginPath(); g.arc(c0.x, c0.y, 46 + 8 * pulso, 0, 7); g.stroke();
    if (t > T.enciende - 0.05) {
      const c1 = pc(1), k = e3(pr(t, T.enciende - 0.05, 0.45));
      const ex = mx(c0.x, c1.x, k), ey = mx(c0.y, c1.y, k), ang = Math.atan2(c1.y - c0.y, c1.x - c0.x);
      g.strokeStyle = RED2; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(c0.x + Math.cos(ang) * 30, c0.y + Math.sin(ang) * 30); g.lineTo(ex - Math.cos(ang) * 22, ey - Math.sin(ang) * 22); g.stroke();
      if (k > 0.5) { g.fillStyle = RED2; g.beginPath(); g.moveTo(ex - Math.cos(ang) * 6, ey - Math.sin(ang) * 6); g.lineTo(ex - Math.cos(ang) * 34 + Math.cos(ang + 1.57) * 16, ey - Math.sin(ang) * 34 + Math.sin(ang + 1.57) * 16); g.lineTo(ex - Math.cos(ang) * 34 - Math.cos(ang + 1.57) * 16, ey - Math.sin(ang) * 34 - Math.sin(ang + 1.57) * 16); g.closePath(); g.fill(); }
    }
    g.restore();
  }
  g.restore();
  // rótulos: arriba qué es; abajo, el nombre del fenómeno y cuántas celdas van
  etiqueta(L.cx, L.cy - L.r - 44, 'DENTRO: PILAS DE LITIO', CYAN2, 50, L.a * win(t, T.bateria + 0.1, T.por4 - 0.32));
  if (t > T.y3 - 0.1) {
    let n = 0; for (let i = 0; i < CAD.length; i++) if (CAD[i] && t >= CAD[i].t1) n++;
    etiqueta(L.cx, L.cy + L.r + 58, `EMBALAMIENTO TÉRMICO · ${Math.max(1, n)} ${n > 1 ? 'CELDAS' : 'CELDA'}`, RED2, 46, L.a * win(t, T.y3 - 0.1, T.por4 - 0.32));
  }
}
// LA NORMA: ficha con las clases de fuego (A, B, C, D, F) y la nueva, L; sello «2026»
const CLASES = [['A', 'SÓLIDOS'], ['B', 'LÍQUIDOS'], ['C', 'GASES'], ['D', 'METALES'], ['F', 'ACEITES']];
function norma(t) {
  const a = win(t, T.desde - 0.12, T.y5 - 0.3); if (a <= 0.01) return;
  const s = 0.86 + 0.14 * bk(cl(a * 1.3)), w = 960, h = 560;
  g.save(); g.globalAlpha = cl(a); g.translate(540, 780); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 28); g.fillStyle = 'rgba(246,242,232,0.97)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke();
  txt('NORMA ISO 3941', -w / 2 + 44, -h / 2 + 78, 60, '#1C1F24', 400, 'left', 'Bebas');
  txt('CLASES DE FUEGO', -w / 2 + 44, -h / 2 + 128, 44, '#5A5F66', 400, 'left', 'Bebas');
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-w / 2 + 44, -h / 2 + 150, w - 88, 3);
  // fila de letras de siempre
  const tw = 150, gap = 22, x0 = -(5 * tw + 4 * gap) / 2, y0 = -h / 2 + 182;
  CLASES.forEach(([L, n], i) => {
    const k = e3(pr(t, T.norma - 0.15 + i * 0.1, 0.3)); if (k <= 0) return;
    const dim = 1 - 0.45 * sm(T.clase - 0.1, T.clase + 0.3, t);
    g.save(); g.globalAlpha = cl(a) * k * dim; g.translate(x0 + i * (tw + gap) + tw / 2, y0 + 75); g.scale(0.7 + 0.3 * bk(k), 0.7 + 0.3 * bk(k));
    rr(-tw / 2, -75, tw, 150, 18); g.fillStyle = '#20242B'; g.fill();
    txt(L, 0, 22, 100, '#FFFFFF', 400, 'center', 'Bebas'); txt(n, 0, 62, 32, '#C9CDD3', 400, 'center', 'Bebas');
    g.restore();
  });
  // la L: nueva, grande, en rojo
  const kl = pr(t, T.clase - 0.08, 0.35);
  if (kl > 0) {
    const sc = mx(1.7, 1, bk(kl));
    g.save(); g.globalAlpha = cl(a) * cl(kl * 2.5); g.translate(0, y0 + 268); g.scale(sc, sc);
    rr(-300, -62, 600, 124, 22); g.fillStyle = '#D0281F'; g.fill();
    txt('L', -228, 40, 118, '#FFFFFF', 400, 'center', 'Bebas');
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-176, -42, 4, 84);
    txt('BATERÍAS DE LITIO', 32, 24, 62, '#FFFFFF', 400, 'center', 'Bebas');
    g.restore();
    etiqueta(250, y0 + 186, 'NUEVA', '#D0281F', 40, cl(a) * cl((kl - 0.4) * 3), 'rgba(255,255,255,0.97)');
  }
  // el sello «2026»
  const sk = pr(t, T.anio - 0.05, 0.3);
  if (sk > 0) {
    const ss = mx(1.6, 1, e3(sk)); g.save(); g.translate(w / 2 - 150, -h / 2 + 92); g.rotate(-0.16); g.scale(ss, ss); g.globalAlpha = cl(a) * cl(sk * 2);
    g.lineWidth = 7; g.strokeStyle = '#D0281F'; rr(-120, -50, 240, 100, 16); g.stroke();
    txt('2026', 0, 22, 74, '#D0281F', 400, 'center', 'Bebas'); g.restore();
  }
  g.restore();
}
// AHOGAR ✗ / ENFRIAR ✓: dos fichas; en la de enfriar, las pilas pasan de rojo a azul
function ahogarEnfriar(t) {
  const t1 = T.se6 - 0.3;
  const ficha = (cx, cy, a, titulo, col, ok, kMarca, dibujo) => {
    if (a <= 0.01) return;
    const s = 0.82 + 0.18 * bk(cl(a * 1.3)), w = 440, h = 300;
    g.save(); g.globalAlpha = cl(a); g.translate(cx, cy); g.scale(s, s);
    rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
    txt(titulo, 0, -h / 2 + 76, 70, '#FFFFFF', 400, 'center', 'Bebas');
    dibujo();
    if (kMarca > 0) {
      const k = e3(kMarca); g.strokeStyle = col; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath();
      if (ok) { g.moveTo(120, 60); g.lineTo(120 + 30 * cl(k * 2), 60 + 30 * cl(k * 2)); if (k > 0.5) g.lineTo(150 + 60 * (k - 0.5) * 2, 90 - 80 * (k - 0.5) * 2); }
      else { g.moveTo(110, 30); g.lineTo(110 + 70 * cl(k * 2), 30 + 70 * cl(k * 2)); if (k > 0.5) { g.moveTo(180, 30); g.lineTo(180 - 70 * (k - 0.5) * 2, 30 + 70 * (k - 0.5) * 2); } }
      g.stroke();
    }
    g.restore();
  };
  const llama = (x, y, sz, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - sz); g.bezierCurveTo(x + sz * 0.7, y - sz * 0.3, x + sz * 0.6, y + sz * 0.5, x, y + sz * 0.55); g.bezierCurveTo(x - sz * 0.6, y + sz * 0.5, x - sz * 0.7, y - sz * 0.3, x, y - sz); g.fill(); };
  const aA = win(t, T.ahogar - 0.1, t1), aE = win(t, T.hay - 0.08, t1);
  const dos = aE > 0.01;
  ficha(dos ? 300 : 540, 690, aA, 'AHOGAR', RED2, false, pr(t, T.llamas5 + 0.05, 0.4), () => {
    // la llama tapada (la tapa baja) … pero las pilas siguen rojas
    llama(-40, 70, 46, ORANGE2); g.fillStyle = '#B9BEC6'; rr(-110, 4 + 20 * (1 - e3(pr(t, T.ahogar, 0.4))), 140, 16, 6); g.fill();
    for (let i = 0; i < 3; i++) { rr(-120 + i * 36, 108, 26, 18, 6); g.fillStyle = RED2; g.fill(); }
  });
  const kf = e3(pr(t, T.enfriarla, T.se6 - T.enfriarla));
  ficha(780, 690, aE, 'ENFRIAR', GREEN2, true, pr(t, T.enfriarla + 0.15, 0.4), () => {
    for (let i = 0; i < 4; i++) { const ki = cl(kf * 1.4 - i * 0.12); const c = [Math.round(mx(255, 72, ki)), Math.round(mx(75, 170, ki)), Math.round(mx(62, 255, ki))]; rr(-150 + i * 62, 30, 46, 92, 10); g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-140 + i * 62, 22, 26, 10); }
  });
}
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 900, h = 120;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  let px = 60; g.font = `400 ${px}px Bebas`; const mw = w - 132 - 30, tw = g.measureText(text).width; if (tw > mw) px = Math.floor(px * mw / tw);
  txt(text, -w / 2 + 132, 22, px, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    captions(t);
    callout(t, T.pop + 0.08, T.no2 - 0.35, DECK.clone().add(V(0, 0.12, 0)), '¿OTRA VEZ?', RED2, 210, -320);
    lupa2D(t);
    norma(t);
    ahogarEnfriar(t);
    const q1 = T.compartir - 0.2;
    card(560, 'A', 'YA ESTÁ: SE ACABÓ', win(t, T.a - 0.05, q1));
    card(700, 'B', 'LO TAPAS CON UNA MANTA', win(t, T.b - 0.05, q1));
    card(840, 'C', 'SIGUES ENFRIANDO', win(t, T.c - 0.05, q1));
    share(t);
    closing(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, H: HELP, get E() { return E; }, get T() { return T; }, get PAT() { return PAT; }, get FU() { return FU; }, get B1() { return B1; }, get B2() { return B2; }, get BAT() { return BAT; }, estadoFuego: t => estadoFuego(t) };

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
  } catch (e) { window.failed = 'litio: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
