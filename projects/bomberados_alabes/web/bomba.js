// LA BOMBA de «¿Cóncavo o convexo?»: bomba centrífuga de la autobomba, con el frente TRANSPARENTE (se ve girar el rodete
// desde la calle) y el módulo trasero de la autobomba donde va (panel de aluminio, manómetros, bocas).
// Marco de la bomba: eje +Z hacia delante (hacia quien la mira: la tapa transparente), +Y arriba, +X a la derecha de quien
// la mira. El rodete gira en sentido ANTIHORARIO visto de frente (+θ, como en la imagen de Adrián) con los álabes curvados
// hacia atrás: la cara que va DELANTE, la que empuja el agua, es la CONVEXA (comprobado: la flecha de la curva respecto a su
// cuerda apunta hacia la cara de delante). La voluta crece en el mismo sentido y descarga abajo, hacia +X, por un conducto
// que sale por la pared derecha del módulo (la boca por donde sale la cámara con el agua).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

export const B = {
  RI: 0.20, R1: 0.062, R2: 0.198, NV: 6, WRAP: 1.2,       // rodete: disco, entrada y salida de los álabes, nº, enroscado (rad)
  ZB: -0.03, ZW: 0.20, RT0: 0.222, RT1: 0.34, RV: 0.352,   // fondo, tapa transparente, voluta (lengüeta → final), tapa
  XO: 0.58, YD0: -0.34, YD1: -0.222,                        // conducto de salida: hasta la pared del módulo (X), de Y0 a Y1
  YO: -0.281, ZO: 0.1, RO: 0.05,                          // la boca de la pared (centro y radio)
  MX0: -1.82, MY0: -0.75, MY1: 0.75, MZ0: -0.14,            // el módulo: de X0 a XO, de Y0 a Y1, de MZ0 (la trasera del camión) a ZW
};
const Bk = B.WRAP / Math.log(B.R2 / B.R1);
export const thetaC = r => -Bk * Math.log(r / B.R1);                         // línea media del álabe 0 (sale de θ = 0)
export const altura = r => 0.066 - 0.026 * (r - B.R1) / (B.R2 - B.R1);
export const espesor = r => { const u = (r - B.R1) / (B.R2 - B.R1); return 0.0105 * (1 - 0.6 * u) + 0.0012; };
export const radioVoluta = f => B.RT0 + (B.RT1 - B.RT0) * cl(f);            // f = 0 en la lengüeta … 1 al final (una vuelta)
export const PHT = -Math.PI / 2;                                             // la lengüeta, abajo

// punto de la línea media del álabe j (u 0 = entrada … 1 = punta), el vector hacia la cara de delante (convexa) y la tangente
export function enAlabe(j, u, ang = 0) {
  const r = B.R1 + (B.R2 - B.R1) * u, th = ang + j * TAU / B.NV + thetaC(r);
  const c = Math.cos(th), s = Math.sin(th);
  const T = V(c + Bk * s, s - Bk * c, 0).normalize(), N = V(-T.y, T.x, 0);
  return { p: V(r * c, r * s, 0), T, N, r, h: altura(r), e: espesor(r) };
}
// punto en una cara (cara +1 convexa/delante, −1 cóncava/detrás) a la altura kz (0–1) del álabe
export function caraAlabe(j, u, cara, kz = 0.6, ang = 0) {
  const a = enAlabe(j, u, ang);
  return a.p.addScaledVector(a.N, cara * a.e / 2).setZ(a.h * kz);
}

