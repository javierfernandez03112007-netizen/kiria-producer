// El CAMIÓN de «¡Ni una gota!»: la autobomba del kit con el hueco de la bomba en la trasera, su persiana, pilotos, estribo y mando del cebado.
// La bomba, el mangote y el agua van en bombas.js. Función pura de t (persiana(u), palanca(u)).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

// ------------------------------------------------------------------ utilidades (también las usa bombas.js)
// altura (lienzo en grises) → mapa de normales
export function normalDe(c, k = 2, rep = null) {
  const w = c.width, h = c.height, a = c.getContext('2d').getImageData(0, 0, w, h).data, o = lienzo(w, h), x = o.getContext('2d'), im = x.createImageData(w, h), H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = a[i * 4] / 255 * k * w / 256;
  for (let j = 0; j < h; j++) { const u = ((j + h - 1) % h) * w, d = ((j + 1) % h) * w, m = j * w; for (let i = 0; i < w; i++) {
    const dx = H[m + (i + w - 1) % w] - H[m + (i + 1) % w], dy = H[d + i] - H[u + i], l = 127.5 / Math.hypot(dx, dy, 1), q = (m + i) * 4; im.data[q] = 127.5 + dx * l; im.data[q + 1] = 127.5 + dy * l; im.data[q + 2] = 127.5 + l; im.data[q + 3] = 255; } }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(...rep); return t;
}
const tx = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
// grano de fundición (altura)
export function grano(N = 256, gordo = 1) { const c = lienzo(N, N), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 5200; i++) { const v = 70 + rnd(i) * 116 | 0, a = rnd(i + 0.3) * N, b = rnd(i + 0.6) * N, s = (0.5 + rnd(i + 0.9) * 1.7) * gordo; x.fillStyle = `rgba(${v},${v},${v},0.33)`; for (const [p, q] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { x.beginPath(); x.arc(a + p, b + q, s, 0, TAU); x.fill(); } } return c; }
// lo que se refleja en los metales del hueco: sus paredes de aluminio, las tiras LED y, por la abertura (+Z), el anochecer y el suelo
let ENV = null;
export function envHueco() {
  if (ENV) return ENV; const W = 512, H = 256, D = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat, o = V(-0.22, 1.86, -0.3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const az = ((i + 0.5) / W - 0.5) * TAU, el = ((j + 0.5) / H - 0.5) * Math.PI, x = Math.cos(el) * Math.cos(az), y = Math.sin(el), z = Math.cos(el) * Math.sin(az);
    const kx = ((x > 0 ? 1.13 : -1.13) - o.x) / x, ky = ((y > 0 ? 2.78 : 0.62) - o.y) / y, kz = ((z > 0 ? 0 : -1.27) - o.z) / z, k = Math.min(kx, ky, kz), X = o.x + x * k, Y = o.y + y * k, Z = o.z + z * k; let c;
    if (k === kz && z > 0) { const f = 1.05 * Math.exp(-(((el - 0.2) / 0.34) ** 2)) * Math.exp(-(((az - Math.PI / 2) / 0.8) ** 2)); c = (y > 0.05 ? [0.34 + 0.2 * y, 0.32 + 0.2 * y, 0.42 + 0.22 * y] : [0.26, 0.15, 0.09]).map((v, n) => v + f * [0.96, 1, 1.05][n]); }   // un foco ancho de frente, para que el metal se lea
    else { const l = 0.16 + 0.5 * sm(0.62, 2.78, Y) * sm(-1.6, -0.1, Z), n = 0.85 + 0.3 * fb(X * 5 + Z * 5, Y * 5); c = [l * 0.93 * n, l * n, l * 1.07 * n]; if (k === ky && y < 0) c = c.map(v => v * 0.7);
      if (k === kx && Z > -0.13 && Z < -0.02 && Y > 0.75 && Y < 2.68) c = [13, 14.5, 16]; if (k === ky && y > 0 && Z > -0.2 && Z < -0.04 && Math.abs(X) < 1.0) c = [15, 17, 19]; }
    const q = (j * W + i) * 4; D[q] = hf(c[0]); D[q + 1] = hf(c[1]); D[q + 2] = hf(c[2]); D[q + 3] = hf(1);
  }
  ENV = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); ENV.mapping = THREE.EquirectangularReflectionMapping; ENV.minFilter = ENV.magFilter = THREE.LinearFilter; ENV.wrapS = THREE.RepeatWrapping; ENV.colorSpace = THREE.LinearSRGBColorSpace; ENV.needsUpdate = true; return ENV;
}
// dentro del hueco no llega la luz del incendio: sus focos no dan sombra y atravesarían el camión (aquí no se calculan: además sale más barato)
// y llega la de las tiras LED (uFoco), calculada solo en estos materiales para no encarecer el resto de la escena
export const FOCO = { value: 0 };
export function sinFuego(m, clave = '', led = true) {
  const antes = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { antes.call(m, s, q); s.uniforms.uFoco = FOCO; 
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFoco;').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0')
      + (led ? '\n{ vec3 lv=(viewMatrix*vec4(-.1,2.66,-.13,1.)).xyz-geometryPosition; float ld=length(lv), lk=clamp(1.-pow(ld/4.2,4.),0.,1.); directLight.direction=lv/ld; directLight.color=uFoco*vec3(.72,.81,1.)*lk*lk/max(pow(ld,1.7),.01); RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }\n' : '')); };
  m.customProgramCacheKey = () => 'sinFuego' + led + clave; return m;
}
// polvo y barro en los bajos (por la altura del mundo), con salpicaduras
function sucio(m, y0, y1, k = 0.85) {
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSu;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvSu=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSu; float hSu(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nSu(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hSu(i),hSu(i+vec2(1,0)),f.x),mix(hSu(i+vec2(0,1)),hSu(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float kSu; { vec2 q=vec2(vSu.x+vSu.z,vSu.y); float n=.6*nSu(q*5.)+.4*nSu(q*17.), g=1.-smoothstep(${y0.toFixed(2)},${y1.toFixed(2)},vSu.y+.34*(n-.5)); kSu=${k.toFixed(2)}*g*(.55+.45*nSu(q*vec2(31.,9.)))+.10*smoothstep(.45,.8,nSu(q*vec2(9.,2.2)))*(1.-.6*g)+.5*g*step(.80,nSu(q*46.)); kSu=clamp(kSu,0.,.9); }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.13,.085)*(.75+.5*nSu(vSu.xy*23.)),kSu); roughnessFactor=mix(roughnessFactor,.96,kSu);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-kSu;\n#endif'); };
  m.customProgramCacheKey = () => `sucio${y0}${y1}${k}`; return m;
}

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
  // cabina: lunas oscuras que reflejan el cielo, con su goma; paso de rueda con aleta y los peldaños en un cajón pegado a la carrocería, delante de la rueda
  { const lunaT = (() => { const c = lienzo(512, 384), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 384); for (const [k, q] of [[0, '#55535f'], [0.3, '#302f3a'], [0.62, '#101116'], [1, '#040506']]) g.addColorStop(k, q); x.fillStyle = g; x.fillRect(0, 0, 512, 384);
      for (let i = 0; i < 26; i++) { x.save(); x.translate(rnd(i + 0.1) * 512, 20 + rnd(i + 0.5) * 130); x.scale(3.4, 1); const q = 14 + 24 * rnd(i + 0.8), h = x.createRadialGradient(0, 0, 0, 0, 0, q), v = rnd(i + 0.3) > 0.5 ? '196,190,206' : '12,12,18'; h.addColorStop(0, `rgba(${v},0.10)`); h.addColorStop(1, `rgba(${v},0)`); x.fillStyle = h; x.fillRect(-q, -q, 2 * q, 2 * q); x.restore(); }
      x.fillStyle = 'rgba(5,6,8,0.75)'; x.beginPath(); x.moveTo(0, 384); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, 236 - 46 * fb(i * 0.17, 3.1) - 12 * fb(i * 0.9, 7.7)); x.lineTo(512, 384); x.fill();
      { const h = x.createRadialGradient(500, 262, 0, 500, 262, 120); h.addColorStop(0, 'rgba(255,128,38,0.42)'); h.addColorStop(0.4, 'rgba(214,84,20,0.15)'); h.addColorStop(1, 'rgba(200,70,16,0)'); x.fillStyle = h; x.fillRect(0, 0, 512, 384); }
      for (const [a, w, o] of [[150, 86, 0.075], [262, 26, 0.055]]) { x.fillStyle = `rgba(226,230,240,${o})`; x.beginPath(); x.moveTo(a + 150, 0); x.lineTo(a + 150 + w, 0); x.lineTo(a + w - 60, 384); x.lineTo(a - 60, 384); x.fill(); } return tx(c); })();
    const luna = new THREE.MeshBasicMaterial({ map: lunaT, toneMapped: false }), gm = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.8, side: THREE.DoubleSide }), alP = new THREE.MeshStandardMaterial({ color: 0xaeb4ba, metalness: 0.8, roughness: 0.42, envMap: envHueco(), envMapIntensity: 0.6 }), mete = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; AB.add(o); return o; };
    for (const o of [...AB.children]) { if (o.isGroup && Math.abs(Math.abs(o.position.z) - 1.06) < 0.01) o.position.z = Math.sign(o.position.z) * 1.1; if (!o.isMesh) continue; const p = o.position, b = (o.geometry.computeBoundingBox(), o.geometry.boundingBox.getSize(V(0, 0, 0))), s = Math.sign(p.z);
      if (o.material.metalness === 0.9 && o.material.color.b < 0.02) { o.material = gm; const lado = b.x > 0.5, g = new THREE.PlaneGeometry((lado ? b.x : b.z) - 0.05, b.y - 0.05); if (lado && s < 0) { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, 1 - u.getX(i)); }
        const l = new THREE.Mesh(g, luna); l.position.set(p.x + (lado ? 0 : b.x / 2 + 0.003), p.y, p.z + (lado ? s * (b.z / 2 + 0.003) : 0)); l.rotation.y = lado ? (s < 0 ? Math.PI : 0) : Math.PI / 2; AB.add(l); if (b.x > 0.5) mete(new RoundedBoxGeometry(b.x + 0.07, b.y + 0.07, 0.04, 3, 0.03), gm).position.set(p.x, p.y, p.z - s * 0.004); }
      if (Math.abs(b.x - 0.5) < 0.01 && Math.abs(b.z - 0.3) < 0.01 && p.x > 2.5) AB.remove(o); }
    for (const s of [-1, 1]) { mete(new RoundedBoxGeometry(0.56, 0.62, 0.32, 3, 0.03), gm).position.set(3.73, 0.69, s * 1.095); for (const y of [0.46, 0.78]) mete(new RoundedBoxGeometry(0.5, 0.035, 0.12, 2, 0.01), alP).position.set(3.73, y, s * 1.235);
      for (const x of [2.75, -2.3]) { mete(new THREE.CircleGeometry(0.62, 48, 0, Math.PI), gm).position.set(x, 0.52, s * 1.2535);
        const a = new THREE.Shape(); a.absarc(0, 0, 0.665, 0, Math.PI, false); a.absarc(0, 0, 0.605, Math.PI, 0, true); a.closePath(); mete(new THREE.ExtrudeGeometry(a, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, -0.0375), gm).position.set(x, 0.52, s * 1.283); } } }
  const G = new THREE.Group(); G.name = 'trasera'; scene.add(G);
  const caja = (w, h, d, m, x, y, z, r = 0.02) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; G.add(b); return b; };
  caja(2.5, 2.4, 4.9, rojo, 0, 1.85, -3.75, 0.05); caja(2.25, 0.35, 6.8, negro, 0, 0.72, -4.75, 0.03);
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.75, metalness: 0.2 }), dentro = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.6, metalness: 0.35 });
  // la chapa de la trasera: el mismo rojo, con el reflejo sobrio del hueco (el del cielo la lavaba a salmón)
  const rojoC = sinFuego(rojo.clone(), 'chapa', false); rojoC.color.setHex(0x9c0f0b); rojoC.envMap = envHueco(); rojoC.envMapIntensity = 0.26;
  for (const s of [-1, 1]) caja(0.1, 2.44, 1.32, rojo, s * 1.2, 1.83, -0.66, 0.03);
  caja(2.3, 2.4, 0.03, dentro, 0, 1.8, -1.285, 0.005);
  for (const s of [-1, 1]) caja(0.02, 2.36, 1.28, dentro, s * 1.142, 1.82, -0.65, 0.005);
  caja(2.4, 0.09, 1.34, oscuro, 0, 0.575, -0.66, 0.02);                               // suelo del hueco
  // el techo, con la ranura por la que sale el tubo (se desliza con la carcasa)
  caja(2.5, 0.1, 0.32, rojoC, 0, 3.04, -0.16, 0.02); caja(2.5, 0.1, 0.62, rojo, 0, 3.04, -1.0, 0.02);
  caja(0.72, 0.1, 0.4, rojo, -0.89, 3.04, -0.5, 0.02); caja(0.5, 0.1, 0.4, rojo, 1.0, 3.04, -0.5, 0.02);
  // el cajón del rollo de la persiana (liso: ahí caen los subtítulos; BOMBEROS va pintado en las lamas)
  caja(2.3, 0.24, 0.16, rojoC, 0, 2.9, 0.02, 0.03);
  // piezas fijas: se funden por material al final (pocas llamadas de dibujo)
  const LOTE = new Map(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _u = V(1, 1, 1);
  const pz = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _u)); if (!LOTE.has(m)) LOTE.set(m, []); LOTE.get(m).push(g.index ? g.toNonIndexed() : g); };
  const funde = padre => { for (const [m, L] of LOTE) { const o = new THREE.Mesh(mergeGeometries(L), m); o.castShadow = !m.transparent && !m.userData.sinSombra; o.receiveShadow = true; padre.add(o); } LOTE.clear(); };
  const RB = (w, h, d, r = 0.008) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), CY = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n), MS = o => new THREE.MeshStandardMaterial(o), ENVH = envHueco(), H2 = Math.PI / 2;
  // ---- el hueco por dentro: chapa damero, paneles de aluminio con juntas y remaches, tiras LED y la fontanería del fondo
  const inox = sinFuego(MS({ color: 0xc6cbd0, metalness: 1, roughness: 0.3, envMap: ENVH, envMapIntensity: 0.85 })), laton = sinFuego(MS({ color: 0xc79a45, metalness: 1, roughness: 0.32, envMap: ENVH })), goma = MS({ color: 0x141516, roughness: 0.8 }), rojoV = MS({ color: 0xc01a12, roughness: 0.4, envMap: ENVH, envMapIntensity: 0.5 }), azulV = MS({ color: 0x1b4f9c, roughness: 0.4, envMap: ENVH, envMapIntensity: 0.5 });
    { // damero: lágrimas cruzadas
    const N = 256, a = lienzo(N, N), x = a.getContext('2d'); x.fillStyle = '#404040'; x.fillRect(0, 0, N, N);
    const lag = (u, v, g) => { for (const [i, j] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { x.save(); x.translate(u + i, v + j); x.rotate(g); x.scale(1, 0.3); const q = x.createRadialGradient(0, 0, 4, 0, 0, 46); q.addColorStop(0, '#ffffff'); q.addColorStop(0.62, '#e8e8e8'); q.addColorStop(1, '#404040'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 46, 0, TAU); x.fill(); x.restore(); } };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) lag(64 + 128 * i, 64 + 128 * j, ((i + j) % 2 ? 1 : -1) * Math.PI / 4);
    var damN = normalDe(a, 5); const c = lienzo(N, N), y = c.getContext('2d'); y.drawImage(a, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = '#d5d8dc'; y.fillRect(0, 0, N, N); y.globalCompositeOperation = 'source-over'; y.fillStyle = 'rgba(150,152,155,0.62)'; y.fillRect(0, 0, N, N); var damC = tx(c, [1, 1]);
  }
  const damero = (w, d) => { const n = damN.clone(), m = damC.clone(); n.repeat.set(w / 0.17, d / 0.17); m.repeat.set(w / 0.17, d / 0.17); n.needsUpdate = m.needsUpdate = true; return sinFuego(MS({ map: m, normalMap: n, metalness: 0.75, roughness: 0.42, envMap: ENVH, envMapIntensity: 0.85 })); };
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.27, 1.28).rotateX(-H2), damero(2.27, 1.28)); o.position.set(0, 0.6215, -0.64); o.receiveShadow = true; G.add(o); }
  const panel = (w, h, nx, ny, s) => {                                                  // paneles: color (con la caída de la luz LED) y relieve
    const P = 300, W = Math.round(w * P), H = Math.round(h * P), a = lienzo(W, H), x = a.getContext('2d'), c = lienzo(W, H), y = c.getContext('2d'); x.fillStyle = '#909090'; x.fillRect(0, 0, W, H); y.fillStyle = '#aab0b6'; y.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) { const v = rnd(i + s) * H, q = 0.03 + 0.05 * rnd(i + s + 0.4); y.fillStyle = rnd(i + s + 0.7) > 0.5 ? `rgba(255,255,255,${q})` : `rgba(30,34,40,${q})`; y.fillRect(rnd(i + s + 0.2) * W - 60, v, 80 + 260 * rnd(i + s + 0.9), 1); }
    const remache = (u, v) => { const g = x.createRadialGradient(u, v, 0.5, u, v, 5.2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#d8d8d8'); g.addColorStop(1, '#909090'); x.fillStyle = g; x.beginPath(); x.arc(u, v, 5.2, 0, TAU); x.fill(); y.fillStyle = 'rgba(20,24,28,0.34)'; y.beginPath(); y.arc(u + 0.6, v + 1.4, 5.6, 0, TAU); y.fill(); y.fillStyle = '#c9ced3'; y.beginPath(); y.arc(u, v, 4.2, 0, TAU); y.fill(); };
    const junta = (x0, y0, w0, h0) => { x.fillStyle = '#303030'; x.fillRect(x0, y0, w0, h0); y.fillStyle = 'rgba(22,25,29,0.85)'; y.fillRect(x0, y0, w0, h0); };
    for (let i = 0; i <= nx; i++) { const u = i * W / nx; if (i && i < nx) junta(u - 1.5, 0, 3, H); for (let v = 20; v < H; v += 34) for (const e of [-13, 13]) if (u + e > 4 && u + e < W - 4) remache(u + e, v); }
    for (let j = 1; j < ny; j++) { const v = j * H / ny; junta(0, v - 1.5, W, 3); for (let u = 30; u < W; u += 34) for (const e of [-13, 13]) remache(u, v + e); }
    { const g = y.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.20)'); g.addColorStop(0.3, 'rgba(0,0,0,0.02)'); g.addColorStop(0.8, 'rgba(18,16,16,0.40)'); g.addColorStop(1, 'rgba(28,18,12,0.72)'); y.fillStyle = g; y.fillRect(0, 0, W, H); }
    for (let i = 0; i < 26; i++) { const u = rnd(i + s + 3.1) * W, v = H * (0.5 + 0.5 * rnd(i + s + 3.4)), g = y.createLinearGradient(0, v, 0, H); g.addColorStop(0, 'rgba(40,28,20,0.0)'); g.addColorStop(1, 'rgba(40,28,20,0.20)'); y.fillStyle = g; y.fillRect(u, v, 3 + 16 * rnd(i + s + 3.8), H - v); }
    return sinFuego(MS({ map: tx(c), normalMap: normalDe(a, 3), metalness: 0.6, roughness: 0.46, envMap: ENVH, envMapIntensity: 0.55 }));
  };
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(2.264, 2.36), panel(2.264, 2.36, 3, 2, 1)); f.position.set(0, 1.8, -1.268); f.receiveShadow = true; G.add(f);
    const mL = panel(1.26, 2.36, 2, 2, 50); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 2.36), mL); l.position.set(s * 1.131, 1.8, -0.638); l.rotation.y = -s * H2; l.receiveShadow = true; G.add(l); } }
  // tiras LED: dintel y las dos jambas (encienden al subir la persiana) y su luz
  const led = MS({ color: 0x9aa4ae, emissive: 0xe2efff, emissiveIntensity: 0, roughness: 0.4 }); led.userData.sinSombra = true;
  pz(RB(1.96, 0.016, 0.03), led, 0, 2.765, -0.1); for (const s of [-1, 1]) { pz(RB(0.016, 1.9, 0.026), led, s * 1.116, 1.72, -0.062); pz(RB(0.03, 1.96, 0.012), inox, s * 1.122, 1.72, -0.082); }
  { // fontanería: colector abajo, bajantes con válvula de bola, cable y caja de conexiones
    const zf = -1.17, tub = (r, L, x, y, z, rz = 0) => pz(CY(r, L, 20), inox, x, y, z, 0, 0, rz), brida = (x, y, z, r, rz = 0) => { pz(CY(r, 0.03, 26), inox, x, y, z, 0, 0, rz); };
    tub(0.055, 2.2, 0, 0.84, zf, H2); for (const x of [-0.72, 0.02, 0.62]) { brida(x - 0.017, 0.84, zf, 0.088, H2); brida(x + 0.017, 0.84, zf, 0.088, H2); }
    const valv = (x, y, m, g) => { pz(CY(0.062, 0.1, 24), laton, x, y, zf); pz(new THREE.SphereGeometry(0.072, 22, 14), laton, x, y, zf); for (const s of [-1, 1]) pz(CY(0.06, 0.03, 6), laton, x, y + s * 0.066, zf); pz(CY(0.014, 0.09, 12), inox, x, y, zf + 0.09, H2); const L = RB(0.2, 0.026, 0.012, 0.005); L.translate(0.075, 0, 0); pz(L, m, x, y, zf + 0.138, 0, 0, g); };
    tub(0.042, 1.86, -0.985, 1.79, zf); valv(-0.985, 1.13, azulV, 0.9); brida(-0.985, 0.93, zf, 0.075); tub(0.042, 1.3, 1.0, 1.5, zf); valv(1.0, 1.83, rojoV, 2.2); brida(1.0, 0.93, zf, 0.075);
    pz(new THREE.TorusGeometry(0.09, 0.042, 14, 20, H2), inox, 0.91, 2.15, zf); tub(0.042, 0.34, 0.74, 2.24, zf, H2);
    for (const y of [1.35, 2.3]) pz(RB(0.13, 0.03, 0.05), inox, -0.985, y, zf - 0.04);
    pz(RB(0.17, 0.22, 0.08, 0.012), goma, 1.03, 1.25, -1.21); pz(CY(0.008, 0.01, 12), MS({ color: 0x103018, emissive: 0x39e07a, emissiveIntensity: 1.6 }), 1.03, 1.31, -1.166, H2);
    for (const P of [[V(1.03, 1.15, -1.2), V(1.06, 0.98, -1.1), V(1.05, 0.74, -0.8), V(1.0, 0.7, -0.5), V(0.98, 0.79, -0.33)], [V(1.05, 1.36, -1.22), V(1.1, 1.7, -1.24), V(1.1, 2.3, -1.24), V(1.08, 2.7, -1.2)], [V(-1.09, 0.7, -1.23), V(-1.1, 1.5, -1.24), V(-1.1, 2.7, -1.22)]]) pz(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, 0.012, 8), goma);
    // dos manómetros sin cifras: esfera, arco y aguja
    const esf = g => { const c = lienzo(256, 256), x = c.getContext('2d'); x.translate(128, 128); x.fillStyle = '#eef0ee'; x.beginPath(); x.arc(0, 0, 128, 0, TAU); x.fill(); x.lineWidth = 11; x.strokeStyle = '#c4281c'; x.beginPath(); x.arc(0, 0, 90, Math.PI * 0.02, Math.PI * 0.25); x.stroke(); x.strokeStyle = '#1a1d20'; for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.75 + 1.5 * i / 20), r = i % 5 ? 84 : 72; x.lineWidth = i % 5 ? 4 : 8; x.beginPath(); x.moveTo(r * Math.cos(a), r * Math.sin(a)); x.lineTo(102 * Math.cos(a), 102 * Math.sin(a)); x.stroke(); }
      const a = Math.PI * (0.75 + 1.5 * g); x.lineWidth = 9; x.beginPath(); x.moveTo(-26 * Math.cos(a), -26 * Math.sin(a)); x.lineTo(82 * Math.cos(a), 82 * Math.sin(a)); x.stroke(); x.fillStyle = '#1a1d20'; x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill(); return tx(c); };
    for (const [x, y, g] of [[-0.985, 2.6, 0.12], [1.0, 2.52, 0.55]]) { pz(CY(0.092, 0.05, 36), goma, x, y, -1.225, H2); pz(new THREE.TorusGeometry(0.088, 0.011, 12, 44), inox, x, y, -1.198); const d = new THREE.Mesh(new THREE.CircleGeometry(0.084, 40), MS({ map: esf(g), roughness: 0.25, envMap: ENVH, envMapIntensity: 0.5 })); d.position.set(x, y, -1.1985); G.add(d); }
  }
  // franjas reflectantes en los montantes (con su uso), pilotos LED, parachoques de estribo, matrícula, asideros y luces azules
  const raya = (W, H, a, b, paso, uso) => { const c = lienzo(W, H), x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, W, H); x.fillStyle = b; for (let i = -4; i < H / paso + 4; i++) { x.beginPath(); x.moveTo(0, i * paso * 2); x.lineTo(W, i * paso * 2 + W * 0.75); x.lineTo(W, i * paso * 2 + W * 0.75 + paso); x.lineTo(0, i * paso * 2 + paso); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,0.10)'; x.lineWidth = 1; for (let i = 0; i < (W + H) / 7; i++) { x.beginPath(); x.moveTo(i * 7, 0); x.lineTo(i * 7 - H, H); x.moveTo(i * 7 - H, 0); x.lineTo(i * 7, H); x.stroke(); }
    for (let i = 0; i < 260 * uso; i++) { const v = H * Math.sqrt(rnd(i + 0.21)); x.fillStyle = `rgba(${52 + 30 * rnd(i) | 0},36,24,${0.10 + 0.32 * rnd(i + 0.7)})`; x.beginPath(); x.ellipse(rnd(i + 0.47) * W, v, 1 + 3 * rnd(i + 0.9), 1 + 7 * rnd(i + 0.33), 0, 0, TAU); x.fill(); }
    const g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(60,40,26,0)'); g.addColorStop(1, `rgba(60,40,26,${0.42 * uso})`); x.fillStyle = g; x.fillRect(0, 0, W, H); return tx(c); };
  const ft = raya(96, 1400, '#e0c81c', '#b3140e', 88, 1), pil = MS({ color: 0xb00d0a, emissive: 0x9c0806, emissiveIntensity: 1.2, roughness: 0.3 });
  // óptica de LED: fondo oscuro del color y puntos encendidos
  const optica = (nx, ny, fondo, punto, W = 256, H = 128) => { const c = lienzo(W, H), x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, W, H); const a = W / nx, b = H / ny, r = Math.min(a, b) * 0.46; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = (i + 0.5) * a, v = (j + 0.5) * b, g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, punto); g.addColorStop(1, fondo); x.fillStyle = g; x.beginPath(); x.arc(u, v, r, 0, TAU); x.fill(); } return tx(c); };
  const azul = MS({ color: 0x17348f, map: optica(4, 3, '#4a63b8', '#c9d8ff'), emissive: 0x3f74ff, emissiveMap: optica(4, 3, '#141c40', '#8fb0ff'), emissiveIntensity: 2, roughness: 0.12, metalness: 0.1 });
  { const lente = focos => { const c = lienzo(256, 128), x = c.getContext('2d'), e = lienzo(256, 128), y = e.getContext('2d'); x.fillStyle = '#3f58ae'; x.fillRect(0, 0, 256, 128); y.fillStyle = focos ? '#1d2c66' : '#10183a'; y.fillRect(0, 0, 256, 128);
      if (focos) for (const u of [70, 186]) for (const [q, a, b] of [[x, '#f2f6ff', 'rgba(120,150,235,0)'], [y, '#e8f0ff', 'rgba(60,100,230,0)']]) { const g = q.createRadialGradient(u, 64, 4, u, 64, 54); g.addColorStop(0, a); g.addColorStop(0.35, q === x ? 'rgba(190,208,255,0.9)' : 'rgba(150,185,255,0.95)'); g.addColorStop(1, b); q.fillStyle = g; q.fillRect(0, 0, 256, 128); }
      for (let i = 0; i < 32; i++) for (const q of [x, y]) { q.fillStyle = 'rgba(4,8,30,0.42)'; q.fillRect(i * 8, 0, 3, 128); q.fillStyle = 'rgba(210,224,255,0.16)'; q.fillRect(i * 8 + 4, 0, 1.5, 128); }
      return MS({ color: focos ? 0x3a5fd8 : 0x1c3a9c, map: tx(c), emissive: 0x3f74ff, emissiveMap: tx(e), emissiveIntensity: 2, roughness: 0.14, metalness: 0.1 }); };
    for (const o of [...AB.children]) if (o.isMesh && o.material.emissive && o.material.emissive.b > 0.5 && Math.abs(o.position.y - 2.95) < 0.02) AB.remove(o);
    const F = [lente(true), lente(false)]; var azF = F; pz(RB(1.98, 0.05, 0.4, 0.015), goma, 0, 2.9, -8.0); for (let i = 0; i < 5; i++) pz(RB(0.362, 0.115, 0.31, 0.035), F[i % 2], (i - 2) * 0.38, 2.98, -8.0); for (let i = 0; i < 6; i++) pz(RB(0.016, 0.125, 0.325, 0.005), goma, (i - 2.5) * 0.38, 2.98, -8.0); }
  const pilR = MS({ color: 0x8e0a08, emissive: 0xff2412, emissiveMap: optica(3, 5, '#2a0503', '#ff6a50', 96, 160), emissiveIntensity: 1.5, roughness: 0.18 }), pilA = MS({ color: 0xa85806, emissive: 0xff8a10, emissiveMap: optica(3, 3, '#2a1503', '#ffb050', 96, 96), emissiveIntensity: 0.5, roughness: 0.18 }), pilB = MS({ color: 0xd2d6da, roughness: 0.16, metalness: 0.3, envMap: ENVH, envMapIntensity: 0.6 });
  const mF = MS({ map: ft, roughness: 0.5 });
  for (const s of [-1, 1]) {
    pz(new THREE.PlaneGeometry(0.092, 1.75), mF, s * 1.2, 1.95, 0.0045);
    pz(RB(0.098, 0.37, 0.02, 0.006), goma, s * 1.2, 0.86, 0.008); pz(RB(0.082, 0.15, 0.022, 0.008), pilR, s * 1.2, 0.952, 0.018); pz(RB(0.082, 0.085, 0.022, 0.008), pilA, s * 1.2, 0.828, 0.018); pz(RB(0.082, 0.07, 0.022, 0.008), pilB, s * 1.2, 0.744, 0.018);
    pz(RB(0.23, 0.035, 0.23, 0.012), goma, s * 1.12, 3.107, -0.12); pz(RB(0.2, 0.125, 0.2, 0.035), azul, s * 1.12, 3.187, -0.12); pz(RB(0.012, 0.13, 0.204, 0.004), goma, s * 1.12, 3.187, -0.12);
    pz(RB(0.07, 0.026, 0.012, 0.005), s < 0 ? pilR : pilR, s * 1.05, 2.965, 0.102);
    // asidero vertical, por fuera del montante
    pz(CY(0.014, 0.86, 16), inox, s * 1.275, 2.12, 0.055); for (const y of [1.7, 2.54]) { pz(CY(0.011, 0.07, 12), inox, s * 1.255, y, 0.03, H2 * 0.75, 0, s * 0.5); pz(CY(0.02, 0.012, 16), inox, s * 1.247, y, 0.006, H2); }
  }
  caja(2.5, 0.14, 0.3, oscuro, 0, 0.5, 0.12, 0.03);
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 0.25).rotateX(-H2), damero(2.42, 0.25)); o.position.set(0, 0.5715, 0.115); o.receiveShadow = true; G.add(o); }
  { const mR = MS({ map: (() => { const q = raya(64, 512, '#d9d9d2', '#b3140e', 64, 0.8); q.wrapS = q.wrapT = THREE.RepeatWrapping; return q; })(), roughness: 0.5 }); for (const [a, b] of [[-1.2, -0.91], [-0.33, 1.2]]) { const g = new THREE.PlaneGeometry(0.062, b - a).rotateZ(H2), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, u.getY(i) * (b - a) / 0.5); pz(g, mR, (a + b) / 2, 0.5, 0.2712); } }
  { const c = lienzo(520, 110), x = c.getContext('2d'); x.fillStyle = '#e9e9e4'; x.fillRect(0, 0, 520, 110); x.strokeStyle = '#17181a'; x.lineWidth = 5; x.strokeRect(5, 5, 510, 100); x.fillStyle = '#17181a'; x.font = '400 98px Bebas'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0000  AAA', 260, 60); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(70,48,32,${0.10 + 0.25 * rnd(i)})`; x.beginPath(); x.arc(rnd(i + 0.4) * 520, 110 * Math.sqrt(rnd(i + 0.8)), 1 + 4 * rnd(i + 0.1), 0, TAU); x.fill(); }
    pz(RB(0.5, 0.118, 0.012, 0.005), goma, -0.62, 0.5, 0.272); const o = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.1015), MS({ map: tx(c), roughness: 0.45 })); o.position.set(-0.62, 0.5, 0.2792); G.add(o); }
  // persiana: lamas que se recogen en el cajón; una ranura deja pasar el mangote (nada lo atraviesa)
  const lam = (() => { const c = lienzo(64, 512), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, i * 64, 0, i * 64 + 64); g.addColorStop(0, '#6f747a'); g.addColorStop(0.1, '#d6d9dc'); g.addColorStop(0.55, '#b7bbc0'); g.addColorStop(0.9, '#8d9298'); g.addColorStop(1, '#3f4348'); x.fillStyle = g; x.fillRect(0, i * 64, 64, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const mP = new THREE.MeshStandardMaterial({ map: lam, metalness: 0.7, roughness: 0.36, side: THREE.DoubleSide, envMap: ENVH, envMapIntensity: 0.3 }), YT = 2.8, YB = 0.62, YS = 2.03, HP = YT - YB;
  const hoja = (x0, x1) => { const g = new THREE.PlaneGeometry(x1 - x0, 1), m = new THREE.Mesh(g, mP); m.position.set((x0 + x1) / 2, 0, -0.012); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const HJ = [[hoja(-1.15, 1.15), YS, YT], [hoja(-1.15, -0.36), YB, YS], [hoja(-0.08, 1.15), YB, YS]];
  // la ranura, por debajo del mangote, lleva su faldilla de goma: cerrada no se ve el hueco
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 1), MS({ color: 0x0a0a0b, roughness: 0.95 })); f.position.set(-0.22, 0, -0.018); f.receiveShadow = true; G.add(f); HJ.push([f, YB, YS]); }
  // BOMBEROS, pintado sobre las lamas (5 de 9 cm: de 2,15 a 2,60 m): las juntas se le notan y se recoge con la persiana
  const letras = (() => { const c = lienzo(1200, 300), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.font = '400 306px Bebas'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('BOMBEROS', 600, 257); x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5; i++) { const g = x.createLinearGradient(0, i * 60, 0, i * 60 + 60); for (const [k, a] of [[0, 0.42], [0.1, 0], [0.55, 0.08], [0.9, 0.24], [1, 0.66]]) g.addColorStop(k, `rgba(10,11,14,${a})`); x.fillStyle = g; x.fillRect(0, i * 60, 1200, 60); }
    const l = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1), new THREE.MeshStandardMaterial({ map: tx(c), color: 0xf6f4ec, roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); l.position.set(0, 0, -0.009); l.receiveShadow = true; G.add(l); return l; })();
  const canto = caja(0.79, 0.05, 0.04, oscuro, -0.755, YB, -0.012, 0.01), canto2 = caja(1.23, 0.05, 0.04, oscuro, 0.535, YB, -0.012, 0.01);
  function persiana(u) {
    const d = u * (HP + 0.06);
    for (const [m, y0, y1] of HJ) { const a = Math.min(YT, y0 + d), b = Math.min(YT, y1 + d); m.visible = b - a > 0.004; if (!m.visible) continue; m.scale.y = b - a; m.position.y = (a + b) / 2; const uv = m.geometry.attributes.uv; uv.setY(0, (b - d - YB) / 0.72); uv.setY(1, (b - d - YB) / 0.72); uv.setY(2, (a - d - YB) / 0.72); uv.setY(3, (a - d - YB) / 0.72); uv.needsUpdate = true; }
    { const y0 = 2.15 + d, b = Math.min(YT, 2.6 + d), h = b - y0, uv = letras.geometry.attributes.uv; letras.visible = h > 0.004; if (letras.visible) { letras.scale.y = h; letras.position.y = y0 + h / 2; uv.setY(0, h / 0.45); uv.setY(1, h / 0.45); uv.needsUpdate = true; } }
    for (const c of [canto, canto2]) { c.position.y = YB + d; c.visible = c.position.y < YT; }
    const l = sm(0.04, 0.42, u); FOCO.value = 5.2 * l; led.emissiveIntensity = 4.5 * l;                   // la luz del hueco se enciende al subirla
  }
  // el mando de la bomba de cebado: una palanca en el costado izquierdo de la trasera
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.2 }), PAL = V(-1.32, 1.12, 0.02);
  caja(0.1, 0.34, 0.24, oscuro, -1.3, 1.1, -0.02, 0.02); const br = new THREE.Group(); br.position.copy(PAL).add(V(-0.05, 0, 0.02)); G.add(br);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 14).translate(0, 0.17, 0), cromo), b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14).translate(0, 0.36, 0), pil); a.castShadow = b.castShadow = true; br.add(a, b); }
  const palanca = u => { br.rotation.x = mx(-0.25, 1.25, u); br.updateMatrixWorld(true); };
  const pomo = () => br.localToWorld(V(0, 0.36, 0));
  const AZ = [azul, ...azF]; AB.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.b > 0.5 && !AZ.includes(o.material)) AZ.push(o.material); });
  // barro y polvo en los bajos, goma con dibujo y faldones
  sucio(rojo, 0.55, 1.35, 0.8); sucio(oscuro, 0.35, 0.9, 0.7);
  { const gm = new Set(); AB.traverse(o => { if (!o.isMesh || o.geometry.type !== 'CylinderGeometry' && o.geometry.type !== 'TorusGeometry') return; const c = o.material.color; if (c && c.r < 0.02 && c.g < 0.02 && c.b < 0.02) gm.add(o.material); });
    const a = lienzo(256, 128), x = a.getContext('2d'); x.fillStyle = '#c0c0c0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#202020'; for (const v of [30, 64, 98]) x.fillRect(0, v - 3, 256, 6); for (let i = 0; i < 16; i++) { x.save(); x.translate(i * 16, 0); x.rotate(0.12); x.fillRect(0, 0, 4, 28); x.fillRect(4, 100, 4, 30); x.restore(); x.fillRect(i * 16 + 8, 34, 3, 26); x.fillRect(i * 16 + 2, 68, 3, 26); }
    const n = normalDe(a, 5); n.repeat.set(6, 1); for (const m of gm) { m.roughness = 0.88; m.metalness = 0; m.color.setHex(0x1b1b1c); m.normalMap = n; sucio(m, 0.1, 1.05, 0.75); m.needsUpdate = true; } }
  const faldon = MS({ color: 0x070708, roughness: 0.95 });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.012), faldon); f.position.set(s * 0.95, 0.31, -0.02); f.castShadow = true; G.add(f); }
  funde(G); persiana(0); palanca(0);
  return { AB, G, persiana, palanca, pomo, AZ };
}
