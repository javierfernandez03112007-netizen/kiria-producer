// LA DOTACIÓN de «Le cortan el agua», a pie de calle: el de la BOMBA (co-protagonista de la frase 2), el MANDO (casco blanco), el de la TORRETA, dos en la manguera de la torre y el del cofre.
// Esqueleto de abajo_cuerpo.js, ropa de traje.js (versión ligera para los lejanos). TODO es función pura de t; los tiempos, de S.T y S.TB.
//   const D = await makeDotacion(THREE, R, { S, T, SIT, CAM, tramo }) → { G, set(t, cam), ancla(n, t), donde() }      CAM: abajo_camion.js
import { cl, mx, sm, pr, e3, kf } from './estado.js';
import { makeCuerpo, on, rumbo } from './abajo_cuerpo.js';
import { aligeraMalla } from './abajo_curiosos.js';

const TAU = Math.PI * 2, GR = Math.PI / 180;
const hs = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const peso = (t, s, d = 3.3) => { const u = t / d + hs(3, s) * 5, i = Math.floor(u), v = j => (((j % 2) + 2) % 2 ? 1 : -1) * (0.6 + 0.4 * hs(j, s)), f = (u - i) * d - 0.9 * hs(i, s + 1); return mx(v(i - 1), v(i), sm(0, 0.8, f)) + 0.12 * on(t, s, 0.31); };
const ojea = (t, s, a = 1) => { const u = t / 1.6 + hs(5, s) * 9, i = Math.floor(u), k = sm(0, 0.22, (u - i) * 1.6 - 0.8 * hs(i, s + 2)), q = (j, c) => hs(j * 3 + c, s + 7) - 0.5; return [0, 1, 2].map(c => a * [0.1, 0.24, 0.07][c] * mx(q(i - 1, c), q(i, c), k) + 0.012 * on(t, s + c, 0.4)); };
const golpe = (t, t0, a, b) => (t < t0 ? 0 : sm(0, a, t - t0) * (1 - sm(a, a + b, t - t0)));        // sube en a segundos y baja en b

