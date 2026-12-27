// LA LONA GIGANTE DE LA OFERTA, en la medianera de al lado (SIT.LONA): la venta del vídeo.
//   const L = await makeLona(THREE, R, { scene, E, S, T, cam, SIT })  → { G, set(t, cam), centro(t) }
// Marco propio (G): origen en el centro del borde de arriba; +X hacia la derecha de quien la mira (+Z del mundo), +Y arriba, +Z hacia el dron (−X del mundo). La pared está en z = −0,1.
//   S.lona(t) 0 → 1 → 0: metros de tela desenrollada. El rollo rueda (gira lo que baja / radio) y adelgaza; al final queda el tubo de lastre.
//   TB.precio: «75 €» en letras corpóreas, colgadas de dos cables de los pescantes de la azotea: caen, GOLPEAN la tela en TB.precio + HIT, rebotan, y el golpe corre por la tela como una onda.
// La tela se mueve en el sombreador de vértices (dz) con números que salen de t; la sombra de las letras sobre la tela se calcula en su sombreador (el sol, E.dir): no depende del mapa de sombras.
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cl, mx, sm } from './estado.js';

const HIT = 0.07;                                                          // el golpe, después de TB.precio
const DISENO = {                                                           // metros desde el borde de arriba de la lona (alto 18,6, ancho 13)
  elite: { base: 3.72, alto: 2.05 }, bomberos: { base: 6.72, alto: 2.5, ancho: 11.7 },
  franja: { y0: 7.42, y1: 9.62 }, temario: { base: 9.31, alto: 1.58, ancho: 11.6 }, hueco: { y0: 10.25, y1: 17.55 },
  precio: { x: 0.48, y: 13.72, alto: 5.8, ancho: 11.3 }, corte: 9.9,                // la lámina de arriba acaba en «corte» y sigue la de abajo
};
const rn = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };

