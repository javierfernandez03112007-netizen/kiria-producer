// LOS OTROS CUATRO del Battle Royale: bomberos en prácticas (él alto y rubio con barba · ella con gafas · él ancho, negro · ella pecosa), con el mismo traje que los protagonistas, pero ligeros: se ven a 4,6–6 m y solo entre TB.batalla − 0,4 y TB.cambio.
// Entran a paso vivo por los dos lados con el móvil en la mano (SIT.COMPAS), se plantan hombro con hombro y juegan; uno le da un codazo a la de al lado; ella asiente con el acierto; con el fallo se ríen los cuatro (uno se dobla) y, con TB.senalan,
// levantan la vista y nos señalan, cada uno a su manera, sin quitarle ojo al dron. TODO es función pura de t.
//   const K = await makeCompaneros(THREE, R, ctx) → { G, set(t, cam), uno(i) → { G }, ancla('compa_0'…'compa_3', t) → [x, y, z] (0,12 m por encima del casco) }      caras: companeros_cara.js
import { cl, mx, sm, kf } from './estado.js';
import { tramo, pega } from './base.js';
import { parpadeo, saltitos } from './persona.js';
import { aligeraMalla } from './aligera.js';
import { caraLigera } from './companeros_cara.js';
import { makeMovil, agarre } from './movil_mano.js';
import { toma } from './camara.js';
const TAU = Math.PI * 2, GR = Math.PI / 180, on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);
const ga = (a, b, w) => Math.exp(-(((a - b) / w) ** 2));

// QUIÉN es cada uno. esc: talla · ancho, fondo, tripa: complexión (en el traje) · rasgos(x, dy, z, fr): cuánto se mueve cada punto de la cara (dy, desde los ojos; fr: 1 delante, 0 nuca)
const GENTE = [
  { q: 'nov', esc: 1.055, ancho: -0.02, tripa: 0, semilla: 9, suc: 0.30, casco: 0xe9e7df, funda: 0x23406a, cara: { piel: 0x9c6c54, ceja: 0x4a2c14, barba: 0.85, bigote: 0.80, gruesa: 1.05, iris: 0x35506a, labio: 0x96524a, luz: 0.26, rasgos: (x, y, z, f) => [-0.05 * x * f * sm(-0.02, -0.09, y), 0.10 * Math.min(0, y + 0.03) * f, f * (0.004 * ga(x, 0, 0.022) * ga(y, -0.112, 0.016) + 0.005 * ga(x, 0, 0.010) * ga(y, -0.030, 0.016))] } },
  { q: 'vet', esc: 1.095, ancho: -0.02, tripa: 0, semilla: 12, suc: 0.22, casco: 0xefc02a, funda: 0x8a2f4a, gafas: true, cara: { piel: 0x8a5a40, ceja: 0x1a0f0a, gruesa: 0.95, iris: 0x3a2012, labio: 0x8c3c3a, luz: 0.24, rasgos: (x, y, z, f) => [0.05 * x * f * ga(y, -0.045, 0.03), 0.03 * Math.min(0, y + 0.03) * f, 0] } },
  { q: 'nov', esc: 1.030, ancho: 0.075, tripa: 0.024, semilla: 15, suc: 0.35, casco: 0xe9e7df, funda: 0x1b1d22, cara: { piel: 0x5c3524, ceja: 0x0c0807, barba: 0.18, bigote: 0.55, gruesa: 1.15, iris: 0x24130b, labio: 0x7a4038, luz: 0.40, rasgos: (x, y, z, f) => [x * f * (0.085 * sm(-0.005, -0.07, y) + 0.22 * ga(Math.abs(x), 0.013, 0.010) * ga(y, -0.046, 0.013)), -0.05 * Math.min(0, y + 0.05) * f, f * 0.003 * ga(Math.abs(x), 0.010, 0.022) * ga(y, -0.074, 0.014)] } },
  { q: 'vet', esc: 1.055, ancho: 0.03, tripa: 0.004, semilla: 21, suc: 0.28, casco: 0xefc02a, funda: 0x2d6a4c, cara: { piel: 0x8c5a46, ceja: 0x7a4a26, pecas: 1, gruesa: 0.85, iris: 0x3f6a4a, labio: 0xa04e4a, luz: 0.18, rasgos: (x, y, z, f) => [-0.045 * x * f * sm(-0.04, -0.10, y), 0.07 * Math.min(0, y + 0.03) * f, f * 0.004 * ga(x, 0, 0.009) * ga(y, -0.040, 0.012)] } },
];

