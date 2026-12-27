// LA PLANTA DE GAS: explanada de grava, tres esferas (la de SIT.DEPOSITO es la que revienta), cuatro depósitos tumbados, torres de proceso, racks de tuberías, antorcha apagada, naves, balsa, valla y focos.
// Se ve SIEMPRE desde 2 km o más: mandan la silueta, las sombras y los colores. Todo va fundido en dos mallas: «entera» (edad ≤ 0,3) y «rota» (chamuscada, tumbada y ardiendo); la sombra del sol, en un mapa propio
// que se pinta una vez para cada una. Función pura de S.edad(t). El camino de acceso sale por la puerta de x = SIT.PLANTA.x0, z = PUERTA.
import * as SIT from './sitios.js';
import { ruidoTex, RAMPA } from './bola.js';
const { LLANO: Y0, DEPOSITO: DP, PLANTA: PL, h1, h2, cl, mx, sm } = SIT;
export const PUERTA = 72;

export async function makePlanta(THREE, R, ctx) {
  const { S, E, renderer } = ctx, G = new THREE.Group(); G.name = 'planta';
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), M4 = THREE.Matrix4, Q4 = THREE.Quaternion, EU = THREE.Euler;
  const BL = 0xd2d2ca, GR = 0xa9adb0, GO = 0x6d7276, AC = 0xbfc4c7, HO = 0xb3ab9c, RO = 0xb3231b, AM = 0xd2a21c, VE = 0x59705c, AZ = 0x49657c, OX = 0x7d5642, NE = 0x24262a;

  // ---------------------------------------------------------------- el constructor: junta piezas en una sola malla. rota = true → cada OBJETO (grupo de piezas) se tumba, se aplasta y se chamusca según lo cerca que está
  function construye(rota) {
    const P = [], N = [], C = [], A = [], F = [], IX = []; let m = new M4(), hollin = 0, semilla = 0;                 // A: rugosidad, metal, hollín, metros que se adelanta (para que lo pegado a una chapa no parpadee de lejos) · F: eje de lo fino (para que lo delgado no desaparezca de lejos)
    const col = new THREE.Color(), v = V(), n = V(), nm = new THREE.Matrix3();
    const mete = (g, c, o = {}) => {
      const w = o.m ? m.clone().multiply(o.m) : m, p = g.attributes.position, q = g.attributes.normal, b = P.length / 3; nm.getNormalMatrix(w); col.set(c);
      const f = g.userData.fino, tono = o.liso ? 1 : 0.93 + 0.12 * h1(b * 0.37 + 5);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(w); P.push(v.x, v.y, v.z); n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N.push(n.x, n.y, n.z); C.push(col.r * tono * 0.70, col.g * tono * 0.70, col.b * tono * 0.70); A.push(o.r ?? 0.6, o.k ?? 0, cl(hollin + (o.h ?? 0)), o.b2 ?? 0); if (f) { F.push(n.x, n.y, n.z, f); } else F.push(0, 0, 0, 1); }
      const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) IX.push(b + ix.getX(i)); else for (let i = 0; i < p.count; i++) IX.push(b + i);
    };
    const T = (x, y, z, rx = 0, ry = 0, rz = 0, s) => new M4().compose(V(x, y, z), new Q4().setFromEuler(new EU(rx, ry, rz)), s ? (typeof s === 'number' ? V(s, s, s) : V(...s)) : V(1, 1, 1));
    const K = {};
    K.caja = (x, y, z, a, h, b, c, o = {}) => mete(new THREE.BoxGeometry(a, h, b), c, { ...o, m: T(x, y + h / 2, z, 0, o.g || 0) });
    K.palo = (a, b, r, c, o = {}) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(o.r2 ?? r, r, l, o.n ?? (r < 0.25 ? 5 : r < 1 ? 10 : 28), 1, !o.tapa); if (r < 0.35) g.userData.fino = r; mete(g, c, { r: 0.45, ...o, m: new M4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new Q4().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)) }); };
    K.bola = (x, y, z, r, c, o = {}) => mete(new THREE.SphereGeometry(r, o.n ?? 40, o.nv ?? 26, 0, 6.2832, o.a ?? 0, o.b ?? Math.PI), c, { r: 0.42, ...o, m: T(x, y, z, 0, 0, 0, o.s) });
    K.torus = (x, y, z, r, t, c, o = {}) => { const g = new THREE.TorusGeometry(r, t, 5, o.n ?? 40, o.arco ?? 6.2832); if (t < 0.35) g.userData.fino = t; mete(g, c, { r: 0.5, ...o, m: T(x, y, z, Math.PI / 2, 0, o.g || 0) }); };
    // un objeto: fx(piezas en su sitio, con el pie en x, z). peso: cuánto le cuesta caerse (0 papel … 1 no se cae)
    K.obj = (x, z, peso, fx, o = {}) => {
      semilla++; const dx = x - DP.x, dz = z - DP.z, d = Math.hypot(dx, dz) || 1, fz = rota ? cl(1.55 - d / 85) : 0, tumba = rota ? cl(sm(0.25 + 0.6 * peso, 1.05 + 0.5 * peso, fz + 0.25 * (h1(semilla * 7.7) - 0.4))) : 0;
      const eje = V(dz / d, 0, -dx / d).negate().applyAxisAngle(UP, (h1(semilla * 3.1) - 0.5) * 1.3).negate(), q = new Q4().setFromAxisAngle(V(eje.x, 0, eje.z), tumba * (o.tope ?? 1.45)); m = new M4().makeTranslation(x, Y0, z).multiply(new M4().makeRotationFromQuaternion(q));
      hollin = rota ? cl(1.75 - d / 72) : 0; fx({ tumba, fz, d }); m = new M4(); hollin = 0;
    };

    // ------------------------------------------------ piezas que se repiten
    const barandilla = (x0, x1, z0, z1, y, c = AM) => { for (const h of [0.55, 1.1]) { K.palo([x0, y + h, z0], [x1, y + h, z0], 0.05, c); K.palo([x0, y + h, z1], [x1, y + h, z1], 0.05, c); K.palo([x0, y + h, z0], [x0, y + h, z1], 0.05, c); K.palo([x1, y + h, z0], [x1, y + h, z1], 0.05, c); } };
    const esfera = (x, z, r, muerta) => K.obj(x, z, 0.75, ({ tumba }) => {
      const cy = DP.y - Y0, np = 12, ra = r * 0.94;
      for (let i = 0; i < np; i++) { const a = 6.2832 * (i + 0.5) / np, b = 6.2832 * (i + 1.5) / np, p = [ra * Math.cos(a), 0, ra * Math.sin(a)], q = [ra * Math.cos(b), 0, ra * Math.sin(b)], top = muerta ? 2 + 7 * h1(i * 3 + 7) : cy + 0.6, l = muerta ? 2.2 * (h1(i + 40) - 0.5) : 0;
        K.caja(p[0], 0, p[2], 1.5, 0.6, 1.5, HO, { r: 0.9 }); K.palo([p[0], 0.4, p[2]], [p[0] * (1 + l * 0.3), top, p[2] + l * 2], 0.42, muerta ? OX : BL, { n: 10 }); if (!muerta) { K.palo([p[0], 0.6, p[2]], [q[0], cy - 1, q[2]], 0.09, GR); K.palo([q[0], 0.6, q[2]], [p[0], cy - 1, p[2]], 0.09, GR); } }
      if (muerta) { K.bola(0.6, 2.2, -0.8, r * 0.98, 0x4a3a30, { a: Math.PI * 0.70, b: Math.PI * 0.30, s: [1, 0.72, 1.05], r: 0.85, k: 0.3 }); for (let i = 0; i < 9; i++) { const a = 6.28 * h1(i + 90), d = 6 + 14 * h1(i + 60); mete(new THREE.SphereGeometry(r, 6, 5, 0, 0.5 + 0.5 * h1(i), 1.2, 0.45), 0x5a4638, { r: 0.9, k: 0.2, m: T(d * Math.cos(a), 1 - r * 0.2, d * Math.sin(a), 1.2 * h1(i + 2), a, 0.8 * h1(i + 9)) }); } return; }
      K.bola(0, cy, 0, r, BL, { n: 56, nv: 40, r: 0.34, liso: true });
      mete(new THREE.SphereGeometry(r + 0.05, 56, 4, 0, 6.2832, 1.40, 0.24), RO, { r: 0.4, liso: true, b2: 1.5, m: T(0, cy, 0) });                              // la banda roja
      for (const a of [0.72, 1.06, 1.98, 2.36]) K.torus(0, cy + r * Math.cos(a), 0, r * Math.sin(a) + 0.02, 0.05, 0xb4b5ae, { n: 48, b2: 0.8 });                      // costuras de las chapas
      const n = 40; let u = null; for (let i = 0; i <= n; i++) { const k = i / n, a = -2.6 + 4.0 * k, h = -0.86 + 1.80 * k, ro = Math.sqrt(1 - h * h), q = [Math.cos(a) * ro * (r + 0.4), cy + h * (r + 0.4), Math.sin(a) * ro * (r + 0.4)], s = [Math.cos(a) * ro * (r + 1.3), q[1] + 0.1, Math.sin(a) * ro * (r + 1.3)]; if (u) { K.palo(u[0], q, 0.16, GR); K.palo(u[1], s, 0.16, GR); K.palo([u[1][0], u[1][1] + 1.1, u[1][2]], [s[0], s[1] + 1.1, s[2]], 0.06, AM); } K.palo(q, s, 0.10, GR); u = [q, s]; }     // la escalera de caracol
      K.palo([Math.cos(-2.6) * r * 0.62, 0, Math.sin(-2.6) * r * 0.62 - 3], u && [Math.cos(-2.6) * (r * 0.51 + 1.2), cy - 0.86 * r, Math.sin(-2.6) * (r * 0.51 + 1.2)], 0.2, GR);
      K.palo([0, cy + r - 0.1, 0], [0, cy + r + 0.35, 0], 2.1, GR, { tapa: true, n: 16 }); for (let i = 0; i < 10; i++) { const a = 0.628 * i; K.palo([2 * Math.cos(a), cy + r + 0.3, 2 * Math.sin(a)], [2 * Math.cos(a), cy + r + 1.45, 2 * Math.sin(a)], 0.05, AM); } K.torus(0, cy + r + 1.45, 0, 2, 0.06, AM, { n: 20 }); K.palo([0.7, cy + r, 0], [0.7, cy + r + 2.2, 0], 0.22, RO); K.palo([-0.7, cy + r, 0.4], [-0.7, cy + r + 1.8, 0.4], 0.16, AC);      // la pasarela de arriba, con las válvulas
      K.torus(0, cy + r * 0.80, 0, r * 0.66, 0.10, RO, { n: 40 }); K.palo([0, 0.8, 0], [0, cy - r, 0], 0.3, GR); K.palo([0, 1, 0], [r + 6, 1, 0], 0.22, AC);
    });
    const tumbado = (x, z, c) => K.obj(x, z, 0.62, () => {                                                                                                   // depósito cilíndrico, tumbado a lo largo de Z
      const r = 2.7, l = 27, y = 4.0; for (const s of [-1, 1]) { K.caja(0, 0, s * l * 0.3, 4.4, 2.4, 1.3, HO, { r: 0.9 }); mete(new THREE.SphereGeometry(r, 28, 10, 0, 6.2832, 0, Math.PI / 2), BL, { r: 0.36, liso: true, m: T(0, y, s * l / 2, s * Math.PI / 2, 0, 0, [1, 0.62, 1]) }); }
      K.palo([0, y, -l / 2], [0, y, l / 2], r, BL, { n: 32, r: 0.36, liso: true }); K.palo([0, y, -1.3], [0, y, 1.3], r + 0.04, c, { n: 32, r: 0.4, liso: true, b2: 1.5 }); for (const q of [-9, -5, 5, 9]) K.palo([0, y, q], [0, y, q + 0.14], r + 0.05, 0xb4b5ae, { n: 32, b2: 1.0 });
      K.caja(0, y + r, 0, 1.4, 0.15, l * 0.8, GR); barandilla(-0.7, 0.7, -l * 0.4, l * 0.4, y + r + 0.1); for (const q of [-6, 0, 6]) { K.palo([0, y + r, q], [0, y + r + 1.6, q], 0.16, q ? AC : RO); } K.palo([-r - 0.4, 0, l * 0.36], [-0.7, y + r, l * 0.36], 0.12, AM); K.palo([-r - 0.4, 0, l * 0.36 + 0.7], [-0.7, y + r, l * 0.36 + 0.7], 0.12, AM); K.palo([1.2, 0.8, -l * 0.42], [1.2, y - r + 0.6, -l * 0.42], 0.2, AC);
    });
    const torre = (x, z, h, r, c, o = {}) => K.obj(x, z, o.peso ?? 0.55, () => {                                                                               // columna de proceso con sus plataformas, su escala y su tubo de bajada
      K.palo([0, 0, 0], [0, 3, 0], r * 1.12, GO, { r: 0.8 }); K.palo([0, 3, 0], [0, h, 0], r, c, { r: 0.32, k: 0.35, n: 26 }); if (o.cuello) { K.palo([0, h, 0], [0, h + 2, 0], r, c, { r2: r * 0.62, k: 0.35, r: 0.32 }); K.palo([0, h + 2, 0], [0, h + o.cuello, 0], r * 0.62, c, { r: 0.32, k: 0.35 }); } const H = h + (o.cuello || 0), rt = o.cuello ? r * 0.62 : r; K.bola(0, H, 0, rt, c, { b: Math.PI / 2, s: [1, 0.6, 1], n: 24, nv: 8, k: 0.3 });
      for (let y = 7 + 3 * h1(x); y < H - 1; y += 6.2 + 2 * h2(x, y)) { const q = y > h ? rt : r, g0 = 6.28 * h2(z, y); K.torus(0, y, 0, q + 0.7, 0.62, GO, { n: 22, arco: 4.4, g: g0 }); K.torus(0, y + 1.15, 0, q + 1.35, 0.06, AM, { n: 22, arco: 4.4, g: g0 }); }
      for (const s of [-0.3, 0.3]) K.palo([-r - 0.35, 1, s], [-r - 0.35, H, s], 0.07, AM); const a = 2.2 + h1(x * 3) * 2; K.palo([Math.cos(a) * (r + 0.6), 3, Math.sin(a) * (r + 0.6)], [Math.cos(a) * (r + 0.6), H + 1.2, Math.sin(a) * (r + 0.6)], 0.34, AC, { k: 0.5, n: 10 }); K.palo([Math.cos(a) * (r + 0.6), H + 1.2, Math.sin(a) * (r + 0.6)], [0, H + 1.2, 0], 0.34, AC, { n: 10 }); K.palo([0, H, 0], [0, H + 1.2, 0], 0.34, AC, { n: 10 });
    });
    const rack = (x0, z0, x1, z1, alt, tubos) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 8), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 0; i < n; i++) K.obj(x0 + ux * L * (i + 0.5) / n, z0 + uz * L * (i + 0.5) / n, 0.45, () => {
      const w = 3.2, h = L / n / 2 + 0.05, P2 = (a, y, l) => [ux * a - uz * l, y, uz * a + ux * l]; for (const l of [-w, w]) K.palo(P2(-h, 0, l), P2(-h, alt + 2.4, l), 0.24, GO, { n: 6 }); for (const y of [alt, alt + 2.4]) K.palo(P2(-h, y, -w), P2(-h, y, w), 0.22, GO); if (i % 2) K.palo(P2(-h, 0.5, w), P2(h, alt, w), 0.1, GO);
      for (let j = 0; j < tubos; j++) { const y = alt + 0.45 + (j % 2) * 2.4, l = -w + 0.6 + (2 * w - 1.2) * j / (tubos - 1), r = 0.16 + 0.26 * h1(j * 7 + 3); K.palo(P2(-h, y, l), P2(h, y, l), r, [AC, BL, AM, AC, GR, RO, AC, BL][j % 8], { k: 0.4, n: 8 }); } }); };
    const nave = (x, z, a, b, h, c, ct, o = {}) => K.obj(x, z, 0.95, ({ fz }) => {                                                                              // nave de chapa a dos aguas (cumbrera a lo largo de Z)
      const al = a * 0.13, H = h * (1 - 0.35 * fz); K.caja(0, 0, 0, a, H, b, c, { r: 0.7 }); const g = new THREE.BufferGeometry(), e = 0.5, x2 = a / 2 + e, z2 = b / 2 + e, p = [-x2, H, -z2, -x2, H, z2, 0, H + al, z2, 0, H + al, -z2, x2, H, z2, x2, H, -z2], id = [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]; let gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setIndex(id); gg = gg.toNonIndexed(); gg.computeVertexNormals(); mete(gg, ct, { r: 0.55, k: 0.1 });
      const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-a / 2, H, b / 2, a / 2, H, b / 2, 0, H + al, b / 2, a / 2, H, -b / 2, -a / 2, H, -b / 2, 0, H + al, -b / 2], 3)); t.computeVertexNormals(); mete(t, c, { r: 0.7 });
      const np = Math.max(1, Math.round(b / 13)); for (let i = 0; i < np; i++) { const q = -b / 2 + b * (i + 0.5) / np; K.caja(-a / 2 - 0.06, 0, q, 0.2, h * 0.62, 4.6, o.p ?? 0x5b6b78, { r: 0.5, b2: 1.5 }); K.caja(-a / 2 - 0.05, h * 0.76, q, 0.16, 1.1, 7.5, 0x31404c, { r: 0.15, b2: 1.5 }); } for (let i = 0; i < np * 2; i++) K.caja(-a * 0.2, H + al * 0.62, -b / 2 + b * (i + 0.5) / (np * 2), 1.1, 1.0, 1.1, GR);
      K.caja(-a / 2 - 0.04, 0, 0, 0.12, 0.8, b, HO, { r: 0.9, b2: 1.0 });
    });
    const foco = (x, z) => K.obj(x, z, 0.3, () => { K.palo([0, 0, 0], [0, 19, 0], 0.24, AC, { r2: 0.13, n: 7 }); K.palo([0, 18.6, -1.5], [0, 18.6, 1.5], 0.10, GO); for (const s of [-1.3, -0.45, 0.45, 1.3]) K.caja(-0.25, 18.6, s, 0.35, 0.65, 0.6, 0xd8dcdf, { r: 0.2 }); });

    // ------------------------------------------------ EL SITIO (x: hacia el fondo; z: a la derecha de la imagen)
    esfera(DP.x, DP.z, DP.r, rota); esfera(2064, 31, 8.6); esfera(2064, -31, 8.6);
    tumbado(2012, 62, AZ); tumbado(2012, 96, AZ); tumbado(2023, 62, RO); tumbado(2023, 96, RO);
    torre(2082, -66, 47, 1.9, 0xd4d7d8, { cuello: 0 }); torre(2094, -76, 34, 2.5, BL, { cuello: 9 }); torre(2080, -80, 26, 1.7, 0xc9cdcf); torre(2096, -58, 21, 2.9, 0xdcdcd4, {}); torre(2112, -70, 39, 1.5, 0xcfd3d4, { cuello: 6 }); torre(2106, -90, 18, 2.2, BL);
    K.obj(2126, -52, 0.6, () => { K.caja(0, 0, 0, 9, 13, 11, 0x9a9f9c, { r: 0.7 }); K.caja(0, 13, 0, 6, 3.4, 7, 0x8a8f8c); K.palo([0, 16, 0], [0, 44, 0], 1.25, BL, { r: 0.6, n: 20 }); for (const y of [26, 34, 41]) K.palo([0, y, 0], [0, y + 3, 0], 1.29, RO, { n: 20, b2: 1.5 }); K.palo([0, 43.9, 0], [0, 44.2, 0], 1.35, NE, { n: 20, tapa: true }); });               // el horno, con su chimenea a franjas
    for (let i = 0; i < 3; i++) K.obj(2076 + i * 15, -98 + 4 * (i % 2), 0.6, () => { for (const [a, b] of [[-4, -5], [4, -5], [4, 5], [-4, 5]]) K.palo([a, 0, b], [a, 15, b], 0.24, GO, { n: 6 }); for (const y of [5, 10, 15]) { K.caja(0, y, 0, 9, 0.35, 11, GO); barandilla(-4.5, 4.5, -5.5, 5.5, y + 0.3); } K.palo([-1, 6.6, -4], [-1, 6.6, 4], 1.15, AC, { tapa: true, k: 0.5 }); K.palo([1.5, 11.8, -4], [1.5, 11.8, 4], 1.3, BL, { tapa: true }); K.palo([-4, 0.3, -5], [-4, 5, 5], 0.1, GO); K.palo([-4, 5, 5], [-4, 10, -5], 0.1, GO); for (let q = -3; q <= 3; q += 2) K.palo([0, 15, q], [0, 16.8, q], 0.9, GR, { tapa: true }); });       // las estructuras de proceso
    rack(2050, -92, 2050, 48, 6.6, 8); rack(2054, 48, 2140, 48, 6.6, 6); rack(2056, -48, 2120, -48, 6.6, 6);
    K.obj(2172, 104, 0.25, () => { const H = 66; for (let i = 0; i < 3; i++) { const a = 2.094 * i, w = y => 1.9 - 1.0 * y / H, p = y => [w(y) * Math.cos(a), y, w(y) * Math.sin(a)], q = y => [w(y) * Math.cos(a + 2.094), y, w(y) * Math.sin(a + 2.094)]; K.palo(p(0), p(H), 0.17, i % 2 ? BL : BL); for (let y = 0; y < H - 1; y += 4) { K.palo(p(y), q(y + 4), 0.07, GR); K.palo(p(y + 4), q(y + 4), 0.07, GR); } } K.palo([0, 0, 0], [0, H + 3, 0], 0.42, AC, { k: 0.4 }); K.palo([0, H + 3, 0], [0, H + 6.5, 0], 0.62, NE, { r: 0.8 }); for (const y of [44, 53, 62]) K.palo([0, y, 0], [0, y + 4, 0], 0.50, RO, { b2: 1 }); });      // la antorcha, apagada
    nave(2006, -96, 20, 40, 8.5, 0xc7ccca, 0x8f9da6); nave(2010, -52, 15, 22, 6, 0xd9d3c3, 0x9c5a42, { p: 0x49657c }); nave(2160, 20, 24, 46, 10, 0xb9c2c6, 0x7d8b94); nave(2150, -96, 18, 30, 7, 0xcfc9ba, 0x8f9da6); nave(1997, 30, 7, 10, 3.6, 0xe2ddd0, 0x8d8d88, { p: 0x3b4650 });
    for (const [x, z] of [[2030, 44], [2030, -40], [2090, 14], [1994, 84], [1992, -70], [2120, 76], [2140, -30], [2070, -110], [2195, -60]]) foco(x, z);
    for (let i = 0; i < 6; i++) K.obj(2128 + 7 * (i % 2), 62 + 6 * i, 0.9, () => { K.palo([0, 0, 0], [0, 6, 0], 2.4, BL, { tapa: true, n: 22 }); K.torus(0, 6.2, 0, 2.3, 0.07, AM, { n: 22 }); });
    for (const [x, z, c] of [[1994, -28, 0xb8bcc0], [1994, -24, 0x2c3e55], [1994, -20, 0xe5e5e2], [1994, -12, 0x7b1d1a], [1999, 52, 0xe8e8e4]]) K.obj(x, z, 0.4, () => { K.caja(0, 0.35, 0, 4.3, 0.75, 1.8, c, { r: 0.25 }); K.caja(0.2, 1.1, 0, 2.3, 0.6, 1.6, 0x20262c, { r: 0.1 }); }, { tope: 0.6 });        // coches
    for (const [z, c] of [[78, 0xe9e9e6], [84, 0xe9e9e6]]) K.obj(2036, z, 0.4, () => { K.palo([0, 2.2, -6], [0, 2.2, 5], 1.25, 0xdfe2e4, { tapa: true, n: 20, r: 0.25, k: 0.5 }); K.caja(0, 0.5, 7.2, 2.5, 2.6, 2.4, c, { r: 0.3 }); for (const q of [-5, -3.7, 3, 7]) K.caja(0, 0, q, 2.4, 1, 1, NE); }, { tope: 1.2 });          // cisternas
    // la valla: postes cada 4 m con sus tres alambres; en la puerta, los pilares
    const poste = (x, z, dx, dz) => { const d = Math.hypot(x - DP.x, z), c = rota ? cl(1.9 - d / 60) : 0; if (Math.abs(x - PL.x0) < 1 && Math.abs(z - PUERTA) < 6) return; if (rota && c > 0.8 && h2(x, z) < 0.6) return; hollin = c * 0.7; const i = c * 1.6 * (h2(z, x) - 0.2); K.palo([x, Y0, z], [x - i, Y0 + 2.4, z], 0.06, GR); if (!(rota && c > 0.5)) for (const y of [0.3, 1.2, 2.3]) K.palo([x, Y0 + y, z], [x + dx, Y0 + y, z + dz], 0.035, 0xb9bdbf); hollin = 0; };
    for (let z = PL.z0; z < PL.z1; z += 4) { poste(PL.x0, z, 0, 4); poste(PL.x1, z, 0, 4); } for (let x = PL.x0; x < PL.x1; x += 4) { poste(x, PL.z0, 4, 0); poste(x, PL.z1, 4, 0); }
    for (const s of [-6.5, 6.5]) K.caja(PL.x0, Y0, PUERTA + s, 1, 3.2, 1, 0xd8d2c4); K.caja(PL.x0 + 5, Y0, PUERTA - 11, 5, 3.2, 5, 0xe2ddd0); K.caja(PL.x0 + 5, Y0 + 3.2, PUERTA - 11, 6, 0.3, 6, 0x7d8388);
    if (rota) for (let i = 0; i < 260; i++) { const a = 6.2832 * h1(i + 300), d = 10 + 95 * Math.pow(h1(i + 700), 1.4), x = DP.x + d * Math.cos(a), z = d * Math.sin(a), s = 0.5 + 2.6 * Math.pow(h1(i + 900), 3); if (x < PL.x0 + 2 || Math.abs(z) > 116) continue; hollin = cl(1.5 - d / 80); mete(new THREE.BoxGeometry(s * 1.8, 0.12 + 0.5 * s * h1(i), s), [OX, GR, BL, GO][i % 4], { r: 0.85, m: T(x, Y0 + 0.2 + 0.3 * s, z, h1(i) * 1.4, a * 5, h1(i + 5) * 1.4) }); hollin = 0; }                              // chatarra por el suelo
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(IX); return g;
  }

  // ---------------------------------------------------------------- el suelo de la explanada, dibujado (grava, calles de asfalto, losas, manchas de aceite, balsa) y su versión quemada
  const W = PL.x1 - PL.x0, H = PL.z1 - PL.z0, px = 2048, sc = px / H;                                                        // u ↔ z, v ↔ x
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(W * sc); const g = cv.getContext('2d'), Zx = z => (z - PL.z0) * sc, Xy = x => (x - PL.x0) * sc;
  { g.fillStyle = '#b3a78f'; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 900; i++) { const r = (4 + 26 * h1(i)) * sc * 0.5, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, h1(i + 9) > 0.5 ? 'rgba(206,196,172,.16)' : 'rgba(120,106,84,.15)'); q.addColorStop(1, 'rgba(150,140,120,0)'); g.setTransform(1, 0, 0, 1, h1(i + 50) * cv.width, h1(i + 99) * cv.height); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); } g.setTransform(1, 0, 0, 1, 0, 0);
    const calle = (z0, x0, z1, x1, w, c = '#6e6d6a') => { g.lineCap = 'round'; g.strokeStyle = 'rgba(130,120,100,.55)'; g.lineWidth = (w + 2) * sc; g.beginPath(); g.moveTo(Zx(z0), Xy(x0)); g.lineTo(Zx(z1), Xy(x1)); g.stroke(); g.strokeStyle = c; g.lineWidth = w * sc; g.beginPath(); g.moveTo(Zx(z0), Xy(x0)); g.lineTo(Zx(z1), Xy(x1)); g.stroke(); };
    calle(PUERTA, 1980, PUERTA, 1999, 8); calle(-112, 1990, 112, 1990, 7); calle(-112, 1990, -112, 2200, 7); calle(112, 1990, 112, 2200, 7); calle(-112, 2200, 112, 2200, 7); calle(-22, 1990, -22, 2200, 7); calle(-112, 2140, 112, 2140, 6); calle(44, 1990, 44, 2040, 5);
    const losa = (x, z, a, b, c = '#c3bcae') => { g.fillStyle = 'rgba(90,82,68,.5)'; g.fillRect(Zx(z - b / 2 - 0.5), Xy(x - a / 2 - 0.5), (b + 1) * sc, (a + 1) * sc); g.fillStyle = c; g.fillRect(Zx(z - b / 2), Xy(x - a / 2), b * sc, a * sc); };
    for (const z of [-31, 31]) losa(2064, z, 24, 24); losa(DP.x, 0, 26, 26); losa(2017, 79, 24, 66); losa(2096, -76, 52, 50, '#aaa598'); losa(2126, -52, 16, 18); losa(2131, 77, 18, 42, '#a9a495'); losa(1996, -20, 8, 30, '#8a8882');
    g.fillStyle = '#6b6252'; g.fillRect(Zx(62), Xy(2152), 34 * sc, 40 * sc); g.fillStyle = '#2f5a5c'; g.fillRect(Zx(64), Xy(2154), 30 * sc, 36 * sc); g.fillStyle = 'rgba(130,180,190,.35)'; g.fillRect(Zx(64), Xy(2154), 30 * sc, 10 * sc);                  // la balsa
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(50,44,36,${0.05 + 0.14 * h1(i + 3)})`; g.beginPath(); g.ellipse(h1(i + 11) * cv.width, h1(i + 222) * cv.height, (0.5 + 3 * h1(i + 5)) * sc, (0.4 + 2 * h1(i + 6)) * sc, 3 * h1(i), 0, 6.3); g.fill(); }
    for (let i = 0; i < 150; i++) { g.strokeStyle = 'rgba(94,82,62,.18)'; g.lineWidth = 0.4 * sc; const x = h1(i + 31) * cv.width, y = h1(i + 77) * cv.height; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60 * h1(i), y + 90 * (h1(i + 1) - 0.5), x + 300 * (h1(i + 2) - 0.5), y + 200 * (h1(i + 3) - 0.5)); g.stroke(); }
    const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const k = 0.90 + 0.2 * h1(i * 0.0137); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } g.putImageData(im, 0, 0); }
  const tS = new THREE.CanvasTexture(cv); tS.colorSpace = THREE.SRGBColorSpace; tS.anisotropy = 8; const ruido = ruidoTex(THREE);
  const gS = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2); { const p = gS.attributes.position, u = gS.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getZ(i) + H / 2) / H, 1 - (p.getX(i) + W / 2) / W); }
  const cen = V((PL.x0 + PL.x1) / 2, Y0, 0);

  // ---------------------------------------------------------------- la sombra del sol: un mapa por estado, pintado una sola vez
  const gE = construye(false), gR = construye(true);
  const cs = new THREE.OrthographicCamera(-160, 160, 160, -160, 1, 700); cs.position.copy(cen).addScaledVector(E.dir, 350); cs.lookAt(cen); cs.updateMatrixWorld(true); cs.updateProjectionMatrix();
  const mapaDe = geo => { const rt = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.UnsignedByteType }), es = new THREE.Scene(), m = new THREE.Mesh(geo, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })); m.frustumCulled = false; es.add(m); rt.texture.minFilter = rt.texture.magFilter = THREE.NearestFilter;
    const a = renderer.getRenderTarget(), c = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(es, cs); renderer.setRenderTarget(a); renderer.setClearColor(c, al); return rt.texture; };
  const sE = mapaDe(gE), sR = mapaDe(gR), PV = new M4().multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse);

  // ---------------------------------------------------------------- materiales: PBR de three con su sombra, el fuego que las alumbra desde la bola, el hollín y las brasas
  const U = { tSo: { value: sE }, mSo: { value: PV }, uFu: { value: 0 }, uAl: { value: 60 }, uHo: { value: 0 }, uPx: { value: 0 }, tN: { value: ruido }, uE: { value: 0 } };
  const COM = /* glsl */`uniform sampler2D tSo, tN; uniform mat4 mSo; uniform float uFu, uAl, uHo, uE; varying vec3 vLo; varying vec3 vNo;
    float dSo(vec2 q) { return unpackRGBAToDepth(texture2D(tSo, q)); }
    float sombraPlanta() { vec4 p = mSo * vec4(vLo + normalize(vNo) * 0.22, 1.0); vec3 q = p.xyz * 0.5 + 0.5; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 1.0; float s = 0.0; for (int i = 0; i < 4; i++) { vec2 o = (vec2(mod(float(i), 2.0), floor(float(i) * 0.5)) - 0.5) / 1400.0; s += step(q.z - 0.0011, dSo(q.xy + o)); } return s * 0.25; }
    vec3 fuegoEn(vec3 n) { vec3 d = vec3(${DP.x.toFixed(1)}, ${Y0.toFixed(1)} + uAl, 0.0) - vLo; float l = length(d); return vec3(5.6, 2.0, 0.42) * uFu * clamp(dot(n, d / l) * 0.75 + 0.25, 0.0, 1.0) / (1.0 + l * l / 14000.0); }`;
  const LUZ = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= UNROLLED_LOOP_INDEX == 0 ? sombraPlanta() : 0.0;');
  const trata = (m, suelo) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vLo; varying vec3 vNo; ${suelo ? '' : 'attribute vec4 aM; attribute vec4 aF; varying vec3 vM; uniform float uPx;'}`)
        .replace('#include <begin_vertex>', suelo ? '#include <begin_vertex>' : 'vec3 transformed = position; { float d = length((modelViewMatrix * vec4(position, 1.0)).xyz); transformed += aF.xyz * max(0.0, d * uPx - aF.w); }')        // lo fino nunca baja de medio píxel
        .replace('#include <fog_vertex>', `#include <fog_vertex>\nvLo = ${suelo ? '(modelMatrix * vec4(transformed, 1.0)).xyz - vec3(0.0, modelMatrix[3].y - ' + (Y0 + 0.05).toFixed(2) + ', 0.0)' : 'transformed; vM = aM.xyz'}; vNo = normal; { float ad = ${suelo ? '2.2' : 'aM.w'}; if (ad > 0.0) { vec4 c2 = projectionMatrix * vec4(mvPosition.xyz * (1.0 - ad / length(mvPosition.xyz)), 1.0); gl_Position.z = c2.z / c2.w * gl_Position.w; } }`);
      s.fragmentShader = s.fragmentShader.replace('#include <packing>', '#include <packing>\n' + (suelo ? '' : 'varying vec3 vM;\n') + COM).replace('#include <lights_fragment_begin>', LUZ);
      if (!suelo) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec4 nz = texture2D(tN, vec2(vLo.x + vLo.z, vLo.y * 0.7) / 34.0); float suc = clamp((nz.a - 0.45) * 2.0 + 0.25, 0.0, 1.0) + 0.5 * smoothstep(0.55, 0.8, texture2D(tN, vec2(vLo.x * 0.7 + vLo.z, vLo.y * 0.06) / 9.0).a); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.67, 0.58), min(1.0, suc));
        float hol = uHo * smoothstep(0.15, 0.95, vM.z * 1.25 + (nz.b - 0.5) * 0.9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.017, 0.015, 0.0135), hol * 0.96);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vM.x, 0.95, hol);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y * (1.0 - hol);');
      else s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float dq = length(vLo.xz - vec2(${DP.x.toFixed(1)}, 0.0)); vec4 nz = texture2D(tN, vLo.xz / 90.0); float hol = uHo * (1.0 - smoothstep(20.0, 118.0, dq + (nz.a - 0.5) * 95.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.017, 0.0145, 0.0125) * (0.6 + 0.9 * nz.b), hol * 0.95);`);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * fuegoEn(normalize(vNo)); outgoingLight = mix(outgoingLight, vec3(0.50, 0.56, 0.64), 0.05);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'planta' + (suelo ? 1 : 0); return m; };
  const mP = trata(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1 }), false), mS = trata(new THREE.MeshStandardMaterial({ map: tS, color: 0xc4c4c4, roughness: 0.95 }), true);
  const oE = new THREE.Mesh(gE, mP), oR = new THREE.Mesh(gR, mP), sue = new THREE.Mesh(gS, mS); sue.position.set(cen.x, Y0 + 0.05, 0); for (const o of [oE, oR, sue]) { o.frustumCulled = false; G.add(o); }

  // ---------------------------------------------------------------- lo que arde en la planta rota: llamas y su humo negro, en tarjetas que miran al dron
  const FU = [[2064, 31, 20], [2064, -31, 24], [2017, 62, 15], [2023, 96, 10], [2088, -70, 26], [2050, -10, 14], [2050, 20, 11], [2044, -4, 30], [2100, 48, 9], [2010, -52, 12], [2030, 40, 7], [2076, -98, 13]], UF = { uE: U.uE, uNoc: { value: 1 }, tN: { value: ruido }, uSol: { value: E.sol.color.clone().multiplyScalar(E.sol.intensity / Math.PI) } };
  const tarjetas = humo => { const p = [], a = [], ix = []; FU.forEach(([x, z, h], i) => { const b = i * 4; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x, Y0, z); a.push(u, v, h * (humo ? 4.6 : 1), h1(i * 17 + 3)); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('aC', new THREE.Float32BufferAttribute(a, 4)); q.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: UF, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aC; varying vec4 vC; uniform float uE; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); float k = smoothstep(1.5, 5.0, uE); q.xy += vec2(aC.x * aC.z * ${humo ? '0.30' : '0.42'}, (aC.y - 0.04) * aC.z * (0.5 + 0.5 * k)); vC = aC; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `uniform sampler2D tN; uniform float uE, uNoc; uniform vec3 uSol; varying vec4 vC; ${RAMPA}
      void main() { float y = vC.y, s = vC.w * 17.0; ${humo
        ? `float x = vC.x * 1.15 - y * y * 0.22 * (0.6 + 0.4 * sin(s)); vec2 q0 = mat2(0.82, 0.57, -0.57, 0.82) * vec2(x * 0.10, y * 0.20 - uE * 0.018) * 1.25 + s; vec4 n = texture2D(tN, q0), m2 = texture2D(tN, q0 + vec2(-0.011, 0.010)); n = mix(n, texture2D(tN, q0 * 2.7 + 0.3), 0.3); float an = 0.13 + 0.42 * y, r = abs(x) / an + (n.a - 0.5) * 1.1 + (n.b - 0.5) * 0.5, a = (1.0 - smoothstep(0.45, 1.0, r)) * smoothstep(0.0, 0.10, y) * (1.0 - smoothstep(0.30, 0.88, y + (n.a - 0.5) * 0.3)) * 0.85 * smoothstep(1.0, 4.0, uE); a *= uNoc; if (a < 0.004) discard; float l = clamp(0.45 + 0.4 * x / an + (n.b - m2.b) * 2.5, 0.05, 1.0); gl_FragColor = vec4(vec3(0.050, 0.043, 0.038) * (vec3(0.10, 0.145, 0.22) + uSol * l * 0.8) + rampaFuego(0.42) * exp(-y * 14.0), a);`
        : `vec4 n = texture2D(tN, vec2(vC.x * 0.17 + s, y * 0.26 - uE * 0.33)), n2 = texture2D(tN, vec2(vC.x * 0.33 + s * 2.0, y * 0.5 - uE * 0.61)); float x = vC.x + (n.r - 0.5) * 0.9 * y, r = abs(x) * (1.0 + 1.1 * y) + y * 0.85 + (n.a - 0.5) * 0.9 + (n2.b - 0.5) * 0.4, a = 1.0 - smoothstep(0.55, 0.86, r); a *= uNoc; if (a < 0.01) discard; gl_FragColor = vec4(rampaFuego(clamp(0.90 - 0.42 * r - 0.12 * y + 0.2 * (n2.b - 0.5), 0.0, 1.0)), a * smoothstep(0.35, 1.0, uE));`}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); const o = new THREE.Mesh(q, m); o.frustumCulled = false; o.renderOrder = humo ? 9 : 8; G.add(o); return o; };
  const llamas = tarjetas(false), humos = tarjetas(true);

  const set = (t, cam) => {
    const e = S.edad(t); G.visible = S.hayMundo(t); if (!G.visible) return;
    const rota = e > 0.3; oE.visible = !rota; oR.visible = rota; U.tSo.value = rota ? sR : sE; U.uE.value = Math.max(0, e); U.uHo.value = rota ? 1 : 0; UF.uNoc.value = t < S.TB.vuelve ? 1 - sm(S.TB.cae + 0.10, S.TB.vacio - 0.05, t) : 1; llamas.visible = humos.visible = rota && UF.uNoc.value > 0.004;
    if (e > 0) { U.uAl.value = S.bola.alto(e) * 0.42; U.uFu.value = S.luz(t) * (1 + 0.09 * Math.sin(e * 23.1) + 0.07 * Math.sin(e * 37.7 + 1.3)); } else U.uFu.value = 0;
    U.uPx.value = Math.tan(cam.fov * Math.PI / 360) / (960 * (window.PR || 1) * (window.SS || 1)) * 0.55;
  };
  return { G, set };
}
