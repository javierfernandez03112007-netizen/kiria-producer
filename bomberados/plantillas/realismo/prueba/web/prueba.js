// Escena de prueba del kit de realismo: calle de día (HDRI real + PBR), autobomba, 2 bomberos y 8 curiosos.
// PROJ=bomberados/plantillas/realismo/prueba FPS=1 node bomberados/plantillas/pregunta/capture.mjs <out> 0,1,2,3,4,5
// Cada segundo t es un plano distinto (6 planos); window.TIEMPOS guarda lo que tarda cada render.
import * as THREE from 'three';
import * as R from '../../realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 0.9 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, W2 / H2, 0.05, 400);
window.TIEMPOS = [];

const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
function plano(w, d, mat, x, y, z, m = 1) { const g = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1) { const g = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; }

async function build() {
  const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 2.2, sombraTam: 34 });
  E.seguir(V(-5, 0, 2));
  await R.cargarCuerpos();
  // suelo: calzada, bordillos, aceras, plaza
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('acera', { rep: [1, 1] }), bald = R.pbr('baldosa', { rep: [1, 1] });
  plano(120, 7, asf, 0, 0, 0, 3.5);
  plano(120, 3, acera, 0, 0.14, -5, 2.0); plano(120, 3, acera, 0, 0.14, 5, 2.0); plano(120, 12, bald, 0, 0.14, 12.5, 2.5);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(120, 0.15, 0.25, bord, 0, 0.075, -3.55, 0.8); caja(120, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8);
  // marcas viales
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -58; x < 60; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 0); m.receiveShadow = true; scene.add(m); }
  // fachadas: revoco PBR, ventanas de cristal que reflejan el cielo real, balcones, bajos con persiana
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, rep: [1, 1], color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 }), R.pbr('ladrillo', {})];
  const edificio = (x0, w, h, z, dir, k) => {
    const m = fach[k % fach.length];
    caja(w, h, 10, m, x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      // bajo: persiana o escaparate
      if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6);
      else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1);
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) {
          caja(1.9, 0.12, 0.8, R.pbr('hormigon', { color: 0xd8d4cc }), px, py - 1.0, z + dir * 0.4, 1);
          caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1);
        }
      }
    }
  };
  let x = -60, k = 0; while (x < 60) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, -6.5, 1, k); x += w; k++; }
  x = -60; k = 2; while (x < 60) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, 18.5, -1, k); x += w; k++; }
  // mobiliario urbano escaneado (Poly Haven)
  const add = async (n, x, z, ry = 0, s = 1, y = 0.14) => { const o = await R.objeto(n); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  await add('fire_hydrant', -5.5, 4.05, 0.4);
  for (const lx of [-22, -6, 10, 26]) await add('street_lamp_01', lx, 6.2, Math.PI);
  for (const lx of [-14, 2, 18]) await add('street_lamp_01', lx, -6.1, 0);
  await add('metal_trash_can', -8.2, 6.0, 0.3); await add('utility_box_01', 6, -6.2, 0); await add('modular_street_seating', 1.5, 12.5, 0);
  await add('power_box_01', 14, 6.3, Math.PI); await add('potted_plant_02', -15, 9, 0); await add('potted_plant_02', 3.5, 9.2, 1);
  await add('concrete_road_barrier', 9.5, 2.6, 0.1, 1, 0); await add('concrete_road_barrier', 11.6, 2.7, -0.05, 1, 0);
  // autobomba
  const ab = R.autobomba(); ab.position.set(-0.5, 0, 0.9); scene.add(ab);
  // cordón de balizamiento
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  const cintaTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 16); x.lineTo(i * 32 - 16, 16); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const cpts = [V(-9.6, 0, 3.75), V(-9.4, 0, 6.3), V(-9.2, 0, 10.5)];
  cpts.forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, 0.64, p.z); m.castShadow = true; scene.add(m); });
  for (let i = 0; i < cpts.length - 1; i++) {
    const a = cpts[i], b = cpts[i + 1], L = a.distanceTo(b); const t = cintaTex.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
    m.position.set((a.x + b.x) / 2, 1.0, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.rotation.z = 0.0; scene.add(m);
  }
  // BOMBEROS: uno de pie con ERA junto a la autobomba y otro agachado en el hidrante
  const b1 = R.bombero({ era: true, cuerpo: 'hombre_alto' }); b1.G.position.set(-4.0, 0, 3.0); mirar(b1, -5.5, 4.2);
  b1.posar('depie', { cabeza: [0.35, 0.1] }); scene.add(b1.G);
  const b2 = R.bombero({ cuerpo: 'hombre_ancho', traje: 'marino' }); b2.G.position.set(-5.5, 0.14, 4.82); b2.G.rotation.y = Math.PI;
  b2.posar('agachado', { suelo: 0, manos: V(0, 0.42, 0.52) }); scene.add(b2.G);
  // CURIOSOS: tras el cordón, en la acera de enfrente y uno que pasa
  const C = [
    [1, 'movil', -10.4, 4.3], [2, 'brazos_cruzados', -10.9, 5.2], [3, 'señalando', -10.6, 6.2], [4, 'manos_boca', -11.6, 4.7],
    [5, 'movil', -12.0, 5.8], [6, 'manos_bolsillos', -11.3, 7.4], [7, 'brazos_cruzados', -4.5, -5.0], [8, 'andando', 4.5, -4.6],
  ];
  window.PEOPLE = [];
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, 0.14, pz); mirar(c, pose === 'andando' ? 20 : -5, pose === 'andando' ? -4.6 : 3.5);
    c.posar(pose, { fase: 0.2, hacia: V(-0.15, 0.2, 1), cabeza: pose === 'andando' ? [-0.7, 0] : [0, 0] }); scene.add(c.G); window.PEOPLE.push(c);
  }
  window.B = [b1, b2];
  // muestrario (planos 6 y 7): todas las poses, de frente, en la plaza
  const poses = ['depie', 'andando', 'movil', 'brazos_cruzados', 'señalando', 'manos_boca', 'manos_bolsillos', 'sujetar'];
  poses.forEach((n, i) => { const c = R.curioso({ seed: 11 + i }); c.G.position.set(28 + i * 1.1, 0.14, 11); c.posar(n, { fase: 0.25, hacia: V(-0.3, 0.3, 1) }); scene.add(c.G); });
  const bp = [['depie', { era: true }], ['andando', {}], ['rodilla', {}], ['agachado', {}], ['sujetar', { era: true }], ['señalando', {}]];
  bp.forEach(([n, op], i) => { const b = R.bombero({ ...op, cuerpo: i % 2 ? 'hombre_ancho' : 'hombre' }); b.G.position.set(48 + i * 1.3, 0.14, 11); b.posar(n, { fase: 0.25, hacia: V(-0.3, 0.3, 1) }); scene.add(b.G); });
}

