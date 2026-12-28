// EL CONFETI: papelitos y tiras de colores que vuelan de verdad (salen disparados, el aire los frena en seco, y caen dando vueltas y planeando de lado). Tres veces:
//   1 · TB.confeti: un cañonazo desde el suelo (la boca del cañón del compañero 1) que sube por delante de la fachada hasta donde baja el dron; cae y se queda por el suelo, alrededor del 0, hasta TB.cambio.
//   2 · TB.apaga[1] + 0.25: el cañón se dispara otra vez, sin fuerza: cuatro papelitos que suben metro y medio y le caen encima.
//   3 · el golpe del precio (GOLPE): UN disparo por los dos lados de la lona, medido con la toma de verdad: suben por los bordes del cuadro, se abren sobre el cielo y caen por fuera y detrás del peto. Con la oferta quieta no hay ninguno delante de las letras. Se acaba en TB.casa.
//   const c = await makeConfeti(THREE, R, ctx) → { G, set(t, cam) }      función pura de t: cada papel tiene su trayectoria cerrada (posición y giro en cada τ), calculada de su semilla
import { luzDe } from './patio_luz.js';
import { h1, mx, sm, cl } from './sitios.js';
import { toma } from './camara.js';
export async function makeConfeti(THREE, R, { E, S, M, SIT, T, P, KEYS }) {
  const G = new THREE.Group(), TB = S.TB, TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), V3 = a => V(...a); G.name = 'confeti';
  const L = luzDe(THREE, E, { uni: {}, glsl: 'float solCajas(vec3 p) { return 1.0; }' });
  const mat = L.viste(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { clave: 'confeti', fin: `{ vec3 v = normalize(cameraPosition - vMun), r = reflect(-v, nW); outgoingLight += diffuseColor.rgb * max(-dot(nW, uSolD), 0.0) * vec3(0.85, 0.66, 0.42) + vec3(1.5, 1.2, 0.8) * 0.5 * pow(max(dot(r, uSolD), 0.0), 26.0); }` });
  // el papelito (1 × 1, algo combado) y la tira (1 de largo, con su rizo y retorcida)
  const papel = new THREE.PlaneGeometry(1, 1, 4, 1).rotateX(-Math.PI / 2), tira = new THREE.PlaneGeometry(1, 1, 12, 1).rotateX(-Math.PI / 2);
  { const p = papel.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.55 * p.getX(i) ** 2 - 0.05); papel.computeVertexNormals(); const q = tira.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = x * 2.6; q.setXYZ(i, x * 0.86, 0.10 * Math.cos(x * 7.5) + 0.12 + z * 0.10 * Math.sin(a), z * Math.cos(a * 0.6)); } tira.computeVertexNormals(); }
  const COL = [0xf0b21c, 0xf6f1e4, 0x2f7fd0, 0xe2578f, 0x35b8c0, 0xf0b21c, 0xf4d35a, 0x7a57c8].map(c => new THREE.Color(c));
  const PZ = [], suelo = 0.007;
  // y(τ) = lo que sube con el tirón (se frena con el aire) − lo que cae a velocidad límite
  const alt = (p, u) => p.y0 + p.H * (1 - Math.exp(-u / p.f)) - p.v * (u - 0.45 * (1 - Math.exp(-u / 0.45)));
  // ---- 1 · el cañonazo
  const bocaEn = t => { try { const a = M.companeros && M.companeros.ancla && M.companeros.ancla('canon', t); if (a && a.length === 3) return a; } catch (e) { /* sin cañón todavía */ } return [0.90, 1.4, 1.55]; }, boca = bocaEn(TB.confeti);
  const alSuelo = p => { let a = 0.3, b = 30; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; alt(p, m) > suelo ? a = m : b = m; } p.fin = b; PZ.push(p); };      // cuánto tarda en llegar al suelo
  const estorbos = [SIT.ARCON, ...[SIT.CAJAS.novato, SIT.CAJAS.rival].map(c => ({ ...c, ancho: SIT.CAJAS.ancho, fondo: SIT.CAJAS.fondo }))];
  for (let i = 0; i < 620; i++) {
    const h = k => h1(i * 7.13 + k * 31.7), ti = h(0) < 0.24, sube = h(1), H = mx(3.2, 10.6, Math.pow(sube, 0.50)), an = h(2) * TAU, ab = Math.sqrt(h(3)) * (0.35 + 0.19 * H);
    const p = { ti, t0: TB.confeti + 0.05 * h(4), x0: boca[0], y0: boca[1], z0: boca[2], H, f: mx(0.15, 0.30, h(5)), v: ti ? mx(1.05, 1.5, h(6)) : mx(0.85, 1.45, h(6)), dx: mx(1.9 - boca[0], 0.4, h(7) * 0.5) + ab * Math.cos(an) * 1.05, dz: 0.35 + 0.13 * H + ab * Math.sin(an) * 0.62, w: mx(3.5, 9, h(8)) * (h(9) < 0.5 ? -1 : 1), am: mx(0.08, 0.26, h(10)), fa: h(11) * TAU, fr: mx(0.55, 1.05, h(12)), yaw: h(13) * TAU, gi: mx(-2.4, 2.4, h(14)), a: ti ? mx(0.075, 0.125, h(15)) : mx(0.034, 0.055, h(15)), b: ti ? mx(0.010, 0.016, h(16)) : mx(0.022, 0.034, h(16)), c: COL[Math.floor(h(17) * 8)], s: 1 };
    let X = p.x0 + p.dx, Z = p.z0 + p.dz; const Z1 = mx(0.42, 0.75, h(18)), Z2 = mx(3.6, 4.5, h(19)); if (Z < Z1) Z = Z1 + 0.3 * h(20); if (Z > Z2) Z = Z2 - 1.2 * h(20); X = cl(X, -3.2, 3.15 - 0.4 * h(21)); if (Z < 1.45 && X > 2.9) X = 2.9;
    for (const q of estorbos) if (Math.abs(X - q.x) < q.ancho / 2 + 0.06 && Math.abs(Z - q.z) < q.fondo / 2 + 0.06) Z = q.z - q.fondo / 2 - 0.10 - 0.3 * h(22);
    p.dx = X - p.x0; p.dz = Z - p.z0; alSuelo(p);
  }
  // ---- 2 · el segundo cañonazo, flojo: caen alrededor y encima del compañero 1
  { const t2 = TB.apaga[1] + 0.25, b2 = bocaEn(t2), C1 = SIT.COMPAS[1].patio;
    for (let i = 0; i < 28; i++) {
      const h = k => h1(i * 9.37 + k * 23.3 + 400), ti = h(0) < 0.2, X = C1.x + mx(-0.62, 0.62, h(1)), Z = C1.z + mx(0.30, 0.72, h(2));
      alSuelo({ ti, t0: t2 + 0.05 * h(4), x0: b2[0], y0: b2[1], z0: b2[2], H: mx(1.25, 1.95, h(3)), f: mx(0.17, 0.24, h(5)), v: mx(1.05, 1.55, h(6)), dx: X - b2[0], dz: Z - b2[2], w: mx(3.5, 9, h(8)) * (h(9) < 0.5 ? -1 : 1), am: mx(0.05, 0.13, h(10)), fa: h(11) * TAU, fr: mx(0.55, 1.05, h(12)), yaw: h(13) * TAU, gi: mx(-2.4, 2.4, h(14)), a: ti ? mx(0.10, 0.15, h(15)) : mx(0.052, 0.080, h(15)), b: ti ? 0.016 : mx(0.032, 0.048, h(16)), c: COL[Math.floor(h(17) * 8)], s: 1 });
    } }
  // ---- 3 · la fiesta de la oferta, con el encuadre de verdad: enc(kx, ky, z) = el punto del plano z que cae en (kx, ky) del cuadro (−1 … 1, ky hacia arriba); medio(z), medio alto del cuadro a esa distancia
  const LO = SIT.LONA, GOLPE = Math.max(TB.precio + 0.33, T.precio + 0.03), QU = GOLPE + 0.45, FIN = TB.casa, tq = (GOLPE + FIN) / 2, cq = toma(KEYS, tq), dq = new THREE.PerspectiveCamera(cq.fov, 1080 / 1920, 0.1, 100); dq.position.set(...cq.p); dq.lookAt(...cq.f); dq.updateMatrixWorld(true);
  const enc = (kx, ky, z) => { const v = V(kx, ky, 0.5).unproject(dq).sub(dq.position); return v.multiplyScalar((z - dq.position.z) / v.z).add(dq.position); }, medio = z => Math.tan(cq.fov * Math.PI / 360) * (dq.position.z - z);
  for (let i = 0; i < 224; i++) {
    const h = k => h1(i * 5.31 + k * 17.9 + 900), lado = i % 2 ? 1 : -1, g = h(0) < 0.42 ? 'borde' : h(0) < 0.62 ? 'abre' : 'peto', ti = h(2) < 0.22, base = { ti, dos: true, w: mx(4, 10, h(11)) * (h(12) < 0.5 ? -1 : 1), fa: h(14) * TAU, fr: mx(0.6, 1.1, h(15)), yaw: h(16) * TAU, gi: mx(-2.6, 2.6, h(17)), c: COL[Math.floor(h(20) * 8)], s: 1, fin: 1e3, t0: GOLPE + 0.07 * h(6) }; let p;
    if (g === 'peto') {      // desde la azotea, por detrás del peto: se ven contra el cielo y vuelven a caer detrás
      const z = mx(-3.4, -0.9, h(1)), A = enc(lado * mx(0.62, 0.92, h(3)), 0, z), x1 = enc(mx(-0.95, 0.95, h(4)), 0, z).x, hh = medio(z), y0 = SIT.TORRE.alto - 0.35; p = { x0: A.x, y0, z0: z, H: mx(1.6, 4.2, h(7) ** 0.8), f: mx(0.18, 0.30, h(8)), v: mx(1.0, 1.6, h(9)), dx: x1 - A.x, dz: 0.4 * (h(10) - 0.5), am: mx(0.08, 0.20, h(13)), a: hh * (ti ? mx(0.040, 0.055, h(18)) : mx(0.016, 0.026, h(18))), b: hh * (ti ? 0.0050 : mx(0.010, 0.016, h(19))), bajo: y0 + 0.2 };
    } else {                 // por los bordes del cuadro, cerca del dron: grandes. «borde» cae por el mismo borde; «abre» se abre sobre la azotea y sale por arriba
      const z = mx(1.5, 4.9, h(1)), hh = medio(z), hw = hh * 0.5625, ab = g === 'abre', k0 = lado * mx(1.06, 1.22, h(3)), k1 = lado * (ab ? mx(0.25, 0.95, h(4)) : mx(0.955, 1.10, h(4))), O = enc(k0, -1.22, z), D = enc(k1, ab ? mx(1.25, 1.7, h(7)) : mx(-0.25, 1.15, h(7)), z), f = mx(0.16, 0.26, h(8));
      p = { x0: O.x, y0: O.y, z0: z, H: D.y - O.y, f, v: hh * mx(0.55, 0.85, h(9)), dx: D.x - O.x, dz: 0.2 * (h(10) - 0.5), am: hw * mx(0.012, 0.035, h(13)), a: hh * (ti ? mx(0.075, 0.110, h(18)) : mx(0.027, 0.046, h(18))), b: hh * (ti ? 0.0085 : mx(0.017, 0.028, h(19))), bajo: O.y + 0.15, muere: ab ? 3.2 * f : 1e3 };
    }
    PZ.push({ ...base, ...p });
  }
  const esq = [V(LO.x - LO.ancho / 2 + 0.12, LO.y1 - 0.12, LO.z), V(LO.x + LO.ancho / 2 - 0.16, LO.y0 + 0.02, LO.z)], E2 = [V(), V()];      // lo escrito de la lona: [arriba a la izquierda, abajo a la derecha]
  const PA = PZ.filter(p => !p.ti), TI = PZ.filter(p => p.ti), mk = (g, l, m = mat) => { const q = new THREE.InstancedMesh(g, m, l.length); q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.renderOrder = 12; G.add(q); return q; }, mP = mk(papel, PA), mT = mk(tira, TI); PA.forEach((p, i) => mP.setColorAt(i, p.c)); TI.forEach((p, i) => mT.setColorAt(i, p.c));
  const SU = PZ.filter(p => !p.dos), mS = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), SU, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { gl_FragColor = vec4(0.02, 0.018, 0.022, 0.55 * pow(max(0.0, 1.0 - length(vU)), 1.4)); }' })); mS.renderOrder = -4;
  const p3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ex = V(1, 0, 0), ey = V(0, 1, 0), es = V(), m4 = new THREE.Matrix4(), CERO = new THREE.Matrix4().makeScale(0, 0, 0), av = V();
  // las caras que no se tapan: [punto, a qué distancia]
  const caras = (t, cam) => ['novatoCabeza', 'vetCabeza', 'compa_0', 'compa_1', 'compa_2', 'compa_3', 'compa_4'].map(n => { const v = P(n, t); if (!v) return null; v.y -= 0.16; const d = v.clone().sub(cam.position), l = d.length(); return l > 14 ? null : { u: d.divideScalar(l), l }; }).filter(Boolean);
  const pone = (p, t, cam, F) => {                                  // coloca el papel p en p3, q1, es; false si no se ve
    const u = t - p.t0; if (u <= 0 || (p.dos ? t > FIN : t > TB.cambio + 0.3)) return false;
    const w = Math.min(u, p.fin), que = p.fin - w, pl = sm(0, 0.5, que) * sm(0.15, 0.9, w), av2 = 1 - Math.exp(-w / (p.f * 1.5)), os = w * p.fr * TAU + p.fa; let y = alt(p, w), s = sm(0, 0.05, u);
    p3.set(p.x0 + p.dx * av2 + p.am * Math.sin(os) * pl, Math.max(suelo, y) + (p.dos ? 0 : 0.025 * Math.abs(Math.cos(os)) * pl), p.z0 + p.dz * av2 + p.am * 0.6 * Math.cos(os * 0.8 + 1.3) * pl); if (p3.z < 0.36 && !p.dos) p3.z = 0.36;
    if (p.dos) {
      if (u > (p.muere || 1e3) || (u > 0.6 && y < p.bajo)) return false; s *= 1 - sm(FIN - 0.30, FIN - 0.05, t);
      if (p3.z > 0 && t > QU - 0.2) { av.copy(p3).project(cam); const mg = 0.62 * p.a / medio(p.z0), dx = Math.max(E2[0].x - av.x, av.x - E2[1].x) * 0.5625, dy = Math.max(av.y - E2[0].y, E2[1].y - av.y), l = sm(mg - 0.012, mg + 0.004, Math.max(dx, dy)); s *= 1 - (1 - l) * sm(QU - 0.2, QU, t); }      // con la oferta quieta, ninguno delante de lo escrito
      if (s < 0.01) return false;
    }
    // nunca a menos de 1 m del dron, ni delante de una cara
    av.copy(p3).sub(cam.position); const d = av.length(); s *= sm(1.0, 1.16, d); if (que > 0) { av.divideScalar(d); for (const c of F) if (d < c.l - 0.05) { const e = Math.acos(cl(av.dot(c.u), -1, 1)) * c.l; s *= sm(0.17, 0.24, e); } } if (s < 0.01) return false;
    q1.setFromAxisAngle(ey, p.yaw + p.gi * w); q2.setFromAxisAngle(ex, p.fin < 1e2 ? p.w * que : p.w * w); q1.multiply(q2); q2.setFromAxisAngle(ey, p.fa); q1.multiply(q2); es.set(p.a * s, (p.ti ? 0.35 : 0.5) * p.a * s, p.b * s); return true;
  };
  function set(t, cam) {
    const viva = (t > TB.confeti && t < TB.cambio + 0.3) || (t > GOLPE && t < FIN); G.visible = viva; if (!viva) return; esq.forEach((v, i) => E2[i].copy(v).project(cam)); const F = caras(t, cam), n = [];
    for (const [m, l] of [[mP, PA], [mT, TI]]) { l.forEach((p, i) => { m.setMatrixAt(i, pone(p, t, cam, F) ? m4.compose(p3, q1, es) : CERO); }); m.instanceMatrix.needsUpdate = true; }
    SU.forEach((p, i) => { const u = t - p.t0, k = u > 0 && t < TB.cambio + 0.3 ? 1 - sm(0.0, 0.16, p.fin - u) : 0; mS.setMatrixAt(i, k > 0.01 ? m4.compose(p3.set(p.x0 + p.dx * (1 - Math.exp(-Math.min(u, p.fin) / (p.f * 1.5))) + 0.004, 0.0025, p.z0 + p.dz - 0.005), q1.setFromAxisAngle(ey, p.yaw + p.gi * p.fin + p.fa), es.set(p.a * 1.6 * k, 1, (p.b + 0.012) * 1.9 * k)) : CERO); }); mS.instanceMatrix.needsUpdate = true; mS.visible = t < TB.cambio + 0.3;
  }
  return { G, set };
}
