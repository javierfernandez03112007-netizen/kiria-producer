// LA DOTACIÓN de «Faltan tres piezas»: los otros cinco bomberos. Parque 1: el MANDO (casco blanco, su emisora) y el de la BOMBA. Parque 2, con botella y
// máscara: el lancero de la CALLE y los dos del BALCÓN. Esqueleto de cuerpo.js; tiempos, de S.T y S.TB; sitios, de sitios.js. TODO es función pura de t.
//   const D = await makeDotacion(THREE, R, { scene, S, T, G, SIT })
//   D.set(t, cam) · D.donde(t) → [[nombre, x, z, yPiso], …] · D.P = { mando, bomba, calle, balcon1, balcon2 } (personas del kit)
//   D.manos(t) → { calle: { R, L }, balcon: { R, L }, atras: { R, L } } sitios del mundo donde agarra cada mano (THREE.Vector3) · D.pasa → por dónde debe pasar la manguera junto a cada uno
// Las manos de los lanceros van a la empuñadura (derecha) y al cuerpo (izquierda) de makeLanza puesta en S.lanza(n, t): Z = d, Y hacia arriba, sin ladear.
import { cl, mx, sm, pr, e3, eO } from './estado.js';
import { makeCuerpo, gir, on, sube, rumbo } from './cuerpo.js';

const TAU = Math.PI * 2, GR = Math.PI / 180, PUNTA = 0.237;                                // PUNTA: MED.lanza.zPunta de piezas.js
const hs = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
// el peso pasa de un pie al otro a ratos (≈ cada d s, en 0,8 s) y se queda: −1 el derecho … 1 el izquierdo
const peso = (t, s, d = 3.3) => { const u = t / d + hs(3, s) * 5, i = Math.floor(u), v = j => (((j % 2) + 2) % 2 ? 1 : -1) * (0.6 + 0.4 * hs(j, s)), f = (u - i) * d - 0.9 * hs(i, s + 1); return mx(v(i - 1), v(i), sm(0, 0.8, f)) + 0.12 * on(t, s, 0.31); };
// la cabeza no está nunca quieta: fija la vista ≈ 1,6 s y salta un poco en 0,22 s → [baja, gira, ladea]
const vista = (t, s, a = 1) => { const u = t / 1.6 + hs(5, s) * 9, i = Math.floor(u), k = sm(0, 0.22, (u - i) * 1.6 - 0.8 * hs(i, s + 2)), q = (j, c) => hs(j * 3 + c, s + 7) - 0.5; return [0, 1, 2].map(c => a * [0.1, 0.24, 0.07][c] * mx(q(i - 1, c), q(i, c), k) + 0.012 * on(t, s + c, 0.4)); };