// ------------------------------------------------------------------ geometría de un álabe (grupos: 0 convexa, 1 cóncava, 2 cantos)
function geoAlabe(j) {
  const n = 44, P = [], N = [], I = [[], [], []];
  const quad = (g, a, b, c, d) => { I[g].push(a, b, c, a, c, d); };
  const add = (p, nr) => { P.push(p.x, p.y, p.z); N.push(nr.x, nr.y, nr.z); return P.length / 3 - 1; };
  const S = [];
  for (let i = 0; i <= n; i++) { const u = i / n; S.push(enAlabe(j, u * u * 0.25 + u * 0.75)); }
  // caras: delante (+N) y detrás (−N), de z = 0 a z = h
  for (const [g, s] of [[0, 1], [1, -1]]) {
    const base = P.length / 3;
    S.forEach(a => { const q = a.p.clone().addScaledVector(a.N, s * a.e / 2), nr = a.N.clone().multiplyScalar(s); add(q, nr); add(q.clone().setZ(a.h), nr); });
    for (let i = 0; i < n; i++) { const a = base + i * 2, b = a + 2; if (s > 0) quad(g, a, a + 1, b + 1, b); else quad(g, a, b, b + 1, a + 1); }
  }
  // canto de arriba (z = h), de la cara de delante a la de detrás
  { const base = P.length / 3, up = V(0, 0, 1);
    S.forEach(a => { add(a.p.clone().addScaledVector(a.N, a.e / 2).setZ(a.h), up); add(a.p.clone().addScaledVector(a.N, -a.e / 2).setZ(a.h), up); });
    for (let i = 0; i < n; i++) { const a = base + i * 2, b = a + 2; quad(2, a, a + 1, b + 1, b); } }
  // morro redondeado de la entrada (medio cilindro hacia −T) y punta recortada (+T)
  { const a = S[0], m = 12, base = P.length / 3;
    for (let k = 0; k <= m; k++) { const w = Math.PI * k / m, d = a.N.clone().multiplyScalar(Math.cos(w)).addScaledVector(a.T, -Math.sin(w)); const q = a.p.clone().addScaledVector(d, a.e / 2); add(q, d); add(q.clone().setZ(a.h), d); }
    for (let k = 0; k < m; k++) { const p0 = base + k * 2, p1 = p0 + 2; quad(2, p0, p1, p1 + 1, p0 + 1); }
    const top = add(a.p.clone().setZ(a.h), V(0, 0, 1));
    for (let k = 0; k < m; k++) { const w0 = Math.PI * k / m, w1 = Math.PI * (k + 1) / m;
      const d0 = a.N.clone().multiplyScalar(Math.cos(w0)).addScaledVector(a.T, -Math.sin(w0)), d1 = a.N.clone().multiplyScalar(Math.cos(w1)).addScaledVector(a.T, -Math.sin(w1));
      const q0 = add(a.p.clone().addScaledVector(d0, a.e / 2).setZ(a.h), V(0, 0, 1)), q1 = add(a.p.clone().addScaledVector(d1, a.e / 2).setZ(a.h), V(0, 0, 1)); I[2].push(top, q0, q1); } }
  { const a = S[n], base = P.length / 3;
    add(a.p.clone().addScaledVector(a.N, a.e / 2), a.T); add(a.p.clone().addScaledVector(a.N, a.e / 2).setZ(a.h), a.T);
    add(a.p.clone().addScaledVector(a.N, -a.e / 2), a.T); add(a.p.clone().addScaledVector(a.N, -a.e / 2).setZ(a.h), a.T);
    quad(2, base, base + 1, base + 3, base + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const idx = []; let o = 0; I.forEach((L, k) => { g.addGroup(o, L.length, k); idx.push(...L); o += L.length; });
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ textura de fundición (ruido) para la carcasa
function texFundicion(sem = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  let s = sem * 9301; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 80 | 0; x.fillStyle = `rgba(${v},${v},${v},0.35)`; const r = 0.6 + rnd() * 2.4; x.beginPath(); x.arc(rnd() * 256, rnd() * 256, r, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}

// una burbuja de aire en el agua: borde claro, centro casi transparente y un brillo
function texBurbuja() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 20, 64, 64, 62);
  g.addColorStop(0, 'rgba(200,235,255,0.05)'); g.addColorStop(0.72, 'rgba(200,235,255,0.18)'); g.addColorStop(0.9, 'rgba(235,250,255,0.85)'); g.addColorStop(1, 'rgba(235,250,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.ellipse(44, 42, 13, 8, -0.7, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(86, 88, 5, 0, TAU); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ la bomba entera y el módulo
export function makeBomba() {
  const G = new THREE.Group(); G.name = 'bomba';
  const ruido = texFundicion(3); ruido.repeat.set(3, 3);
  const hierro = new THREE.MeshStandardMaterial({ color: 0x3b3e43, metalness: 0.75, roughness: 0.55, roughnessMap: ruido, bumpMap: ruido, bumpScale: 0.6, side: THREE.DoubleSide });
  const hierroOsc = new THREE.MeshStandardMaterial({ color: 0x23262a, metalness: 0.7, roughness: 0.6, roughnessMap: ruido, side: THREE.DoubleSide });
  const bronce = () => new THREE.MeshStandardMaterial({ color: 0xc8935a, metalness: 1.0, roughness: 0.2, emissive: 0x000000 });
  const add = (geo, m, padre = G) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };

  // ---- el rodete
  const IMP = new THREE.Group(); IMP.name = 'rodete'; G.add(IMP);
  const mDisco = bronce(); mDisco.roughness = 0.28;
  add(new THREE.CylinderGeometry(B.RI, B.RI, 0.014, 96).rotateX(Math.PI / 2).translate(0, 0, -0.007), mDisco, IMP);
  add(new THREE.CylinderGeometry(B.R1 - 0.012, B.R1 - 0.006, 0.064, 48).rotateX(Math.PI / 2).translate(0, 0, 0.032), mDisco, IMP);
  const tuerca = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 1, roughness: 0.3 });
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 6).rotateX(Math.PI / 2).translate(0, 0, 0.074), tuerca, IMP);
  add(new THREE.SphereGeometry(0.016, 20, 12, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 0.084), tuerca, IMP);
  const ALABES = [], MCONVEXA = [], MCONCAVA = [];
  const mCanto = bronce(); mCanto.roughness = 0.24;
  for (let j = 0; j < B.NV; j++) {
    const mv = bronce(), mc = bronce();
    const a = add(geoAlabe(j), [mv, mc, mCanto], IMP); a.name = 'alabe' + j;
    ALABES.push(a); MCONVEXA.push(mv); MCONCAVA.push(mc);
  }

  // ---- la carcasa: fondo, voluta (espiral), conducto de salida y su boca en la pared del módulo
  add(new THREE.CircleGeometry(B.RV + 0.01, 96).translate(0, 0, B.ZB), hierroOsc);
  { // la pared de la voluta: de la lengüeta (abajo) en sentido antihorario, una vuelta, creciendo
    const M = 180, P = [], Nn = [], I = [];
    for (let k = 0; k <= M; k++) {
      const f = k / M, ph = PHT + TAU * f, r = radioVoluta(f), c = Math.cos(ph), s = Math.sin(ph);
      const nr = V(-c, -s, 0);
      for (const z of [B.ZB, B.ZW]) { P.push(r * c, r * s, z); Nn.push(nr.x, nr.y, 0); }
    }
    for (let k = 0; k < M; k++) { const a = k * 2, b = a + 2; I.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I);
    add(g, hierro);
  }
  // el conducto de salida (rectangular): pared de fuera (y = YD0), la de la lengüeta (y = YD1), el fondo y el frente (fuera de la tapa)
  const LD = B.XO;
  add(new THREE.PlaneGeometry(LD, B.ZW - B.ZB).rotateX(Math.PI / 2).translate(LD / 2, B.YD0, (B.ZB + B.ZW) / 2), hierro);
  add(new THREE.PlaneGeometry(LD, B.ZW - B.ZB).rotateX(Math.PI / 2).translate(LD / 2, B.YD1, (B.ZB + B.ZW) / 2), hierro);
  add(new THREE.PlaneGeometry(LD, B.YD1 - B.YD0).translate(LD / 2, (B.YD0 + B.YD1) / 2, B.ZB), hierroOsc);
  { const s = new THREE.Shape(), a0 = Math.atan2(B.YD1, Math.sqrt(B.RV * B.RV - B.YD1 * B.YD1)), a1 = Math.atan2(B.YD0, Math.sqrt(B.RV * B.RV - B.YD0 * B.YD0));
    s.moveTo(LD, B.YD0); s.lineTo(LD, B.YD1); s.lineTo(Math.cos(a0) * B.RV, B.YD1); s.absarc(0, 0, B.RV, a0, a1, true); s.lineTo(LD, B.YD0);
    add(new THREE.ShapeGeometry(s, 24).translate(0, 0, B.ZW - 0.001), hierroOsc); }
  // la pared derecha del módulo (X = XO) con la boca redonda; la boquilla, su brida y la tapa colgando
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide });
  { const s = new THREE.Shape(); s.moveTo(B.MZ0, B.MY0); s.lineTo(B.ZW, B.MY0); s.lineTo(B.ZW, B.MY1); s.lineTo(B.MZ0, B.MY1); s.lineTo(B.MZ0, B.MY0);
    const h = new THREE.Path(); h.absarc(B.ZO, B.YO, B.RO, 0, TAU, true); s.holes.push(h);
    const g = new THREE.ShapeGeometry(s, 48), p = g.attributes.position;          // forma en (z, y) → el plano X = XO
    for (let i = 0; i < p.count; i++) { const sx = p.getX(i), sy = p.getY(i); p.setXYZ(i, B.XO, sy, sx); }
    g.computeVertexNormals(); add(g, alu); }
  { // la boquilla (tubo corto hacia +X), la brida, la llave roja (abierta) y la tapa colgando de su cadena
    const tubo = new THREE.CylinderGeometry(B.RO, B.RO, 0.09, 40, 1, true).rotateZ(Math.PI / 2).translate(B.XO + 0.045, B.YO, B.ZO);
    add(tubo, alu);
    add(new THREE.TorusGeometry(B.RO + 0.008, 0.009, 12, 40).rotateY(Math.PI / 2).translate(B.XO + 0.09, B.YO, B.ZO), alu);
    add(new THREE.TorusGeometry(B.RO + 0.012, 0.012, 12, 40).rotateY(Math.PI / 2).translate(B.XO + 0.006, B.YO, B.ZO), alu);
    const rojo = new THREE.MeshStandardMaterial({ color: 0xb5150f, roughness: 0.4, metalness: 0.2 });
    const llave = add(new THREE.BoxGeometry(0.03, 0.2, 0.035), rojo); llave.position.set(B.XO + 0.05, B.YO + B.RO + 0.1, B.ZO); llave.rotation.x = 0.0;
    const tapa = add(new THREE.CylinderGeometry(B.RO + 0.012, B.RO + 0.012, 0.03, 32).rotateZ(Math.PI / 2), alu); tapa.position.set(B.XO + 0.03, B.YO - 0.17, B.ZO + 0.07); tapa.rotation.set(0.3, 0, 0.1);
  }
  // el interior del módulo y sus paredes (el resto, cerrado): izquierda, techo y suelo; el panel trasero con el hueco de la tapa
  add(new THREE.PlaneGeometry(B.ZW - B.MZ0, B.MY1 - B.MY0).rotateY(Math.PI / 2).translate(B.MX0, (B.MY0 + B.MY1) / 2, (B.ZW + B.MZ0) / 2), alu);
  for (const y of [B.MY0, B.MY1]) add(new THREE.PlaneGeometry(B.XO - B.MX0, B.ZW - B.MZ0).rotateX(Math.PI / 2).translate((B.XO + B.MX0) / 2, y, (B.ZW + B.MZ0) / 2), alu);
  { const s = new THREE.Shape(); s.moveTo(B.MX0, B.MY0); s.lineTo(B.XO, B.MY0); s.lineTo(B.XO, B.MY1); s.lineTo(B.MX0, B.MY1); s.lineTo(B.MX0, B.MY0);
    const h = new THREE.Path(); h.absarc(0, 0, B.RV, 0, TAU, true); s.holes.push(h);
    const panel = add(new THREE.ShapeGeometry(s, 64).translate(0, 0, B.ZW), alu); panel.name = 'panel'; }
  // la carcasa por fuera, detrás del panel (lo que se ve alrededor de la voluta a través de la tapa)
  // la brida de la tapa con sus tornillos
  add(new THREE.TorusGeometry(B.RV + 0.006, 0.012, 12, 96).translate(0, 0, B.ZW + 0.004), alu);
  const torn = new THREE.MeshStandardMaterial({ color: 0x8d9096, metalness: 1, roughness: 0.35 });
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; add(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6).rotateX(Math.PI / 2).translate((B.RV + 0.03) * Math.cos(a), (B.RV + 0.03) * Math.sin(a), B.ZW + 0.006), torn); }
  // la tapa transparente (no da sombra)
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  const tapa = new THREE.Mesh(new THREE.CircleGeometry(B.RV + 0.004, 96).translate(0, 0, B.ZW - 0.003), vidrio); tapa.renderOrder = 20; tapa.castShadow = false; tapa.receiveShadow = false; G.add(tapa);
  // manómetros y mandos en el panel (a la izquierda de la tapa y encima)
  const negro = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.35 });
  const rojo2 = new THREE.MeshStandardMaterial({ color: 0xb5150f, roughness: 0.4, metalness: 0.2 });
  for (const [x, y, r] of [[-1.12, 0.48, 0.085], [-1.42, 0.48, 0.07], [-1.69, 0.48, 0.07]]) {
    add(new THREE.CylinderGeometry(r, r, 0.035, 40).rotateX(Math.PI / 2).translate(x, y, B.ZW + 0.018), negro);
    const f = add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.004, 40).rotateX(Math.PI / 2).translate(x, y, B.ZW + 0.036), blanco); f.castShadow = false;
    const a = add(new THREE.BoxGeometry(0.006, r * 0.75, 0.004), rojo2); a.position.set(x, y, B.ZW + 0.04); a.geometry.translate(0, r * 0.3, 0); a.rotation.z = -0.6; a.name = 'aguja';
  }
  for (const [x, y] of [[-1.25, -0.2], [-1.5, -0.2], [-1.75, -0.2]]) { const p = add(new THREE.BoxGeometry(0.035, 0.22, 0.04), rojo2); p.position.set(x, y + 0.1, B.ZW + 0.04); p.name = 'palanca'; }
  add(new THREE.BoxGeometry(0.6, 0.13, 0.03), negro).position.set(-1.48, 0.18, B.ZW + 0.016);

  // ---- burbujas y gotas dentro de la bomba (instancias; las coloca la escena)
  const NBU = 90;
  const mBur = new THREE.MeshBasicMaterial({ map: texBurbuja(), transparent: true, depthWrite: false, toneMapped: false, color: 0xffffff });
  const BUR = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), mBur, NBU); BUR.frustumCulled = false; BUR.castShadow = false; BUR.count = 0; BUR.renderOrder = 22; G.add(BUR);
  // la luz de dentro (la escena la enciende al principio)
  const LUZ = new THREE.PointLight(0xcfe8ff, 0, 1.6, 2); LUZ.position.set(-0.05, 0.1, 0.2); G.add(LUZ);
  const LUZ2 = new THREE.PointLight(0x9fd0ff, 0, 1.2, 2); LUZ2.position.set(0.1, -0.12, 0.17); G.add(LUZ2);
  const materiales = { hierro, hierroOsc, mDisco, mCanto, vidrio };
  return { G, IMP, ALABES, MCONVEXA, MCONCAVA, BUR, NBU, LUZ, LUZ2, materiales };
}
