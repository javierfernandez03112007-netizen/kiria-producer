// «Para vaciar un garaje inundado… se usa más agua» — la TURBOBOMBA (ficha de Adrián, Notion «VIERNES 4», vídeo 2),
// versión REALISTA como los puntales. Calle de día (HDRI y PBR de Poly Haven, CC0), la rampa de un garaje inundada de agua
// marrón (garaje_obj.js), la autobomba con sus mangueras de 70 mm que bajan al agua, la turbobomba en el fondo
// (turbobomba_obj.js: turbina arriba, eje, rodete abajo, racores Barcelona; vista en corte), bomberos y curiosos del kit.
// Sin desenfoque, sin estelas, sin brillos; la cámara siempre en lo que pasa y sin cortes.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let makeTurbobomba = null, makeGaraje = null, makeRacorBarcelona = null;
try { ({ makeTurbobomba, makeRacorBarcelona } = await import('./turbobomba_obj.js')); } catch (e) { console.log('aviso: sin turbobomba_obj.js (provisional)'); }
try { ({ makeGaraje } = await import('./garaje_obj.js')); } catch (e) { console.log('aviso: sin garaje_obj.js (provisional)'); }

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.92 });
renderer.localClippingEnabled = true;                                 // el corte de la turbobomba
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 400);

// ------------------------------------------------------------------ el mundo
// La fachada con la rampa del garaje está en z = 0 (mira a +Z); acera de z = 0 a 3,5 (a 0,14 m); calzada de 3,5 a 10,5.
const SW = 0.14;
let GA, TB, AB, FF, FF2, HOSES = [], PEOPLE = [], CHORRO = null;
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; }
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
const W = (o, p) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
const Wd = (o, d) => { o.updateMatrixWorld(true); return d.clone().transformDirection(o.matrixWorld); };

function stubGaraje() {
  const G = new THREE.Group(), hor = R.pbr('hormigon', { color: 0xc9c4ba });
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 7.6), hor); ramp.position.set(0, -0.8, -3.3); ramp.rotation.x = -0.18; ramp.receiveShadow = true; G.add(ramp);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x4a3b22, roughness: 0.1, transparent: true, opacity: 0.85 })); agua.position.set(0, -0.25, -5); G.add(agua);
  return { G, pumpLocal: V(0, -1.3, -6), hoseEntryLocal: V(0, -0.25, -3.2), streetDrainLocal: V(-2.2, 0, 3.9), doorLocal: V(0, -0.6, -7), waterLineLocal: V(1.55, -0.25, -4.5), nivel: -0.25, set() {}, setNivel(y) { this.nivel = y; agua.position.y = y; } };
}
function stubTurbo() {
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc8352a, roughness: 0.5 });
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 24), m); a.position.y = 0.3; G.add(a);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 24), m); b.position.y = 0.1; G.add(b);
  return { G, set() {}, port1Local: V(-0.2, 0.3, 0), port2Local: V(0.2, 0.3, 0), port4Local: V(0, 0.1, 0.2), port1Dir: V(-1, 0, 0), port2Dir: V(1, 0, 0), port4Dir: V(0, 0, 1),
    intakeLocal: V(0, 0, 0), turbineLocal: V(0, 0.3, 0), shaftLocal: V(0, 0.2, 0), impellerLocal: V(0, 0.1, 0), handleLocal: V(0, 0.42, 0) };
}
// manguera de 70 mm por una curva (malla fija; el radio se puede «desinflar» con la escala del tubo)
const HOSE_MAT = () => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#d9cfb4'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 256; i += 4) { x.fillStyle = `rgba(120,100,70,${0.08 + 0.06 * Math.sin(i)})`; x.fillRect(0, i, 64, 2); }
  x.fillStyle = 'rgba(200,40,40,0.8)'; x.fillRect(28, 0, 8, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 30);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
};
function manguera(pts, r = 0.036, mat) {
  const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(cu, Math.max(40, pts.length * 24), r, 12, false), mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  m.userData.curve = cu; return m;
}