export async function makeDotacion(THREE, R, ctx) {
  const { scene, S, T, G: GE, SIT } = ctx, TB = S.TB, { SITIOS, VENTANA, VENTANA2, CONTENEDOR, HUECOS, BALCON, VERTICAL, PALANCA, CAMION } = SIT;
  await R.cargarCuerpos();
  const C = makeCuerpo(THREE, R), { V, UP, n3, sg, alt, UA, LA, pie, paso, cuelga, senala, lleva, pon, brazo } = C, G = new THREE.Group(); G.name = 'dotacion'; scene.add(G);
  const hace = o => { const P = C.bombero(o); G.add(P.G); return P; };

  // ================================================================ brazos
  // por ángulos: el (0 colgando, π/2 horizontal, π arriba), ab (0 delante, π/2 a un lado, < 0 cruza por delante), cod (cuánto dobla el codo), hacia (a dónde dobla)
  const alza = (el, ab, cod, { hacia = [0, 0.3, 1], palma = [0, 0, 1], pu = 0.2, ind = false } = {}) => (P, s) => {
    const g = sg(s), se = Math.sin(el), u = V(g * se * Math.sin(ab), -Math.cos(el), se * Math.cos(ab)), h = V(hacia[0] * g, hacia[1], hacia[2]), v = h.addScaledVector(u, -h.dot(u)).normalize(), f = u.clone().multiplyScalar(Math.cos(cod)).addScaledVector(v, Math.sin(cod));
    P.girar(`clavicle.${s}`, 0, 0, 0.42 * g * sm(1.1, 2.8, el)); P.apuntar(UA(s), u); P.apuntar(LA(s), f); P._mano(s, f, V(palma[0] * g, palma[1], palma[2])); P.puño(s, pu, ind);
  };
  // el puño en un sitio exacto del MUNDO: p (centro del puño), e (eje de lo que agarra), md (dedos), pn (palma); h (codo, en el cuerpo)
  const coge = (p, e, md, pn, h, cierra = 0.86, cla = [0, 0]) => (P, s) => { const q = -P.G.rotation.y, R0 = v => v.clone().applyAxisAngle(UP, q); P.girar(`clavicle.${s}`, 0, -cla[0] * sg(s), cla[1] * sg(s)); P._agarrar(s, P.mesh.worldToLocal(p.clone()), R0(md), R0(pn), V(h[0] * sg(s), h[1], h[2]), R0(e), cierra); };
  // la mano en la cadera, el codo fuera
  const jarra = (P, s) => { const g = sg(s), k = alt(P), Q = P._qCuerpo('root'), c = P._local('spine05'); P.ik(s, c.clone().add(V(0.225 * g * k, 0.05 * k, 0.045 * k).applyQuaternion(Q)), V(g, -0.1, -0.75)); P._mano(s, V(-0.25 * g, -0.45, 0.85), V(-g, -0.1, -0.2)); P.puño(s, 0.35); };

  // ================================================================ de pie: respira, cambia el peso de pie, cabecea. w −1…1 (peso), m (cuánto)
  function depie(P, b, t, s, o = {}) {
    const k = alt(P), w = o.w ?? peso(t, s), c = vista(t, s, o.cabeza ?? 1), re = Math.sin(t * TAU / (o.aire ?? 3.1) + s), dx = 0.036 * k * w + (o.dx || 0), dz = (o.dz || 0) + 0.008 * on(t, s + 3, 0.23), C0 = Math.cos(b.yaw), S0 = Math.sin(b.yaw);
    return { x: b.x + C0 * dx + S0 * dz, z: b.z - S0 * dx + C0 * dz, yaw: b.yaw, y: (0.978 - 0.006 * Math.abs(w)) * k - (o.baja || 0), suelo: o.suelo ?? 0, pel: [0.03 + (o.pel?.[0] || 0), 0.035 * w + (o.pel?.[1] || 0), 0.052 * w + (o.pel?.[2] || 0)],
      tro: [0.05 + 0.012 * re * (o.resuella ?? 1) + (o.tro?.[0] || 0), -0.03 * w + 0.03 * on(t, s + 5, 0.13) + (o.tro?.[1] || 0), -0.072 * w + (o.tro?.[2] || 0)], cab: [c[0] + (o.cab?.[0] || 0), c[1] + (o.cab?.[1] || 0), c[2] + 0.02 * w + (o.cab?.[2] || 0)], pies: o.pies, rods: [], mira: o.mira, L: o.L, R: o.R };
  }
  // girar de verdad: cada giro [t0, dura, yaw, dx, dz] se hace con pasos cortos (abre el pie del lado del giro y el otro le sigue); los hombros van por delante de la cadera
  function planta(b, GI, { sep = 0.15, ade = 0.05, ab = 0.16, alto = 0.055 } = {}) {
    const est = c => ({ L: { ...pie(c, sep, ade, ab), ab: 0.04 }, R: { ...pie(c, -sep, -ade, -ab - 0.06), ab: 0.04 } }), f0 = est(b), E = [], K = []; let c = { ...b };
    for (const [t0, d, yaw, dx = 0, dz = 0] of GI) {
      const D = yaw - c.yaw, n = Math.max(1, Math.ceil(Math.abs(D) / 1.3)), lead = D > 0 ? 'L' : 'R', otro = D > 0 ? 'R' : 'L', a = c; c = { x: b.x + dx, z: b.z + dz, yaw };
      for (let j = 1; j <= n; j++) { const k = j / n, q = est({ x: mx(a.x, c.x, k), z: mx(a.z, c.z, k), yaw: mx(a.yaw, yaw, k) }), h = d / n; E.push([lead, t0 + h * (j - 1), Math.max(0.2, h * 0.56), q[lead]], [otro, t0 + h * (j - 0.48), Math.max(0.2, h * 0.56), q[otro]]); }
      K.push([t0, d, D, c.x - a.x, c.z - a.z]);
    }
    return t => {
      let yaw = b.yaw, x = b.x, z = b.z, tw = 0, lat = 0; for (const [t0, d, D, dx, dz] of K) { const k = sm(t0 + 0.05, t0 + d * 1.04, t); yaw += D * k; x += dx * k; z += dz * k; tw += cl(0.24 * D, -0.45, 0.45) * (sm(t0 - 0.1, t0 + 0.3 * d, t) - sm(t0 + 0.4 * d, t0 + 1.2 * d, t)); }
      const pies = { L: f0.L, R: f0.R }; for (const [s, t0, d, q] of E) { const k = pr(t, t0, d); pies[s] = paso(pies[s], q, k, alto); if (k > 0 && k < 1) lat += -sg(s) * 0.028 * Math.sin(Math.PI * k); }
      return { x, z, yaw, tw, lat, pies };
    };
  }
  const v2 = a => ({ x: a[0], z: a[1] }), H = n => HUECOS[n].p, vh = (n, y = 0.2) => V(H(n)[0], y, H(n)[2]), cara = (p, y = 1.5) => V(p[0], y, p[1]);
  const FU = V(VENTANA.x, VENTANA.y, 0), FU2 = V(VENTANA2.x, VENTANA2.y, 0), CO = V(CONTENEDOR.x, 1.0, CONTENEDOR.z), VE = y => V(VERTICAL.x, y, VERTICAL.z);

  // ================================================================ EL MANDO: señala el piso; se vuelve hacia cada hueco; levanta el brazo y lo baja (¡agua!); puño arriba; alto el agua
  const mando = (() => {
    const P = hace({ parque: 1, cuerpo: 'hombre_ancho', casco: 0xeeede6, semilla: 12, suciedad: 0.3, barba: 0.45, cejas: 0x4a4038 }), k = alt(P), p0 = SITIOS.mando, a = q => rumbo(p0, q), yF = a([VENTANA.x, 0]), yB = a(SITIOS.bomba), yH = [0, 1, 2, 3].map(n => (n ? a([H(n)[0], H(n)[2]]) : 0));
    { // la emisora, en la mano izquierda
      const m = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.62 }), g = new THREE.Group(), pon1 = (q, y, z = 0, x = 0, mat = m) => { const o = new THREE.Mesh(q, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
      pon1(new THREE.CapsuleGeometry(0.0205, 0.082, 4, 12).scale(1.35, 1, 0.86), 0.012); pon1(new THREE.CylinderGeometry(0.0052, 0.0072, 0.15, 10), 0.145, 0, 0.016); pon1(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 12), 0.074, 0, -0.012); pon1(new THREE.BoxGeometry(0.036, 0.03, 0.004), 0.03, 0.018, 0, new THREE.MeshStandardMaterial({ color: 0x33383d, roughness: 0.4 }));
      P.reset(); P.puño('L', 0.86); const r = P.rest['wrist.L'], d0 = r.t.clone().sub(r.h).normalize(), ax = V(0, 0, 0).crossVectors(d0, UP).normalize().negate(), n0 = V(0, 0, 0).crossVectors(ax, d0).normalize(), A = V(0, 0, 0).crossVectors(n0, d0).normalize();       // A: eje del puño, del meñique al índice
      const M4 = new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(A, n0.clone().negate()), A, n0.clone().negate()); g.setRotationFromMatrix(M4); P.pegar(g, 'wrist.L', P._puñoC('L').sub(r.h).addScaledVector(A, 0.02), g.rotation.clone());
    }
    const tq = T.las - 0.42, b = { ...v2(p0), yaw: yF - 0.06 };
    const GI = [[T.primer - 0.32, 0.85, yH[1] + 0.32, 0.02, 0.05], [T.segundo - 0.2, 0.5, yH[2] + 0.2, 0.05, 0.02], [T.tercero - 0.15, 0.6, yH[3] - 0.02, 0.05, 0], [tq, 0.8, yB + 0.3, 0.12, 0.3], [TB.h1 + 0.12, 0.8, yH[3] - 0.18, 0.1, 0.2], [T.apagados + 0.4, 0.5, yB + 0.42, 0.12, 0.3], [T.vertical, 0.6, yH[3] - 0.05, 0.1, 0.2], [T.con - 0.4, 0.8, 0.12, 0.1, 0.2], [T.mandaselo + 0.05, 1.1, yF - 0.06, 0, 0.05]], pl = planta(b, GI);
    const mira = [[-9, FU], [T.arde + 0.42, vh(1, 1), 0.3], [T.pero - 0.1, FU, 0.35], [T.pero + 0.55, vh(2, 0), 0.4], [T.faltan, vh(1, 0.8), 0.4], [T.sin - 0.2, vh(3, 0.4), 0.4], [T.nollega - 0.1, FU, 0.4], [T.primer - 0.4, vh(1, 0.4), 0.45], [T.otra, FU2, 0.5], [T.distinto, vh(1, 0.4), 0.45], [T.segundo - 0.25, vh(2, 0.4), 0.4], [T.tercero - 0.2, vh(3, 0.4), 0.4], [T.dos, FU, 0.4], [T.entra, vh(3, 0.4), 0.4], [tq - 0.1, cara(SITIOS.bomba), 0.4], [TB.h1, vh(1, 0.2), 0.2], [TB.h2, vh(2, 0.2), 0.2], [TB.h3, vh(3, 0.2), 0.2], [TB.lanza - 0.05, FU, 0.3], [T.apagados + 0.38, cara(SITIOS.bomba), 0.3], [T.vertical + 0.02, vh(3, 0.4), 0.4], [T.con - 0.45, V(CAMION.x, 1.5, CAMION.z), 0.45], [T.comenta, cara(SITIOS.bomba), 0.6], [T.elite, V(CAMION.x, 1.5, CAMION.z), 0.6], [T.mandaselo, FU, 0.6], [T.contigo + 0.1, vh(3, 0.4), 0.5], [T.end - 0.7, FU, 0.4]];
    const tS = T.las - 0.3, tG = TB.abre - 0.2, tP = T.apagados - 0.16, tX = T.manguera;
    const radio = lleva(Q => Q._local('head').add(V(0.045 * k, 0.006 * k, 0.155 * k).applyQuaternion(Q._qCuerpo('head'))).add(V(0.03 * k, -0.045 * k, 0)), V(-0.92, 0.12, -0.28), V(0.15, 0.1, -1), V(0.75, -1, 0.1), 0.86);
    return { P, donde: t => { const q = pl(t); return [q.x, q.z]; }, anim: t => {
      const q = pl(t), sen = Math.max(1 - sm(T.pero - 0.05, T.pero + 0.42, t), sube(t, T.end - 0.75, T.end + 9, 0.4, 0.4)), rad = Math.max(sube(t, T.pero + 0.5, T.primer - 0.25, 0.45, 0.4), sube(t, T.con + 0.2, T.elite + 0.8, 0.45, 0.5));
      const arr = sube(t, tS, tG, 0.42, 0.001) * +(t < tG + 0.001), baj = pr(t, tG, 0.19), sue = sm(tG + 0.42, tG + 0.95, t), sN = t >= tG ? 1 - sue : 0, reb = t > tG + 0.19 ? Math.exp(-(t - tG - 0.19) * 9) * Math.sin((t - tG - 0.19) * 26) : 0;
      const pu = sube(t, tP, T.apagados + 0.42, 0.2, 0.3), bom = Math.sin((t - tP) * TAU * 1.9), cz = sube(t, tX - 0.42, T.vertical + 0.12, 0.2, 0.45), ab = e3(pr(t, tX - 0.12, 0.26));
      const elS = t < tG ? mx(0.5, 2.8, sm(tS, tS + 0.42, t)) : mx(2.8, 0.95, baj * baj) - 0.16 * reb, wS = t < tG ? sm(tS, tS + 0.2, t) : sN;
      const gesto = Math.max(wS * sm(1, 2.6, elS), pu);
      return pon(P, depie(P, q, t, 12, { pies: q.pies, mira, dx: q.lat * k, w: peso(t, 12) * (1 - 0.7 * gesto), baja: 0.02 * Math.abs(reb) + 0.015 * cz, pel: [0.02 * baj * sN, 0, 0], tro: [0.10 * baj * sN + 0.03 * reb * sN - 0.05 * pu - 0.05 * wS * (1 - baj) + 0.03 * rad, q.tw + 0.16 * sen + 0.1 * pu, 0.03 * sen], cab: [-0.03 * rad, 0, 0.05 * rad],
        R: [[1, cuelga(0.04 * on(t, 3, 0.2), 0.2, 0.34 + 0.05 * on(t, 4, 0.17))], [sube(t, T.primer + 0.6, tS - 0.2, 0.5, 0.4), jarra], [sen, senala(FU.clone().add(V(0.15 * on(t, 1, 0.8), 0.25 * on(t, 2, 1.1), 0)))], [wS, alza(elS, mx(0.55, 0.12, baj * baj), 0.1 + 0.1 * (1 - baj), { pu: 0.12, palma: [-0.5, -0.4, 1] })], [pu, alza(2.62 + 0.14 * bom, 0.75, 0.55 - 0.16 * bom, { hacia: [-0.5, 1, 0.2], pu: 1, palma: [-0.6, 0, 1] })], [cz, alza(mx(1.42, 1.6, ab), mx(-0.42, 1.38, ab), mx(0.95, 0.1, ab), { hacia: [-0.5, 0.75, 0.2], pu: 0.1, palma: [-0.2, -1, 0.35] })]],
        L: [[1, cuelga(0.03 * on(t, 5, 0.2), 0.18, 0.4)], [rad, radio], [cz, alza(mx(1.26, 1.52, ab), mx(-0.5, 1.38, ab), mx(0.8, 0.1, ab), { hacia: [-0.5, 0.75, 0.2], pu: 0.8, palma: [-0.2, -1, 0.35] })]] }), t);
    } };
  })();

  // ================================================================ EL DE LA BOMBA: la derecha en el maneral; mira al mando; lo gira un cuarto de vuelta con todo el cuerpo; manómetros; lo cierra
  const bomba = (() => {
    const P = hace({ parque: 1, cuerpo: 'hombre', semilla: 14, suciedad: 0.5, barba: 0.2 }), k = alt(P), b = { x: SITIOS.bomba[0] - 0.04, z: SITIOS.bomba[1], yaw: -Math.PI / 2 - 0.12 }, man = V(CAMION.caja[1], 1.62, PALANCA.p[2] + 0.25), jefe = cara(SITIOS.mando), pal = V(...PALANCA.p);
    const pies = { L: { ...pie(b, 0.17, 0.14, 0.2), ab: 0.05 }, R: { ...pie(b, -0.15, -0.12, -0.35), ab: 0.05 } };
    const mira = [[-9, jefe], [T.pero + 0.3, V(-2.2, 0, 22.3), 0.4], [T.faltan - 0.1, jefe, 0.45], [T.piezas, V(-0.5, 0.2, 21.9), 0.45], [T.sin + 0.5, jefe, 0.4], [T.primer, V(0.1, 0.4, 21.4), 0.5], [T.segundo, man, 0.5], [T.las - 0.6, jefe, 0.45], [TB.abre - 0.02, pal, 0.2], [TB.abre + 0.42, man, 0.25], [TB.lanza + 0.1, FU, 0.4], [T.pero2 - 0.15, jefe, 0.35], [TB.cierra - 0.12, pal, 0.2], [TB.cierra + 0.55, man, 0.35], [T.llena, jefe, 0.5], [T.con, man, 0.5], [T.elite, FU, 0.6], [T.contigo - 0.2, jefe, 0.5]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const a = S.bomba(t), g = GE.palanca(t), mv = Math.max(sube(t, TB.abre - 0.16, TB.abre + 0.34, 0.12, 0.45), sube(t, TB.cierra - 0.2, TB.cierra + 0.34, 0.12, 0.45)), al = sm(0, 1, a), hombro = sube(t, T.nollega - 0.5, T.primer, 0.35, 0.5), espera = sube(t, -9, TB.abre - 0.2, 0.1, 0.3), w = mx(peso(t, 14, 3.7), 0.4 - 1.1 * al, Math.max(mv, 0.5 * al));
      const c = Math.cos(g.a * 0.62), s0 = Math.sin(g.a * 0.62), p = V(...g.p), md = V(0, 0.12, 1).applyAxisAngle(V(1, 0, 0), -g.a * 0.62), pn = V(0, -c, 0.25 + s0 * 0.75);
      return pon(P, depie(P, b, t, 14, { pies, w, dz: 0.05 * mv + 0.05 * al, baja: 0.035 * mv + 0.03 * al, pel: [0.05 * mv + 0.05 * al, 0.08 * al, 0], tro: [0.06 + 0.12 * mv + 0.17 * al, -0.3 * espera * (1 - al) + 0.3 * al + 0.1 * mv, 0.05 * al], mira,
        R: [[1, coge(p, V(...g.e), md, pn, [0.9, -0.35, -0.5], 0.88, [0.25, 0])]],
        L: [[1, cuelga(0.05 + 0.03 * on(t, 7, 0.2), 0.17, 0.42)], [hombro, C.duda], [Math.max(mv, al) * 0.9, lleva(Q => Q.mesh.worldToLocal(V(CAMION.caja[1] + 0.07, 1.2, b.z + 0.36)), V(-0.1, 0.55, 1), V(0, 0, 1), V(0.8, -0.9, -0.2), 0.12)]] }), t);
    } };
  })();

  // ================================================================ las lanzas: ejes de makeLanza puesta en S.lanza(n, t)
  const lanza = (n, t) => { const { p, d } = S.lanza(n, t), Z = V(...d), X = V(Z.z, 0, -Z.x).normalize(), Y = Z.clone().cross(X), O = V(...p).addScaledVector(Z, -PUNTA); return { X, Y, Z, O, en: (x, y, z) => O.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z) }; };
  const EMP = [0, -0.078, -0.037], CUE = [0, -0.004, 0.107];                                // la empuñadura (centro del puño) y el cuerpo, por delante de la palanca
  const mEmp = l => coge(l.en(...EMP), l.Y.clone().multiplyScalar(-0.961).addScaledVector(l.Z, -0.277), l.Z, l.X, [0.55, -0.55, -0.85], 0.9, [0.15, 0]);      // la derecha: palma a la izquierda, dedos hacia delante
  const mCue = l => coge(l.en(...CUE), l.Z, l.X.clone().negate().addScaledVector(l.Y, 0.15), l.Y.clone().addScaledVector(l.X, -0.2), [0.7, -0.9, -0.1], 0.84, [0.35, 0]);       // la izquierda: por debajo, palma arriba

  // ================================================================ EL LANCERO DE LA CALLE: bien plantado, el pie izquierdo delante; sin agua mira su manguera y pide; aguanta el retroceso; barre; al cortar, afloja
  const calle = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre', era: true, semilla: 16, suciedad: 0.65 }), k = alt(P), L0 = lanza('calle', -9), yd = Math.atan2(L0.Z.x, L0.Z.z), g0 = L0.en(...EMP), f = V(Math.sin(yd), 0, Math.cos(yd)), l = V(Math.cos(yd), 0, -Math.sin(yd));
    const c = g0.clone().addScaledVector(f, -0.27).addScaledVector(l, 0.23), b = { x: c.x, z: c.z, yaw: yd }, bc = { ...b, yaw: yd - 0.42 };
    const pies = { L: { ...pie(b, 0.08, 0.33, 0.02), ab: 0.06 }, R: { ...pie(b, -0.13, -0.3, -0.85), ab: 0.06 } }, suelo = V(3.9, 0, 10.8), camion = V(CAMION.x + 1, 1.5, CAMION.z - 2);
    const mira = [[-9, CO], [T.pero + 0.1, suelo, 0.4], [T.manguera ? 2.6 : 2.6, CO, 0.4], [T.faltan - 0.1, camion, 0.45], [T.sin + 0.1, CO, 0.4], [T.nollega, suelo, 0.4], [T.primer, CO, 0.5], [T.las - 0.3, camion, 0.5], [TB.h1 + 0.1, suelo, 0.25], [TB.lanza - 0.12, CO, 0.22], [T.apagados + 0.25, FU, 0.4], [T.pero2, CO, 0.4], [T.manguera, suelo, 0.45], [T.nosuelta, vh(3, 0.4), 0.45], [T.con, CO, 0.5], [T.comenta, FU, 0.5], [T.elite + 0.5, CO, 0.6], [T.temario, FU2, 0.6], [T.euros, CO, 0.6], [T.mandaselo + 0.3, camion, 0.5], [T.contigo + 0.4, FU, 0.5]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const lz = lanza('calle', t), ch = S.chorro(t), gol = sube(t, TB.lanza, TB.lanza + 0.1, 0.09, 0.42), af = sm(TB.corta + 0.2, TB.corta + 0.9, t), pide = sube(t, T.faltan - 0.05, T.sin - 0.1, 0.4, 0.4), ten = Math.max(ch, 0.35 * sube(t, TB.h1, TB.lanza, 0.3, 0.1)), w = mx(peso(t, 16, 3.9) * 0.45, -0.5, ten);
      const q = depie(P, bc, t, 16, { pies, w, aire: 2.6, resuella: 1.5, dz: -0.035 * gol - 0.02 * ch, baja: 0.055 + 0.03 * ch + 0.02 * gol - 0.03 * af, pel: [0.05 + 0.03 * ch, 0.1, 0], tro: [0.10 + 0.11 * ch - 0.07 * gol - 0.05 * af, 0.02 + 0.1 * Math.sin((t - TB.lanza) * 3.1) * ch, 0], cab: [0.02, 0, 0], mira,
        R: [[1, mEmp(lz)]], L: [[1, mCue(lz)], [pide, alza(2.55 + 0.16 * Math.sin((t - T.faltan) * 9), 0.85, 0.35, { hacia: [-0.4, 1, 0.1], pu: 0.08 })]] });
      return pon(P, q, t);
    } };
  })();

  // ================================================================ EL BALCÓN. El primero, la lanza por encima de la barandilla; el segundo, detrás: la manguera en la cadera y el hombro contra su botella
  const yP = BALCON.y;
  const balcon1 = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre', era: true, semilla: 17, suciedad: 0.7 }), k = alt(P), b = { x: SITIOS.balcon[0][0] + 0.08, z: SITIOS.balcon[0][1] + 0.16, yaw: 62 * GR };
    const pies = { L: { ...pie(b, 0.14, 0.1, 0.25), ab: 0.05 }, R: { ...pie(b, -0.14, -0.16, -0.3), ab: 0.05 } };
    const mira = [[-9, FU], [T.pero, VE(3), 0.4], [T.faltan, FU, 0.4], [T.nollega - 0.25, VE(0.5), 0.35], [T.primer + 0.2, FU, 0.45], [T.gordas, VE(2), 0.5], [T.adaptador, FU, 0.5], [T.dos, VE(1), 0.5], [T.entra, FU, 0.5], [TB.h3 - 0.05, VE(3), 0.25], [TB.lanza - 0.1, FU, 0.22], [T.pero2, FU2, 0.4], [T.vertical, VE(0.5), 0.45], [T.presion + 0.2, VE(0), 0.4], [T.con, FU, 0.5], [T.elite, cara(SITIOS.mando), 0.6], [T.mandaselo, FU, 0.5]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const lz = lanza('balcon', t), ch = S.chorro(t), gol = sube(t, TB.lanza, TB.lanza + 0.1, 0.09, 0.42), aso = Math.max(sube(t, T.nollega - 0.3, T.primer + 0.15, 0.4, 0.5), sube(t, T.llena - 0.35, T.con - 0.2, 0.5, 0.6)), w = mx(peso(t, 17, 3.5) * 0.6, -0.6, ch);
      return pon(P, depie(P, b, t, 17, { pies, suelo: yP, w, aire: 2.7, resuella: 1.5, dz: 0.03 * aso - 0.03 * gol, baja: 0.02 + 0.02 * ch, pel: [0.05 + 0.1 * aso, 0, 0], tro: [0.08 + 0.26 * aso + 0.06 * ch - 0.06 * gol, 0, 0], mira,
        R: [[1, mEmp(lz)]], L: [[1, mCue(lz)]] }), t);
    } };
  })();
  const balcon2 = (() => {
    const P = hace({ parque: 2, cuerpo: 'hombre_ancho', era: true, semilla: 18, suciedad: 0.6 }), k = alt(P), b = { x: SITIOS.balcon[1][0], z: SITIOS.balcon[1][1], yaw: 80 * GR };
    const pies = { L: { ...pie(b, 0.13, 0.12, 0.15), ab: 0.05 }, R: { ...pie(b, -0.14, -0.14, -0.4), ab: 0.05 } }, mira = [[-9, FU], [T.pero + 0.4, V(b.x + 0.6, yP, 0.6), 0.4], [T.tres, FU, 0.5], [T.nollega, V(b.x + 0.5, yP, 0.7), 0.4], [T.primer, FU, 0.5], [TB.lanza - 0.2, FU, 0.3], [T.manguera, cara(SITIOS.mando), 0.5], [T.llena, V(b.x + 0.6, yP, 0.6), 0.5], [T.con, FU, 0.6]];
    return { P, donde: () => [b.x, b.z], anim: t => {
      const ch = S.chorro(t), m = V(b.x + 0.38, yP + 1.0, b.z + 0.24), e = n3(1, 0.12, 0.05);
      return pon(P, depie(P, b, t, 18, { pies, suelo: yP, w: peso(t, 18, 3.6) * (1 - ch), aire: 2.8, resuella: 1.4, baja: 0.02 + 0.03 * ch, pel: [0.05, 0, 0], tro: [0.06 + 0.16 * ch, -0.1, 0], mira,
        R: [[1, C.agarra(m, e)]], L: [[1, C.agarra(m.clone().add(V(0.3, 0.04, 0.0)), e)]] }), t);
    } };
  })();

  // ================================================================ cada fotograma: solo se mueve y se pinta quien se ve (o su sombra)
  const TODOS = { mando, bomba, calle, balcon1, balcon2 }, PISO = { balcon1: yP, balcon2: yP }, P = Object.fromEntries(Object.entries(TODOS).map(([n, o]) => [n, o.P]));
  const donde = t => Object.entries(TODOS).map(([n, o]) => [n, ...o.donde(t), PISO[n] ?? 0]);
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), es = new THREE.Sphere(V(0, 0, 0), 1), ve = (x, y, z, r) => { es.center.set(x, y, z); es.radius = r; return fr.intersectsSphere(es); };
  function set(t, cam) {
    if (cam) { mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mm); }
    for (const [n, x, z, y] of donde(t)) { const o = TODOS[n], v = !cam || ve(x, y + 1, z, 1.45) || (!y && ve(x + 0.75, 0.1, z - 0.9, 1.3)); o.P.G.visible = v; if (v) o.anim(t); }
  }
  return { G, set, donde, P, dbg: { lanza, C, TODOS } };
}
