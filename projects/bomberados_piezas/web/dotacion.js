// LA DOTACIÓN de «Faltan tres piezas»: los otros cinco bomberos. Parque 1: el MANDO (casco blanco y su emisora) y el de la BOMBA. Parque 2, con botella y
// máscara: el lancero de la CALLE y los dos del BALCÓN. Esqueleto de cuerpo.js; tiempos, de S.T y S.TB; sitios, de sitios.js. TODO es función pura de t.
//   const D = await makeDotacion(THREE, R, { scene, S, T, G, SIT })
//   D.set(t, cam) · D.donde(t) → [[nombre, x, z, yPiso], …] · D.P = { mando, bomba, calle, balcon1, balcon2 } (personas del kit) · D.G
//   D.manos(t) → { calle: { R, L }, balcon: { R, L }, atras: { R, L } }: el centro de cada puño (Vector3 del mundo), sin necesidad de set. «atras» es por donde
//        el segundo del balcón sujeta la manguera (R detrás, L delante): la manguera tiene que pasar por esos dos puntos (linea.js lo hace).
// Las manos de los lanceros van a la empuñadura (la derecha) y al cuerpo por delante de la palanca (la izquierda) de makeLanza puesta en S.lanza(n, t):
// Z = d, Y hacia arriba, sin ladear.
import { cl, mx, sm, pr, e3 } from './estado.js';
import { makeCuerpo, gir, on, sube, rumbo } from './cuerpo.js';

const TAU = Math.PI * 2, GR = Math.PI / 180, PUNTA = 0.237;                                // PUNTA: MED.lanza.zPunta de piezas.js
const hs = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
// el peso pasa de un pie al otro a ratos (≈ cada d s, en 0,8 s) y se queda: −1 el derecho … 1 el izquierdo
const peso = (t, s, d = 3.3) => { const u = t / d + hs(3, s) * 5, i = Math.floor(u), v = j => (((j % 2) + 2) % 2 ? 1 : -1) * (0.6 + 0.4 * hs(j, s)), f = (u - i) * d - 0.9 * hs(i, s + 1); return mx(v(i - 1), v(i), sm(0, 0.8, f)) + 0.12 * on(t, s, 0.31); };
// la cabeza no está nunca quieta: fija la vista ≈ 1,6 s y salta un poco en 0,22 s → [baja, gira, ladea]
const ojea = (t, s, a = 1) => { const u = t / 1.6 + hs(5, s) * 9, i = Math.floor(u), k = sm(0, 0.22, (u - i) * 1.6 - 0.8 * hs(i, s + 2)), q = (j, c) => hs(j * 3 + c, s + 7) - 0.5; return [0, 1, 2].map(c => a * [0.1, 0.24, 0.07][c] * mx(q(i - 1, c), q(i, c), k) + 0.012 * on(t, s + c, 0.4)); };
// un pasito para recolocarse: el pie gira sobre la punta y apenas se levanta
const pasito = (a, b, k, h = 0.032) => { if (k <= 0) return a; if (k >= 1) return b; const e = sm(0, 1, k); return { x: mx(a.x, b.x, e), z: mx(a.z, b.z, e), yaw: gir(a.yaw, b.yaw, sm(0.06, 0.94, k)), th: -0.2 * Math.sin(Math.PI * Math.min(1, k / 0.8)), alza: h * Math.sin(Math.PI * k), ab: mx(a.ab || 0, b.ab || 0, k), holg: 0.02 * Math.sin(Math.PI * k) }; };

export async function makeDotacion(THREE, R, ctx) {
  const { scene, S, T, G: GE, SIT } = ctx, TB = S.TB, { SITIOS, VENTANA, VENTANA2, CONTENEDOR, HUECOS, BALCON, VERTICAL, PALANCA, CAMION } = SIT;
  await R.cargarCuerpos();
  const C = makeCuerpo(THREE, R), { V, UP, n3, sg, alt, UA, LA, pie, del, cuelga, senala, pon } = C, G = new THREE.Group(); G.name = 'dotacion'; scene.add(G);

  // ================================================================ vestirlos: lo que el kit no trae (cierre y bolsillos marcados, suela, cuero mate) y una versión ligera del traje para verlos de lejos
  const mSuela = new THREE.MeshStandardMaterial({ color: 0x131313, roughness: 0.95 });
  const suela = (() => { const p = [[-0.030, -0.073], [0.034, -0.075], [0.051, -0.03], [0.047, 0.03], [0.059, 0.10], [0.061, 0.15], [0.042, 0.197], [0.005, 0.211], [-0.032, 0.198], [-0.054, 0.15], [-0.054, 0.10], [-0.046, 0.03], [-0.047, -0.03]].map(([x, z]) => new THREE.Vector2(x * 0.985, -z * 0.985)), s = new THREE.Shape(new THREE.SplineCurve([...p, p[0]]).getPoints(40)); return new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2); })();
  // cada paño del traje es una rejilla: quitando una fila y una columna de cada dos queda la cuarta parte de los triángulos, con los mismos vértices
  function mitad(g) {
    const ix = g.index.array, o = [], q = ix.length / 6; let k = 0;
    while (k < q) { const a0 = ix[k * 6], W = Math.max(ix[k * 6 + 1], ix[k * 6 + 2]) - a0, nu = W - 1, gi = ix[k * 6 + 1] > ix[k * 6 + 2]; let nv = 0; while (k + nu * nv < q && ix[(k + nu * nv) * 6] === a0 + nv * W && Math.max(ix[(k + nu * nv) * 6 + 1], ix[(k + nu * nv) * 6 + 2]) - ix[(k + nu * nv) * 6] === W) nv++;
      const sa = (n, p) => { const r = []; for (let i = 0; i < n; i += p) r.push(i); r.push(n); return r; }, U = sa(nu, nu > 11 ? 2 : 1), Q = sa(nv, nv > 11 ? 2 : 1);
      for (let j = 1; j < Q.length; j++) for (let i = 1; i < U.length; i++) { const a = a0 + Q[j - 1] * W + U[i - 1], b = a0 + Q[j - 1] * W + U[i], c = a0 + Q[j] * W + U[i - 1], d = a0 + Q[j] * W + U[i]; gi ? o.push(a, c, b, b, c, d) : o.push(a, b, c, b, d, c); } k += nu * nv; }
    const n = new THREE.BufferGeometry(); for (const c in g.attributes) n.setAttribute(c, g.attributes[c]); n.setIndex(o); n.boundingSphere = g.boundingSphere; return n;
  }
  function hace(o) {
    const P = C.bombero(o), k = alt(P); G.add(P.G); P.prendas.guantes.roughness = 1.2; P.prendas.botas.roughness = 1.1;
    for (const s of ['L', 'R']) { const m = new THREE.Mesh(suela, mSuela); m.scale.set(sg(s) * k, k, k); m.castShadow = true; P.pegar(m, `foot.${s}`, V(0, -0.0243 * k - P.rest[`foot.${s}`].h.y, 0)); }
    // cierre con velcro, tapetas de los bolsillos, canesú y puños: rayas de sombra de 7 mm con su canto claro, en el sitio de reposo de la tela
    const m = P.traje[0].material, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vRp / uKb; float s = 0.0, l = 0.0; if (q.z > 0.0 && abs(q.x) < 0.25 && q.y > 0.68) {
  #define RAYA(d) { float dd = d; s = max(s, 1.0 - smoothstep(0.0015, 0.0075, abs(dd))); l = max(l, 1.0 - smoothstep(0.001, 0.005, abs(dd - 0.009))); }
  if (abs(q.x + 0.012) < 0.06 && q.y < 1.53) RAYA(abs(q.x + 0.012) - 0.043)
  if (abs(abs(q.x) - 0.188) < 0.05 && q.y > 0.82 && q.y < 0.985) { RAYA(q.y - 0.929) RAYA(q.y - 0.832) }
  if (abs(q.x) > 0.075 && abs(q.x) < 0.2 && q.y > 1.255 && q.y < 1.395) { vec2 e = abs(vec2(abs(q.x) - 0.137, q.y - 1.325)) - vec2(0.05, 0.058); RAYA(max(e.x, e.y)) if (e.x < 0.0) RAYA(q.y - 1.352) }
  RAYA(q.y - 1.428 + 0.05 * abs(q.x)) }
  diffuseColor.rgb *= 1.0 - 0.6 * s; diffuseColor.rgb *= 1.0 + 0.5 * l * (1.0 - s); }`); }; m.customProgramCacheKey = () => 'traje_letras_cierre';
    P.G.traverse(q => { if (q.isMesh && q.geometry.type === 'CapsuleGeometry' && q.geometry.parameters.radius > 0.06) P.botella = q; });
    P.traje.forEach(t => { t.userData.fina = t.geometry; t.userData.ligera = mitad(t.geometry); }); return P;
  }
  // bigote recortado y menos carmín: el mando lleva la cara al aire y se le ve de cerca
  const bigote = P => { const m = P.prendas.piel, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `{ vec3 q = vBp; float ax = abs(q.x), ly = q.y - uBoca, yc = 0.0132 - 9.0 * ax * ax, h = 0.0084 * (1.0 - 0.42 * ax / 0.03), kz = smoothstep(uNar.z - 0.052, uNar.z - 0.036, q.z);
  float pe = vnW(vec2(q.x * 900.0, q.y * 220.0 + ax * 300.0), 1e4), kb = (1.0 - smoothstep(h * 0.55, h * (0.85 + 0.35 * pe), abs(ly - yc))) * (1.0 - smoothstep(0.025, 0.031, ax)) * kz; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.93, 1.12, 1.10), kLab * 0.8);
  diffuseColor.rgb = mix(diffuseColor.rgb, uCeja * (0.7 + 0.6 * pe), kb * 0.86); }
