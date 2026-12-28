// LA LONA GIGANTE DE LA OFERTA (SIT.LONA), colgada de la torre de prácticas: LA VENTA del vídeo.   const L = await makeLona(THREE, R, ctx)  → { G, set(t, cam), centro(t), golpe }      (la crea y la mueve torre.js)
// Es la de «¡Ha rescatado un colchón!» a escala: por dentro todo va en SUS metros (6,7 de ancho) y G lleva la escala (ESC ≈ 0,70). Aquí, además, en TB.casa se recoge de un tirón: las cifras salen por encima del peto delante del rollo, que sube tras ellas.
// Marco propio (G): origen en el centro del borde de arriba; +X derecha, +Y arriba, +Z hacia el dron (los mismos ejes del mundo). La pared de la torre está en z = −PARED.
//   S.lona(t) 0 → 1: metros de tela desenrollada. El rollo rueda (gira lo que baja / radio) y adelgaza hasta quedarse en el tubo de lastre; en cada parada pega un tironcito.
//   De arriba abajo: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € (letras corpóreas: caen de la azotea colgadas de dos cables y GOLPEAN la tela en «golpe») · AL MES (un faldón que se desenrolla debajo del precio en TB.mes) · ENLACE EN LA BIO (otro, estrecho y de lado a lado, un instante después: ENLACE).
// La tela se mueve en el sombreador de vértices (dz) con números que salen de t; las sombras del precio y del faldón sobre ella se calculan en su sombreador con E.dir: no dependen del mapa de sombras. Sin luces ni sombras nuevas.
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cl, mx, sm, pr, eO } from './estado.js';

const D = {                                                                 // EL DISEÑO, en metros desde el borde de arriba de la tela (alto 8,1 · ancho 6,7). S.lona = 0,34 son 2,75 m; 0,56 son 4,54 m
  marca: { base: 2.18, alto: 1.76, ancho: 6.20 }, l1: { base: 3.02, alto: 0.66, ancho: 6.12 }, l2: { base: 3.98, alto: 0.63, ancho: 3.04 },
  precio: { x: -0.11, y: 5.47, alto: 2.56, ancho: 5.34 }, mes: { x: 0.96, ancho: 3.18, alto: 0.70 }, enlace: { x: -0.11, y: 7.59, ancho: 5.34, alto: 0.45 },                 // mes: corrido a la derecha, porque a su izquierda baja la coma. enlace: y, de donde cuelga la tira
};
// a pleno sol, con el ACES de luz.js, una lona blanca de verdad se quema y un naranja vivo se vuelve amarillo: los colores van ya bajados (KT: la tela; KP: la chapa y el faldón) para que en pantalla salgan naranja, oro y blanco
const ORO = '#ffae00', KT = 0.42, KP = 0.27, BLANCO = '#f6f8fc', NEGRO = '#0f0c0c';
const rn = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };

// la luz del cielo para superficies que miran a +Z: la integral del HDRI hecha UNA vez (y lineal alrededor), en vez de leer el entorno por píxel
export function cieloFrente(THREE, E, scene) {
  const { data, width: w, height: h } = E.hdr.image, giroY = scene.environmentRotation.y, k = scene.environmentIntensity, ns = [[0, 0, 1], [0.5, 0, 0.866], [0, 0.5, 0.866]].map(n => new THREE.Vector3(...n)), S3 = ns.map(() => new THREE.Vector3()), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = 8;
  for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) { const phi = ((x + 0.5) / w - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / h) * Math.PI, dO = (2 * Math.PI / w) * (Math.PI / h) * Math.cos(th) * P * P, i = (y * w + x) * 4; d.set(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi)).applyAxisAngle(Y, giroY); ns.forEach((n, q) => { const c = n.dot(d); if (c > 0) { const a = c * dO * k; S3[q].x += data[i] * a; S3[q].y += data[i + 1] * a; S3[q].z += data[i + 2] * a; } }); }
  return { uE0: { value: S3[0] }, uEx: { value: S3[1].sub(S3[0]).multiplyScalar(2) }, uEy: { value: S3[2].sub(S3[0]).multiplyScalar(2) }, uSol: { value: new THREE.Vector3(E.sol.color.r, E.sol.color.g, E.sol.color.b).multiplyScalar(E.sol.intensity) }, uDir: { value: E.dir.clone() } };
}
export const LUZ_GL = /* glsl */`uniform vec3 uE0, uEx, uEy, uSol, uDir;
  vec3 cieloN(vec3 n){ return max(vec3(0.), uE0 * max(n.z, .35) + uEx * n.x + uEy * n.y); }
  vec3 luzN(vec3 al, vec3 n, float sol, float amb){ return al * .31831 * (uSol * max(dot(n, uDir), 0.) * sol + cieloN(n) * amb); }`;