export async function makeCompaneros(THREE, R, ctx) {
  const { S, T, SIT, KEYS } = ctx, TB = S.TB, G = new THREE.Group(); G.name = 'companeros'; const V = (x, y, z) => new THREE.Vector3(x, y, z), n3 = (x, y, z) => V(x, y, z).normalize(), sg = s => (s === 'L' ? 1 : -1);
  await R.cargarCuerpos(['hombre', 'mujer']); const CU = { nov: (await import('./nov_cuerpo.js')).makeCuerpo(THREE, R), vet: (await import('./vet_cuerpo.js')).makeCuerpo(THREE, R) };
  // sus sitios son los de SIT.COMPAS, menos el alto (0): un paso atrás y hacia dentro, asomado por encima del hombro de ella (en −0,49 lo tapaba entero el novato) y la de la derecha, 5 cm hacia dentro
  const SITIO = SIT.COMPAS.map((c, i) => (i === 0 ? { ...c, x: c.x + 0.175, z: c.z - 0.50, yaw: 6 } : i === 3 ? { ...c, x: c.x - 0.05 } : c));
  const T0 = TB.batalla - 0.40, T1 = TB.cambio, dron = t => V(...toma(KEYS, t).p);

  // ================================================================ vestirlos y aligerarlos
  // la complexión: el traje se ensancha (o se afina) alrededor del tronco y las piernas; las mangas acompañan sin separarse del hueso
  function complexion(P, d) {
    const k = P.info.H / 1.79, hecho = new Set(); for (const m of P.traje) { const a = m.geometry.attributes.position; if (hecho.has(a)) continue; hecho.add(a);
      for (let i = 0; i < a.count; i++) { const x = a.getX(i) / k, y = a.getY(i) / k, z = a.getZ(i) / k, tr = 1 - sm(0.20, 0.27, Math.abs(x)) * sm(0.95, 1.05, y), al = sm(0.10, 0.45, y) * (1 - sm(1.44, 1.56, y)), t = d.tripa * ga(y, 1.06, 0.17) * sm(-0.02, 0.10, z) * tr; a.setX(i, k * (x + d.ancho * al * (1 - 0.75 * ga(y, 0.72, 0.17)) * (y < 0.66 ? (x - Math.sign(x) * 0.15) : cl(x, -0.21, 0.21)))); a.setZ(i, k * (z + 0.8 * d.ancho * al * tr * z + t)); } a.needsUpdate = true; }
  }
  const gafas = (() => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.35 }), c = new THREE.MeshStandardMaterial({ color: 0xcfe0ea, roughness: 0.06, transparent: true, opacity: 0.13, depthWrite: false }); return (r, sep) => { for (const e of [1, -1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.0205, 0.0014, 6, 22), m), l = new THREE.Mesh(new THREE.CircleGeometry(0.0200, 20), c), p = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0040, 0.070), m); a.scale.y = l.scale.y = 0.86; a.position.set(e * sep, 0, 0); l.position.copy(a.position); p.position.set(e * (sep + 0.0215), 0.004, -0.035); p.rotation.y = -0.10 * e; g.add(a, l, p); } const b = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0013, 6, 10, Math.PI), m); b.position.y = 0.001; g.add(b); return g; }; })();
  async function hace(d, i) {
    const C = CU[d.q], nov = d.q === 'nov', grp = new THREE.Group(); grp.name = 'compa_' + i; G.add(grp);
    const P = C.bombero({ parque: 2, cuerpo: nov ? 'hombre' : 'mujer', era: false, semilla: d.semilla, suciedad: d.suc, piel: d.cara.piel, casco: d.casco, color: 0x6b5735 }); grp.add(P.G);
    const CARA = await caraLigera(THREE, P, d.q, d.cara);
    P.G.traverse(q => { if (q.name === 'casco2') { q.rotation.x = nov ? -0.13 : -0.12; q.position.y += nov ? 0.010 : 0.008; } });
    complexion(P, d); P.trajeFino(false); aligeraMalla(THREE, P.mesh, 3600);
    P.G.traverse(q => { if (!q.isMesh || q === P.mesh || q === CARA.mesh || P.traje.includes(q)) return; const n = q.geometry.index ? q.geometry.index.count / 3 : 0; if (n > 300) aligeraMalla(THREE, q, Math.max(260, n * 0.24)); if (n < 700 || q.name === 'ojo') q.castShadow = false; });
    if (d.gafas) { const g = gafas(CARA.r, CARA.sep); P.pegar(g, 'head', CARA.ojos.clone().add(V(0, -0.002, 0.0265))); }
    const M = makeMovil(THREE, { funda: d.funda }); M.traverse(q => { q.castShadow = false; });
    P.G.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); grp.scale.setScalar(d.esc); grp.updateMatrixWorld(true);
    const kH = P.info.H / 1.79, yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.016;
    return { i, d, C, P, CARA, G: grp, K: agarre(THREE, C, M), M, kH, yCad, e: d.esc, top: V(0, P.info.top + 0.052 - P.rest.head.h.y, P.info.cz - P.rest.head.h.z) };
  }
  const Q = []; for (let i = 0; i < 4; i++) Q.push(await hace(GENTE[i], i));

  // ================================================================ por dónde entran (en las medidas de cada uno: el mundo partido por su talla)
  const LLE = [TB.llegaCompas - 0.03, TB.llegaCompas - 0.20, TB.llegaCompas - 0.13, TB.llegaCompas + 0.04];
  Q.forEach((q, i) => {
    const c = SITIO[i], s = Math.sign(c.x - c.de[0]), z0 = i ? 0.42 : 0.37, e = q.e, dentro = i === 1 || i === 2, pts = [[c.de[0], i ? c.de[1] : z0], ...(dentro ? [[c.x - 0.85 * s, z0 - 0.01], [c.x - 0.22 * s, z0 + 0.26]] : [[c.x - 1.95 * s, z0], [c.x - 0.92 * s, z0 + 0.02], [c.x - 0.30 * s, z0 + (i ? 0.34 : 0.13)]]), [c.x, c.z]].map(p => [p[0] / e, p[1] / e]);
    q.b = { x: c.x / e, z: c.z / e, yaw: c.yaw * GR }; q.CA = q.C.camino(q.C.ritmo(pts, TB.batalla - 0.38 + 0.02 * i, LLE[i], 1.15, 1.5), q.P.info.H, { paso: 1.06 }); q.t1 = LLE[i];
    q.fin = q.C.marcha(q.P, q.CA, q.t1); const F = [[0.150, 0.05, 0.20, -0.150, -0.05, -0.24], [0.125, 0.02, 0.16, -0.125, 0.07, -0.20], [0.175, 0.04, 0.26, -0.175, -0.01, -0.28], [0.120, -0.04, 0.18, -0.140, 0.06, -0.24]][i]; q.pies = { L: q.C.pie(q.b, F[0], F[1], F[2]), R: q.C.pie(q.b, F[3], F[4], F[5]) };
  });
  // en el mundo: el móvil que mira cada uno, las cabezas de los demás, la espalda del novato y el dron
  const cab = i => { const c = SITIO[i]; return V(c.x, 1.64 * Q[i].e * (Q[i].d.q === 'vet' ? 0.945 : 1), c.z + 0.05); };

  // ================================================================ gestos de los brazos
  const conCodo = (f, c) => (P, s) => { const ik = P.ik; P.ik = (a, W) => ik.call(P, a, W, V(c[0] * sg(s), c[1], c[2])); f(P, s); delete P.ik; };      // los codos, pegados al cuerpo: van hombro con hombro
  const pulgar = (P, s, t, f) => { const k = Math.max(0, Math.sin(t * f)) ** 3; P.girar(`finger1-2.${s}`, 0.20 * k, 0, 0.16 * k * sg(s)); P.girar(`finger1-3.${s}`, 0.25 * k, 0, 0); };
  const suelto = (ab = 0.16, fl = 0.30) => (P, s) => { const g = sg(s), C = P.C0; P.apuntar(C.UA(s), n3(ab * g, -1, 0.02)); P.apuntar(C.LA(s), n3(0.10 * g, -1, fl)); P._mano(s, V(0.02 * g, -1, fl * 0.7), V(-0.9 * g, 0, 0.5)); P.puño(s, 0.40); };
  const muslo = (P, s) => P.C0.enRodilla(s, 0.70, 0.125)(P, s);                                                              // doblado de risa: la mano en su muslo
  const barriga = (P, s) => { const g = sg(s), k = P.info.H / 1.79, W = P._local('spine04').add(V(0.045 * g, 0.03, 0.225 + 0.03 * (P.gordo || 0)).multiplyScalar(k)); P.ik(s, W, V(0.75 * g, -1, -0.10)); P._mano(s, V(-0.92 * g, 0.10, 0.10), V(-0.05 * g, 0, -1)); P.puño(s, 0.25); };
  const codazo = k => (P, s) => { const g = sg(s), C = P.C0; P.girar(`clavicle.${s}`, 0, 0, 0.12 * g * k); P.apuntar(C.UA(s), n3(mx(0.28, 1.05, k) * g, -1, 0.10)); P.apuntar(C.LA(s), n3(-0.62 * g, mx(-0.10, 0.02, k), 0.80)); P._mano(s, V(-0.70 * g, 0.05, 0.72), V(-0.1 * g, -1, -0.1)); P.puño(s, 0.75); };
  // señalar al dron: el dedo va al punto p del mundo; dob 0 brazo estirado … 1 encogido, con el codo abajo; palma: hacia dónde mira (en el cuerpo)
  const senala = (p, dob = 0, alto = 0, palma = [-0.35, -1, 0]) => (P, s) => { const g = sg(s), C = P.C0, d = P.mesh.worldToLocal(p.clone()).sub(P._local(`upperarm01.${s}`)).normalize(); d.y += alto; d.normalize(); P.girar(`clavicle.${s}`, 0, -0.20 * g * (1 - 0.7 * dob), 0.10 * g);
    P.apuntar(C.UA(s), d.clone().multiplyScalar(mx(1, 0.42, dob)).add(V(0.10 * g, -0.10 - 0.85 * dob, -0.10 * dob)).normalize()); P.apuntar(C.LA(s), d.clone().add(V(-0.06 * g, 0.03 + 0.14 * dob, 0)).normalize()); P._mano(s, d, V(palma[0] * -g, palma[1], palma[2])); P.puño(s, 0.92, true); };

  // señalar por delante del pecho, por el hueco que dejan los de delante: el puño en [x, y, z] desde el cuello y el dedo al punto p
  const asoma = (p, [x, y, z], palma = [0.30, -1, 0]) => (P, s) => { const g = sg(s), k = P.info.H / 1.79, W = P._local('neck01').add(V(x, y, z).multiplyScalar(k)), d = P.mesh.worldToLocal(p.clone()).sub(W).normalize(); P.girar(`clavicle.${s}`, 0, -0.22 * g, 0.06 * g); P.ik(s, W, V(0.55 * g, -1, -0.05)); P._mano(s, d, V(palma[0] * -g, palma[1], palma[2])); P.puño(s, 0.92, true); };

  // ================================================================ LA ACTUACIÓN: qué hace cada uno en t
  const EM = TB.preg1 + 0.10, RI = [0.02, 0.10, 0.00, 0.16], SE = [0.05, 0.00, 0.14, 0.09].map(x => TB.senalan + x);      // EM: el codazo · RI: cuándo se echa a reír cada uno · SE: cuándo señala cada uno
  function guion(q, t) {
    const i = q.i, r0 = TB.mal + RI[i], g = { t, de: sm(q.t1 - 0.04, q.t1 + 0.30, t) };                                                       // de: ya de pie en su sitio
    g.ve = sm(SE[i] - 0.16, SE[i] + 0.08, t); g.se = sm(SE[i] - 0.02, SE[i] + 0.34, t); g.golpe = pega(t, SE[i] + 0.27, 0.16, 0.06);
    g.risa = sm(r0, r0 + 0.22, t) * (1 - 0.55 * sm(SE[i] - 0.05, SE[i] + 0.35, t)); g.ja = Math.sin((t - r0) * TAU * (4.3 + 0.35 * i)) * g.risa * (1 - 0.75 * g.se);
    g.dobla = 0; g.atras = (i === 2 ? kf(t, [[TB.mal, 0], [TB.mal + 0.24, 1.15], [TB.mal + 0.52, 0.35], [TB.mal + 0.80, 1.05], [TB.mal + 1.10, 0.45], [SE[2] - 0.12, 0.70], [SE[2] + 0.12, 0]]) : i === 3 ? sm(TB.mal + 0.2, TB.mal + 0.5, t) * (1 - g.ve) : 0);
    g.codo = i === 2 ? Math.max(0.9 * tramo(t, EM - 0.02, EM + 0.02, 0.11, 0.16), tramo(t, EM + 0.30, EM + 0.33, 0.10, 0.22)) : 0; g.arma = i === 2 ? tramo(t, EM - 0.34, EM + 0.62, 0.26, 0.28) : 0;
    g.empuja = i === 1 ? pega(t, EM + 0.08, 0.14, 0.07) * 0.8 + pega(t, EM + 0.40, 0.18, 0.07) : 0;
    g.si = i === 1 ? tramo(t, TB.bien + 0.02, TB.bien + 0.62, 0.08, 0.12) * Math.sin((t - TB.bien) * TAU * 2.4) : i === 3 ? tramo(t, TB.bien + 0.30, TB.bien + 0.7, 0.1, 0.15) * 0.45 * Math.sin((t - TB.bien) * TAU * 2.1) : 0;
    g.bien = tramo(t, TB.bien, TB.preg2 - 0.05, 0.14, 0.25); g.ten = tramo(t, TB.siempre2 - 0.1, TB.mal, 0.25, 0.08); return g;                    // ten: aguantan la respiración con la segunda
  }
  function miras(q, t) {                                            // [[desde, punto, dura], …]
    const i = q.i, c = SITIO[i], a = c.yaw * GR, f = (dy, ab, dz) => V(c.x + Math.cos(a) * dy + Math.sin(a) * dz, ab * q.e, c.z - Math.sin(a) * dy + Math.cos(a) * dz), MO = f(i === 3 ? -0.05 : 0.04, q.d.q === 'vet' ? 1.33 : 1.40, 0.62), CAM = dron(t), LL = q.t1, el = V(SIT.NOVATO.caja.x + 0.2, 1.55, SIT.NOVATO.caja.z);
    const PR = { 0: [[LL + 0.42, cab(1), 0.26], [LL + 0.95, MO, 0.26], [TB.bien + 0.18, el, 0.26], [TB.preg2 - 0.12, MO, 0.28], [TB.siempre2 + 0.10, cab(1), 0.22], [TB.toque2 - 0.02, MO, 0.22], [TB.mal + 0.06, el, 0.24], [TB.sitio + 0.08, cab(1), 0.26]],
      1: [[LL + 0.22, cab(0), 0.26], [LL + 0.62, MO, 0.26], [EM + 0.16, cab(2), 0.20], [EM + 0.72, MO, 0.28], [TB.preg2 + 0.02, cab(0), 0.24], [TB.toque2 - 0.12, MO, 0.24], [TB.mal + 0.10, cab(2), 0.24], [TB.sitio - 0.02, el, 0.28]],
      2: [[LL + 0.30, cab(3), 0.26], [EM - 0.36, cab(1), 0.24], [EM + 0.66, MO, 0.28], [TB.bien + 0.10, cab(1), 0.24], [TB.preg2, MO, 0.24], [TB.mal + 0.02, el, 0.22], [TB.sitio + 0.20, cab(3), 0.26]],
      3: [[LL + 0.46, cab(2), 0.26], [EM + 0.10, MO, 0.26], [EM + 0.45, cab(2), 0.24], [EM + 0.95, MO, 0.26], [TB.preg2 - 0.05, el, 0.26], [TB.siempre2 + 0.12, MO, 0.24], [TB.mal + 0.14, cab(2), 0.24], [TB.sitio + 0.04, el, 0.26]] }[i];
    return { L: [[-9, MO], ...PR, [SE[i] - 0.18, CAM, 0.22]], MO, CAM };
  }
  function pose(q, t) {
    const { P, C, K, i, kH } = q, g = guion(q, t), { L: ML, MO, CAM } = miras(q, t), re = Math.sin(t * TAU * 0.31 + i * 2), w = 0.030 * kf(t, [[q.t1 + 0.3, 0], [q.t1 + 1.1, i % 2 ? 1 : -1], [TB.bien + 0.4, i % 2 ? -0.7 : 0.8], [TB.mal, 0.2], [SE[i], i % 2 ? 0.8 : -0.8]]) + 0.006 * on(t, i, 0.21), cy = Math.cos(q.b.yaw), sy = Math.sin(q.b.yaw);
    const f = [2.7, 3.4, 2.3, 3.0][i] * TAU, ad = 0.10 * g.se * [1, 0.7, 1.3, 1][i] + 0.03 * g.golpe, la = w - 0.055 * g.empuja - (i === 1 ? 0.035 : 0) - 0.045 * g.codo - 0.02 * g.arma;                                         // ad: adelanta el cuerpo al señalar
    P.C0 = C; P.gordo = q.d.tripa * 30; K.f.alto = -0.150 - 0.020 * g.dobla - 0.055 * g.se; K.f.lejos = 0.325 + 0.03 * (q.d.tripa > 0.01 ? 1 : 0) - 0.045 * g.se; K.f.lado = (i === 3 ? -1 : 1) * (0.045 + 0.075 * g.se); K.f.ladea = 0.10 * Math.sin(i * 2.1) + (i === 3 ? 0.10 : -0.10) * g.se;
    const est = { x: q.b.x + (cy * la + sy * ad) / q.e, z: q.b.z + (-sy * la + cy * ad) / q.e, yaw: q.b.yaw, y: q.yCad - 0.010 - 0.004 * Math.abs(g.ja) + 0.003 * re - 0.085 * g.dobla - 0.012 * g.arma - 0.02 * g.se,
      pel: [0.02 + 0.24 * g.dobla - 0.03 * g.atras + 0.05 * g.se, 0.04 * Math.sin(i * 3) + (i === 3 ? -0.16 : 0.14) * g.se, -1.1 * w], tro: [0.06 + 0.014 * re + 0.45 * g.dobla - 0.15 * g.atras + 0.045 * g.ja + 0.05 * g.se + 0.03 * g.ten, [0.05, 0.05, 0, -0.05][i] + (i === 3 ? -0.26 : 0.24) * g.se - 0.10 * g.arma, 1.6 * w + 0.10 * g.empuja - 0.07 * g.arma * (i === 2 ? -1 : 1) + 0.03 * g.ja * (i % 2 ? 1 : -1)],
      cab: [-0.20 * (1 - g.ve) + 0.13 * g.si - 0.12 * g.atras - 0.10 * g.dobla + 0.05 * g.ja, 0.02 * on(t, i + 5, 0.33), [0.05, -0.04, 0.03, -0.06][i] + 0.10 * g.risa * (i % 2 ? 1 : -1) * (1 - g.se) + 0.09 * g.se * [-1, 1, 0.5, -1][i] + 0.10 * g.empuja], mira: ML, rods: [] };
    // los pies: del último paso de la marcha a su postura, uno detrás de otro; clavados hasta el final
    const kL = cl((t - q.t1 - 0.02) / 0.20), kR = cl((t - q.t1 - 0.20) / 0.20), F0 = q.fin.pies; est.pies = { L: C.paso(F0.L, q.pies.L, kL, 0.035), R: C.paso(F0.R, q.pies.R, kR, 0.035) };
    // los brazos: mT, la mano del móvil; mS, la otra (juega a dos manos, da codazos, se ríe y señala)
    const mT = i === 3 ? 'R' : 'L', mS = i === 3 ? 'L' : 'R', una = conCodo((p, s) => { K.una(p, s); pulgar(p, s, t, f); }, [0.22, -1, -0.22]), dos = conCodo((p, s) => { K.dos(p, s); pulgar(p, s, t + 0.17, f * 1.13); }, [0.22, -1, -0.22]), jue = i !== 2;
    const DIR = [asoma(CAM, [0.050, -0.085, 0.40 + 0.03 * g.golpe], [1, -0.25, 0.1]), senala(CAM, 0.62, 0.05, [-1, -0.25, 0.1]), senala(CAM, 0.10, 0.10, [1, -0.25, 0.1]), asoma(CAM, [-0.120, -0.060, 0.43 + 0.03 * g.golpe])][i];
    const S1 = [[1, suelto(0.20, i === 2 ? 0.42 : 0.30)]]; if (jue) S1.push([sm(q.t1 + 0.05, q.t1 + 0.42, t) * (1 - sm(SE[i] - 0.10, SE[i] + 0.06, t)), dos]); if (g.arma > 0) S1.push([g.arma, codazo(g.codo)]); if (g.dobla > 0) S1.push([g.dobla, muslo]); if (i >= 2 && g.atras > 0) S1.push([i === 2 ? sm(TB.mal, TB.mal + 0.3, t) * (1 - g.ve) : g.atras, barriga]); if (g.se > 0) S1.push([g.se, DIR]);
    est[mT] = [[1, una]]; est[mS] = S1;
    if (g.de < 1) { const a = C.marcha(P, q.CA, Math.min(t, q.t1)); a[mT] = [[1, una]]; a.mira = [[-9, V(a.x * q.e + 1.2 * Math.sin(a.yaw), 1.42 * q.e, a.z * q.e + 1.2 * Math.cos(a.yaw))], [q.t1 - 0.75, MO, 0.3]]; const pies = t < q.t1 ? a.pies : est.pies, m = C.mez(a, est, g.de); m.pies = pies; C.pon(P, m, t); } else C.pon(P, est, t);
    K.pon(P); return { g, ML, CAM, MO };
  }

  // ================================================================ las caras
  const aL = new THREE.Vector3();
  function cara(q, t, { g, ML, CAM }) {
    const { P, CARA, i } = q, ri = g.risa, f = {}, son = [0.25, 0.35, 0.45, 0.30][i];
    const al = ri * (1 - 0.55 * g.ve);                                 // la risa: la boca ancha, las mejillas arriba y los ojos achinados (nada de cejas altas: parecería un susto)
    f.abre = 0.03 + ri * (0.26 + 0.14 * Math.max(0, g.ja)) * (1 - 0.55 * g.se) + 0.05 * g.se + 0.10 * g.empuja + 0.05 * g.arma; f.sonrie = Math.min(1.15, son * (1 - 0.8 * g.ten) + 1.0 * ri + 0.45 * g.bien + 0.4 * g.arma + 0.35 * g.ve); f.ancha = 0.4 * son * (1 - 0.6 * g.ten) + 0.55 * ri + 0.35 * g.bien + 0.30 * g.arma + 0.25 * g.empuja; f.eleva = 0.25 * al; f.entorna = 0.80 * al + 0.12 + 0.15 * g.se; f.u = 0.35 * g.ten * (i % 2);
    f.cejas = 0.08 + 0.55 * g.ten + 0.30 * g.bien + 0.22 * g.ve * (i === 2 ? 0 : 1) + 0.5 * g.empuja; f.ceno = 0.40 * g.ten * (i === 0 || i === 2 ? 1 : 0) + (i === 2 ? 0.12 * g.se : 0); f.cierra = 0.35 * g.ten * (i === 0 ? 1 : 0); f.ojoAbre = 0.10 + 0.25 * g.ten; f.cuello = 0.15 * ri;
    let p = ML[0][1]; for (const [t0, v] of ML) if (t >= t0 - 0.05) p = v;
    const Qh = P._qCuerpo('head'), e = P._local('head').add(CARA.ojos.clone().applyQuaternion(Qh)), d = P.mesh.worldToLocal(aL.copy(p)).sub(e).applyQuaternion(Qh.invert()), [sx, sy] = saltitos(t, i * 3 + 1, 0.03), ob = [cl(Math.atan2(d.x, d.z), -0.40, 0.40), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.36, 0.16)];
    f.mira = [ob[0] + sx, ob[1] + sy]; f.parpado = Math.max(parpadeo(t, i * 1.7 + 0.6, ML.slice(1).filter((_, j) => (j + i) % 2 === 0).map(x => x[0] + 0.06)), 0.55 * g.dobla, i === 3 ? 0.45 * g.atras : 0); CARA.set(f);
  }

  // ================================================================ montaje
  let act = null; const hecho = Q.map(() => null), pon = (q, t) => { if (hecho[q.i] && hecho[q.i].t === t) return hecho[q.i]; return (hecho[q.i] = { t, ...pose(q, t) }); };
  function set(t) { G.visible = t >= T0 && t <= T1; act = t; for (const q of Q) q.G.visible = G.visible; if (!G.visible) return; for (const q of Q) cara(q, t, pon(q, t)); }
  function ancla(n, t) { const q = Q[+n[6]]; if (!q) return null; const tt = cl(t, T0, T1); pon(q, tt); const p = q.P.mesh.localToWorld(q.P._local('head').add(q.top.clone().applyQuaternion(q.P._qCuerpo('head')))); if (act !== null && act !== tt && act >= T0 && act <= T1) pon(q, act); return [p.x, p.y + 0.12, p.z]; }
  set(TB.senalan + 1); let tri = 0; G.traverse(o => { if (o.isMesh && o.visible) { const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { G, set, ancla, uno: i => ({ G: Q[i].G }), tri: Math.round(tri), Q };
}