#include <roughnessmap_fragment>`); }; m.customProgramCacheKey = () => 'piel2_bigote'; };
  const calidad = (P, lejos) => { for (const t of P.traje) t.geometry = lejos ? t.userData.ligera : t.userData.fina; };

  // ================================================================ brazos
  // por ángulos: el (0 colgando, π/2 horizontal, π arriba), ab (0 delante, π/2 a un lado, < 0 cruza por delante), cod (cuánto dobla el codo), hacia (a dónde dobla)
  const alza = (el, ab, cod, { hacia = [0, 0.3, 1], palma = [0, 0, 1], pu = 0.2, ind = false } = {}) => (P, s) => {
    const g = sg(s), se = Math.sin(el), u = V(g * se * Math.sin(ab), -Math.cos(el), se * Math.cos(ab)), h = V(hacia[0] * g, hacia[1], hacia[2]), v = h.addScaledVector(u, -h.dot(u)).normalize(), f = u.clone().multiplyScalar(Math.cos(cod)).addScaledVector(v, Math.sin(cod));
    P.girar(`clavicle.${s}`, 0, 0, 0.42 * g * sm(1.1, 2.8, el)); P.apuntar(UA(s), u); P.apuntar(LA(s), f); P._mano(s, f, V(palma[0] * g, palma[1], palma[2])); P.puño(s, pu, ind);
  };
  // el puño en un sitio exacto del MUNDO: p (centro del puño), e (eje de lo que agarra), md (dedos), pn (palma); h (codo, en el cuerpo)
  const coge = (p, e, md, pn, h, cierra = 0.86, cla = [0, 0]) => (P, s) => { const q = -P.G.rotation.y, R0 = v => v.clone().applyAxisAngle(UP, q); P.girar(`clavicle.${s}`, 0, -cla[0] * sg(s), cla[1] * sg(s)); P._agarrar(s, P.mesh.worldToLocal(p.clone()), R0(md), R0(pn), V(h[0] * sg(s), h[1], h[2]), R0(e), cierra); };
  // la mano viaja de un agarre a otro (k 0–1) por el mundo, con un arco: a, b = [p, e, md, pn, codo, cierra]
  const viaja = (a, b, k, arco) => { const q = [0, 1, 2, 3].map(i => a[i].clone().lerp(b[i], k)), s1 = Math.sin(Math.PI * k); q[0].addScaledVector(arco, s1); for (const i of [1, 2, 3]) q[i].normalize(); return coge(q[0], q[1], q[2], q[3], a[4].map((v, i) => mx(v, b[4][i], k)), mx(a[5], b[5], k)); };
  // la mano en la cadera, el codo fuera
  const jarra = (P, s) => { const g = sg(s), k = alt(P), Q = P._qCuerpo('root'), c = P._local('spine05'); P.ik(s, c.clone().add(V(0.225 * g * k, 0.05 * k, 0.045 * k).applyQuaternion(Q)), V(g, -0.1, -0.75)); P._mano(s, V(-0.25 * g, -0.45, 0.85), V(-g, -0.1, -0.2)); P.puño(s, 0.35); };
  // el brazo en alto que saluda o avisa (v 0–1: cuánto se agita) · la mano al borde del casco, a recolocárselo
  const avisa = (t, v = 1, el = 2.5) => alza(el + 0.1 * v * Math.sin(t * 9), 0.72 + 0.2 * v * Math.sin(t * 9 + 0.6), 0.42 + 0.16 * v * Math.sin(t * 9 + 1.2), { hacia: [-0.4, 1, 0.1], pu: 0.08 });
  const alCasco = t => (P, s) => { const g = sg(s), k = alt(P), Q = P._qCuerpo('head'), h = P._local('head').add(V(0.115 * g, 0.118 + 0.012 * Math.sin(t * 11), 0.135).multiplyScalar(k).applyQuaternion(Q)); P.girar(`clavicle.${s}`, 0, 0, 0.22 * g); P._agarrar(s, h, V(-0.75 * g, 0.55, 0.1), V(-0.2 * g, -0.2, -1), V(1, -0.25, 0.15).multiply(V(g, 1, 1)), V(0.4 * g, 0.5, -0.1), 0.45); };
  // «¡corta el agua!»: los antebrazos en aspa delante de la frente (ab 0) y abiertos (ab 1), con los codos siempre doblados
  const aspa = (ab, pu = 0.1) => (P, s) => { const g = sg(s), k = alt(P), h = P._local('head'), a = [-0.10 * g, 0.12, s === 'L' ? 0.23 : 0.31], b = [0.50 * g, 0.13, 0.16], W = V(...a.map((x, i) => mx(x, b[i], ab) * k)).add(h); W.z += 0.07 * k * Math.sin(Math.PI * ab); P.girar(`clavicle.${s}`, 0, 0, 0.22 * g); P.ik(s, W, V(0.9 * g, -0.75, -0.1)); P._mano(s, V(mx(-0.55, 0.42, ab) * g, 1, 0.12), V(-0.1 * g, 0, 1)); P.puño(s, pu); };

  // ================================================================ de pie: respira, cambia el peso de pie, cabecea. w −1…1 (peso)
  function depie(P, b, t, s, o = {}) {
    const k = alt(P), w = o.w ?? peso(t, s), c = ojea(t, s, o.cabeza ?? 1), re = Math.sin(t * TAU / (o.aire ?? 3.1) + s), dx = 0.036 * k * w + (o.dx || 0), dz = (o.dz || 0) + 0.008 * on(t, s + 3, 0.23), C0 = Math.cos(b.yaw), S0 = Math.sin(b.yaw);
    return { x: b.x + C0 * dx + S0 * dz, z: b.z - S0 * dx + C0 * dz, yaw: b.yaw, y: (0.978 - 0.006 * Math.abs(w)) * k - (o.baja || 0), suelo: o.suelo ?? 0, pel: [0.03 + (o.pel?.[0] || 0), 0.035 * w + (o.pel?.[1] || 0), 0.052 * w + (o.pel?.[2] || 0)],
      tro: [0.05 + 0.012 * re * (o.resuella ?? 1) + (o.tro?.[0] || 0), -0.03 * w + 0.03 * on(t, s + 5, 0.13) + (o.tro?.[1] || 0), -0.072 * w + (o.tro?.[2] || 0)], cab: [c[0] + (o.cab?.[0] || 0), c[1] + (o.cab?.[1] || 0), c[2] + 0.02 * w + (o.cab?.[2] || 0)], pies: o.pies, rods: [], mira: o.mira, L: o.L, R: o.R };
  }
  // girar de verdad: cada giro [t0, dura, yaw, dx, dz] se hace con pasos cortos (abre el pie del lado del giro y el otro le sigue); los hombros van por delante de la cadera
  function planta(b, GI, { sep = 0.15, ade = 0.05, ab = 0.16, alto = 0.032 } = {}) {
    const est = c => ({ L: { ...pie(c, sep, ade, ab), ab: 0.04 }, R: { ...pie(c, -sep, -ade, -ab - 0.06), ab: 0.04 } }), f0 = est(b), E = [], K = []; let c = { ...b };
    for (const [t0, d, yaw, dx = 0, dz = 0] of GI) {
      const D = yaw - c.yaw, n = Math.max(1, Math.ceil(Math.abs(D) / 1.3)), ad = D > 0 || (D === 0 && dx > 0) ? 'L' : 'R', otro = ad === 'L' ? 'R' : 'L', a = c; c = { x: b.x + dx, z: b.z + dz, yaw };
      for (let j = 1; j <= n; j++) { const k = j / n, q = est({ x: mx(a.x, c.x, k), z: mx(a.z, c.z, k), yaw: mx(a.yaw, yaw, k) }), h = d / n; E.push([ad, t0 + h * (j - 1), Math.max(0.22, h * 0.58), q[ad]], [otro, t0 + h * (j - 0.48), Math.max(0.22, h * 0.58), q[otro]]); }
      K.push([t0, d, D, c.x - a.x, c.z - a.z]);
    }
    return t => {
      let yaw = b.yaw, x = b.x, z = b.z, tw = 0, lat = 0; for (const [t0, d, D, dx, dz] of K) { const k = sm(t0 + 0.05, t0 + d * 1.04, t); yaw += D * k; x += dx * k; z += dz * k; tw += cl(0.24 * D, -0.45, 0.45) * (sm(t0 - 0.1, t0 + 0.3 * d, t) - sm(t0 + 0.4 * d, t0 + 1.2 * d, t)); }
      const pies = { L: f0.L, R: f0.R }; for (const [s, t0, d, q] of E) { const k = pr(t, t0, d); pies[s] = pasito(pies[s], q, k, alto); if (k > 0 && k < 1) lat += -sg(s) * 0.028 * Math.sin(Math.PI * k); }
      return { x, z, yaw, tw, lat, pies };
    };
  }
  // recolocar un pie suelto de vez en cuando: E = [[pie, t0, dura, sitio], …] en orden de tiempo → { pies, lat (la cadera se va al otro pie) }
  const suelta = (f0, E, alto = 0.034) => t => { const pies = { ...f0 }; let lat = 0; for (const [s, t0, d, q] of E) { const k = pr(t, t0, d); if (k > 0) pies[s] = pasito(pies[s], q, k, alto); if (k > 0 && k < 1) lat -= sg(s) * 0.034 * Math.sin(Math.PI * k); } return { pies, lat }; };
  const v2 = a => ({ x: a[0], z: a[1] }), H = n => HUECOS[n].p, vh = (n, y = 0.2) => V(H(n)[0], y, H(n)[2]), cara = (p, y = 1.5) => V(p[0], y, p[1]);
  const FU = V(VENTANA.x, VENTANA.y, 0), FU2 = V(VENTANA2.x, VENTANA2.y, 0), CO = V(CONTENEDOR.x, 1.0, CONTENEDOR.z), VE = y => V(VERTICAL.x, y, VERTICAL.z), BA = V(SITIOS.balcon[0][0], BALCON.y + 1.5, SITIOS.balcon[0][1]);
  const punto = (t, K) => { let p = K[0][1].clone(); for (const [t0, q, d = 0.22] of K.slice(1)) p.lerp(q, e3(pr(t, t0, d))); return p; };                   // un punto que salta de sitio en sitio

  // ================================================================ EL MANDO: señala el piso; cuenta los tres huecos; ¿y el agua?; se vuelve hacia cada hueco; levanta el brazo y lo baja (¡agua!); puño arriba; corta el agua
  const mando = (() => {
    const P = hace({ parque: 1, cuerpo: 'hombre_ancho', casco: 0xeeede6, semilla: 12, suciedad: 0.3, barba: 0.9, cejas: 0x3b3029, piel: 0xe0b394 }), k = alt(P), p0 = SITIOS.mando, a = q => rumbo(p0, q), yF = a([VENTANA.x, 0]), yB = a(SITIOS.bomba), yH = [0, 1, 2, 3].map(n => (n ? a([H(n)[0], H(n)[2]]) : 0));
    bigote(P);
    { // la emisora, en la mano izquierda
      const m = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.62 }), g = new THREE.Group(), pon1 = (q, y, z = 0, x = 0, mat = m) => { const o = new THREE.Mesh(q, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
      pon1(new THREE.CapsuleGeometry(0.0205, 0.082, 4, 12).scale(1.35, 1, 0.86), 0.012); pon1(new THREE.CylinderGeometry(0.0052, 0.0072, 0.1, 10), 0.12, 0, 0.016); pon1(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 12), 0.074, 0, -0.012); pon1(new THREE.BoxGeometry(0.036, 0.03, 0.004), 0.03, 0.018, 0, new THREE.MeshStandardMaterial({ color: 0x33383d, roughness: 0.4 }));
      P.reset(); P.puño('L', 0.86); const r = P.rest['wrist.L'], d0 = r.t.clone().sub(r.h).normalize(), ax = V(0, 0, 0).crossVectors(d0, UP).normalize().negate(), n0 = V(0, 0, 0).crossVectors(ax, d0).normalize(), A = V(0, 0, 0).crossVectors(n0, d0).normalize();       // A: eje del puño, del meñique al índice
      const M4 = new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(A, n0.clone().negate()), A, n0.clone().negate()); g.setRotationFromMatrix(M4); P.pegar(g, 'wrist.L', P._puñoC('L').sub(r.h).addScaledVector(A, 0.02), g.rotation.clone());
    }
    const yL = 92 * GR, b = { ...v2(p0), yaw: yF - 0.06 };                                    // yL: de cara a la línea, de perfil para la cámara
    const GI = [[T.pero + 0.02, 0.55, yL, 0.05, 0.08], [T.primer - 0.28, 0.4, 74 * GR, 0.12, 0.14], [T.segundo - 0.15, 0.4, 84 * GR, 0.16, 0.08], [T.tercero - 0.15, 0.5, yH[3] - 0.12, 0.14, 0.05], [T.puestas - 0.5, 0.7, yB + 0.3, 0.12, 0.3], [TB.h1 + 0.1, 0.75, yH[3] - 0.3, 0.1, 0.2], [T.apagados + 0.32, 0.55, yB + 0.42, 0.12, 0.3], [T.vertical, 0.6, yH[3] - 0.05, 0.1, 0.2], [T.con - 0.4, 0.8, 0.12, 0.1, 0.2], [T.mandaselo + 0.05, 1.1, yF - 0.06, 0, 0.05]], pl = planta(b, GI);
    const mira = [[-9, FU], [T.arde + 0.42, vh(1, 1), 0.28], [T.arde + 0.85, FU, 0.3], [T.pero + 0.2, vh(3, 0.3), 0.35], [T.tres - 0.1, vh(2, 0.3), 0.25], [T.piezas - 0.02, vh(1, 0.3), 0.25], [T.sin + 0.15, BA, 0.4], [T.nollega - 0.55, vh(2, 0.3), 0.35], [T.nollega - 0.1, BA, 0.35], [T.primer - 0.3, vh(1, 0.4), 0.4], [T.hueco + 0.5, FU, 0.3], [T.gorda, cara(SITIOS.bomba), 0.4], [T.otra, vh(1, 0.4), 0.4], [T.distinto, FU, 0.45], [T.segundo - 0.2, vh(2, 0.4), 0.35], [T.noeng, vh(2, 0.4), 0.4], [T.tercero - 0.2, vh(3, 0.4), 0.4], [T.dos, FU, 0.4], [T.entra, vh(3, 0.4), 0.4], [T.puestas - 0.45, cara(SITIOS.bomba), 0.35], [T.puestas + 0.28, vh(2, 0.4), 0.22], [T.agua - 0.28, cara(SITIOS.bomba), 0.22], [TB.h1, vh(1, 0.2), 0.2], [TB.h2, vh(2, 0.2), 0.2], [TB.h3, vh(3, 0.2), 0.2], [TB.lanza - 0.05, FU, 0.3], [T.apagados + 0.32, cara(SITIOS.bomba), 0.3], [T.vertical + 0.02, vh(3, 0.4), 0.4], [T.con - 0.45, V(CAMION.x, 1.5, CAMION.z), 0.45], [T.comenta, cara(SITIOS.bomba), 0.6], [T.elite, V(CAMION.x, 1.5, CAMION.z), 0.6], [T.mandaselo, FU, 0.6], [T.contigo, BA, 0.35], [T.contigo + 0.6, FU, 0.3], [T.end - 0.4, BA, 0.3]];
    const tS = T.puestas - 0.1, tG = TB.abre - 0.2, tP = T.apagados - 0.16, tX = T.manguera - 0.36;
    const radio = (P, s) => { const g = sg(s), Q = P._qCuerpo('head'), p = P._local('head').add(V(0.062 * g, -0.012, 0.19).multiplyScalar(k).applyQuaternion(Q)); P._agarrar(s, p, V(-0.9 * g, 0.3, 0.15), V(-0.35 * g, 0, -0.95), V(0.75 * g, -1, 0.1), V(0.42 * g, 0.86, 0.3), 0.86); };
    const cuenta = [[-9, vh(3, 0)], [T.tres - 0.02, vh(2, 0)], [T.piezas, vh(1, 0)], [T.primer - 0.5, vh(1, 0)], [T.segundo - 0.5, vh(2, 0)], [T.tercero - 0.5, vh(3, 0)]];
    return { P, donde: t => { const q = pl(t); return [q.x, q.z]; }, anim: t => {
      const q = pl(t), sen = Math.max(1 - sm(T.pero - 0.05, T.pero + 0.4, t), sube(t, T.contigo + 0.12, T.end + 9, 0.4, 0.4)), rad = Math.max(sube(t, T.pero + 0.35, T.sin + 0.05, 0.4, 0.4), sube(t, T.con + 0.2, T.elite + 0.8, 0.45, 0.5));
      const cu = Math.max(sube(t, T.faltan - 0.12, T.sin - 0.05, 0.28, 0.4), sube(t, T.primer - 0.12, T.gorda - 0.2, 0.32, 0.45), sube(t, T.segundo - 0.02, T.igual - 0.1, 0.3, 0.4), sube(t, T.tercero, T.manguera3, 0.3, 0.4)), ay = sube(t, T.nollega - 0.3, T.llega + 0.28, 0.28, 0.35);
      const punch = [T.faltan + 0.16, T.tres + 0.16, T.piezas + 0.16, T.primer + 0.16, T.hueco + 0.36, T.hueco + 0.78, T.segundo + 0.3, T.tercero + 0.3].reduce((m, c) => m + Math.exp(-(((t - c) / 0.09) ** 2)), 0);                   // cada «ahí» da un golpe de brazo
      const jab = Math.sin((t - T.arde) * 10.5) * Math.max(1 - sm(T.piso + 0.3, T.pero, t), sube(t, T.contigo + 0.4, T.end - 0.3, 0.2, 0.3));                                     // señala con el brazo entero, a golpes
      const baj = pr(t, tG, 0.19), sue = sm(tG + 0.5, tG + 1.0, t), reb = t > tG + 0.19 ? Math.exp(-(t - tG - 0.19) * 9) * Math.sin((t - tG - 0.19) * 26) : 0, est = sm(tG - 0.2, tG - 0.02, t) * (1 - baj);
      const pu = sube(t, tP, T.apagados + 0.5, 0.2, 0.28), bom = Math.sin((t - tP) * TAU * 2.1), cz = sube(t, tX - 0.24, T.vertical + 0.1, 0.22, 0.42), ab = t < tX ? 0 : 0.5 - 0.5 * Math.cos(TAU * Math.min(2, (t - tX) / 0.41));      // dos aspas
      const elS = t < tG ? mx(0.5, 2.96, sm(tS, tS + 0.36, t)) + 0.06 * est + 0.03 * on(t, 9, 0.9) : mx(3.02, 0.92, baj * baj) - 0.16 * reb, wS = t < tG ? sm(tS, tS + 0.16, t) : 1 - sue, gesto = Math.max(wS * sm(1, 2.6, elS), pu, cz);
      return pon(P, depie(P, q, t, 12, { pies: q.pies, mira, dx: q.lat * k, w: peso(t, 12) * (1 - 0.6 * gesto), baja: 0.045 * Math.sin(Math.PI * cl((t - tG) / 0.42)) - 0.008 * est + 0.012 * cz, pel: [0.05 * baj * (1 - sue), 0, 0], tro: [0.13 * baj * (1 - sue) + 0.04 * reb * (1 - sue) - 0.05 * pu - 0.05 * wS * (1 - baj) + 0.03 * rad + 0.05 * punch - 0.035 * jab, q.tw + 0.16 * sen - 0.12 * cu + 0.1 * pu, 0.03 * sen - 0.05 * wS * (1 - baj)], cab: [0.02 * rad + 0.05 * punch + 0.05 * rad * Math.sin(t * 7.7), 0.09 * ay * Math.sin((t - T.nollega) * 11), 0.05 * rad],
        R: [[1, cuelga(0.04 * on(t, 3, 0.2), 0.2, 0.34 + 0.05 * on(t, 4, 0.17))], [Math.max(sube(t, T.gorda + 0.1, T.segundo - 0.3, 0.5, 0.35), sube(t, T.igual + 0.2, T.tercero - 0.3, 0.5, 0.35), sube(t, T.nosuelta, T.con, 0.5, 0.5), sube(t, T.mandaselo + 0.45, T.contigo, 0.45, 0.4)), jarra], [ay, C.duda], [sube(t, T.cual + 0.2, T.comenta + 0.7, 0.4, 0.4), alza(1.05 + 0.16 * Math.sin(t * 6.1), 0.42, 1.15 + 0.2 * Math.sin(t * 6.1 + 1), { hacia: [0.1, 1, 0.3], palma: [-0.3, 1, 0.3], pu: 0.15 })], [cu, senala(punto(t, cuenta).add(V(0, 1.1 * (1 - Math.min(1, punch)), 0)))], [sen, senala(FU.clone().add(V(0.3 * on(t, 1, 0.8), 1.5 * jab, 0)))], [wS, alza(elS, mx(0.75, 0.1, baj * baj), 0.06, { pu: 0.08, palma: [-0.3, -0.2, 1] })], [pu, alza(2.66 + 0.14 * bom, 0.7, 0.5 - 0.2 * bom, { hacia: [-0.5, 1, 0.2], pu: 1, palma: [-0.6, 0, 1] })], [cz, aspa(ab)]],
        L: [[1, cuelga(0.03 * on(t, 5, 0.2), 0.18, 0.4)], [rad, radio], [cz, aspa(ab, 0.86)]] }), t);
    } };
  })();

  // ================================================================ EL DE LA BOMBA: la derecha en el maneral; mira al mando; lo gira un cuarto de vuelta con todo el cuerpo; manómetros; lo cierra
  const bomba = (() => {
    const P = hace({ parque: 1, cuerpo: 'hombre', semilla: 14, suciedad: 0.5, barba: 0.2, piel: 0xd6a283 }), k = alt(P), b = { x: SITIOS.bomba[0] - 0.04, z: SITIOS.bomba[1], yaw: -Math.PI / 2 - 0.12 }, man = V(CAMION.caja[1] - 0.05, 2.06, PALANCA.p[2] - 0.03), gas = V(CAMION.caja[1] + 0.088, 1.70, PALANCA.p[2] + 0.228), jefe = cara(SITIOS.mando), pal = V(...PALANCA.p);
    const F = (lx, lz, gy) => ({ ...pie(b, lx, lz, gy), ab: 0.05 }), pl = suelta({ L: F(0.17, 0.14, 0.2), R: F(-0.15, -0.12, -0.35) }, [['L', T.pero + 0.45, 0.34, F(0.19, 0.06, 0.32)], ['R', T.faltan + 0.12, 0.34, F(-0.17, -0.02, -0.4)], ['L', T.primer, 0.34, F(0.16, 0.12, 0.2)], ['R', T.otra, 0.34, F(-0.15, -0.1, -0.35)], ['L', T.segundo + 0.2, 0.34, F(0.18, 0.05, 0.3)], ['R', T.tercero, 0.34, F(-0.16, -0.03, -0.4)], ['L', TB.abre - 0.5, 0.3, F(0.17, 0.15, 0.2)], ['R', TB.abre - 0.16, 0.32, F(-0.15, -0.19, -0.35)], ['R', TB.h2 + 0.12, 0.32, F(-0.18, -0.1, -0.55)], ['R', T.apagados - 0.35, 0.32, F(-0.15, -0.17, -0.35)], ['L', T.llena, 0.34, F(0.19, 0.04, 0.35)], ['R', T.con, 0.34, F(-0.17, -0.04, -0.45)], ['L', T.temario, 0.34, F(0.16, 0.08, 0.25)], ['R', T.mandaselo + 0.3, 0.34, F(-0.16, -0.1, -0.5)], ['L', T.contigo + 0.55, 0.34, F(0.18, 0.02, 0.4)]]), tSu = T.nosuelta;                      // tSu: cerrada la bomba, suelta el maneral
    const mira = [[-9, man], [T.arde + 0.2, jefe, 0.32], [T.pero + 0.3, V(-2.2, 0, 22.3), 0.4], [T.faltan - 0.1, jefe, 0.45], [T.piezas, V(-0.5, 0.2, 21.9), 0.45], [T.sin + 0.5, jefe, 0.4], [T.primer, V(0.1, 0.4, 21.4), 0.5], [T.segundo, man, 0.5], [T.puestas - 0.5, jefe, 0.45], [TB.abre - 0.02, pal, 0.2], [TB.abre + 0.42, man, 0.25], [TB.h2 + 0.05, vh(2, 0.3), 0.3], [TB.lanza + 0.02, FU, 0.3], [TB.apaga - 0.05, man, 0.3], [T.apagados - 0.05, FU, 0.3], [T.pero2 - 0.15, jefe, 0.35], [TB.cierra - 0.06, pal, 0.2], [TB.cierra + 0.55, man, 0.35], [T.llena, jefe, 0.5], [T.con, man, 0.5], [T.elite, FU, 0.6], [T.contigo - 0.2, jefe, 0.5], [T.end - 0.7, FU, 0.4]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const a = S.bomba(t), g = GE.palanca(t), mv = Math.max(sube(t, TB.abre - 0.16, TB.abre + 0.34, 0.12, 0.45), sube(t, TB.cierra - 0.2, TB.cierra + 0.34, 0.12, 0.45)), al = sm(0, 1, a), hombro = sube(t, T.tres + 0.05, T.nollega, 0.32, 0.45), abro = sube(t, T.piso - 0.12, T.pero + 0.3, 0.3, 0.35), ve = sube(t, TB.h2 + 0.05, TB.lanza + 0.12, 0.35, 0.35), { pies, lat } = pl(t), cas = sube(t, T.mandaselo + 0.45, T.contigo + 0.8, 0.36, 0.45), espera = sube(t, -9, TB.abre - 0.2, 0.1, 0.3), su = sm(tSu, tSu + 0.5, t), toca = sube(t, TB.abre + 0.5, TB.corta - 0.35, 0.4, 0.35), w = mx(peso(t, 14, 3.7), 0.4 - 1.1 * al, Math.max(mv, 0.5 * al)), fe = sube(t, T.apagados + 0.02, T.apagados + 0.5, 0.2, 0.3);
      const c = Math.cos(g.a * 0.62), s0 = Math.sin(g.a * 0.62), p = V(...g.p), md = V(0, 0.12, 1).applyAxisAngle(V(1, 0, 0), -g.a * 0.62), pn = V(0, -c, 0.25 + s0 * 0.75);
      return pon(P, depie(P, b, t, 14, { pies, w, dx: lat, dz: 0.05 * mv + 0.05 * al, baja: 0.035 * mv + 0.03 * al, pel: [0.05 * mv + 0.05 * al, 0.08 * al, 0], tro: [0.06 + 0.12 * mv + 0.17 * al - 0.05 * su - 0.1 * ve - 0.04 * abro, (-0.3 - 0.12 * Math.max(abro, hombro)) * espera * (1 - al) + (0.3 - 0.62 * ve) * al + 0.1 * mv, 0.05 * al], mira,
        R: [[1, coge(p, V(...g.e), md, pn, [0.9, -0.35, -0.5], 0.88, [0.25, 0])], [su, cuelga(0.05, 0.18, 0.4)]],
        L: [[1, cuelga(0.05 + 0.03 * on(t, 7, 0.2), 0.17, 0.42)], [abro, alza(1.15 + 0.1 * Math.sin(t * 8), 0.55, 1.05, { hacia: [0.15, 1, 0.3], palma: [-0.2, 1, 0.3], pu: 0.15 })], [hombro, C.duda], [toca, coge(gas, V(0, 0, 1), V(-0.62, 0.62, 0.1), V(-0.7, -0.7, 0), [0.8, -0.8, -0.2], 0.62)], [fe, alza(2.3 + 0.2 * Math.sin((t - T.apagados) * 13), 0.6, 1.1, { hacia: [-0.2, 1, 0.1], pu: 1, palma: [-1, 0, 0.3] })], [sube(t, T.vacias, T.end + 9, 0.6, 1), jarra], [cas, alCasco(t)]] }), t);
    } };
  })();

  const tiembla = t => 0.005 * S.chorro(t) * Math.sin(t * 43);                              // la presión se nota en el cuerpo

  // ================================================================ las lanzas: ejes de makeLanza puesta en S.lanza(n, t)
  const lanza = (n, t) => { const { p, d } = S.lanza(n, t), Z = V(...d), X = V(Z.z, 0, -Z.x).normalize(), Y = Z.clone().cross(X), O = V(...p).addScaledVector(Z, -PUNTA); return { X, Y, Z, O, en: (x, y, z) => O.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z) }; };
  const EMP = [0, -0.078, -0.037], CUE = [0, -0.004, 0.107];                                // la empuñadura (centro del puño) y el cuerpo, por delante de la palanca
  const mEmp = (l, h = [0.55, -0.55, -0.85]) => coge(l.en(...EMP), l.Y.clone().multiplyScalar(-0.961).addScaledVector(l.Z, -0.277), l.Z, l.X, h, 0.9, [0.15, 0]);      // la derecha: palma a la izquierda, dedos hacia delante
  const mCue = (l, h = [0.7, -0.9, -0.1]) => coge(l.en(...CUE), l.Z, l.X.clone().negate().addScaledVector(l.Y, 0.15), l.Y.clone().addScaledVector(l.X, -0.2), h, 0.84, [0.35, 0]);       // la izquierda: por debajo, palma arriba

  // ================================================================ EL LANCERO DE LA CALLE: bien plantado, el pie izquierdo delante; sin agua mira su manguera y la pide; aguanta el retroceso; barre; al cortar, afloja
  const calle = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre', era: true, semilla: 16, suciedad: 0.65 }), k = alt(P), L0 = lanza('calle', -9), yd = Math.atan2(L0.Z.x, L0.Z.z), g0 = L0.en(...EMP), f = V(Math.sin(yd), 0, Math.cos(yd)), l = V(Math.cos(yd), 0, -Math.sin(yd));
    const c = g0.clone().addScaledVector(f, -0.27).addScaledVector(l, 0.23), b = { x: c.x, z: c.z, yaw: yd }, bc = { ...b, yaw: yd - 0.42 };
    const F = (lx, lz, gy) => ({ ...pie(b, lx, lz, gy), ab: 0.06 }), pl = suelta({ L: F(0.09, 0.27, 0.02), R: F(-0.075, -0.19, -0.6) }, [['R', T.piso + 0.15, 0.34, F(-0.085, -0.25, -0.66)], ['L', T.sin + 0.35, 0.34, F(0.095, 0.3, 0.05)], ['L', T.nollega + 0.1, 0.32, F(0.1, 0.24, 0.1)], ['R', T.gorda, 0.34, F(-0.075, -0.18, -0.6)], ['L', T.segundo, 0.34, F(0.09, 0.28, 0.02)], ['R', T.tercero, 0.34, F(-0.08, -0.22, -0.62)],
      ['L', T.puestas - 0.05, 0.3, F(0.09, 0.33, 0.02)], ['R', TB.h1 - 0.04, 0.32, F(-0.075, -0.33, -0.6)], ['L', T.apagados + 0.12, 0.3, F(0.095, 0.37, 0.05)], ['R', T.apagados + 0.5, 0.3, F(-0.075, -0.29, -0.6)], ['R', T.manguera + 0.3, 0.36, F(-0.08, -0.2, -0.62)], ['L', T.presion, 0.34, F(0.09, 0.27, 0.02)], ['R', T.vacias - 0.45, 0.34, F(-0.085, -0.26, -0.66)], ['L', T.comenta + 0.4, 0.34, F(0.105, 0.24, 0.12)], ['R', T.bomberos + 0.1, 0.34, F(-0.08, -0.21, -0.6)], ['R', T.temario, 0.34, F(-0.075, -0.2, -0.6)], ['L', T.mandaselo + 0.35, 0.34, F(0.09, 0.28, 0.02)], ['R', T.contigo + 0.45, 0.34, F(-0.08, -0.25, -0.64)]]), suelo = V(3.9, 0, 10.8), camion = V(CAMION.x + 1, 1.5, CAMION.z - 2);
    const mira = [[-9, CO], [T.pero + 0.1, suelo, 0.4], [T.faltan - 0.15, camion, 0.45], [T.sin + 0.1, CO, 0.4], [T.nollega - 0.3, suelo, 0.4], [T.primer, CO, 0.5], [T.puestas - 0.3, camion, 0.5], [TB.h1 + 0.1, suelo, 0.25], [TB.lanza - 0.12, CO, 0.22], [T.apagados + 0.25, FU, 0.4], [T.pero2, CO, 0.4], [T.manguera, suelo, 0.45], [T.nosuelta, vh(3, 0.4), 0.45], [T.con, CO, 0.5], [T.comenta - 0.3, FU, 0.5], [T.elite, CO, 0.6], [T.temario, FU2, 0.6], [T.euros, CO, 0.6], [T.mandaselo + 0.3, camion, 0.5], [T.contigo + 0.4, FU, 0.5]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const lz = lanza('calle', t), ch = S.chorro(t), gol = sube(t, TB.lanza, TB.lanza + 0.1, 0.09, 0.42), af = sm(TB.corta + 0.2, TB.corta + 0.9, t), pide = Math.max(1 - sm(T.piso + 0.25, T.piso + 0.7, t), sube(t, T.faltan - 0.05, T.sin - 0.1, 0.4, 0.4), sube(t, T.vacias - 0.35, T.comenta + 0.4, 0.4, 0.45), sube(t, T.contigo - 0.3, T.contigo + 0.75, 0.4, 0.45)), listo = sube(t, T.las + 0.12, T.puestas + 0.3, 0.32, 0.36), agacha = sube(t, TB.h3 - 0.1, TB.lanza + 0.1, 0.26, 0.4), cas = sube(t, T.elite - 0.2, T.todo - 0.1, 0.4, 0.45), ten = Math.max(ch, 0.35 * sube(t, TB.h1, TB.lanza, 0.3, 0.1)), w = mx(peso(t, 16, 2.9) * 0.8, -0.5 + 0.35 * Math.sin((t - TB.lanza) * 3.1), ten), { pies, lat } = pl(t);
      return pon(P, depie(P, bc, t, 16, { pies, w, dx: lat, aire: 2.6, resuella: 1.5, dz: -0.045 * gol - 0.02 * ch + 0.022 * ch * Math.sin(t * 6.3) - 0.02 * agacha, baja: 0.045 + 0.04 * ch + 0.025 * gol - 0.02 * af + 0.012 * ch * Math.sin(t * 5.3) + 0.045 * agacha, pel: [0.05 + 0.03 * ch, 0.1, 0], tro: [0.10 + 0.11 * ch - 0.07 * gol - 0.05 * af + tiembla(t), 0.02 + 0.15 * Math.sin((t - TB.lanza) * 3.1) * ch, 0.03 * Math.sin(t * 2.9) * ch], cab: [0.02, 0, 0], mira,
        R: [[1, mEmp(lz)]], L: [[1, mCue(lz)], [listo, avisa(t, 0.15, 2.7)], [cas, alCasco(t)], [pide, avisa(t)]] }), t);
    } };
  })();

  // ================================================================ EL BALCÓN. El primero, la lanza por encima de la barandilla; el segundo, detrás: la manguera en la cadera y el hombro contra su botella
  const yP = BALCON.y, ch0 = t => S.chorro(t) * Math.sin((t - TB.lanza) * 2.3);                 // ch0: el barrido de la lanza del balcón (el de estado.js)
  const balcon1 = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre', era: true, semilla: 17, suciedad: 0.7 }), k = alt(P), b = { x: SITIOS.balcon[0][0] + 0.08, z: SITIOS.balcon[0][1] + 0.14, yaw: 64 * GR };
    const g = (t0, y, dx = 0, d = 0.42) => [t0, d, y * GR, dx, 0], pl = planta(b, [g(T.arde + 0.2, 54, -0.02), g(T.faltan + 0.15, 68, 0.02), g(T.nollega - 0.42, 44, 0.01, 0.46), g(T.primer - 0.05, 64), g(T.fina, 72, 0.03), g(T.segundo + 0.1, 56, -0.01), g(T.gordas, 68, 0.02), g(T.racor, 57), g(T.tercero + 0.1, 68, 0.02), g(T.tercero + 0.56, 45, 0.01), g(T.dos - 0.08, 64), g(T.una, 55), g(T.las - 0.25, 66, 0.01), g(TB.h2 - 0.05, 68, 0.03),
      g(T.pero2 + 0.35, 56), g(T.llena - 0.42, 44, 0.01, 0.5), g(T.con - 0.3, 64, 0, 0.5), g(T.vacias + 0.05, 52, -0.01), g(T.mandaselo, 64), g(T.contigo - 0.2, 46, 0)], { sep: 0.135, ade: 0.13, ab: 0.12 });
    const OT = V(SITIOS.balcon[1][0] + 0.1, yP + 1.62, 0.62), mira = [[-9, FU], [T.pero, VE(3), 0.4], [T.faltan, FU, 0.4], [T.nollega - 0.25, VE(0.5), 0.35], [T.hueco, FU, 0.45], [T.gorda, cara(SITIOS.mando), 0.5], [T.fina, FU, 0.45], [T.gordas, VE(2), 0.5], [T.adaptador, cara(SITIOS.mando), 0.4], [T.tercero + 0.15, FU, 0.4], [T.tercero + 0.62, OT, 0.35], [T.dos - 0.05, FU, 0.4], [T.dos + 0.12, VE(1), 0.35], [T.entra, FU, 0.5], [T.puestas - 0.25, cara(SITIOS.mando), 0.4], [TB.abre + 0.12, VE(1), 0.35], [TB.h3 - 0.05, VE(3), 0.25], [TB.lanza - 0.1, FU, 0.22], [T.pero2, FU2, 0.4], [T.vertical, VE(0.5), 0.45], [T.presion + 0.2, VE(0), 0.4], [T.con, FU, 0.5], [T.vacias + 0.25, OT, 0.4], [T.comenta + 0.25, cara(SITIOS.mando), 0.45], [T.mandaselo, FU, 0.5], [T.contigo - 0.15, V(0, 6, 30), 0.4]];
    return { P, donde: t => { const q = pl(t); return [q.x, q.z]; }, anim: t => {
      const q = pl(t), bar = ch0(t), lz = lanza('balcon', t), ch = S.chorro(t), gol = sube(t, TB.lanza, TB.lanza + 0.1, 0.09, 0.42), aso = Math.max(sube(t, T.nollega - 0.3, T.primer + 0.05, 0.4, 0.5), sube(t, T.llena - 0.35, T.con - 0.2, 0.5, 0.6)), w = mx(peso(t, 17, 2.7) * 0.85, -0.45 + 0.4 * bar, ch);
      const pide = Math.max(sube(t, T.tres + 0.1, T.sin, 0.36, 0.4), sube(t, T.adaptador + 0.05, T.tercero + 0.1, 0.36, 0.4)), no = (sube(t, T.nollega, T.llega + 0.6, 0.2, 0.3) + sube(t, T.arriba - 0.3, T.presion + 0.1, 0.2, 0.3)) * Math.sin(t * 10.5), abajo = Math.max(sube(t, T.hueco + 0.35, T.otra - 0.1, 0.4, 0.45), sube(t, T.vertical + 0.25, T.suelta, 0.36, 0.4)), calor = [[T.piso + 0.05, T.pero + 0.35], [T.distinto + 0.1, T.reduccion + 0.3], [T.enganchan, T.distinto2 + 0.4], [T.fuegos, T.una]].reduce((m, [a, b1]) => Math.max(m, sube(t, a, b1, 0.36, 0.45)), 0), sal = sube(t, T.contigo - 0.15, T.end + 9, 0.4, 1), listo = sube(t, T.las + 0.3, T.agua + 0.02, 0.32, 0.4), apoya = sube(t, T.vacias - 0.1, T.temario, 0.45, 0.45);
      return pon(P, depie(P, q, t, 17, { pies: q.pies, suelo: yP, w, aire: 2.7, resuella: 1.5, dz: -0.04 * gol - 0.04 * calor * (1 + 0.4 * Math.sin(t * 4.2)) + 0.028 * ch * Math.sin(t * 6.1), baja: 0.02 + 0.025 * ch + 0.02 * calor + 0.012 * ch * Math.sin(t * 5.7), dx: q.lat * k, pel: [0.05 + 0.1 * aso, 0.06 * bar, 0], tro: [0.08 + 0.3 * aso + 0.06 * ch - 0.06 * gol - 0.05 * calor + tiembla(t), q.tw - 0.2 * aso + 0.18 * bar + 0.03 * no, 0.05 * aso + 0.04 * ch * Math.sin(t * 3.3)], cab: [0, 0.13 * no, 0], mira,
        R: [[1, mEmp(lz)]], L: [[1, mCue(lz)], [Math.max(aso, apoya), C.agarra(V(-1.935, BALCON.yBar, BALCON.zBar), V(1, 0, 0), 0.8)], [abajo, senala(VE(2.5 + 0.8 * Math.sin(t * 8)))], [calor, C.escudo(0.01 + 0.015 * Math.sin(t * 5))], [listo, avisa(t, 0.15, 2.7)], [pide, avisa(t)], [sal, avisa(t)]] }), t);
    } };
  })();
  const bala = (() => {                                                                    // el segundo: dónde está y por dónde sujeta la manguera
    const b0 = { x: SITIOS.balcon[1][0] + 0.04, z: SITIOS.balcon[1][1] + 0.02, yaw: 80 * GR }, g = (t0, y, dx = 0, d = 0.42) => [t0, d, y * GR, dx, 0], pl = planta(b0, [g(T.arde + 0.45, 71, 0.03), g(T.piezas + 0.1, 82, 0), g(T.primer + 0.2, 70, 0.04), g(T.fina, 82), g(T.gordas + 0.2, 70, 0.03), g(T.racor, 80, 0.02), g(T.tercero, 78, 0.17, 0.45), g(T.una, 68, 0.13), g(T.las - 0.05, 80, 0.15), g(TB.h2 - 0.1, 76, 0.36, 0.6), g(T.pero2 + 0.25, 64, 0.34), g(T.nosuelta - 0.05, 78, 0.36), g(T.con - 0.2, 78, 0.35), g(T.vacias + 0.25, 66, 0.33), g(T.mandaselo + 0.2, 77, 0.36)], { sep: 0.13, ade: 0.12, ab: 0.06 });
    const TI = [T.piso, T.pero + 0.6, T.sin, T.hueco + 0.4, T.otra, T.diametro, T.segundo + 0.3, T.tercero - 0.5, T.dos2, T.las + 0.1, T.agua + 0.12], tir = t => TI.reduce((m, c) => m + sube(t, c, c + 0.34, 0.16, 0.5), 0), sac = t => sube(t, T.nollega - 0.12, T.llega + 0.4, 0.16, 0.25) * Math.sin((t - T.nollega) * 21);      // tirones a la manguera; y la sacude, vacía
    return t => { const q = pl(t), k = sm(TB.h2 - 0.05, TB.h2 + 0.6, t), tq = (1 - k) * tir(t), sa = (1 - k) * sac(t), u = (fw, ri, y) => V(q.x + Math.sin(q.yaw) * fw - Math.cos(q.yaw) * ri, yP + y, q.z + Math.cos(q.yaw) * fw + Math.sin(q.yaw) * ri), ti = 0.02 * on(t, 18, 0.5) * (1 - k) - 0.1 * tq; return { q, tq, sa, R: u(mx(0.26, 0.06, k) + ti, mx(0.25, 0.27, k), 0.99 + 0.05 * tq + 0.02 * sa), L: u(mx(0.47, 0.40, k) + ti, mx(0.2, 0.2, k), mx(1.03, 1.06, k) + 0.08 * tq + 0.045 * sa) }; };
  })();
  const balcon2 = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre_ancho', era: true, semilla: 18, suciedad: 0.6 }), k = alt(P), yo = SITIOS.balcon[1];
    const mira = [[-9, FU], [T.pero + 0.4, V(yo[0] + 0.7, yP, 0.9), 0.4], [T.tres, FU, 0.5], [T.nollega, V(yo[0] + 0.6, yP, 0.9), 0.4], [T.primer, FU, 0.5], [T.otra, VE(yP), 0.5], [T.distinto, FU, 0.5], [T.tercero + 0.3, V(-2.5, yP + 1.2, 0.7), 0.35], [T.dos + 0.05, FU, 0.4], [TB.h3, V(yo[0] + 0.5, yP + 0.6, 0.9), 0.25], [TB.lanza + 0.05, FU, 0.3], [T.manguera, cara(SITIOS.mando), 0.5], [T.llena - 0.1, VE(yP - 2), 0.45], [T.con - 0.2, FU, 0.6], [T.vacias + 0.2, cara(SITIOS.calle), 0.5], [T.mandaselo + 0.2, FU, 0.5], [T.contigo - 0.2, cara(SITIOS.mando), 0.5]];
    return { P, donde: t => { const { q } = bala(t); return [q.x, q.z]; }, anim: t => {
      const { q, R: mR, L: mL, tq, sa } = bala(t), ch = S.chorro(t), bar = ch0(t - 0.12), e = mL.clone().sub(mR).normalize(), n = V(0, -1, 0), ju = sm(TB.h2, TB.h2 + 0.5, t), palm = Math.max(sube(t, T.apagados + 0.22, T.pero2 - 0.02, 0.26, 0.35), sube(t, T.contigo - 0.35, T.end + 9, 0.4, 0.4)), go = 0.05 * Math.abs(Math.sin((t - T.apagados) * 9.5)) * (t < T.manguera ? 1 : 0.8 * sm(T.contigo, T.contigo + 0.1, t)), no = (sube(t, T.nosuelta + 0.35, T.suelta + 0.35, 0.2, 0.3) + sube(t, T.arriba - 0.2, T.presion, 0.2, 0.3) + sube(t, T.comenta, T.comenta + 0.7, 0.2, 0.3)) * Math.sin(t * 8.5), rev = sube(t, T.tercero + 0.42, T.dos + 0.1, 0.34, 0.4), aso = sube(t, T.llena - 0.1, T.con - 0.35, 0.45, 0.5);
      const der = V(-Math.cos(q.yaw), 0, Math.sin(q.yaw));
      return pon(P, depie(P, q, t, 18, { pies: q.pies, suelo: yP, w: mx(mx(peso(t, 18, 2.8), 0.5 * bar, ch), -0.7, 0.6 * tq), dx: q.lat * k, aire: 2.8, resuella: 1.4, dz: 0.03 * ch - 0.035 * tq + 0.026 * ch * Math.sin(t * 6.1 - 0.7), baja: 0.02 + 0.03 * ch + 0.015 * tq, pel: [0.05 + 0.03 * ch + 0.05 * aso, 0.05 * bar, 0], tro: [0.06 + 0.04 * ju + 0.12 * ch - 0.09 * tq + 0.02 * sa + 0.14 * aso + 0.05 * rev + tiembla(t), q.tw - 0.12 - 0.1 * ju - 0.07 * tq + 0.1 * bar - 0.22 * aso + 0.2 * rev + 0.02 * no, 0.05 * ch * Math.sin(t * 3.9)], cab: [0.1 * no, 0, 0], mira,
        R: [[1, (P, s) => { const a = [mR, e, e.clone().multiplyScalar(0.2).addScaledVector(der, -1).addScaledVector(UP, 0.1), n.clone().negate(), [0.35, -0.7, -1], 0.85]; if (Math.max(palm, rev) <= 0) return coge(...a)(P, s); const O = balcon1.P, al = V(-der.z, 0, der.x);
          if (rev > 0) return viaja(a, [O.botella.localToWorld(V(-0.112, 0.05 + 0.025 * Math.sin(t * 7), 0)), UP, al.clone().addScaledVector(der, -0.2), der.clone().negate(), [0.9, -0.25, -0.3], 0.3], rev, V(0, 0.04, -0.05))(P, s);                       // le comprueba la botella al compañero
          const h = O.mesh.localToWorld(O._local('upperarm01.R').add(V(0.03, 0.105 + go * palm, -0.02)));
          return viaja(a, [h, der.clone().negate().addScaledVector(al, 0.1), al.clone().addScaledVector(der, -0.25).addScaledVector(UP, -0.1), V(0, -1, 0).addScaledVector(al, 0.1), [1, 0.25, -0.2], 0.12], palm, V(0, 0.1, -0.14))(P, s); }]],
        L: [[1, coge(mL, e, der.clone().addScaledVector(UP, -0.1), n, [0.8, -0.8, -0.1], 0.85, [0.35, 0])]] }), t);
    } };
  })();

  // ================================================================ cada fotograma: solo se mueve y se pinta quien se ve (o su sombra); de lejos, con el traje ligero
  const TODOS = { mando, bomba, calle, balcon1, balcon2 }, PISO = { balcon1: yP, balcon2: yP }, P = Object.fromEntries(Object.entries(TODOS).map(([n, o]) => [n, o.P]));
  const donde = t => Object.entries(TODOS).map(([n, o]) => [n, ...o.donde(t), PISO[n] ?? 0]);
  const manos = t => { const m = n => { const l = lanza(n, t); return { R: l.en(...EMP), L: l.en(...CUE) }; }, { R: r, L: l } = bala(t); return { calle: m('calle'), balcon: m('balcon'), atras: { R: r, L: l } }; };
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), es = new THREE.Sphere(V(0, 0, 0), 1), ve = (x, y, z, r) => { es.center.set(x, y, z); es.radius = r; return fr.intersectsSphere(es); };
  function set(t, cam) {
    if (cam) { mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mm); }
    for (const [n, x, z, y] of donde(t)) {
      const o = TODOS[n], v = !cam || ve(x, y + 1, z, 1.45) || (!y && ve(x + 0.75, 0.1, z - 0.9, 1.3)); o.P.G.visible = v; if (!v) continue;
      calidad(o.P, cam && Math.hypot(cam.position.x - x, cam.position.y - y - 1, cam.position.z - z) * Math.tan(cam.fov * GR / 2) > 6.2); o.anim(t);                     // más de 6,2 m de medio cuadro = menos de 280 px de alto
    }
  }
  return { G, set, donde, manos, P, dbg: { lanza, C, TODOS, calidad } };
}
