// «¿Por qué el bombero infla un guante?» (UNE-EN 60903) — versión REALISTA (el giro de Javi, 2 dic: «objetos casi
// indiferenciables de la realidad, mejora de los personajes y el entorno, y que el mensaje enganche»).
// Calle de día con luz y cielo de una foto HDRI (Poly Haven, CC0), asfalto, aceras y fachadas PBR, farolas y objetos
// escaneados, personas MakeHuman vestidas (kit bomberados/plantillas/realismo/), un coche eléctrico empotrado en una farola
// con el capó abierto y sus cables naranjas (coche_ev.js), la autobomba y los curiosos tras la cinta. El bombero, de
// rodillas, infla el guante aislante (guante_obj.js). Sin desenfoque, sin estelas, sin brillos; la cámara siempre en lo que
// pasa y sin cortes. Capa 2D: rótulos de 3–5 palabras abajo (los subtítulos van arriba), datos señalados sobre lo real.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let makeGlove = null, makeEV = null;
try { ({ makeGlove } = await import('./guante_obj.js')); } catch (e) { console.log('aviso: sin guante_obj.js (guante provisional)'); }
try { ({ makeEV } = await import('./coche_ev.js')); } catch (e) { console.log('aviso: sin coche_ev.js (coche provisional)'); }

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

// ------------------------------------------------------------------ renderer (el del kit: tono neutro, sombras suaves, sin posproceso)
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;                                                  // capa 2D de scene.js, encima
R.prepararRenderer(renderer, { exposicion: 0.92 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, W2 / H2, 0.015, 400);

// ------------------------------------------------------------------ el mundo
let E, FF, GLV, CAR, AB, HAZ = () => {}, PEOPLE = [];
const CARPOS = V(0.0, 0, 2.41), CARROT = -0.35;                       // el coche mira a +X con el morro hacia la acera (+Z)
const FFPOS = V(1.15, 0, 0.55), FFROT = Math.PI + 0.32;               // el bombero, de rodillas en la calzada, mirando a cámara
const HANDS = V(0, 0.76, 0.43);                                       // donde sujeta el guante (espacio del cuerpo)
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; }

function stubGlove() {                                               // provisional (si no está guante_obj.js)
  const G = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: 0xd8a428, roughness: 0.4 });
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.16, 24), m); cuff.position.y = 0.08; G.add(cuff);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), m); palm.scale.set(1, 1.1, 0.5); palm.position.y = 0.21; G.add(palm);
  return { G, set(k) { palm.scale.set(1 + 0.3 * k, 1.1 + 0.2 * k, 0.5 + 0.5 * k); }, holeLocal: V(0.02, 0.33, 0.02), labelLocal: V(0, 0.07, 0.055) };
}
function stubEV() {
  const G = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: 0xb9c3cc, roughness: 0.3, clearcoat: 1 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.2, 1.85), m); b.position.y = 0.75; b.castShadow = true; G.add(b);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0xff6a00 })); c.rotation.z = Math.PI / 2; c.position.set(1.7, 1.0, 0); G.add(c);
  return { G, cablesLocal: V(1.7, 1.0, 0), hoodLocal: V(1.6, 1.3, 0), setHazards() {} };
}

