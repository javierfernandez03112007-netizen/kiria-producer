// LA OFERTA: el letrero luminoso de la azotea de la casa B, como los de toda la vida: letras de cajón abiertas con sus tubos de neón dentro, sobre lamas oscuras y un andamiaje de perfiles atornillado a la azotea.
// BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES. Se enciende con S.letra(i, t) y S.letrero(t). Una sola textura de distancias (cocida al montar) sirve para los tubos, el hueco del cajón y la luz que cae sobre las lamas.
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLIFOS } from './letrero_glifos.js';
import { LETRERO, CASA, B, TEJADO, cl, mx, sm, h1, h2 } from './sitios.js';
import { makeTrazos, makeLaminas, vuelo, pintaChispa } from './bombillas_chispas.js';
const W = LETRERO.ancho, H = LETRERO.y1 - LETRERO.y0, EK = 0.95, X0 = LETRERO.x, Y0 = TEJADO + (LETRERO.y0 - TEJADO) * EK, Z0 = LETRERO.z;      // EK: todo el conjunto, un 5 % más pequeño que su sitio, para que quede margen a los lados
const WL = W - 0.34;                                                                              // ancho de los renglones
const R_ = { mes: [0.10, 1.02], precio: [1.44, 3.92], lema: [5.74, 0.76], marca: [6.80, 2.02] };  // renglón: dónde empieza (m sobre Y0) y cuánto mide
const PAN = { mes: [-2.15, 2.15, -0.06, 1.24], precio: [-W / 2, W / 2, 1.30, 5.50], lema: [-W / 2, W / 2, 5.56, 6.68], marca: [-W / 2, W / 2, 6.74, 8.90] };       // sus paneles: x0, x1, y0, y1
const FO = { marca: 0.34, lema: 0.09, precio: 0.42, mes: 0.24 }, ZP = -0.46;                     // canto de cada letra · plano de las lamas (z respecto a la cara)
const REN = ['marca', 'lema', 'precio', 'mes'], N = 13;                                          // luces: 0–9, las letras de la marca · 10 lema · 11 precio · 12 al mes

