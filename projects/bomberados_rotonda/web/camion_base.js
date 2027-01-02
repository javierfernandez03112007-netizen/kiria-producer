// (copiado de projects/bomberados_icao/web/camion_base.js: la autobomba; aquí la coloca patio.js, aparcada delante de la nave)
// LA AUTOBOMBA parada en paralelo a la carretera (se ve desde el dron: techo, morro y costado del panel). Marco propio: +X el morro, Y arriba, +Z a su
// derecha. «lado» dice en qué costado va el panel de bombeo; el giro lo pone equipo.js. Sin marcas; matrícula en blanco. Piezas fundidas por material.
//   const C = await makeCamion(R, MT, lado)  → { G, set(t, S) }     luces azules que giran con S.reloj(t)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Lote, torno, racorBcn, GL_RUIDO } from './patio_camion_kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, H = Math.PI / 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tx = (c, srgb = true, rep = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

// piezas con UV, fundidas por material
class Piezas {
  constructor() { this.L = new Map(); }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.mat(g, m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); }
  mat(g, m, M4) { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(M4); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push(g); return g; }
  monta(G) { for (const [m, gs] of this.L) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = !m.transparent; o.receiveShadow = true; o.renderOrder = m.userData.orden || 0; G.add(o); } }
}
// polvo y barro en los bajos y chorretones finos (por la altura propia, en m)
function polvo(m, k = 1, clave = '') {
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;\n' + GL_RUIDO).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float kS; { float a=qF(vQ*vec3(2.6,2.2,2.6)), b=qN(vQ*vec3(17.,2.4,17.)), c=qN(vQ*31.); float ab=smoothstep(1.45,.55,vQ.y+.6*(a-.5)); kS=clamp(ab*.60*(.72+.42*c)+.09*smoothstep(.45,.85,b)*smoothstep(3.0,1.2,vQ.y)+.045*a,0.,.85)*${k.toFixed(2)};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.185,.14)*(.8+.4*c),kS); roughnessFactor=mix(roughnessFactor,.93,kS); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-kS;\n#endif'); };
  m.customProgramCacheKey = () => 'polvo' + k + clave; return m;
}
// chapa por un perfil lateral (X, Y) extruida a lo ancho, con los cantos redondos
function chapa(P, ancho, b, seg = 4) {
  const s = new THREE.Shape(); P.forEach(p => { if (p.arco) { const [cx, cy, r, a0, a1] = p.arco; s.absarc(cx, cy, r, a0, a1, true); } else if (!s.curves.length && !s._ini) { s.moveTo(...p); s._ini = 1; } else s.lineTo(...p); }); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 22 }); g.translate(0, 0, -(ancho - 2 * b) / 2); return toCreasedNormals(g, 0.62);
}
const losaRed = (w, h, r, e) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 5 }); };

