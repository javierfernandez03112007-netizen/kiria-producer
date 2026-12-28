// EL CONFETI: papelitos y tiras de colores que vuelan de verdad (salen disparados, el aire los frena en seco, y caen dando vueltas y planeando de lado). Dos veces:
//   1 · TB.confeti: un cañonazo desde el suelo (la boca del cañón del compañero 1) que sube por delante de la fachada hasta donde baja el dron; cae y se queda por el suelo, alrededor del 0, hasta TB.cambio.
//   2 · TB.precio: dos disparos por los lados de la lona de la oferta: los de los lados, grandes; delante de las letras, pocos y pequeños. Se acaba antes de T.end.
//   const c = await makeConfeti(THREE, R, ctx) → { G, set(t, cam) }      función pura de t: cada papel tiene su trayectoria cerrada (posición y giro en cada τ), calculada de su semilla
import { luzDe } from './patio_luz.js';
import { h1, mx, sm, cl } from './sitios.js';
export async function makeConfeti(THREE, R, { E, S, M, SIT, T, P }) {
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
  let boca = null; try { const a = M.companeros && M.companeros.ancla && M.companeros.ancla('canon', TB.confeti); boca = a && a.length === 3 ? a : null; } catch (e) { /* sin cañón todavía */ } boca ||= [-0.55, 1.4, 1.9];
  const estorbos = [SIT.ARCON, ...[SIT.CAJAS.novato, SIT.CAJAS.rival].map(c => ({ ...c, ancho: SIT.CAJAS.ancho, fondo: SIT.CAJAS.fondo }))];
  for (let i = 0; i < 620; i++) {
    const h = k => h1(i * 7.13 + k * 31.7), ti = h(0) < 0.24, sube = h(1), H = mx(3.2, 10.6, Math.pow(sube, 0.50)), an = h(2) * TAU, ab = Math.sqrt(h(3)) * (0.35 + 0.19 * H);
    const p = { ti, t0: TB.confeti + 0.05 * h(4), x0: boca[0], y0: boca[1], z0: boca[2], H, f: mx(0.15, 0.30, h(5)), v: ti ? mx(1.05, 1.5, h(6)) : mx(0.85, 1.45, h(6)), dx: mx(1.9 - boca[0], 0.4, h(7) * 0.5) + ab * Math.cos(an) * 1.05, dz: 0.35 + 0.13 * H + ab * Math.sin(an) * 0.62, w: mx(3.5, 9, h(8)) * (h(9) < 0.5 ? -1 : 1), am: mx(0.08, 0.26, h(10)), fa: h(11) * TAU, fr: mx(0.55, 1.05, h(12)), yaw: h(13) * TAU, gi: mx(-2.4, 2.4, h(14)), a: ti ? mx(0.075, 0.125, h(15)) : mx(0.034, 0.055, h(15)), b: ti ? mx(0.010, 0.016, h(16)) : mx(0.022, 0.034, h(16)), c: COL[Math.floor(h(17) * 8)], s: 1 };
    let X = p.x0 + p.dx, Z = p.z0 + p.dz; const Z1 = mx(0.42, 0.75, h(18)), Z2 = mx(3.6, 4.5, h(19)); if (Z < Z1) Z = Z1 + 0.3 * h(20); if (Z > Z2) Z = Z2 - 1.2 * h(20); X = cl(X, -3.2, 3.15 - 0.4 * h(21)); if (Z < 1.45 && X > 2.9) X = 2.9;
    for (const q of estorbos) if (Math.abs(X - q.x) < q.ancho / 2 + 0.06 && Math.abs(Z - q.z) < q.fondo / 2 + 0.06) Z = q.z - q.fondo / 2 - 0.10 - 0.3 * h(22);
    p.dx = X - p.x0; p.dz = Z - p.z0; let a = 0.6, b = 30; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; alt(p, m) > suelo ? a = m : b = m; } p.fin = b; PZ.push(p);
  }
  // ---- 2 · la fiesta de la lona: referida a la toma quieta del dron (x −2,4, y 13,27, z 6,7, fov 50): k = −1 … 1, el ancho del cuadro
  for (let i = 0; i < 330; i++) {
    const h = k => h1(i * 5.31 + k * 17.9 + 900), lado = i % 2 ? 1 : -1, medio = h(0) < 0.15, z = medio ? mx(0.75, 1.6, h(1)) : mx(0.8, 4.3, h(1) ** 1.3), hh = 0.466 * (6.7 - z), hw = hh * 0.5625, ti = !medio && h(2) < 0.26, k0 = lado * mx(1.10, 1.35, h(3)), k1 = medio ? mx(-0.6, 0.6, h(4)) : lado * mx(0.66, 1.12, h(4)), y0 = 13.27 - hh * 1.35;
    PZ.push({ ti, dos: true, t0: TB.precio + (h(5) < 0.55 ? 0 : 0.42) + 0.10 * h(6), x0: -2.4 - 0.45 * (6.7 - z) / 6.48 + k0 * hw, y0, z0: z, H: hh * mx(1.5, 2.75, h(7)), f: mx(0.16, 0.28, h(8)), v: mx(1.0, 1.7, h(9)), dx: (k1 - k0) * hw, dz: 0.25 * (h(10) - 0.5), w: mx(4, 10, h(11)) * (h(12) < 0.5 ? -1 : 1), am: mx(0.05, 0.16, h(13)) * (medio ? 0.6 : 1), fa: h(14) * TAU, fr: mx(0.6, 1.1, h(15)), yaw: h(16) * TAU, gi: mx(-2.6, 2.6, h(17)), a: medio ? mx(0.020, 0.026, h(18)) : ti ? mx(0.07, 0.115, h(18)) : mx(0.032, 0.050, h(18)), b: medio ? 0.016 : ti ? 0.013 : mx(0.020, 0.032, h(19)), c: COL[Math.floor(h(20) * 8)], s: 1, fin: 1e3 });
  }
  const PA = PZ.filter(p => !p.ti), TI = PZ.filter(p => p.ti), mk = (g, l, m = mat) => { const q = new THREE.InstancedMesh(g, m, l.length); q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.renderOrder = 12; G.add(q); return q; }, mP = mk(papel, PA), mT = mk(tira, TI); PA.forEach((p, i) => mP.setColorAt(i, p.c)); TI.forEach((p, i) => mT.setColorAt(i, p.c));
  const SU = PZ.filter(p => !p.dos), mS = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), SU, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { gl_FragColor = vec4(0.02, 0.018, 0.022, 0.55 * pow(max(0.0, 1.0 - length(vU)), 1.4)); }' })); mS.renderOrder = -4;
  const p3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ex = V(1, 0, 0), ey = V(0, 1, 0), es = V(), m4 = new THREE.Matrix4(), CERO = new THREE.Matrix4().makeScale(0, 0, 0), av = V();
  // las caras que no se tapan: [punto, a qué distancia]
  const caras = (t, cam) => ['novatoCabeza', 'vetCabeza', 'compa_0', 'compa_1', 'compa_2', 'compa_3', 'compa_4'].map(n => { const v = P(n, t); if (!v) return null; v.y -= 0.16; const d = v.clone().sub(cam.position), l = d.length(); return l > 14 ? null : { u: d.divideScalar(l), l }; }).filter(Boolean);
  const pone = (p, t, cam, F) => {                                  // coloca el papel p en p3, q1, es; false si no se ve
    const u = t - p.t0; if (u <= 0 || (p.dos ? t > T.end - 0.45 : t > TB.cambio + 0.3)) return false;
    const w = Math.min(u, p.fin), que = p.fin - w, pl = sm(0, 0.5, que) * sm(0.15, 0.9, w), av2 = 1 - Math.exp(-w / (p.f * 1.5)), os = w * p.fr * TAU + p.fa; let y = alt(p, w), s = sm(0, 0.05, u);
    p3.set(p.x0 + p.dx * av2 + p.am * Math.sin(os) * pl, Math.max(suelo, y) + (p.dos ? 0 : 0.025 * Math.abs(Math.cos(os)) * pl), p.z0 + p.dz * av2 + p.am * 0.6 * Math.cos(os * 0.8 + 1.3) * pl); if (p3.z < 0.36) p3.z = 0.36;
    if (p.dos) { s *= sm(p.y0 - 0.9, p.y0 - 0.4, y + (u < 0.6 ? 9 : 0)) * (1 - sm(T.end - 0.9, T.end - 0.5, t)); if (s < 0.01) return false; }
    // nunca a menos de 1 m del dron, ni delante de una cara
    av.copy(p3).sub(cam.position); const d = av.length(); s *= sm(1.0, 1.16, d); if (que > 0) { av.divideScalar(d); for (const c of F) if (d < c.l - 0.05) { const e = Math.acos(cl(av.dot(c.u), -1, 1)) * c.l; s *= sm(0.17, 0.24, e); } } if (s < 0.01) return false;
    q1.setFromAxisAngle(ey, p.yaw + p.gi * w); q2.setFromAxisAngle(ex, p.fin < 1e2 ? p.w * que : p.w * w); q1.multiply(q2); q2.setFromAxisAngle(ey, p.fa); q1.multiply(q2); es.set(p.a * s, (p.ti ? 0.35 : 0.5) * p.a * s, p.b * s); return true;
  };
  function set(t, cam) {
    const viva = (t > TB.confeti && t < TB.cambio + 0.3) || (t > TB.precio - 0.05 && t < T.end - 0.4); G.visible = viva; if (!viva) return; const F = caras(t, cam), n = [];
    for (const [m, l] of [[mP, PA], [mT, TI]]) { l.forEach((p, i) => { m.setMatrixAt(i, pone(p, t, cam, F) ? m4.compose(p3, q1, es) : CERO); }); m.instanceMatrix.needsUpdate = true; }
    SU.forEach((p, i) => { const u = t - p.t0, k = u > 0 && t < TB.cambio + 0.3 ? 1 - sm(0.0, 0.16, p.fin - u) : 0; mS.setMatrixAt(i, k > 0.01 ? m4.compose(p3.set(p.x0 + p.dx * (1 - Math.exp(-Math.min(u, p.fin) / (p.f * 1.5))) + 0.004, 0.0025, p.z0 + p.dz - 0.005), q1.setFromAxisAngle(ey, p.yaw + p.gi * p.fin + p.fa), es.set(p.a * 1.6 * k, 1, (p.b + 0.012) * 1.9 * k)) : CERO); }); mS.instanceMatrix.needsUpdate = true; mS.visible = t < TB.cambio + 0.3;
  }
  return { G, set };
}
