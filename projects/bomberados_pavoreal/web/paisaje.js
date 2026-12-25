// EL PAISAJE de «¿Un pavo real?»: pinar mediterráneo (vivo → quemado), carretera con bionda, matorral seco detrás de la gasolinera, prado de los
// lados, montes con bruma y cielo de verano. Medidas en sitios.js; aquí no hay ni fuego ni humo (fuego.js), solo cómo queda el sitio.
//   const P = await makePaisaje(THREE, R, { scene, E, renderer, S, T, cam, M })  →  { G, set(t, cam), quemar(x, z, t, alt), U }
//     set(t, cam)          pone el instante: función pura de t (lo que se mece, con S.reloj; lo que se quema, con S.quemado y S.TB.f2)
//     quemar(x, z, t, alt) 0–1: lo quemado en un punto del suelo (pinar o matorral); alt 0–1: a qué altura del pino (abajo se quema antes)
//     U                    uniformes comunes (viento, quemado, luz), por si otro módulo quiere la misma bruma
// Todo lleva la luz de la escena (sol y cielo de E) calculada aquí, sin mapa de sombras: las sombras de pinos y matas van horneadas en el suelo.
// Pinos: las primeras filas y los sueltos, de verdad (tronco, ramas y racimos de acículas); los de atrás, los mismos horneados a textura al empezar.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PINOS, CARRETERA as CA, EXPLANADA as EX, MATORRAL as MA, FUEGO2 as F2, hT } from './sitios.js';
import { ROT } from './luz.js';

const PH = new URL('../../../bomberados/plantillas/realismo/cache/ph/', import.meta.url).href, TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => 0.5 * n2(x, y) + 0.3 * n2(x * 2.03 + 7.1, y * 2.03) + 0.2 * n2(x * 4.1 - 3.3, y * 4.1);
const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const imagen = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no carga ' + u)); i.src = u; });

// ------------------------------------------------------------------ altura de todo lo que se ve: hT, cosida a la carretera (y = 0) y, más allá del pinar, los montes
const alto = (x, z) => { const y = hT(x, z) * sm(0, 2.2, Math.max(z - CA.z1, CA.z0 - 0.35 - z)), d = -74 - z; if (d <= 0) return y; const k = sm(0, 60, d); return y + k * (10 * (fb(x * 0.012 + 5, z * 0.012) - 0.42) + 9 * sm(0, 1, d / 150) * (0.6 + 0.9 * fb(x * 0.006 + 2.2, 7.7)) - 0.075 * Math.max(0, d - 60)); };