async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 1.2, sombraTam: 26 });
  E.seguir(V(1.0, 0, 2.2));
  await R.cargarCuerpos();
  // suelo: calzada, bordillos, aceras
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('acera', { rep: [1, 1] });
  plano(140, 7, asf, 0, 0, 0, 3.5);
  plano(140, 3, acera, 0, 0.14, -5, 2.0); plano(140, 3, acera, 0, 0.14, 5, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(140, 0.15, 0.25, bord, 0, 0.075, -3.55, 0.8); caja(140, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -68; x < 70; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 0); m.receiveShadow = true; scene.add(m); }
  // fachadas (como en la prueba del kit): revoco PBR, ventanas que reflejan el cielo real, balcones, bajos con persiana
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
  let x = -60, k = 0; while (x < 60) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 6.5, -1, k); x += w; k++; }
  x = -60; k = 2; while (x < 60) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, -6.5, 1, k); x += w; k++; }
  // el coche eléctrico, con el morro empotrado en la farola del bordillo de enfrente (la abolladura queda del lado de la acera)
  CAR = makeEV ? makeEV(R, { color: 0xc9d3dc }) : stubEV();
  CAR.G.position.copy(CARPOS); CAR.G.rotation.y = CARROT; scene.add(CAR.G); CAR.G.updateMatrixWorld(true);
  HAZ = on => CAR.setHazards && CAR.setHazards(on);
  const add = async (n, px, pz, ry = 0, s = 1, py = 0.14) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  const post = CAR.G.localToWorld((CAR.postLocal || V(2.3, 0, 0.45)).clone());
  const lamp = await add('street_lamp_01', post.x, post.z, Math.PI + 0.08); lamp.rotation.z = -0.035;      // la farola, algo torcida por el golpe
  for (const lx of [-16, -32, 14, 30]) await add('street_lamp_01', lx, 6.1, Math.PI);
  for (const lx of [-8, 8, 24]) await add('street_lamp_01', lx, -6.1, 0);
  await add('metal_trash_can', -3.2, 6.0, 0.3); await add('utility_box_01', 7.2, 6.1, Math.PI); await add('potted_plant_02', -6.5, 5.9, 0);
  await add('fire_hydrant', 5.2, 4.1, 0.4); await add('power_box_01', -11, -6.2, 0); await add('modular_street_seating', 10.5, -5.4, 0);
  // la autobomba, detrás, con las luces
  AB = R.autobomba({ luces: true }); AB.position.set(-7.8, 0, 0.9); scene.add(AB);
  // cordón de balizamiento en la acera de enfrente
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  const cintaTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d'); for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const cpts = [V(-3.4, 0, 4.35), V(-0.4, 0, 4.4), V(3.4, 0, 4.45), V(6.6, 0, 4.4)];
  cpts.forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, 0.64, p.z); m.castShadow = true; scene.add(m); });
  for (let i = 0; i < cpts.length - 1; i++) {
    const a = cpts[i], b = cpts[i + 1], L = a.distanceTo(b); const t = cintaTex.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
    m.position.set((a.x + b.x) / 2, 1.0, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = true; scene.add(m);
  }
  // curiosos tras la cinta (a más de 3 m de la cámara: de cerca la cara es de maniquí)
  const C = [[1, 'movil', -2.6, 5.0], [2, 'brazos_cruzados', -1.6, 5.4], [3, 'señalando', -0.5, 4.95], [4, 'manos_boca', 0.6, 5.5],
    [5, 'movil', 1.7, 5.05], [6, 'manos_bolsillos', 2.9, 5.6], [7, 'movil', 4.0, 5.1], [9, 'brazos_cruzados', 5.3, 5.5], [10, 'movil', -3.6, 5.6]];
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, 0.14, pz); mirar(c, 1.2 + 0.3 * (s % 3), 1.8);
    c.posar(pose, { hacia: V(0.25, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), -0.05] }); scene.add(c.G); PEOPLE.push(c);
  }
  // el bombero, de rodillas junto al morro, y el guante en sus manos (el guante va pegado a su cuerpo)
  FF = R.bombero({ traje: 'marino', cuerpo: 'hombre' });
  const fp = CAR.G.localToWorld(V(1.75, 0, -1.55)); FF.G.position.set(fp.x, 0, fp.z); FF.G.rotation.y = FFROT; scene.add(FF.G);   // junto a la rueda delantera, del lado de la cámara
  GLV = makeGlove ? makeGlove() : stubGlove();
  FF.G.add(GLV.G);
  // una caja de guantes abierta en el suelo, a su lado
  const maleta = new THREE.Group(); maleta.position.set(fp.x + 0.6, 0, fp.z - 0.3); maleta.rotation.y = 0.5; scene.add(maleta);
  const plas = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.55 });
  const mb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.3), plas); mb.position.y = 0.06; mb.castShadow = mb.receiveShadow = true; maleta.add(mb);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), plas); tapa.position.set(0, 0.2, -0.17); tapa.rotation.x = -1.2; tapa.castShadow = true; maleta.add(tapa);
}