export async function makeCamion(R, MT, lado = 1) {                            // lado: en qué costado va el panel de bombeo (1: +Z, −1: −Z)
  try { await document.fonts.load('400 100px Bebas'); } catch (e) { /* sin ella, la estrecha del sistema */ }
  const G = new THREE.Group(); G.name = 'autobomba';                                       // el giro lo pone equipo.js (0: el morro hacia +X)
  const P = new Piezas(), L = new Lote(), W = 2.5, hw = W / 2, YT = 2.95;
  const RB = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, r > 0.03 ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), CY = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), MS = o => new THREE.MeshStandardMaterial(o);
  // materiales
  const rojo = polvo(new THREE.MeshPhysicalMaterial({ color: 0x9c100b, roughness: 0.36, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.10 }), 0.8, 'r'), blanco = polvo(new THREE.MeshPhysicalMaterial({ color: 0xd9d8d2, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.15 }), 1, 'b');
  const negro = polvo(MS({ color: 0x17181a, roughness: 0.72 }), 0.9, 'n'), goma = polvo(MS({ color: 0x19191a, roughness: 0.92 }), 0.42, 'g'), cristal = new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.09, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25 });
  const inox = MS({ color: 0xc9ccce, metalness: 0.72, roughness: 0.40 }), alu = MS({ color: 0xb9bdc0, metalness: 0.85, roughness: 0.46 }), llanta = polvo(MS({ color: 0xb4b6b8, metalness: 0.55, roughness: 0.45 }), 0.7, 'l');
  const faro = MS({ color: 0xf4f6f8, emissive: 0xfff4e0, emissiveIntensity: 0.9, roughness: 0.15 }), foco = MS({ color: 0xdfe5ea, roughness: 0.18, metalness: 0.5 }), rojoP = MS({ color: 0xb3150e, roughness: 0.4 }), ambar = MS({ color: 0xd06a08, emissive: 0x8a3a00, emissiveIntensity: 0.4, roughness: 0.25 });
  // la luna de delante deja ver el interior: techo en sombra, reposacabezas, volante y salpicadero (UV en metros, centro en 0)
  const luna = (() => { const [c, x] = lienzo(512, 256), g = x.createLinearGradient(0, 0, 0, 256); for (const [k, q] of [[0, '#05070a'], [0.16, '#0a0d12'], [0.18, '#1b2126'], [0.62, '#2a3035'], [0.72, '#20262a'], [1, '#3a3f42']]) g.addColorStop(k, q); x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.filter = 'blur(2px)'; x.fillStyle = '#0c0f12'; for (const u of [96, 256, 408]) { x.beginPath(); x.roundRect(u - 26, 92, 52, 34, 10); x.fill(); x.beginPath(); x.roundRect(u - 42, 122, 84, 90, 18); x.fill(); } x.fillStyle = '#15191c'; x.fillRect(0, 196, 512, 60); x.strokeStyle = '#07090b'; x.lineWidth = 9; x.beginPath(); x.ellipse(400, 196, 40, 30, 0, 0, TAU); x.stroke(); const t = tx(c); t.repeat.set(1 / 2.18, 1 / 0.96); t.offset.set(0.5, 0.5); return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.35 }); })();
  // las de los costados, lo mismo a su medida (UV = metros del perfil): se adivinan los asientos y el volante, no son un agujero negro
  const lunaL = luna.clone(); lunaL.map = luna.map.clone(); lunaL.map.repeat.set(1 / 2.05, 1 / 0.90); lunaL.map.offset.set(-1.90 / 2.05, -1.62 / 0.90); lunaL.color.set(0xd8e2ea);
  // persiana: lamas de aluminio (color y relieve suaves: de lejos no hacen aguas)
  const pers = (() => { const [c, x] = lienzo(64, 256), [n, y] = lienzo(64, 256); for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(0, i * 64, 0, i * 64 + 64); for (const [k, q] of [[0, '#7c8084'], [0.10, '#dfe2e4'], [0.5, '#cbcfd2'], [0.88, '#aeb3b7'], [1, '#63676b']]) g.addColorStop(k, q); x.fillStyle = g; x.fillRect(0, i * 64, 64, 64); const h = y.createLinearGradient(0, i * 64, 0, i * 64 + 64); h.addColorStop(0, 'rgb(128,60,230)'); h.addColorStop(0.16, 'rgb(128,168,245)'); h.addColorStop(0.5, 'rgb(128,128,255)'); h.addColorStop(0.86, 'rgb(128,92,245)'); h.addColorStop(1, 'rgb(128,190,230)'); y.fillStyle = h; y.fillRect(0, i * 64, 64, 64); }
    return polvo(MS({ map: tx(c, true, true), normalMap: tx(n, false, true), normalScale: new THREE.Vector2(0.55, 0.55), color: 0xd4d7da, metalness: 0.62, roughness: 0.44 }), 0.8, 'p'); })();
  const uvM = (g, mx_, my) => { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / mx_, p.getY(i) / my); return g; };
  // chapa damero del techo y los estribos
  const damero = (() => { const N = 256, [c, x] = lienzo(N, N); x.fillStyle = '#8f9497'; x.fillRect(0, 0, N, N); const lag = (u, v, g) => { x.save(); x.translate(u, v); x.rotate(g); x.scale(1, 0.32); x.fillStyle = '#d6dadd'; x.beginPath(); x.arc(0, 0, 42, 0, TAU); x.fill(); x.fillStyle = 'rgba(40,42,45,0.55)'; x.beginPath(); x.arc(0, 14, 42, 0.15, Math.PI - 0.15); x.lineWidth = 9; x.strokeStyle = 'rgba(50,52,55,0.5)'; x.stroke(); x.restore(); };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) lag(64 + 128 * i, 64 + 128 * j, ((i + j) % 2 ? 1 : -1) * Math.PI / 4); return polvo(MS({ map: tx(c, true, true), color: 0xd6d7d6, metalness: 0.38, roughness: 0.55 }), 0.0, 'd'); })();
  const uvXZ = (g, m) => { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / m, p.getZ(i) / m); return g; };

  // ---- bastidor, cabina y carrozado
  P.add(RB(8.0, 0.30, 0.95, 0.03), negro, -0.1, 0.66, 0); P.add(RB(2.2, 0.34, 2.2, 0.03), negro, 0.6, 0.62, 0); P.add(RB(1.9, 0.3, 2.2, 0.03), negro, -3.0, 0.60, 0);
  P.add(chapa([[1.74, 0.72], [2.17, 0.72], { arco: [2.85, 0.50, 0.68, Math.PI - 0.33, 0.33] }, [3.60, 0.72], [4.14, 0.74], [4.18, 1.52], [4.13, 1.64], [3.90, 2.66], [3.72, 2.86], [1.74, 2.86]], W, 0.10, 5), rojo);
  P.add(chapa([[-4.20, 0.62], [-1.68, 0.62], { arco: [-1.00, 0.50, 0.68, Math.PI - 0.18, 0.18] }, [1.62, 0.62], [1.62, YT], [-4.20, YT]], W, 0.045, 3), rojo);
  P.add(RB(0.10, 1.9, 2.3, 0.02), negro, 1.68, 1.75, 0);                                          // la junta entre cabina y carrozado
  for (const x of [2.85, -1.0]) for (const s of [-1, 1]) { P.add(new THREE.CylinderGeometry(0.66, 0.66, 0.5, 30, 1, true, -H, Math.PI).rotateX(-H), negroD(), x, 0.50, s * 0.98); aleta(x, s); }
  function negroD() { if (!negroD.m) negroD.m = MS({ color: 0x0b0b0c, roughness: 0.95, side: THREE.DoubleSide }); return negroD.m; }
  function aleta(x, s) { const a = new THREE.Shape(); a.absarc(0, 0, 0.735, 0.12, Math.PI - 0.12, false); a.absarc(0, 0, 0.665, Math.PI - 0.12, 0.12, true); a.closePath(); P.add(new THREE.ExtrudeGeometry(a, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 26 }), negro, x, 0.50, s > 0 ? hw - 0.028 : -hw - 0.022); }
  // ruedas: goma redondeada, llanta en cuenco con sus agujeros, buje y tuercas; detrás, gemelas
  const rueda = (x, z, s, doble) => { const ej = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(x, 0.50, z), T = (g, m) => P.mat(conUV(g), m, ej);
    const N = [[0.285, -0.135], [0.40, -0.150, 0.03], [0.485, -0.128, 0.03], [0.500, -0.095, 0.012], [0.500, 0.095, 0.012], [0.485, 0.128, 0.03], [0.40, 0.150, 0.03], [0.285, 0.135]];
    T(torno(N, 44), goma); if (doble) P.mat(conUV(torno(N, 36)), goma, new THREE.Matrix4().makeTranslation(x, 0.50, z - s * 0.32));
    T(torno([[0.300, 0.05], [0.300, 0.138, 0.008], [0.276, 0.142, 0.008], [0.262, doble ? 0.02 : 0.09, 0.02], [0.155, doble ? -0.02 : 0.125, 0.02], [0.13, doble ? -0.02 : 0.128], [0.0, doble ? -0.02 : 0.128]], 40), llanta);
    T(torno([[0.112, -0.05], [0.112, doble ? 0.03 : 0.165, 0.012], [0.08, doble ? 0.045 : 0.185, 0.012], [0, doble ? 0.045 : 0.185]], 24), llanta);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; T(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 6).rotateX(H).translate(Math.cos(a) * 0.143, Math.sin(a) * 0.143, doble ? -0.005 : 0.14), inox); T(new THREE.CircleGeometry(0.026, 12).translate(Math.cos(a + 0.31) * 0.213, Math.sin(a + 0.31) * 0.213, doble ? 0.008 : 0.112), negroD()); } };
  function conUV(g) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
  for (const s of [-1, 1]) { rueda(2.85, s * 1.07, s, false); rueda(-1.0, s * 1.07, s, true); }

  // ---- la cabina: lunas, gomas, puertas, espejos, morro
  { const d = V(-0.230, 0.973, 0), n = V(0.973, 0.230, 0), M = (e, y) => new THREE.Matrix4().makeBasis(V(0, 0, -1), d, n).setPosition(V(4.015, 2.15, 0).addScaledVector(n, e).addScaledVector(d, y || 0));
    P.mat(losaRed(2.28, 1.06, 0.12, 0.02), negro, M(-0.008)); P.mat(losaRed(2.18, 0.96, 0.10, 0.012), luna, M(0.010)); P.mat(RB(2.2, 0.11, 0.20, 0.03), negro, M(0.09, 0.56));     // visera
    for (const z of [-0.55, 0.35]) P.mat(RB(0.72, 0.022, 0.02, 0.006), negro, M(0.030, -0.40).multiply(new THREE.Matrix4().makeRotationZ(0.10).setPosition(z, 0, 0))); }
  const ventana = (pts, s) => { const mk = (k, e) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] + Math.sign(p[0] - c[0]) * k, p[1] + Math.sign(p[1] - c[1]) * k))); return new THREE.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false }); }; const z = e => s > 0 ? hw - 0.006 : -hw + 0.006 - e; P.add(mk(0.045, 0.014), negro, 0, 0, z(0.014)); P.add(mk(0, 0.022), lunaL, 0, 0, z(0.022)); };
  for (const s of [-1, 1]) {
    ventana([[2.98, 1.64], [3.86, 1.64], [3.68, 2.50], [2.98, 2.50]], s); ventana([[1.98, 1.64], [2.78, 1.64], [2.78, 2.50], [1.98, 2.50]], s);
    for (const x of [1.88, 2.88, 3.92]) P.add(RB(0.014, x > 3.5 ? 0.80 : 1.72, 0.010, 0.003), negro, x, x > 3.5 ? 1.24 : 1.74, s * hw);
    for (const x of [2.10, 3.06]) { P.add(RB(0.20, 0.05, 0.035, 0.012), negro, x, 1.46, s * (hw + 0.012)); P.add(CY(0.013, 0.62, 10), inox, x - 0.17, 1.98, s * (hw + 0.045)); }
    for (const x of [2.05, 3.62]) for (const y of [0.44, 0.68]) if (x < 3 || y < 0.6) P.add(uvXZ(RB(0.42, 0.04, 0.22, 0.01), 0.17), damero, x, y, s * (hw - 0.08));
    P.add(RB(0.20, 0.46, 0.13, 0.04), negro, 4.02, 2.12, s * (hw + 0.27)); P.add(RB(0.18, 0.20, 0.12, 0.04), negro, 4.02, 1.76, s * (hw + 0.25)); for (const y of [2.36, 1.66]) P.add(RB(0.035, 0.035, 0.30, 0.01), negro, 3.98, y, s * (hw + 0.13));
    P.add(RB(0.012, 0.40, 0.10, 0.004), cristal, 3.918, 2.12, s * (hw + 0.27));
  }
  P.add(RB(0.34, 0.44, 2.46, 0.08), blanco, 4.10, 0.60, 0); P.add(RB(0.05, 0.12, 1.1, 0.02), negro, 4.262, 0.52, 0);
  P.add(RB(0.05, 0.34, 1.66, 0.04), negro, 4.165, 1.06, 0); for (let k = 0; k < 4; k++) P.add(RB(0.03, 0.026, 1.56, 0.008), inox, 4.19, 0.95 + k * 0.075, 0);
  for (const s of [-1, 1]) { P.add(RB(0.06, 0.20, 0.42, 0.05), negro, 4.262, 0.66, s * 0.96); P.add(CY(0.075, 0.03, 24).rotateZ(H), faro, 4.29, 0.66, s * 1.05); P.add(CY(0.062, 0.03, 24).rotateZ(H), foco, 4.29, 0.66, s * 0.87); P.add(RB(0.04, 0.07, 0.12, 0.02), ambar, 4.20, 0.90, s * 1.12); }
  P.add(RB(0.012, 0.115, 0.53, 0.004), MS({ color: 0xf1f1ee, roughness: 0.5 }), 4.292, 0.50, 0);                             // matrícula en blanco

  // ---- el carrozado: persianas, panel de bombeo, franjas, focos de costado
  const hueco = (x0, x1, y0, y1, s) => { P.add(RB(x1 - x0 + 0.09, y1 - y0 + 0.09, 0.03, 0.02), negro, (x0 + x1) / 2, (y0 + y1) / 2, s * (hw - 0.004)); };
  const persiana = (x0, x1, y0, y1, s) => { hueco(x0, x1, y0, y1, s); const g = uvM(new THREE.PlaneGeometry(x1 - x0, y1 - y0), 0.3, 0.27); P.add(g, pers, (x0 + x1) / 2, (y0 + y1) / 2, s * (hw + 0.0135), 0, s > 0 ? 0 : Math.PI); P.add(RB(x1 - x0 - 0.04, 0.045, 0.03, 0.01), alu, (x0 + x1) / 2, y0 + 0.05, s * (hw + 0.022)); P.add(RB(0.30, 0.03, 0.035, 0.01), negro, (x0 + x1) / 2, y0 + 0.05, s * (hw + 0.04)); };
  for (const s of [-1, 1]) { persiana(0.02, 1.50, 0.80, 2.36, s); persiana(-1.70, -0.14, 1.32, 2.36, s); persiana(-4.06, -2.98, 0.80, 2.36, s); if (s !== lado) persiana(-2.86, -1.84, 0.80, 2.36, s);
    for (const x of [-3.55, 0.95]) { P.add(RB(0.30, 0.13, 0.03, 0.01), negro, x, 2.66, s * (hw + 0.002)); P.add(RB(0.26, 0.095, 0.03, 0.01), foco, x, 2.66, s * (hw + 0.008)); } }
  // franja reflectante amarilla con su filo rojo, por encima de todo menos del panel
  const franja = (() => { const [c, x] = lienzo(256, 64); x.fillStyle = '#d7df1c'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#b3160e'; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 64, 64); x.lineTo(i * 64 + 30, 64); x.lineTo(i * 64 + 66, 0); x.lineTo(i * 64 + 36, 0); x.fill(); } x.fillStyle = 'rgba(255,255,255,0.16)'; for (let i = 0; i < 64; i += 4) x.fillRect(0, i, 256, 1); return polvo(MS({ map: tx(c, true, true), roughness: 0.5, metalness: 0.1 }), 0.8, 'f'); })();
  for (const s of [-1, 1]) for (const [a, b, y, e] of [[1.96, 3.98, 1.30, 0.006], [0.0, 1.52, 1.02, 0.018], [-4.08, -2.96, 1.02, 0.018]]) { const g = new THREE.PlaneGeometry(b - a, 0.17), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * (b - a) / 0.68); P.add(g, franja, (a + b) / 2, y, s * (hw + e), 0, s > 0 ? 0 : Math.PI); }
  // el panel de bombeo: acero, manómetros, llaves y las bocas (la de la manguera, en x = −2,3)
  { hueco(-2.86, -1.84, 0.72, 2.36, lado); const Q = new Piezas(), K = new Lote(); Q.add(RB(1.0, 1.62, 0.02, 0.01), inox, -2.35, 1.54, hw + 0.006); const esf = (() => { const [c, x] = lienzo(128, 128); x.fillStyle = '#111'; x.beginPath(); x.arc(64, 64, 64, 0, TAU); x.fill(); x.fillStyle = '#f2f3f1'; x.beginPath(); x.arc(64, 64, 54, 0, TAU); x.fill(); x.strokeStyle = '#1b1d1f'; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 0.15 * i); x.lineWidth = 4; x.beginPath(); x.moveTo(64 + 38 * Math.cos(a), 64 + 38 * Math.sin(a)); x.lineTo(64 + 48 * Math.cos(a), 64 + 48 * Math.sin(a)); x.stroke(); } x.lineWidth = 6; x.strokeStyle = '#b8160e'; x.beginPath(); x.moveTo(64, 64); x.lineTo(40, 34); x.stroke(); return MS({ map: tx(c), roughness: 0.3 }); })();
    for (const [x, y, r] of [[-2.66, 2.16, 0.10], [-2.42, 2.16, 0.10], [-2.20, 2.18, 0.07], [-2.03, 2.18, 0.07]]) { Q.add(CY(r * 1.12, 0.03, 28).rotateX(H), negro, x, y, hw + 0.024); Q.add(new THREE.CircleGeometry(r, 28), esf, x, y, hw + 0.0405); }
    Q.add(RB(0.9, 0.012, 0.03, 0.004), negro, -2.35, 1.98, hw + 0.02); for (let k = 0; k < 5; k++) { Q.add(CY(0.010, 0.16, 8), inox, -2.72 + k * 0.185, 1.74, hw + 0.075, 0.9); Q.add(new THREE.SphereGeometry(0.024, 12, 8), k % 2 ? negro : rojoP, -2.72 + k * 0.185, 1.79, hw + 0.138); } Q.add(RB(0.34, 0.20, 0.03, 0.01), negro, -2.10, 1.50, hw + 0.02); for (let k = 0; k < 6; k++) Q.add(CY(0.014, 0.02, 10).rotateX(H), k % 3 ? foco : rojoP, -2.21 + (k % 3) * 0.10, 1.54 - Math.floor(k / 3) * 0.075, hw + 0.042);
    const vol = torno([[0.105, -0.010, 0], [0.120, -0.010, 0.008], [0.120, 0.012, 0.008], [0.105, 0.012, 0]], 28); Q.mat(conUV(vol), rojoP, new THREE.Matrix4().makeTranslation(-2.62, 1.48, hw + 0.08)); Q.add(RB(0.22, 0.018, 0.012, 0.004), rojoP, -2.62, 1.48, hw + 0.08); Q.add(RB(0.018, 0.22, 0.012, 0.004), rojoP, -2.62, 1.48, hw + 0.08);
    // tres bocas de 45: la de la manguera y dos con su tapón; debajo, la aspiración
    for (const [x, y, lib] of [[-2.30, 0.95, 1], [-2.66, 0.95, 0], [-1.98, 0.95, 0]]) { Q.add(CY(0.052, 0.05, 24).rotateX(H), inox, x, y, hw + 0.02); racorBcn(K, MT.alu, MT.goma, new THREE.Matrix4().makeTranslation(x, y, 1.32), { giro: 0.4 }); if (!lib) { Q.add(CY(0.050, 0.03, 24).rotateX(H), alu, x, y, 1.345); } Q.add(RB(0.016, 0.11, 0.02, 0.006), rojoP, x + 0.075, y + 0.09, hw + 0.05, 0, 0, -0.5); }
    racorBcn(K, MT.alu, MT.goma, new THREE.Matrix4().makeTranslation(-2.30, 0.95, 1.3204).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), { giro: Math.PI - 0.4 - TAU / 6 });
    Q.add(CY(0.085, 0.09, 28).rotateX(H), alu, -2.35, 1.20, hw + 0.05); Q.add(CY(0.098, 0.03, 8).rotateX(H), negro, -2.35, 1.20, hw + 0.10); 
    // se monta mirando a +Z; para el otro costado, media vuelta sobre su sitio (x → −4,70 − x)
    const M = lado > 0 ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(-4.70, 0, 0); for (const [m, gs] of Q.L) for (const g of gs) P.mat(g, m, M); for (const [m, gs] of K.L) for (const g of gs) L.add(g, m, 0, M); }
  // BOMBEROS: en el costado (banda de arriba) y en el frente
  const letras = (w, h, txt, col, bg) => { const [c, x] = lienzo(Math.round(w * 220), Math.round(h * 220)); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.fillStyle = col; let s = c.height * 1.22; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; do { x.font = `400 ${s}px Bebas, "Bebas Neue", "Arial Narrow", sans-serif`; s *= 0.98; } while (x.measureText(txt).width > c.width * 0.985); const m = x.measureText(txt); x.fillText(txt, c.width / 2, c.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const q = MS({ map: tx(c), transparent: true, depthWrite: false, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return [new THREE.PlaneGeometry(w, h), q]; };
  for (const s of [-1, 1]) { const [g, m] = letras(2.7, 0.40, 'BOMBEROS', '#f4f3ee'); P.add(g, m, -1.55, 2.62, s * (hw + 0.004), 0, s > 0 ? 0 : Math.PI); }
  { const [g, m] = letras(1.72, 0.25, 'BOMBEROS', '#f4f3ee'); P.add(g, m, 4.197, 1.39, 0, 0, H, 0); }

  // ---- la trasera (se ve desde el dron con el camión en paralelo): persiana, galones reflectantes, pilotos, escalerilla de subida al techo, parachoques y letrero
  { const xT = -4.20, Q = (g, m, x, y, z, rx = 0) => P.add(g, m, x, y, z, rx, -H, 0);                                                            // Q: piezas planas de cara a −X
    P.add(RB(0.03, 1.46, 1.44, 0.02), negro, xT + 0.004, 1.68, -0.10); Q(uvM(new THREE.PlaneGeometry(1.34, 1.36), 0.3, 0.27), pers, xT - 0.0135, 1.68, -0.10); P.add(RB(0.03, 0.045, 1.28, 0.01), alu, xT - 0.022, 1.05, -0.10); P.add(RB(0.035, 0.03, 0.34, 0.01), negro, xT - 0.04, 1.05, -0.10);
    const gal = (() => { const [c, x] = lienzo(512, 128); x.fillStyle = '#d7df1c'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#b3160e'; for (const s of [-1, 1]) for (let i = -1; i < 5; i++) { x.beginPath(); for (const [k, [u, v]] of [[i * 86 + 6, 0], [i * 86 + 49, 0], [i * 86 + 135, 128], [i * 86 + 92, 128]].entries()) x[k ? 'lineTo' : 'moveTo'](256 + s * u, v); x.save(); x.beginPath(); x.rect(s > 0 ? 256 : 0, 0, 256, 128); x.clip(); x.beginPath(); for (const [k, [u, v]] of [[i * 86 + 6, 0], [i * 86 + 49, 0], [i * 86 + 135, 128], [i * 86 + 92, 128]].entries()) x[k ? 'lineTo' : 'moveTo'](256 + s * u, v); x.closePath(); x.fill(); x.restore(); } x.fillStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < 128; i += 4) x.fillRect(0, i, 512, 1); return polvo(MS({ map: tx(c), roughness: 0.5, metalness: 0.1 }), 0.8, 'f'); })();
    Q(new THREE.PlaneGeometry(2.36, 0.24), gal, xT - 0.006, 0.79, 0);
    const pil = MS({ color: 0x9a0d08, emissive: 0xff1a08, emissiveIntensity: 0.55, roughness: 0.25 });
    for (const s of [-1, 1]) { P.add(RB(0.05, 0.62, 0.17, 0.02), negro, xT - 0.012, 1.34, s * 1.12); for (const [y, m] of [[1.54, pil], [1.36, ambar], [1.18, faro]]) P.add(RB(0.03, 0.15, 0.13, 0.015), m, xT - 0.034, y, s * 1.12); P.add(RB(0.03, 0.13, 0.30, 0.01), negro, xT - 0.004, 2.66, s * 0.98); P.add(RB(0.03, 0.095, 0.26, 0.01), foco, xT - 0.012, 2.66, s * 0.98);
      P.add(RB(0.02, 0.42, 0.52, 0.01), negro, -1.80, 0.42, s * 0.98); }
    { const z = 0.86; for (const s of [-1, 1]) P.add(CY(0.018, 2.36, 10), inox, xT - 0.095, 1.90, z + s * 0.17); for (let k = 0; k < 7; k++) P.add(CY(0.014, 0.34, 8).rotateX(H), inox, xT - 0.095, 0.86 + k * 0.33, z); for (const y of [0.95, 2.55]) for (const s of [-1, 1]) P.add(CY(0.012, 0.10, 6).rotateZ(H), inox, xT - 0.045, y, z + s * 0.17); }
    P.add(RB(0.20, 0.20, 2.44, 0.05), negro, xT - 0.06, 0.52, 0); P.add(uvXZ(RB(0.22, 0.02, 2.30, 0.006), 0.17), damero, xT - 0.06, 0.628, 0); P.add(RB(0.012, 0.115, 0.53, 0.004), MS({ color: 0xf1f1ee, roughness: 0.5 }), xT - 0.166, 0.52, -0.45);
    const [g, m] = letras(1.36, 0.22, 'BOMBEROS', '#f4f3ee'); Q(g, m, xT - 0.004, 2.64, -0.10); }

  // ---- el techo: suelo de damero, petos, escalera, mangotes, cofres, tapas, cañón y mástil de focos (lo que se ve desde el dron)
  P.add(uvXZ(new THREE.PlaneGeometry(5.66, 2.34).rotateX(-H), 0.21), damero, -1.29, YT + 0.004, 0);
  for (const s of [-1, 1]) { P.add(RB(5.78, 0.13, 0.07, 0.025), rojo, -1.29, YT + 0.05, s * 1.205); P.add(CY(0.018, 5.4, 10).rotateZ(H), inox, -1.29, YT + 0.19, s * 1.205); for (let k = 0; k < 6; k++) P.add(CY(0.014, 0.12, 8), inox, -3.94 + k * 1.06, YT + 0.13, s * 1.205); }
  for (const x of [-4.155, 1.575]) P.add(RB(0.07, 0.13, 2.40, 0.025), rojo, x, YT + 0.05, 0);
  // escalera de dos tramos, tumbada sobre sus apoyos
  { const z = -0.66, x0 = -4.05, x1 = 1.35, y = YT + 0.33; for (const s of [-1, 1]) for (const [dy, a, sz] of [[0, 0.23, 0.030], [0.075, 0.185, 0.026]]) P.add(RB(x1 - x0 - (dy ? 0.25 : 0), 0.062, sz, 0.006), alu, (x0 + x1) / 2 + (dy ? 0.06 : 0), y + dy, z + s * a); for (let k = 0; k < 18; k++) { P.add(CY(0.015, 0.45, 8).rotateX(H), alu, x0 + 0.17 + k * 0.30, y, z); if (k < 17) P.add(CY(0.014, 0.36, 8).rotateX(H), alu, x0 + 0.30 + k * 0.30, y + 0.075, z); }
    for (const x of [-3.5, -1.3, 0.9]) { P.add(RB(0.07, 0.30, 0.07, 0.01), negro, x, YT + 0.15, z - 0.2); P.add(RB(0.07, 0.30, 0.07, 0.01), negro, x, YT + 0.15, z + 0.2); P.add(RB(0.06, 0.05, 0.62, 0.01), negro, x, YT + 0.285, z); } for (const s of [-1, 1]) P.add(RB(0.10, 0.09, 0.05, 0.02), rojoP, x1 + 0.03, y, z + s * 0.23); }
  // dos mangotes de aspiración con sus racores, en su cuna
  for (const [z, x0] of [[-0.10, -3.55], [0.10, -3.40]]) { P.add(CY(0.075, 2.5, 18).rotateZ(H), goma, x0 + 1.25, YT + 0.12, z); for (let k = 0; k < 24; k++) P.add(new THREE.TorusGeometry(0.076, 0.008, 4, 12).rotateY(H), goma, x0 + 0.06 + k * 0.103, YT + 0.12, z); for (const x of [x0 - 0.06, x0 + 2.56]) P.add(CY(0.092, 0.12, 20).rotateZ(H), alu, x, YT + 0.12, z); } for (const x of [-3.0, -1.6]) P.add(RB(0.07, 0.06, 0.48, 0.01), negro, x, YT + 0.03, 0);
  // cofres de aluminio con sus tapas, asas y cierres
  for (const [x0, x1] of [[-4.0, -2.45], [-2.38, -0.75]]) { const w = x1 - x0, x = (x0 + x1) / 2; P.add(RB(w, 0.30, 0.56, 0.02), alu, x, YT + 0.155, 0.80); P.add(uvXZ(RB(w + 0.03, 0.028, 0.60, 0.010), 0.21), damero, x, YT + 0.318, 0.80); for (const q of [-0.3, 0.3]) { P.add(RB(0.16, 0.02, 0.02, 0.006), negro, x + q * w, YT + 0.345, 1.02); P.add(RB(0.05, 0.07, 0.02, 0.006), negro, x + q * w, YT + 0.27, 1.095); } }
  // tapa de la cisterna, trampilla y cañón
  { const T = (g, m, x, y, z) => P.mat(conUV(g), m, new THREE.Matrix4().makeRotationX(-H).setPosition(x, y, z)); T(torno([[0.27, 0], [0.27, 0.05, 0.012], [0.23, 0.065, 0.01], [0, 0.07]], 32), alu, -0.32, YT, 0.42); P.add(RB(0.30, 0.03, 0.035, 0.01), negro, -0.32, YT + 0.085, 0.42); P.add(uvXZ(RB(0.72, 0.05, 0.62, 0.015), 0.21), damero, 0.62, YT + 0.03, 0.74); P.add(RB(0.14, 0.025, 0.025, 0.008), negro, 0.62, YT + 0.068, 0.96);
    T(torno([[0.11, 0], [0.11, 0.03, 0.008], [0.06, 0.05, 0.01], [0.06, 0.24]], 24), rojoP, 0.42, YT, 0.10); P.add(new THREE.SphereGeometry(0.085, 18, 12), rojoP, 0.42, YT + 0.28, 0.10); P.add(CY(0.048, 0.52, 18, 0.036).rotateZ(-H), rojoP, 0.70, YT + 0.34, 0.10, 0, 0, 0.16); P.add(CY(0.062, 0.14, 18).rotateZ(-H), negro, 1.0, YT + 0.39, 0.10, 0, 0, 0.16); }
  // mástil de focos plegado, delante
  { P.add(RB(0.30, 0.18, 0.34, 0.02), negro, 1.28, YT + 0.09, 0.82); P.add(CY(0.035, 0.85, 14).rotateX(H), inox, 1.28, YT + 0.23, 0.45); for (const [dx, dz] of [[-0.14, -0.13], [-0.14, 0.13], [0.14, -0.13], [0.14, 0.13]]) { P.add(RB(0.25, 0.09, 0.22, 0.015), negro, 1.28 + dx, YT + 0.29, 0.82 + dz, 0, 0, 0.12); P.add(RB(0.21, 0.012, 0.18, 0.004), foco, 1.28 + dx - 0.005, YT + 0.339, 0.82 + dz, 0, 0, 0.12); } }
  // techo de la cabina: trampilla, bocinas, antena y base del puente de luces
  P.add(RB(0.62, 0.05, 0.74, 0.02), negro, 2.35, 2.878, 0); P.add(RB(0.52, 0.02, 0.62, 0.01), rojo, 2.35, 2.902, 0); for (const z of [-0.86, -0.72]) P.add(CY(0.020, 0.52, 12, 0.055).rotateZ(H), inox, 2.75, 2.93, z); P.add(CY(0.006, 0.9, 6), negro, 1.98, 3.28, 0.9);
  P.add(RB(0.36, 0.05, 1.96, 0.02), negro, 3.34, 2.895, 0); P.add(RB(0.30, 0.13, 0.42, 0.03), MS({ color: 0xe6e8e8, roughness: 0.35 }), 3.34, 2.975, 0);
  P.monta(G); L.monta(G);

  // ---- luces azules: cúpulas con el haz que gira dentro (aL: posición desde el centro de su cúpula; aF: fase y sentido)
  const UL = { uGi: { value: 0 } }, azul = MS({ color: 0x0c2a9a, roughness: 0.16, metalness: 0.0 });
  azul.onBeforeCompile = s => { s.uniforms.uGi = UL.uGi; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; attribute vec2 aF; varying vec3 vL, vV; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vF=aF; vV=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-(position-aL);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGi; varying vec3 vL, vV; varying vec2 vF;').replace('#include <emissivemap_fragment>', `float an=uGi*vF.y+vF.x; vec2 h=vec2(cos(an),sin(an)), q=normalize(vL.xz+1e-5), c=normalize(vV.xz); float haz=pow(max(dot(h,q),0.),9.), mira=pow(max(dot(h,c),0.),40.);
      float nu=pow(max(dot(q,c),0.),6.)*smoothstep(.0,.05,vL.y); totalEmissiveRadiance=vec3(.012,.07,.95)*(.07+2.6*haz+1.5*mira)+vec3(.30,.55,1.)*mira*nu*2.6;`); };
  { const LL = [], cup = (x, y, z, r, h, f, v) => { const g = torno([[r * 0.98, 0], [r, h * 0.7, r * 0.5], [r * 0.55, h, r * 0.2], [0, h]], 22).toNonIndexed(); g.rotateX(-H); const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 3] = g.attributes.position.getX(i); a[i * 3 + 1] = g.attributes.position.getY(i); a[i * 3 + 2] = g.attributes.position.getZ(i); b[i * 2] = f; b[i * 2 + 1] = v; } g.deleteAttribute('aCO'); g.setAttribute('aL', new THREE.BufferAttribute(a, 3)); g.setAttribute('aF', new THREE.BufferAttribute(b, 2)); g.translate(x, y, z); LL.push(g); };
    cup(3.34, 2.92, 0.80, 0.145, 0.17, 0, 1); cup(3.34, 2.92, 0.46, 0.13, 0.15, 2.1, -1.13); cup(3.34, 2.92, -0.46, 0.13, 0.15, 0.7, 1.13); cup(3.34, 2.92, -0.80, 0.145, 0.17, 3.4, -1); for (const s of [-1, 1]) cup(-3.98, YT + 0.10, s * 1.06, 0.11, 0.16, s * 1.4 + 1, s * 1.07);
    const o = new THREE.Mesh(mergeGeometries(LL), azul); o.castShadow = true; G.add(o); for (const s of [-1, 1]) { const f = new THREE.Mesh(RB(0.03, 0.05, 0.16, 0.012), MS({ color: 0x1236b4, emissive: 0x2a62ff, emissiveIntensity: 1, roughness: 0.2 })); f.position.set(4.205, 1.245, s * 0.62); f.name = 'destello'; f.userData.s = s; G.add(f); } }
  // la sombra de debajo (el mapa del sol no oscurece la luz del cielo)
  { const [c, x] = lienzo(256, 512); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); x.filter = 'blur(13px)'; x.fillStyle = '#fff'; x.fillRect(34, 34, 188, 444); const m = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.5).rotateX(-H), new THREE.MeshBasicMaterial({ color: 0x060709, alphaMap: tx(c, false), transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); { const u = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getY(i), u.getX(i)); } m.position.y = 0.006; m.renderOrder = 2; m.name = 'sombra_camion'; G.add(m); }
  const dest = G.children.filter(o => o.name === 'destello');
  return { G, set(t, S) { const r = S.reloj(t); UL.uGi.value = (r * 7.4) % (TAU * 100); for (const o of dest) { const q = ((r * 2.2 + (o.userData.s > 0 ? 0.5 : 0)) % 1 + 1) % 1; o.material.emissiveIntensity = q < 0.12 || (q > 0.2 && q < 0.32) ? 5 : 0.25; } } };
}