// ------------------------------------------------------------------ GLSL común: luz, quemado, humo entre los pinos y bruma
const COM = `
uniform vec3 uAmb[6], uSolD, uSolC, uBruma; uniform float uT, uR, uQ, uB, uF, uT2, uHorno; uniform sampler2D tN;
vec3 amb(vec3 n) { vec3 s = n * n; return s.x * (n.x > 0.0 ? uAmb[0] : uAmb[1]) + s.y * (n.y > 0.0 ? uAmb[2] : uAmb[3]) + s.z * (n.z > 0.0 ? uAmb[4] : uAmb[5]); }
// lo quemado del pinar en un punto (alt 0–1: altura en el pino; s: azar del pino) y del matorral
float qPinar(vec2 p, float alt, float s) { float th = 0.42 * alt + 0.36 * texture2D(tN, p * 0.017).r + 0.22 * s; float k = clamp((uQ * 1.34 - th) / 0.34, 0.0, 1.0); return k * k * (3.0 - 2.0 * k); }
float qMata(vec2 p, float alt) { float n = texture2D(tN, p * 0.09).r, dx = p.x + 3.2, d = clamp(abs(dx) / (dx < 0.0 ? ${(-3.2 - F2.x0).toFixed(1)} : ${(F2.x1 + 3.2).toFixed(1)}), 0.0, 1.0);
  float lle = 0.9 * (1.0 - pow(1.0 - d, 0.3333)) + 0.10 * abs(p.y - 32.2) + 0.5 * n + 3.2 * alt * (0.5 + n), zona = smoothstep(${(F2.x0 - 0.8).toFixed(1)}, ${(F2.x0 + 0.8).toFixed(1)}, p.x + 2.0 * (n - 0.5)) * smoothstep(${(F2.x1 + 0.8).toFixed(1)}, ${(F2.x1 - 0.8).toFixed(1)}, p.x + 2.0 * (n - 0.5)) * smoothstep(${(F2.z0 - 0.7).toFixed(1)}, ${(F2.z0 + 0.1).toFixed(1)}, p.y + 0.8 * (n - 0.5)) * smoothstep(${(F2.z1 + 1.0).toFixed(1)}, ${(F2.z1 - 0.6).toFixed(1)}, p.y + 2.0 * (n - 0.5));
  return zona * smoothstep(0.0, 1.5, uT2 - lle); }
vec3 fuegoLuz(vec3 w, vec3 n) {                                   // el resplandor de las llamas del pinar, desde abajo y desde dentro
  float f = 0.7 + 0.6 * textureLod(tN, vec2(w.x * 0.02 + uR * 0.05, uR * 0.21), 0.0).b, m = smoothstep(0.30, 0.75, textureLod(tN, w.xz * 0.043 + vec2(0.0, uR * 0.01), 0.0).g), d = smoothstep(-6.0, -15.0, w.z) * exp(-max(0.0, w.y - 1.0) / 4.6);
  return vec3(1.0, 0.33, 0.065) * (uF * f * d * (0.25 + 0.95 * m) * (0.35 + 0.65 * max(0.0, -n.y * 0.8 + 0.35)) * 1.7); }
// el aire entre la cámara y un punto: xyz, la luz que añade; w, lo que deja pasar. Bruma del campo + humo dentro del pinar (pardo con fuego, blanquecino después)
vec4 aire(vec3 w) {
  if (uHorno > 0.5) return vec4(0.0, 0.0, 0.0, 1.0);
  float d = distance(w, cameraPosition), k = 1.0 - exp(-max(0.0, d - 30.0) / 900.0); vec4 r = vec4(uBruma * k, 1.0 - k);
  float prof = max(0.0, -14.0 - w.z) * d / max(4.0, cameraPosition.z - w.z), n = textureLod(tN, vec2(w.x * 0.009 + uR * 0.004, w.y * 0.022 - uR * 0.02), 0.0).r, le = 1.0 - smoothstep(80.0, 190.0, -w.z);
  k = (1.0 - exp(-prof / 36.0)) * uF * (0.5 + 0.55 * n) * le; r = vec4(mix(r.rgb, mix(vec3(0.245, 0.112, 0.046), vec3(0.105, 0.092, 0.084), smoothstep(0.0, 7.0, w.y - 0.05 * prof)), k), r.a * (1.0 - k));
  k = (1.0 - exp(-prof / 90.0)) * uQ * (0.35 + 0.8 * n) * le * 0.6; return vec4(mix(r.rgb, vec3(0.40, 0.42, 0.44), k), r.a * (1.0 - k)); }
`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export async function makePaisaje(THREE, R, { scene, E, renderer, S, T, cam }) {
  const G = new THREE.Group(); G.name = 'paisaje'; scene.add(G);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), t0 = performance.now(), LOG = []; const marca = s => LOG.push(s + ' ' + Math.round(performance.now() - t0));

  // ---------------------------------------------------------------- la luz de la escena, resumida: cielo en seis direcciones + sol
  const amb6 = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  { const { data, width: W, height: H } = E.hdr.image, c = Math.cos(ROT), s = Math.sin(ROT), p = 8;
    for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (TAU / W * p) * (Math.PI / H * p) * Math.cos(th); for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * TAU, a = Math.cos(th) * Math.cos(ph), b = Math.cos(th) * Math.sin(ph), i = (y * W + x) * 4, d = [a * c + b * s, Math.sin(th), -a * s + b * c];
      for (let k = 0; k < 6; k++) { const w = Math.max(0, d[k >> 1] * (k & 1 ? -1 : 1)) * dO / Math.PI; if (w) { amb6[k].x += data[i] * w; amb6[k].y += data[i + 1] * w; amb6[k].z += data[i + 2] * w; } } } }
    const I = scene.environmentIntensity ?? 0.62; amb6.forEach(v => v.multiplyScalar(I)); }
  const sc = E.sol.color, U = { uAmb: { value: amb6 }, uSolD: { value: E.dir.clone().normalize() }, uSolC: { value: V(sc.r, sc.g, sc.b).multiplyScalar(E.sol.intensity / Math.PI) }, uBruma: { value: V(0.66, 0.76, 0.88) },
    uT: { value: 0 }, uR: { value: 0 }, uQ: { value: 0 }, uB: { value: 0 }, uF: { value: 1 }, uT2: { value: -9 }, uHorno: { value: 0 }, uCopa: { value: 0 }, tN: { value: null } };
  const SOL = U.uSolD.value, sombraX = -SOL.x / SOL.y, sombraZ = -SOL.z / SOL.y;                       // hacia dónde y cuánto cae la sombra por metro de alto
  { const N = 256, a = new Uint8Array(N * N * 4), rep = (x, y, f, o) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), h = (p, r) => h2(((p % f) + f) % f + o * 17.3, ((r % f) + f) % f + o * 5.1); return mx(mx(h(i, j), h(i + 1, j), s), mx(h(i, j + 1), h(i + 1, j + 1), s), q); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const f = (b, o) => { let s = 0, k = 0.52; for (let q = 0; q < 5; q++) { const F = b << q; s += k * rep(x / N * F, y / N * F, F, o + q); k *= 0.5; } return cl((s - 0.5) * 1.75 + 0.5) * 255; }, i = (y * N + x) * 4; a[i] = f(4, 1); a[i + 1] = f(8, 11); a[i + 2] = f(16, 23); a[i + 3] = h2(x * 1.7, y * 3.1) * 255; }
    const t = new THREE.DataTexture(a, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tN.value = t; }
  marca('luz');

  // ---------------------------------------------------------------- texturas de plantas
  const [td, ta, cielo] = await Promise.all(['extra/pine_tree_01_twig_diff_2k.jpg', 'extra/pine_tree_01_twig_alpha_2k.jpg', 'hdri/kloofendal_48d_partly_cloudy_tonemapped.jpg'].map(n => imagen(PH + n)));
  const recorte = (d, a, x0, y0, w, h) => { const c1 = lienzo(w, h), A = c1.getContext('2d', { willReadFrequently: true }), c2 = lienzo(w, h), B = c2.getContext('2d', { willReadFrequently: true }); A.drawImage(d, x0, y0, w, h, 0, 0, w, h); B.drawImage(a, x0, y0, w, h, 0, 0, w, h);
    const D = A.getImageData(0, 0, w, h), P = B.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) D.data[i * 4 + 3] = P[i * 4]; A.putImageData(D, 0, 0); return c1; };
  const rellena = (x, w, h) => { const D = x.getImageData(0, 0, w, h), d = D.data; let s = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = s[0] / n; d[i + 1] = s[1] / n; d[i + 2] = s[2] / n; } x.putImageData(D, 0, 0); };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // atlas del pino, 2 × 2 fichas de 512: abanico, ramo, roseta (visto de punta) y ramillas peladas (lo que queda al quemarse)
  const tPino = (() => {
    const b = recorte(td, ta, 40, 120, 440, 810), a = recorte(td, ta, 1320, 680, 620, 380), P = lienzo(1024), x = P.getContext('2d', { willReadFrequently: true });
    const ram = (cx, cy, an, l, k, br) => { x.save(); x.translate(cx, cy); x.rotate(an); x.filter = `brightness(${br})`; if (k) { x.scale(l / 600, l / 600); x.rotate(-Math.PI / 2); x.drawImage(a, -20, -260); } else { x.scale(l / 780, l / 780); x.drawImage(b, -230, -790); } x.restore(); };
    // cada ficha (≈ 1,2 m) lleva unos 60 brotes de 25–35 cm sobre ramillas que salen de su base: detrás oscuros, delante claros
    const brotes = (ox, oy, sem, ejes) => { const L = []; ejes.forEach(([a, l], e) => { const n = Math.round(l / 26); for (let i = 0; i < n; i++) { const u = mx(0.22, 1, (i + 0.5) / n), r = k => h1(sem * 71 + e * 13.7 + i * 3.3 + k), s = i % 2 ? 1 : -1; L.push([ox + Math.sin(a) * l * u, oy - Math.cos(a) * l * u, a + s * mx(0.25, 1.15, r(1)) * (1 - 0.6 * u), mx(88, 150, r(2)), r(3) < 0.25 ? 0 : 1, r(4) + 0.35 * u]); } L.push([ox + Math.sin(a) * l, oy - Math.cos(a) * l, a, 105, 1, 1.4]); }); L.sort((p, q) => p[5] - q[5]).forEach((p, i, T) => ram(p[0], p[1], p[2], p[3], p[4], mx(0.42, 1.28, Math.pow(i / T.length, 0.9)))); };
    brotes(256, 500, 1, [[-1.15, 215], [-0.75, 300], [-0.38, 365], [-0.05, 395], [0.3, 380], [0.68, 310], [1.1, 225], [-0.55, 200], [0.12, 220], [0.5, 190]]);
    brotes(768, 500, 2, [[-0.08, 400], [-0.5, 290], [0.42, 320], [-0.95, 200], [0.9, 215], [0.15, 250], [-0.28, 210]]);
    brotes(256, 768, 3, Array.from({ length: 13 }, (_, i) => [i * 2.399, mx(95, 185, h1(i * 3.9))]));
    rellena(x, 1024, 1024);
    const y = P.getContext('2d'), rama = (px, py, an, l, w, n) => { if (l < 14 || n > 6) return; const cv = (h1(px + py * 1.7 + n) - 0.5) * 0.5, qx = px + Math.cos(an) * l, qy = py + Math.sin(an) * l; y.strokeStyle = 'rgba(46,38,32,1)'; y.lineWidth = Math.max(1.7, w); y.lineCap = 'round'; y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(px + Math.cos(an + cv) * l * 0.5, py + Math.sin(an + cv) * l * 0.5, qx, qy); y.stroke();
      const k = 2 + (h1(qx * 0.7 + n) > 0.45 ? 1 : 0); for (let i = 0; i < k; i++) rama(px + (qx - px) * mx(0.55, 1, (i + 1) / k), py + (qy - py) * mx(0.55, 1, (i + 1) / k), an + (i - (k - 1) / 2) * 0.62 + (h1(qx + i * 3.3 + qy) - 0.5) * 0.7, l * mx(0.55, 0.82, h1(qy * 1.3 + i)), w * 0.66, n + 1); };
    y.save(); y.beginPath(); y.rect(520, 520, 496, 496); y.clip(); rama(768, 1012, -Math.PI / 2 - 0.2, 120, 6, 0); rama(768, 1012, -Math.PI / 2 + 0.6, 92, 4.5, 1); y.restore();
    return tex(P);
  })();
  marca('plantas');

  // ---------------------------------------------------------------- geometría de fichas (racimos de acículas, matas, hierba) y de ramas
  // aD = (ficha del atlas, luz que le llega 0–1, altura 0–1 en la planta, azar)
  const nueva = () => ({ p: [], n: [], u: [], d: [], i: [] });
  const geo = B => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(B.d, 4)); g.setIndex(B.i); return g; };
  const ficha = (B, base, up, side, w, h, k, nor, ao, alt, az) => { const q = B.p.length / 3; for (let j = 0; j < 4; j++) { const s = j === 0 || j === 3 ? -0.5 : 0.5, v = j < 2 ? 0 : 1, x = base.x + side.x * w * s + up.x * h * v, y = base.y + side.y * w * s + up.y * h * v, z = base.z + side.z * w * s + up.z * h * v, N = nor(x, y, z); B.p.push(x, y, z); B.n.push(N.x, N.y, N.z); B.u.push(s + 0.5, v); B.d.push(k, ao(x, y, z), alt(y), az); } B.i.push(q, q + 1, q + 2, q, q + 2, q + 3); };
  const tubo = (B, P, rad, lados, H, uy = 1.1) => { const q = B.p.length / 3; let L = 0; for (let i = 0; i < P.length; i++) { const d = (i < P.length - 1 ? P[i + 1].clone().sub(P[i]) : P[i].clone().sub(P[i - 1])).normalize(), a = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), e1 = a.cross(d).normalize(), e2 = d.clone().cross(e1); if (i) L += P[i].distanceTo(P[i - 1]);
      for (let s = 0; s <= lados; s++) { const th = s / lados * TAU, n = e1.clone().multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th)); B.p.push(P[i].x + n.x * rad[i], P[i].y + n.y * rad[i], P[i].z + n.z * rad[i]); B.n.push(n.x, n.y, n.z); B.u.push(s / lados * Math.max(1, Math.round(rad[0] * 9)), L / uy); B.d.push(rad[i] < 0.05 ? 1 : 0, 1, cl(P[i].y / H), 0); } }
    for (let i = 0; i < P.length - 1; i++) for (let s = 0; s < lados; s++) { const a = q + i * (lados + 1) + s, b = a + lados + 1; B.i.push(a, a + 1, b, a + 1, b + 1, b); } };
  // un racimo: fichas que salen de su centro (silueta) y rosetas de cara hacia fuera (relleno). cen/rc: centro y radio de la copa
  const racimo = (B, c, r, cen, rc, sem, alt, tono) => {
    const nr = 5, nt = 4, luz = (x, y, z) => cl(0.34 + 0.66 * Math.pow(Math.hypot(x - cen.x, (y - cen.y) * 0.8, z - cen.z) / rc, 1.3), 0.3, 1.05) * mx(0.78, 1, cl((y - c.y) / r * 0.5 + 0.6));
    const nor = (x, y, z) => V((x - c.x) / r + 0.8 * (x - cen.x) / rc, (y - c.y) / r + 0.7 * (y - cen.y) / rc + 0.5, (z - c.z) / r + 0.8 * (z - cen.z) / rc).normalize();
    { const d = V((c.x - cen.x) / rc, (c.y - cen.y) / rc + 0.35, (c.z - cen.z) / rc).normalize(), s = V(0, 1, 0).cross(d).normalize().applyAxisAngle(d, (h1(sem * 1.3) - 0.5) * 2); for (const q of [0, 1]) { const e = d.clone().applyAxisAngle(s, (q ? 0.55 : -0.35)).normalize(); ficha(B, c.clone().addScaledVector(e, 0.35 * r), e, s, 0.95 * r, 1.25 * r, 1, nor, luz, alt, tono); } }
    for (let i = 0; i < nr + nt; i++) { const f = h1(sem + i * 3.7), az = i * 2.399 + sem * 5.1 + f, e = i < nr ? mx(-0.35, 1.15, h1(sem * 1.9 + i)) : mx(-0.5, 1.4, h1(sem * 2.7 + i)), d = V(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e));
      if (i < nr) { const s = V(0, 1, 0).cross(d).normalize().applyAxisAngle(d, (h1(sem + i * 1.3) - 0.5) * 2.6); ficha(B, c.clone().addScaledVector(d, -0.35 * r), d, s, 1.75 * r, 1.75 * r, i % 2, nor, luz, alt, tono); }
      else { const s = V(0, 1, 0).cross(d).normalize().applyAxisAngle(d, f * 6), u = d.clone().cross(s), k = 1.9 * r; ficha(B, c.clone().addScaledVector(d, 0.42 * r).addScaledVector(u, -k / 2), u, s, k, k, 2, nor, luz, alt, tono); } }
  };
  // UN PINO de 11,5 m y copa de 2,55 m: primero las ramas, y en sus puntas los racimos. parasol: piñonero (copa plana arriba); si no, carrasco
  const HP = 11.5, RP = 2.55;
  const pino = (sem, parasol) => {
    const r = k => h1(sem * 97.3 + k * 1.37), W = nueva(), L = nueva(), masas = [], ramas = [], hc = HP * (parasol ? 0.6 : mx(0.36, 0.46, r(1)));
    const ix = (r(2) - 0.5) * 1.5, iz = (r(3) - 0.5) * 1.5, o1 = r(4) * TAU, o2 = r(5) * TAU, eje = y => { const u = Math.max(0, y) / HP; return V(ix * u * u + 0.2 * (Math.sin(u * 5.4 + o1) - Math.sin(o1)) * u, y, iz * u * u + 0.2 * (Math.sin(u * 4.6 + o2) - Math.sin(o2)) * u); };
    const rt = y => (0.185 * (1 - 0.8 * cl(y / HP)) + 0.07 * Math.exp(-Math.max(0, y) / 0.3)), alt = y => cl(y / HP);
    { const P = [], ra = []; for (const y of [-0.4, 0.05, 0.3, 0.9, 2, 3.4, 4.9, 6.3, 7.7, 9, 10.1, 11]) { P.push(eje(y).setY(y)); ra.push(rt(y)); } tubo(W, P, ra, 8, HP); ramas.push([P, ra]); }
    const cen = eje(parasol ? HP * 0.8 : mx(hc, HP, 0.5)), rc = parasol ? 3.4 : 3.6; let s = sem * 31;
    const mata = (c, k) => { masas.push([c, k]); racimo(L, c, k, cen, rc, s += 1.7, alt, h1(s * 1.1)); };
    const nP = parasol ? 12 : 17;
    for (let i = 0; i < nP; i++) {
      const u = (i + 0.4) / nP, az = i * 2.399 + (r(i + 10) - 0.5) * 1.0, per = parasol ? 1.12 * Math.sqrt(u) : (0.55 + 0.52 * Math.sin(Math.PI * cl(u * 0.9 + 0.14))) * (1 - 0.5 * u ** 4), Rm = RP * per * mx(0.6, 1.08, r(i + 40));
      const y = parasol ? HP - 0.55 - 1.7 * u * u + (r(i + 70) - 0.5) * 0.5 : hc + (HP - hc - 0.6) * u + (r(i + 70) - 0.5) * 0.5, yb = Math.max(1.6, y - Rm * mx(0.35, 0.8, r(i + 90)) - (parasol ? 1.3 : 0.1)), A = eje(yb), C = eje(y).add(V(Math.cos(az) * Rm * 0.82, 0, Math.sin(az) * Rm * 0.82)), D = A.clone().lerp(C, 0.5); D.y = mx(yb, y, parasol ? 0.6 : 0.34); D.x += (r(i + 111) - 0.5) * 0.3; D.z += (r(i + 131) - 0.5) * 0.3;
      const r0 = 0.03 + 0.017 * Rm + (parasol ? 0.02 : 0); tubo(W, [A, D, C], [r0, r0 * 0.7, r0 * 0.36], 5, HP, 0.6); ramas.push([[A, D, C], [r0, r0 * 0.7, r0 * 0.36]]);
      mata(C.clone(), mx(0.5, 0.74, r(i + 150)));
      const ns = parasol ? 4 : 3; for (let j = 0; j < ns; j++) { const f = mx(0.35, 0.95, (j + 0.3) / ns), B0 = f < 0.5 ? A.clone().lerp(D, f * 2) : D.clone().lerp(C, f * 2 - 1), a2 = az + (j % 2 ? 1 : -1) * mx(0.5, 1.25, r(i * 7 + j + 200)), l = mx(0.55, 1.25, r(i * 5 + j + 300)) * (parasol ? 0.9 : 1), e2 = mx(0.05, 0.75, r(i * 3 + j + 400)) * (parasol ? 0.7 : 1), Q = B0.clone().add(V(Math.cos(a2) * Math.cos(e2) * l, Math.sin(e2) * l, Math.sin(a2) * Math.cos(e2) * l));
        tubo(W, [B0, Q], [r0 * 0.4, r0 * 0.18], 3, HP, 0.5); ramas.push([[B0, Q], [r0 * 0.4, r0 * 0.18]]); mata(Q, mx(0.42, 0.66, r(i * 11 + j + 500))); }
    }
    if (!parasol) for (let i = 0; i < 4; i++) mata(eje(HP - 0.25 - 0.3 * i).add(V((r(i + 600) - 0.5) * 0.9, 0, (r(i + 610) - 0.5) * 0.9)), 0.52);
    for (let i = 0; i < 6; i++) { const y = mx(2.4, hc + 0.3, r(i + 700)), az = r(i + 710) * TAU, l = mx(0.25, 0.95, r(i + 720) ** 1.6), A = eje(y), D = A.clone().add(V(Math.cos(az) * l * 0.55, l * mx(0.10, 0.45, r(i + 730)), Math.sin(az) * l * 0.55)), C = D.clone().add(V(Math.cos(az + 0.5) * l * 0.5, l * mx(-0.45, 0.1, r(i + 740)), Math.sin(az + 0.5) * l * 0.5)); tubo(W, [A, D, C], [0.022, 0.014, 0.005], 3, HP, 0.5); ramas.push([[A, D, C], [0.022, 0.014, 0.005]]); }   // ramas bajas, secas
    return { madera: geo(W), hojas: geo(L), masas, ramas };
  };
  const VAR = [pino(1, 0), pino(2, 0), pino(3, 1), pino(4, 0)]; marca('pinos');

  // ---------------------------------------------------------------- materiales de planta
  // La luz se calcula en los vértices (las fichas son pequeñas): en cada píxel solo queda leer el atlas. vL: luz · vA: aire · vQ: quemado
  const INST = 'attribute vec4 aD, iA; attribute vec3 iC; uniform float uCopa;';
  const matHoja = (map, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, tH: { value: map } }, side: THREE.DoubleSide, alphaToCoverage: !o.horno, defines: o.mata ? { MATA: 1 } : {},
    vertexShader: `${INST} ${COM} varying vec2 vU, vU3; varying vec3 vL; varying vec4 vA, vK; varying float vQ;
void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 N = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  float fl = aD.z * aD.z; vec2 v2 = vec2(-0.42, 0.9);
#ifdef MATA
  fl = position.y * position.y * 1.3; float on = sin(dot(w.xz, v2) * 0.9 - uR * 2.3 + 2.0 * iA.x) + 0.5 * sin(dot(w.xz, v2) * 2.3 - uR * 4.1 + iA.x * 9.0 + position.x * 3.0); w.xz += v2 * (on * 0.055 + 0.03) * fl;
  vQ = qMata(w.xz, clamp(position.y / 1.1, 0.0, 1.0)); w.y -= vQ * vQ * position.y * 0.38 * instanceMatrix[1][1];
#else
  w.xz += v2 * fl * (0.10 * sin(uR * 1.3 + w.x * 0.22 + iA.x * 6.0) + 0.035 * sin(uR * 3.7 + position.x * 2.1 + position.y * 1.7 + iA.x * 9.0));
  vQ = max(qPinar(w.xz, aD.z, iA.y), iA.w * clamp(uCopa * 1.6 - 0.6 * (1.0 - aD.z), 0.0, 1.0));
#endif
  vec2 q = 0.004 + 0.492 * uv; vU = q + vec2(mod(aD.x, 2.0) * 0.5, aD.x < 1.5 ? 0.5 : 0.0); vU3 = q + vec2(0.5, 0.0);
  float zp = smoothstep(-8.0, -13.0, w.z), so = mix(1.0, mix(0.30, 0.86, aD.z * aD.z), uF * zp), dl = max(0.0, (dot(N, uSolD) + 0.28) / 1.28);
  vL = iC * mix(0.8, 1.2, aD.w) * (amb(N) * aD.y * mix(1.0, 0.7, uF * zp) + uSolC * dl * dl * 1.05 * so * smoothstep(0.30, 0.95, aD.y));
#ifndef MATA
  if (w.z < -9.0 && uHorno < 0.5) vL *= mix(vec3(1.0), vec3(1.05, 0.66, 0.40), smoothstep(0.62, 0.30, aD.z + 0.3 * (iA.x - 0.5)) * smoothstep(0.35, 0.65, aD.w + 0.25) * 0.8);
#endif
  if (uHorno < 0.5 && uF > 0.001) vL += fuegoLuz(w.xyz, N) * 1.05 * (1.2 - 0.5 * aD.y);
  vK = vec4(aD.y, aD.w, step(fract(aD.w * 7.31 + aD.x * 0.37), 0.20), 0.0); vA = aire(w.xyz); gl_Position = projectionMatrix * viewMatrix * w;
#ifndef MATA
  if (uHorno < 0.5 && uQ > 0.9999 && vK.z < 0.5 && vQ > 0.999) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);                       // quemada del todo y sin ramilla: no se ve, no se pinta
#endif
}`,
    fragmentShader: `uniform sampler2D tH, tN; uniform float uHorno, uB; varying vec2 vU, vU3; varying vec3 vL; varying vec4 vA, vK; varying float vQ;
void main() { vec2 tx = vU * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx)))));
  if (vQ > 0.9995 && uHorno < 0.5) { float a = min(1.0, texture2D(tH, vU3).a * (1.0 + lod * 0.25) * 1.25) * vK.z; if (a < 0.05) discard; gl_FragColor = vec4(vec3(0.017, 0.016, 0.015) * vL * vA.a + vA.rgb, a); ${FIN} gl_FragColor.a = a; return; }
  vec4 h = texture2D(tH, vU); vec3 al = h.rgb, c = vec3(0.0); float a = h.a * (1.0 + lod * 0.30), pel = 0.0;
  if (vQ > 0.004) { float n = texture2D(tN, vU * 2.3 + vK.y).b, tw = texture2D(tH, vU3).a * (1.0 + lod * 0.25) * vK.z * smoothstep(0.0, 0.1, vQ); a = clamp((a * smoothstep(0.0, 0.5, clamp((1.0 - vQ) * 1.35 - n * 0.35, 0.0, 1.0)) - 0.5) / max(fwidth(h.a), 0.03) + 0.5, 0.0, 1.0); pel = step(a, tw); a = max(a, tw * 1.25);
    al = mix(al, al * vec3(0.78, 0.46, 0.30), smoothstep(0.02, 0.3, vQ)); al = mix(al, vec3(0.017, 0.016, 0.015), max(pel, smoothstep(0.2, 0.6, vQ))); c = vec3(0.9, 0.17, 0.02) * (1.0 - pel) * smoothstep(0.1, 0.35, vQ) * (1.0 - smoothstep(0.4, 0.8, vQ)) * smoothstep(0.70, 0.80, texture2D(tN, vU * 8.0 + 0.3).b) * 0.45 * uB; }
  else a = clamp((a - 0.5) / max(fwidth(a), 0.03) + 0.5, 0.0, 1.0);
  if (uHorno > 0.5) a = step(0.4, a); if (a < 0.05) discard;
  gl_FragColor = vec4((al * vL + c) * vA.a + vA.rgb, a); ${FIN} gl_FragColor.a = uHorno > 0.5 ? 1.0 : a; }` });
  const mCor = R.pbr('corteza_pino'); mCor.map.anisotropy = 2;
  const matMadera = () => new THREE.ShaderMaterial({ uniforms: { ...U, tC: { value: mCor.map } },
    vertexShader: `${INST} ${COM} varying vec2 vU; varying vec3 vW, vN, vF; varying vec4 vA, vK;
void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); w.xz += vec2(-0.42, 0.9) * aD.z * aD.z * 0.10 * sin(uR * 1.3 + w.x * 0.22 + iA.x * 6.0); vK = vec4(max(qPinar(w.xz, aD.z * 0.8, iA.y), iA.w * uCopa * smoothstep(0.35, 0.6, aD.z)), iA.x, aD.z, w.y - iA.z); vW = w.xyz; vU = uv; vF = uHorno < 0.5 ? fuegoLuz(w.xyz, vN) * 1.35 : vec3(0.0); vA = aire(w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tC; ${COM} varying vec2 vU; varying vec3 vW, vN, vF; varying vec4 vA, vK;
void main() { vec3 h = texture2D(tC, vU).rgb, N = normalize(vN); float g = dot(h, vec3(0.333)), vQ = vK.x; vec4 n = texture2D(tN, vec2(vU.x * 0.3 + vK.y, vW.y * 0.06));
  vec3 al = mix(vec3(g) * vec3(1.18, 1.06, 0.95), h * vec3(1.0, 0.9, 0.82), 0.15 + 0.5 * vK.y) * 1.3 * (0.8 + 0.4 * n.r); float tiz = uF * smoothstep(5.5, 0.6, vK.w - 3.0 * n.g) * smoothstep(-11.0, -14.0, vW.z); al = mix(al, vec3(0.018) + 0.08 * al, 0.85 * tiz);   // ya tiznado por abajo mientras arde
  vec3 neg = vec3(0.011, 0.0105, 0.010) + 0.05 * g * g + vec3(0.075, 0.073, 0.07) * smoothstep(0.58, 0.8, n.b) * smoothstep(0.40, 0.65, n.g);   // carbón, con ceniza en las placas
  al = mix(al, neg, vQ); float zp = smoothstep(-8.0, -13.0, vW.z), so = mix(1.0, 0.42, uF * zp), cop = mix(1.0, 0.42, (1.0 - vQ) * smoothstep(0.26, 0.42, vK.z)), lun = mix(smoothstep(0.32, 0.62, n.r), 1.0, vQ), dl = max(0.0, dot(N, uSolD));
  vec3 c = al * (amb(N) * mix(0.75, 1.0, vQ) * cop + uSolC * dl * so * cop * mix(0.35, 1.0, lun)) + pow(max(0.0, dot(reflect(-uSolD, N), normalize(cameraPosition - vW))), 12.0) * 0.045 * vQ;
  c += al * vF + vec3(1.0, 0.20, 0.02) * smoothstep(0.1, 0.5, vQ) * (1.0 - smoothstep(0.5, 0.96, vQ)) * step(0.56, n.b) * 0.7 * uB;
  gl_FragColor = vec4(c * vA.a + vA.rgb, 1.0); ${FIN} }` });

  // ---------------------------------------------------------------- los pinos: cerca, con ramas; lejos, horneados
  const LP = PINOS.map((p, i) => ({ ...p, z: p.z > CA.z0 && p.z < CA.z1 ? CA.z1 + 1.9 : p.z, v: Math.floor(h1(i * 5.77 + 2.1) * 4), copa: i === 0 ? 1 : 0 })).map(p => ({ ...p, y: alto(p.x, p.z), suelto: p.z > CA.z1 }));   // (uno de los sueltos caía en el arcén: se aparta)
  const cerca = LP.filter(p => p.suelto || p.z > -25.8).sort((a, b) => b.z - a.z), lejos = LP.filter(p => !p.suelto && p.z <= -25.8);
  for (let i = 0; i < 2600; i++) { const z = -76 - 190 * Math.pow(h1(i * 1.91 + 0.7), 0.75), x = (h1(i * 2.77 + 0.2) - 0.5) * (150 + 1.5 * -z); if (fb(x * 0.02 + 9, z * 0.02) < 0.4) continue; lejos.push({ x, z, y: alto(x, z) - 2.9, h: mx(7.5, 12, h1(i * 3.3)), r: mx(1.8, 3.1, h1(i * 4.4)), g: h1(i * 5.5) * TAU, s: h1(i * 6.6), v: Math.floor(h1(i * 7.7) * 4), copa: 0 }); }
  lejos.sort((a, b) => b.z - a.z);
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), Y = V(0, 1, 0);
  const tintes = (s, v) => { const a = mx(0.75, 1.15, h1(s * 77.1)); return [1.14 * a * mx(0.9, 1.12, h1(s * 31.3)), 1.24 * a, 0.86 * a * mx(0.8, 1.1, h1(s * 53.7))]; };
  // Instancias con recorte: en cada fotograma solo se pasan las plantas que entran en el encuadre, de delante a atrás (depende solo de la cámara)
  const GRUPOS = [];
  const instancia = (g, mat, L, dat, ord, alto1, ancho1) => { const n = L.length, g2 = g.clone(), m = new THREE.InstancedMesh(g2, mat, n), D = { m, n, M: new Float32Array(n * 16), A: new Float32Array(n * 4), C: new Float32Array(n * 3), E: new Float32Array(n * 4) }; L.sort((a, b) => b.z - a.z).forEach((p, k) => { const d = dat(p), e = d.m.elements, al = alto1 * e[5], an = ancho1 * Math.hypot(e[0], e[2]); D.M.set(e, k * 16); D.A.set(d.a, k * 4); D.C.set(d.c, k * 3); D.E.set([e[12], e[13] + al / 2, e[14], Math.hypot(al / 2, an)], k * 4); });
    m.instanceMatrix.array.set(D.M); g2.setAttribute('iA', new THREE.InstancedBufferAttribute(D.A.slice(), 4)); g2.setAttribute('iC', new THREE.InstancedBufferAttribute(D.C.slice(), 3)); for (const a of [m.instanceMatrix, g2.attributes.iA, g2.attributes.iC]) a.setUsage(THREE.DynamicDrawUsage); m.renderOrder = ord; m.frustumCulled = false; G.add(m); GRUPOS.push(D); return m; };
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
  const recorta = cam => { _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = _fr.planes; for (const { m, n, M, A, C, E } of GRUPOS) { const a = m.instanceMatrix.array, b = m.geometry.attributes.iA.array, c = m.geometry.attributes.iC.array; let k = 0;
      for (let i = 0; i < n; i++) { const x = E[i * 4], y = E[i * 4 + 1], z = E[i * 4 + 2], r = -E[i * 4 + 3]; let ok = true; for (let q = 0; q < 5; q++) { const p = P[q]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < r) { ok = false; break; } } if (!ok) continue; for (let j = 0; j < 16; j++) a[k * 16 + j] = M[i * 16 + j]; for (let j = 0; j < 4; j++) b[k * 4 + j] = A[i * 4 + j]; for (let j = 0; j < 3; j++) c[k * 3 + j] = C[i * 3 + j]; k++; }
      m.count = k; m.visible = k > 0; for (const t of [m.instanceMatrix, m.geometry.attributes.iA, m.geometry.attributes.iC]) t.needsUpdate = true; } };
  const mHoja = matHoja(tPino), mMad = matMadera();
  const dPino = p => ({ m: _m.compose(V(p.x, p.y - 0.06, p.z), _q.setFromAxisAngle(Y, p.g), V(p.r / RP, p.h / HP, p.r / RP)), a: [p.s, p.suelto ? 9 : h1(p.s * 91.7), p.y, p.copa], c: tintes(p.s, p.v) });
  [[-16.8, 99], [-21.2, -16.8], [-99, -21.2]].forEach(([a, b], f) => VAR.forEach((A, v) => { const L = cerca.filter(p => p.v === v && p.z > a && p.z <= b); if (!L.length) return; instancia(A.madera, mMad, L, dPino, 1 + f, 12.5, 3.6).name = 'pinos_madera'; instancia(A.hojas, mHoja, L, dPino, 1 + f, 12.5, 3.6).name = 'pinos_hojas'; }));
  // hornear: cada pino desde dos lados, vivo (izquierda) y quemado (derecha); vista a 9° por encima
  const NB = 4, TW = 384, TH = 640, HO = (() => {
    const mk = () => new THREE.WebGLRenderTarget(TW * NB, TH * 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4, anisotropy: 2 }), out = [mk(), mk()], s = new THREE.Scene(), oc = new THREE.OrthographicCamera(-3.75, 3.75, 12.1, -0.4, 0.1, 60), el = 9 * Math.PI / 180;
    oc.position.set(0, Math.sin(el) * 25, Math.cos(el) * 25); oc.rotation.x = -el; oc.updateMatrixWorld();
    const mh = matHoja(tPino, { horno: 1 }), md = matMadera(), c0 = renderer.getClearColor(new THREE.Color()), a0 = renderer.getClearAlpha(), au = renderer.autoClear, sh = renderer.shadowMap.enabled, pr = renderer.getPixelRatio(); renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.shadowMap.enabled = false; U.uHorno.value = 1; U.uF.value = 0;
    out.forEach((rt, q) => { U.uQ.value = q; renderer.setRenderTarget(rt); renderer.clear();
      for (let k = 0; k < NB * 2; k++) { s.clear(); const A = VAR[k % NB]; for (const [g, m] of [[A.madera, md], [A.hojas, mh]]) { const g2 = g.clone(), o = new THREE.InstancedMesh(g2, m, 1); o.setMatrixAt(0, _m.compose(V(0, 0, 0), _q.setFromAxisAngle(Y, k < NB ? 0.4 : 2.6), V(1, 1, 1))); g2.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array([h1(k + 0.5), 0.5, 0, 0]), 4)); g2.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array([1.12, 1.2, 0.74]), 3)); o.frustumCulled = false; s.add(o); }
        rt.viewport.set((k % NB) * TW, Math.floor(k / NB) * TH, TW, TH); rt.scissor.set((k % NB) * TW, Math.floor(k / NB) * TH, TW, TH); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(s, oc); } });
    renderer.setRenderTarget(null); renderer.setClearColor(c0, a0); renderer.autoClear = au; renderer.shadowMap.enabled = sh; U.uHorno.value = 0; return out.map(r => r.texture);
  })();
  { const g = new THREE.InstancedBufferGeometry(), p = [], ix = [], nf = 6; for (let j = 0; j <= nf; j++) { p.push(-0.5, j / nf, 0, 0.5, j / nf, 0); if (j < nf) ix.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.instanceCount = lejos.length;
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(lejos.flatMap(p => [p.x, p.y, p.z, p.h / HP])), 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(lejos.flatMap(p => [p.v + (p.g > Math.PI ? 4 : 0), p.r / RP, h1(p.s * 91.7), mx(0.72, 1.2, h1(p.s * 77.1))])), 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, tA: { value: HO[0] }, tB: { value: HO[1] } }, side: THREE.DoubleSide, alphaToCoverage: true,
      vertexShader: `attribute vec4 iP, iT; ${COM} varying vec2 vU; varying vec3 vF; varying vec4 vA; varying vec4 vT; void main() { vec3 d = cameraPosition - iP.xyz; d.y = 0.0; d = normalize(d); vec3 r = vec3(d.z, 0.0, -d.x), p = iP.xyz + r * position.x * 7.5 * iT.y + vec3(0.0, (position.y * 12.5 - 0.4) * iP.w, 0.0) + d * 0.6; vec2 v = vec2(position.x + 0.5, position.y);
  vU = (vec2(mod(iT.x, 4.0), floor(iT.x / 4.0)) + clamp(v, 0.003, 0.997)) / vec2(4.0, 2.0); float zp = 1.0 - smoothstep(75.0, 110.0, -iP.z), q = iP.z < -95.0 - 25.0 * texture2D(tN, iP.xz * 0.01).g ? 0.0 : qPinar(iP.xz, position.y, iT.z); vT = vec4(q, iT.w, mix(1.0, 0.45, uF * zp), 0.0); vF = uF > 0.001 ? fuegoLuz(p, vec3(0.0, -0.3, 0.6)) * zp : vec3(0.0); vA = aire(p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D tA, tB, tN; varying vec2 vU; varying vec3 vF; varying vec4 vT, vA; void main() { float q = vT.x, k = 0.0; if (q > 0.002) k = q > 0.998 ? 1.0 : smoothstep(0.0, 0.3, q * 1.3 - texture2D(tN, vU * vec2(7.0, 5.0)).b); vec4 c = k < 0.5 ? texture2D(tA, vU) : texture2D(tB, vU);
  float a = k < 0.5 ? clamp((c.a - 0.40) / max(fwidth(c.a), 0.08) + 0.5, 0.0, 1.0) : min(1.0, c.a * 1.25); if (a < 0.05) discard; vec3 o = c.rgb / max(c.a, 0.05) * mix(vT.y, 1.0, k); o = mix(o, o * vec3(0.7, 0.42, 0.28), smoothstep(0.02, 0.3, q) * (1.0 - step(0.5, k))) * vT.z;
  o += (0.02 + 0.35 * o) * vF; gl_FragColor = vec4(o * vA.a + vA.rgb, 1.0); ${FIN} gl_FragColor.a = a; }` })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'pinos_lejos'; G.add(m); }
  marca('hornear');

  // ---------------------------------------------------------------- las matas: jaras, lentiscos y romeros (racimos en cúpula)
  const mata = sem => { const B = nueva(), cen = V(0, 0.2, 0); for (let k = 0; k < 11; k++) { const az = k * 2.399 + sem, e = Math.acos(1 - 0.95 * (k + 0.5) / 11), c = V(Math.sin(e) * Math.cos(az) * 0.42, 0.24 + 0.46 * Math.cos(e) * mx(0.8, 1.2, h1(sem * 3 + k)), Math.sin(e) * Math.sin(az) * 0.42); racimo(B, c, mx(0.22, 0.32, h1(sem + k * 1.7)), cen, 0.72, sem * 13 + k * 2.3, y => cl(y), h1(sem * 7 + k)); } return geo(B); };
  const GM = [mata(1), mata(2), mata(3)], MAT = { bosque: [], campo: [] };
  const dMata = p => ({ m: _m.compose(V(p.x, alto(p.x, p.z) - 0.04, p.z), _q.setFromAxisAngle(Y, p.g), V(p.a, p.h, p.a)), a: [p.s, h1(p.s * 17.3), 0, 0], c: p.c });
  const VER = [[0.92, 1.12, 0.72], [1.12, 1.18, 0.86], [0.78, 0.92, 0.66], [1.35, 1.22, 0.8]], VES = [[1.05, 0.92, 0.86], [1.32, 1.08, 1.0], [0.92, 0.80, 0.78], [1.7, 1.18, 0.86]];
  for (let i = 0; i < 520; i++) { const z = -11.6 - 34 * Math.pow(h1(i * 1.31 + 3), 1.5), x = (h1(i * 2.17 + 5) - 0.5) * 96, k = mx(0.5, 1.35, h1(i * 3.7) ** 1.6); MAT.bosque.push({ x, z, g: h1(i) * TAU, s: h1(i * 4.3), a: k * 1.25, h: k, c: VER[i % 4].map(v => v * mx(0.7, 1.1, h1(i * 9.1))) }); }
  for (let i = 0; i < 260; i++) { const z = mx(31.2, 45, h1(i * 1.7 + 8)), x = (h1(i * 2.9 + 1) - 0.45) * 74, k = mx(0.55, 1.2, h1(i * 5.3)); if (fb(x * 0.13, z * 0.13 + 4) < 0.44) continue; MAT.campo.push({ x, z, g: h1(i) * TAU, s: h1(i * 6.1), a: k * 1.35, h: k, c: VES[i % 4].map(v => v * mx(0.75, 1.15, h1(i * 8.3))) }); }
  for (let i = 0; i < 150; i++) { const l = i % 2 ? -1 : 1, x = l < 0 ? mx(-46, -16.5, h1(i * 1.9)) : mx(19.5, 52, h1(i * 1.9)), z = mx(-1.5, 30, h1(i * 2.3)), k = mx(0.4, 1.1, h1(i * 5.9)); MAT.campo.push({ x, z, g: h1(i) * TAU, s: h1(i * 6.7), a: k * 1.3, h: k, c: VES[i % 4].map(v => v * mx(0.75, 1.1, h1(i * 8.9))) }); }
  const mHojaM = matHoja(tPino, { mata: 1 });
  GM.forEach((g, v) => { instancia(g, mHoja, MAT.bosque.filter((_, i) => i % 3 === v), dMata, 1, 1.1, 0.95).name = 'matas_pinar'; instancia(g, mHojaM, MAT.campo.filter((_, i) => i % 3 === v), dMata, 1, 1.1, 0.95).name = 'matas_campo'; });

  // ---------------------------------------------------------------- la hierba seca: manojos inclinados hacia fuera (desde arriba no se ve ninguna X)
  // un manojo de n briznas (aD: x = 1 en la espiga; y = luz; z = altura; w = azar)
  const briznas = (sem, n, rad, gr) => { const B = nueva(); for (let c = 0; c < n; c++) { const r = k => h1(sem * 53 + c * 7.1 + k), a0 = r(1) * TAU, d = rad * Math.sqrt(r(2)), az = a0 + (r(3) - 0.5) * 2.4, inc = mx(0.08, 0.85, Math.pow(r(4), 1.3)), h = mx(0.5, 1.08, r(5)), w = gr * mx(0.7, 1.35, r(6)), o = V(Math.cos(az), 0, Math.sin(az)), s = V(-o.z, 0, o.x), gi = (r(7) - 0.5) * 1.8, N = V(0, 0.75, 0).addScaledVector(s, Math.sin(gi)).addScaledVector(o, 0.5 * Math.cos(gi)).normalize(), b = V(Math.cos(a0) * d, 0, Math.sin(a0) * d), z = r(8), q = B.p.length / 3;
      const P = v => b.clone().addScaledVector(o, h * inc * v * v * 0.85).setY(h * v * (1 - 0.28 * inc * inc * v)), pon = (p, e, v, k) => { B.p.push(p.x + s.x * e, p.y, p.z + s.z * e); B.n.push(N.x, N.y, N.z); B.u.push(0, v); B.d.push(k, mx(0.38, 1, Math.min(1, v * 1.5)), v, z); };
      pon(P(-0.05), -w / 2, 0, 0); pon(P(-0.05), w / 2, 0, 0); pon(P(0.55), -w * 0.42, 0.55, 0); pon(P(0.55), w * 0.42, 0.55, 0); pon(P(1), 0, 1, 0); B.i.push(q, q + 1, q + 3, q, q + 3, q + 2, q + 2, q + 3, q + 4);
      if (r(9) < 0.34) { const k = q + 5; pon(P(0.86), 0, 0.9, 1); pon(P(0.96), -w * 1.15, 0.96, 1); pon(P(0.96), w * 1.15, 0.96, 1); pon(P(1.12), 0, 1, 1); B.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } return geo(B); };
  const GH = [briznas(1, 40, 0.42, 0.017), briznas(2, 40, 0.42, 0.017), briznas(3, 40, 0.42, 0.017), briznas(4, 22, 0.30, 0.017), briznas(5, 22, 0.30, 0.017), briznas(6, 15, 0.45, 0.034), briznas(7, 15, 0.45, 0.034)], LH = GH.map(() => []);
  const mBriz = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `${INST} ${COM} varying vec3 vL; varying vec4 vA; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 N = normalize(mat3(instanceMatrix) * normal); float fl = position.y * position.y * 1.3; vec2 v2 = vec2(-0.42, 0.9);
  float on = sin(dot(w.xz, v2) * 0.9 - uR * 2.3 + 2.0 * iA.x) + 0.5 * sin(dot(w.xz, v2) * 2.3 - uR * 4.1 + iA.x * 9.0 + aD.w * 7.0); w.xz += v2 * (on * 0.06 + 0.10) * fl; float q = w.z < -9.0 ? qPinar(w.xz, 0.25 * aD.z, 0.4) : qMata(w.xz, clamp(position.y / 1.05, 0.0, 1.0)); w.y -= q * q * position.y * (0.25 + 0.55 * aD.w) * instanceMatrix[1][1];
  vec3 al = mix(vec3(0.23, 0.155, 0.075), vec3(0.545, 0.42, 0.238), smoothstep(0.0, 0.85, aD.z)) * iC * mix(0.68, 1.22, aD.w); al = mix(al, al * vec3(0.92, 0.80, 0.62), aD.x); al = mix(al, vec3(0.014, 0.0125, 0.0115), q); vec4 n = texture2D(tN, w.xz * 0.05); al *= 0.8 + 0.45 * n.r;
  vL = al * (amb(N) * aD.y + uSolC * max(0.0, (dot(N, uSolD) + 0.15) / 1.15) * smoothstep(0.25, 1.0, aD.y)) + vec3(1.0, 0.25, 0.03) * smoothstep(0.0, 0.3, q) * (1.0 - smoothstep(0.3, 0.9, q)) * step(0.7, aD.w) * step(0.0, w.z) * 0.9; vA = aire(w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vL; varying vec4 vA; void main() { gl_FragColor = vec4(vL * vA.a + vA.rgb, 1.0); ${FIN} }` });
  const paja = i => { const a = mx(0.72, 1.18, h1(i * 1.13 + 0.7)), v = h1(i * 2.71); return [a * mx(1.12, 1.22, v), a * mx(1.0, 1.08, v), a * mx(0.86, 1.08, h1(i * 3.9))]; };
  { let i = 0; const pon = (x, z, k, alta) => { i++; const s = h1(i * 4.7); LH[alta === 2 ? 5 + i % 2 : alta ? i % 3 : 3 + i % 2].push({ x, z, g: h1(i * 1.9) * TAU, s, a: k * mx(0.85, 1.25, h1(i * 2.3)), h: k * mx(0.75, 1.2, h1(i * 3.1)), c: paja(i) }); };
    for (let x = -34; x < 30; x += 0.5) for (let z = 30.1; z < 42; z += 0.5) { const p = x + 0.5 * h2(x, z), q = z + 0.5 * h2(z, x * 1.3), d = Math.max(0, Math.abs(p + 3) - 16), f = fb(p * 0.22, q * 0.22 + 9); if (h2(x * 1.7, z * 2.1) < 0.12 + 0.035 * d + 0.5 * sm(31.2, 30.1, q)) continue; pon(p, q, mx(0.62, 1.12, f) * sm(29.4, 31.2, q), 1); if (q < 31.6) pon(p + 0.2, q - 0.1, 0.9, 0); }
    for (let k = 0; k < 4600; k++) { const l = k % 9 < 2 ? -1 : 1, x = l < 0 ? mx(-40, -15.3, Math.sqrt(h1(k * 1.7))) : 18.3 + 32 * Math.pow(h1(k * 1.7), 1.5), z = mx(-2.7, 30, h1(k * 2.9)), f = fb(x * 0.2 + 3, z * 0.2); if (f < 0.30) continue; pon(x, z, mx(0.45, 0.95, f) * mx(0.7, 1.15, h1(k * 3.3)), h1(k * 7.9) < 0.85 ? 2 : 0); }
    for (let k = 0; k < 900; k++) { const x = (h1(k * 1.37) - 0.5) * 110, z = -10.35 - 1.9 * Math.pow(h1(k * 2.11), 1.3); if (n2(x * 0.5, 3.1) < 0.3) continue; pon(x, z, mx(0.4, 0.85, h1(k * 5.1)), h1(k * 7.1) < 0.7 ? 1 : 0); } }
  GH.forEach((g, v) => { for (const [n, L] of [['hierba', LH[v].filter(p => p.z > -9)], ['hierba_cuneta', LH[v].filter(p => p.z <= -9)]]) if (L.length) instancia(g, mBriz, L, dMata, 1, 1.25, 1.1).name = n; });
  const PIE = []; for (let i = 0; i < 420; i++) { const b = i < 260, x = b ? (h1(i * 1.9 + 3) - 0.5) * 90 : i % 2 ? 18.6 + 14 * h1(i * 1.9) : (h1(i * 1.9) - 0.5) * 46, z = b ? -10.3 - 30 * Math.pow(h1(i * 2.7), 1.5) : i % 2 ? mx(-2.5, 29, h1(i * 2.7)) : mx(29.4, 32, h1(i * 2.7)), r = mx(0.05, b ? 0.42 : 0.16, Math.pow(h1(i * 3.3), 3)); PIE.push({ x, z, r, i }); }
  { const g = new THREE.IcosahedronGeometry(1, 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 0.72 + 0.5 * n2(x * 1.6 + 5, y * 1.6 + z * 2.3) + 0.12 * n2(x * 5, z * 5 + y * 4); q.setXYZ(i, x * k, y * k * 0.62, z * k * 0.84); } g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, null, PIE.length), a = new Float32Array(PIE.length); PIE.forEach((p, k) => { m.setMatrixAt(k, _m.compose(V(p.x, alto(p.x, p.z) + p.r * 0.12, p.z), _q.setFromEuler(new THREE.Euler(h1(k) * 0.5, h1(k + 7) * TAU, h1(k + 5) * 0.5)), V(p.r, p.r, p.r))); a[k] = mx(0.6, 1.15, h1(k * 9.7)); }); g.setAttribute('iB', new THREE.InstancedBufferAttribute(a, 1)); m.name = 'piedras'; m.renderOrder = 3; G.add(m); PIE.malla = m; }
  marca('matas');
  // ---------------------------------------------------------------- mapa del suelo: sombra de las copas (R), de los troncos y ramas (G) y espesura (B)
  const POSTES = [[30.5, -1.5], [62, -1.3], [96, -1.2]];      // la línea de la luz acaba a la derecha: nada de cables encima del agua
  const LM = { x0: -80, z0: -100, l: 160 }, tSuelo = (() => {
    const N = 2048, c = lienzo(N), x = c.getContext('2d'), e = N / LM.l, X = v => (v - LM.x0) * e, Z = v => (v - LM.z0) * e; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter';
    const mancha = (px, pz, r, col, a) => { const g = x.createRadialGradient(X(px), Z(pz), r * e * 0.35, X(px), Z(pz), r * e); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(X(px), Z(pz), r * e, 0, 7); x.fill(); };
    x.lineCap = 'round';
    for (const p of LP) { const A = VAR[p.v], ca = Math.cos(p.g), sa = Math.sin(p.g), kr = p.r / RP, kh = p.h / HP, w = v => [p.x + (v.x * ca + v.z * sa) * kr + v.y * kh * sombraX, p.z + (-v.x * sa + v.z * ca) * kr + v.y * kh * sombraZ];
      for (const [q, r] of A.masas) { const [a, b] = w(q); mancha(a, b, r * kr * 1.35, '255,0,0', 0.55); } mancha(p.x, p.z, p.r * 1.7, '0,0,255', 0.6); mancha(p.x, p.z, 0.9, '255,0,0', 0.4);
      for (const [P, ra] of A.ramas) { x.strokeStyle = `rgba(0,255,0,${ra[0] > 0.1 ? 0.8 : 0.5})`; x.lineWidth = Math.max(0.8, 2 * ra[0] * kr * e); x.beginPath(); P.forEach((v, i) => { const [a, b] = w(v); i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b)); }); x.stroke(); } }
    for (const p of [...MAT.bosque, ...MAT.campo]) { mancha(p.x + 0.35 * p.h * sombraX, p.z + 0.35 * p.h * sombraZ, 0.95 * p.a, '255,0,0', 0.75); mancha(p.x, p.z, 0.8 * p.a, '0,0,255', 0.4); }
    for (const p of PIE) if (p.r > 0.12) mancha(p.x + 0.3 * p.r * sombraX, p.z + 0.3 * p.r * sombraZ, 1.25 * p.r, '255,0,0', 0.8);
    for (const p of POSTES) { x.strokeStyle = 'rgba(255,0,0,0.75)'; x.lineWidth = Math.max(1.2, 0.3 * e); x.beginPath(); x.moveTo(X(p[0]), Z(p[1])); x.lineTo(X(p[0] + 8.6 * sombraX), Z(p[1] + 8.6 * sombraZ)); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  })();
  for (const p of PIE) p.y = 0;
  marca('sombras');

  // ---------------------------------------------------------------- el suelo
  const mSec = R.pbr('hierba_seca'), mTie = R.pbr('tierra_seca'), mGra = R.pbr('grava'), mAsf = R.pbr('asfalto');
  const tPinocha = (() => { const c = lienzo(1024), x = c.getContext('2d'); x.fillStyle = '#5b4632'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 15000; i++) { const a = h1(i * 1.7) * TAU, l = mx(14, 46, h1(i * 2.3)), px = h1(i * 3.1) * 1024, py = h1(i * 4.3) * 1024, k = mx(0.55, 1.15, h1(i * 5.9)), g = h1(i * 6.1) < 0.7 ? [150, 104, 62] : h1(i * 6.1) < 0.9 ? [188, 148, 96] : [84, 60, 44]; x.strokeStyle = `rgba(${g.map(v => Math.round(v * k)).join()},0.85)`; x.lineWidth = mx(1.4, 3, h1(i * 7.7)); for (const ox of px > 980 ? [0, -1024] : [0]) { x.beginPath(); x.moveTo(px + ox, py); x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5 + 5, py + Math.sin(a) * l * 0.5, px + ox + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  for (const m of [mSec, mTie, mGra]) m.map.anisotropy = 2; mAsf.map.anisotropy = 4; mAsf.normalMap.anisotropy = 2; tPinocha.anisotropy = 2;
  const VS = `${COM} varying vec3 vW, vN, vF; varying vec4 vA; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vF = fuegoLuz(w.xyz + vec3(0.0, 0.0, -2.0), vec3(0.0, -1.0, 0.0)); vA = aire(w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const matSuelo = pinar => new THREE.ShaderMaterial({ uniforms: { ...U, tS: { value: mSec.map }, tT: { value: mTie.map }, tP: { value: tPinocha }, tG: { value: mGra.map }, tM: { value: tSuelo } }, vertexShader: VS,
    fragmentShader: `uniform sampler2D tS, tT, tP, tG, tM; ${COM} varying vec3 vW, vN, vF; varying vec4 vA;
void main() { vec2 p = vW.xz; vec4 n = texture2D(tN, p * 0.031), n5 = texture2D(tN, p * 0.17 + 0.3), lm = abs(p.x) < 77.0 && p.y > -97.0 ? texture2D(tM, vec2((p.x + 80.0) / 160.0, 1.0 - (p.y + 100.0) / 160.0)) : vec4(0.35, 0.0, 0.4, 1.0); vec3 al, c = vec3(0.0), N = normalize(vN);
${pinar ? `  // ---- pinar: pinocha bajo las copas, tierra en los claros, cuneta; al arder, carbón, ceniza a manchas y rescoldos
  vec3 pin = mix(texture2D(tP, p * 0.41).rgb, texture2D(tP, p.yx * 0.147).rgb, 0.4); pin = mix(vec3(dot(pin, vec3(0.36))), pin, 0.72); vec3  tie = texture2D(tT, p * 0.21).rgb; tie = mix(vec3(dot(tie, vec3(0.36))), tie, 0.6); al = mix(tie * vec3(0.92, 0.86, 0.76), pin * 1.1, smoothstep(0.1, 0.5, lm.b + 0.7 * (n.r - 0.3)));
  float cun = smoothstep(-12.4, -11.0, p.y + 1.4 * (n5.g - 0.5)); if (cun > 0.0) al = mix(al, mix(texture2D(tG, p * 0.42).rgb * vec3(0.56, 0.56, 0.56), texture2D(tS, p * 0.33).rgb * vec3(0.43, 0.385, 0.31), smoothstep(0.30, 0.56, n5.b)), cun);
  float q = qPinar(p, 0.05, n5.g) * smoothstep(-9.9, -11.6, p.y + 1.8 * (n5.r - 0.5)) * (1.0 - smoothstep(92.0, 120.0, -p.y + 30.0 * n.g)), ti = uF * smoothstep(-10.6, -13.0, p.y + 1.6 * (n5.r - 0.5)) * smoothstep(0.14, 0.44, n5.g * 0.6 + n.b * 0.45), som2 = 0.0;
  if (max(q, ti) > 0.003) { vec4 n9 = texture2D(tN, p * vec2(0.71, 0.63)); float g = dot(al, vec3(0.333)), cen = smoothstep(0.545, 0.73, n.g * 0.40 + n5.b * 0.30 + n9.b * 0.20 + 0.16 * smoothstep(0.2, 0.9, lm.b)); vec3 neg = mix(vec3(0.014, 0.0125, 0.0115), vec3(0.040, 0.034, 0.029), smoothstep(0.35, 0.75, n5.r)) * (0.5 + 1.8 * g);
    al = mix(al, neg * 1.3, ti * 0.93); al = mix(al, mix(neg, vec3(0.165, 0.158, 0.150) * (0.45 + 1.0 * g + 0.7 * (n9.g - 0.4)), cen * 0.8), q); som2 = lm.g * smoothstep(0.3, 1.0, q);
    float br = smoothstep(0.58, 0.72, n9.b * 0.55 + n5.g * 0.42) * smoothstep(0.62, 0.74, texture2D(tN, p * 1.9).b); c = vec3(1.0, 0.20, 0.025) * br * (0.55 + 0.45 * sin(uR * 2.0 + n5.r * 30.0)) * (1.1 * q * (1.0 - 0.72 * q) + 0.45 * ti); }
  float zp = smoothstep(-9.0, -13.0, p.y), so = mix(1.0, 0.42, uF * zp) * (1.0 - 0.93 * clamp(lm.r * (1.0 - q), 0.0, 1.0)) * (1.0 - 0.8 * clamp(som2, 0.0, 1.0));
  c += al * (amb(N) * (1.0 - 0.5 * clamp(lm.b, 0.0, 1.0) * (1.0 - q)) + uSolC * max(0.0, dot(N, uSolD)) * so + vF * mix(0.6, 0.22, q));` : `  // ---- campo: paja, tierra y, junto al asfalto, grava; lo que se quema, negro con brasas en el borde
  vec3 paja = mix(texture2D(tS, p * 0.27).rgb, texture2D(tS, p.yx * 0.113 + 0.4).rgb, 0.45) * vec3(0.80, 0.72, 0.58), tie = texture2D(tT, p * 0.21).rgb; tie = mix(vec3(dot(tie, vec3(0.36))), tie, 0.45) * vec3(0.98, 0.92, 0.84); al = mix(paja, tie, smoothstep(0.5, 0.72, n.g + 0.35 * (n5.b - 0.5)));
  float ex = max(${EX.x0.toFixed(1)} - p.x, p.x - ${EX.x1.toFixed(1)}), oz = p.y - ${EX.z1.toFixed(1)}, dd = p.y > ${EX.z1.toFixed(1)} ? length(vec2(max(ex, 0.0), oz)) : p.y < -2.99 ? 9.0 : ex, ori = smoothstep(1.7, 0.1, dd + 1.5 * (n5.r - 0.35)); if (ori > 0.0) al = mix(al, mix(texture2D(tG, p * 0.42).rgb * vec3(0.60, 0.60, 0.60), al * vec3(0.60, 0.60, 0.62), smoothstep(0.40, 0.62, n5.b)), ori * 0.94);
  float q2 = p.y > 29.0 ? qMata(p, 0.0) : 0.0; if (q2 > 0.003) { float g = dot(al, vec3(0.333)); vec4 n9 = texture2D(tN, p * vec2(0.83, 0.71)), nf = texture2D(tN, p * vec2(2.9, 3.3) + 0.4); al = mix(al, mix(vec3(0.015, 0.0135, 0.012), vec3(0.115, 0.108, 0.10), smoothstep(0.42, 0.95, n5.g * 0.45 + n9.g * 0.35 + nf.g * 0.25) * 0.8) * (0.4 + 2.2 * g), q2 * 0.96);
    c = vec3(1.0, 0.22, 0.025) * smoothstep(0.50, 0.72, nf.b * 0.6 + n9.b * 0.4) * (q2 * (1.0 - q2) * 3.4 + 0.10 * q2) * smoothstep(0.35, 0.6, n9.r); }
  c += al * (amb(N) * (1.0 - 0.45 * clamp(lm.b, 0.0, 1.0)) + uSolC * max(0.0, dot(N, uSolD)) * (1.0 - 0.9 * clamp(lm.r, 0.0, 1.0)));`}
  gl_FragColor = vec4(c * vA.a + vA.rgb, 1.0); ${FIN} }` });
  const malla = (xs, zs, fuera, mat, fy = alto) => { const g = new THREE.BufferGeometry(), p = [], n = [], ix = [], nx = xs.length; for (const z of zs) for (const x of xs) { p.push(x, fy(x, z), z); const N = V(fy(x - 0.4, z) - fy(x + 0.4, z), 0.8, fy(x, z - 0.4) - fy(x, z + 0.4)).normalize(); n.push(N.x, N.y, N.z); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { if (fuera && fuera((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = j * nx + i, b = a + nx; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); G.add(m); return m; };
  const tramo = (a, b, paso) => { const n = Math.max(1, Math.round((b - a) / paso)), L = []; for (let i = 0; i < n; i++) L.push(a + (b - a) * i / n); return L; };
  const XS = [...tramo(-160, -60, 10), ...tramo(-60, EX.x0, 1.6), ...tramo(EX.x0, EX.x1, 1.5), ...tramo(EX.x1, 60, 1.6), ...tramo(60, 170, 10), 170], ZF = CA.z0 - 0.35;
  { const m = malla(XS, [...tramo(-260, -100, 8), ...tramo(-100, -36, 2.4), ...tramo(-36, ZF, 0.9), ZF], null, matSuelo(true)); m.name = 'suelo_pinar'; m.renderOrder = 6; }
  { const m = malla(XS, [...tramo(CA.z1, EX.z1, 1.6), ...tramo(EX.z1, 47, 1.2), 47, 60, 80], (x, z) => x > EX.x0 && x < EX.x1 && z > EX.z0 && z < EX.z1, matSuelo(false)); m.name = 'suelo_campo'; m.renderOrder = 6; }

  // ---------------------------------------------------------------- la carretera
  const mCarr = new THREE.ShaderMaterial({ uniforms: { ...U, tA: { value: mAsf.map }, tNo: { value: mAsf.normalMap }, tT: { value: mTie.map }, tG: { value: mGra.map } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tA, tNo, tT, tG; ${COM} varying vec3 vW, vN, vF; varying vec4 vA;
#define BANDA(c, a) (1.0 - smoothstep(a - fw, a + fw, abs(z - (c))))
void main() { vec2 p = vW.xz; float x = p.x, z = p.y, fw = fwidth(z) * 0.7 + 0.004; vec4 n = texture2D(tN, p * vec2(0.021, 0.05)), n5 = texture2D(tN, p * 0.23), n9 = texture2D(tN, p * vec2(0.6, 1.1));
  vec3 a1 = texture2D(tA, p.yx * 0.31 + 0.13).rgb, a2 = texture2D(tA, p * 0.37 + vec2(0.4, 0.21)).rgb; float l1 = dot(a1, vec3(0.333)), l2 = dot(a2, vec3(0.333)); vec3 al = l1 < 0.052 ? a2 : (l2 < 0.052 ? a1 : mix(a1, a2, 0.5)); al = al * vec3(1.34, 1.31, 1.27) * (0.82 + 0.42 * n.r);
  float rod = 0.0; for (int k = 0; k < 4; k++) { float c = -9.5 + 0.55 + (k < 2 ? 1.25 : 4.4) + (k == 0 || k == 2 ? -0.35 : 1.15) + 0.35; rod += 1.0 - smoothstep(0.10, 0.5, abs(z - c)); } al *= 1.0 - 0.13 * rod * (0.6 + 0.6 * n5.r); al *= 1.0 - 0.10 * (1.0 - smoothstep(0.1, 0.45, min(abs(z + 7.85), abs(z + 4.65)))) * n5.g * 1.6;
  // un parche viejo y grietas selladas con betún
  float par = step(6.0, x) * step(x, 10.6) * step(-6.1, z) * step(z, -3.9), jun = min(min(abs(x - 6.0), abs(x - 10.6)) + step(z, -6.1) * 9.0 + step(-3.9, z) * 9.0, min(abs(z + 6.1), abs(z + 3.9)) + step(x, 6.0) * 9.0 + step(10.6, x) * 9.0); al *= 1.0 - 0.28 * par; al = mix(al, vec3(0.02), 0.6 * smoothstep(0.2, 0.5, n5.g) * (1.0 - smoothstep(0.018, 0.04 + fw * 0.6, jun)));
  float gr = 9.0; for (int k = 0; k < 7; k++) { float gx = -34.0 + 11.3 * float(k) + 2.3 * sin(float(k) * 4.7), w = gx + 0.5 * sin(z * 0.9 + float(k) * 2.0) + 0.18 * sin(z * 3.1 + float(k)) + 0.07 * sin(z * 8.0); gr = min(gr, abs(x - w)); } gr = min(gr, abs(z + 6.38 + 0.05 * sin(x * 0.8) + 0.03 * sin(x * 3.7)) + step(n.b, 0.42) * 9.0); al = mix(al, vec3(0.022), 0.62 * smoothstep(0.25, 0.5, n5.b) * (1.0 - smoothstep(0.012, 0.03 + fwidth(x) * 0.5, gr)));
  // las líneas: bordes continuos y eje discontinuo, gastados
  float ds = mod(x + 3.0, 9.0), lin = BANDA(-9.02, 0.075) + BANDA(-3.48, 0.075) + BANDA(-6.25, 0.055) * smoothstep(0.0, 0.03, ds) * (1.0 - smoothstep(3.5, 3.53, ds)); float gas = smoothstep(0.30, 0.52, n5.b * 0.55 + n9.b * 0.45 + 1.4 * (l1 - 0.10) - 0.22 * rod); al = mix(al, vec3(0.60, 0.595, 0.57) * (0.8 + 0.25 * n9.g), clamp(lin, 0.0, 1.0) * gas * 0.93);
  // arena y piedrecillas que se comen el borde
  float bo = max(smoothstep(-9.32, -9.72, z + 0.5 * (n5.r - 0.5) + 0.22 * (n9.r - 0.5)), smoothstep(-3.32, -2.95, z + 0.35 * (n5.g - 0.5)) * max(step(x, ${(EX.x0 + 0.3).toFixed(1)}), step(${(EX.x1 - 0.3).toFixed(1)}, x))), are = smoothstep(0.55, 0.95, bo * 0.9 + 0.35 * n9.b * smoothstep(-8.7, -9.4, z)); vec3 gra = mix(texture2D(tG, p * 0.42).rgb, texture2D(tT, p * 0.3).rgb, 0.35); gra = mix(vec3(dot(gra, vec3(0.35, 0.36, 0.29))), gra, 0.42); al = mix(al, gra * vec3(0.62, 0.61, 0.60), max(are * 0.55, smoothstep(0.42, 0.58, bo + 0.4 * (n9.b - 0.5))));
  float q = qPinar(p, 0.0, n5.g), tz = smoothstep(-6.8, -10.0, z + 1.8 * (n5.r - 0.5)); al = mix(al, vec3(0.03) + 0.35 * al, 0.62 * q * tz); al = mix(al, vec3(0.24, 0.235, 0.23), q * smoothstep(0.62, 0.8, n5.b * 0.6 + n9.r * 0.45) * smoothstep(-4.0, -8.5, z) * 0.5);
  vec3 nm = texture2D(tNo, p.yx * 0.31 + 0.13).xyz * 2.0 - 1.0, N = normalize(vec3(nm.x * 0.7, 1.0, nm.y * 0.7)), v = normalize(cameraPosition - vW); float fr = pow(1.0 - max(0.0, v.y), 5.0);
  vec3 c = al * (amb(N) + uSolC * max(0.0, dot(N, uSolD)) * mix(1.0, 0.86, uF * tz)) + fr * 0.16 * mix(vec3(0.55, 0.6, 0.66), vec3(1.0, 0.42, 0.10) * 1.3, uF * 0.75) * (0.7 + 0.6 * n5.r);
  c += al * vec3(1.0, 0.36, 0.075) * uF * 0.55 * exp((-9.5 - z) / 2.6); gl_FragColor = vec4(c * vA.a + vA.rgb, 1.0); ${FIN} }` });
  { const m = malla([...tramo(-160, -40, 20), ...tramo(-40, 60, 5), ...tramo(60, 170, 20), 170], [ZF, -7.6, -5.3, CA.z1], null, mCarr, () => 0); m.name = 'carretera'; m.renderOrder = 4; }

  // ---------------------------------------------------------------- la bionda del lado del pinar, las señales y los postes
  { const B = nueva(), z0 = -10.02, pf = [[0.0, 0.40], [-0.035, 0.43], [-0.035, 0.475], [0.045, 0.52], [0.045, 0.555], [-0.035, 0.60], [-0.035, 0.645], [0.0, 0.70], [0.02, 0.715]], N = 90, L = 4, xa = -180;
    for (let i = 0; i <= N; i++) { const x = xa + i * L, dy = 0.018 * (h1(i * 3.3) - 0.5), dz = 0.05 * (h1(i * 5.1) - 0.5); pf.forEach(([a, y], j) => { const o = pf[Math.max(0, j - 1)], e = pf[Math.min(pf.length - 1, j + 1)], ny = -(e[0] - o[0]), nz = e[1] - o[1], l = Math.hypot(ny, nz); B.p.push(x, y + dy, z0 + a + dz); B.n.push(0, ny / l, nz / l); B.u.push(x, j / 8); B.d.push(0, 1, 0, 0); if (i < N && j < pf.length - 1) { const k = i * pf.length + j, k2 = k + pf.length; B.i.push(k, k2, k + 1, k2, k2 + 1, k + 1); } }); }
    const po = []; for (let i = 0; i <= N; i++) { const x = xa + i * L + 0.1; for (const [w, d, ox, oz] of [[0.055, 0.12, 0, -0.13]]) { const g = new THREE.BoxGeometry(w, 0.95, d); g.translate(x + ox, 0.24, z0 + oz); po.push(g); } }
    const mBio = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${COM} varying vec3 vW, vN; void main() { vec3 v = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, v) < 0.0) N = -N; vec4 n = texture2D(tN, vec2(vW.x * 0.16, vW.y * 0.8)), n2 = texture2D(tN, vec2(vW.x * 1.1, vW.y * 2.0)); vec3 al = vec3(0.30, 0.31, 0.315) * (0.78 + 0.4 * n.r); float jt = 1.0 - smoothstep(0.02, 0.10, abs(fract(vW.x / 4.0 + 0.5) - 0.5) * 4.0); al = mix(al, vec3(0.16, 0.075, 0.035), smoothstep(0.5, 0.85, n2.b * 0.5 + n.g * 0.35 + 0.35 * jt) * 0.8); al *= mix(0.6, 1.0, smoothstep(0.0, 0.5, vW.y));
  float q = qPinar(vW.xz, 0.1, 0.5); al = mix(al, al * 0.28 + 0.01, max(q, 0.35 * uF) * smoothstep(0.2, 0.75, n.g + 0.3)); vec3 r = reflect(-v, N), h = normalize(v + uSolD); vec3 re = mix(vec3(0.20, 0.17, 0.14), vec3(0.50, 0.58, 0.70), smoothstep(-0.1, 0.4, r.y)); re = mix(re, vec3(1.1, 0.42, 0.10), uF * 0.6 * smoothstep(0.2, -0.6, r.z)); 
  vec3 c = al * (amb(N) + uSolC * max(0.0, dot(N, uSolD))) + re * 0.22 * (1.0 - 0.7 * q) + uSolC * 0.05 * pow(max(0.0, dot(N, h)), 26.0) * (1.0 - 0.8 * q) + al * vec3(1.0, 0.36, 0.075) * uF * 0.9 * max(0.0, -N.z * 0.5 + 0.6); vec4 A = aire(vW); gl_FragColor = vec4(c * A.a + A.rgb, 1.0); ${FIN} }` });
    const m = new THREE.Mesh(geo(B), mBio), m2 = new THREE.Mesh(mergeGeometries(po), mBio); m.name = 'bionda'; m2.name = 'bionda_postes'; m.renderOrder = m2.renderOrder = 0; G.add(m, m2); }

  // cosas sueltas del borde: piedras, cerca de alambre, hitos, señal de curva y postes de la luz (material sencillo con la luz de la escena)
  { const mCosa = new THREE.ShaderMaterial({ uniforms: { ...U, tG: { value: mGra.map } }, vertexShader: `${COM} attribute vec3 color; varying vec3 vW, vN, vC; varying vec4 vA;