// ------------------------------------------------------------------ tiempos y animación
let T = {}, SH = [];
function shot(t0, fn, tag) { SH.push({ t0, fn, tag }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
const W = (o, p) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
// estado del guante: [hinchado, puño enrollado, a la cara]
function gloveState(t) {
  if (t < T.poreso - 0.3) {                                           // el primero: se infla, y por el agujerito pierde aire
    const up = e3(pr(t, 0.05, T.inflar + 0.45));
    const leak = 1 - 0.38 * e3(pr(t, T.agujerito + 0.25, T.nada - T.agujerito + 0.5));
    return [mx(0.12, 1, up) * leak, mx(0.15, 1, up), 0];
  }
  const up = e3(pr(t, T.poreso - 0.2, T.infla - T.poreso + 0.75));    // otro guante: se infla y se acerca a la visera
  const face = sm(T.infla - 0.2, T.infla + 0.5, t) * (1 - sm(T.tu - 0.1, T.tu + 0.6, t));
  const leak = 1 - 0.3 * sm(T.pierde, T.comenta + 0.6, t);
  return [mx(0.12, 1, up) * leak, mx(0.15, 1, up), face];
}
function poseFF(t) {
  const [k, roll, face] = gloveState(t);
  GLV.set(k, roll);
  const gL = GLV.gripL || V(0.05, 0.05, 0), gR = GLV.gripR || V(-0.05, 0.05, 0);
  const mid = gL.clone().add(gR).multiplyScalar(0.5), ancho = Math.max(0.07, Math.abs(gL.x - gR.x));
  const hands = HANDS.clone().add(V(0, 0.27 * e3(face) + 0.006 * Math.sin(t * 2.1), -0.1 * e3(face)));
  FF.posar('rodilla', { manos: hands, ancho: ancho + 0.02, inclina: 0.2 - 0.12 * face, cabeza: [0, mx(0.42, 0.1, face)] });
  GLV.G.rotation.set(-0.08 - 0.25 * face, 0, 0);
  GLV.G.position.copy(hands).sub(mid.clone().add(V(0, -0.032, 0)).applyEuler(GLV.G.rotation));   // las manos, debajo del puño enrollado (no tapan la etiqueta)
}
function setupTimes() {
  T = { ...CUE, end: END };
  const GC = () => W(GLV.G, V(0, 0.2, 0)), GL = () => W(GLV.G, GLV.labelLocal), GH = () => W(GLV.G, GLV.holeLocal), CB = () => W(CAR.G, CAR.cablesLocal);
  const N = (n, o) => (n || V(0, 0, 1)).clone().transformDirection(o.matrixWorld);          // normal local → mundo
  const GLN = () => N(GLV.labelNormal, GLV.G), GHN = () => N(GLV.holeNormal, GLV.G);
  const look = (tg, off, fov = 38) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
  SH = [];
  // 0 · el guante hinchándose en las manos del bombero; detrás, el coche empotrado y los curiosos
  shot(-1, t => { poseFF(t); return lerpA(look(GC().add(V(0, 0.04, 0)), V(-0.2, 0.08, -1.05)), look(GC().add(V(0, 0.03, 0)), V(-0.17, 0.07, -0.92)), pr(t, 0, T.primero)); }, 'guante');
  // 1 · «lo primero que hace el bombero es…»: se ve todo (coche, bombero, curiosos)
  shot(T.primero - 0.15, t => { poseFF(t); const F = FF.G.position; return lerpA([F.x - 1.35, 1.4, F.z - 2.7, F.x + 0.35, 0.85, F.z + 1.1, 40], [F.x - 1.15, 1.32, F.z - 2.4, F.x + 0.35, 0.85, F.z + 1.0, 40], pr(t, T.primero, 2)); }, 'calle');
  // 2 · «¡inflar un guante!» y «¿por qué?»
  shot(T.inflar - 0.3, t => { poseFF(t); return lerpA(look(GC(), V(-0.09, 0.06, -0.74)), look(GC(), V(-0.07, 0.05, -0.62)), pr(t, T.inflar, T.goma - T.inflar)); }, 'guante');
  // 3 · la etiqueta del puño: «aguanta mil voltios»
  shot(T.goma - 0.3, t => { poseFF(t); return look(GL(), GLN().multiplyScalar(0.27 - 0.03 * pr(t, T.goma, 2)).add(V(-0.03, 0.03, 0))); }, 'etiqueta');
  // 4 · el agujerito: el guante pierde aire
  shot(T.agujerito - 0.3, t => { poseFF(t); const h = GH(); return look(h.clone().add(V(0, -0.012, 0)), GHN().multiplyScalar(0.19 - 0.04 * pr(t, T.agujerito, 2.5)).add(V(-0.03, 0.02, 0)), 34); }, 'agujero');
  // 5 · los cables naranjas del coche
  shot(T.cables - 0.3, t => { poseFF(t); const k = pr(t, T.cables, T.poreso - T.cables), c = CB(), p = W(CAR.G, V(mx(2.05, 1.85, k), mx(1.62, 1.45, k), mx(-0.62, -0.5, k))); return [p.x, p.y, p.z, c.x, c.y, c.z, 40]; }, 'cables');
  // 6 · «por eso, antes de cada uso… se infla»: otro guante, que se acerca a la visera
  shot(T.poreso - 0.3, t => { poseFF(t); return look(W(FF.G, V(0, 0.92, 0.2)), V(-0.2, 0.12, -1.25), 38); }, 'bombero');
  // 7 · la pregunta: el guante pierde un poco de aire (abajo en el plano; las letras van arriba)
  shot(T.tu - 0.3, t => { poseFF(t); const g2 = GC(); return lerpA(look(g2.clone().add(V(0, 0.17, 0)), V(-0.1, 0.05, -1.12)), look(g2.clone().add(V(0, 0.17, 0)), V(-0.08, 0.05, -1.0)), pr(t, T.tu, T.une - T.tu)); }, 'pregunta');
  // 8 · la norma: la etiqueta otra vez
  shot(T.une - 0.3, t => { poseFF(t); return look(GL().add(V(0, 0.04, 0)), GLN().multiplyScalar(0.3).add(V(-0.04, 0.03, 0)), 38); }, 'etiqueta');
  // 9 · ¡mándaselo! y la venta: la cámara se aleja y se ve toda la calle
  shot(T.compartir - 0.25, t => { poseFF(t); const F = FF.G.position, k = e3(pr(t, T.compartir, T.end - T.compartir)); return lerpA([F.x - 1.3, 1.5, F.z - 2.5, F.x + 0.2, 0.9, F.z + 1.2, 40], [F.x - 3.0, 3.2, F.z - 6.6, F.x - 0.2, 1.0, F.z + 1.6, 42], k); }, 'cierre');
}
const MOVE = 0.7;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(SH[i - 1].fn(s.t0), v, u); }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  poseFF(t);
  const v = camVec(t);
  poseFF(t);                                                          // (camVec ha podido posar con otro t)
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  HAZ((t * 1.5) % 1 < 0.5);
}

