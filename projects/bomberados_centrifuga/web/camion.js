// El CAMIÓN de «¡Ni una gota!»: la autobomba del kit con el hueco de la bomba en la trasera, su persiana, pilotos, estribo y mando del cebado.
// La bomba, el mangote y el agua van en bombas.js. Función pura de t (persiana(u), palanca(u)).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.07 + 5.1, y * 2.07 + 1.7) * 0.3 + n2(x * 4.13 + 9.2, y * 4.13 + 3.3) * 0.15;
const PH = '../../../bomberados/plantillas/realismo/cache/ph/';

// ------------------------------------------------------------------ el camión: R.autobomba con el hueco trasero de la bomba y su persiana
export function camion(R, scene) {
  const AB = R.autobomba({ luces: true }); AB.rotation.y = Math.PI / 2; AB.position.set(0, 0, -4.25); scene.add(AB);
  let rojo = null, negro = null, alu = null;
  for (const o of [...AB.children]) {
    const p = o.position, bb = o.isMesh ? (o.geometry.computeBoundingBox(), o.geometry.boundingBox.getSize(V(0, 0, 0))) : null;
    if (bb && bb.x > 6 && bb.x < 6.5 && bb.y > 2.3) { rojo = o.material; AB.remove(o); continue; }                 // carrozado macizo
    if (bb && bb.x > 7.9 && bb.y < 0.4) { negro = o.material; AB.remove(o); continue; }                             // bastidor
    if (Math.abs(p.x + 3.62) < 0.05 && Math.abs(p.z) > 0.9) { AB.remove(o); continue; }                             // eje de atrás (va el hueco)
    if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(p.x + 3.55) < 0.05) { AB.remove(o); continue; } // persiana lateral de atrás
    if (o.isMesh && p.y > 3.1 && p.y < 3.2 && !alu) alu = o.material;
    if (o.isMesh && p.y > 3.1 && p.y < 3.2) { if (bb.x > 5) { o.scale.x = 4.3 / 5.6; p.x = -0.65; } else if (p.x < -2.8) AB.remove(o); }   // la escalera del techo, solo delante del hueco
  }
  const G = new THREE.Group(); G.name = 'trasera'; scene.add(G);
  const caja = (w, h, d, m, x, y, z, r = 0.02) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; G.add(b); return b; };
  caja(2.5, 2.4, 4.9, rojo, 0, 1.85, -3.75, 0.05); caja(2.25, 0.35, 6.8, negro, 0, 0.72, -4.75, 0.03);
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.75, metalness: 0.2 }), dentro = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.6, metalness: 0.35 });
  for (const s of [-1, 1]) caja(0.1, 2.44, 1.32, rojo, s * 1.2, 1.83, -0.66, 0.03);
  caja(2.3, 2.4, 0.03, dentro, 0, 1.8, -1.285, 0.005);
  for (const s of [-1, 1]) caja(0.02, 2.36, 1.28, dentro, s * 1.142, 1.82, -0.65, 0.005);
  caja(2.4, 0.09, 1.34, oscuro, 0, 0.575, -0.66, 0.02);                               // suelo del hueco
  // el techo, con la ranura por la que sale el tubo (se desliza con la carcasa)
  caja(2.5, 0.1, 0.32, rojo, 0, 3.04, -0.16, 0.02); caja(2.5, 0.1, 0.62, rojo, 0, 3.04, -1.0, 0.02);
  caja(0.72, 0.1, 0.4, rojo, -0.89, 3.04, -0.5, 0.02); caja(0.5, 0.1, 0.4, rojo, 1.0, 3.04, -0.5, 0.02);
  // el cajón del rollo de la persiana, con BOMBEROS
  const bt = (() => { const c = lienzo(1024, 128), x = c.getContext('2d'); x.fillStyle = '#8f100d'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#f6f3ea'; x.font = '400 118px Bebas'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BOMBEROS', 512, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const caj = caja(2.3, 0.24, 0.16, rojo, 0, 2.9, 0.02, 0.03);
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.2125), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.4 })); l.position.set(0, 2.9, 0.1015); G.add(l); }
  // franjas reflectantes en los montantes, pilotos y parachoques con estribo
  const ft = (() => { const c = lienzo(64, 256), x = c.getContext('2d'); x.fillStyle = '#e8d21a'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#c3130f'; for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(64, i * 64 + 48); x.lineTo(64, i * 64 + 80); x.lineTo(0, i * 64 + 32); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const pil = new THREE.MeshStandardMaterial({ color: 0xb00d0a, emissive: 0x9c0806, emissiveIntensity: 1.2, roughness: 0.3 }), azul = new THREE.MeshStandardMaterial({ color: 0x1d4fff, emissive: 0x2a5cff, emissiveIntensity: 2, roughness: 0.2 });
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.75), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.45 })); f.position.set(s * 1.2, 1.95, 0.004); G.add(f);
    caja(0.09, 0.2, 0.03, pil, s * 1.2, 0.92, 0.012, 0.012); caja(0.2, 0.16, 0.2, azul, s * 1.12, 3.17, -0.12, 0.05);
  }
  caja(2.5, 0.14, 0.3, oscuro, 0, 0.5, 0.12, 0.03);
  // persiana: lamas que se recogen en el cajón; una ranura deja pasar el mangote (nada lo atraviesa)
  const lam = (() => { const c = lienzo(64, 512), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, i * 64, 0, i * 64 + 64); g.addColorStop(0, '#6f747a'); g.addColorStop(0.1, '#d6d9dc'); g.addColorStop(0.55, '#b7bbc0'); g.addColorStop(0.9, '#8d9298'); g.addColorStop(1, '#3f4348'); x.fillStyle = g; x.fillRect(0, i * 64, 64, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const mP = new THREE.MeshStandardMaterial({ map: lam, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide }), YT = 2.8, YB = 0.62, YS = 2.03, HP = YT - YB;
  const hoja = (x0, x1) => { const g = new THREE.PlaneGeometry(x1 - x0, 1), m = new THREE.Mesh(g, mP); m.position.set((x0 + x1) / 2, 0, -0.012); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const HJ = [[hoja(-1.15, 1.15), YS, YT], [hoja(-1.15, -0.36), YB, YS], [hoja(-0.08, 1.15), YB, YS]];
  const canto = caja(0.79, 0.05, 0.04, oscuro, -0.755, YB, -0.012, 0.01), canto2 = caja(1.23, 0.05, 0.04, oscuro, 0.535, YB, -0.012, 0.01);
  function persiana(u) {
    const d = u * (HP + 0.06);
    for (const [m, y0, y1] of HJ) { const a = Math.min(YT, y0 + d), b = Math.min(YT, y1 + d); m.visible = b - a > 0.004; if (!m.visible) continue; m.scale.y = b - a; m.position.y = (a + b) / 2; const uv = m.geometry.attributes.uv; uv.setY(0, (b - d - YB) / 0.72); uv.setY(1, (b - d - YB) / 0.72); uv.setY(2, (a - d - YB) / 0.72); uv.setY(3, (a - d - YB) / 0.72); uv.needsUpdate = true; }
    for (const c of [canto, canto2]) { c.position.y = YB + d; c.visible = c.position.y < YT; }
  }
  // el mando de la bomba de cebado: una palanca en el costado izquierdo de la trasera
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.2 }), PAL = V(-1.32, 1.12, 0.02);
  caja(0.1, 0.34, 0.24, oscuro, -1.3, 1.1, -0.02, 0.02); const br = new THREE.Group(); br.position.copy(PAL).add(V(-0.05, 0, 0.02)); G.add(br);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 14).translate(0, 0.17, 0), cromo), b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14).translate(0, 0.36, 0), pil); a.castShadow = b.castShadow = true; br.add(a, b); }
  const palanca = u => { br.rotation.x = mx(-0.25, 1.25, u); br.updateMatrixWorld(true); };
  const pomo = () => br.localToWorld(V(0, 0.36, 0));
  const AZ = [azul]; AB.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.b > 0.5 && !AZ.includes(o.material)) AZ.push(o.material); });
  persiana(0); palanca(0);
  return { AB, G, persiana, palanca, pomo, AZ };
}
