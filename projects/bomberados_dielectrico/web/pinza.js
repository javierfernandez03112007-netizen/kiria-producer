// LA PINZA AMPERIMÉTRICA y EL DETECTOR DE TENSIÓN (genéricos, sin marca). Función pura de lo que se le da a pon(). Metros.
//   const PZ = makePinza(THREE, R, B)  → { G, pon({ abre: 0–1, amp, encendida: 0–1 }), AGARRE, pantalla: { centro, normal, ancho, alto }, HUECO, enMano(A), EN_CABLE }
//     Marco: origen en el centro de la mordaza cerrada (por ahí pasa el cable) · el cable va según +Y · el cuerpo hacia +Z · la pantalla mira a +Y y se lee con la mordaza ARRIBA (la derecha de las letras es +X)
//     AGARRE.R (mano derecha) y AGARRE.L: { mano (opciones de agarre()), M (sitio de la pieza de agarre() en el marco de la pinza), deMundo(Mpinza) → { p, q } para A.lleva }. La muñeca derecha entra por +X
//       const A = agarre(THREE, P, 'R', PZ.AGARRE.R.mano), w = PZ.AGARRE.R.deMundo(M); C.pon(P, { …, R: [[1, A.lleva(w.p, w.q, codo)]] }, t); PZ.enMano(A);      (enMano: G donde de verdad la lleva la mano)
//       el pulgar en el GATILLO: en vez de A.lleva(w.p, w.q, codo), PZ.AGARRE.R.capa(A, w, codo, { abre, suelta, hombro }) con el mismo abre que se le da a PZ.pon
//     EN_CABLE: { p, q, M, u } sitio y giro ya probados para abrazar CABLE por debajo del trozo pelado
//   const DT = makeDetector(THREE, R, B) → { G, cuerpo, pon({ hay: 0|1, M: Matrix4 | null, tierra: { p, eje } | null }), AGARRE, enMano(A) → Matrix4, LARGO }
//     Marco: origen en la PUNTA de metal · el cuerpo hacia +Z · las luces miran a +Y. M: sitio del detector (en el marco de G) · tierra: dónde muerde el cocodrilo y hacia dónde sale su cable
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SIT from './sitios.js';
import { ruidoT, ruidoTex } from './pertiga_kit.js';
const { cl, mx, sm, h1 } = SIT, TAU = Math.PI * 2, H = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z), GR = Math.PI / 180;

// ------------------------------------------------------------------ geometría: todo lo de plástico comparte un material; cada vértice lleva su color y aP = (rugosidad, metal, clase)
const COL = { gris: 0x26282b, gris2: 0x34373a, negro: 0x101113, naranja: 0xab3408, blanco: 0xcfcdc4, acero: 0xa9abad, laton: 0xb8924a, boton: 0x4a4e52 };
class Junta {
  constructor() { this.L = []; }
  add(g, col, [rug = 0.55, met = 0, cla = 0] = [], M = null) {
    g = g.index ? g : mergeVertices(g, 1e-6); if (M) g.applyMatrix4(M); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([c.r, c.g, c.b], i * 3); b.set([rug, met, cla], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aP', new THREE.BufferAttribute(b, 3)); this.L.push(g); return this;
  }
  malla(m, sombra = true) { const o = new THREE.Mesh(mergeGeometries(this.L), m); o.castShadow = sombra; o.receiveShadow = true; return o; }
}
const Mt = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
const RB = (w, h, d, r, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.02, h / 2.02, d / 2.02));
// cuerpo por secciones: [z, medio ancho, medio grueso, exponente (2 elipse … 8 caja), radio con que se redondea la esquina del perfil]
function perfil(S) {
  const o = [S[0].slice(0, 4)]; for (let i = 1; i < S.length - 1; i++) { const a = S[i - 1], b = S[i], c = S[i + 1], r = b[4] || 0; if (!r) { o.push(b.slice(0, 4)); continue; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), ka = Math.min(0.48, r / la), kc = Math.min(0.48, r / lc), P = [0, 1, 2, 3].map(j => mx(b[j], a[j], ka)), Q = [0, 1, 2, 3].map(j => mx(b[j], c[j], kc));
    for (const u of [0, 0.25, 0.5, 0.75, 1]) o.push([0, 1, 2, 3].map(j => (1 - u) ** 2 * P[j] + 2 * u * (1 - u) * b[j] + u * u * Q[j])); }
  o.push(S[S.length - 1].slice(0, 4)); return o;
}
function loft(F, NU = 48, tapa0 = true, tapa1 = true) {
  const p = [], ix = []; for (const [z, w, t, n] of F) for (let i = 0; i < NU; i++) { const a = (i + 0.5) / NU * TAU, c = Math.cos(a), s = Math.sin(a); p.push(w * Math.sign(c) * Math.abs(c) ** (2 / n), t * Math.sign(s) * Math.abs(s) ** (2 / n), z); }
  for (let j = 0; j + 1 < F.length; j++) for (let i = 0; i < NU; i++) { const a = j * NU + i, b = j * NU + (i + 1) % NU, c = a + NU, d = b + NU; ix.push(a, b, c, b, d, c); }
  const tapa = (j, da) => { const k = p.length / 3; p.push(0, 0, F[j][0]); for (let i = 0; i < NU; i++) { const a = j * NU + i, b = j * NU + (i + 1) % NU; da ? ix.push(k, b, a) : ix.push(k, a, b); } }; if (tapa0) tapa(0, true); if (tapa1) tapa(F.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return mergeVertices(toCreasedNormals(g, 0.75), 1e-6);
}
// la cara de delante de un cuerpo así: y (x, z)
const cara = F => (x, z) => { let i = 0; while (i < F.length - 2 && z > F[i + 1][0]) i++; const k = cl((z - F[i][0]) / Math.max(1e-6, F[i + 1][0] - F[i][0])), [, w, t, n] = [0, 1, 2, 3].map(j => mx(F[i][j], F[i + 1][j], k)); return t * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** n) ** (1 / n); };
const redondo = (x0, x1, y0, y1, r, S = new THREE.Shape()) => { S.moveTo(x0 + r, y0); S.lineTo(x1 - r, y0); S.absarc(x1 - r, y0 + r, r, -H, 0, false); S.lineTo(x1, y1 - r); S.absarc(x1 - r, y1 - r, r, 0, H, false); S.lineTo(x0 + r, y1); S.absarc(x0 + r, y1 - r, r, H, Math.PI, false); S.lineTo(x0, y0 + r); S.absarc(x0 + r, y0 + r, r, Math.PI, 3 * H, false); return S; };
// chapa de contorno S (en x, z), de y = 0 a y = e hacia arriba
function placa(S, e, b, seg = 2) { const g = new THREE.ExtrudeGeometry(S, { depth: e - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 7 }); g.translate(0, 0, b); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0))); return toCreasedNormals(g, 0.6); }      // (x, y, z) → (x, z, −y): el dibujo se hace con la y hacia la mordaza
const torno = (P, seg = 32) => mergeVertices(toCreasedNormals(new THREE.LatheGeometry(P.map(q => new THREE.Vector2(q[0], q[1])), seg), 0.6), 1e-6);