export async function makeLona(THREE, R, ctx) {
  const { E, S, T, SIT } = ctx, TB = S.TB, Q = SIT.LONA, W = Q.z1 - Q.z0, H = Q.y1 - Q.y0, G = new THREE.Group(); G.name = 'lona';
  G.position.set(Q.x, Q.y1, (Q.z0 + Q.z1) / 2); G.rotation.y = -Math.PI / 2; G.updateMatrixWorld(true);
  const sol = E.dir.clone().transformDirection(G.matrixWorld.clone().invert()), AZ = SIT.CASA.alto - Q.y1;       // el sol en el marco de la lona · la azotea, sobre el borde de arriba
  await Promise.all([document.fonts.load('40px Bebas'), document.fonts.load('900 40px Inter')]).catch(() => 0);
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const tx = (c, srgb = true, an = 2) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

  // ---------------------------------------------------------------- la impresión: dos láminas de 2048 de ancho (157 px por metro)
  const PX = 2048 / W, ROJO = '#c20a12', ROJO2 = '#9c060d', ORO = '#ffb703', BLANCO = '#f8f6f0', D = DISENO;
  const texto = (x, s, X, base, alto, ancho, color, o = {}) => {                                                 // Bebas: la mayúscula mide 0,7 em. ancho = 0: el natural
    const f = alto * PX / 0.7; x.save(); x.font = `${f}px Bebas`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = `${(o.sep ?? 0.02) * f}px`;
    const m = x.measureText(s), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, k = ancho ? ancho * PX / (r - l) : 1; x.translate(X * PX - k * (l + r) / 2, base * PX); x.scale(k, 1); x.lineJoin = 'round';
    x.fillStyle = color; x.strokeStyle = color; x.lineWidth = (o.gordo ?? 0.014) * f; x.fillText(s, 0, 0); x.strokeText(s, 0, 0); x.restore(); return (r - l) * k / PX;
  };
  const lamina = (y0, y1, dibuja) => {
    const h = Math.round((y1 - y0) * PX), [c, x] = lienzo(2048, h); x.save(); x.translate(0, -y0 * PX);
    const g = x.createLinearGradient(0, 0, 0, H * PX); g.addColorStop(0, '#cf0d15'); g.addColorStop(0.5, ROJO); g.addColorStop(1, '#ab080f'); x.fillStyle = g; x.fillRect(0, 0, 2048, H * PX + 4);
    dibuja(x);
    // lo que es de la tela: dobladillo con su pespunte, soldaduras de los paños, ollaos de latón y mugre de los bordes
    const w = W * PX, hh = H * PX, b = 0.30 * PX; x.fillStyle = 'rgba(60,0,4,0.20)'; x.fillRect(0, 0, w, b); x.fillRect(0, hh - b, w, b); x.fillRect(0, 0, b, hh); x.fillRect(w - b, 0, b, hh);
    x.strokeStyle = 'rgba(255,205,195,0.42)'; x.lineWidth = 2.2; x.setLineDash([13, 8]); for (const d of [0.27, 0.05]) x.strokeRect(d * PX, d * PX, w - 2 * d * PX, hh - 2 * d * PX); x.setLineDash([]);
    for (let i = 1; i < 4; i++) { const X = i * w / 4; x.fillStyle = 'rgba(40,0,3,0.16)'; x.fillRect(X - 5, 0, 10, hh); x.fillStyle = 'rgba(255,235,225,0.13)'; x.fillRect(X + 5, 0, 3, hh); }
    for (const [X, Y] of ollaos) { x.fillStyle = 'rgba(30,0,2,0.5)'; x.beginPath(); x.arc(X * PX - 3, Y * PX + 5, 15, 0, 7); x.fill(); x.fillStyle = '#d9c489'; x.beginPath(); x.arc(X * PX, Y * PX, 13.5, 0, 7); x.fill(); x.fillStyle = '#241512'; x.beginPath(); x.arc(X * PX, Y * PX, 6.5, 0, 7); x.fill(); }
    x.restore(); x.globalCompositeOperation = 'multiply';                                                           // aguas de la tinta, polvo escurrido y grano (muy suaves: no ensucian las letras)
    for (let i = 0; i < 90; i++) { const X = rn(i, y0) * 2048, Y = rn(i, 2 + y0) * h, r = 120 + 380 * rn(i, 3); const q = x.createRadialGradient(X, Y, 0, X, Y, r), a = 0.035 + 0.04 * rn(i, 4); q.addColorStop(0, `rgba(120,96,84,${a})`); q.addColorStop(1, 'rgba(120,96,84,0)'); x.fillStyle = q; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 46; i++) { const X = rn(i, 5) * 2048, a = 0.03 + 0.06 * rn(i, 6), w2 = 3 + 16 * rn(i, 7); const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(105,82,70,${a})`); q.addColorStop(0.35 + 0.5 * rn(i, 8), 'rgba(105,82,70,0)'); x.fillStyle = q; x.fillRect(X, 0, w2, h); }
    x.globalCompositeOperation = 'source-over'; return tx(c);
  };
  const PASO = 2.225, ollaos = []; for (let i = 0; i <= 8; i++) for (const s of [0.155, W - 0.155]) ollaos.push([s, 0.4 + i * PASO]); for (let i = 1; i < 6; i++) for (const y of [0.155, H - 0.155]) ollaos.push([0.155 + i * (W - 0.31) / 6, y]);
  const c0 = W / 2, tA = lamina(0, D.corte, x => {
    const w = texto(x, 'ÉLITE', c0, D.elite.base, D.elite.alto, 0, BLANCO, { sep: 0.05 }), y = D.elite.base - D.elite.alto * 0.5;
    for (const s of [-1, 1]) for (const [d, a, col] of [[-0.42, 0.34, ORO], [0.08, 0.34, ORO]]) { x.fillStyle = col; const x0 = c0 + s * (w / 2 + 0.55), x1 = c0 + s * 5.85, sk = 0.22 * s; x.beginPath(); x.moveTo((x0 + sk) * PX, (y + d) * PX); x.lineTo((x1 + sk * 0) * PX, (y + d) * PX); x.lineTo(x1 * PX, (y + d + a) * PX); x.lineTo(x0 * PX, (y + d + a) * PX); x.fill(); }      // las dos bandas amarillas, como las del chaquetón
    texto(x, 'BOMBEROS', c0, D.bomberos.base, D.bomberos.alto, D.bomberos.ancho, BLANCO, { sep: 0.025 });
    x.fillStyle = ORO; x.fillRect(0.30 * PX, D.franja.y0 * PX, (W - 0.60) * PX, (D.franja.y1 - D.franja.y0) * PX); x.fillStyle = '#1c0a08'; x.fillRect(0.30 * PX, (D.franja.y0 - 0.09) * PX, (W - 0.60) * PX, 0.09 * PX); x.fillRect(0.30 * PX, D.franja.y1 * PX, (W - 0.60) * PX, 0.09 * PX);
    texto(x, 'TODO EL TEMARIO', c0, D.temario.base, D.temario.alto, D.temario.ancho, '#1c0a08', { sep: 0.02 });
  });
  const tB = lamina(D.corte, H, x => {                                                                              // el hueco que pide el precio: panel más oscuro con su marco de trazos
    const a = 0.72, y0 = D.hueco.y0 * PX, y1 = D.hueco.y1 * PX, x0 = a * PX, x1 = (W - a) * PX, r = 0.5 * PX; x.fillStyle = ROJO2; x.beginPath(); x.roundRect(x0, y0, x1 - x0, y1 - y0, r); x.fill();
  });
  const PM = 1536 / W, PH = D.hueco.y1 - D.hueco.y0 + 0.4, [cP, xP] = lienzo(1536, Math.round(PH * PM)); { xP.fillStyle = '#000'; xP.fillRect(0, 0, 1536, cP.height); xP.strokeStyle = '#fff'; xP.lineWidth = 0.09 * PM; xP.setLineDash([0.62 * PM, 0.40 * PM]); xP.beginPath(); xP.roundRect(0.72 * PM, 0.2 * PM, (W - 1.44) * PM, (PH - 0.4) * PM, 0.5 * PM); xP.stroke(); const f = 3.3 * PM / 0.7; xP.font = `${f}px Bebas`; xP.textAlign = 'center'; xP.fillStyle = '#fff'; xP.fillText('POR…', 768, cP.height / 2 + 0.35 * f); }      // el marco de trazos y «POR…»: los tapa y los barre el golpe
  const tP = tx(cP, false, 1);

  // ---------------------------------------------------------------- arrugas y dobleces (mapa de normales de 7 px por decímetro… hecho de alturas)
  const NW = 640, NH = Math.round(NW * H / W), alt = new Float32Array(NW * NH), m2 = NW / W;
  const pone = (X0, Y0, r, f) => { const a = Math.max(0, Math.floor((X0 - r) * m2)), b = Math.min(NW - 1, Math.ceil((X0 + r) * m2)), c = Math.max(0, Math.floor((Y0 - r) * m2)), d = Math.min(NH - 1, Math.ceil((Y0 + r) * m2)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) alt[j * NW + i] += f((i + 0.5) / m2 - X0, (j + 0.5) / m2 - Y0); };
  ollaos.forEach(([X, Y], n) => { const izq = X < 1 ? 1 : X > W - 1 ? -1 : 0, ab = Y < 1 ? 1 : Y > H - 1 ? -1 : 0, a0 = izq ? (izq > 0 ? 0 : Math.PI) : ab * Math.PI / 2, r = 1.5 + 0.9 * rn(n); pone(X, Y, r, (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) - a0, s = Math.cos(a) > 0 ? 1 : 0; return s * 0.020 * Math.sin(Math.atan2(Math.sin(a), Math.cos(a)) * (7 + 4 * rn(n, 1)) + 6 * rn(n, 2)) * Math.pow(Math.max(0, 1 - q / r), 1.5) * Math.min(1, q / 0.25); }); });      // abanicos de tirantez en cada ollao
  for (let k = 0; k < 74; k++) { const X = rn(k, 10) * W, Y = rn(k, 11) * H, a = (rn(k, 12) - 0.5) * 0.7 + (rn(k, 15) > 0.7 ? 1.2 : 0), l = 0.7 + 1.9 * rn(k, 13), g = 0.035 + 0.05 * rn(k, 14), am = 0.007 * (rn(k, 16) > 0.5 ? 1 : -1), ca = Math.cos(a), sa = Math.sin(a); pone(X, Y, l, (u, v) => { const p = u * ca + v * sa, q = -u * sa + v * ca + 0.05 * Math.sin(p * 2 + k); return am * Math.exp(-(q * q) / (g * g)) * Math.max(0, 1 - (p * p) / (l * l)); }); }      // marcas de haber estado enrollada
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const X = (i + 0.5) / m2, Y = (j + 0.5) / m2; let h = 0; const d = Math.min(X, W - X, Y, H - Y); h += 0.010 * sm(0.33, 0.28, d); for (let q = 1; q < 4; q++) h += 0.007 * sm(0.055, 0.03, Math.abs(X - q * W / 4)); h += 0.004 * Math.sin(Y * 5.1 + 0.8 * Math.sin(X * 1.3)) * Math.sin(X * 0.9 + 2) + 0.0012 * (rn(i, j) - 0.5); alt[j * NW + i] += h; }
  const nd = new Uint8Array(NW * NH * 4); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = (a, b) => alt[Math.min(NH - 1, Math.max(0, b)) * NW + Math.min(NW - 1, Math.max(0, a))], dx = (q(i + 1, j) - q(i - 1, j)) * m2 / 2, dy = (q(i, j + 1) - q(i, j - 1)) * m2 / 2, o = (j * NW + i) * 4; nd[o] = cl(-dx * 1.6 * 0.5 + 0.5) * 255; nd[o + 1] = cl(dy * 1.6 * 0.5 + 0.5) * 255; nd[o + 2] = 255; nd[o + 3] = 255; }
  const tN = new THREE.DataTexture(nd, NW, NH); tN.magFilter = THREE.LinearFilter; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.generateMipmaps = true; tN.anisotropy = 1; tN.needsUpdate = true;

  // ---------------------------------------------------------------- las letras del precio
  const F = new Font(await new TTFLoader().loadAsync(new URL('../../../engine/fonts/BebasNeue-Regular.ttf', import.meta.url).href)), P5 = D.precio, FONDO = 0.62, BISEL = 0.07;
  const cifras = (() => {                                                                                             // «75 €»: contornos de Bebas, engordados con el bisel
    const forma = s => F.generateShapes(s, 100), caj = L => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const s of L) for (const p of s.getPoints(4)) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); } return [a, b, c, d]; };
    const h = caj(forma('H')), alto = h[3] - h[2], S0 = []; let x = 0; for (const [c, sep] of [['7', 0.075], ['5', 0.16], ['€', 0]]) { const s = forma(c), q = caj(s); S0.push(...s.map(z => [z, x - q[0]])); x += q[1] - q[0] + sep * alto; }
    const k = (P5.alto - 2 * BISEL) / alto, kx = (P5.ancho - 2 * BISEL) / x;
    return mergeGeometries(S0.map(([s, dx]) => { const T2 = p => new THREE.Vector2((p.x + dx - x / 2) * kx, (p.y - (h[2] + h[3]) / 2) * k), e = s.extractPoints(12), n = new THREE.Shape(e.shape.map(T2)); n.holes = e.holes.map(q => new THREE.Path(q.map(T2))); return new THREE.ExtrudeGeometry(n, { depth: FONDO - BISEL, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL, bevelSegments: 2, curveSegments: 1 }); }));
  })();
  { const n = cifras.attributes.normal, p = cifras.attributes.position, c = new Float32Array(n.count * 3), am = new THREE.Color(ORO).multiplyScalar(1.18), cl2 = new THREE.Color('#ffce3a'), os = new THREE.Color('#2a1210'); for (let i = 0; i < n.count; i++) { const z = n.getZ(i), q = z > 0.95 ? am : z > 0.15 && p.getZ(i) > FONDO / 2 ? cl2 : os; c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } cifras.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const SX = P5.ancho + 1.2, SY = P5.alto + 1.2, [cS, xS] = lienzo(1024, 512); xS.fillStyle = '#000'; xS.fillRect(0, 0, 1024, 512); xS.fillStyle = xS.strokeStyle = '#fff'; { const p = cifras.attributes.position, n = cifras.attributes.normal; xS.beginPath(); for (let i = 0; i < p.count; i += 3) { if (n.getZ(i) < 0.9 || n.getZ(i + 1) < 0.9) continue; for (let k = 0; k < 3; k++) xS[k ? 'lineTo' : 'moveTo']((p.getX(i + k) / SX + 0.5) * 1024, (0.5 - p.getY(i + k) / SY) * 512); xS.closePath(); } xS.fill(); xS.lineWidth = 6; xS.stroke(); } const tS = tx(cS, false, 1);

  // la luz del cielo sobre la tela: la integral del HDRI hecha UNA vez para tres normales (y lineal entre ellas), en vez de dos lecturas del entorno por píxel
  const cielo = (() => {
    const { data, width: w, height: h } = E.hdr.image, giroY = ctx.scene.environmentRotation.y, k = ctx.scene.environmentIntensity, ns = [[0, 0, 1], [0.5, 0, 0.866], [0, 0.5, 0.866]].map(n => new THREE.Vector3(...n).transformDirection(G.matrixWorld)), E3 = ns.map(() => new THREE.Vector3()), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = 8;
    for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) { const phi = ((x + 0.5) / w - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / h) * Math.PI, dO = (2 * Math.PI / w) * (Math.PI / h) * Math.cos(th) * P * P, i = (y * w + x) * 4; d.set(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi)).applyAxisAngle(Y, giroY); ns.forEach((n, q) => { const c = n.dot(d); if (c > 0) { const a = c * dO * k; E3[q].x += data[i] * a; E3[q].y += data[i + 1] * a; E3[q].z += data[i + 2] * a; } }); }
    return { e0: E3[0], ex: E3[1].sub(E3[0]).multiplyScalar(2), ey: E3[2].sub(E3[0]).multiplyScalar(2) };
  })();

  // ---------------------------------------------------------------- la tela
  const U = { tA: { value: tA }, tB: { value: tB }, tP: { value: tP }, tN: { value: tN }, tS: { value: tS }, uL: { value: 0.1 }, uT: { value: 0 }, uC: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector4() }, uSol: { value: sol }, uPl: { value: new THREE.Vector4(0, 0, 9, 0) }, uE0: { value: cielo.e0 }, uEx: { value: cielo.ex }, uEy: { value: cielo.ey } };
  // uL largo · uT reloj del viento · uC: caída (fuerza, fase), vuelo del borde de abajo, tirantez · uO: latigazo (dónde va, fuerza) · uR: onda del golpe (radio, fuerza, hoyo) · uPl: letras (x, y, z de su espalda, cuánto hay) · uK: tapa del «POR…», giro
  const GL = /* glsl */`uniform float uL, uT; uniform vec4 uC, uO, uR; const float MW = ${(W / 2).toFixed(3)}, MH = ${H.toFixed(3)};
    float dz(vec2 p){ float x=p.x/MW, e=1.-.88*x*x*x*x, v=p.y/uL, top=smoothstep(0.,1.6,p.y), bot=smoothstep(0.,1.3,uL-p.y);
      float d = e*top*bot*(.11*sin(.52*p.x+.40*p.y-1.9*uT)+.07*sin(.93*p.x-.33*p.y+1.35*uT+1.)+.028*sin(1.7*p.x+.9*p.y-2.7*uT));
      d += uC.x*top*smoothstep(0.,2.2,uL-p.y)*(.42*sin(p.y*1.05-uC.y+.5*sin(p.x*.42+uC.y*.3))+.16*sin(p.y*2.3-uC.y*1.7+p.x*.55));
      d += uC.z*v*sqrt(v)*(1.+.16*sin(p.x*.6+1.3));
      float q=(p.y-uO.x)/1.25; d += uO.y*top*exp(-q*q)*(.8+.2*sin(p.x*.8+2.));
      vec2 c=(p-vec2(0.,${P5.y.toFixed(3)}))/vec2(1.22,1.); float r=length(c), w=(r-uR.x)/1.05; d += uR.y*mix(1.,e,.75)*top*smoothstep(.1,1.5,uL-p.y)*exp(-w*w)*cos((r-uR.x)*1.9); d -= uR.z*exp(-r*r/14.);
      d += .25; d = .06+.5*(d-.06+sqrt((d-.06)*(d-.06)+.012)); return d; }`;
  const mt = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mt.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GL}\nvarying vec2 vP; varying float vD; varying vec3 vTx, vTy;`)
      .replace('#include <beginnormal_vertex>', `vec2 mP = vec2(position.x, -position.y * uL); float d0 = dz(mP), h0 = .07; vec3 objectNormal = normalize(vec3(-(dz(mP + vec2(h0, 0.)) - d0) / h0, (dz(mP + vec2(0., min(h0, uL - mP.y + h0))) - d0) / h0, 1.)); vTx = normalMatrix * vec3(1., 0., 0.); vTy = normalMatrix * vec3(0., 1., 0.);`)
      .replace('#include <begin_vertex>', `float mt0 = mP.y * (uL > MH ? MH / uL : 1.), on = abs(mP.x) / MW, fe = sin(3.14159 * (mt0 - .4) / ${PASO.toFixed(3)}); vec3 transformed = vec3(mP.x - sign(mP.x) * .085 * fe * fe * uC.w * on * on * on * on * on * on, -mP.y, d0); vP = vec2(mP.x / (2. * MW) + .5, mt0); vD = d0;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP; varying float vD; varying vec3 vTx, vTy; uniform sampler2D tA, tB, tP, tN, tS; uniform vec4 uPl, uK; uniform vec3 uSol; uniform vec3 uE0, uEx, uEy; float sR = 1., sB = 0.;
      float letra(vec2 p, float b){ vec2 q = (p - uPl.xy) / vec2(${SX.toFixed(3)}, ${SY.toFixed(3)}); q = vec2(q.x * uK.z - q.y * uK.w, q.x * uK.w + q.y * uK.z) + .5; return q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? 0. : texture2D(tS, q, b).r; }`)
      .replace('#include <map_fragment>', `
        float yA = vP.y / ${D.corte.toFixed(3)}, yB = (vP.y - ${D.corte.toFixed(3)}) / ${(H - D.corte).toFixed(3)}; vec2 gx = dFdx(vP), gy = dFdy(vP); vec2 ea = vec2(1., -1. / ${D.corte.toFixed(3)}), eb = vec2(1., -1. / ${(H - D.corte).toFixed(3)});
        vec3 im = yA < 1. ? textureGrad(tA, vec2(vP.x, 1. - yA), gx * ea, gy * ea).rgb : textureGrad(tB, vec2(vP.x, 1. - yB), gx * eb, gy * eb).rgb;
        vec2 qp = vec2(vP.x, 1. - (vP.y - ${(D.hueco.y0 - 0.2).toFixed(3)}) / ${PH.toFixed(3)}); if (uK.x > 0. && qp.x > 0. && qp.x < 1. && qp.y > 0. && qp.y < 1.) im = mix(im, vec3(.94, .92, .87), texture2D(tP, qp).r * uK.x);
        if (!gl_FrontFacing) im = vec3(.62, .58, .54); diffuseColor.rgb *= im * 1.16;
        vec2 pm = vec2((vP.x - .5) * ${W.toFixed(3)}, -vP.y); if (uPl.w > .5) { vec2 k = uSol.xy / uSol.z; float z0 = max(0., uPl.z - vD), pa = z0 * .35; float a = 0.; vec2 le = abs(pm + k * (z0 + .3) - uPl.xy); if (le.x < 7.2 && le.y < 5.) for (int i = 0; i < 4; i++) { a = max(a, letra(pm + k * (z0 + ${(FONDO / 3).toFixed(4)} * float(i)), pa)); if (a > .98) break; } sR = 1. - a; sB = letra(pm + vec2(.0, .12), 5.2) * smoothstep(3., .2, z0); }`)
      .replace('#include <normal_fragment_maps>', `vec2 nn = (texture2D(tN, vec2(vP.x, vP.y / ${H.toFixed(3)})).rg - .5) * 1.25; normal = normalize(normal + (vTx * nn.x + vTy * nn.y) * (gl_FrontFacing ? 1. : -1.));`)
      .replace('#include <lights_fragment_maps>', `vec3 eC = max(vec3(0.), uE0 + uEx * dot(normal, vTx) + uEy * dot(normal, vTy)); irradiance += eC;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directDiffuse *= sR; reflectedLight.indirectDiffuse *= 1. - .45 * sB;
        #if NUM_DIR_LIGHTS > 0
        { vec3 hv = normalize(directionalLights[0].direction + normalize(vViewPosition)); float nh = max(0., dot(normal, hv)); reflectedLight.directDiffuse += directionalLights[0].color * sR * .016 * pow(nh, 26.); }      // el brillo satinado del PVC en las crestas
        #endif
        reflectedLight.indirectDiffuse += eC * .010;`);
  };
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(W, 1, 72, 150).translate(0, -0.5, 0), mt); tela.name = 'tela'; tela.frustumCulled = false; tela.receiveShadow = false; tela.castShadow = false; G.add(tela);
  const sombraPared = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0x0b0e16, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sombraPared.position.z = -0.075; sombraPared.renderOrder = 1; G.add(sombraPared);

  // ---------------------------------------------------------------- el rollo, el tubo de arriba, los pescantes, los cabos
  const EN = 0.012 / Math.PI, RN = 0.10, radio = L => Math.sqrt(RN * RN + Math.max(0, H - L) * EN), giro = L => (radio(0) - radio(L)) * 2 / EN;                // r² = r0² + lo que queda · e / π
  const [cR, xR] = lienzo(1024, 256); xR.fillStyle = '#bdb6ac'; xR.fillRect(0, 0, 1024, 256); for (let i = 0; i < 240; i++) { const y = rn(i, 20) * 256; xR.fillStyle = rn(i, 21) > 0.5 ? `rgba(60,50,45,${0.05 + 0.14 * rn(i, 22)})` : `rgba(255,250,240,${0.06 + 0.14 * rn(i, 22)})`; xR.fillRect(rn(i, 23) * 1024 - 100, y, 120 + 500 * rn(i, 24), 1 + 4 * rn(i, 25)); } xR.fillStyle = 'rgba(120,20,20,0.55)'; xR.fillRect(0, 100, 1024, 7); for (const q of [256, 512, 768]) { xR.fillStyle = 'rgba(50,40,36,0.35)'; xR.fillRect(q - 3, 0, 5, 256); } const tR = tx(cR, true, 2); tR.wrapS = tR.wrapT = THREE.RepeatWrapping; tR.repeat.set(1, 1);
  const [cE, xE] = lienzo(256, 256); xE.fillStyle = '#8f2a26'; xE.fillRect(0, 0, 256, 256); xE.strokeStyle = '#e6ddd0'; xE.lineWidth = 3.4; xE.beginPath(); for (let a = 0; a < 90; a += 0.12) { const r = 40 + 88 * a / 90; xE.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } xE.stroke(); xE.fillStyle = '#77797c'; xE.beginPath(); xE.arc(128, 128, 42, 0, 7); xE.fill(); xE.fillStyle = '#101112'; xE.beginPath(); xE.arc(128, 128, 31, 0, 7); xE.fill();
  const std = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), acero = std(0x8d9196, 0.42, 0.75), gris = std(0x3b3f43, 0.6, 0.4), cuerda = std(0xe9e2d2, 0.9);
  const rollo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W - 0.02, 36, 1).rotateZ(-Math.PI / 2), [std(0xffffff, 0.75, 0, { map: tR }), std(0xffffff, 0.8, 0, { map: tx(cE) }), std(0xffffff, 0.8, 0, { map: tx(cE) })]); { const uv = rollo.geometry.attributes.uv; for (let i = 0; i < 37 * 2; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); } rollo.castShadow = true; G.add(rollo);
  const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, W + 0.36, 16).rotateZ(Math.PI / 2), acero); nucleo.castShadow = true; G.add(nucleo);
  const fijos = [], cil = (r, l, x, y, z, rx = 0, rz = 0, r2 = r) => fijos.push(new THREE.CylinderGeometry(r2, r, l, 12).rotateX(rx).rotateZ(rz).translate(x, y, z)), cj = (a, b, c, x, y, z) => fijos.push(new THREE.BoxGeometry(a, b, c).translate(x, y, z).toNonIndexed());
  cil(0.07, W + 0.3, 0, 0.03, 0.17, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const X = -W / 2 + 0.1 + i * (W - 0.2) / 5; cj(0.10, 0.30, 0.03, X, 0.03, -0.085); cj(0.06, 0.06, 0.30, X, 0.03, 0.05); }
  const LUG = 5.05, YB = AZ + 1.15, ZB = 1.5; for (const s of [-1, 1]) { cj(0.16, 1.35, 0.16, s * LUG, AZ + 0.55, -0.55); cj(0.13, 0.13, 2.3, s * LUG, YB, 0.45); fijos.push(new THREE.BoxGeometry(0.09, 0.09, 1.25).rotateX(-0.72).translate(s * LUG, AZ + 0.80, -0.02).toNonIndexed()); cil(0.17, 0.10, s * LUG, YB - 0.10, ZB, 0, Math.PI / 2); cj(0.5, 0.06, 0.7, s * LUG, AZ - 0.02, -0.6); }
  const herr = new THREE.Mesh(mergeGeometries(fijos.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), gris); herr.castShadow = true; G.add(herr);
  const lat = ollaos.filter(o => o[0] < 1 || o[0] > W - 1), cabos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6).translate(0, 0.5, 0), cuerda, lat.length), argollas = new THREE.InstancedMesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), acero, lat.length); G.add(cabos, argollas); cabos.frustumCulled = argollas.frustumCulled = false;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), ARR = new THREE.Vector3(0, 1, 0); lat.forEach(([X, Y], i) => argollas.setMatrixAt(i, m4.makeTranslation((X < 1 ? -1 : 1) * (W / 2 + 0.42), -Y + 0.16, -0.05)));

  // ---------------------------------------------------------------- «75 €»: chapa pintada (cara amarilla, canto oscuro) sobre dos tubos, colgada de dos cables
  const uD = { value: new THREE.Vector4(-9, 0, 0, 0) }, mc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.0, envMapIntensity: 1 });
  mc.onBeforeCompile = s => { s.uniforms.uD = uD; s.uniforms.tN = { value: tN };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vZn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vZn = normal.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vZn; uniform vec4 uD; uniform sampler2D tN; float cara;')
      .replace('#include <color_fragment>', `#include <color_fragment>\ncara = smoothstep(.9, .98, vZn); vec2 su = texture2D(tN, vO.xy * vec2(.031, .023) + .37).rg - .5; diffuseColor.rgb *= 1. + cara * (.05 * (vO.y / ${(P5.alto / 2).toFixed(2)}) + su.x * .5);`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + vec3(su * .10 * cara, 0.));')
      .replace('#include <emissivemap_fragment>', `float g0 = vO.x + vO.y * .55 - uD.x + su.x * .5, g1 = exp(-pow(abs(g0) / .42, 4.)) + .8 * exp(-pow(abs(g0 - .95) / .11, 4.)); totalEmissiveRadiance += vec3(1., .96, .86) * g1 * uD.y * smoothstep(.2, .7, vZn) * (.75 + .5 * su.y);`); };
  const pre = new THREE.Group(); pre.name = 'precio'; const letras = new THREE.Mesh(cifras, mc); letras.castShadow = true; pre.add(letras); G.add(pre);
  { const L = []; for (const y of [P5.alto * 0.30, -P5.alto * 0.30]) L.push(new THREE.CylinderGeometry(0.075, 0.075, P5.ancho * 0.93, 10).rotateZ(Math.PI / 2).translate(0, y, -0.06)); for (const s of [-1, 1]) L.push(new THREE.CylinderGeometry(0.06, 0.06, P5.alto * 0.86, 10).translate(s * LUG, P5.alto * 0.1, -0.09), new THREE.TorusGeometry(0.13, 0.035, 8, 14).translate(s * LUG, P5.alto / 2 + 0.24, -0.09)); const b = new THREE.Mesh(mergeGeometries(L), gris); b.castShadow = true; pre.add(b); }
  const cables = [-1, 1].map(() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6).translate(0, 0.5, 0), std(0x24262a, 0.5, 0.6)); c.castShadow = true; G.add(c); return c; });
  const barra = (o, a, b) => { o.position.copy(a); v3.copy(b).sub(a); const l = v3.length(); o.quaternion.setFromUnitVectors(ARR, v3.divideScalar(l || 1)); o.scale.set(1, l, 1); };

  // dónde están las letras en t: { on, y, z, rx, ry, rz }   (y del centro, z de la espalda)
  const ZR = 0.52, Y1 = -P5.y, Y0 = AZ - P5.alto / 2 - 0.4;                                                             // descanso · centro en su sitio · escondidas detrás del peto de la azotea
  const vuelo = u => { u = cl(u); const a = cl(u / 0.36), b = cl((u - 0.30) / 0.70), arriba = AZ + P5.alto / 2 + 0.5; return { y: u < 0.30 ? mx(Y0, arriba, 1 - (1 - a) * (1 - a)) : mx(mx(Y0, arriba, 1 - (1 - a) * (1 - a)), Y1, b * b * (1.55 - 0.55 * b)), z: mx(-2.6, 2.1, sm(0.10, 0.42, u)) }; };      // sale de detrás del peto, pasa por encima y cae
  const precio = t => {
    const th = TB.precio + HIT, t0 = th - 0.56, tf = TB.casa - 0.02; if (t < t0 || t > tf + 0.62) return { on: 0, y: Y0, z: -2.6, rx: 0, ry: 0, rz: 0 };
    if (t > tf) { const q = vuelo(1 - (t - tf) / 0.62), k = sm(0, 0.12, t - tf); return { on: 1, y: q.y, z: mx(ZR, Math.max(q.z, q.y > -1 ? q.z : 1.5), k), rx: -0.10 * k, ry: 0, rz: 0 }; }
    if (t < th) { const u = (t - t0) / 0.56, q = vuelo(u), g = sm(0.78, 1, u); return { on: 1, y: q.y, z: mx(q.z, ZR, g * g), rx: mx(0, -0.16, sm(0.3, 0.8, u)) * (1 - g), ry: 0.10 * (1 - g) * sm(0.2, 0.6, u), rz: -0.045 * (1 - g) * sm(0.2, 0.6, u) }; }
    const x = t - th, r = (a, d, w) => a * Math.exp(-d * x) * Math.sin(w * x), bote = x < 0.27 ? 0.95 * 4 * (x / 0.27) * (1 - x / 0.27) : x < 0.43 ? 0.28 * 4 * ((x - 0.27) / 0.16) * (1 - (x - 0.27) / 0.16) : 0, u = S.reloj(t);
    return { on: 1, y: Y1 - r(0.42, 6, 19), z: ZR + bote, rx: r(0.055, 6, 17), ry: -r(0.07, 5, 15), rz: r(0.046, 4.5, 13) + 0.0016 * Math.sin(u * 1.1) };
  };

  // cuándo toca abajo (el latigazo, los cabos): el primer instante en que S.lona llega a 0,985
  let fL = null, tL = 0; const llegada = () => { if (fL !== S.lona) { fL = S.lona; tL = TB.lona; while (tL < TB.lona + 3 && S.lona(tL) < 0.985) tL += 0.005; } return tL; };
  const set = (t, cam) => {
    const k = S.lona(t), L = k * H, vel = (S.lona(t + 0.012) - S.lona(t - 0.012)) / 0.024 * H, r = radio(L), llega = llegada(), x = t - llega, cae = t < TB.casa;
    const ab = L > 0.06, V = cl(Math.abs(vel) / 24), tenso = cae ? sm(0.30, 0.55, x) : 1 - sm(TB.casa, TB.casa + 0.12, t), lat1 = x > 0 && cae ? Math.exp(-4.2 * x) : 0;
    tela.visible = sombraPared.visible = ab; if (ab) tela.scale.set(1, 1, 1);
    U.uL.value = Math.max(0.05, L); U.uT.value = S.reloj(t);
    const vb = cae ? (x < 0 ? 0.55 * V * Math.sin((t - TB.lona) * 13) : 1.25 * lat1 * Math.sin(15 * x) * sm(0, 0.05, x)) : 0.55 * V;
    U.uC.value.set(V * (cae ? 1 : 0.55) + 0.35 * lat1 * sm(0, 0.02, x) * (1 - V), (t - TB.lona) * (cae ? 24 : -20), vb, tenso);
    U.uO.value.set(H - 26 * Math.max(0, x - 0.05), x > 0.05 && cae ? 0.75 * Math.exp(-2.1 * (x - 0.05)) : 0, 0, 0);
    const p = precio(t), xg = t - TB.precio - HIT; U.uR.value.set(1 + 13 * Math.max(0, xg), xg > 0 && cae ? 0.80 * Math.exp(-2.6 * xg) * sm(0, 0.04, xg) : 0, xg > 0 ? 0.3 * Math.exp(-9 * xg) : 0, 0);
    // el rollo: rueda por delante de la tela, pegado a ella por detrás
    const zb0 = 0.25 + vb, zb = 0.06 + 0.5 * (zb0 - 0.06 + Math.sqrt((zb0 - 0.06) ** 2 + 0.012)); rollo.position.set(0, -L - (ab ? 0 : 0.10), zb + r); rollo.scale.set(1, r, r); rollo.rotation.x = giro(L); nucleo.position.copy(rollo.position);
    if (ab) { const q = 0.30; sombraPared.scale.set(W, L + 0.1, 1); sombraPared.position.set(-sol.x / sol.z * q, -sol.y / sol.z * q, -0.075); }
    // los cabos: cada uno se tensa cuando ya ha pasado la tela
    lat.forEach(([X, Y], i) => { const s = X < 1 ? -1 : 1, j = Math.floor(i / 2), a = cae ? sm(0, 0.10, x - 0.16 - 0.035 * j) : 1 - sm(0, 0.06, t - TB.casa - 0.01 * j); v1.set(s * (W / 2 + 0.42), -Y + 0.12, -0.03); v2.set(s * (W / 2 - 0.155), -Y, 0.27).lerp(v1, 1 - a); v3.copy(v2).sub(v1); const l = v3.length(); q1.setFromUnitVectors(ARR, v3.normalize()); m4.compose(v1, q1, v2.set(1, Math.max(1e-4, l), 1)); cabos.setMatrixAt(i, m4); }); cabos.instanceMatrix.needsUpdate = true; cabos.visible = ab;
    // las letras
    pre.visible = !!p.on; for (const c of cables) c.visible = !!p.on;
    if (p.on) { pre.position.set(P5.x, p.y, p.z); pre.rotation.set(p.rx, p.ry, p.rz); pre.updateMatrix(); cables.forEach((c, i) => { const s = i * 2 - 1; v1.set(s * LUG, P5.alto / 2 + 0.36, -0.09).applyMatrix4(pre.matrix); v2.set(s * LUG, YB - 0.1, ZB + 0.14); barra(c, v1, v2); }); }
    U.uPl.value.set(P5.x, p.y, p.z, p.on && ab ? 1 : 0); U.uK.value.set(xg < 0 ? 1 : 1 - sm(0, 0.05, xg), 0, Math.cos(p.rz) , 0);
    // el destello: el reflejo del sol cruza la chapa al dejar de temblar, y otra vez con «euros»
    const d = (a, dur, f) => (t > a && t < a + dur ? [mx(-8.5, 9.5, (t - a) / dur), f] : null), q = d(TB.precio + HIT + 0.10, 0.50, 0.75) || d(T.euros + 0.42, 0.60, 0.6) || [-99, 0]; uD.value.set(q[0], q[1], 0, 0);
  };
  return { G, set, HIT, centro: t => { const p = precio(t); return p.on ? G.localToWorld(new THREE.Vector3(P5.x, p.y, p.z)) : null; } };
}