export async function makeLetrero(THREE, R, { E, renderer, S, T, cam }) {
  const G = new THREE.Group(); G.name = 'letrero'; const D = new THREE.Group(); D.position.set(X0, Y0, Z0); D.scale.setScalar(EK); G.add(D); const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // ---------------------------------------------------------------- las letras
  const formas = s => s.map(([e, ...hs]) => { const f = new THREE.Shape(e.map(p => new THREE.Vector2(p[0], p[1]))); f.holes = hs.map(h => new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return f; });
  const limpia = (g, id, mt) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups(); const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = id; a[i * 2 + 1] = mt; } g.setAttribute('aM', new THREE.BufferAttribute(a, 2)); return g; };
  const escala = (s, sx, sy, x, y) => s.map(c => c.map(r => r.map(p => [p[0] * sx + x, p[1] * sy + y])));
  const extruye = (e, z0, z1, b) => { const g = new THREE.ExtrudeGeometry(formas(e), { depth: z1 - z0 - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, z0); return toCreasedNormals(g, 0.45); };
  const LE = [];                                                                                  // { e: contornos ya en metros, b: el cajón, id, ren }
  const ancho = (txt, sep, esp) => [...txt].reduce((s, c) => s + (c === ' ' ? esp : GLIFOS[c].w * (c === ',' ? 1.2 : 1) + sep), -sep);
  const palabra = (ren, txt, w, sep, esp, id) => { const [y, h] = R_[ren], s = w / ancho(txt, sep, esp); let x = -w / 2, i = 0; for (const ch of txt) { if (ch === ' ') { x += esp * s; continue; } const q = GLIFOS[ch], co = ch === ',' ? 1.2 : 1, su = ch === ',' ? 0.20 * h : 0; LE.push({ e: escala(q.s, s * co, h * co, x, y + su), b: escala(q.b, s * co, h * co, x, y + su), id: id + (ren === 'marca' ? i : 0), ren }); i++; x += (q.w * co + sep) * s; } return s; };
  palabra('marca', 'BOMBERADOS', WL, 0.062, 0, 0); palabra('lema', 'LA APP PARA OPOSITAR A BOMBERO', WL - 0.10, 0.088, 0.19, 10); palabra('precio', '11,90 €', WL - 0.10, 0.072, 0.075, 11); palabra('mes', 'AL MES', 3.75, 0.10, 0.24, 12);

  const CIF = LE.filter(l => l.ren === 'precio').map(l => { const xs = l.e.flat(2).map(p => p[0]); return [Math.min(...xs), Math.max(...xs)]; });            // de dónde a dónde va cada cifra del precio: se ceban de una en una (S.cifra)

  // ---------------------------------------------------------------- las distancias: a cuántos metros del borde de la letra está cada punto (+ dentro, − fuera) y de qué letra es (para la luz que cae en las lamas)
  const PX = 96, M0 = 0.35, tw = Math.round((W + 2 * M0) * PX), th = Math.round((H + 2 * M0) * PX), cv = new OffscreenCanvas(tw, th), c2 = cv.getContext('2d', { willReadFrequently: true });
  const MAPA = (() => {
    const mascara = new Uint8Array(tw * th), quien = new Uint8Array(tw * th);
    for (const l of LE) { c2.clearRect(0, 0, tw, th); c2.fillStyle = '#fff'; c2.beginPath(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of l.e) for (const r of c) { r.forEach((p, i) => { const x = (p[0] + W / 2 + M0) * PX, y = (p[1] + M0) * PX; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); i ? c2.lineTo(x, y) : c2.moveTo(x, y); }); c2.closePath(); } c2.fill('evenodd'); x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); const w = Math.min(tw, Math.ceil(x1) + 2) - x0, h = Math.min(th, Math.ceil(y1) + 2) - y0, d = c2.getImageData(x0, y0, w, h).data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { const i = (y + y0) * tw + x + x0; mascara[i] = 1; quien[i] = l.id; } }
    // distancia exacta (Felzenszwalb) con el índice del punto más cercano
    const F = new Float64Array(tw * th), A = new Int32Array(tw * th), edt = (dentro, ya, yb) => { const n = Math.max(tw, th), v = new Int32Array(n), z = new Float64Array(n + 1), f = new Float64Array(n), a = new Int32Array(n), INF = 1e12; for (let i = ya * tw; i < yb * tw; i++) { F[i] = (mascara[i] === 1) === dentro ? INF : 0; A[i] = i; }
      const pasa = (m, g, p) => { let k = 0; for (let q = 0; q < m; q++) { f[q] = F[g + q * p]; a[q] = A[g + q * p]; } v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const r = v[k]; F[g + q * p] = (q - r) * (q - r) + f[r]; A[g + q * p] = a[r]; } };
      for (let x = 0; x < tw; x++) pasa(yb - ya, ya * tw + x, tw); for (let y = ya; y < yb; y++) pasa(tw, y * tw, 1); };
    const o = new Float32Array(tw * th), id = new Uint8Array(tw * th);
    edt(true, 0, th); for (let i = 0; i < o.length; i++) if (mascara[i]) { o[i] = (Math.sqrt(F[i]) - 0.5) / PX; id[i] = quien[i]; }
    // por fuera, cada panel con su propio renglón: la luz de una fila no salta a la de al lado
    const cor = [0, (PAN.mes[3] + PAN.precio[2]) / 2, (PAN.precio[3] + PAN.lema[2]) / 2, (PAN.lema[3] + PAN.marca[2]) / 2].map((y, i) => (i ? Math.round((y + M0) * PX) : 0)).concat(th); for (let j = 0; j < 4; j++) { edt(false, cor[j], cor[j + 1]); for (let i = cor[j] * tw; i < cor[j + 1] * tw; i++) if (!mascara[i]) { o[i] = (0.5 - Math.sqrt(F[i])) / PX; id[i] = quien[A[i]]; } }
    const h = new Uint16Array(o.length); for (let i = 0; i < o.length; i++) h[i] = THREE.DataUtils.toHalfFloat(o[i]);
    const td = new THREE.DataTexture(h, tw, th, THREE.RedFormat, THREE.HalfFloatType); td.magFilter = td.minFilter = THREE.LinearFilter; td.needsUpdate = true; const ti = new THREE.DataTexture(id, tw, th, THREE.RedFormat, THREE.UnsignedByteType); ti.magFilter = ti.minFilter = THREE.NearestFilter; ti.unpackAlignment = 1; ti.needsUpdate = true; return { td, ti };
  })();

  // ---------------------------------------------------------------- el material de todo el letrero: la luz del cielo hecha a mano (más barata que el mapa de entorno) y la suya. aM = [luz, clase]
  //   clase 0 cajón (chapa oscura) · 1 cara abierta con sus tubos · 2 perfiles del andamio · 3 lamas · 4 cara llena (lema)
  const U = { uL: { value: new Float32Array(N) }, tD: { value: MAPA.td }, tI: { value: MAPA.ti }, amb: { value: E.amb.clone().multiplyScalar(0.9) }, sd: { value: E.dir.clone() }, sc: { value: E.sol.color.clone().multiplyScalar(E.sol.intensity / Math.PI) }, uG: { value: 0 }, uP: { value: new Float32Array(CIF.length) }, luzF: { value: v3(0, 0, 0) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec2 aM; varying vec3 q, n, w; varying vec2 m; void main(){ q = position; n = normal; m = aM; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */`varying vec3 q, n, w; varying vec2 m; uniform float uL[${N}], uP[${CIF.length}]; uniform sampler2D tD, tI; uniform vec3 amb, sd, sc, luzF; uniform float uG;
      float H(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float Nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(H(i), H(i + vec2(1, 0)), f.x), mix(H(i + vec2(0, 1)), H(i + vec2(1, 1)), f.x), f.y); }
      vec2 uv(vec2 p){ return (p + vec2(${(W / 2 + M0).toFixed(3)}, ${M0.toFixed(3)})) / vec2(${(tw / PX).toFixed(4)}, ${(th / PX).toFixed(4)}); }
      float dist(vec2 p){ return texture2D(tD, uv(p)).r; }
      float cifra(float x){ ${CIF.slice(0, -1).map((c, i) => `if (x < ${((c[1] + CIF[i + 1][0]) / 2).toFixed(3)}) return uP[${i}];`).join(' ')} return uP[${CIF.length - 1}]; }
      float luz(int i){ return i == 11 ? max(uL[11], cifra(q.x)) : uL[clamp(i, 0, ${N - 1})]; }
      vec3 color(float id, float y){ if (id < 9.5) { float k = clamp((y - ${R_.marca[0].toFixed(2)}) / ${R_.marca[1].toFixed(2)}, 0.0, 1.0); return mix(mix(vec3(1.0, 0.085, 0.004), vec3(1.0, 0.24, 0.010), smoothstep(0.0, 0.5, k)), vec3(1.0, 0.52, 0.055), smoothstep(0.4, 1.0, k)); } if (id < 10.5) return vec3(1.0, 0.93, 0.82); if (id < 11.5) return vec3(1.0, 0.76, 0.44); return vec3(1.0, 0.46, 0.035); }
      void main(){ vec3 N = normalize(n), V = normalize(cameraPosition - w); int id = int(m.x + 0.5); float cl_ = m.y; vec3 ir = amb * mix(vec3(0.42, 0.38, 0.35), vec3(1.0), 0.5 + 0.5 * N.y) + sc * max(dot(N, sd), 0.0), col = vec3(0.0);
        float mug = Nn(vec2(q.x * 3.1, q.y * 0.55)) * 0.6 + Nn(q.xy * 7.0) * 0.4;                                                                    // churretones y polvo de años a la intemperie
        if (cl_ < 0.5) { vec3 al = vec3(0.030, 0.027, 0.027) * (0.75 + 0.6 * mug); vec3 r = reflect(-V, N); col = al * ir + amb * 0.05 * (0.5 + 0.5 * r.y) * (1.2 - mug); float L = luz(id); vec3 c = color(m.x, q.y); col += c * L * (0.10 * smoothstep(-0.10, -0.02, q.z) + 0.05 * smoothstep(-0.18, -0.40, q.z)) * (1.0 - step(0.9, N.z)); }
        else if (cl_ < 1.5) { float L = luz(id); vec3 c = color(m.x, q.y); vec2 par = -V.xy / max(V.z, 0.2); float gr = m.x > 10.5 && m.x < 11.5 ? 1.0 : 0.0, hon = m.x > 11.5 ? 0.07 : 0.13;
          float bi = 1.0 - step(0.9, N.z), d0 = dist(q.xy), d1 = dist(q.xy + par * hon), d2 = dist(q.xy + par * hon * 0.45);                             // canto del cajón · el fondo, 13 cm más atrás · los tubos, a media altura
          float r = gr > 0.5 ? 0.030 : 0.024, sep = gr > 0.5 ? 0.105 : (m.x > 11.5 ? 0.075 : 0.10); float t1 = abs(d2 - sep), t2 = gr > 0.5 ? abs(d2 - 0.235) : 9.0, t = min(t1, t2), tub = 1.0 - smoothstep(r * 0.75, r * 1.25, t), nuc = 1.0 - smoothstep(0.0, r, t);
          float pared = smoothstep(0.006, -0.006, d1), gl = exp(-max(t - r, 0.0) / 0.075);                                                       // cuánta luz de los tubos llega a cada punto del fondo
          vec3 base = mix(c, vec3(0.62), gr > 0.5 ? 0.75 : 0.35) * 0.30 * (0.8 + 0.35 * mug), fondo = base * ir * (0.45 + 0.55 * smoothstep(0.0, 0.10, d1)) * mix(1.0, 0.5, pared);
          fondo += c * L * mix(0.40 + 0.75 * gl, 0.45, pared) * (gr > 0.5 ? 1.75 : 1.30) * (1.0 + uG * gr);
          float br = pow(max(1.0 - t / r, 0.0), 0.5); vec3 vid = mix(vec3(0.42, 0.41, 0.40) * ir * (0.45 + 0.9 * br) + amb * 0.35 * smoothstep(0.55, 0.95, br), mix(c, vec3(1.0, gr > 0.5 ? 0.93 : 0.60, gr > 0.5 ? 0.80 : 0.20), 0.45 + 0.45 * nuc) * (1.9 + 2.6 * gr) * (1.0 + uG * gr), L);
          col = mix(fondo, vid, tub); vec3 filo = (gr > 0.5 ? vec3(0.55, 0.36, 0.13) : vec3(0.60, 0.40, 0.16)) * (ir * 1.1 + c * L * 0.55); float fi = max(bi, 1.0 - smoothstep(0.012, 0.022, d0)); col = mix(col, filo, fi); }
        else if (cl_ < 2.5) { vec3 al = mix(vec3(0.17, 0.172, 0.175), vec3(0.16, 0.075, 0.035), smoothstep(0.52, 0.80, Nn(q.xy * 1.7 + q.z) * 0.6 + mug * 0.4)); col = al * ir * 0.85;
          float d = dist(clamp(q.xy, vec2(-${(W / 2 + 0.3).toFixed(2)}, -0.3), vec2(${(W / 2 + 0.3).toFixed(2)}, ${(H + 0.3).toFixed(2)}))); int k = int(texture2D(tI, uv(clamp(q.xy, vec2(-5.6, -0.3), vec2(5.6, 9.1)))).r * 255.0 + 0.5); float L = luz(k); col += al * color(float(k), clamp(q.y, 6.8, 8.8)) * L * 2.6 * exp(min(d, 0.0) / 0.55) * (0.35 + 0.65 * max(N.z, 0.0)); }
        else if (cl_ < 3.5) { vec3 al = vec3(0.034, 0.033, 0.036) * (0.7 + 0.7 * mug) * (0.85 + 0.3 * H(vec2(floor(q.y / 0.155), 3.0))); vec2 par = V.xy / max(V.z, 0.2); float d = dist(q.xy), som = smoothstep(-0.22, 0.02, dist(q.xy + sd.xy / max(sd.z, 0.3) * 0.40)); col = al * ir * (1.0 - 0.45 * som);
          int k = int(texture2D(tI, uv(q.xy)).r * 255.0 + 0.5); float L = luz(k), g = k == 11 ? 1.0 + 1.2 * uG : k == 10 ? 0.22 : 1.0; vec3 c = color(float(k), q.y); float e = max(-d, 0.0); col += (al * 5.0 + 0.010) * c * L * g * (1.15 * exp(-e / 0.10) + 0.40 * exp(-e / 0.38)) * (0.55 + 0.45 * N.y + 0.35 * N.z); }
        else if (cl_ < 4.5) { float L = luz(id); vec3 c = color(m.x, q.y); float d = dist(q.xy), bi = 1.0 - step(0.9, N.z); col = mix(vec3(0.50, 0.49, 0.47) * ir * (0.85 + 0.2 * mug), c * (1.35 + 1.9 * smoothstep(0.012, 0.050, d)) * mix(1.0, 0.45, bi), L); }
        else if (cl_ > 5.5) { float L = luz(id), nv = max(dot(N, V), 0.0); col = mix(vec3(0.40) * ir * (0.5 + nv) + amb * 0.3 * step(0.93, dot(N, normalize(V + vec3(0.0, 0.8, 0.0)))), mix(color(12.0, 0.0), vec3(1.0, 0.58, 0.12), nv * nv) * 1.7, L); }
        else { float L = max(luz(id), luzF.y); vec3 c = vec3(1.0, 0.52, 0.10); float on = L * mix(0.35, 1.0, step(0.5, fract(luzF.x + q.z * 0.0 + floor((q.x * 1.0 + q.y * 1.0) / 0.42) / 3.0))); col = mix(vec3(0.30) * ir + amb * 0.25 * max(N.y, 0.0), mix(c, vec3(1.0, 0.85, 0.55), smoothstep(0.3, 0.9, dot(N, V))) * 2.6, on); }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const GE = [], caja = (x0, x1, y0, y1, z0, z1, id, mt) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); GE.push(limpia(g, id, mt)); };
  const barra = (a, b, w, id = 0) => { const d = b.clone().sub(a), g = new THREE.BoxGeometry(w, d.length(), w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); GE.push(limpia(g, id, 2)); };
  for (const l of LE) { const f = FO[l.ren]; if (l.ren === 'lema') { GE.push(limpia(extruye(l.b, ZP + 0.02, -0.30, 0.01), l.id, 0)); GE.push(limpia(extruye(l.e, -0.30, -0.30 + f, 0.012), l.id, 4)); } else { GE.push(limpia(extruye(l.b, -f, -0.045, 0.012), l.id, 0)); GE.push(limpia(extruye(l.e, -0.06, 0, 0.022), l.id, 1)); } }
  // las lamas: chapas inclinadas, solapadas, con su marco
  const paso = 0.155; for (const r of REN) { const [x0, x1, y0, y1] = PAN[r]; if (r === 'lema') { caja(x0, x1, y0, y1, ZP - 0.05, ZP, 0, 3); } else for (let y = y0; y < y1 - 0.02; y += paso) { const g = new THREE.BoxGeometry(x1 - x0, 0.018, 0.17); g.rotateX(0.95); g.translate((x0 + x1) / 2, Math.min(y + paso / 2, y1 - 0.07), ZP - 0.06); GE.push(limpia(g, 0, 3)); }
    caja(x0, x1, y0, y1, ZP - 0.15, ZP - 0.13, 0, 3); for (const y of [y0, y1 - 0.05]) caja(x0, x1, y, y + 0.05, ZP - 0.14, ZP + 0.05, 0, 2); for (const x of [x0, x1 - 0.05]) caja(x, x + 0.05, y0, y1, ZP - 0.14, ZP + 0.05, 0, 2); }
  for (const x of [-1, 1]) { const a = x > 0 ? 2.42 : -W / 2 + 0.28, b = x > 0 ? W / 2 - 0.28 : -2.42; caja(a, b, 0.34, 0.82, ZP - 0.06, ZP, 0, 3); for (const y of [0.34, 0.79]) caja(a, b, y, y + 0.03, ZP - 0.07, ZP + 0.04, 0, 2); for (const y of [0.47, 0.64]) { const g = new THREE.CylinderGeometry(0.026, 0.026, b - a - 0.24, 8, 1); g.rotateZ(Math.PI / 2); g.translate((a + b) / 2, y, ZP + 0.10); GE.push(limpia(g, 12, 6)); } }                                 // a los lados de «AL MES», dos tubos dorados
  // el andamio: dos celosías, montantes que asoman, diagonales, tornapuntas a la azotea, escalera de gato y luces de aviso
  const ZF = ZP - 0.22, ZT = ZF - 1.15, YA = TEJADO - LETRERO.y0, XS = [-5.05, -3.35, -1.68, 0, 1.68, 3.35, 5.05], YS = [YA + 0.05, 1.27, 3.4, 5.53, 6.71, H + 0.06];
  for (const [i, x] of XS.entries()) { barra(v3(x, YA, ZF), v3(x, H + 0.32, ZF), 0.085); barra(v3(x, YA, ZT), v3(x, H - 0.5, ZT), 0.075); barra(v3(x, H - 0.5, ZT), v3(x, H + 0.06, ZF), 0.05); for (let j = 1; j < YS.length - 1; j++) { barra(v3(x, YS[j], ZF), v3(x, YS[j], ZT), 0.05); barra(v3(x, YS[j - 1], ZF), v3(x, YS[j], ZT), 0.04); } if (i % 2 === 0) barra(v3(x, 5.5, ZT), v3(x, YA, ZT - 3.4), 0.08); caja(x - 0.14, x + 0.14, YA, YA + 0.04, ZF - 0.14, ZF + 0.14, 0, 2); }
  for (const [j, y] of YS.entries()) { if (!j) continue; barra(v3(-5.15, y, ZF), v3(5.15, y, ZF), 0.07); if (j < YS.length - 1) barra(v3(-5.05, y, ZT), v3(5.05, y, ZT), 0.06); for (let i = 0; i < 6; i++) barra(v3(XS[i + (i + j) % 2], YS[j - 1], ZF), v3(XS[i + 1 - (i + j) % 2], y, ZF), 0.045); }
  for (let i = 0; i < 6; i++) barra(v3(XS[i], 0.02, ZF + 0.02), v3(XS[i + 1], 0.02, ZF + 0.02), 0.06);
  for (const x of [4.32, 4.62]) barra(v3(x, YA, ZF + 0.16), v3(x, 1.2, ZF + 0.16), 0.03); for (let y = YA + 0.25; y < 1.2; y += 0.28) barra(v3(4.32, y, ZF + 0.16), v3(4.62, y, ZF + 0.16), 0.02);
  for (const [x, w] of [[-4.6, 0.5], [-3.7, 0.36], [3.2, 0.42]]) caja(x, x + w, YA + 0.12, YA + 0.85, ZF + 0.02, ZF + 0.26, 0, 0);                                                   // los transformadores de los tubos
  // bombillas de feria alrededor del precio
  const gb = new THREE.SphereGeometry(0.045, 8, 6), bola = (x, y) => { const g = gb.clone(); g.translate(x, y, ZP + 0.09); GE.push(limpia(g, 11, 5)); }, [px0, px1, py0, py1] = PAN.precio, nx = 27, ny = 11; for (let i = 0; i < nx; i++) for (const y of [py0 + 0.03, py1 - 0.03]) bola(mx(px0 + 0.03, px1 - 0.03, i / (nx - 1)), y); for (let j = 1; j < ny - 1; j++) for (const x of [px0 + 0.03, px1 - 0.03]) bola(x, mx(py0 + 0.03, py1 - 0.03, j / (ny - 1)));
  const TODO = new THREE.Mesh(mergeGeometries(GE), mat); TODO.renderOrder = 10; TODO.name = 'letrero_todo'; D.add(TODO);

  // ---------------------------------------------------------------- la luz que cae en la azotea y en el peto (pintada: multiplica lo que haya debajo)
  const uA = { c: { value: v3(1, 0.6, 0.25) }, k: { value: 0 } }, LUZA = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: uA, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k; void main(){ gl_FragColor = vec4(c * k * smoothstep(0.0, 0.12, u.x) * smoothstep(1.0, 0.88, u.x) * smoothstep(0.0, 1.0, u.y), 0.0); }' });
  const plano = (w, h, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), LUZA); p.position.set(x, y, z); p.rotation.x = rx; p.renderOrder = 9; G.add(p); return p; };
  plano(CASA.ancho, 0.34, X0, TEJADO + CASA.peto + 0.03, CASA.z - 0.15, -Math.PI / 2).name = 'luz_albardilla'; plano(CASA.ancho, 3.2, X0, TEJADO + 0.03, CASA.z - 1.9, -Math.PI / 2).name = 'luz_azotea';

  // ---------------------------------------------------------------- el golpe del precio: chispas en las cuatro esquinas del panel
  const TZ = makeTrazos(THREE, 260, 22), FL = makeLaminas(THREE, 24, 23); G.add(TZ.M, FL.M);
  const ES = []; [[px0, py1], [px1, py1], [px0, py0], [px1, py0]].forEach(([x, y], j) => { const p = [X0 + x * 0.985 * EK, Y0 + y * EK, Z0 + 0.02], ch = []; for (let i = 0; i < 26; i++) { const r = n => h2(j * 37 + i * 1.31 + 700, n * 1.7), an = r(1) * 6.283, u = 1.2 + 5.2 * Math.pow(r(2), 1.2); ch.push({ ...vuelo(p, [Math.cos(an) * u * 0.8 - Math.sign(x) * 0.5, Math.sin(an) * u * 0.8 + 1.2, 0.3 + r(3) * 1.6], 0.9 + 1.2 * r(4), 0.55 + 0.75 * r(5), () => null), w: 0.010 + 0.008 * r(6), s: r(7), t0: 0.05 * r(8) + (i > 15 ? 0.16 + 0.1 * r(9) : 0) }); } ES.push({ p, ch, t: S.TB.precio + 0.02 + 0.035 * j, s: 11 + j * 3 }); });
  const cA = new THREE.Color();
  function set(t) {
    const L = S.letrero(t), u = U.uL.value; for (let i = 0; i < 10; i++) u[i] = S.letra(i, t); u[10] = L.lema; u[11] = L.precio; u[12] = L.mes; for (let i = 0; i < CIF.length; i++) U.uP.value[i] = S.cifra(i, t);
    const a = t - S.TB.precio; U.uG.value = a > 0 ? 1.1 * Math.exp(-a / 0.16) : 0; { const b = t - S.TB.lema - 0.35; U.luzF.value.x = a > 0 ? Math.floor(a / 0.11) / 3 : b > 0 ? Math.floor(b / 0.15) / 3 : 0; U.luzF.value.y = b > 0 ? mx(0.35, 0.80, cl(b / Math.max(0.1, S.TB.precio - S.TB.lema - 0.35))) * cl(b / 0.12) : 0; }
    const m = [...u].slice(0, 10).reduce((x, y) => x + y, 0) / 10; uA.k.value = Math.min(1, 0.30 * m + 0.10 * L.lema + 0.55 * L.precio * (1 + 0.6 * U.uG.value) + 0.25 * L.mes); cA.setRGB(1, mx(0.42, 0.70, L.precio), mx(0.10, 0.36, L.precio)); uA.c.value.set(cA.r, cA.g, cA.b); for (const n of ['luz_albardilla', 'luz_azotea']) G.getObjectByName(n).visible = uA.k.value > 0.01;
    TZ.vacia(); FL.vacia(); if (a > 0 && a < 2.2) for (const e of ES) { const b = t - e.t; if (b < 0) continue; if (b < 0.085) { const n = Math.floor(b * 60 + 1e-6), g = [1, 0.86, 0.6, 0.35, 0.18, 0.1][n]; FL.pon(0, e.p, 1.0 * g, 1.0 * g, h2(e.s, n) * 6.28, [1, 0.86, 0.55], 1, Math.floor(1 + 97 * h2(e.s, n + 3))); } for (const c of e.ch) pintaChispa(TZ, c, b - c.t0); }
    TZ.cierra(renderer); FL.cierra();
  }
  return { G, set };
}