// ------------------------------------------------------------------ el material: plástico duro con su grano, goma naranja sobremoldeada (escalón y estrías), mugre en los rincones, cantos rozados
const RUI = ruidoT('nP');
let MAT = null;
function plastico() {
  if (MAT) return MAT; const nar = new THREE.Color(COL.naranja), v = c => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`, m = MAT = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.9, specularIntensity: 0.55 });
  m.onBeforeCompile = s => { s.uniforms.uNz = { value: ruidoTex() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; varying vec3 vP, vQ, vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = aP; vQ = position; vN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vQ, vN0;\n${RUI}
      // clase 1: cuerpo de la pinza · 2: cuerpo del detector · 3: estrías (gatillo) · 4: metal con uso
      // devuelve (cuánto naranja, altura en m, tinta oscura)
      vec3 reparto(vec3 q, float cla, float px){ float ax = abs(q.x), ay = abs(q.y), d = -1.0, h = 0.0, ti = 0.0;
        if (cla > 0.5 && cla < 1.5) { float z = q.z, b = 0.0262 + 0.0030 * cos((z - 0.076) * 92.0) + 0.0105 * smoothstep(0.108, 0.136, z); if (q.y < 0.0) b = 0.0235 + 0.012 * smoothstep(0.108, 0.136, z);
          d = min(max(ax - b, z - 0.1985), z - 0.0405); d = max(d, min(z - 0.1985, 0.03)); float est = smoothstep(0.0012, 0.003, d) * smoothstep(0.052, 0.058, z) * (1.0 - smoothstep(0.118, 0.124, z)) * step(0.0, ax - 0.026);
          h += 0.0007 * est * smoothstep(-0.55, 0.55, sin(z * 1256.0)); ti = est * 0.35 * smoothstep(0.1, -0.8, sin(z * 1256.0));
          float ra = max(abs(z - 0.0585) - 0.0215, ay - 0.0118); if (q.x > 0.024) { d = min(d, ra - 0.0006); ti = max(ti, smoothstep(0.0004, -0.0004, ra)); }                          // la ranura del gatillo
          float jn = smoothstep(0.0006 + px, 0.0, ay) * smoothstep(0.0011, 0.0004, px); h -= 0.0004 * jn; ti = max(ti, 0.45 * jn); }                                                    // la junta de las dos medias carcasas
        else if (cla > 1.5 && cla < 2.5) { float z = q.z; d = min(z - 0.1290, 0.2240 - z); d = max(d, min(min(z - 0.1125, 0.1200 - z), 0.01)); float est = smoothstep(0.001, 0.003, d) * smoothstep(0.138, 0.142, z) * (1.0 - smoothstep(0.205, 0.210, z)); h += 0.0006 * est * smoothstep(-0.5, 0.5, sin(z * 1047.0)); ti = est * 0.35 * smoothstep(0.0, -0.8, sin(z * 1047.0)); }
        else if (cla > 2.5 && cla < 3.5) { h += 0.0006 * smoothstep(-0.4, 0.4, sin(q.z * 1400.0)); ti = 0.30 * smoothstep(0.0, -0.8, sin(q.z * 1400.0)); }
        h += 0.0009 * smoothstep(-0.0004 - px, 0.0006 + px, d); return vec3(d, h, ti); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pxm = length(fwidth(vQ)); vec3 rP = reparto(vQ, vP.z, pxm); float hP0 = rP.y, naP = smoothstep(-0.00015 - pxm * 0.4, 0.00015 + pxm * 0.4, rP.x), n1P = nP(vQ * 38.0 + 7.0), n2P = nP(vQ * 170.0), n3P = nP(vQ * 620.0), rugP = vP.x, metP = vP.y;
        hP0 += 0.00005 * nP(vQ * 900.0) * (1.0 - smoothstep(0.0004, 0.0012, pxm)) * (1.0 - metP);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${v(nar)}, naP); rugP = mix(rugP, 0.66, naP);
        float muP = smoothstep(0.0016 + pxm, 0.0, abs(rP.x + 0.0004)) * step(0.5, vP.z) * step(vP.z, 2.5);                                                              // la mugre que se queda en el escalón
        float ca = 1.0 - max(abs(vN0.x), max(abs(vN0.y), abs(vN0.z))), roz = smoothstep(0.10, 0.30, ca) * smoothstep(0.52, 0.72, 0.6 * n2P + 0.4 * n1P) * (1.0 - metP);
        float ray = smoothstep(0.80, 0.90, nP(vec3(vQ.x * 60.0 + vQ.z * 420.0, vQ.y * 60.0, vQ.x * 700.0 - vQ.z * 90.0))) * smoothstep(0.45, 0.7, n1P) * (1.0 - metP);
        diffuseColor.rgb *= 0.86 + 0.26 * n1P; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2 + vec3(0.016), 0.5 * max(roz, ray * 0.7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.070, 0.056, 0.044), clamp(0.55 * muP * (0.5 + n2P) + 0.30 * smoothstep(0.55, 0.9, n1P * 0.6 + n2P * 0.5) * naP + 0.10 * n3P * naP, 0.0, 0.8)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.010), rP.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.26, 0.21), 0.055 * smoothstep(0.35, 0.9, n2P * 0.5 + n1P * 0.6) * (1.0 - metP));                                 // polvo de obra
        rugP = clamp(rugP + 0.20 * (n1P - 0.5) + 0.10 * (n2P - 0.5) + 0.12 * roz, 0.12, 0.95);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rugP;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metP;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hP0) * r1 + dFdy(hP0) * r2)); }`); };
  m.customProgramCacheKey = () => 'pinza_plastico'; return m;
}
const calca = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ map: t, specularIntensity: 0.2, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o }); };
// una malla que se pega a la cara de delante: x0…x1, z0…z1 (la v de la textura, 1 en z0)
function pegada(f, x0, x1, z0, z1, nx, nz, sep = 0.0003) { const g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = mx(x0, x1, p.getX(i) + 0.5), z = mx(z1, z0, p.getY(i) + 0.5); p.setXYZ(i, x, f(x, z) + sep, z); } g.computeVertexNormals(); return g; }
const gasta = (x, w, h, n, s) => { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * h1(i + s)})`; x.beginPath(); x.ellipse(h1(i * 1.7 + s) * w, h1(i * 2.3 + s) * h, 0.5 + 3 * h1(i + s + 0.2) ** 3, 0.5 + 1.5 * h1(i + s + 0.4) ** 2, h1(i) * 3, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; };

// ------------------------------------------------------------------ el sitio probado en CABLE: por debajo del trozo pelado, con la funda sana
//   y: altura del punto del cable · cam: el punto desde el que se lee la pantalla · ladea: cuánto se deja girar la pinza respecto al cable (grados) · gira: giro de la lectura en la imagen (grados; + a derechas)
export function enCable({ y = 0.92, cam = [-1.10, 1.90, 1.50], ladea = 22, gira = 0 } = {}) {
  const C = new THREE.CatmullRomCurve3(SIT.CABLE.pts.map(p => V(...p)), false, 'centripetal'), ua = 2 / 12, ub = 5 / 12; let a = ua, b = ub; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; C.getPoint(m).y < y ? a = m : b = m; }
  const u = (a + b) / 2, p = C.getPoint(u), T = C.getTangent(u).normalize(), v = V(...cam).sub(p).normalize(), an = T.angleTo(v), N = T.clone().applyAxisAngle(V(0, 0, 0).crossVectors(T, v).normalize(), Math.min(an, ladea * GR));      // la pantalla: del cable hacia la cámara, sin pasarse de lo que deja el hueco
  const der = V(0, 0, 0).crossVectors(v.clone().negate(), V(0, 1, 0)).normalize(), aba = V(0, 0, 0).crossVectors(v.clone().negate(), der).normalize(); aba.applyAxisAngle(v, -gira * GR); const D = aba.addScaledVector(N, -aba.dot(N)).normalize(), X = V(0, 0, 0).crossVectors(N, D);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, N, D)); return { p, q, M: new THREE.Matrix4().compose(p, q, V(1, 1, 1)), u, curva: C, tuerce: Math.min(an / GR, ladea), aLaCamara: N.angleTo(v) / GR };
}
// el marco de la pieza de agarre() (ver epi_electrico.js) en un aparato con la palma en la espalda (−Y), el índice hacia −Z y la muñeca hacia +X (derecha) o −X (izquierda)
const deAgarre = (s, x, y, z, mano) => { const g = s === 'R' ? 1 : -1, M = new THREE.Matrix4().makeBasis(V(0, -g, 0), V(0, 0, -1), V(g, 0, 0)).setPosition(x * g, y, z), I = M.clone().invert(); return { s, mano, M, I, deMundo: Mp => { const W = Mp.clone().multiply(M), p = V(0, 0, 0), q = new THREE.Quaternion(); W.decompose(p, q, V(1, 1, 1)); return { p, q }; } }; };
const llevada = (AG, A) => { const o = new THREE.Object3D(); A.pieza(o); return new THREE.Matrix4().compose(o.position, o.quaternion, V(1, 1, 1)).multiply(AG[A.s].I); };

// LA VETERANA MIDIENDO en EN_CABLE con los pies de VET.pinza (medido: error de la mano 0,1 mm, muñeca 23°, dedos a 13 mm del cable). Para C.pon: x, z = VET.pinza + dx, dz · y = N.yCad − baja · pel, tro · R: capa(A, w, V(...codo), { hombro }) · los pies, donde los deja VET.pinza (sin dx, dz)
//   Con el tronco casi recto NO llega: le faltan 10 cm
export const POSTURA_PINZA = { dx: 0.020, dz: -0.038, baja: 0.08, pel: [0, -0.227, 0.094], tro: [0, -0.239, 0.22], hombro: [-0.067, 0.114, -0.10], codo: [0.016, -1, -0.185] };

// ================================================================== LA PINZA
const HUECO = 0.0215, MORD = { t: 0.0112, ro: 0.0345 }, GIRO = 17.5 * GR, PIV = [0.009, 0.037];
const SEC = [[0.0405, 0.0365, 0.0135, 6], [0.0265, 0.0392, 0.0148, 5, 0.0006], [0.0248, 0.0404, 0.0160, 5, 0.0006], [0.0255, 0.0420, 0.0178, 5, 0.001], [0.0300, 0.0452, 0.0214, 4.6, 0.002], [0.0345, 0.0455, 0.0222, 4.4, 0.0022], [0.0385, 0.0382, 0.0186, 4.0, 0.003], [0.0600, 0.0348, 0.0188, 3.6, 0.012], [0.0960, 0.0352, 0.0196, 3.8, 0.014], [0.1300, 0.0436, 0.0200, 7, 0.012], [0.1960, 0.0448, 0.0200, 8, 0.012], [0.2090, 0.0425, 0.0185, 7, 0.007], [0.2135, 0.0350, 0.0135, 5, 0.003], [0.2140, 0.0250, 0.0090, 4]];
const LCD = { z: 0.1628, w: 0.0720, h: 0.0490 }, LW = 768, LH = 522;
// el dibujo de la pantalla: siete segmentos
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
function digito(x, X, Y, w, h, e, que) { const m = Y + h / 2, k = e / 2, g = 3.5, hor = (y, on) => { x.moveTo(X + k + g, y); x.lineTo(X + e + g, y - k); x.lineTo(X + w - e - g, y - k); x.lineTo(X + w - k - g, y); x.lineTo(X + w - e - g, y + k); x.lineTo(X + e + g, y + k); x.closePath(); void on; }, ver = (c, y0, y1) => { x.moveTo(c, y0 + g); x.lineTo(c + k, y0 + k + g); x.lineTo(c + k, y1 - k - g); x.lineTo(c, y1 - g); x.lineTo(c - k, y1 - k - g); x.lineTo(c - k, y0 + k + g); x.closePath(); };
  x.beginPath(); for (const s of que) s === 'a' ? hor(Y + k) : s === 'g' ? hor(m) : s === 'd' ? hor(Y + h - k) : s === 'f' ? ver(X + k, Y + k, m) : s === 'b' ? ver(X + w - k, Y + k, m) : s === 'e' ? ver(X + k, m, Y + h - k) : ver(X + w - k, m, Y + h - k); x.fill(); }
function pinta(x, txt, barra) {
  const on = txt !== null, tin = '#0b0f0c', g = x.createLinearGradient(0, 0, LW, LH); if (on) { g.addColorStop(0, '#dfe7cf'); g.addColorStop(1, '#cdd8bd'); } else { g.addColorStop(0, '#6f786c'); g.addColorStop(1, '#646d62'); } x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = g; x.fillRect(0, 0, LW, LH);
  // las cifras, grandes: tres y media como mucho, la última tras la coma
  const Y = 84, h = 330, w = 164, e = 44, paso = 190, X0 = 20, S = -0.075, cif = (on ? txt : '').replace(',', '').padStart(3, ' ').slice(-3), pinc = (a, f) => { x.save(); x.globalAlpha = a; x.fillStyle = tin; x.transform(1, 0, S, 1, 0, 0); f(); x.restore(); };
  pinc(on ? 0.045 : 0.05, () => { for (let i = 0; i < 3; i++) digito(x, X0 - S * Y + 22 + i * paso + (i === 2 ? 26 : 0), Y, w, h, e, 'abcdefg'); });
  if (on) pinc(1, () => { for (let i = 0; i < 3; i++) digito(x, X0 - S * Y + 22 + i * paso + (i === 2 ? 26 : 0), Y, w, h, e, SEG[cif[i]] ?? ''); x.beginPath(); const cx = X0 - S * Y + 22 + 2 * paso - 1; x.moveTo(cx - 19, Y + h - 40); x.lineTo(cx + 20, Y + h - 40); x.lineTo(cx + 20, Y + h - 6); x.lineTo(cx - 4, Y + h + 34); x.lineTo(cx - 22, Y + h + 34); x.lineTo(cx - 10, Y + h - 2); x.lineTo(cx - 19, Y + h - 2); x.closePath(); x.fill(); });
  x.fillStyle = tin; if (!on) return; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.font = '800 172px Inter, sans-serif'; x.fillText('A', 690, Y + h);
  x.lineWidth = 15; x.lineCap = 'round'; x.strokeStyle = tin; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24; x[i ? 'lineTo' : 'moveTo'](642 + 96 * a, 190 - 19 * Math.sin(a * TAU)); } x.stroke();
  // arriba: modo y pila · abajo: la barra (0 a 40 A)
  x.textAlign = 'left'; x.font = '800 50px Inter, sans-serif'; x.fillText('AC', 40, 62); x.font = '700 40px Inter, sans-serif'; x.fillText('AUTO', 146, 60); x.lineWidth = 7; x.lineCap = 'butt'; x.strokeRect(646, 26, 72, 36); x.fillRect(720, 36, 9, 16); for (let i = 0; i < 3; i++) x.fillRect(654 + i * 20, 34, 16, 20);
  const n = 32, bx = 40, bw = 688 / n; for (let i = 0; i < n; i++) { x.globalAlpha = i < barra ? 1 : 0.06; x.fillRect(bx + i * bw, 460, bw - 6, 28); } x.globalAlpha = 1; x.fillRect(bx, 494, 686, 6); for (let i = 0; i <= 4; i++) x.fillRect(bx + i * (686 - 6) / 4, 490, 6, 20);
}
function mordaza(lado) {
  // media mordaza (la de +X; la otra, espejada): de la raíz (φ = 0, hacia el cuerpo) a la punta (φ = 180°). Por dentro, el hueco redondo de 43 mm; por fuera, más cuadrada y con el pico delante
  const J = new Junta(), NF = 30, NS = 20, p = [], ix = [], ro = f => { const n = 2.7, c = Math.abs(Math.cos(f)), s = Math.abs(Math.sin(f)), pico = 0.0042 * Math.exp(-(((Math.PI - f) / 0.30) ** 2)); return MORD.ro * (c ** n + s ** n) ** (-1 / n) * mx(1, 0.965, s) + pico; };
  const fila = f => { const a = HUECO, b = ro(f), cr = (a + b) / 2, hr = (b - a) / 2, t = MORD.t * mx(1, 0.80, sm(2.3, Math.PI, f)); for (let i = 0; i < NS; i++) { const u = (i + 0.5) / NS * TAU, c = Math.cos(u), s = Math.sin(u), r = cr + hr * Math.sign(c) * Math.abs(c) ** 0.42, y = t * Math.sign(s) * Math.abs(s) ** 0.42; p.push(lado * Math.max(0.00012, r * Math.sin(f)), y, r * Math.cos(f)); } };
  for (let j = 0; j <= NF; j++) fila(Math.PI * j / NF); const cara2 = (a, b, c) => (lado > 0 ? ix.push(a, b, c) : ix.push(a, c, b)); for (let j = 0; j < NF; j++) for (let i = 0; i < NS; i++) { const a = j * NS + i, b = j * NS + (i + 1) % NS, c = a + NS, d = b + NS; cara2(a, b, c); cara2(b, d, c); }
  for (const j of [0, NF]) { const k = p.length / 3, m = V(0, 0, 0); for (let i = 0; i < NS; i++) m.add(V(p[(j * NS + i) * 3], p[(j * NS + i) * 3 + 1], p[(j * NS + i) * 3 + 2])); m.multiplyScalar(1 / NS); p.push(m.x, m.y, m.z); for (let i = 0; i < NS; i++) { const a = j * NS + i, b = j * NS + (i + 1) % NS; j ? cara2(k, a, b) : cara2(k, b, a); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); { g.computeVertexNormals(); const P0 = g.attributes.position, N = g.attributes.normal, i = 15 * NS + 0; if (N.getX(i) * lado * (Math.hypot(P0.getX(i), P0.getZ(i)) > 0.028 ? 1 : -1) < 0) { const q = g.index.array; for (let k = 0; k < q.length; k += 3) { const a = q[k]; q[k] = q[k + 1]; q[k + 1] = a; } } }
  g = mergeVertices(toCreasedNormals(g, 0.75), 1e-6); J.add(g, COL.gris, [0.50, 0, 0]);
  // el hierro que asoma en la boca (solo se ve abierta) y la marca de centrar el cable
  const zt = -(HUECO + ro(Math.PI)) / 2; J.add(new THREE.BoxGeometry(0.0006, 0.0100, 0.0070), COL.acero, [0.35, 0.9, 4], Mt(lado * 0.0002, 0, zt + 0.0005));
  { const S = new THREE.Shape(); S.moveTo(lado * 0.0010, 0.0252); S.lineTo(lado * 0.0010, 0.0312); S.lineTo(lado * 0.0044, 0.0312); S.closePath(); J.add(placa(S, 0.0004, 0), COL.blanco, [0.6, 0, 0], Mt(0, MORD.t * 0.80 - 0.00006, 0)); }
  J.add(new THREE.BoxGeometry(0.0052, 0.0004, 0.0011), COL.blanco, [0.6, 0, 0], Mt(lado * 0.0280, MORD.t - 0.00006, 0));
  const G = new THREE.Group(), o = J.malla(plastico()); G.position.set(lado * PIV[0], 0, PIV[1]); o.position.set(-lado * PIV[0], 0, -PIV[1]); G.add(o); return G;
}
export function makePinza(_T, _R, _B) {
  const G = new THREE.Group(); G.name = 'pinza'; const F = perfil(SEC), f = cara(F.slice(F.findIndex(q => q[1] >= 0.0419))), mat = plastico(), J = new Junta();
  J.add(loft(F, 52), COL.gris, [0.52, 0, 1]);
  // el marco de la pantalla, con el cristal hundido
  { const z = LCD.z, a = 0.0402, b = 0.0288, S = redondo(-a, a, -z - b, -z + b, 0.0065); S.holes.push(redondo(-LCD.w / 2, LCD.w / 2, -z - LCD.h / 2, -z + LCD.h / 2, 0.0022, new THREE.Path())); J.add(placa(S, 0.0044, 0.0009), COL.negro, [0.30, 0, 0], Mt(0, f(0, z) - 0.0028, 0)); }
  // tres botones de goma y la base de la rueda
  for (const [x, i] of [[-0.0225, 0], [0, 1], [0.0225, 2]]) { const y = f(x, 0.1247); J.add(RB(0.0150, 0.0040, 0.0072, 0.0018, 3), i === 1 ? COL.naranja : COL.boton, [0.68, 0, 0], Mt(x, y + 0.0004, 0.1247)); }
  const ZD = 0.0965, yD = f(0, ZD); J.add(torno([[0.0205, -0.001], [0.0205, 0.0006], [0.0198, 0.0011], [0.0172, 0.0011]], 40), COL.gris2, [0.6, 0, 0], Mt(0, yD, ZD));
  // tornillos y tapa de las pilas, detrás
  for (const [x, z] of [[-0.028, 0.145], [0.028, 0.145], [0, 0.2045]]) J.add(torno([[0, 0.0006], [0.0026, 0.0006], [0.0030, 0], [0.0030, -0.001]], 16), COL.acero, [0.35, 0.9, 4], Mt(x, -f(x, z), z, Math.PI)); J.add(RB(0.060, 0.0016, 0.046, 0.003, 2), COL.gris2, [0.6, 0, 0], Mt(0, -f(0, 0.17) - 0.0001, 0.172));
  G.add(J.malla(mat));
  // la rueda: gira de APAGADO a A~
  const JD = new Junta(); { const P = []; const n = 60; void P; const S = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 0.0166 + 0.0005 * Math.cos(a * 15); S[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } JD.add(placa(S, 0.0036, 0.0008), COL.gris2, [0.45, 0, 0]); JD.add(RB(0.0085, 0.0062, 0.0300, 0.0026, 3), COL.gris2, [0.45, 0, 0], Mt(0, 0.0052, 0)); JD.add(new THREE.BoxGeometry(0.0014, 0.0004, 0.0095), COL.blanco, [0.6, 0, 0], Mt(0, 0.0083, -0.0085)); }
  const rueda = JD.malla(mat); rueda.position.set(0, yD + 0.0008, ZD); G.add(rueda);
  // el gatillo, en el costado +X (el del pulgar de la derecha)
  const JG = new Junta(), PG = [0.0330, 0.0775]; { const S = new THREE.Shape(), Q = [[0.026, -0.0395], [0.0440, -0.0410], [0.0474, -0.0440], [0.0468, -0.0530], [0.0410, -0.0680], [0.0352, -0.0775], [0.026, -0.0775]]; Q.forEach((q, i) => (i ? S.lineTo(...q) : S.moveTo(...q))); S.closePath(); const g = placa(S, 0.0205, 0.0030, 4); JG.add(g, COL.gris2, [0.6, 0, 3], Mt(-PG[0], -0.01025, -PG[1])); }
  const gat = JG.malla(mat); gat.position.set(PG[0], 0, PG[1]); G.add(gat);
  const mo = [1, -1].map(s => { const g = mordaza(s); G.add(g); return g; });
  // lo impreso: las posiciones de la rueda, los botones y la categoría
  { const x0 = -0.0335, x1 = 0.0335, z0 = 0.042, z1 = 0.212, W = 560, HH = Math.round(W * (z1 - z0) / (x1 - x0)), c = document.createElement('canvas'), k = W / (x1 - x0), es = 400 / W; c.width = 400; c.height = Math.round(HH * es); const x = c.getContext('2d'); x.scale(es, es); const X = a => (a - x0) * k, Z = a => (a - z0) * k, B = '#dcdad2'; x.fillStyle = x.strokeStyle = B; x.textAlign = 'center'; x.textBaseline = 'middle';
    const D = [['OFF', -60], ['A~', 0], ['V~', 60], ['V=', 124], ['Ω', -124]]; for (const [t, a] of D) { const r = 0.0232, A = a * GR, px = X(r * Math.sin(A)), pz = Z(ZD - r * Math.cos(A)); x.lineWidth = 5; x.beginPath(); x.moveTo(X(0.0208 * Math.sin(A)), Z(ZD - 0.0208 * Math.cos(A))); x.lineTo(px, pz); x.stroke(); x.fillStyle = t === 'A~' ? '#e86a28' : B; x.font = `800 ${t === 'A~' ? 40 : 30}px Inter, sans-serif`; const r2 = a === 0 ? 0.0262 : 0.0265; x.fillText(t, cl(X(r2 * Math.sin(A)), 30, W - 30), Z(ZD - r2 * Math.cos(A))); }
    x.fillStyle = B; x.font = '700 21px Inter, sans-serif'; for (const [t, a] of [['HOLD', -0.0225], ['LUZ', 0], ['MAX', 0.0225]]) x.fillText(t, X(a), Z(0.1185));
    x.fillStyle = B; x.font = '800 30px Inter, sans-serif'; x.fillText('CAT III 600 V', X(0.004), Z(0.1965)); { const a = X(-0.0165), b = Z(0.1965); x.lineWidth = 4; x.beginPath(); x.moveTo(a, b - 17); x.lineTo(a + 19, b + 15); x.lineTo(a - 19, b + 15); x.closePath(); x.stroke(); x.font = '800 22px Inter, sans-serif'; x.fillText('!', a, b + 4); }
    // el aviso junto a la mordaza: los dedos, detrás de la barrera
    gasta(x, W, HH, 900, 3); const o = new THREE.Mesh(pegada(f, x0, x1, z0, z1, 14, 40), calca(c)); o.receiveShadow = true; o.renderOrder = 1; G.add(o); }
  // la pantalla: cristal mate; se vuelve a pintar solo si cambia lo que se lee
  const lc = document.createElement('canvas'); lc.width = LW; lc.height = LH; const lx = lc.getContext('2d'), lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 16; let clave = null;
  const lm = new THREE.MeshPhysicalMaterial({ map: lt, color: 0x9a9a9a, roughness: 0.6, specularIntensity: 0.25, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0, envMapIntensity: 0.5 }), yL = f(0, LCD.z) + 0.0005, lg = new THREE.PlaneGeometry(LCD.w + 0.001, LCD.h + 0.001).rotateX(-H), lo = new THREE.Mesh(lg, lm); lo.position.set(0, yL, LCD.z); lo.receiveShadow = true; lo.name = 'lcd'; G.add(lo);
  function pon({ abre = 0, amp = 0, encendida = 1 } = {}) {
    const a = cl(abre), e = cl(+encendida), si = e > 0.5; mo.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * GIRO * a; }); gat.rotation.y = 0.24 * a; rueda.rotation.y = 60 * GR * (1 - e);
    const q = si ? Math.min(99.9, Math.max(0, amp)).toFixed(1).replace('.', ',') : null, b = si ? Math.round(cl(amp / 40) * 32) : 0, k = q + '|' + b; if (k !== clave) { clave = k; pinta(lx, q, b); lt.needsUpdate = true; } lm.emissiveIntensity = si ? 0.42 : 0;
  }
  pon({ encendida: 0 });
  const mano = { medio: [0.0215, 0.046, 0.0385], d: 0.098, n: 0.0425, l: 0, tope: [1.25, 1.35, 0.9], pulgar: 0.45 }, AGARRE = { R: deAgarre('R', 0.0045, 0, 0.0800, mano), L: deAgarre('L', 0, 0, 0.0800, mano) };
  // EL PULGAR EN EL GATILLO. La yema va pegada a la chapa del gatillo y entra con él: dos posturas (cerrada y abierta) resueltas UNA vez por mano (CCD, con topes) y, entre medias, se mezclan
  const GAT = [0.0447, 0.0580, 0.0085], TPU = [1.5, 1.1, 1.1], yema = (a, sg) => { const x = GAT[0] + 0.0113 - PG[0], z = GAT[1] - PG[1], w = 0.24 * a; return V((PG[0] + x * Math.cos(w) + z * Math.sin(w)) * sg, GAT[2], PG[1] - x * Math.sin(w) + z * Math.cos(w)); };
  function pulgar(P, A) { const S = A.s, r = P.rest, Q = THREE.Quaternion, n = j => `finger1-${j}.${S}`, org = r[`wrist.${S}`].h.clone().add(A.pRel), TP = TPU, sale = [];
    for (const a of [0, 1]) { const meta = yema(a, S === 'R' ? 1 : -1).applyMatrix4(AGARRE[S].I).applyQuaternion(A.qRel).add(org), an = [1, 2, 3].map(j => (a ? sale[0].an : [0, A.ang[n(1)], A.ang[n(2)], A.ang[n(3)]].slice(1))[j - 1].clone());
      const cad = () => { const o = [], q = new Q(); let p = r[n(1)].h.clone(); for (let j = 1; j <= 3; j++) { q.multiply(an[j - 1]); o.push(p.clone()); p = p.clone().add((j < 3 ? r[n(j + 1)].h : r[n(3)].t).clone().sub(r[n(j)].h).applyQuaternion(q)); } o.push(p); return o; };
      for (let v = 0; v < 60; v++) for (let j = 3; j >= 1; j--) { const C = cad(), o = C[j - 1], u = C[3].clone().sub(o).normalize(), w = meta.clone().sub(o).normalize(), g = Math.min(0.2, u.angleTo(w)); if (g < 1e-4) continue; const e = V(0, 0, 0).crossVectors(u, w).normalize(), qp = new Q(); for (let i = 0; i < j - 1; i++) qp.multiply(an[i]); an[j - 1].multiply(new Q().setFromAxisAngle(e.applyQuaternion(qp.multiply(an[j - 1]).invert()), g)); const k = 2 * Math.acos(cl(Math.abs(an[j - 1].w), 0, 1)); if (k > TP[j - 1]) an[j - 1].slerp(new Q(), 1 - TP[j - 1] / k); }
      sale.push({ an, err: cad()[3].distanceTo(meta) }); } return sale; }
  // la capa de brazo para C.pon que sustituye a A.lleva: la misma, con el pulgar apretando el gatillo según abre (0–1: el mismo que se le da a pon) y los dedos que se cierran un poco más al hacer fuerza
  for (const S of ['R', 'L']) AGARRE[S].capa = (A, w, codo = null, { abre = 0, suelta = 0, hombro = [0, 0, 0] } = {}) => { const base = A.lleva(w.p, w.q, codo, { suelta: Math.max(suelta, 0.05 * (1 - cl(abre))), hombro }); return P => { const p = A._gatillo ||= pulgar(P, A); base(P, S); for (let j = 1; j <= 3; j++) { const b = P.bone[`finger1-${j}.${S}`].quaternion, q = p[0].an[j - 1].clone().slerp(p[1].an[j - 1], cl(abre)); b.copy(q.slerp(b, suelta)); } }; };
  return { G, pon, AGARRE, pantalla: { centro: V(0, yL, LCD.z), normal: V(0, 1, 0), ancho: LCD.w, alto: LCD.h }, HUECO, GAT, TPU, pulgar, POSTURA: POSTURA_PINZA, EN_CABLE: enCable(), enMano: A => { const M = llevada(AGARRE, A); if (G.parent) { G.parent.updateMatrixWorld(true); M.premultiply(G.parent.matrixWorld.clone().invert()); } M.decompose(G.position, G.quaternion, G.scale); return G; }, F, f };
}

// ================================================================== EL DETECTOR (comprobador de dos puntas): punta fina, escalera de luces, barrera, empuñadura de goma y el cable a tierra
const SECD = [[0.0165, 0.0036, 0.0036, 2], [0.0180, 0.0044, 0.0044, 2, 0.0008], [0.0300, 0.0052, 0.0052, 2, 0.004], [0.0410, 0.0098, 0.0085, 2.6, 0.006], [0.0500, 0.0205, 0.0128, 4.5, 0.006], [0.0570, 0.0225, 0.0138, 5, 0.004], [0.1080, 0.0225, 0.0140, 5, 0.004], [0.1130, 0.0270, 0.0180, 3.6, 0.002], [0.1200, 0.0272, 0.0182, 3.6, 0.002], [0.1255, 0.0198, 0.0138, 3.4, 0.003], [0.1600, 0.0188, 0.0146, 3.0, 0.02], [0.2100, 0.0200, 0.0146, 3.2, 0.012], [0.2300, 0.0165, 0.0125, 3.0, 0.006], [0.2350, 0.0070, 0.0065, 2, 0.002], [0.2520, 0.0050, 0.0050, 2]];
export function makeDetector(_T, _R, _B) {
  const G = new THREE.Group(), cu = new THREE.Group(); G.name = 'detector'; G.add(cu); const F = perfil(SECD), f = cara(F), mat = plastico(), J = new Junta(), LARGO = 0.252;
  J.add(loft(F, 40), COL.gris, [0.62, 0, 2]); J.add(torno([[0, 0], [0.0004, 0.0001], [0.0019, 0.0055], [0.0019, 0.0180]], 18).rotateX(H), COL.acero, [0.28, 1, 4]);
  for (let i = 0; i < 4; i++) J.add(torno([[0.0060, -0.0012], [0.0068, -0.0008], [0.0068, 0.0008], [0.0060, 0.0012]], 18).rotateX(H), COL.negro, [0.7, 0, 0], Mt(0, 0, 0.2375 + i * 0.0036));
  const V6 = ['12', '50', '120', '230', '400', '690'], ZL = i => 0.1015 - i * 0.0083, enc = 4;                                        // las luces: de la barrera hacia la punta; 230 V enciende las cuatro primeras
  cu.add(J.malla(mat));
  // el cajetín negro de las luces, un poco hundido en vista
  const { ledG, mL } = (() => { const L = []; for (let i = 0; i < 6; i++) { const g = RB(0.0170, 0.0030, 0.0056, 0.0012, 3).toNonIndexed(); g.translate(0.0065, f(0.0065, ZL(i)) + 0.0004, ZL(i)); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([i < enc ? 1 : 0, (g.attributes.position.getX(k) - 0.0065) / 0.0085, (g.attributes.position.getZ(k) - ZL(i)) / 0.0028], k * 3); g.setAttribute('aL', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); L.push(g); }
    const m = new THREE.MeshPhysicalMaterial({ color: 0x2a0705, roughness: 0.55, specularIntensity: 0.10, envMapIntensity: 0.5 }); m.userData.uH = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.uH = m.userData.uH; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uH;').replace('#include <opaque_fragment>', `{ float k = uH * step(0.5, vL.x), c = exp(-1.6 * (vL.y * vL.y + vL.z * vL.z)); outgoingLight = mix(outgoingLight, vec3(1.15, 0.006, 0.010) * (0.75 + 0.25 * c) + vec3(0.55, 0.16, 0.12) * pow(c, 6.0), k); }\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'detector_led'; return { ledG: mergeGeometries(L), mL: m }; })();
  const led = new THREE.Mesh(ledG, mL); led.receiveShadow = true; cu.add(led);
  { const x0 = -0.0195, x1 = 0.0195, z0 = 0.054, z1 = 0.110, k = 512 / (x1 - x0), c = document.createElement('canvas'); c.width = 512; c.height = Math.round((z1 - z0) * k); const x = c.getContext('2d'), X = a => (a - x0) * k, Z = a => (a - z0) * k; x.fillStyle = 'rgba(8,9,10,0.92)'; x.beginPath(); x.roundRect(X(-0.0185), Z(0.0555), 0.037 * k, 0.0535 * k, 26); x.fill(); x.fillStyle = '#e4e2da'; x.textAlign = 'right'; x.textBaseline = 'middle'; V6.forEach((t, i) => { x.font = '800 62px Inter, sans-serif'; x.fillText(t, X(-0.0035), Z(ZL(i)) + 3); }); gasta(x, 512, c.height, 260, 9);
    const o = new THREE.Mesh(pegada(f, x0, x1, z0, z1, 12, 10, 0.00025), calca(c, { roughness: 0.4 })); o.renderOrder = 1; o.receiveShadow = true; cu.add(o); }
  // el cable fino: sale de la culata, cuelga y llega al cocodrilo. Largo fijo; la comba sale de lo que sobra
  const NS = 72, NR = 7, rH = 0.0022, HILO = 1.25, tg = new THREE.BufferGeometry(), tp = new Float32Array((NS + 1) * NR * 3), tn = new Float32Array(tp.length), ix = []; for (let j = 0; j < NS; j++) for (let i = 0; i < NR; i++) { const a = j * NR + i, b = j * NR + (i + 1) % NR; ix.push(a, a + NR, b, b, a + NR, b + NR); } tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(tn, 3)); tg.setIndex(ix);
  const hilo = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.55 })); hilo.castShadow = hilo.receiveShadow = true; hilo.frustumCulled = false; G.add(hilo);
  // el cocodrilo: dos quijadas de chapa con su funda. Marco: la boca en el origen, el cable sale hacia +Z
  const JC = new Junta(); for (const s of [1, -1]) { const S = new THREE.Shape(); [[0, -0.0004], [0, 0.0016], [0.010, 0.0052], [0.030, 0.0066], [0.044, 0.0050], [0.044, 0.0024], [0.026, 0.0030], [0.010, 0.0012], [0.0085, 0.0002], [0.0070, 0.0011], [0.0055, 0], [0.0040, 0.0009], [0.0025, -0.0003]].forEach((q, i) => (i ? S.lineTo(...q) : S.moveTo(...q))); const g = placa(S, 0.0068, 0.0006, 1); JC.add(g, COL.acero, [0.38, 1, 4], new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-s, 0, 0), V(0, -s, 0)).setPosition(s * 0.0034, s * 0.0012, 0.0)); JC.add(RB(0.0105, 0.0052, 0.028, 0.0024, 2), COL.negro, [0.6, 0, 3], Mt(0, s * 0.0068, 0.033, s * 0.08)); }
  JC.add(new THREE.CylinderGeometry(0.0030, 0.0040, 0.020, 12).rotateX(H), COL.negro, [0.65, 0, 0], Mt(0, 0, 0.052)); JC.add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0095, 12).rotateZ(H), COL.acero, [0.35, 1, 4], Mt(0, 0, 0.024));
  const coco = JC.malla(mat); G.add(coco);
  function cable(M, ti) {
    const a = V(0, 0, LARGO - 0.004).applyMatrix4(M), da = V(0, 0, 1).transformDirection(M), e = V(...(ti.eje.isVector3 ? ti.eje.toArray() : ti.eje)).normalize(), b0 = V(...(ti.p.isVector3 ? ti.p.toArray() : ti.p)), b = b0.clone().addScaledVector(e, 0.060);
    coco.position.copy(b0); coco.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(b0.clone().add(e), b0, Math.abs(e.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0)));
    const L = a.distanceTo(b), com = Math.sqrt(Math.max(0.0004, 0.375 * L * Math.max(0.01, HILO - L))), k1 = Math.min(0.42, com * 1.33), s1 = Math.min(0.16, 0.35 * L), p1 = a.clone().addScaledVector(da, s1).add(V(0, -k1, 0)), p2 = b.clone().addScaledVector(e, s1).add(V(0, -k1, 0)); const C = new THREE.CubicBezierCurve3(a, p1, p2, b), P = V(0, 0, 0), T = V(0, 0, 0), N = V(0, 0, 0), Bi = V(0, 0, 0), S = ti.suelo ?? 0.004;
    for (let j = 0; j <= NS; j++) { C.getPoint(j / NS, P); C.getTangent(j / NS, T); P.y = Math.max(P.y, S); N.set(0.31, 0.12, 0.94); N.addScaledVector(T, -N.dot(T)).normalize(); Bi.crossVectors(T, N); for (let i = 0; i < NR; i++) { const an = i / NR * TAU, c = Math.cos(an), s = Math.sin(an), o = (j * NR + i) * 3, nx = N.x * c + Bi.x * s, ny = N.y * c + Bi.y * s, nz = N.z * c + Bi.z * s; tn[o] = nx; tn[o + 1] = ny; tn[o + 2] = nz; tp[o] = P.x + rH * nx; tp[o + 1] = P.y + rH * ny; tp[o + 2] = P.z + rH * nz; } } tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true;
  }
  const ID = new THREE.Matrix4(); function pon({ hay = 0, M = null, tierra = null } = {}) { mL.userData.uH.value = cl(+hay); (M || ID).decompose(cu.position, cu.quaternion, cu.scale); hilo.visible = coco.visible = !!tierra; if (tierra) cable(M || ID, tierra); }
  pon(); const mano = { medio: [0.0150, 0.046, 0.0200], d: 0.092, n: 0.0350, l: 0, tope: [1.25, 1.45, 1.0], pulgar: 0.5 }, AGARRE = { R: deAgarre('R', 0, 0, 0.172, mano), L: deAgarre('L', 0, 0, 0.172, mano) };
  return { G, cuerpo: cu, pon, AGARRE, LARGO, enMano: A => llevada(AGARRE, A), f };
}