// chapa, hierro y piedra pintados (color por vértice, y mapa si lo hay): sol, cielo y un brillo, sin leer el entorno por píxel. extra: GLSL que puede tocar al (color), n (normal), sp (brillo) y em (luz propia)
export function pintado(THREE, LUZ, o = {}) { return new THREE.ShaderMaterial({ vertexColors: !o.map, uniforms: { ...LUZ, ...(o.uniforms || {}), ...(o.map ? { map: { value: o.map }, uTin: { value: new THREE.Color(o.color) } } : {}) },
  vertexShader: `varying vec3 vO, vW, vN, vNo; ${o.map ? 'varying vec2 vU;' : 'varying vec3 vK;'} void main(){ vO = position; vNo = normal; vN = mat3(modelMatrix) * normal; ${o.map ? 'vU = uv;' : 'vK = color;'} vN = normalize(vN); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: LUZ_GL + `varying vec3 vO, vW, vN, vNo; ${o.map ? 'varying vec2 vU; uniform sampler2D map; uniform vec3 uTin;' : 'varying vec3 vK;'} ${o.decl || ''}
    void main(){ vec3 al = ${o.map ? 'texture2D(map, vU).rgb * uTin' : 'vK'}, n = normalize(vN), em = vec3(0.); float sp = ${Number(o.brillo ?? 0.05).toFixed(3)}; ${o.extra || ''} vec3 v = normalize(cameraPosition - vW), h = normalize(uDir + v); vec3 c = luzN(al, n, 1., 1.) + uSol * step(0., dot(n, uDir)) * sp * pow(max(0., dot(n, h)), 60.) + cieloN(reflect(-v, n)) * .31831 * (.04 + .6 * pow(1. - max(0., dot(n, v)), 5.)) * ${Number(o.cielo ?? 0.5).toFixed(2)} + em; gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); }

export async function makeLona(THREE, R, ctx) {
  const { E, S, T, SIT, scene } = ctx, TB = S.TB, Q = SIT.LONA, W = 6.7, ESC = Q.ancho / W, H = (Q.y1 - Q.y0) / ESC, AZ = (SIT.TORRE.alto - Q.y1) / ESC, PARED = (Q.z - SIT.TORRE.z) / ESC, G = new THREE.Group(); G.name = 'lona'; G.position.set(Q.x, Q.y1, Q.z); G.scale.setScalar(ESC);
  const sol = E.dir, P5 = D.precio, LUZ = ctx.luzTorre || cieloFrente(THREE, E, scene), GOLPE = Math.max(TB.precio + 0.33, T.precio + 0.03);
  await Promise.all([document.fonts.load('40px Bebas')]).catch(() => 0);
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const tx = (c, srgb = true, an = 2) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const malla = (g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = false; if (o.libre) q.frustumCulled = false; (o.en || G).add(q); return q; };

  // ---------------------------------------------------------------- la impresión: una lámina de 1696 × 2048 (253 px por metro: en pantalla son 150)
  const AH = 2048, PX = AH / H, AW = Math.round(W * PX), ollaos = []; for (let i = 0; i <= 5; i++) for (const s of [0.115, W - 0.115]) ollaos.push([s, 0.30 + i * 1.5]); for (let i = 1; i < 5; i++) for (const y of [0.115, H - 0.115]) ollaos.push([0.115 + i * (W - 0.23) / 5, y]);
  const texto = (x, s, X, base, alto, ancho, color, o = {}) => {              // Bebas: la mayúscula mide 0,7 em. ancho = 0: el natural. o.px: píxeles por metro
    const p = o.px || PX, f = alto * p / 0.7; x.save(); x.font = `${f}px Bebas`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = `${(o.sep ?? 0.02) * f}px`;
    const m = x.measureText(s), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, k = ancho ? ancho * p / (r - l) : 1; x.translate(X * p - k * (l + r) / 2, base * p); x.scale(k, 1); x.lineJoin = 'round';
    x.fillStyle = color; x.strokeStyle = color; x.lineWidth = (o.gordo ?? 0.014) * f; x.fillText(s, 0, 0); if (x.lineWidth && o.gordo !== 0) x.strokeText(s, 0, 0); x.restore(); return (r - l) * k / p;
  };
  const [cA, xA] = lienzo(AW, AH), c0 = W / 2; {
    const x = xA, w = AW, h = AH; x.fillStyle = NEGRO; x.fillRect(0, 0, w, h);
    { const g = x.createRadialGradient(w / 2, P5.y * PX, 0, w / 2, P5.y * PX, 3.6 * PX); g.addColorStop(0, 'rgba(112,20,2,0.18)'); g.addColorStop(0.35, 'rgba(76,12,2,0.12)'); g.addColorStop(0.75, 'rgba(34,8,3,0.05)'); g.addColorStop(1, 'rgba(20,8,6,0)'); x.save(); x.translate(w / 2, P5.y * PX); x.scale(1, 0.56); x.translate(-w / 2, -P5.y * PX); x.fillStyle = g; x.fillRect(0, -h, w, 3 * h); x.restore(); }      // el rescoldo de detrás del precio
    const g = x.createLinearGradient(0, -D.marca.alto * PX, 0, 0); g.addColorStop(0, '#e08000'); g.addColorStop(0.5, '#dc5e00'); g.addColorStop(1, '#d83c00'); texto(x, 'BOMBERADOS', c0, D.marca.base, D.marca.alto, D.marca.ancho, g, { sep: 0.018, gordo: 0.022 });
    texto(x, 'LA APP PARA OPOSITAR', c0, D.l1.base, D.l1.alto, D.l1.ancho, BLANCO, { sep: 0.03, gordo: 0.016 });
    const w2 = texto(x, 'A BOMBERO', c0, D.l2.base, D.l2.alto, D.l2.ancho, BLANCO, { sep: 0.03, gordo: 0.016 }), y = D.l2.base - D.l2.alto / 2;
    for (const s of [-1, 1]) for (const [d, col] of [[-0.21, '#c88a00'], [0.05, '#d45000']]) { const x0 = c0 + s * (w2 / 2 + 0.22), x1 = c0 + s * D.l1.ancho / 2, sk = 0.10 * s; x.fillStyle = col; x.beginPath(); x.moveTo((x0 + sk) * PX, (y + d) * PX); x.lineTo(x1 * PX, (y + d) * PX); x.lineTo(x1 * PX, (y + d + 0.16) * PX); x.lineTo(x0 * PX, (y + d + 0.16) * PX); x.fill(); }      // las dos bandas del chaquetón, a los lados
    // lo que es de la tela: dobladillo con su pespunte, soldaduras de los paños, ollaos de latón, polvo y roces
    const b = 0.21 * PX; x.fillStyle = 'rgba(255,240,225,0.045)'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); x.fillRect(0, 0, b, h); x.fillRect(w - b, 0, b, h);
    x.strokeStyle = 'rgba(255,122,20,0.75)'; x.lineWidth = 2.4; x.setLineDash([11, 7]); for (const d of [0.20, 0.03]) x.strokeRect(d * PX, d * PX, w - 2 * d * PX, h - 2 * d * PX); x.setLineDash([]);
    for (let i = 1; i < 3; i++) { const X = i * w / 3; x.fillStyle = 'rgba(0,0,0,0.20)'; x.fillRect(X - 5, 0, 7, h); x.fillStyle = 'rgba(255,240,225,0.07)'; x.fillRect(X + 2, 0, 3, h); }
    for (const [X, Y] of ollaos) { x.fillStyle = 'rgba(0,0,0,0.6)'; x.beginPath(); x.arc(X * PX + 3, Y * PX + 4, 12, 0, 7); x.fill(); x.fillStyle = '#cdb67a'; x.beginPath(); x.arc(X * PX, Y * PX, 11, 0, 7); x.fill(); x.fillStyle = '#0a0808'; x.beginPath(); x.arc(X * PX, Y * PX, 5.5, 0, 7); x.fill(); }
    for (let i = 0; i < 70; i++) { const X = rn(i, 1) * w, Y = rn(i, 2) * h, r = 100 + 300 * rn(i, 3), q = x.createRadialGradient(X, Y, 0, X, Y, r), a = 0.010 + 0.018 * rn(i, 4); q.addColorStop(0, `rgba(196,176,150,${a})`); q.addColorStop(1, 'rgba(196,176,150,0)'); x.fillStyle = q; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 90; i++) { x.strokeStyle = rn(i, 9) > 0.5 ? `rgba(210,195,175,${0.03 + 0.06 * rn(i, 6)})` : `rgba(0,0,0,${0.05 + 0.10 * rn(i, 6)})`; x.lineWidth = 0.8 + 1.8 * rn(i, 7); const X = rn(i, 5) * w, Y = rn(i, 8) * h, l = 30 + 190 * rn(i, 10), a = (rn(i, 11) - 0.5) * 0.7; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + l / 2, Y + l * a * 0.2, X + l, Y + l * a); x.stroke(); }
  }
  const tA = tx(cA, true, 1);

  // ---------------------------------------------------------------- arrugas y dobleces (mapa de normales hecho de alturas)
  const NW = 560, NH = Math.round(NW * H / W), alt = new Float32Array(NW * NH), m2 = NW / W;
  const pone = (X0, Y0, r, f) => { const a = Math.max(0, Math.floor((X0 - r) * m2)), b = Math.min(NW - 1, Math.ceil((X0 + r) * m2)), c = Math.max(0, Math.floor((Y0 - r) * m2)), d = Math.min(NH - 1, Math.ceil((Y0 + r) * m2)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) alt[j * NW + i] += f((i + 0.5) / m2 - X0, (j + 0.5) / m2 - Y0); };
  ollaos.forEach(([X, Y], n) => { const izq = X < 1 ? 1 : X > W - 1 ? -1 : 0, ab = Y < 1 ? 1 : Y > H - 1 ? -1 : 0, a0 = izq ? (izq > 0 ? 0 : Math.PI) : ab * Math.PI / 2, r = 0.85 + 0.6 * rn(n); pone(X, Y, r, (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) - a0, s = Math.cos(a) > 0 ? 1 : 0; return s * 0.011 * Math.sin(Math.atan2(Math.sin(a), Math.cos(a)) * (7 + 4 * rn(n, 1)) + 6 * rn(n, 2)) * Math.pow(Math.max(0, 1 - q / r), 1.5) * Math.min(1, q / 0.18); }); });      // abanicos de tirantez en cada ollao
  for (let k = 0; k < 64; k++) { const X = rn(k, 10) * W, Y = rn(k, 11) * H, a = (rn(k, 12) - 0.5) * 0.6 + (rn(k, 15) > 0.75 ? 1.2 : 0), l = 0.4 + 1.1 * rn(k, 13), g = 0.022 + 0.03 * rn(k, 14), am = 0.004 * (rn(k, 16) > 0.5 ? 1 : -1), ca = Math.cos(a), sa = Math.sin(a); pone(X, Y, l, (u, v) => { const p = u * ca + v * sa, q = -u * sa + v * ca + 0.03 * Math.sin(p * 3 + k); return am * Math.exp(-(q * q) / (g * g)) * Math.max(0, 1 - (p * p) / (l * l)); }); }      // marcas de haber estado enrollada
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const X = (i + 0.5) / m2, Y = (j + 0.5) / m2, d = Math.min(X, W - X, Y, H - Y); let h = 0.006 * sm(0.23, 0.19, d); for (let q = 1; q < 3; q++) h += 0.004 * sm(0.04, 0.02, Math.abs(X - q * W / 3)); alt[j * NW + i] += h + 0.0022 * Math.sin(Y * 9.4 + 0.8 * Math.sin(X * 2.3)) * Math.sin(X * 1.6 + 2) + 0.0005 * (rn(i, j) - 0.5); }
  const nd = new Uint8Array(NW * NH * 4); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = (a, b) => alt[Math.min(NH - 1, Math.max(0, b)) * NW + Math.min(NW - 1, Math.max(0, a))], dx = (q(i + 1, j) - q(i - 1, j)) * m2 / 2, dy = (q(i, j + 1) - q(i, j - 1)) * m2 / 2, o = (j * NW + i) * 4; nd[o] = cl(-dx * 0.8 + 0.5) * 255; nd[o + 1] = cl(dy * 0.8 + 0.5) * 255; nd[o + 2] = nd[o + 3] = 255; }
  const tN = new THREE.DataTexture(nd, NW, NH); tN.magFilter = THREE.LinearFilter; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.generateMipmaps = true; tN.needsUpdate = true;

  // ---------------------------------------------------------------- las letras del precio: contornos de Bebas engordados con el bisel
  const F = new Font(await new TTFLoader().loadAsync(new URL('../../../engine/fonts/BebasNeue-Regular.ttf', import.meta.url).href)), FONDO = 0.36, BISEL = 0.038;
  const cifras = (() => {
    const forma = s => F.generateShapes(s, 100), caj = L => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const s of L) for (const p of s.getPoints(4)) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); } return [a, b, c, d]; };
    const h = caj(forma('H')), alto = h[3] - h[2], S0 = []; let x = 0; for (const [c, sep] of [['1', 0.085], ['1', 0.07], [',', 0.075], ['9', 0.085], ['0', 0.17], ['€', 0]]) { const s = forma(c), q = caj(s); S0.push(...s.map(z => [z, x - q[0]])); x += q[1] - q[0] + sep * alto; }
    const k = (P5.alto - 2 * BISEL) / alto, kx = (P5.ancho - 2 * BISEL) / x;
    return mergeGeometries(S0.map(([s, dx]) => { const T2 = p => new THREE.Vector2((p.x + dx - x / 2) * kx + P5.x, (p.y - (h[2] + h[3]) / 2) * k), e = s.extractPoints(12), n = new THREE.Shape(e.shape.map(T2)); n.holes = e.holes.map(q => new THREE.Path(q.map(T2))); return new THREE.ExtrudeGeometry(n, { depth: FONDO - BISEL, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL, bevelSegments: 2, curveSegments: 1 }); }));
  })();
  { const n = cifras.attributes.normal, p = cifras.attributes.position, c = new Float32Array(n.count * 3), am = new THREE.Color(ORO).multiplyScalar(KP), cl2 = new THREE.Color('#ffd860').multiplyScalar(KP * 1.35), os = new THREE.Color('#2a0c05').multiplyScalar(0.8); for (let i = 0; i < n.count; i++) { const z = n.getZ(i), q = z > 0.95 ? am : z > 0.15 && p.getZ(i) > FONDO / 2 ? cl2 : os; c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } cifras.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const SX = P5.ancho + 2 * Math.abs(P5.x) + 0.7, SY = P5.alto + 0.9, [cS, xS] = lienzo(1024, 512); xS.fillStyle = '#000'; xS.fillRect(0, 0, 1024, 512); xS.fillStyle = xS.strokeStyle = '#fff'; { const p = cifras.attributes.position, n = cifras.attributes.normal; xS.lineJoin = 'round'; xS.lineWidth = 5; for (let q = 0; q < 14; q++) { const d = FONDO * q / 13, ox = -sol.x / sol.z * d, oy = -sol.y / sol.z * d; xS.beginPath(); for (let i = 0; i < p.count; i += 3) { if (n.getZ(i) < 0.9 || n.getZ(i + 1) < 0.9) continue; for (let k = 0; k < 3; k++) xS[k ? 'lineTo' : 'moveTo'](((p.getX(i + k) + ox) / SX + 0.5) * 1024, (0.5 - (p.getY(i + k) + oy) / SY) * 512); xS.closePath(); } xS.fill(); xS.stroke(); } }      // la silueta barrida a lo largo del sol por todo el grueso de las letras: su sombra sale de una sola lectura
  const tS = tx(cS, false, 1);

  // ---------------------------------------------------------------- la tela
  const U = { ...LUZ, tA: { value: tA }, tN: { value: tN }, tS: { value: tS }, uL: { value: 0.1 }, uT: { value: 0 }, uC: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4() }, uPl: { value: new THREE.Vector4(0, 0, 9, 0) }, uFa: { value: new THREE.Vector4(0, 0, 0, 0) }, uFb: { value: new THREE.Vector4(0, 0, 0, 0) }, uGi: { value: new THREE.Vector2(1, 0) } }, f3 = x => Number(x).toFixed(4);
  // uL largo · uT reloj del viento · uC: caída (fuerza, fase), vuelo del borde de abajo, tirantez · uO: latigazo (dónde va, fuerza) · uR: onda del golpe (radio, fuerza, hoyo) · uPl: letras (x, y, z de su espalda, cuánto hay) · uGi su giro · uFa y uFb: los dos faldones (medio ancho, y de arriba, y de abajo, z)
  const GL = /* glsl */`uniform float uL, uT; uniform vec4 uC, uO, uR; const float MW = ${f3(W / 2)}, MH = ${f3(H)};
    float dz(vec2 p){ float x = p.x / MW, e = 1. - .88 * x * x * x * x, v = p.y / uL, top = smoothstep(0., .9, p.y), bot = smoothstep(0., .8, uL - p.y);
      float d = e * top * bot * (.052 * sin(1.02 * p.x + .80 * p.y - 1.9 * uT) + .034 * sin(1.85 * p.x - .66 * p.y + 1.35 * uT + 1.) + .013 * sin(3.4 * p.x + 1.8 * p.y - 2.7 * uT));
      d += uC.x * top * smoothstep(0., 1.2, uL - p.y) * (.17 * sin(p.y * 2.1 - uC.y + .5 * sin(p.x * .84 + uC.y * .3)) + .07 * sin(p.y * 4.6 - uC.y * 1.7 + p.x * 1.1));
      d += uC.z * v * sqrt(v) * (1. + .16 * sin(p.x * 1.2 + 1.3));
      float q = (p.y - uO.x) / .65; d += uO.y * top * exp(-q * q) * (.8 + .2 * sin(p.x * 1.6 + 2.));
      vec2 c = (p - vec2(0., ${f3(P5.y)})) / vec2(1.3, 1.); float r = length(c), w = (r - uR.x) / .55; d += uR.y * mix(1., e, .75) * top * smoothstep(.05, .8, uL - p.y) * exp(-w * w) * cos((r - uR.x) * 3.7); d -= uR.z * exp(-r * r / 4.);
      d += .05; return -.13 + .5 * (d + .13 + sqrt((d + .13) * (d + .13) + .004)); }`;
  const mt = new THREE.ShaderMaterial({ uniforms: U, vertexShader: GL + `
    varying vec2 vP; varying vec3 vN, vW; varying float vD;
    void main(){ vec2 mP = vec2(position.x, -position.y * uL); float d0 = dz(mP), h0 = .04; vN = normalize(vec3(-(dz(mP + vec2(h0, 0.)) - d0) / h0, (dz(mP + vec2(0., h0)) - d0) / h0, 1.));
      float on = abs(mP.x) / MW, fe = sin(3.14159 * (mP.y - .30) / 1.5), o6 = on * on; o6 *= o6 * o6; vP = vec2(mP.x / (2. * MW) + .5, mP.y); vD = d0; vec4 w = modelMatrix * vec4(mP.x - sign(mP.x) * .05 * fe * fe * uC.w * o6, -mP.y, d0, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LUZ_GL + `
    varying vec2 vP; varying vec3 vN, vW; varying float vD; uniform sampler2D tA, tN, tS; uniform vec4 uPl, uFa, uFb; uniform vec2 uGi; uniform float uL;
    float letra(vec2 p, float b){ vec2 q = (p - uPl.xy) / vec2(${f3(SX)}, ${f3(SY)}); q = vec2(q.x * uGi.x - q.y * uGi.y, q.x * uGi.y + q.y * uGi.x) + .5; return q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? 0. : texture2D(tS, q, b).r; }
    void main(){ vec3 im = texture2D(tA, vec2(vP.x, 1. - vP.y / ${f3(H)}), -.35).rgb; float le = smoothstep(.22, .42, max(im.r, im.g)); vec2 nn = (texture2D(tN, vec2(vP.x, vP.y / ${f3(H)})).rg - .5) * mix(1.25, .40, le); vec3 n = normalize(normalize(vN) + vec3(nn, 0.)); float sR = 1., sB = 0.;
      vec2 pm = vec2((vP.x - .5) * ${f3(W)}, -vP.y), k = uDir.xy / uDir.z;
      if (uPl.w > .5) { float z0 = max(0., uPl.z - vD); sR = 1. - letra(pm + k * z0, z0 * .8); sB = letra(pm + vec2(0., .06), 5.) * smoothstep(1.6, .1, z0);
        vec2 q = pm + k * max(0., uFa.w - vD); float s = .015 + .03 * z0; sR *= 1. - smoothstep(-s, s, uFa.x - abs(q.x - ${f3(D.mes.x)})) * smoothstep(-s, s, uFa.y - q.y) * smoothstep(-s, s, q.y - uFa.z);
        q = pm + k * max(0., uFb.w - vD); sR *= 1. - smoothstep(-s, s, uFb.x - abs(q.x - ${f3(D.enlace.x)})) * smoothstep(-s, s, uFb.y - q.y) * smoothstep(-s, s, q.y - uFb.z); }
      sR *= smoothstep(-.02, .10, uL - vP.y);
      vec3 c = luzN(im * ${KT}, n, sR, 1. - .45 * sB), v = normalize(cameraPosition - vW), h = normalize(uDir + v); float nh = max(0., dot(n, h)), fr = .035 + .5 * pow(1. - max(0., dot(n, v)), 5.);
      c += (uSol * sR * (.0085 * pow(nh, 34.) + .012 * pow(nh, 160.)) + cieloN(reflect(-v, n)) * .31831 * fr * .30) * mix(.72, .22, le);      // el brillo satinado de la lona en las crestas, y un poco de cielo. Sobre las letras (le: la tinta mate), casi nada: así el naranja y el blanco no se lavan ni se llenan de vetas
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const tela = malla(new THREE.PlaneGeometry(W, 1, 60, 100).translate(0, -0.5, 0), mt, { libre: 1 }); tela.name = 'tela'; tela.renderOrder = -2;      // opaca y lo primero que se pinta: así el muro de detrás no gasta

  // ---------------------------------------------------------------- el rollo, el tubo de arriba, los pescantes, los cabos
  const EN = 0.0068, RN = 0.062, radio = L => Math.sqrt(RN * RN + Math.max(0, H - L) * EN), giro = L => (radio(0) - radio(L)) * 2 / EN;                    // r² = r0² + lo que queda · e
  const [cR, xR] = lienzo(1024, 256); xR.fillStyle = '#1d1a1a'; xR.fillRect(0, 0, 1024, 256); for (let i = 0; i < 260; i++) { const y = rn(i, 20) * 256; xR.fillStyle = rn(i, 21) > 0.45 ? `rgba(0,0,0,${0.05 + 0.16 * rn(i, 22)})` : `rgba(190,172,150,${0.03 + 0.08 * rn(i, 22)})`; xR.fillRect(rn(i, 23) * 1024 - 100, y, 120 + 500 * rn(i, 24), 1 + 4 * rn(i, 25)); } xR.fillStyle = 'rgba(255,110,20,0.6)'; xR.fillRect(0, 100, 1024, 4); for (const q of [341, 683]) { xR.fillStyle = 'rgba(0,0,0,0.4)'; xR.fillRect(q - 3, 0, 5, 256); } const tR = tx(cR, true, 2); tR.wrapS = tR.wrapT = THREE.RepeatWrapping;
  const [cE, xE] = lienzo(256, 256); xE.fillStyle = '#141111'; xE.fillRect(0, 0, 256, 256); xE.strokeStyle = '#6b615a'; xE.lineWidth = 2.4; xE.beginPath(); for (let a = 0; a < 90; a += 0.12) { const r = 40 + 88 * a / 90; xE.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } xE.stroke(); xE.fillStyle = '#77797c'; xE.beginPath(); xE.arc(128, 128, 42, 0, 7); xE.fill(); xE.fillStyle = '#101112'; xE.beginPath(); xE.arc(128, 128, 31, 0, 7); xE.fill();
  const std = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), acero = std(0x8d9196, 0.42, 0.75), gris = std(0x33363a, 0.6, 0.4), cuerda = std(0x877d6b, 0.95), tape = tx(cE), cil1 = (r, w, n = 28) => { const g = new THREE.CylinderGeometry(r, r, w, n, 1).rotateZ(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < (n + 1) * 2; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return g; };
  const rollo = malla(cil1(1, W - 0.02, 36), [std(0xffffff, 0.72, 0, { map: tR }), std(0xffffff, 0.8, 0, { map: tape }), std(0xffffff, 0.8, 0, { map: tape })]), nucleo = malla(new THREE.CylinderGeometry(0.045, 0.045, W + 0.13, 14).rotateZ(Math.PI / 2), acero);
  const cinchas = malla(mergeGeometries([-2.9, -1.0, 1.0, 2.9].map(x => new THREE.CylinderGeometry(1.03, 1.03, 0.07, 28, 1, true).rotateZ(Math.PI / 2).translate(x, 0, 0))), std(0x803004, 0.8, 0, { side: THREE.DoubleSide }));      // las cuatro cinchas que lo sujetan hasta que cae
  const fijos = [], cil = (r, l, x, y, z, rx = 0, rz = 0, r2 = r) => fijos.push(new THREE.CylinderGeometry(r2, r, l, 10).rotateX(rx).rotateZ(rz).translate(x, y, z)), cj = (a, b, c, x, y, z) => fijos.push(new THREE.BoxGeometry(a, b, c).translate(x, y, z));
  cil(0.04, W + 0.16, 0, 0.02, 0.03, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const X = -W / 2 + 0.1 + i * (W - 0.2) / 5; cj(0.08, 0.20, 0.02, X, 0.02, -PARED + 0.01); cj(0.04, 0.04, 0.22, X, 0.02, -0.09); }
  const XC = W / 2 + 0.055; for (const s of [-1, 1]) { cj(0.07, 0.05, 0.32, s * XC, AZ - 0.11, -0.08); cj(0.05, 0.11, 0.05, s * XC, AZ - 0.13, 0.05); }      // los dos ganchos de la albardilla, de los que cuelga el rollo por las puntas
  const LUG = 3.21, YB = AZ + 1.08, ZB = 0.74; for (const s of [-1, 1]) { cj(0.12, 1.25, 0.12, s * LUG, AZ + 0.42, -0.62); cj(0.10, 0.10, 1.75, s * LUG, YB, 0.06); fijos.push(new THREE.BoxGeometry(0.06, 0.06, 0.86).rotateX(-0.75).translate(s * LUG, AZ + 0.68, -0.32)); cil(0.11, 0.06, s * LUG, YB - 0.10, ZB, 0, Math.PI / 2); cil(0.045, 0.12, s * LUG + s * 0.1, YB - 0.10, ZB, 0, Math.PI / 2); }
  malla(mergeGeometries(fijos.map(g => { const q = g.toNonIndexed(); q.deleteAttribute('uv'); return q; })), gris);
  const lat = ollaos.filter(o => o[0] < 1 || o[0] > W - 1), LX = W / 2 + 0.075, cabos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), cuerda, lat.length + 2), argollas = new THREE.InstancedMesh(new THREE.TorusGeometry(0.030, 0.010, 6, 12), std(0x1b1816, 0.9, 0.1), lat.length); G.add(cabos, argollas); cabos.frustumCulled = argollas.frustumCulled = false;      // los dos últimos cabos son los que aguantan el rollo por las puntas
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), ARR = new THREE.Vector3(0, 1, 0); lat.forEach(([X, Y], i) => argollas.setMatrixAt(i, m4.makeTranslation((X < 1 ? -1 : 1) * LX, -Y + 0.10, -PARED + 0.04)));

  // ---------------------------------------------------------------- «11,90 €»: chapa pintada (cara dorada, canto oscuro) sobre dos tubos, colgada de dos cables; debajo, el faldón de AL MES
  const uD = { value: new THREE.Vector4(-9, 0, 0, 0) }, mc = pintado(THREE, LUZ, { brillo: 0.10, cielo: 0.6, uniforms: { uD, tN: { value: tN } }, decl: 'uniform vec4 uD; uniform sampler2D tN;',
    extra: `float cara = smoothstep(.9, .98, vNo.z); vec2 su = texture2D(tN, vO.xy * vec2(.06, .045) + .37).rg - .5; al *= 1. + cara * (.10 * (vO.y / ${f3(P5.alto / 2)}) + su.x * .5); n = normalize(n + vec3(su * .10 * cara, 0.)); float g0 = vO.x + vO.y * .55 - uD.x + su.x * .3; em = vec3(1., .82, .45) * (exp(-pow(abs(g0) / .24, 4.)) + .8 * exp(-pow(abs(g0 - .52) / .06, 4.))) * uD.y * smoothstep(.2, .7, vNo.z);` });
  const pre = new THREE.Group(); pre.name = 'precio'; G.add(pre); malla(cifras, mc, { en: pre }).renderOrder = -4;
  const YF = -P5.alto / 2 - 0.10, ZF = 0.12, XF = D.mes.x, MA = D.mes.ancho, MH = D.mes.alto;                                      // el faldón de AL MES: cuelga de un tubo, justo debajo de las cifras
  const EL = D.enlace, YE = P5.y - EL.y, ZE = 0.02;                                                                              // y el del enlace, del travesaño de abajo del mismo bastidor
  { const L = []; for (const y of [P5.alto * 0.30, -P5.alto * 0.30]) L.push(new THREE.CylinderGeometry(0.045, 0.045, 2 * LUG + 0.08, 8).rotateZ(Math.PI / 2).translate(0, y, -0.04)); for (const s of [-1, 1]) L.push(new THREE.CylinderGeometry(0.035, 0.035, P5.alto * 0.495 - YE, 8).translate(s * LUG, (P5.alto * 0.495 + YE) / 2, -0.06), new THREE.TorusGeometry(0.075, 0.02, 6, 12).translate(s * LUG, P5.alto / 2 + 0.11, -0.06), new THREE.CylinderGeometry(0.02, 0.02, 0.50, 6).translate(XF + s * MA * 0.42, YF + 0.24, -0.03), new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateX(Math.PI / 2).translate(XF + s * MA * 0.42, YF, 0.04)); L.push(new THREE.CylinderGeometry(0.03, 0.03, MA + 0.12, 10).rotateZ(Math.PI / 2).translate(XF, YF, ZF)); L.push(new THREE.CylinderGeometry(0.03, 0.03, 2 * LUG + 0.08, 8).rotateZ(Math.PI / 2).translate(0, YE, -0.03)); malla(mergeGeometries(L), gris, { en: pre }); }
  const [cM, xM] = lienzo(1024, Math.round(1024 * MH / MA)); { const p = 1024 / MA, h = cM.height, g = xM.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff7a08'); g.addColorStop(1, '#ff5e00'); xM.fillStyle = g; xM.fillRect(0, 0, 1024, h); texto(xM, 'AL MES', MA / 2, MH / 2 + 0.262, 0.524, 2.84, '#0a0605', { px: p, sep: 0.06, gordo: 0.02 }); xM.strokeStyle = 'rgba(40,10,0,0.55)'; xM.lineWidth = 3; xM.setLineDash([12, 8]); xM.strokeRect(12, 10, 1000, h - 20); xM.setLineDash([]); for (let i = 0; i < 40; i++) { xM.fillStyle = `rgba(90,30,0,${0.03 + 0.05 * rn(i, 31)})`; xM.fillRect(rn(i, 32) * 1024, 0, 2 + 18 * rn(i, 33), h); } }
  const [cL, xL] = lienzo(1400, Math.round(1400 * EL.alto / EL.ancho)); { const p = 1400 / EL.ancho, h = cL.height; xL.fillStyle = '#14100f'; xL.fillRect(0, 0, 1400, h); xL.fillStyle = '#ff6a04'; xL.fillRect(0, h - 0.040 * p, 1400, 0.040 * p); texto(xL, 'ENLACE EN LA BIO', EL.ancho / 2, 0.385, 0.33, 4.55, BLANCO, { px: p, sep: 0.09, gordo: 0.024 }); }
  // una tira de lona que se desenrolla de un tubo: o = { x, y, z, w, h, cv (lo impreso), col (el rollo), t0, dur } → { set(t) → [largo, radio del rollo] }
  const tira = o => {
    const uM = { ...LUZ, tM: { value: tx(o.cv, true, 1) }, uF: { value: new THREE.Vector4() } }, m = malla(new THREE.PlaneGeometry(o.w, 1, 24, 12).translate(0, -0.5, 0), new THREE.ShaderMaterial({ uniforms: uM, side: THREE.DoubleSide,      // uF: largo, reloj, vaivén
      vertexShader: `uniform vec4 uF; varying vec2 vU; varying vec3 vN; void main(){ float y = -position.y * uF.x, x = position.x, a = 3.1 * x + 2. * y - 2.2 * uF.y, k = smoothstep(0., .3, y); vec3 p = vec3(x, -y, k * .012 * sin(a) + uF.z * y); vN = normalize(mat3(modelMatrix) * vec3(-k * .037 * cos(a), k * .024 * cos(a) + uF.z, 1.)); vU = vec2(x / ${f3(o.w)} + .5, 1. - y / ${f3(o.h)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: LUZ_GL + `uniform sampler2D tM; varying vec2 vU; varying vec3 vN; void main(){ float so = smoothstep(.0, .10, 1. - vU.y); gl_FragColor = vec4(luzN(texture2D(tM, vU, -.35).rgb * ${o.k}, normalize(vN), mix(.25, 1., so), .75 + .25 * so), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), { en: pre, libre: 1 });
    m.position.set(o.x, o.y, o.z); m.renderOrder = -3; const rol = malla(cil1(1, o.w - 0.01, 18), std(o.col, 0.75), { en: pre }), tub = malla(new THREE.CylinderGeometry(0.022, 0.022, o.w + 0.08, 8).rotateZ(Math.PI / 2), acero, { en: pre });
    return { set: t => {
      const x = t - o.t0, km = eO(pr(x, -0.03, o.dur)), l = Math.max(0.001, km * o.h), r = Math.sqrt(0.022 ** 2 + (o.h - l) * 0.0072), va = x > 0 ? 0.08 * Math.exp(-7 * x) * Math.sin(17 * x) : 0, cu = km > 0 ? 0 : 0.10; m.visible = km > 0; uM.uF.value.set(l, t, va, 0);
      rol.position.set(o.x, o.y - l - cu, o.z + va * l + (km > 0 ? r : 0)); rol.scale.set(1, r, r); rol.rotation.x = 12 * km; rol.visible = km < 0.98; tub.position.set(o.x, o.y - l, o.z + va * l); return [l + cu, r];
    } };
  };
  const ENLACE = Math.max(TB.mes, GOLPE + 0.15) + 0.08, tMes = tira({ x: XF, y: YF, z: ZF + 0.03, w: MA, h: MH, cv: cM, col: 0x803004, k: KP, t0: TB.mes, dur: 0.24 }), tEnl = tira({ x: EL.x, y: YE, z: ZE + 0.03, w: EL.ancho, h: EL.alto, cv: cL, col: 0x241e1c, k: KT, t0: ENLACE, dur: 0.20 });
  const cables = [-1, 1].map(() => malla(new THREE.CylinderGeometry(0.013, 0.013, 1, 6).translate(0, 0.5, 0), std(0x24262a, 0.5, 0.6), { libre: 1 }));
  const barra = (o, a, b) => { o.position.copy(a); v3.copy(b).sub(a); const l = v3.length(); o.quaternion.setFromUnitVectors(ARR, v3.divideScalar(l || 1)); o.scale.set(1, l, 1); };

  // dónde están las letras en t: { on, y, z, rx, ry, rz }   (y del centro, z de la espalda). Salen de detrás del peto, pasan por encima y caen
  const ZR = 0.26, Y1 = -P5.y, Y0 = AZ - P5.alto / 2 - 0.3, VU = 0.56;
  const vuelo = u => { u = cl(u); const a = cl(u / 0.36), b = cl((u - 0.30) / 0.70), sube = mx(Y0, AZ + P5.alto / 2 + 1.70, 1 - (1 - a) * (1 - a)); return { y: u < 0.30 ? sube : mx(sube, Y1, b * b * (1.55 - 0.55 * b)), z: mx(-1.9, 1.05, sm(0.10, 0.42, u)) }; };
  const FUERA = 0.60, precio = t => {
    if (t > TB.casa) { const p = (t - TB.casa) / FUERA; if (p >= 1) return { on: 0, y: Y0, z: -1.9, rx: 0, ry: 0, rz: 0 }; const u = 1 - Math.min(1, 1.6 * p * p), q = vuelo(u); return { on: 1, y: q.y, z: mx(ZR, q.z, sm(0, 0.35, p)), rx: 0.10 * sm(0, 0.3, p), ry: -0.05 * sm(0, 0.5, p), rz: 0.03 * sm(0, 0.4, p) }; }      // el tirón: el mismo camino, hacia arriba
    const t0 = GOLPE - VU; if (t < t0 || S.lona(t) <= 0) return { on: 0, y: Y0, z: -1.9, rx: 0, ry: 0, rz: 0 };
    if (t < GOLPE) { const u = (t - t0) / VU, q = vuelo(u), g = sm(0.78, 1, u); return { on: 1, y: q.y, z: mx(q.z, ZR, g * g), rx: mx(0, -0.16, sm(0.3, 0.8, u)) * (1 - g), ry: 0.10 * (1 - g) * sm(0.2, 0.6, u), rz: -0.045 * (1 - g) * sm(0.2, 0.6, u) }; }
    const x = t - GOLPE, r = (a, d, w) => a * Math.exp(-d * x) * Math.sin(w * x), bote = x < 0.25 ? 0.42 * 4 * (x / 0.25) * (1 - x / 0.25) : x < 0.40 ? 0.12 * 4 * ((x - 0.25) / 0.15) * (1 - (x - 0.25) / 0.15) : 0;
    return { on: 1, y: Y1 - r(0.17, 6, 20), z: ZR + bote, rx: r(0.05, 6, 18), ry: -r(0.05, 5, 16), rz: r(0.034, 4.5, 14) + 0.0014 * Math.sin(t * 1.1) };
  };

  // cuándo toca abajo: el primer instante en que S.lona llega a 0,985 (el latigazo, los cabos). Y las paradas, donde el rollo pega un tirón
  let llega = TB.precio; while (llega < TB.precio + 3 && S.lona(llega) < 0.985) llega += 0.005;
  const PARA = [TB.marca + 0.05, TB.linea1, TB.linea2], tiron = t => PARA.reduce((a, p) => a + (t > p ? 0.055 * Math.exp(-7 * (t - p)) * Math.sin(21 * (t - p)) : 0), 0), fr = new THREE.Frustum(), bx = new THREE.Box3();
  const set = (t, cam) => {
    const k = S.lona(t), L = Math.min(H, k * H + (k > 0 ? tiron(t) : 0)), vel = (S.lona(t + 0.012) - S.lona(t - 0.012)) / 0.024 * H, r = radio(L), x = t - llega, ab = L > 0.03, p = precio(t);
    if (cam) { fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); bx.min.set(Q.x - Q.ancho / 2 - 0.4, Q.y1 - (L + 0.6) * ESC, Q.z - 0.3); bx.max.set(Q.x + Q.ancho / 2 + 0.4, Q.y1 + (AZ + (p.on && (t < GOLPE || t > TB.casa) ? 4 : 1.4)) * ESC, Q.z + 1.2); if (!(G.visible = fr.intersectsBox(bx))) return; }      // fuera de cuadro no se pinta nada
    const V = cl(Math.abs(vel) / 11), lat1 = x > 0 ? Math.exp(-4.2 * x) : 0; tela.visible = ab; cinchas.visible = !ab;
    U.uL.value = Math.max(0.05, L); U.uT.value = t; const vb = x < 0 ? mx(0.05, 0.20, sm(TB.precio, TB.precio + 0.1, t)) * V * Math.sin((t - TB.cae10) * 13) + 0.03 * Math.max(0, tiron(t)) / 0.05 :      // hasta el precio, el rollo casi no se separa de la pared (≤ 5 cm): debajo cuelga el compañero de la cuerda (colgado.js)
      0.50 * lat1 * Math.sin(15 * x) * sm(0, 0.05, x);
    U.uC.value.set(V + 0.3 * lat1 * sm(0, 0.02, x) * (1 - V), (t - TB.cae10) * 24, vb, sm(0.30, 0.55, x)); U.uO.value.set(H - 13 * Math.max(0, x - 0.05), x > 0.05 ? 0.28 * Math.exp(-2.4 * (x - 0.05)) : 0, 0, 0);
    const xg = t - GOLPE; U.uR.value.set(0.5 + 6.5 * Math.max(0, xg), xg > 0 ? 0.30 * Math.exp(-2.8 * xg) * sm(0, 0.04, xg) : 0, xg > 0 ? 0.13 * Math.exp(-7 * xg) : 0, 0);
    // el rollo: rueda por delante de la tela, pegado a ella por detrás
    const zb0 = 0.05 + vb, zb = -0.13 + 0.5 * (zb0 + 0.13 + Math.sqrt((zb0 + 0.13) ** 2 + 0.004)); rollo.position.set(0, -L - (ab ? 0 : 0.12), zb + r); rollo.scale.set(1, r, r); rollo.rotation.x = giro(L); for (const q of [nucleo, cinchas]) q.position.copy(rollo.position); cinchas.scale.set(1, r, r);
    // los cabos: los de los lados se tensan cuando ya ha pasado la tela; los dos últimos aguantan el rollo
    lat.forEach(([X, Y], i) => { const s = X < 1 ? -1 : 1, a = sm(0, 0.10, x - 0.16 - 0.035 * Math.floor(i / 2)) * (1 - sm(TB.casa, TB.casa + 0.06, t)); v1.set(s * LX, -Y + 0.07, -PARED + 0.05); v2.set(s * (W / 2 - 0.115), -Y, 0.06).lerp(v1, 1 - a); v3.copy(v2).sub(v1); const l = v3.length(); q1.setFromUnitVectors(ARR, v3.normalize()); m4.compose(v1, q1, v2.set(1, Math.max(1e-4, l), 1)); cabos.setMatrixAt(i, m4); });
    [-1, 1].forEach((s, i) => { v1.copy(rollo.position); v1.x = s * XC; v2.set(s * XC, AZ - 0.13, 0.05); v3.copy(v2).sub(v1); const l = v3.length(); q1.setFromUnitVectors(ARR, v3.normalize()); cabos.setMatrixAt(lat.length + i, m4.compose(v1, q1, v2.set(1, l, 1))); }); cabos.instanceMatrix.needsUpdate = true;
    // las letras y el faldón
    pre.visible = !!p.on; for (const c of cables) c.visible = !!p.on;
    if (p.on) {
      pre.position.set(0, p.y, p.z); pre.rotation.set(p.rx, p.ry, p.rz); pre.updateMatrix(); cables.forEach((c, i) => { const s = i * 2 - 1; v1.set(s * LUG, P5.alto / 2 + 0.18, -0.06).applyMatrix4(pre.matrix); v2.set(s * LUG, YB - 0.1, ZB + 0.10); barra(c, v1, v2); });
      const [lm, rm] = tMes.set(t), [le, re] = tEnl.set(t);
      U.uFa.value.set(MA / 2, p.y + YF + 0.03, p.y + YF - lm - rm, p.z + ZF); U.uFb.value.set(EL.ancho / 2, p.y + YE + 0.03, p.y + YE - le - re, p.z + ZE);
    }
    U.uPl.value.set(0, p.y, p.z, p.on && ab && p.z > 0.02 ? 1 : 0); U.uGi.value.set(Math.cos(p.rz), Math.sin(p.rz));
    // el destello: el reflejo del sol cruza la chapa al dejar de temblar, y otra vez al caer «AL MES»
    const d = (a, dur, f) => (t > a && t < a + dur ? [mx(-4.6, 5.2, (t - a) / dur), f] : null), q = d(GOLPE + 0.12, 0.45, 0.42) || d(TB.mes + 0.16, 0.50, 0.34) || [-99, 0]; uD.value.set(q[0], q[1], 0, 0);
  };
  return { G, set, golpe: GOLPE, luz: LUZ, centro: t => { const p = precio(t); return p.on ? new THREE.Vector3(Q.x, Q.y1 + p.y * ESC, Q.z + p.z * ESC) : null; } };
}
