// LOS CINCO COMPAÑEROS: bomberos en prácticas con el mismo traje que él, pero ligeros (parte de companeros.js de «¡Ha rescatado un colchón!»). 0 · la pecosa, SU RIVAL · 1 · el ancho, el del CAÑÓN DE CONFETI, que se aburre con todo · 2 · la de las gafas
// 3 · el alto, rubio, con barba · 4 · el del bigote, el que se lleva las manos al casco. LEJOS: le gritan que SUBA · PATIO: a los lados del 0, asienten cada vez menos y «¡claro!» · JUEGO: la 0 planta la bota en la caja de enfrente; los otros cuatro, detrás del móvil, con la cara por encima del borde.
// TODO es función pura de t y cuelga de S.T, S.TB y S.cuento (lo de «lejos» va seguido a través del bucle).      posturas y cañón: companeros_postura.js · caras: companeros_cara.js
//   const K = await makeCompaneros(THREE, R, ctx) → { G, set(t, cam), uno(i) → { G }, ancla('compa_0'…'compa_4' | 'canon', t) → [x, y, z], ruta(i, t) }      'canon': la boca del cañón, YA en su sitio del patio aunque él aún se vea «lejos» (el confeti sube desde fuera de cuadro)
import { cl, mx, sm, kf } from './estado.js';
import { tramo, pega } from './base.js';
import { parpadeo, saltitos } from './persona.js';
import { aligeraMalla } from './aligera.js';
import { caraLigera } from './companeros_cara.js';
import { makeBrazos, tuboCanon, confetiEncima } from './companeros_postura.js';
import { makeMovil, agarre } from './movil_mano.js';
import { toma } from './camara.js';
const TAU = Math.PI * 2, GR = Math.PI / 180, on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1), ga = (a, b, w) => Math.exp(-(((a - b) / w) ** 2)), BL = 0xe9e7df, CR = 0xefe3a4;

// DÓNDE está cada uno (afina SIT.COMPAS para esta cámara): lejos, al sol y a la derecha de él (en su sitio de SIT los tapaban la escala y él mismo) · patio, los que de verdad salen en el contrapicado · juego, más cerca y apretados: las caras, por encima del borde del teléfono y entre los dos que juegan delante
const SITIO = [
  { lejos: [10.35, -10.4], patio: [3.30, 2.35, -14], juego: null },
  { lejos: [11.95, -12.15], patio: [0.70, 1.15, 10], juego: [-0.29, 3.00, 8] },
  { lejos: [11.35, -10.1], patio: [2.55, 1.00, -4], juego: [0.10, 3.44, 4] },
  { lejos: [10.85, -11.75], patio: [3.95, 1.75, -18], juego: [0.985, 3.02, -8] },
  { lejos: [12.2, -10.9], patio: [4.35, 2.75, -24], juego: [0.625, 3.46, -4] }];
// QUIÉN es cada uno. esc: talla · ancho, tripa: complexión (en el traje) · rasgos(x, dy, z, fr): cuánto se mueve cada punto de la cara
const GENTE = [
  { q: 'vet', esc: 1.035, ancho: 0.02, tripa: 0.004, semilla: 21, suc: 0.28, casco: CR, funda: 0x2d6a4c, nT: 5200, cara: { nPiel: 3400, piel: 0x8c5a46, ceja: 0x7a4a26, pecas: 1, gruesa: 0.85, iris: 0x3f6a4a, labio: 0xa04e4a, luz: 0.18, rasgos: (x, y, z, f) => [-0.045 * x * f * sm(-0.04, -0.10, y), 0.07 * Math.min(0, y + 0.03) * f, f * 0.004 * ga(x, 0, 0.009) * ga(y, -0.040, 0.012)] } },
  { q: 'nov', esc: 1.030, ancho: 0.075, tripa: 0.024, semilla: 15, suc: 0.35, casco: BL, funda: 0x1b1d22, cara: { piel: 0x5c3524, ceja: 0x0c0807, barba: 0.18, bigote: 0.55, gruesa: 1.15, iris: 0x24130b, labio: 0x7a4038, luz: 0.40, rasgos: (x, y, z, f) => [x * f * (0.085 * sm(-0.005, -0.07, y) + 0.22 * ga(Math.abs(x), 0.013, 0.010) * ga(y, -0.046, 0.013)), -0.05 * Math.min(0, y + 0.05) * f, f * 0.003 * ga(Math.abs(x), 0.010, 0.022) * ga(y, -0.074, 0.014)] } },
  { q: 'vet', esc: 1.075, ancho: -0.02, tripa: 0, semilla: 12, suc: 0.22, casco: CR, funda: 0x8a2f4a, gafas: true, cara: { piel: 0x8a5a40, ceja: 0x1a0f0a, gruesa: 0.95, iris: 0x3a2012, labio: 0x8c3c3a, luz: 0.24, rasgos: (x, y, z, f) => [0.05 * x * f * ga(y, -0.045, 0.03), 0.03 * Math.min(0, y + 0.03) * f, 0] } },
  { q: 'nov', esc: 1.060, ancho: -0.02, tripa: 0, semilla: 9, suc: 0.30, casco: BL, funda: 0x23406a, cara: { piel: 0x9c6c54, ceja: 0x4a2c14, barba: 0.85, bigote: 0.80, gruesa: 1.05, iris: 0x35506a, labio: 0x96524a, luz: 0.26, rasgos: (x, y, z, f) => [-0.05 * x * f * sm(-0.02, -0.09, y), 0.10 * Math.min(0, y + 0.03) * f, f * (0.004 * ga(x, 0, 0.022) * ga(y, -0.112, 0.016) + 0.005 * ga(x, 0, 0.010) * ga(y, -0.030, 0.016))] } },
  { q: 'nov', esc: 0.985, ancho: 0.015, tripa: 0.010, semilla: 27, suc: 0.26, casco: BL, funda: 0x54575e, cara: { piel: 0x87583c, ceja: 0x120c09, barba: 0.10, bigote: 1.0, gruesa: 1.30, iris: 0x2a170c, labio: 0x8a4a40, luz: 0.28, rasgos: (x, y, z, f) => [0.07 * x * f * sm(-0.045, -0.085, y) + 0.12 * x * f * ga(Math.abs(x), 0.011, 0.009) * ga(y, -0.047, 0.012), -0.07 * Math.min(0, y + 0.03) * f, f * (0.007 * ga(x, 0, 0.011) * ga(y, -0.034, 0.018) - 0.003 * ga(x, 0, 0.02) * ga(y, -0.110, 0.014))] } }];