// ------------------------------------------------------------------ capa 2D (rótulos de 3–5 palabras abajo, palabra clave subrayada; datos señalados sobre lo real)
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  g.font = `400 ${px}px Bebas`; const sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  rr(-Wd / 2 - 40, -px * 0.9, Wd + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0 - 0.1, t0 + 0.08, t) * (1 - sm(t1 - 0.18, t1, t));
function captions(t) {
  const C = [
    [['COCHE', 'ELÉCTRICO'], ['ELÉCTRICO'], -1, T.primero - 0.1, CYAN2],
    [['LO', 'PRIMERO', 'QUE', 'HACE…'], ['PRIMERO'], T.primero - 0.1, T.inflar - 0.1, GOLD2],
    [['¡INFLA', 'UN', 'GUANTE!'], ['¡INFLA', 'GUANTE!'], T.inflar - 0.1, T.porque - 0.1, GOLD2],
    [['AGUANTA', '1.000', 'V'], ['1.000', 'V'], T.mil - 0.05, T.agujerito - 0.05, GREEN2],
    [['UN', 'AGUJERO', '=', 'NADA'], ['AGUJERO', 'NADA'], T.agujerito - 0.05, T.cables - 0.25, RED2],
    [['CABLES', 'NARANJAS'], ['NARANJAS'], T.cables - 0.1, T.ochocientos - 0.05, ORANGE2],
    [['HASTA', '800', 'V'], ['800', 'V'], T.ochocientos - 0.05, T.poreso - 0.05, ORANGE2],
    [['ANTES', 'DE', 'CADA', 'USO…'], ['ANTES'], T.antes - 0.05, T.infla - 0.05, GOLD2],
    [['SE', 'INFLA', 'ANTES', 'DE', 'USAR'], ['INFLA'], T.infla - 0.05, T.tu - 0.1, GOLD2],
    [['PIERDE', 'UN', 'POCO', 'DE', 'AIRE'], ['AIRE'], T.pierde - 0.05, T.comenta - 0.05, RED2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.comenta - 0.05, T.une - 0.1, GOLD2],
    [['CAE', 'EN', 'EL', 'EXAMEN'], ['EXAMEN'], T.cae - 0.05, T.compartir - 0.15, RED2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col);
}
function porQue(t) {                                                 // «¿POR QUÉ?» enorme cuando lo dice
  const a = win(t, T.porque - 0.05, T.goma - 0.2); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a; g.translate(540, 760); const s = 0.75 + 0.25 * bk(pr(t, T.porque - 0.05, 0.35)); g.scale(s, s);
  g.font = '400 210px Bebas'; g.lineWidth = 16; g.strokeStyle = 'rgba(8,10,14,0.85)'; g.textAlign = 'center'; g.strokeText('¿POR QUÉ?', 0, 70);
  txt('¿POR QUÉ?', 0, 70, 210, GOLD2, 400, 'center', 'Bebas'); g.restore();
}
function callout(t, t0, t1, world, text, col, dx = 230, dy = -230) {  // etiqueta con flecha sobre el objeto real
  const a = win(t, t0, t1); if (a <= 0.01 || !world) return;
  const p = proj(world); if (!p.ok) return;
  const k = e3(pr(t, t0 - 0.05, 0.35)), bx = cl(p.x + dx, 170, 910), by = cl(p.y + dy, 520, 1300);
  g.save(); g.globalAlpha = a;
  g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 26 + 6 * (1 - k), 0, 7); g.stroke();
  const ex = mx(p.x, bx, k), ey = mx(p.y, by, k);
  const ang = Math.atan2(by - p.y, bx - p.x), sx = p.x + Math.cos(ang) * 30, sy = p.y + Math.sin(ang) * 30;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
  if (k > 0.6) {
    g.font = '400 84px Bebas'; const w = g.measureText(text).width + 56;
    rr(bx - w / 2, by - 58, w, 100, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke();
    txt(text, bx, by + 22, 84, '#FFFFFF', 400, 'center', 'Bebas');
  }
  g.restore();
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
function normPlate(t) {                                               // «UNE-EN 60903» (la etiqueta del puño, debajo)
  const a = win(t, T.une, T.compartir - 0.15); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a; g.translate(540, 600); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.scale(s, s);
  g.font = '400 120px Bebas'; const w1 = g.measureText('UNE-EN ').width, w2 = g.measureText('60903').width, Wd = w1 + w2 + 90;
  rr(-Wd / 2, -90, Wd, 180, 40); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = RED2; g.lineWidth = 7; g.stroke();
  txt('UNE-EN', -Wd / 2 + 45, 42, 120, 'rgba(244,246,248,0.8)', 400, 'left', 'Bebas'); txt('60903', -Wd / 2 + 45 + w1, 42, 120, '#FFFFFF', 400, 'left', 'Bebas');
  g.restore();
}
function shareCard(t) {                                               // ¡mándaselo!: un avión de papel
  const a = sm(T.compartir - 0.15, T.compartir + 0.1, t) * (1 - sm(T.marca - 0.6, T.marca - 0.35, t)); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a;
  const u = e3(pr(t, T.compartir + 0.1, 0.9)), x = mx(300, 780, u), y = mx(980, 860, u) - 60 * Math.sin(u * Math.PI);
  g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(1.6, 1.6);
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(60, -40); g.lineTo(10, 40); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill();
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(60, -40); g.lineTo(-10, 12); g.closePath(); g.fillStyle = '#d8dde4'; g.fill();
  g.restore();
  punchText(['MÁNDASELO', 'A', 'QUIEN', 'QUIERA', 'SER', 'BOMBERO'], ['BOMBERO'], a, 1180, GOLD2, 76);
  g.restore();
}
const pulse = (t, t0, w = 0.35) => Math.exp(-Math.pow((t - t0) / w, 2));
function closingElite(t) {
  const a = sm(T.marca - 0.35, T.marca - 0.05, t); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(6,8,12,0.35)'; g.fillRect(0, 0, W2, H2);
  const hg = g.createRadialGradient(540, 900, 50, 540, 900, 640); hg.addColorStop(0, 'rgba(8,10,14,0.55)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(0, 300, W2, 1200);
  txt('ESTE TEMA LO TENEMOS EN', 540, 700, 62, '#FFFFFF', 400, 'center', 'Bebas');
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.1, 0.55))) * (1 + 0.06 * pulse(t, T.bomberos + 0.1, 0.2));
  g.save(); g.translate(540, 880); g.scale(s, s);
  g.font = '400 140px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 110, ph = 210;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 50, 140, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  g.globalAlpha = a * sm(T.marca + 0.5, T.marca + 0.9, t);
  txt('enlace en la bio', 540, 1080, 44, 'rgba(226,232,240,0.9)', 600, 'center');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  captions(t);
  porQue(t);
  const gl = GLV && GLV.G.parent ? W(GLV.G, GLV.labelLocal) : null, gh = GLV ? W(GLV.G, GLV.holeLocal) : null, cb = CAR ? W(CAR.G, CAR.cablesLocal) : null;
  callout(t, T.mil - 0.05, T.agujerito - 0.1, gl, '1.000 V', GREEN2, 250, -300);
  callout(t, T.agujerito + 0.05, T.cables - 0.3, gh, 'AGUJERO', RED2, -260, -320);
  callout(t, T.ochocientos - 0.1, T.poreso - 0.1, cb, '800 V', ORANGE2, 200, -360);
  callout(t, T.pierde + 0.2, T.a - 0.15, gh, 'PIERDE AIRE', RED2, -230, -260);
  const q1 = T.une + 0.35;
  card(560, 'A', 'CINTA AISLANTE', win(t, T.a - 0.05, q1 - 0.5));
  card(700, 'B', 'OTRO GUANTE ENCIMA', win(t, T.b - 0.05, q1 - 0.5));
  card(840, 'C', 'LO TIRO', win(t, T.c - 0.05, q1 - 0.5));
  normPlate(t);
  shareCard(t);
  closingElite(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma (un solo pase: sin estelas ni desenfoque)
window.renderAt = async t => {
  update(t);
  renderer.render(scene, cam);
  await overlay(t);
};
window.__cam = t => { update(t); return [cam.position.x, cam.position.y, cam.position.z].map(v => +v.toFixed(2)).concat([+cam.fov.toFixed(1)]); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 4.9);
window.DBG = { scene, cam, THREE, update, get FF() { return FF; }, get GLV() { return GLV; }, get CAR() { return CAR; } };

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
  } catch (e) { window.failed = 'guante: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