// 6 planos (uno por segundo)
const PLANOS = [
  [V(-0.6, 1.25, 10.4), V(-6.5, 4.6, 0.5), 50],     // 0 general: autobomba, bomberos, curiosos y cielo
  [V(-2.6, 1.35, 8.2), V(-5.5, 0.55, 4.4), 34],     // 1 bombero agachado en el hidrante
  [V(-1.2, 1.6, 6.6), V(-4.3, 1.25, 3.0), 34],      // 2 bombero de pie con ERA
  [V(-6.0, 1.6, 9.2), V(-11.2, 1.3, 5.4), 36],      // 3 curiosos a media distancia
  [V(7.5, 1.8, 8.0), V(1.0, 1.5, 0.6), 40],         // 4 autobomba de tres cuartos
  [V(3.0, 8.5, 15.0), V(-5.5, 0.0, 3.0), 40],       // 5 dron alto
  [V(31.9, 1.25, 17.2), V(31.9, 1.0, 11), 34],     // 6 muestrario de curiosos
  [V(51.3, 1.2, 16.2), V(51.3, 0.85, 11), 34],     // 7 muestrario de bomberos
];
function camAt(t) {
  if (t >= 6 && t < 8) {     // muestrario: un plano por persona (t = 6.0, 6.1 … curiosos; 7.0, 7.1 … bomberos)
    const i = Math.round((t % 1) * 10), x = t < 7 ? 28 + i * 1.1 : 48 + i * 1.3;
    cam.position.set(x - 0.7, 1.25, 16.2); cam.lookAt(x, 0.92, 11); cam.fov = 34; cam.updateProjectionMatrix(); return;
  }
  const p = PLANOS[Math.min(PLANOS.length - 1, Math.max(0, Math.floor(t + 1e-6)))]; cam.position.copy(p[0]); cam.lookAt(p[1]); cam.fov = p[2]; cam.updateProjectionMatrix(); }
function update(t) { camAt(t); }
window.renderAt = t => {
  update(t);
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const t0 = performance.now(); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  window.TIEMPOS.push([t, Math.round(performance.now() - t0)]);
  console.log(`ERROR? no: render t=${t} ${Math.round(performance.now() - t0)} ms`.replace('ERROR? no: ', ''));
};
window.DBG = { scene, cam, THREE, update };
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error(e); window.failed = String(e.stack || e); });