export async function makeCompaneros(THREE, R, ctx) {
  const { S, T, SIT, KEYS } = ctx, TB = S.TB, G = new THREE.Group(); G.name = 'companeros'; const V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M4 = THREE.Matrix4, sg = s => (s === 'L' ? 1 : -1);
  await R.cargarCuerpos(['hombre', 'mujer']); const CU = { nov: (await import('./nov_cuerpo.js')).makeCuerpo(THREE, R), vet: (await import('./vet_cuerpo.js')).makeCuerpo(THREE, R) };
  const dron = t => V(...toma(KEYS, t).p), NOVC = t => { const p = S.dondeNovato(t).p; return V(p[0], p[1] + 1.62, p[2]); }, TORRE = V(SIT.NUM.x, 7.5, 0.1);

  // ================================================================ vestirlos y aligerarlos
  function complexion(P, d) {                                       // el traje se ensancha (o se afina) alrededor del tronco y las piernas; las mangas acompañan sin separarse del hueso
    const k = P.info.H / 1.79, hecho = new Set(); for (const m of P.traje) { const a = m.geometry.attributes.position; if (hecho.has(a)) continue; hecho.add(a);
      for (let i = 0; i < a.count; i++) { const x = a.getX(i) / k, y = a.getY(i) / k, z = a.getZ(i) / k, tr = 1 - sm(0.20, 0.27, Math.abs(x)) * sm(0.95, 1.05, y), al = sm(0.10, 0.45, y) * (1 - sm(1.44, 1.56, y)), t = d.tripa * ga(y, 1.06, 0.17) * sm(-0.02, 0.10, z) * tr; a.setX(i, k * (x + d.ancho * al * (1 - 0.75 * ga(y, 0.72, 0.17)) * (y < 0.66 ? (x - Math.sign(x) * 0.15) : cl(x, -0.21, 0.21)))); a.setZ(i, k * (z + 0.8 * d.ancho * al * tr * z + t)); } a.needsUpdate = true; }
  }
  const gafas = (() => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.35 }), c = new THREE.MeshStandardMaterial({ color: 0xcfe0ea, roughness: 0.06, transparent: true, opacity: 0.07, depthWrite: false }); return (r, sep) => { for (const e of [1, -1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.0205, 0.0014, 6, 22), m), l = new THREE.Mesh(new THREE.CircleGeometry(0.0200, 20), c), p = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0040, 0.070), m); a.scale.y = l.scale.y = 0.86; a.position.set(e * sep, 0, 0); l.position.copy(a.position); p.position.set(e * (sep + 0.0215), 0.004, -0.035); p.rotation.y = -0.10 * e; g.add(a, l, p); } const b = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0013, 6, 10, Math.PI), m); b.position.y = 0.001; g.add(b); return g; }; })();
  // LA SOMBRA de los de «lejos»: están fuera del mapa de sombras del sol (que mira a la ventana). Es su misma malla, aplastada contra el suelo por la dirección del sol, en el tono que tiene el asfalto a la sombra; se mezcla con MIN para que no se sume donde se pisa
  const DS = ctx.E && ctx.E.dir ? V(...(Array.isArray(ctx.E.dir) ? ctx.E.dir : [ctx.E.dir.x, ctx.E.dir.y, ctx.E.dir.z])).normalize() : V(-0.496, 0.327, 0.804);
  const mS = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.092, 0.104, 0.116), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide }); mS.onBeforeCompile = s => { s.uniforms.uSol = { value: DS }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol;').replace('#include <project_vertex>', 'vec4 mvPosition = modelMatrix * vec4(transformed, 1.0); mvPosition.xyz -= uSol * ((mvPosition.y - 0.03) / uSol.y); mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;'); }; mS.customProgramCacheKey = () => 'compa_sombra';
  async function hace(d, i) {
    const C = CU[d.q], nov = d.q === 'nov', grp = new THREE.Group(); grp.name = 'compa_' + i; G.add(grp);
    const P = C.bombero({ parque: 2, cuerpo: nov ? 'hombre' : 'mujer', era: false, semilla: d.semilla, suciedad: d.suc, piel: d.cara.piel, casco: d.casco, color: 0x6b5735 }); grp.add(P.G);
    const CARA = await caraLigera(THREE, P, d.q, d.cara);
    P.G.traverse(q => { if (q.name === 'casco2') { q.rotation.x = nov ? -0.13 : -0.12; q.position.y += nov ? 0.010 : 0.008; } });
    complexion(P, d); P.trajeFino(false); aligeraMalla(THREE, P.mesh, d.nT || 3600); if (i) for (const m of P.traje) { const n = m.geometry.index.count / 3; if (n > 2000) aligeraMalla(THREE, m, n * (n > 9000 ? 0.55 : 0.6)); }
    P.G.traverse(q => { if (!q.isMesh || q === P.mesh || q === CARA.mesh || P.traje.includes(q)) return; const n = q.geometry.index ? q.geometry.index.count / 3 : 0; if (n > 300) aligeraMalla(THREE, q, Math.max(260, n * (i ? 0.24 : 0.5))); if (n < 700 || q.name === 'ojo') q.castShadow = false; });
    if (d.gafas) { const g = gafas(CARA.r, CARA.sep); P.pegar(g, 'head', CARA.ojos.clone().add(V(0, -0.002, 0.0265))); }
    // su sombra de lejos
    const SO = []; { const ms = [P.mesh, ...P.traje.filter(q => q.visible)]; for (const q of ms) { if (!q.isSkinnedMesh) continue; const n = new THREE.SkinnedMesh(q.geometry, mS); n.position.copy(q.position); n.quaternion.copy(q.quaternion); n.scale.copy(q.scale); q.parent.add(n); n.updateMatrixWorld(true); n.bind(q.skeleton, q.bindMatrix); SO.push(n); } const cs = []; P.G.traverse(q => { if (q.name === 'casco2') q.traverse(m => { if (m.isMesh && m.geometry.index && m.geometry.index.count > 700) cs.push(m); }); }); for (const q of cs) { const n = new THREE.Mesh(q.geometry, mS); q.add(n); SO.push(n); } for (const n of SO) { n.castShadow = n.receiveShadow = false; n.renderOrder = 1; n.name = 'sombra_lejos'; n.visible = false; } }
    const M = makeMovil(THREE, { funda: d.funda }); M.traverse(q => { q.castShadow = false; }); P.mesh.add(M); M.visible = false;
    P.G.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); grp.scale.setScalar(d.esc); grp.updateMatrixWorld(true);
    const kH = P.info.H / 1.79, yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.016, B = makeBrazos(THREE, C, P); P.C0 = C; P.gordo = d.tripa > 0.01 ? 0.03 : 0;
    return { i, d, C, P, B, CARA, G: grp, SO, K: agarre(THREE, C, M), M, kH, yCad, e: d.esc, top: V(0, P.info.top + 0.052 - P.rest.head.h.y, P.info.cz - P.rest.head.h.z) };
  }
  const Q = []; for (let i = 0; i < 5; i++) Q.push(await hace(GENTE[i], i));
  // el cañón, en la derecha del 1: el tubo cruza la palma, con la boca hacia el pulgar; y confeti por encima de los que estaban cerca
  const CA = tuboCanon(THREE), Q1 = Q[1], MR = Q1.B.H.M.R; G.add(CA); const canQ = (() => { const l = MR.l.clone(), th = Q1.P.rest['finger1-3.R'].t.clone().sub(Q1.P.rest['wrist.R'].h); if (th.dot(l) < 0) l.negate(); const Y = l, X = MR.n.clone(), Z = V(0, 0, 0).crossVectors(X, Y); return new Q4().setFromRotationMatrix(new M4().makeBasis(X, Y, Z)); })(), canP = MR.d.clone().multiplyScalar(0.086 * Q1.kH).addScaledVector(MR.n, 0.040 * Q1.kH);
  const PAPEL = [...confetiEncima(THREE, Q[1].P, 16, 3, G), ...confetiEncima(THREE, Q[2].P, 6, 40, G), ...confetiEncima(THREE, Q[0].P, 5, 90, G), ...confetiEncima(THREE, Q[3].P, 4, 120, G)];
  const SUELTA = TB.solo + 0.55, CAN_S = { x: 0.30, y: 0.029, z: 1.50, yaw: 1.05 };            // lo deja en el suelo cuando ya lo tapa entero el móvil grande
  const enMano = t => { const P = Q1.P, Qw = P._qCuerpo('wrist.R'); return { p: P.mesh.localToWorld(P._local('wrist.R').add(canP.clone().applyQuaternion(Qw))), q: P.mesh.getWorldQuaternion(new Q4()).multiply(Qw).multiply(canQ) }; };

  // ================================================================ sus sitios y sus caminos (en las medidas de cada uno: el mundo partido por su talla)
  const LLE = [TB.llegaRival - 0.50, TB.llegaCompas - 0.20, TB.llegaCompas - 0.10, TB.llegaCompas - 0.16, TB.llegaCompas + 0.10], SAL = [TB.duelo - 1.36, TB.batalla - 0.78, TB.duelo + 0.30, TB.duelo + 0.10, TB.duelo + 0.44], PH = [0, SUELTA + 0.05, TB.enciendeMovil + 0.30, TB.enciendeMovil + 0.30, TB.enciendeMovil + 0.30];
  const BC = SIT.COMPAS[0].juego, CAJ = SIT.CAJAS.rival, LEVE = SIT.CAJAS.alto, VIA = [[[2.55, 3.55], [1.72, 4.03], [BC.x + 0.05, BC.z - 0.02]], [[0.28, 1.75], [-0.16, 2.45]], [[1.62, 1.72], [0.86, 2.42], [0.42, 3.00]], [[2.85, 2.20], [1.62, 2.60]], [[3.10, 3.05], [1.80, 3.45], [1.15, 3.62]]];
  const F_P = [[0.150, 0.05, 0.24, -0.140, -0.06, -0.20], [0.165, 0.02, 0.26, -0.170, 0.06, -0.30], [0.120, 0.05, 0.16, -0.130, -0.04, -0.22], [0.150, -0.05, 0.22, -0.150, 0.06, -0.24], [0.140, 0.04, 0.20, -0.145, -0.05, -0.26]];
  Q.forEach((q, i) => {
    const c = SITIO[i], e = q.e, st = (x, z, y) => ({ x: x / e, z: z / e, yaw: y * GR }), pies = b => { const F = F_P[i]; return { L: q.C.pie(b, F[0], F[1], F[2]), R: q.C.pie(b, F[3], F[4], F[5]) }; };
    q.bL = st(...c.lejos, Math.atan2(3.6 - c.lejos[0], 1.6 - c.lejos[1]) / GR); q.pL = pies(q.bL); q.bP = st(...c.patio); q.pP = pies(q.bP); q.bJ = i ? st(...c.juego) : st(BC.x, BC.z, BC.yaw); q.pJ = pies(q.bJ);
    q.CA = q.C.camino(q.C.ritmo([[c.patio[0], c.patio[1]], ...VIA[i], ...(i ? [[c.juego[0], c.juego[1]]] : [])].map(p => [p[0] / e, p[1] / e]), SAL[i], LLE[i], 1.15, 1.45), q.P.info.H, { paso: 1.05, rumbo0: null }); q.t0 = SAL[i]; q.t1 = LLE[i]; q.fin = q.C.marcha(q.P, q.CA, q.t1);
  });
  // TC: pasan de «lejos» al patio cuando ya se han ido por la derecha y el patio aún está por debajo del cuadro (en TB.cruza ya se vería aparecer a dos)
  const TC = TB.apaga[3] - 0.08, fase = t => (t > TB.cambio || t < TC ? 'lejos' : 'patio'), cab = (i, j) => { const c = SITIO[i], [x, z] = j ? c.juego || [BC.x, BC.z] : c.patio; return V(x, 1.62 * Q[i].e * (Q[i].d.q === 'vet' ? 0.945 : 1), z + (j ? 0.55 : 0.30)); };

  // ================================================================ 1 · LEJOS: «¡SUBE!»   c: los segundos del cuento, seguidos a través del bucle
  const RIT = [0.86, 0.72, 1.02, 0.78, 0.92];
  function lejos(q, t) {
    const { i, B, C } = q, c = S.cuento(t) ?? t, u = 0.5 - 0.5 * Math.cos((c * RIT[i] + i * 0.37) * TAU), k = sm(0.12, 0.88, u), ha = i === 4 ? sm(0.30, 0.62, c) * (1 - sm(TB.adios + 0.1, TB.adios + 0.5, c)) : 0, ad = sm(TB.adios + 0.10 + 0.08 * i, TB.adios + 0.45 + 0.08 * i, c), re = Math.sin(c * TAU * 0.33 + i), p = NOVC(t);
    const w = 0.035 * Math.sin((c * RIT[i] * 0.5 + i * 0.21) * TAU), cy = Math.cos(q.bL.yaw), sy = Math.sin(q.bL.yaw), al = (1 - ha) * (1 - ad);
    const est = { x: q.bL.x + cy * w, z: q.bL.z - sy * w, yaw: q.bL.yaw, y: q.yCad - 0.012 - 0.050 * (1 - k) * al + 0.012 * k * al, pel: [0.02, 0, -1.1 * w], tro: [-0.10 + 0.10 * (1 - k) * al + 0.02 * re, 0.05 * re, 1.3 * w], cab: [-0.10 * ad * 0.5, ad * 0.12 * Math.sin(c * 7 + i), 0], mira: [[-99, p, 0.1]], pies: q.pL, rods: [] };
    const uno = s => (i === 1 ? B.sube(s === 'R' ? k : 1 - k * 0.9) : i === 2 ? B.sube(k, 0.7) : i === 3 ? B.puno(s === 'L' ? k : sm(0.12, 0.88, 0.5 - 0.5 * Math.cos((c * RIT[i] + i * 0.37 + 0.12) * TAU)), 0.12) : B.sube(k));      // cada uno a su manera: los dos a la vez · molinete · empujando hacia arriba · a puñetazos
    for (const s of ['L', 'R']) est[s] = [[1, uno(s)], [ha, B.alCasco], [ad, B.claro(1, 0.3 * (i % 2))]]; C.pon(q.P, est, c); return { c, f: { abre: 0.30 + 0.25 * k * al, cejas: 0.6, ojoAbre: 0.3 }, p, sem: c };
  }

  // ================================================================ 2 · PATIO: a los lados del 0
  const asi = [0.20, 0.11, 0.05], EC = i => TB.subidos + [0.02, 0.14, 0.08, 0.10, 0.05][i];                                    // asi: cuánto asienten con cada «más» · EC: cuándo dice cada uno «¡claro!»
  function gestos(q, t) {
    const i = q.i, g = { t }, at = TB.aterriza, S3 = [1, 2, 3].map(k => TB.enciende[k] + 0.10 + 0.05 * i);
    g.salta = i === 1 ? 0 : pega(t, at + 0.05 + 0.03 * i, 0.16, 0.07); g.si = S3.reduce((a, x, k) => a + asi[k] * [1, 0.45, 1.05, 0.9, 1][i] * Math.sin(Math.PI * cl((t - x) / 0.46)) * Math.abs(Math.sin(TAU * cl((t - x) / 0.46))), 0); g.duda = sm(S3[1], S3[1] + 0.35, t) * (1 - sm(TB.check[1] - 0.1, TB.check[1] + 0.2, t));
    g.torre = sm(TB.check[1] - 0.04 + 0.05 * i, TB.check[1] + 0.34 + 0.05 * i, t) * (1 - sm(TB.subidos - 0.16, TB.subidos + 0.14, t)); g.claro = sm(EC(i) - 0.14, EC(i) + 0.14, t) * (1 - sm(TB.tu - 0.28 + 0.05 * i, TB.tu + 0.12 + 0.05 * i, t)); g.golpe = pega(t, EC(i) + 0.10, 0.18, 0.08) + 0.7 * pega(t, EC(i) + 0.52, 0.18, 0.08);
    g.risa = i === 0 ? sm(TB.casco + 0.05, TB.casco + 0.25, t) * (1 - 0.7 * sm(TB.tu + 0.4, TB.tu + 1.2, t)) : 0; g.ja = Math.sin((t - TB.casco) * TAU * 4.4) * g.risa; g.tapa = i === 3 ? sm(TB.casco + 0.05, TB.casco + 0.33, t) * (1 - sm(TB.tu + 0.25, TB.tu + 0.6, t)) : 0;
    g.tu = i === 0 || i === 1 ? tramo(t, TB.tu + 0.10 + 0.10 * i, TB.sale0 + 0.55, 0.26, 0.34) : 0; g.cr = i > 1 ? Math.max(i === 2 ? tramo(t, TB.sacude, TB.check[1] - 0.05, 0.4, 0.3) : 0, sm(TB.tu + 0.18 + 0.05 * i, TB.tu + 0.60 + 0.05 * i, t)) : 0;
    g.can = i === 1 ? 1 - sm(TB.sacude - 0.25, TB.sacude + 0.75, t) : 0; g.fuego = i === 1 ? pega(t, TB.confeti, 0.10, 0.03) : 0; return g;
  }
  function patio(q, t) {
    const { i, B, C, P, K } = q, g = gestos(q, t), v = (s, f) => on(t, i * 3 + s, f), re = Math.sin(t * TAU * 0.29 + i * 1.7), b = q.bP, n = NOVC(t), CAM = dron(t), ve = [1, 2, 0, 0, 3][i], ph = i ? sm(PH[i], PH[i] + 0.35, t) : 0, ab = i === 1 ? 1 : 0;
    const w = 0.036 * kf(t, [[TB.aterriza, i % 2 ? 1 : -1], [TB.senala + 0.4, i % 2 ? 1 : -1], [TB.enciende[2], i % 2 ? -0.8 : 0.7], [TB.check[1], 0.2], [TB.subidos + 0.1, i % 2 ? 0.6 : -0.6], [TB.tu + 0.3, i % 2 ? 0.9 : -1], [TB.enciendeMovil, i % 2 ? -0.7 : 0.8]]) + 0.006 * v(1, 0.2), cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), ry = Math.atan2(TORRE.x - b.x * q.e, TORRE.z - b.z * q.e) - b.yaw, tw = cl(Math.atan2(Math.sin(ry), Math.cos(ry)), -0.55, 0.55) * g.torre;
    const est = { x: b.x + cy * w, z: b.z - sy * w, yaw: b.yaw, y: q.yCad - 0.012 - 0.022 * ab + 0.003 * re - 0.012 * g.golpe - 0.015 * g.salta - 0.006 * Math.abs(g.ja) - (i === 1 ? 0.10 * ph : 0), pies: q.pP, rods: [],
      pel: [0.02 - 0.03 * ab, 0.45 * tw, -1.1 * w], tro: [0.03 + 0.12 * ab * (1 - g.torre) + 0.012 * re - 0.17 * g.torre + 0.10 * g.risa + 0.04 * g.ja + 0.08 * g.tapa - 0.06 * g.salta - 0.04 * g.claro + (i === 1 ? 0.34 : 0.09) * ph + 0.05 * g.fuego, tw + 0.05 * v(2, 0.13), 1.5 * w + 0.012 * v(3, 0.17)],
      cab: [g.si + 0.05 * ab - 0.04 * g.duda + 0.07 * g.tapa + 0.05 * g.ja - 0.08 * g.salta, 0.03 * v(4, 0.19) + 0.05 * g.tapa * Math.sin((t - TB.casco) * 8), [0.05, 0.12, -0.05, 0.05, 0.06][i] + 0.12 * g.duda * (i % 2 ? 1 : -1) + 0.07 * g.risa] };
    const at = TB.aterriza, mo = 'm'; est.mira = [[-99, n, 0.1], [at + 0.22 + 0.05 * i, cab(ve), 0.26], [at + 0.80 + 0.06 * i, n, 0.30], [TB.enciende[2] + 0.42 + 0.05 * i, cab(ve), 0.26], [TB.enciende[3] + 0.02, n, 0.26], [TB.enciende[3] + 0.55, i === 1 ? CAM : cab(ve), 0.3], [TB.check[1] - 0.06 + 0.05 * i, TORRE, 0.36], [TB.subidos - 0.12, n, 0.28], [TB.casco + 0.30, cab(ve), 0.28], [TB.tu - 0.1 + 0.04 * i, n, 0.30], ...(i ? [[PH[i], mo, 0.3]] : [])];
    const La = [[1, i === 1 ? B.cuelga(1) : B.cuelga(0, 0.26 + 0.04 * i)]], Ra = [[1, i === 1 ? B.canon(g.can, g.fuego) : B.cuelga(0, 0.30)]], cla = B.claro(1, 0.35 * g.golpe);
    if (i === 1) { La.push([g.claro, B.claro(0.6, 0)]); La.push([g.tu, B.apunta(n, 0.72)]); } else { La.push([g.claro * (i === 0 ? 1 - g.risa : 1), cla], [g.cr, B.cruza()]); Ra.push([g.claro * (1 - g.tapa), cla], [g.cr, B.cruza()], [g.tapa, B.frente]); if (i === 0) { La.push([g.risa * (1 - 0.6 * g.tu), B.barriga()]); Ra.push([g.tu, B.apunta(n, 0.35)]); } }
    if (ph > 0) { const m = i > 2 ? 'R' : 'L'; (m === 'L' ? La : Ra).push([ph, una(q, t, m)]); if (i === 1) Ra.push([ph, B.cuelga(0.5)]); if (i > 1) (m === 'L' ? Ra : La).push([ph, B.cuelga(0)]); }
    est.L = La; est.R = Ra; if (ph > 0) { K.f.alto = -0.150; K.f.lejos = 0.325 + P.gordo; K.f.lado = (i > 2 ? -1 : 1) * 0.045; K.f.ladea = 0.05; } est.mira = est.mira.map(m => (m[1] === mo ? [m[0], leeEn(q, b), m[2]] : m)); return { est, g, n, ve, CAM };
  }
  const una = (q, t, s0) => (P, s) => { const ik = P.ik; P.ik = (a, W) => ik.call(P, a, W, V(0.22 * sg(s), -1, -0.22)); q.K.una(P, s); delete P.ik; pulgar(P, s, t, [2.7, 3.4, 2.3, 3.0, 2.6][q.i] * TAU); }, dos = (q, t) => (P, s) => { const ik = P.ik; P.ik = (a, W) => ik.call(P, a, W, V(0.22 * sg(s), -1, -0.22)); q.K.dos(P, s); delete P.ik; pulgar(P, s, t + 0.17, [3.0, 3.8, 2.6, 3.4, 2.9][q.i] * TAU); };
  const pulgar = (P, s, t, f) => { const k = Math.max(0, Math.sin(t * f)) ** 3; P.girar(`finger1-2.${s}`, 0.20 * k, 0, 0.16 * k * sg(s)); P.girar(`finger1-3.${s}`, 0.25 * k, 0, 0); };
  const leeEn = (q, b) => { const y = b.yaw, e = q.e, d = q.i > 2 ? -0.05 : 0.04, a = 0.62; return V(b.x * e + Math.cos(y) * d + Math.sin(y) * a, (q.d.q === 'vet' ? 1.33 : 1.40) * e, b.z * e - Math.sin(y) * d + Math.cos(y) * a); };
  function patioPon(q, t) {
    const r = patio(q, t), { g, n, ve, CAM } = r, i = q.i; q.C.pon(q.P, r.est, t); if (i && t > PH[i]) q.K.pon(q.P); const f = {}, b = i === 1 ? 1 : 0;
    f.abre = 0.03 + 0.34 * g.claro * (1 - b) * (0.6 + 0.4 * g.golpe) + g.risa * (0.24 + 0.12 * Math.max(0, g.ja)) + 0.2 * g.salta + 0.12 * b * g.claro; f.sonrie = mx([0.35, -0.45, 0.10, 0.25, 0.30][i], -0.15, g.duda * (1 - b)) + 0.9 * g.risa + (i > 1 ? 0.55 * g.cr * sm(TB.tu, TB.tu + 0.5, t) : 0) - 0.3 * g.tapa; f.ancha = 0.2 * (1 - b) + 0.45 * g.risa + 0.25 * g.claro; f.cejas = 0.10 + 0.55 * g.claro + 0.45 * g.salta + 0.3 * g.duda - 0.05 * b; f.entorna = 0.10 + 0.42 * b * (1 - g.fuego) + 0.65 * g.risa; f.ojoAbre = 0.35 * g.claro * (1 - b) + 0.3 * g.salta; f.ceno = 0.3 * g.tapa + 0.25 * g.duda; f.cierra = 0.3 * b; f.eleva = 0.25 * g.risa; f.parpado = 0.28 * b + 0.8 * g.tapa;
    let p = n; for (const [t0, x] of r.est.mira) if (t >= t0 - 0.05) p = x; void ve; void CAM; return { f, p, sem: t };
  }

  // ================================================================ 3 · LOS CUATRO del Battle Royale, detrás del móvil
  const RI = [0, 0.10, 0.02, 0.06, 0.00], ruta = (q, t, m) => { const a = q.C.marcha(q.P, q.CA, cl(t, q.t0, q.t1)); if (m) a[m] = [[1, una(q, t, m)]]; a.mira = [[-99, V(a.x * q.e + 1.2 * Math.sin(a.yaw), 1.42 * q.e, a.z * q.e + 1.2 * Math.cos(a.yaw))], [q.t1 - 0.6, leeEn(q, q.bJ), 0.3]]; return a; };
  function juego(q, t) {
    const { i, B, C, P, K } = q, b = q.bJ, r0 = TB.mal + RI[i], re = Math.sin(t * TAU * 0.31 + i * 2), v = (s, f) => on(t, i * 3 + s, f), CAM = dron(t), el = V(SIT.NOVATO.caja.x + 0.1, 1.55, SIT.NOVATO.caja.z), ELLA = V(BC.x, 1.5, BC.z), LL = q.t1, mT = i > 2 ? 'R' : 'L', mS = i > 2 ? 'L' : 'R', bo = i === 1 ? 1 : 0;
    const g = { sor: sm(r0, r0 + 0.13, t) * (1 - sm(r0 + 0.36, r0 + 0.62, t)) * (bo ? 0.55 : 1), risa: 0.8 * sm(r0 + 0.32, r0 + 0.62, t) * (1 - 0.35 * sm(TB.buena + 0.1, TB.sube + 0.3, t)) * (bo ? 0.35 : 1), up: sm(TB.buena + 0.02 + 0.02 * i, TB.sube + 0.10 + 0.02 * i, t), fi: sm(TB.sube - 0.06 + 0.05 * (i % 3), TB.sube + 0.36 + 0.05 * (i % 3), t) * (bo ? 0.55 : 1) }; g.ja = Math.sin((t - r0) * TAU * (4.3 + 0.35 * i)) * g.risa * 0.7; g.bom = pega(t, TB.sube + 0.30 + 0.05 * i, 0.12, 0.07) + pega(t, TB.sube + 0.62 + 0.05 * i, 0.12, 0.07);
    g.dobla = i === 4 ? 0.4 * sm(TB.mal, TB.mal + 0.26, t) * (1 - sm(TB.buena + 0.02, TB.buena + 0.34, t)) : 0; g.atras = i === 3 ? tramo(t, TB.mal + 0.05, TB.buena, 0.2, 0.3) : 0; g.codo = i === 2 ? tramo(t, TB.preg - 0.12, TB.preg + 0.10, 0.12, 0.2) : 0;
    const w = 0.026 * kf(t, [[LL + 0.2, 0], [LL + 0.8, i % 2 ? 0.8 : -0.8], [TB.mal, 0.2]]) + 0.006 * v(1, 0.21), cy = Math.cos(b.yaw), sy = Math.sin(b.yaw); K.f.alto = -0.150; K.f.lejos = 0.325 + P.gordo; K.f.lado = (i > 2 ? -1 : 1) * 0.045; K.f.ladea = 0.10 * Math.sin(i * 2.1);
    const MO = leeEn(q, b), PR = { 1: [[LL + 0.30, ELLA, 0.26], [LL + 0.85, MO, 0.26], [TB.mal + 0.16, el, 0.24]], 2: [[LL + 0.18, cab(4, 1), 0.24], [LL + 0.60, MO, 0.26], [TB.preg - 0.10, cab(1, 1), 0.22], [TB.toque - 0.20, MO, 0.24], [TB.mal + 0.05, el, 0.2]], 3: [[LL + 0.36, cab(4, 1), 0.24], [LL + 0.95, MO, 0.26], [TB.mal + 0.06, el, 0.24]], 4: [[LL + 0.12, cab(2, 1), 0.24], [LL + 0.62, MO, 0.26], [TB.preg + 0.05, el, 0.24], [TB.toque - 0.25, MO, 0.24]] }[i], ARR = V(CAM.x * 0.4, CAM.y + 0.9, CAM.z);
    const est = { x: b.x + cy * (w - 0.03 * g.codo), z: b.z - sy * (w - 0.03 * g.codo), yaw: b.yaw, y: q.yCad - 0.010 - 0.004 * Math.abs(g.ja) + 0.003 * re - 0.05 * g.dobla + 0.012 * g.bom, rods: [], pel: [0.02 + 0.10 * g.dobla, 0, -1.1 * w], tro: [0.05 + 0.03 * bo + 0.014 * re + 0.34 * g.dobla - 0.13 * g.atras + 0.045 * g.ja - 0.10 * g.fi, [0, 0.05, 0.05, -0.05, -0.05][i], 1.6 * w + 0.03 * g.ja * (i % 2 ? 1 : -1)],
      cab: [-0.17 * (1 - g.up) - 0.10 * g.atras - 0.04 * g.dobla + 0.05 * g.ja, 0.02 * v(5, 0.33), [0, 0.09, -0.04, -0.05, 0.05][i] + 0.10 * g.risa * (i % 2 ? 1 : -1)], mira: [[-99, MO, 0.1], ...PR, [TB.buena + 0.04 + 0.02 * i, ARR, 0.24]] };
    const kL = cl((t - LL - 0.02) / 0.20), kR = cl((t - LL - 0.20) / 0.20), F0 = q.fin.pies; est.pies = { L: C.paso(F0.L, q.pJ.L, kL, 0.035), R: C.paso(F0.R, q.pJ.R, kR, 0.035) };
    est[mT] = [[1, una(q, t, mT)]]; est[mS] = [[1, B.cuelga(0.6 * bo, 0.30)], [bo ? 0 : sm(LL + 0.05, LL + 0.42, t) * (1 - sm(TB.mal, TB.mal + 0.2, t)), dos(q, t)], [i === 4 ? g.dobla : 0, B.muslo], [i === 3 ? g.atras : 0, B.barriga()], [g.fi, B.puno(i % 2 ? cl(0.70 + 0.30 * g.bom) : 0.02 + 0.14 * g.bom, 0.16)]];
    const de = sm(LL - 0.04, LL + 0.28, t); if (de < 1) { const a = ruta(q, t, mT), pies = t < LL ? a.pies : est.pies, m = C.mez(a, est, de); m.pies = pies; C.pon(P, m, t); } else C.pon(P, est, t); K.pon(P);
    const so = [0, -0.35, 0.35, 0.40, 0.45][i], f = { abre: 0.02 + 0.27 * g.sor + g.risa * (0.12 + 0.08 * Math.max(0, g.ja)) + 0.26 * g.fi * (bo ? 0.2 : 1), u: 0.22 * g.sor, sonrie: mx(Math.min(1.1, so + 0.8 * g.risa + 0.5 * g.fi), 0.10, g.sor), ancha: (0.12 + 0.30 * g.risa + 0.25 * g.fi) * (1 - g.sor), eleva: 0.25 * g.risa, entorna: (0.10 + 0.28 * g.risa * (1 - 0.6 * g.fi) + 0.35 * bo * (1 - g.fi)) * (1 - 0.9 * g.sor), cejas: 0.08 + 0.80 * g.sor + 0.40 * g.up * (1 - g.sor) + 0.3 * g.codo, ojoAbre: 0.10 + 0.40 * g.sor + 0.2 * g.up, ceno: i === 3 ? 0.25 * (1 - g.risa) * (1 - g.up) : 0, cuello: 0.15 * g.risa, parpado: 0.22 * bo * (1 - g.up) + 0.35 * g.dobla };
    let p = MO; for (const [t0, x] of est.mira) if (t >= t0 - 0.05) p = x; return { f, p, sem: t };
  }

  // ================================================================ 4 · LA RIVAL: llega, se saca el móvil del bolsillo y planta la bota enfrente de él (de la veterana del vídeo del colchón)
  const q0 = Q[0], P0 = q0.P, ML = q0.B.H.M.L, k0 = q0.kH, AL = 0.55, tE0 = TB.duelo - 0.70, tP = LLE[0], ME = q0.fin, EJD = {}; for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) for (const s of ['L', 'R']) { const b = P0.rest[`finger${f}-${j}.${s}`]; EJD[`finger${f}-${j}.${s}`] = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h).normalize(), q0.B.H.M[s].n).normalize(); }
  const EM = (() => { const Z = ML.n.clone(), Y = ML.d.clone().multiplyScalar(Math.cos(AL)).addScaledVector(ML.l, Math.sin(AL)); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); const X = V(0, 0, 0).crossVectors(Y, Z); return { p: ML.d.clone().multiplyScalar(0.098 * k0).addScaledVector(ML.n, 0.030 * k0).addScaledVector(ML.l, 0.008 * k0), q: new Q4().setFromRotationMatrix(new M4().makeBasis(X, Y, Z)) }; })();
  const mov0 = () => { const Qw = P0._qCuerpo('wrist.L'); return { p: P0._local('wrist.L').add(EM.p.clone().applyQuaternion(Qw)), q: Qw.clone().multiply(EM.q) }; };
  const TAPS = []; { let x = TB.llegaRival + 0.35, i = 0; while (x < TB.buena) { TAPS.push([x, SIT.h1(i * 3 + 5)]); x += 0.26 + 0.42 * SIT.h1(i++ + 40); } }
  const FC = { L: { x: (CAJ.x + 0.045) / q0.e, z: (CAJ.z - 0.065) / q0.e, y: LEVE / q0.e, yaw: -8 * GR, th: 0, alza: 0 }, R: q0.C.pie(q0.bJ, -0.125, -0.045, -0.24) }, tL = TB.llegaRival;
  const pisaC = t => { const a = ME.pies, u = cl((t - tP + 0.02) / 0.24), w = cl((t - tP - 0.13) / (tL - tP - 0.13)), L = q0.C.paso(a.L, { ...FC.L, y: 0 }, w, 0, 0); return { R: q0.C.paso(a.R, FC.R, u, 0.035, 0), L: w <= 0 ? a.L : w >= 1 ? FC.L : { ...L, x: mx(a.L.x, FC.L.x, sm(0.15, 1, w)), z: mx(a.L.z, FC.L.z, sm(0.30, 1, w)), y: FC.L.y * sm(0, 0.52, w), alza: 0.070 * Math.sin(Math.PI * cl(w * 1.02)), th: -0.28 * Math.sin(Math.PI * cl(w / 0.7)) + 0.12 * Math.sin(Math.PI * cl((w - 0.55) / 0.45)), holg: 0.1 * Math.sin(Math.PI * w) } }; };
  function rival(q, t) {
    const { B, C, P } = q, re = Math.sin(t * TAU * 0.27), v = (s, f) => on(t, s, f), k = sm(tP - 0.05, tL + 0.06, t), M = t < tP ? C.marcha(P, q.CA, Math.max(t, q.t0)) : ME, b = q.bJ, kH = k0;
    const juega = sm(tL + 0.40, tL + 0.70, t), sor = sm(TB.mal + 0.02, TB.mal + 0.15, t) * (1 - sm(TB.mal + 0.36, TB.mal + 0.62, t)), rie = 0.8 * sm(TB.mal + 0.30, TB.mal + 0.62, t) * (1 - 0.5 * sm(TB.sube, TB.sube + 0.3, t)), ja = Math.sin((t - TB.mal) * TAU * 4.3), barb = pega(t, tL + 0.42, 0.24, 0.10), pla = pega(t, tL, 0.13, 0.04), se = sm(TB.sube + 0.02, TB.sube + 0.32, t), bom = pega(t, TB.sube + 0.42, 0.12, 0.07) + pega(t, TB.sube + 0.74, 0.12, 0.07), saca = sm(tE0 + 0.05, tE0 + 0.40, t), sube = sm(tE0 + 0.42, tP + 0.20, t), up = sm(TB.buena + 0.05, TB.sube + 0.12, t);
    const CAM = dron(t), NO = V(SIT.NOVATO.caja.x + 0.05, 1.66, SIT.NOVATO.caja.z + 0.25), ARR = V(CAM.x * 0.3, CAM.y + 0.9, CAM.z), yo = 0.012 * v(2, 0.16), inc = k * (1 - 0.35 * se);
    const est = { x: mx(M.x, b.x + 0.040 + yo, k), z: mx(M.z, b.z + 0.020, k), yaw: M.yaw + Math.atan2(Math.sin(b.yaw - M.yaw), Math.cos(b.yaw - M.yaw)) * k, y: mx(M.y, q.yCad - 0.105, k) - 0.014 * pla + 0.003 * re + 0.012 * se, pel: [mx(M.pel[0], 0.10, inc), mx(M.pel[1], 0.02, k), mx(M.pel[2], 0.05 + 0.5 * yo, k)],
      tro: [mx(M.tro[0], 0.34, inc) + 0.02 * pla + 0.010 * re - 0.10 * rie + 0.030 * rie * ja, mx(M.tro[1], 0.03, k), mx(M.tro[2], -0.02, k) + 0.015 * v(6, 0.15)], cab: [mx(M.cab[0], -0.02, k) - 0.10 * rie + 0.035 * rie * ja - 0.15 * barb, 0.015 * v(7, 0.2), 0.07 * k * (1 - up) + 0.08 * rie + 0.015 * v(5, 0.23)], pies: t < tP - 0.02 ? M.pies : pisaC(t), rods: [] };
    const bol = (P, s) => B.mano(s, P._local('spine05').add(V(0.235, 0.020 + 0.05 * sm(tE0 + 0.26, tE0 + 0.44, t), 0.040).multiplyScalar(kH).applyQuaternion(P._qCuerpo('spine05'))), V(0.9, -0.2, -0.9), V(0.02, -1, 0.10), V(-1, 0, 0.1), { puno: 0.30, tope: 0.7 });
    const lee = (P, s) => B.mano(s, B.pecho(0.135, -0.045, 0.320), V(0.8, -1, -0.1), V(-0.45, 0.82, 0.30), V(-0.10, 0.45, -0.95), { puno: null, tope: 0.7 });
    const codo = (P, s) => { const Hd = P._local('upperleg01.L'), Kd = P._local('lowerleg01.L'), d = Kd.clone().sub(Hd).normalize(), n = V(0, 0.91, 0.42), E = Hd.clone().lerp(Kd, 0.88).addScaledVector(n.addScaledVector(d, -n.dot(d)).normalize(), 0.118 * kH).add(V(0.012, 0, 0)), la = P.rest['wrist.L'].h.distanceTo(P.rest['lowerarm01.L'].h);
      P.girar('clavicle.L', 0, -0.30, -0.08); const S0 = P._local('upperarm01.L').clone(), ca = B.pecho(0, 0.260, 0.090), W = E.clone().addScaledVector(V(-0.46, 0.47, 0.66).normalize(), la); P.ik('L', B.alcanza('L', W), E.clone().sub(S0.clone().lerp(W, 0.5)).normalize()); B.H.palma(P, 'L', V(-0.45, 0.88, 0.10), ca.sub(W).normalize()); };
    const coge = f => (P, s) => { f(P, s); for (let d = 2; d <= 5; d++) for (let j = 1; j <= 3; j++) { const n = `finger${d}-${j}.L`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.16, 0.34, 0.42][j - 1] + 0.05 * (d - 2)); } for (let j = 1; j <= 3; j++) { const n = `finger1-${j}.L`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.30, 0.35, 0.25][j - 1]); } };
    let tap = 0, lado = 0; for (const [x, h] of TAPS) { tap = Math.max(tap, Math.exp(-(((t - x) / 0.055) ** 2))); lado += (h - 0.5) * Math.exp(-(((t - x) / 0.16) ** 2)); } tap *= juega;
    const dedoR = (P, s) => { const { p, q: Qm } = mov0(), e = (x, y, z) => V(x, y, z).applyQuaternion(Qm); B.mano(s, p.clone().add(e(0.084 + 0.010 * lado, -0.122, -0.004).multiplyScalar(kH)), V(-0.85, -1, -0.05), e(-0.38, 0.90, -0.10), e(-0.55, -0.12, 0.80), { puno: 0.42, tope: 0.75, hom: [0, -0.18, 0] }); for (let j = 1; j <= 3; j++) { const n = `finger1-${j}.R`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.18, 0.28, 0.18][j - 1] + 0.26 * tap); } };
    est.L = [...M.L, [saca, bol], [sube, coge(lee)], [sm(tL - 0.20, tL + 0.26, t), coge(codo)]]; est.R = [...M.R, [sm(tP - 0.05, tL + 0.28, t), dedoR], [se, B.puno(cl(0.72 + 0.28 * bom), 0.20)]];
    const alza = V(BC.x + 0.02, 1.24, BC.z + 1.0), mi = [[-99, NO, 0.1], [tL + 0.62, alza, 0.26], [TB.batalla + 0.30, NO, 0.24], [TB.cinco + 0.45, alza, 0.24], [TB.mal + 0.02, NO, 0.18], [TB.buena + 0.08, ARR, 0.26]]; est.mira = mi; C.pon(P, est, t); { const { p, q: Qm } = mov0(); q.M.visible = t > tE0 + 0.24; q.M.position.copy(p); q.M.quaternion.copy(Qm); }
    let p = NO; for (const [t0, x] of mi) if (t >= t0 - 0.05) p = x === alza ? P.mesh.localToWorld(q.M.position.clone()) : x; const reta = (1 - juega) * (1 - rie);
    return { f: { abre: 0.24 * sor + rie * (0.10 + 0.05 * ja) + 0.22 * se, u: 0.15 * sor, sonrie: mx(0.42 + 0.5 * rie + 0.25 * se, 0.30, sor), ancha: (0.15 + 0.25 * rie) * (1 - sor), eleva: 0.08 + 0.12 * rie, cejas: 0.12 + 0.65 * sor + 0.35 * barb + 0.35 * up * (1 - sor), ceno: 0.42 * reta * k, entorna: (0.20 + 0.18 * reta + 0.15 * rie) * (1 - 0.9 * sor), ojoAbre: 0.15 * up + 0.35 * sor }, p, sem: t, enc: 0.35 };
  }

  // ================================================================ montaje
  // de estar en el patio a echar a andar: un cuarto de segundo de mezcla (fuera de cuadro, o tapado por el móvil grande)
  function pose(q, t, f = fase(t)) {
    q.M.visible = false; const mezcla = q.t0 + 0.28; if (f === 'lejos') return lejos(q, t); if (t < q.t0) return patioPon(q, t);
    if (t < mezcla) { const { est } = patio(q, t), a = ruta(q, t, q.i ? (q.i > 2 ? 'R' : 'L') : null), k = sm(q.t0, mezcla, t), m = q.C.mez(est, a, k); m.pies = { L: q.C.paso(q.pP.L, a.pies.L, k, 0.03), R: q.C.paso(q.pP.R, a.pies.R, k, 0.03) }; q.C.pon(q.P, m, t); if (q.i) q.K.pon(q.P); return { f: { sonrie: 0.2 }, p: a.mira[0][1], sem: t }; }
    return q.i ? juego(q, t) : rival(q, t);
  }
  const aL = V(0, 0, 0), hecho = Q.map(() => null), pon = (q, t) => { if (hecho[q.i] && hecho[q.i].t === t) return hecho[q.i]; return (hecho[q.i] = { t, ...pose(q, t) }); };
  function cara(q, r) {
    const { P, CARA, i } = q, f = r.f, Qh = P._qCuerpo('head'), e = P._local('head').add(CARA.ojos.clone().applyQuaternion(Qh)), d = P.mesh.worldToLocal(aL.copy(r.p)).sub(e).applyQuaternion(Qh.invert()), [sx, sy] = saltitos(r.sem, i * 3 + 1, i ? 0.03 : 0.014);
    f.mira = [cl(Math.atan2(d.x, d.z), -0.40, 0.40) + sx, cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.36, 0.16) + sy]; f.parpado = Math.max(f.parpado || 0, parpadeo(r.sem, i * 1.7 + 0.6)); f.parpado = cl(f.parpado + (1 - f.parpado) * 0.95 * Math.max(0, -f.mira[1] - 0.05)); CARA.set(f);      // los párpados bajan con los ojos
  }
  const FR = new THREE.Frustum(), MF = new M4(), ESF = new THREE.Sphere(V(0, 0, 0), 1.6); let act = null, camA = null;
  function set(t, cam) {
    act = t; camA = cam || camA; const le = fase(t) === 'lejos', DU = !le && t > TB.sube + 1.6; if (cam) FR.setFromProjectionMatrix(MF.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const q of Q) { q.G.visible = !DU; if (DU) continue; const r = pon(q, t), g = q.P.G.position; if (cam) { ESF.center.set(g.x * q.e + (le ? 0.8 : 0), 0.9, g.z * q.e - (le ? 1.4 : 0)); q.G.visible = FR.intersectsSphere(ESF); if (!q.G.visible && !le && t < TB.sale0) { ESF.center.x += 0.7; ESF.center.z -= 1.15; q.G.visible = FR.intersectsSphere(ESF); } } if (!q.G.visible) continue; for (const s of q.SO) s.visible = le; if (!q.i) q.P.trajeFino(!le && t > q.t0 + 0.4); cara(q, r); }
    for (const m of PAPEL) m.visible = !le; CA.visible = !le && !DU; if (CA.visible) { if (t < SUELTA) { const { p, q } = enMano(t); CA.position.copy(p); CA.quaternion.copy(q); CA.scale.setScalar(1); } else { CA.position.set(CAN_S.x, CAN_S.y, CAN_S.z); CA.rotation.set(Math.PI / 2, 0, CAN_S.yaw); } }
  }
  const DICHO = new Map();
  function ancla(n, t) {
    const ke = n + '|' + t; if (DICHO.has(ke)) return DICHO.get(ke); let r = null;
    if (n === 'canon') { if (t > SUELTA && t < TB.cambio) r = [CAN_S.x, 0.03, CAN_S.z]; else { pose(Q1, t > TB.cambio ? 0 : t, 'patio'); hecho[1] = null; const { p, q } = enMano(t); r = p.add(V(0, 0.20, 0).applyQuaternion(q)).toArray(); if (act !== null) pon(Q1, act); } }
    else { const q = Q[+n[6]]; if (!q || !n.startsWith('compa_')) return null; pon(q, t); const p = q.P.mesh.localToWorld(q.P._local('head').add(q.top.clone().applyQuaternion(q.P._qCuerpo('head')))); r = [p.x, p.y + 0.12, p.z]; if (act !== null && act !== t) pon(q, act); }
    if (DICHO.size > 4000) DICHO.clear(); DICHO.set(ke, r); return r;
  }
  set(TB.toque); let tri = 0; G.traverse(o => { if (o.isMesh && o.name !== 'sombra_lejos') { const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { G, set, ancla, uno: i => ({ G: Q[i].G }), ruta: (i, t) => { const g = (pon(Q[i], t), Q[i].P.G.position); return [g.x * Q[i].e, g.z * Q[i].e]; }, tri: Math.round(tri), Q };
}
