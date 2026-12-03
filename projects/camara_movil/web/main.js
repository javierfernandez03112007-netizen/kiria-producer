// «Cámara del móvil: tu móvil empieza a hacer la foto antes de que pulses»: escena REALISTA con el kit de Bomberados
// (bomberados/plantillas/realismo). Calle al atardecer con luz de un HDRI real, una persona haciendo una foto con el móvil y gente que pasa.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
// Reglas de imagen de Javi para lo realista: nada borroso (sin profundidad de campo), sin bloom ni estelas, tono neutro.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { buildCalle, CALLE } from './calle.js';
import { buildGente, genteAt, pulgar } from './gente.js';
import { buildFotos, fotosAt, fotoTex } from './fotos.js';
import { buildTiempos, historiaAt, T } from './historia.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 0.85 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, 0.01, 600); scene.add(cam);
const S = { scene, cam, renderer, R, V };   // lo que comparten los módulos
window.S = S;
let SEN = null;   // sensor.js (los planos macro del sensor), si está

// laboratorio: window.LAB = { seq: { segundo: { cam | pov, fotos, sensor, … } } } (fotogramas sueltos para probar)
const labOf = t => { const L = window.LAB; if (!L) return null; return L.seq ? (L.seq[Math.round(t)] || null) : L; };

// fundido a negro (un plano negro pegado a la cámara) y rótulos limpios (texto blanco con sombra suave: sin brillos)
let FILL = null, LABELS = [];
function buildOverlay() {
  FILL = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  FILL.position.z = -0.02; FILL.renderOrder = 999; FILL.frustumCulled = false; cam.add(FILL);
  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3125), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 20; m.visible = false; scene.add(m); LABELS.push({ m, c, tex, key: '' });
  }
}
function labelSet(L, o) {
  if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; return; }
  const key = (o.txt || '') + '|' + (o.sub || '');
  if (L.key !== key) { L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 18; g.fillStyle = '#ffffff'; g.font = `800 ${o.sub ? 150 : 180}px Inter, Arial`; g.fillText(o.txt, w / 2, o.sub ? h * 0.38 : h * 0.5);
    if (o.sub) { g.font = '700 70px Inter, Arial'; g.fillText(o.sub, w / 2, h * 0.82); } L.tex.needsUpdate = true; }
  L.m.visible = true; L.m.material.opacity = o.op ?? 1; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.16);
}

async function build() {
  const lines = await (await fetch('../tiempos.json')).json(); buildTiempos(lines); window.END = T.end;
  S.E = await buildCalle(renderer, scene);
  await R.cargarCuerpos();
  await buildGente(S);
  buildFotos(S); buildOverlay();
  try { SEN = await import('./sensor.js'); if (SEN.buildSensor) await SEN.buildSensor(S); } catch (e) { SEN = null; }
}
const toWorld = rel => S.movilG.localToWorld(rel.isVector3 ? rel.clone() : V(...rel));

function camPov(o) {   // cámara en el marco del móvil: o = [x, y, z, mira x, mira y, mira z, fov] (pantalla +z, arriba +y)
  const M = S.movilG; M.updateMatrixWorld(); cam.position.copy(M.localToWorld(V(o[0], o[1], o[2])));
  cam.up.set(0, 1, 0); cam.lookAt(M.localToWorld(V(o[3], o[4], o[5]))); const fov = o[6] || 50; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function camSet(c) { cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); if (cam.fov !== (c[6] || 40)) { cam.fov = c[6] || 40; cam.updateProjectionMatrix(); } }

let thumbK = -1;
window.renderAt = t => {
  const L = labOf(t), poseAt = tt => genteAt(S, tt, L);
  genteAt(S, t, L);
  if (L) {   // laboratorio
    if (L.pov) camPov(L.pov); else camSet(L.cam || [1.15, 1.72, 5.0, -3, 1.45, 4.4, 40]);
    fotosAt(S, t, L.fotos ? L.fotos.map(c => ({ ...c, pos: toWorld(c.rel) })) : null, poseAt);
    if (SEN && SEN.sensorAt) SEN.sensorAt(S, t, L.sensor || { show: 0 });
    FILL.material.opacity = L.fill || 0; LABELS.forEach(l => { l.m.visible = false; });
  } else {   // la historia
    const st = historiaAt(S, t);
    if (st.sensor && SEN && SEN.sensorAt) { SEN.sensorAt(S, t, st.sensor); if (SEN.sensorCam) camSet(SEN.sensorCam(st.sensor.t)); }
    else { if (SEN && SEN.sensorAt) SEN.sensorAt(S, t, { show: 0 }); camPov(st.pov || [0, 0.11, 0.3, 0, 0.06, 0, 55]); if (st.sensor) st.fill = 1;
      if (st.zoom && st.zoom.k > 0.001) {   // acercarse a un punto de la pila de fotos (de cara a ella) hasta ver los píxeles
        const P = toWorld(st.zoom.rel), D = cam.position.clone().sub(P), d0 = D.length(), k = st.zoom.k * st.zoom.k * (3 - 2 * st.zoom.k);
        // (la cámara gira hacia el punto poco a poco mientras empieza a acercarse: antes miraba al punto de golpe y la imagen saltaba)
        const q0 = cam.quaternion.clone(), r = Math.min(1, k / 0.4), kr = r * r * (3 - 2 * r);
        cam.position.copy(P).addScaledVector(D.normalize(), d0 * Math.pow(0.012 / d0, k)); cam.lookAt(P); cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), kr); } }
    pulgar(S, st.press);
    fotosAt(S, t, st.cards.map(c => ({ ...c, pos: toWorld(c.rel) })), poseAt);
    LABELS.forEach((l, i) => { const o = st.labels[i]; labelSet(l, o ? { ...o, pos: toWorld(o.rel) } : null); });
    if (st.hud) { const h = LABELS[LABELS.length - 1]; cam.updateMatrixWorld(); const d = 0.5, hh = d * Math.tan(cam.fov * Math.PI / 360);
      labelSet(h, { ...st.hud, pos: cam.localToWorld(V(0, st.hud.y * hh * 2 - hh + hh, -d)), w: hh * 2 * 0.5625 * 0.8 }); }
    FILL.material.opacity = st.fill;
    S.movil.setUI({ press: st.press, thumb: st.thumbT > 0.5 ? thumbCanvas(poseAt, t) : null });
  }
  S.movil.live(scene, [S.foto.G, S.fotosG]);
  renderer.render(scene, cam);
};
// la miniatura de la última foto en la app (la foto nueva, leída una vez de su textura)
let THUMB = null;
function thumbCanvas(poseAt, t) {
  if (THUMB) return THUMB;
  const tex = fotoTex(S, 25, poseAt, t), rt = renderer.getRenderTarget();
  const c = document.createElement('canvas'); c.width = 96; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#887766'; g.fillRect(0, 0, 96, 96);   // (aproximación: color medio)
  THUMB = c; return THUMB;
}
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