export async function makeDotacion(THREE, R, { S, T, SIT, CAM }) {
  const TB = S.TB, C = makeCuerpo(THREE, R), { V, n3, sg, alt, UA, LA, pie, cuelga, senala, pon, eul } = C, G = new THREE.Group(); G.name = 'dotacion';
  const CESTA = V(SIT.CESTA.x, SIT.CESTA.y + 1.4, SIT.CESTA.z), FUEGO = V(4, 21, 0);

  // ================================================================ vestirlos
  const mSuela = new THREE.MeshStandardMaterial({ color: 0x131313, roughness: 0.95 });
  const suela = (() => { const p = [[-0.030, -0.073], [0.034, -0.075], [0.051, -0.03], [0.047, 0.03], [0.059, 0.10], [0.061, 0.15], [0.042, 0.197], [0.005, 0.211], [-0.032, 0.198], [-0.054, 0.15], [-0.054, 0.10], [-0.046, 0.03], [-0.047, -0.03]].map(([x, z]) => new THREE.Vector2(x * 0.985, -z * 0.985)), s = new THREE.Shape(new THREE.SplineCurve([...p, p[0]]).getPoints(40)); return new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2); })();
  // cada paño del traje es una rejilla: quitando una fila y una columna de cada dos queda la cuarta parte de los triángulos (los que están lejos)
  function mitad(g) {
    const ix = g.index.array, o = [], q = ix.length / 6; let k = 0;
    while (k < q) { const a0 = ix[k * 6], W = Math.max(ix[k * 6 + 1], ix[k * 6 + 2]) - a0, nu = W - 1, gi = ix[k * 6 + 1] > ix[k * 6 + 2]; let nv = 0; while (k + nu * nv < q && ix[(k + nu * nv) * 6] === a0 + nv * W && Math.max(ix[(k + nu * nv) * 6 + 1], ix[(k + nu * nv) * 6 + 2]) - ix[(k + nu * nv) * 6] === W) nv++;
      const sa = (n, p) => { const r = []; for (let i = 0; i < n; i += p) r.push(i); r.push(n); return r; }, U = sa(nu, nu > 11 ? 2 : 1), Q = sa(nv, nv > 11 ? 2 : 1);
      for (let j = 1; j < Q.length; j++) for (let i = 1; i < U.length; i++) { const a = a0 + Q[j - 1] * W + U[i - 1], b = a0 + Q[j - 1] * W + U[i], c = a0 + Q[j] * W + U[i - 1], d = a0 + Q[j] * W + U[i]; gi ? o.push(a, c, b, b, c, d) : o.push(a, b, c, b, d, c); } k += nu * nv; }
    const n = new THREE.BufferGeometry(); for (const c in g.attributes) n.setAttribute(c, g.attributes[c]); n.setIndex(o); n.boundingSphere = g.boundingSphere; return n;
  }
  function hace({ chaleco, ligera = true, ...o }) {
    const P = C.bombero({ parque: 1, visera: false, suciedad: 0.4, verdugo: 0xa79f8c, ...o }), k = alt(P); G.add(P.G); P.prendas.guantes.roughness = 1.2; P.prendas.botas.roughness = 1.1;
    for (const s of ['L', 'R']) { const m = new THREE.Mesh(suela, mSuela); m.scale.set(sg(s) * k, k, k); P.pegar(m, `foot.${s}`, V(0, -0.0243 * k - P.rest[`foot.${s}`].h.y, 0)); }
    if (chaleco) {                                                 // chaleco de alta visibilidad por encima del chaquetón, con dos bandas grises y su cremallera
      const m = P.traje[0].material, f = m.onBeforeCompile, c = new THREE.Color(chaleco); m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uCha = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCha; float enCha;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vRp / uKb; float ax = abs(q.x), sisa = 0.205 - 0.055 * smoothstep(1.22, 1.40, q.y); enCha = step(0.90, q.y) * step(q.y, 1.50 - (q.z > 0.0 ? 0.0 : -0.02)) * step(ax, sisa) * (q.z > 0.0 ? step(max(0.0, (q.y - 1.30) * 0.42), ax) : 1.0);
  float ri = smoothstep(0.010, 0.0, sisa - ax) + smoothstep(0.010, 0.0, q.y - 0.90) + (q.z > 0.0 ? smoothstep(0.006, 0.0, ax - max(0.0, (q.y - 1.30) * 0.42)) : 0.0); float ba = max(1.0 - smoothstep(0.024, 0.027, abs(q.y - 1.00)), 1.0 - smoothstep(0.024, 0.027, abs(q.y - 1.15))); ba = max(ba, (1.0 - smoothstep(0.022, 0.025, abs(ax - 0.125))) * step(1.15, q.y));
  float som = dot(diffuseColor.rgb, vec3(0.33)) / 0.022; vec3 ch = uCha * clamp(0.62 + 0.38 * som, 0.55, 1.15); ch = mix(ch, vec3(0.50, 0.52, 0.53), ba * 0.92); ch *= 1.0 - 0.55 * clamp(ri, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, ch, enCha); }`); }; m.customProgramCacheKey = () => 'abajo_traje_chaleco'; }
    if (ligera) for (const t of P.traje) t.geometry = mitad(t.geometry);
    const cara = (x, y, z) => (y > 1.5 * k && z > P.info.cz + 0.03 && Math.abs(x) < 0.07 ? 8 : 1); aligeraMalla(THREE, P.mesh, ligera ? 2600 : 6500, cara);
    P.G.traverse(q => { if (!q.isMesh || q === P.mesh || P.traje.includes(q)) return; const n = q.geometry.index ? q.geometry.index.count / 3 : 0; if (n > (ligera ? 300 : 3000)) aligeraMalla(THREE, q, ligera ? Math.max(260, n * 0.22) : n * 0.45); if (n < 200 || q.name === 'ojo') q.castShadow = false; });
    P.G.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); return P;
  }

  // ================================================================ brazos y postura
  const alza = (el, ab, cod, { hacia = [0, 0.3, 1], palma = [0, 0, 1], pu = 0.2, ind = false } = {}) => (P, s) => {
    const g = sg(s), se = Math.sin(el), u = V(g * se * Math.sin(ab), -Math.cos(el), se * Math.cos(ab)), h = V(hacia[0] * g, hacia[1], hacia[2]), v = h.addScaledVector(u, -h.dot(u)).normalize(), f = u.clone().multiplyScalar(Math.cos(cod)).addScaledVector(v, Math.sin(cod));
    P.girar(`clavicle.${s}`, 0, 0, 0.42 * g * sm(1.1, 2.8, el)); P.apuntar(UA(s), u); P.apuntar(LA(s), f); P._mano(s, f, V(palma[0] * g, palma[1], palma[2])); P.puño(s, pu, ind); };
  const jarra = (P, s) => { const g = sg(s), k = alt(P), Q = P._qCuerpo('root'), c = P._local('spine05'); P.ik(s, c.clone().add(V(0.225 * g * k, 0.05 * k, 0.045 * k).applyQuaternion(Q)), V(g, -0.1, -0.75)); P._mano(s, V(-0.25 * g, -0.45, 0.85), V(-g, -0.1, -0.2)); P.puño(s, 0.35); };
  // el puño cerrado en un punto del MUNDO: p, eje e, dedos md, palma pn, codo h (en el cuerpo)
  const coge = (p, e, md, pn, h, cierra = 0.86, cla = [0, 0]) => (P, s) => { const q = -P.G.rotation.y, R0 = v => v.clone().applyAxisAngle(C.UP, q); P.girar(`clavicle.${s}`, 0, -cla[0] * sg(s), cla[1] * sg(s)); P._agarrar(s, P.mesh.worldToLocal(p.clone()), R0(md), R0(pn), V(h[0] * sg(s), h[1], h[2]), R0(e), cierra); };
  function depie(P, b, t, s, o = {}) {
    const k = alt(P), w = o.w ?? peso(t, s), c = ojea(t, s, o.cabeza ?? 1), re = Math.sin(t * TAU / (o.aire ?? 3.1) + s), dx = 0.036 * k * w + (o.dx || 0), dz = (o.dz || 0) + 0.008 * on(t, s + 3, 0.23), C0 = Math.cos(b.yaw), S0 = Math.sin(b.yaw);
    return { x: b.x + C0 * dx + S0 * dz, z: b.z - S0 * dx + C0 * dz, yaw: b.yaw, y: (0.978 - 0.006 * Math.abs(w)) * k - (o.baja || 0), suelo: b.suelo ?? 0, pel: [0.03 + (o.pel?.[0] || 0), 0.035 * w + (o.pel?.[1] || 0), 0.052 * w + (o.pel?.[2] || 0)],
      tro: [0.05 + 0.012 * re + (o.tro?.[0] || 0), -0.03 * w + 0.03 * on(t, s + 5, 0.13) + (o.tro?.[1] || 0), -0.072 * w + (o.tro?.[2] || 0)], cab: [c[0] + (o.cab?.[0] || 0), c[1] + (o.cab?.[1] || 0), c[2] + 0.02 * w + (o.cab?.[2] || 0)], pies: o.pies || { L: { ...pie(b, 0.15, 0.05, 0.16), ab: 0.04 }, R: { ...pie(b, -0.15, -0.05, -0.2), ab: 0.04 } }, rods: o.rods || [], mira: o.mira, L: o.L, R: o.R };
  }

  // ================================================================ la emisora portátil de la gente de abajo (a 11 m o más): cuerpo, antena, rejilla, clip y piloto
  const mNeg = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55 }), mGris = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.6 });
  function emisora() {
    const g = new THREE.Group(), mAm = new THREE.MeshStandardMaterial({ color: 0xe8c812, roughness: 0.5 }), pone = (q, m, x, y, z) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.castShadow = true; o.frustumCulled = false; g.add(o); return o; }, caja = (a, b, c) => new THREE.BoxGeometry(a, b, c, 1, 1, 1);
    pone(caja(0.060, 0.135, 0.036), mNeg, 0, 0, 0); pone(caja(0.066, 0.026, 0.042), mAm, 0, 0.044, 0); pone(caja(0.066, 0.012, 0.042), mAm, 0, -0.062, 0); pone(caja(0.050, 0.045, 0.004), mGris, 0, 0.030, 0.0195); pone(caja(0.050, 0.05, 0.004), mGris, 0, -0.035, 0.0195); pone(new THREE.CylinderGeometry(0.0062, 0.0085, 0.17, 8), mNeg, 0.019, 0.150, 0); pone(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 10), mNeg, -0.012, 0.078, 0);
    const mL = new THREE.MeshBasicMaterial({ color: 0x14361d }); mL.toneMapped = false; pone(caja(0.050, 0.014, 0.040), mL, 0, 0.066, 0); const lu = pone(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0x18ff5a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: halo() }), 0, 0.066, 0); lu.castShadow = false; lu.renderOrder = 6;
    return { g, piloto(v, rojo = 0) { mL.color.setRGB(...(rojo ? [1.2, 0.05, 0.03] : [0.03 + 0.10 * v, 0.10 + 1.7 * v, 0.05 + 0.30 * v])); lu.material.opacity = rojo ? 0 : 0.9 * v; lu.visible = !rojo && v > 0.01; }, cara(cam) { g.parent.updateMatrixWorld(true); const q = new THREE.Quaternion(); g.getWorldQuaternion(q); lu.quaternion.copy(q.invert().multiply(cam.quaternion)); } };
  }
  let HAL = null; const halo = () => (HAL ||= C.lienzo(64, 64, x => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  // la emisora en una mano: su sitio sale de la cabeza. modo 0 delante de la boca · 1 pegada a la oreja · 2 en el pecho
  const MODOS = [{ p: [-0.050, -0.105, 0.165], up: [-0.22, 1, 0.10], md: [0.95, 0.25, -0.05], pn: [0.10, 0, -1], cara: [0.05, 0.05, -1], h: [-0.75, -0.75, 0.15] }, { p: [-0.172, 0.005, 0.030], up: [-0.05, 1, 0.05], md: [0.20, 0.10, -1], pn: [1, 0, 0.15], cara: [1, 0, 0.05], h: [-0.55, -0.6, 0.75] }, { p: [-0.07, -0.30, 0.27], up: [0.15, 1, 0.25], md: [0.95, 0.25, 0.0], pn: [0.10, 0, -1], cara: [0, 0.3, -1], h: [-0.8, -0.7, 0] }];
  const RAD = new Map();
  const conEmisora = (E, modo, lado = 1) => (P, s) => {              // modo: 0–2, con decimales entre uno y otro · lado −1: en la mano izquierda
    const k = alt(P), i = Math.min(1, Math.floor(modo)), f = modo - i, a = MODOS[i], b = MODOS[i + 1], v = n => V(...a[n].map((x, j) => mx(x, b[n][j], f) * (j === 0 ? lado : 1))), Q = P._qCuerpo('head').slerp(P._qCuerpo('spine01'), sm(1, 2, modo)), q = n => v(n).applyQuaternion(Q), p = P._local('head').add(V(0, 0.045, 0.0).multiplyScalar(k).applyQuaternion(Q)).add(q('p').multiplyScalar(k)); p.y += 0;
    const up = q('up').normalize(); P.girar(`clavicle.${s}`, 0, 0, 0.12 * sg(s)); P._agarrar(s, p.clone().addScaledVector(up, -0.022), q('md'), q('pn'), v('h'), up, 0.72);
    const ca = q('cara').addScaledVector(up, -q('cara').dot(up)).normalize(), m = new THREE.Matrix4().makeBasis(up.clone().cross(ca), up, ca); if (E.g.parent !== P.mesh) P.mesh.add(E.g); E.g.position.copy(P._puñoC(s)).addScaledVector(up, 0.030); E.g.quaternion.setFromRotationMatrix(m);
  };

  // ================================================================ EL DE LA BOMBA
  const op = hace({ cuerpo: 'hombre', casco: 0xc0241a, semilla: 3, suciedad: 0.35, barba: 0.7, piel: 0xb27d5e, chaleco: 0xd9e412, ligera: false }), eO = emisora(), bO = { x: 14.95, z: 6.26, yaw: -84 * GR };
  const mBo = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2a0d0b, roughness: 0.8 })); mBo.frustumCulled = false; const bocaP = V(0, -0.023, 0.103).multiplyScalar(alt(op)); { const h = V(0, 0, 0); void h; op.pegar(mBo, 'head', bocaP); }
  const pregunta = t => Math.max(sm(0.0, 0.1, t) * (1 - sm(T.bombero, T.bombero + 0.15, t)), sm(TB.pregunta - 0.05, TB.pregunta + 0.05, t) * (1 - sm(T.agua2 + 0.42, T.agua2 + 0.55, t)));
  const oreja = t => kf(t, [[T.agua2 + 0.40, 0], [T.agua2 + 0.80, 1], [TB.baja + 1.4, 1], [TB.baja + 2.2, 0.0], [TB.sale2 - 0.6, 0], [TB.sale2 - 0.1, 1], [TB.abre + 1.6, 1], [TB.abre + 2.4, 2], [T.mandaselo, 2], [T.mandaselo + 0.8, 0]]);
  const verde = t => { const u = (a, b) => sm(a - 0.03, a + 0.05, t) * (1 - sm(b, b + 0.3, t)); return Math.max(u(TB.llega, TB.llega + 1.5), u(TB.llega2, TB.llega2 + 2.0)); };
  function opera(t) {
    const rt = S.reloj(t), P = op, k = S.palanca(t), g = CAM.mano(t), sus = golpe(t, TB.llega2, 0.12, 0.45), oye = golpe(t, TB.llega, 0.10, 0.25), si = golpe(t, TB.llega + 0.02, 0.16, 0.20) + 0.75 * golpe(t, TB.baja + 0.34, 0.16, 0.24), tira = golpe(t, TB.baja - 0.06, 0.30, 0.55), sub = golpe(t, TB.abre - 0.05, 0.25, 0.5), ha = pregunta(t), ma = verde(t);
    const q = depie(P, bO, rt, 3, { w: 0.35 * peso(rt, 3, 2.7) + 0.35 + 0.35 * k, baja: 0.030 + 0.050 * k + 0.035 * tira - 0.02 * sus - 0.015 * sub, dz: -0.02 * k, dx: 0.03 * k, cabeza: 0.45, tro: [-0.12 + 0.08 * tira + 0.03 * k - 0.07 * sus, 0.30 + 0.12 * k + 0.05 * tira, 0.06 + 0.10 * k + 0.06 * tira], pel: [-0.02 + 0.05 * tira, 0.10, 0],
      cab: [0.42 * si - 0.12 * oye - 0.16 * sus + 0.035 * ha * Math.sin(rt * 17) + 0.02 * Math.sin(rt * 3.1), -0.05 + 0.05 * ha * Math.sin(rt * 5.3), 0.10 * (oreja(t) % 2 > 0.5 ? 1 : oreja(t) % 1) - 0.03], mira: [[0, CESTA]],
      pies: { L: { ...pie(bO, 0.20, -0.04, 0.42), ab: 0.05 }, R: { ...pie(bO, -0.17, 0.10, -0.12), ab: 0.05 } },
      L: [[1, coge(g.p, g.e, V(0.15, -0.2, 0.9), V(0.3, -1, 0.2).lerp(V(0.9, -0.3, 0.1), k), [0.8, -0.5, -0.5], 0.92, [-0.25, -0.10 * k])]], R: [[1, conEmisora(eO, oreja(t))]] });
    pon(P, q, t); const ab = ha * (0.35 + 0.65 * Math.abs(Math.sin(rt * 11.3) * Math.sin(rt * 6.1 + 0.7))); mBo.scale.set(0.017 - 0.004 * ab, 0.0015 + 0.0135 * ab, 0.012); eO.piloto(ma, ha > 0.4 ? 1 : 0);
    return P;
  }

  // ================================================================ EL MANDO (casco blanco): señala la cesta, mira a la torreta, da órdenes por la emisora
  const ma = hace({ cuerpo: 'hombre_ancho', casco: 0xeeede6, semilla: 12, suciedad: 0.25, barba: 0.8, piel: 0xae7a5c, chaleco: 0xe8621a }), eM = emisora(), bM = { x: 10.4, z: 7.6, yaw: -92 * GR }, ESC = V(SIT.ESCALA.x, 4.2, SIT.ESCALA.z);
  function manda(t) {
    const rt = S.reloj(t), u = ((rt + 2.2) / 5.2 % 1 + 1) % 1 * 5.2, k = sm(0.0, 0.45, u) * (1 - sm(3.1, 3.6, u)), v = sm(3.6, 4.0, u) * (1 - sm(4.9, 5.2, u)), pu = CESTA.clone().add(V(0.4 * on(rt, 4, 0.7), 0.5 * on(rt, 6, 0.8), 0));
    return pon(ma, depie(ma, bM, rt, 12, { tro: [-0.06, -0.12 * k + 0.35 * v, 0], mira: [[-1e3, v > 0.01 ? CESTA.clone().lerp(ESC, v) : CESTA]], L: [[1, conEmisora(eM, 2 - 1.999 * v, -1)]], R: [[1, cuelga(0.05, 0.24, 0.4)], [k, senala(pu)], [v, alza(1.5, 0.7, 0.6 + 0.3 * Math.sin(rt * 7), { hacia: [0, 1, 0.2] })]] }), t);
  }

  // ================================================================ EL DE LA TORRETA: sentado en el puesto de mando de la escala (escala.js), con las manos en las dos palancas y mirando arriba
  const to = hace({ cuerpo: 'hombre_alto', casco: 0xb3221a, semilla: 21, suciedad: 0.3 }), LE = SIT.ESCALA, PSI = Math.atan2(SIT.PUNTA.x - LE.x, SIT.PUNTA.z - LE.z), deTor = (x, y, z) => V(LE.x + Math.cos(PSI) * x + Math.sin(PSI) * z, y, LE.z - Math.sin(PSI) * x + Math.cos(PSI) * z), yB = 2.27, A = { ...(() => { const p = deTor(-0.99, 0, -0.20); return { x: p.x, z: p.z }; })(), yaw: PSI, suelo: yB + 0.03 };
  function torreta(t) {
    const rt = S.reloj(t), P = to, k = alt(P), f = s => ({ ...pie(A, s * 0.12, 0.40, s * 0.1), ab: 0.02 }), al = deTor(0, 0, 1).sub(deTor(0, 0, 0)), man = (x, s) => { const v = 0.028 * on(rt, s, 0.55), w = 0.022 * on(rt, s + 3, 0.7), p = deTor(x + w, yB + 0.815, 0.332 + v); return coge(p, V(0, 1, 0), al, V(0, -1, 0).add(al.clone().multiplyScalar(0.3)), [0.7, -0.8, -0.35], 0.8); };
    return pon(P, { x: A.x, z: A.z, yaw: A.yaw, suelo: A.suelo, y: 0.565 + 0.004 * Math.sin(rt * 2), pel: [-0.10, 0, 0], tro: [0.02 + 0.014 * Math.sin(rt * 2), 0.05 * on(rt, 3, 0.2), 0.04 * on(rt, 5, 0.17)], cab: ojea(rt, 21, 0.7).map((v, i) => v - (i ? 0 : 0.1)), pies: { L: f(1), R: f(-1) }, rods: [], mira: [[-1e3, CESTA]], L: [[1, man(-0.85, 8)]], R: [[1, man(-1.15, 9)]] }, t);
  }

  // ================================================================ LOS DE LA MANGUERA DE LA TORRE: uno la tiende hacia la puerta (tira a pulso) y el otro, rodilla en tierra, aprieta el racor
  const m1 = hace({ cuerpo: 'hombre', casco: 0xb3221a, semilla: 31 }), m2 = hace({ cuerpo: 'hombre_ancho', casco: 0xb3221a, semilla: 37 }), b1 = { x: 8.05, z: 1.62, yaw: -150 * GR, suelo: 0.15 }, b2 = { x: 9.55, z: 3.42, yaw: 170 * GR, suelo: 0.15 };
  function tiende(t) {                                              // la manguera pasa por sus manos (abajo.js la hace pasar por AG)
    const rt = S.reloj(t), w = Math.sin(rt * 1.7), e = V(...AG.e), P = m1;
    return pon(P, depie(P, b1, rt, 31, { w: 0.6 * w, baja: 0.07 + 0.02 * w, dz: 0.03 * w, tro: [0.20 + 0.05 * w, 0.12, 0], mira: [[-1e3, V(6.8, 1.2, 0)]], cab: [-0.08, 0.2 * on(rt, 5, 0.2), 0], pies: { L: { ...pie(b1, 0.17, 0.22, 0.1), ab: 0.05 }, R: { ...pie(b1, -0.17, -0.22, -0.3), ab: 0.05 } }, L: [[1, coge(V(...AG.L), e, V(0, -1, 0.2), V(0.2, 0, -1), [0.8, -0.5, -0.4], 0.8)]], R: [[1, coge(V(...AG.R), e, V(0, -1, 0.2), V(0.2, 0, -1), [0.8, -0.5, -0.4], 0.8)]] }), t);
  }
  const AG = { L: [7.86, 1.00, 1.30], R: [8.16, 0.90, 1.44], e: [-0.80, 0.30, -0.45] };
  function aprieta(t) {
    const rt = S.reloj(t), P = m2, ar = C.arrodilla(P, 'R', b2, -0.12, 0.04), gi = 0.35 * Math.sin(rt * 3.3), J = V(...JUNTA), e = V(...EJ).normalize(), la = V(EJ[2], 0, -EJ[0]).normalize(), up = V(0, 1, 0), md = up.clone().multiplyScalar(-Math.cos(gi)).addScaledVector(la, Math.sin(gi)); void ar;
    return pon(P, { x: b2.x, z: b2.z, yaw: b2.yaw, suelo: b2.suelo, y: 0.55 * alt(P), pel: [0.25, 0, 0], tro: [0.36 + 0.03 * Math.sin(rt * 3.3), 0.05 * gi, 0], cab: [-0.1 + 0.35 * sm(0.6, 0.9, on(rt, 4, 0.12)) * -1, 0.3 * on(rt, 6, 0.15), 0], pies: { L: { ...pie(b2, 0.15, 0.17, 0.1), ab: 0.08 }, R: ar.pie }, rods: [ar.rod], mira: [[-1e3, J]],
      L: [[1, coge(J.clone().addScaledVector(e, 0.10), e, V(0, -1, 0), la.clone().multiplyScalar(-1).add(V(0, -0.2, 0)), [0.8, -0.3, -0.2], 0.7)]], R: [[1, coge(J.clone().addScaledVector(e, -0.10), e, md, la.clone().multiplyScalar(-1).add(V(0, -0.2, 0)), [0.8, -0.3, -0.2], 0.7)]] }, t);
  }
  const JUNTA = [9.46, 0.50, 2.95], EJ = [1, 0, 0];

  // ================================================================ EL DEL COFRE: baja una caja de la bandeja al suelo y la vuelve a subir (en 6 s)
  const co = hace({ cuerpo: 'hombre_alto', casco: 0xb3221a, semilla: 44 }), bC = { x: 19.05, z: 4.18, yaw: 8 * GR }, caja = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0xd39a12, roughness: 0.55 }), q = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), m), z = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.03, 0.25), mNeg); q.castShadow = z.castShadow = q.receiveShadow = true; z.position.y = 0.06; caja.add(q, z); G.add(caja); }
  function cofre(t) {
    const rt = S.reloj(t), P = co, u = ((rt + 1) / 6.4 % 1 + 1) % 1 * 6.4, k = kf(u, [[0.4, 0], [1.7, 1], [3.2, 1], [4.6, 0]]), gi = kf(u, [[0.4, 0], [1.7, 1], [3.2, 1], [4.6, 0]]), y = 1.20 - 0.42 * k, yaw = bC.yaw - 0.9 * gi, d = 0.47 + 0.05 * Math.sin(Math.PI * k), c = V(bC.x + Math.sin(yaw) * d, y, bC.z + Math.cos(yaw) * d), l = V(Math.cos(yaw), 0, -Math.sin(yaw)); caja.position.copy(c); caja.rotation.y = yaw;
    return pon(P, depie(P, bC, rt, 44, { baja: 0.16 * k, tro: [0.18 + 0.34 * k, -0.55 * gi, 0], pel: [0.05 + 0.15 * k, -0.35 * gi, 0], cab: [0.1, 0, 0], mira: [[-1e3, c]], pies: { L: { ...pie(bC, 0.2, 0.06, 0.12), ab: 0.06 }, R: { ...pie(bC, -0.2, -0.06, -0.3), ab: 0.06 } }, L: [[1, coge(c.clone().addScaledVector(l, 0.225).add(V(0, 0.02, 0)), V(Math.sin(yaw), 0, Math.cos(yaw)), V(0, -1, 0), l.clone().negate(), [0.9, -0.4, -0.4], 0.45)]], R: [[1, coge(c.clone().addScaledVector(l, -0.225).add(V(0, 0.02, 0)), V(Math.sin(yaw), 0, Math.cos(yaw)), V(0, -1, 0), l, [0.9, -0.4, -0.4], 0.45)]] }), t);
  }

  const GEN = [['bomba', op, opera, bO], ['mando', ma, manda, bM], ['torreta', to, torreta, { x: A.x, z: A.z, suelo: A.suelo }], ['manguera1', m1, tiende, b1], ['manguera2', m2, aprieta, b2], ['cofre', co, cofre, bC]];
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), es = new THREE.Sphere(V(0, 0, 0), 1);
  let ult = null, tVe = null;                                       // el último instante en que se colocó al de la bomba (las anclas lo recolocan si hace falta) · el que se está viendo
  function set(t, cam) {
    tVe = t;
    mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mm); ult = null;
    for (const [n, P, f, b] of GEN) { es.center.set(b.x + 0.5, (b.suelo || 0) + 0.9, b.z - 0.4); es.radius = 1.6; const v = fr.intersectsSphere(es); P.G.visible = v; if (n === 'cofre') caja.visible = v; if (v) { f(t); if (n === 'bomba') ult = t; } }
    if (op.G.visible) eO.cara(cam); if (ma.G.visible) { eM.piloto(0, 0); eM.cara(cam); }
  }
  // preguntar por otro instante no puede dejarlo en esa postura: se apunta la respuesta y vuelve a la del fotograma
  const DICHO = new Map();
  const ancla = (n, t) => {
    if (n === 'palanca') return CAM.mano(t).p.toArray(); if (t !== tVe && DICHO.has(t)) return DICHO.get(t)[n].slice();
    if (ult !== t) { opera(t); ult = t; } op.G.updateMatrixWorld(true);
    const r = { operador: op.mesh.localToWorld(op._local('head').add(V(0, 0.24, 0))).toArray(), radioAbajo: eO.g.localToWorld(V(0.019, 0.20, 0)).toArray() };
    if (t !== tVe) { DICHO.set(t, r); if (tVe !== null) { opera(tVe); ult = tVe; op.G.updateMatrixWorld(true); } } return r[n];
  };
  return { G, set, ancla, donde: () => GEN.map(([n, , , b]) => [n, b.x, b.z, b.suelo || 0]), P: { op, ma, to, m1, m2, co }, AG, JUNTA, EJ, C };
}
void rumbo; void e3; void pr;