#ifdef USE_INSTANCING
attribute float iB;
#endif
void main() { vec4 w = vec4(position, 1.0); vN = normal; vC = color;
#ifdef USE_INSTANCING
  w = instanceMatrix * w; vN = mat3(instanceMatrix) * normal; vC = vec3(-iB);
#endif
  w = modelMatrix * w; vN = normalize(vN); vW = w.xyz; vA = aire(vW); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tG; ${COM} varying vec3 vW, vN, vC; varying vec4 vA; void main() { vec3 N = normalize(vN), al = vC; vec4 n = texture2D(tN, vec2(vW.x + vW.z, vW.y) * 0.23); if (vC.x < 0.0) { al = texture2D(tG, (vW.xz + vW.y) * 0.5).rgb; al = mix(vec3(dot(al, vec3(0.333))), al, 0.45) * 0.95 * -vC.x * (0.7 + 0.6 * n.b); } else al *= 0.72 + 0.5 * n.r; float q = vW.z < -9.6 ? qPinar(vW.xz, 0.0, 0.5) : 0.0; al = mix(al, vec3(dot(al, vec3(0.333))) * 0.30 + 0.006, q * smoothstep(0.05, 0.45, n.g + 0.2));
  float zp = smoothstep(-9.0, -13.0, vW.z); vec3 c = al * (amb(N) + uSolC * max(0.0, dot(N, uSolD)) * mix(1.0, 0.4, uF * zp) + fuegoLuz(vW, N) * 0.8); gl_FragColor = vec4(c * vA.a + vA.rgb, 1.0); ${FIN} }` });
    PIE.malla.material = mCosa; const L = [], pinta = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); L.push(g.index ? g.toNonIndexed() : g); }, barra = (a, b, r, c, n = 5) => { const d = b.clone().sub(a), l = d.length(); pinta(new THREE.CylinderGeometry(r, r, l, n, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c); };
    const mad = [0.17, 0.135, 0.10], gris = [0.30, 0.30, 0.29], hor = [0.36, 0.34, 0.31];
    for (const x0 of [-19.5, 21.5]) { let an = null; for (let i = 0; i <= 11; i++) { const z = -1.8 + i * 2.8, x = x0 + 0.12 * (h1(i + x0) - 0.5), y = alto(x, z), le = 0.10 * (h1(i * 3 + x0) - 0.5), P = [0.42, 0.78, 1.12].map(h => V(x + le * h, y + h, z)); barra(V(x, y - 0.2, z), V(x + le, y + 1.24, z), 0.045, mad, 6); if (an) P.forEach((p, k) => barra(an[k], p, 0.006, gris, 3)); an = P; } }
    for (const x of [-58, -34, -19, 22, 46, 70]) { const y = 0; pinta(new THREE.CylinderGeometry(0.05, 0.065, 1.05, 8).translate(x, y + 0.5, CA.z1 + 0.55), (a, b) => b > 0.72 && b < 0.93 ? [0.03, 0.03, 0.03] : [0.62, 0.62, 0.60]); }
    { const x = 20.2, z = CA.z1 + 0.9, gi = -0.95, tri = (r, d, c) => { const g = new THREE.CylinderGeometry(r, r, 0.016, 3, 1).rotateX(Math.PI / 2).rotateZ(0).translate(0, 2.35, d).rotateY(gi).translate(x, 0, z); pinta(g, c); }; barra(V(x, 0, z), V(x, 2.55, z), 0.035, gris, 8); tri(0.56, 0.045, [0.50, 0.025, 0.02]); tri(0.40, 0.058, [0.66, 0.66, 0.64]);
      for (const [a, b, c, d] of [[-0.06, 2.16, -0.06, 2.34], [-0.06, 2.34, 0.05, 2.46]]) { const g = new THREE.BoxGeometry(0.045, Math.hypot(c - a, d - b) + 0.03, 0.01).rotateZ(-Math.atan2(c - a, d - b)).translate((a + c) / 2, (b + d) / 2, 0.072).rotateY(gi).translate(x, 0, z); pinta(g, [0.02, 0.02, 0.02]); } }
    let ant = null; for (const [x, z] of POSTES) { const y = alto(x, z), h = 8.6; pinta(new THREE.CylinderGeometry(0.10, 0.17, h + 0.4, 9).translate(x, y + h / 2 - 0.2, z), hor); pinta(new THREE.BoxGeometry(0.09, 0.10, 1.9).translate(x, y + h - 0.25, z), gris); const P = [-0.8, 0, 0.8].map(d => V(x, y + h - 0.02 + (d ? 0 : 0.28), z + d)); P.forEach(p => pinta(new THREE.CylinderGeometry(0.045, 0.06, 0.22, 7).translate(p.x, p.y - 0.09, p.z), [0.16, 0.09, 0.06])); if (ant) P.forEach((p, k) => { let a = ant[k]; for (let i = 1; i <= 9; i++) { const u = i / 9, b = ant[k].clone().lerp(p, u); b.y -= 0.9 * 4 * u * (1 - u) * 0.5; barra(a, b, 0.013, [0.03, 0.03, 0.03], 3); a = b; } }); ant = P; }
    { const [x, z] = POSTES[0]; barra(V(x, alto(x, z) + 8.1, z), V(x - 2.6, 0, z + 1.4), 0.012, gris, 3); pinta(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 12).translate(x + 0.02, alto(x, z) + 6.7, z + 0.36), [0.33, 0.35, 0.34]); }
    const m = new THREE.Mesh(mergeGeometries(L), mCosa); m.name = 'cosas'; m.renderOrder = 3; G.add(m); }

  // ---------------------------------------------------------------- los montes del fondo y el cielo
  for (const [ra, a, b, nie, se, w] of [[330, 16, 34, 0.42, 5.1, 0.9], [620, 42, 92, 0.66, 17.3, 0.7], [820, 70, 150, 0.82, 31.7, 0.5]]) { const p = [], d = [], ix = [], n = 300; for (let i = 0; i <= n; i++) { const u = i / n, an = (u - 0.46) * 2.6, k = cl(0.64 * fb(u * 6 + se, 1.3) + 0.24 * fb(u * 19 + se, 4.1) + 0.12 * fb(u * 63 + se, 9.7)), y = a + (b - a) * sm(0.24, 0.74, k) + (ra < 400 ? 1.6 * n2(u * 700, se) : 0.6 * n2(u * 500, se)), x = Math.sin(an) * ra, z = -Math.cos(an) * ra; p.push(x, -12, z, x, y, z); d.push(u * ra * 2.6, 0, y, u * ra * 2.6, 1, y); if (i < n) { const j = i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(d, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uN: { value: nie }, uS: { value: se } }, side: THREE.DoubleSide, vertexShader: `attribute vec3 aM; varying vec3 vM; varying float vY; void main() { vM = aM; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uN, uS; ${COM} varying vec3 vM; varying float vY; void main() { vec2 q = vec2(vM.x, vY * 1.9); vec4 a = texture2D(tN, q * 0.0021 + uS), b = texture2D(tN, q * 0.013 + uS), e = texture2D(tN, q * 0.052); vec3 bo = vec3(0.052, 0.064, 0.034) * (0.35 + 0.8 * b.r + 0.6 * e.b), ca = vec3(0.34, 0.27, 0.17) * (0.7 + 0.5 * b.g); vec3 c = mix(bo, ca, smoothstep(0.58, 0.72, a.g + 0.25 * (b.b - 0.5))) * 1.5; float pie = 1.0 - smoothstep(0.1, 0.9, vY / max(vM.z, 1.0)); gl_FragColor = vec4(mix(c, uBruma, clamp(uN + (1.0 - uN) * 0.55 * pie, 0.0, 1.0)), 1.0); ${FIN} }` })); m.frustumCulled = false; m.renderOrder = 7; m.name = 'monte'; G.add(m); }
  // nubes de verdad: cúmulos recortados de la foto del cielo (la claridad los separa del azul), en un atlas de 2 × 2
  const NUB = [[1430, 1160, 920, 390], [2740, 1185, 970, 430], [6280, 1385, 1110, 440], [40, 1560, 720, 300]], tNub = (() => { const c = lienzo(2048, 1024), x = c.getContext('2d', { willReadFrequently: true }); NUB.forEach(([a, b, w, h], k) => { const ox = (k % 2) * 1024, oy = (k >> 1) * 512, q = lienzo(1024, 512), y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(cielo, a, b, w, h, 0, 0, 1024, 512); const D = y.getImageData(0, 0, 1024, 512), d = D.data;
      for (let j = 0; j < 512; j++) { const bl = (() => { let s = 0, n = 0; for (const i of [4, 20, 1003, 1019]) { const o = (j * 1024 + i) * 4; s += (d[o + 2] - d[o]) / Math.max(1, d[o + 2]); n++; } return s / n; })(); for (let i = 0; i < 1024; i++) { const o = (j * 1024 + i) * 4, s = (d[o + 2] - d[o]) / Math.max(1, d[o + 2]), bor = sm(0, 60, i) * sm(1023, 963, i) * sm(0, 50, j) * sm(511, 461, j), al = sm(bl * 0.93, bl * 0.35, s) * bor, l = 0.3 * d[o] + 0.55 * d[o + 1] + 0.15 * d[o + 2]; d[o] = l; d[o + 1] = l; d[o + 2] = l; d[o + 3] = al * 255; } } y.putImageData(D, 0, 0); x.drawImage(q, ox, oy); }); const D = x.getImageData(0, 0, 2048, 1024).data, a = new Uint8Array(2048 * 1024 * 4); for (let j = 0; j < 1024; j++) for (let i = 0; i < 2048; i++) { const o = (j * 2048 + i) * 4, p = ((1023 - j) * 2048 + i) * 4; a[p] = D[o]; a[p + 1] = D[o + 3]; a[p + 2] = 0; a[p + 3] = 255; } const t = new THREE.DataTexture(a, 2048, 1024); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  // [ficha, azimut del centro (° a la derecha de −Z), altura (°), ancho (°), espejo, fuerza]
  const PN = [[0, 27, 20.5, 20, 1, 0.9], [1, -3, 24.5, 17, 1, 0.85], [2, 11, 14.0, 15, -1, 0.7], [3, 33, 11.5, 12, 1, 0.6], [3, -14, 14.5, 13, -1, 0.65], [2, 52, 17, 22, 1, 0.8], [1, -32, 19, 20, -1, 0.8]];
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...U, tNu: { value: tNub }, uP: { value: PN.map(n => new THREE.Vector4(n[0], n[1], n[2], n[3])) }, uE: { value: PN.map(n => new THREE.Vector2(n[4], n[5])) } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * 0.999999; }`,
    fragmentShader: `uniform sampler2D tNu; uniform vec4 uP[${PN.length}]; uniform vec2 uE[${PN.length}]; ${COM} varying vec3 vD; void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1.0, 1.0))), az = degrees(atan(d.x, -d.z));
  vec3 c = mix(uBruma, vec3(0.33, 0.52, 0.86), smoothstep(-1.0, 16.0, el)); c = mix(c, vec3(0.135, 0.27, 0.62), smoothstep(8.0, 62.0, el)); c += vec3(0.10, 0.085, 0.05) * exp(-max(0.0, el) / 7.0);
  for (int k = 0; k < ${PN.length}; k++) { vec2 r = vec2((az - uP[k].y) * cos(radians(el)) * uE[k].x, (el - uP[k].z)) / vec2(uP[k].w, uP[k].w * 0.42) + 0.5; if (r.x > 0.0 && r.x < 1.0 && r.y > 0.0 && r.y < 1.0) { vec2 u = (vec2(mod(uP[k].x, 2.0), 1.0 - floor(uP[k].x / 2.0)) + r) * 0.5; vec2 q = texture2D(tNu, u).rg; vec3 nu = mix(vec3(0.36, 0.42, 0.52), vec3(0.78, 0.78, 0.77), smoothstep(0.52, 0.93, q.x)); c = mix(c, mix(nu, c, 0.12), q.y * uE[k].y); } }
  gl_FragColor = vec4(c, 1.0); ${FIN} }` })); cupula.frustumCulled = false; cupula.renderOrder = 9; cupula.name = 'cielo'; G.add(cupula);
  marca('fondo');

  // ---------------------------------------------------------------- el instante
  const F2t = S.TB.f2, dsm = x => x * x * (3 - 2 * x);
  function set(t, c = cam) { U.uT.value = t; U.uR.value = S.reloj(t); { const q = S.quemado(t); U.uQ.value = mx(0.19, 1, q); U.uB.value = 4 * q * (1 - q); } U.uF.value = cl((S.fuego1(t) - 0.05) / 0.95); U.uT2.value = t - F2t; U.uCopa.value = sm(S.TB.copa + 0.5, S.TB.copa + 4, t); if (c) { c.updateMatrixWorld(); recorta(c); } }
  const quemar = (x, z, t, alt = 0) => { if (z < -9) { const th = 0.42 * alt + 0.36 * fb(x * 0.07, z * 0.07) + 0.11; return dsm(cl((mx(0.19, 1, S.quemado(t)) * 1.34 - th) / 0.34)); }
    const dx = x + 3.2, d = cl(Math.abs(dx) / (dx < 0 ? -3.2 - F2.x0 : F2.x1 + 3.2)); if (x < F2.x0 - 0.8 || x > F2.x1 + 0.8 || z < F2.z0 - 0.7 || z > F2.z1 + 1) return 0; return sm(0, 1.5, t - F2t - 0.9 * (1 - Math.cbrt(1 - d)) - 0.1 * Math.abs(z - 32.2) - 0.25 - 3.2 * alt); };
  window.DBG_PAISAJE = LOG; set(0);
  return { G, set, quemar, U };
}