async function build() {
  const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: -1.29, sombraTam: 30 });
  E.seguir(V(0.5, 0, 0.5));
  await R.cargarCuerpos();
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('acera', { rep: [1, 1] });
  for (const sx of [-1, 1]) {                                          // fuera de la franja del módulo (x ±10)
    plano(60, 6, asf, sx * 40, 0, 6.4, 3.5); plano(60, 3.4, acera, sx * 40, SW, 1.7, 2.0);
  }
  plano(140, 0.4, asf, 0, -0.001, 9.6, 3.5); plano(140, 3, acera, 0, SW, 11.3, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(60, 0.15, 0.25, bord, -40, 0.075, 3.4, 0.8); caja(60, 0.15, 0.25, bord, 40, 0.075, 3.4, 0.8); caja(140, 0.15, 0.25, bord, 0, 0.075, 9.8, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -68; x < 70; x += 6) { if (Math.abs(x) < 12) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 6.4); m.receiveShadow = true; scene.add(m); }
  // edificios vecinos y los de enfrente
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
      if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6);
      else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1);
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) { caja(1.9, 0.12, 0.8, losa, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1); }
      }
    }
  };
  GA = makeGaraje ? await makeGaraje(R, {}) : stubGaraje();
  window.GA = GA;
  GA.G.position.set(0, SW, 0); scene.add(GA.G); GA.G.updateMatrixWorld(true);
  const xw = makeGaraje ? 10.0 : 5.0;                                   // hasta dónde llega la fachada del módulo
  let x = -60, k = 0; while (x < -xw) { const w = Math.min(9 + (k * 37 % 7), -xw - x); edificio(x, w, 12 + (k * 53 % 4) * 3, 0, 1, k); x += w; k++; }
  x = xw; k = 5; while (x < 60) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 0, 1, k); x += w; k++; }
  x = -60; k = 2; while (x < 60) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, 12.8, -1, k); x += w; k++; }
  // la turbobomba en el fondo de la rampa, bajo el agua
  TB = makeTurbobomba ? makeTurbobomba(R, {}) : stubTurbo();
  const pp = W(GA.G, GA.pumpLocal); TB.G.position.copy(pp); TB.G.rotation.set(GA.pendiente ? -Math.atan(GA.pendiente(GA.pumpLocal.z)) : 0, 0.5, 0, 'YXZ'); scene.add(TB.G); TB.G.updateMatrixWorld(true);
  // la autobomba, en la calzada junto a la rampa
  AB = R.autobomba({ luces: true }); AB.position.set(8.2, 0, 6.0); scene.add(AB);
  // las tres mangueras: ida (1), vuelta (2) y la del agua sucia (4) hasta el imbornal
  const mat = HOSE_MAT(), floor = z => GA.pisoY ? SW + GA.pisoY(z) : SW + 0.187 * Math.min(0, z - 0.5);   // suelo de la rampa
  const P1 = W(TB.G, TB.port1Local), P2 = W(TB.G, TB.port2Local), P4 = W(TB.G, TB.port4Local);
  const d1 = Wd(TB.G, TB.port1Dir), d2 = Wd(TB.G, TB.port2Dir), d4 = Wd(TB.G, TB.port4Dir);
  const camino = (xr, Pp, dd) => [V(5.2 + xr * 0.35, 0.95, 4.82), V(4.9 + xr * 0.35, 0.05, 4.45), V(3.0 + xr * 0.2, 0.05, 3.9), V(1.2 + xr * 0.25, SW + 0.04, 2.2), V(0.6 + xr * 0.3, SW + 0.05, 0.4),
    V(0.5 + xr * 0.3, floor(-1.5) + 0.05, -1.5), V(0.35 + xr * 0.3, floor(-3.5) + 0.05, -3.5), Pp.clone().addScaledVector(dd, 0.45).setY(Pp.y + 0.05), Pp.clone().addScaledVector(dd, 0.12), Pp.clone()];
  HOSES.push(manguera(camino(0, P1, d1), 0.036, mat));
  HOSES.push(manguera(camino(1, P2, d2), 0.036, mat));
  const dr = W(GA.G, GA.streetDrainLocal);
  HOSES.push(manguera([P4.clone(), P4.clone().addScaledVector(d4, 0.2), V(-0.4, floor(-4.0) + 0.05, -4.0), V(-0.6, floor(-1.5) + 0.05, -1.5), V(-0.8, SW + 0.05, 0.6), V(-1.6, SW + 0.04, 2.6), dr.clone().add(V(0.25, 0.08, -0.2)), dr.clone().add(V(0, 0.05, 0))], 0.036, mat));
  if (makeRacorBarcelona) {
    const mAlu = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.35 }), mGoma = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 });
    [[TB.port1Local, TB.port1Dir, 0], [TB.port2Local, TB.port2Dir, 1], [TB.port4Local, TB.port4Dir, 2]].forEach(([pl, dl, i]) => {
      const rc = makeRacorBarcelona(mAlu, mGoma), p = W(TB.G, pl), d = Wd(TB.G, dl).negate();
      rc.position.copy(p); rc.quaternion.setFromUnitVectors(V(0, 0, 1), d); rc.rotateZ(Math.PI / 2); scene.add(rc); HOSES[i].userData.racor = rc;
    });
  }
  { const dr = W(GA.G, GA.streetDrainLocal), a = dr.clone().add(V(0.25, 0.1, -0.2)), cu = new THREE.CatmullRomCurve3([a, a.clone().lerp(dr, 0.5).add(V(0, 0.03, 0)), dr.clone().add(V(-0.05, -0.02, 0.05))]);
    const ct = document.createElement('canvas'); ct.width = 64; ct.height = 128; const x2 = ct.getContext('2d'); x2.fillStyle = '#5a4528'; x2.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 90; i++) { x2.fillStyle = `rgba(${150 + (i * 37) % 80},${120 + (i * 23) % 60},80,0.35)`; x2.fillRect((i * 29) % 64, (i * 53) % 128, 3 + i % 5, 10 + i % 14); }
    const tx = new THREE.CanvasTexture(ct); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 3);
    CHORRO = new THREE.Mesh(new THREE.TubeGeometry(cu, 24, 0.03, 10, false), new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.15, transparent: true, opacity: 0.9 })); scene.add(CHORRO); }
  if (GA.sumergir) { GA.sumergir(TB.G); HOSES.forEach(h => GA.sumergir(h)); HOSES.forEach(h => h.userData.racor && GA.sumergir(h.userData.racor)); }
  // bomberos: uno en lo alto de la rampa sujetando las mangueras; otro junto a la autobomba
  FF = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); FF.G.position.set(-1.25, SW, 1.05); mirar(FF, -0.3, -3); FF.posar('agachado', { manos: V(0, 0.32, 0.5) }); scene.add(FF.G);
  FF2 = R.bombero({ era: false, traje: 'marino', cuerpo: 'hombre_alto' }); FF2.G.position.set(6.4, 0, 4.2); mirar(FF2, 0.4, -1); FF2.posar('señalando', { hacia: V(0.1, 0.1, 1) }); scene.add(FF2.G);
  // curiosos en la acera, detrás de la cinta
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  const cintaTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d'); for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const cpts = [V(-3.6, 0, 0.3), V(-3.6, 0, 3.3)];
  cpts.forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, 0.5 + SW, p.z); m.castShadow = true; scene.add(m); });
  { const a = cpts[0], b = cpts[1], L = a.distanceTo(b); const t = cintaTex.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
    m.position.set(a.x, 1.0, (a.z + b.z) / 2); m.rotation.y = Math.PI / 2; m.castShadow = true; scene.add(m); }
  const C = [[1, 'movil', -4.2, 0.9], [2, 'brazos_cruzados', -4.8, 1.6], [3, 'señalando', -4.3, 2.5], [4, 'manos_boca', -5.4, 1.1], [5, 'movil', -5.1, 2.8], [6, 'manos_bolsillos', -6.0, 2.0], [7, 'movil', -4.5, 3.2]];
  for (const [s, pose, px, pz] of C) { const c = R.curioso({ seed: s }); c.G.position.set(px, SW, pz); mirar(c, 0.5, -1.5); c.posar(pose, { hacia: V(0.4, -0.1, 1) }); scene.add(c.G); PEOPLE.push(c); }
  const add = async (n, px, pz, ry = 0, s = 1, py = SW) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-14, 14, 30]) await add('street_lamp_01', lx, 3.0, Math.PI);
  await add('metal_trash_can', -8.5, 2.9, 0.3); await add('fire_hydrant', -7.0, 3.1, 0.4);
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag) { SH.push({ t0, fn, tag }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
function vueltas(t) {                                                // giro acumulado (determinista): 1,8 vueltas/s tras arrancar en 1 s
  const a = T.bomba - 0.5, d = 1.0, w = 1.8;
  if (t < a) return 0; if (t < a + d) return w * (t - a) * (t - a) / (2 * d); return w * (d / 2 + (t - a - d));
}
function estado(t) {
  const rps = 1.8 * sm(T.bomba - 0.5, T.bomba + 0.5, t);
  const corte = e3(pr(t, T.arriba - 0.1, 0.8)) * (1 - e3(pr(t, T.diez - 0.6, 0.5))) + e3(pr(t, T.a - 0.4, 0.6)) * (1 - e3(pr(t, T.compartir - 0.4, 0.4)));
  let res = null;
  if (t > T.turbina - 0.3 && t < T.eje - 0.2) res = 'turbina'; else if (t > T.eje - 0.1 && t < T.abajo - 0.1) res = 'eje'; else if (t > T.abajo - 0.1 && t < T.limpia - 0.2) res = 'bomba';
  return { rps, corte, res };
}
function animar(t) {
  const s = estado(t);
  TB.set && TB.set(t, { turbina: s.rps, vueltas: vueltas(t), corte: s.corte, resaltar: s.res });
  if (CHORRO) { CHORRO.material.map.offset.y = -t * 2.2; CHORRO.visible = t > T.bomba + 0.5; }
  const h4 = HOSES[2], vis = s.corte < 0.05; if (h4) { h4.visible = vis; if (h4.userData.racor) h4.userData.racor.visible = vis; }
  GA.setNivel && GA.setNivel(mx(-0.25, -0.4, e3(pr(t, T.diez - 0.3, T.examen - T.diez))));
}
function setupTimes() {
  T = { ...CUE, end: END };
  const PU = () => W(TB.G, TB.turbineLocal).lerp(W(TB.G, TB.impellerLocal), 0.5);
  const TU = () => W(TB.G, TB.turbineLocal), IM = () => W(TB.G, TB.impellerLocal), SHF = () => W(TB.G, TB.shaftLocal);
  const lado = () => Wd(TB.G, V(0, 0, 1)).setY(0).normalize();        // de frente al corte (el lado abierto mira a +Z local)
  SH = [];
  // 0 · «para vaciar un garaje inundado…»: desde la acera, la rampa inundada con las mangueras que bajan
  shot(-1, t => lerpA([0.45, SW + 1.9, 2.5, 0.0, SW - 0.95, -4.2, 44], [0.4, SW + 1.75, 2.0, 0.0, SW - 1.0, -4.4, 44], pr(t, 0, T.mas)), 'rampa');
  // 1 · «…se usa MÁS agua»: la autobomba y sus mangueras que van a la rampa
  shot(T.mas - 0.3, t => lerpA([-1.8, 2.5, 1.4, 5.6, 0.8, 4.9, 46], [-1.5, 2.4, 1.7, 5.5, 0.8, 4.9, 46], pr(t, T.mas, 1.5)), 'autobomba');
  // 2 · «esta bomba no tiene motor»: bajo el agua, la turbobomba en el fondo
  shot(T.bomba - 0.3, t => { const p = PU(); return lerpA(look(p, lado().multiplyScalar(1.1).add(V(0.25, 0.25, 0))), look(p, lado().multiplyScalar(0.95).add(V(0.2, 0.2, 0))), pr(t, T.bomba, 3)); }, 'bomba');
  // 3 · «arriba… mueve una turbina»: se abre el corte y nos acercamos a la turbina
  shot(T.arriba - 0.3, t => { const p = TU(); return lerpA(look(p, lado().multiplyScalar(0.62).add(V(0.12, 0.1, 0)), 38), look(p, lado().multiplyScalar(0.5).add(V(0.1, 0.08, 0)), 38), pr(t, T.arriba, 4)); }, 'turbina');
  // 4 · «un eje la une a la bomba de abajo, que saca el agua sucia»: bajamos por el eje al rodete
  shot(T.eje - 0.3, t => { const k = e3(pr(t, T.eje, T.abajo - T.eje + 0.4)); const p = SHF().lerp(IM(), k); return look(p, lado().multiplyScalar(0.58).add(V(0.12, 0.06, 0)), 38); }, 'eje');
  // 5 · «y la limpia vuelve al camión»: la boca 2 con su manguera
  shot(T.limpia - 0.3, t => { const p2 = W(TB.G, TB.port2Local), d2 = Wd(TB.G, TB.port2Dir); return look(PU().addScaledVector(d2, 0.15), lado().multiplyScalar(1.0).add(V(0, 0.18, 0)).addScaledVector(d2, 0.3), 42); }, 'vuelta');
  // 6 · «va sumergida, así que no aspira»: más lejos, con la superficie del agua por encima
  shot(T.sumergida - 0.3, t => { const p = PU().add(V(0, 0.35, 0)); return lerpA(look(p, lado().multiplyScalar(1.05).add(V(0.25, -0.12, 0)), 46), look(p, lado().multiplyScalar(1.2).add(V(0.25, -0.16, 0)), 46), pr(t, T.sumergida, 3)); }, 'sumergida');
  // 7 · «a diez bares, 1.500 L/min»: fuera, el agua sucia sale al imbornal y la rampa se vacía
  shot(T.diez - 0.3, t => { const dr = W(GA.G, GA.streetDrainLocal); return lerpA(look(dr.clone().add(V(-0.3, 0.1, -0.4)), V(1.1, 1.5, 2.0), 44), look(dr.clone().add(V(-0.3, 0.1, -0.4)), V(0.95, 1.35, 1.8), 44), pr(t, T.diez, 4)); }, 'imbornal');
  // 8 · «si el camión deja de mandar agua»: la manguera de ida, en la autobomba; luego la pregunta, bajo el agua
  shot(T.examen - 0.3, t => { const h = HOSES[0].userData.curve.getPoint(0.1); return lerpA(look(h, V(0.8, 1.6, -2.5), 42), look(h, V(0.7, 1.45, -2.25), 42), pr(t, T.examen, 2.5)); }, 'ida');
  shot(T.a - 0.35, t => { const p = PU().add(V(0, 0.2, 0)); return lerpA(look(p, lado().multiplyScalar(1.15).add(V(0.2, 0.0, 0)), 44), look(p, lado().multiplyScalar(1.0).add(V(0.2, 0.0, 0)), 44), pr(t, T.a, 5)); }, 'pregunta');
  // 9 · ¡mándaselo! y la marca: la calle entera
  shot(T.compartir - 0.3, t => lerpA([-1.2, 2.0, 7.0, 0.6, 0.6, 0.0, 44], [-2.6, 4.0, 11.5, 0.4, 0.8, 0.0, 46], e3(pr(t, T.compartir, T.end - T.compartir))), 'cierre');
}
const MOVE = 0.75;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(SH[i - 1].fn(s.t0), v, u); }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  GA.set && GA.set(t, cam);
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A', BROWN2 = '#C8945A';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  g.font = `400 ${px}px Bebas`; const sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['GARAJE', 'INUNDADO'], ['INUNDADO'], -1, T.mas - 0.1, CYAN2],
    [['¿MÁS', 'AGUA?'], ['AGUA?'], T.mas - 0.05, T.bomba - 0.1, GOLD2],
    [['SIN', 'MOTOR'], ['MOTOR'], T.motor - 0.05, T.arriba - 0.1, RED2],
    [['EL', 'AGUA', 'LA', 'MUEVE'], ['MUEVE'], T.mueve - 0.05, T.arriba - 0.1, CYAN2],
    [['AGUA', 'A', 'PRESIÓN'], ['PRESIÓN'], T.presion - 0.05, T.turbina - 0.1, CYAN2],
    [['MUEVE', 'LA', 'TURBINA'], ['TURBINA'], T.turbina - 0.05, T.eje - 0.1, CYAN2],
    [['UN', 'EJE'], ['EJE'], T.eje - 0.05, T.abajo - 0.1, GOLD2],
    [['SACA', 'EL', 'AGUA', 'SUCIA'], ['SUCIA'], T.saca - 0.05, T.limpia - 0.1, BROWN2],
    [['LA', 'LIMPIA', 'VUELVE'], ['VUELVE'], T.limpia - 0.05, T.sumergida - 0.1, CYAN2],
    [['SUMERGIDA', '·', 'SIN', 'CEBAR'], ['SUMERGIDA', 'CEBAR'], T.sumergida - 0.05, T.diez - 0.1, GREEN2],
    [['10', 'BAR', '→', '1.500', 'L/MIN'], ['10', '1.500'], T.diez - 0.05, T.examen - 0.1, ORANGE2],
    [['CAE', 'EN', 'EL', 'EXAMEN'], ['EXAMEN'], T.examen - 0.05, T.deja - 0.05, RED2],
    [['SI', 'DEJA', 'DE', 'MANDAR', 'AGUA…'], ['AGUA…'], T.deja - 0.05, T.comenta - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.comenta - 0.05, T.compartir - 0.15, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col);
}
function callout(t, t0, t1, world, text, col, dx = 230, dy = -230) {
  const a = win(t, t0, t1); if (a <= 0.01 || !world) return;
  const p = proj(world); if (!p.ok) return;
  const k = e3(pr(t, t0 - 0.05, 0.35)), bx = cl(p.x + dx, 170, 910), by = cl(p.y + dy, 480, 1320);
  g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 24 + 6 * (1 - k), 0, 7); g.stroke();
  const ex = mx(p.x, bx, k), ey = mx(p.y, by, k), ang = Math.atan2(by - p.y, bx - p.x);
  g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 28, p.y + Math.sin(ang) * 28); g.lineTo(ex, ey); g.stroke();
  if (k > 0.6) { g.font = '400 72px Bebas'; const w = g.measureText(text).width + 52; rr(bx - w / 2, by - 52, w, 90, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke(); txt(text, bx, by + 20, 72, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
}
function arrow2(x0, y0, x1, y1, col, a, w = 14) {
  const an = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); if (L < 40) return;
  g.save(); g.globalAlpha = a; g.translate(x0, y0); g.rotate(an); g.fillStyle = col; g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - 36, -w / 2); g.lineTo(L - 36, -w * 1.6); g.lineTo(L, 0); g.lineTo(L - 36, w * 1.6); g.lineTo(L - 36, w / 2); g.lineTo(0, w / 2); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function flujo(t, t0, t1, pLocal, dLocal, entra, col, lab) {          // flecha del agua en una boca (entra o sale)
  const a = win(t, t0, t1); if (a <= 0.01) return;
  const p = W(TB.G, pLocal), d = Wd(TB.G, dLocal), far = p.clone().addScaledVector(d, 0.35);
  const P = proj(p), F = proj(far); if (!P.ok || !F.ok) return;
  const k = (t * 1.6) % 1, off = 18 * Math.sin(k * Math.PI * 2);
  if (entra) arrow2(F.x, F.y + off * 0, P.x, P.y, col, a); else arrow2(P.x, P.y, F.x, F.y, col, a);
  if (lab) { const x = cl(F.x, 160, 920), y = cl(F.y - 70, 480, 1340); g.save(); g.globalAlpha = a; g.font = '400 64px Bebas'; const w = g.measureText(lab).width + 44; rr(x - w / 2, y - 46, w, 80, 20); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke(); txt(lab, x, y + 18, 64, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
}
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 860, h = 120;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  txt(text, -w / 2 + 132, 22, 60, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  captions(t);
  callout(t, T.turbina - 0.05, T.eje - 0.15, W(TB.G, TB.turbineLocal), 'TURBINA', CYAN2, 230, -260);
  callout(t, T.eje - 0.05, T.abajo - 0.15, W(TB.G, TB.shaftLocal), 'EJE', GOLD2, 230, -230);
  callout(t, T.abajo - 0.05, T.limpia - 0.15, W(TB.G, TB.impellerLocal), 'BOMBA', BROWN2, 230, -230);
  flujo(t, T.presion - 0.05, T.eje - 0.15, TB.port1Local, TB.port1Dir, true, CYAN2, '1 · ENTRA');
  flujo(t, T.saca - 0.05, T.limpia - 0.15, TB.intakeLocal, V(0, -1, 0), true, BROWN2, '3 · SUCIA');
  flujo(t, T.sucia - 0.05, T.limpia - 0.15, TB.port4Local, TB.port4Dir, false, BROWN2, '4 · SALE');
  flujo(t, T.limpia - 0.05, T.sumergida - 0.15, TB.port2Local, TB.port2Dir, false, CYAN2, '2 · VUELVE');
  // «si el camión deja de mandar agua»: la manguera de ida, sin agua
  callout(t, T.deja - 0.05, T.a - 0.4, HOSES[0] ? HOSES[0].userData.curve.getPoint(0.1) : null, '✕ SIN AGUA', RED2, -240, -300);
  const q1 = T.compartir - 0.2;
  card(560, 'A', 'SIGUE ACHICANDO', win(t, T.a - 0.05, q1));
  card(700, 'B', 'SE PARA', win(t, T.b - 0.05, q1));
  card(840, 'C', 'ASPIRA SOLA', win(t, T.c - 0.05, q1));
  share(t);
  closing(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { update(t); renderer.render(scene, cam); await overlay(t); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 5.0);
window.DBG = { scene, cam, THREE, update, get TB() { return TB; }, get GA() { return GA; } };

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
  } catch (e) { window.failed = 'turbobomba: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
