// LAS GUIRNALDAS QUE REVIENTAN: 24 balcones con sus NB bombillas de verbena y la que cruza la placita. Contrato en PLAN_ESCENA.md. Todo sale de S.volt, S.estallidos / S.edadE, S.cruza y del cuento de la casa A.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cl, mx, sm, h1, h2, bombilla, NB, CASA, A, B, CRUZA, xCol, yPiso, TAPIA, NOVATO } from './sitios.js';
import { makeTrazos, makeLaminas, vuelo, donde, pintaChispa, calor } from './bombillas_chispas.js';
const RB = 0.030, CU = 0.080;                                                                     // radio del vidrio · del centro de la bombilla al cable
const ZB = CASA.z + CASA.balcon.vuelo, YR = CASA.balcon.baranda;                                   // la barandilla: su plano y lo alto del pasamanos

export async function makeBombillas(THREE, R, { scene, E, renderer, S, T, cam }) {
  const G = new THREE.Group(); G.name = 'bombillas'; const V = (...a) => new THREE.Vector3(...a);
  // ---------------------------------------------------------------- dónde está cada una
  const L = []; for (const casa of [A, B]) for (let c = 0; c < 3; c++) for (let f = 1; f <= CASA.n; f++) for (let i = 0; i < NB; i++) L.push({ casa: casa.id, c, f, i, p: bombilla(casa, c, f, i), e: casa === A ? S.estallidos.find(q => q.c === c && q.f === f && q.i === i) : null });
  const NBAL = L.length, enCruza = u => CRUZA.de.map((v, k) => mx(v, CRUZA.a[k], u) - (k === 1 ? CRUZA.comba * 4 * u * (1 - u) : 0));
  for (let i = 0; i < CRUZA.n; i++) { const q = enCruza((i + 0.5) / CRUZA.n); L.push({ casa: 'X', c: 0, f: 0, i, p: [q[0], q[1] - CU, q[2]], e: null }); }
  const N = L.length;

  // ---------------------------------------------------------------- cables (dos hilos retorcidos en uno) y sus bridas a la barandilla
  const negro = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.55 }); const TU = [];
  const tubo = (ps, r, n, l = 5) => TU.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps.map(p => V(...p))), n, r, l, false));
  for (const casa of [A, B]) for (let c = 0; c < 3; c++) for (let f = 1; f <= CASA.n; f++) {
    const x0 = bombilla(casa, c, f, 0)[0], x1 = bombilla(casa, c, f, NB - 1)[0], y0 = yPiso(f) + YR - 0.15 + CU, z = ZB + 0.10; for (const o of [0, 1]) { const ps = []; for (let j = 0; j <= 16; j++) { const w = j / 16; ps.push([mx(x0, x1, (o + w) / 2), y0 - 0.20 * Math.sin(Math.PI * w), z]); } tubo(ps, 0.0052, 18, 4); }
    for (const x of [x0, (x0 + x1) / 2, x1]) tubo([[x, y0 - 0.002, z], [x + 0.004, y0 + 0.035, z - 0.035], [x, YR + yPiso(f) + 0.012, ZB + 0.004], [x, YR + yPiso(f) + 0.010, ZB - 0.055]], 0.0045, 6, 4);
  }
  { const ps = []; for (let j = 0; j <= 40; j++) ps.push(enCruza(j / 40)); tubo([[4.46, yPiso(2) + YR, ZB - 0.02], ...ps, [-4.46, yPiso(2) + YR, ZB - 0.02]], 0.0062, 90, 5); }
  const CAB = new THREE.Mesh(mergeGeometries(TU), negro); CAB.name = 'guirnaldas_cable'; G.add(CAB);

  // ---------------------------------------------------------------- casquillos: portalámparas de goma negra con su faldón y su rosca
  const cil = (r0, r1, y0, y1) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 12, 1); g.translate(0, (y0 + y1) / 2, 0); return g; };
  const gc = mergeGeometries([cil(0.0215, 0.0195, 0.027, 0.050), cil(0.0185, 0.0150, 0.050, 0.072), cil(0.0105, 0.0070, 0.072, 0.092)]); gc.translate(0, -CU, 0);     // el origen, en el cable: de ahí cuelga y ahí gira
  const CAS = new THREE.InstancedMesh(gc, negro, N); CAS.frustumCulled = false; G.add(CAS);
  // lo que queda al reventar: la corona de vidrio rota y las dos varillas del filamento
  const rota = (() => { const g = new THREE.SphereGeometry(RB, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.46), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.012) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + 0.016 * Math.abs(Math.sin(a * 2.5 + 0.6) * Math.sin(a * 4.0))); } const v = []; for (const s of [-1, 1]) { const q = cil(0.0012, 0.0012, 0.0, 0.03); q.rotateZ(s * 0.25); q.translate(s * 0.006, 0.0, 0); v.push(q); } const m = mergeGeometries([g, ...v]); m.computeVertexNormals(); m.translate(0, -CU, 0); return m; })();
  const ROT = new THREE.InstancedMesh(rota, new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.25, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), S.estallidos.length); ROT.frustumCulled = false; ROT.renderOrder = 9; G.add(ROT);

  // ---------------------------------------------------------------- el vidrio con su filamento
  const gv = new THREE.SphereGeometry(RB, 20, 14); { const p = gv.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.016) { const k = (y - 0.016) / 0.014; p.setX(i, p.getX(i) * (1 + 0.35 * k)); p.setZ(i, p.getZ(i) * (1 + 0.35 * k)); p.setY(i, y + 0.004 * k); } } gv.translate(0, -CU, 0); gv.computeVertexNormals(); }
  const aL = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); aL.setUsage(THREE.DynamicDrawUsage); gv.setAttribute('aL', aL);        // x: flujo (V/230)^3,4 · y: blanco · z: semilla · w: chisporroteo
  const mv = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { amb: { value: E.amb }, cie: { value: V(0, 1, 0) } },
    vertexShader: `attribute vec4 aL; varying vec4 L; varying vec3 n, p, up; varying vec2 o; void main(){ L = aL; vec4 q = modelViewMatrix * instanceMatrix * vec4(position, 1.0), c = modelViewMatrix * instanceMatrix * vec4(0.0, -${CU.toFixed(4)}, 0.0, 1.0); n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); p = q.xyz; o = (q.xy - c.xy) / ${RB.toFixed(4)}; up = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec4 L; varying vec3 n, p, up; varying vec2 o; uniform vec3 amb;
      void main(){ vec3 N = normalize(n), W = normalize(-p); float nv = clamp(dot(N, W), 0.0, 1.0), fr = 0.05 + 0.95 * pow(1.0 - nv, 4.0); vec3 r = reflect(-W, N); float y = dot(r, up);
        vec3 cielo = mix(amb * vec3(1.35, 1.05, 0.85), amb * vec3(0.75, 0.95, 1.25), smoothstep(0.0, 0.7, y)) * mix(0.28, 1.9, smoothstep(-0.15, 0.12, y));                  // en el vidrio, el cielo por arriba y la calle, oscura, por abajo
        float k = L.x, ln = log2(max(k, 0.001)); vec3 tinte = mix(mix(vec3(1.0, 0.15, 0.008), vec3(1.0, 0.44, 0.075), smoothstep(-3.0, -0.3, ln)), vec3(0.93, 0.98, 1.08), L.y);
        float fil = (1.0 - smoothstep(0.07, 0.17, abs(o.y - 0.05 - 0.10 * abs(fract(o.x * 3.0 + L.z) - 0.5)))) * (1.0 - smoothstep(0.36, 0.44, abs(o.x))) + (1.0 - smoothstep(0.03, 0.08, abs(abs(o.x) - 0.40 + 0.18 * max(o.y, 0.0)))) * step(0.05, o.y) * 0.05;
        float on = smoothstep(0.02, 0.6, k); float nu = smoothstep(0.35, 0.95, nv); vec3 luz = tinte * mix(0.55, 1.0, nu) * 1.9 * pow(k, 0.55) + (fil * 6.0 * pow(k, 0.45) + nu * nu * 1.1 * min(k, 1.5)) * mix(tinte, vec3(1.0, 0.75, 0.40), 0.7 * on) + L.y * 3.0; luz *= smoothstep(0.0, 0.05, k);
        vec3 col = cielo * (fr + 0.12) + vec3(0.02) + luz; float a = clamp(0.30 + 0.75 * fr + 0.9 * on + fil * step(0.02, k), 0.0, 1.0); gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const VID = new THREE.InstancedMesh(gv, mv, N); VID.frustumCulled = false; VID.renderOrder = 9.5; G.add(VID);

  // ---------------------------------------------------------------- el choque de una chispa con la casa A y la calle
  const cara = q => q[2] > 2.7 && Math.abs(-9.45 + (q[0] + 9.45) * 3.05 / Math.max(0.15, 6.5 - q[2]) + 9.98) < 0.62 && ((y => y > 0.95 && y < 2.15)(1.18 + (q[1] - 1.18) * 3.05 / Math.max(0.15, 6.5 - q[2])));       // entre el dron y el novato (o encima de él): esa chispa no vale
  const choqueDe = (s, casa) => (a, b, v, n) => {
    const r = j => h2(s + 0.37 * j, n * 3.1 + 5); if (cara(b)) return 'tapa';
    if (b[2] < CASA.z + 0.02 && v[2] < 0) return { p: [b[0], b[1], CASA.z + 0.025], v: [v[0] * 0.5, v[1] * 0.6, 0.3 + r(1) * 0.8] };
    if (b[2] > CASA.z && b[2] < ZB) for (let c = 0; c < 3; c++) if (Math.abs(b[0] - xCol(casa, c)) < CASA.balcon.ancho / 2) for (let f = 1; f <= CASA.n; f++) { const y = yPiso(f); if (a[1] > y && b[1] <= y) return n > 2 ? 'fin' : { p: [b[0], y + 0.006, b[2]], v: [v[0] * 0.55 + (r(1) - 0.5) * 1.2, -v[1] * (0.22 + 0.25 * r(2)), v[2] * 0.5 + (r(3) - 0.3) * 1.0] }; if (a[1] < y - CASA.balcon.losa && b[1] >= y - CASA.balcon.losa) return { p: [b[0], y - CASA.balcon.losa - 0.01, b[2]], v: [v[0] * 0.6, -v[1] * 0.3, v[2] * 0.6] }; }
    if (a[2] < TAPIA.z && b[2] >= TAPIA.z - 0.34 && b[1] < 1.86) return 'fin';
    if (b[1] <= 0.012 && b[2] > TAPIA.z) return n > 3 ? 'fin' : { p: [b[0], 0.014, b[2]], v: [v[0] * 0.55 + (r(1) - 0.5) * 1.8, Math.abs(v[1]) * (0.16 + 0.20 * r(2)), v[2] * 0.45 + (r(3) - 0.5) * 1.6] };
    return b[1] < 0 ? 'fin' : null;
  };
  // una chispa: tipo 0, lluvia · 1, rebota en la barandilla (la suya o la del balcón de abajo) · 2, gorda: salta lejos y llega a la acera · 3, cristalito · 4, gota: resbala casi a plomo por delante de la fachada (la cortina de chispas que cae)
  function chispa(sem, p, tipo, casa = A) {
    for (let j = 0; j < 7; j++) {
      const s = sem + j * 0.713, r = n => h2(s, n * 1.7 + 2.3), an = r(1) * 6.283; let v, k, vida, w, pre = null;
      if (tipo === 0) { const u = 1.4 + 6.8 * Math.pow(r(2), 1.2); v = [Math.cos(an) * u, Math.sin(an) * u * 0.85 + 0.9, (0.1 + 0.9 * r(3)) * u * 0.7]; k = 1.7 + 1.6 * r(4); vida = 0.42 + 0.75 * r(5) * r(5) + 0.15; w = 0.0080 + 0.0065 * r(6); }
      else if (tipo === 1) { const baja = r(7) < 0.45 && p[1] > yPiso(1) + CASA.planta; k = 0.9 + 0.5 * r(4); const yr = p[1] < 0 ? 0 : (Math.round((p[1] + 0.15 - YR - CASA.bajo) / CASA.planta)) * CASA.planta + CASA.bajo + YR - (baja ? CASA.planta : 0), vy = baja ? r(2) * 1.2 : 1.3 + 1.9 * r(2); let a = 0.02, s0 = { t: 0, p, v: [0, vy, 0], k }; while (a < 2 && !(p[1] + (vy + 9.81 / k) * (1 - Math.exp(-k * a)) / k - 9.81 / k * a < yr + 0.008 && a > vy / 14)) a += 0.004; const e = (1 - Math.exp(-k * a)) / k;
        v = [(r(3) - 0.5) * 1.5 / Math.max(e, 0.2) * 0.6, vy, (ZB - 0.02 - p[2]) / e]; vida = a + 0.5 + 0.6 * r(5); w = 0.009 + 0.005 * r(6); pre = { a, y: yr + 0.008 }; }
      else if (tipo === 2) { const u = 4.6 + 4.2 * r(2); v = [(r(3) - 0.5) * 3.6, -0.6 + 3.2 * r(7), u]; k = 0.16 + 0.22 * r(4); vida = 1.55 + 0.9 * r(5); w = 0.0095 + 0.005 * r(6); }
      else if (tipo === 4) { const u = 0.3 + 1.3 * r(2); v = [Math.cos(an) * u, 0.6 + 1.2 * r(7), 0.15 + Math.abs(Math.sin(an)) * u]; k = 0.35 + 0.35 * r(4); vida = 1.05 + 0.8 * r(5); w = 0.0085 + 0.005 * r(6); }
      else { const u = 0.8 + 2.6 * r(2); v = [Math.cos(an) * u, Math.sin(an) * u * 0.7 + 0.5, 0.2 + 1.8 * r(3)]; k = 0.35 + 0.4 * r(4); vida = 0.9 + 0.8 * r(5); w = 0.007 + 0.007 * r(6); }
      const ch = choqueDe(s, casa); let hecho = false, tapa = false; const q = vuelo(p, v, k, vida, (a, b, vel, n) => { if (pre && !hecho && vel[1] < 0 && b[1] <= pre.y) { hecho = true; return { p: [b[0], pre.y + 0.004, ZB - 0.02], v: [vel[0] + (r(11) - 0.5) * 1.4, -vel[1] * (0.30 + 0.30 * r(12)), 0.4 + 1.5 * r(13)] }; } const c = ch(a, b, vel, n); if (c === 'tapa') { tapa = true; return 'fin'; } return c; });
      if (!tapa) return { ...q, w, s: r(20), tipo };
    }
    return null;
  }
  // un suceso: dónde y cuándo (en el reloj del cuento, q, o en el del vídeo, t), con sus chispas
  const SU = [], suceso = (o, n0, n1, n2, n3, n4 = 0) => { const ch = []; [n0, n1, n2, n3, n4].forEach((n, tipo) => { for (let j = 0; j < n; j++) { const c = chispa(o.s * 13.7 + tipo * 101.3 + j * 3.17, o.p, tipo); if (c) { c.w *= o.gw || 1; c.t0 = tipo === 0 && j > n * 0.6 ? 0.03 + 0.05 * h1(o.s + j) : 0.006 * h1(o.s * 3 + j); ch.push(c); } } }); const fin = Math.max(0.3, ...ch.map(c => c.vida + c.t0)); SU.push({ ...o, ch, fin }); };
  S.estallidos.forEach((e, j) => { const r = n => h2(j + 1.3, n + 0.7); suceso({ rel: 'q', t: e.t, p: bombilla(A, e.c, e.f, e.i), s: j + 1, g: (0.85 + 0.5 * r(1)) * (e.t < S.TB.revienta + 0.75 ? 2.05 : 1.30), gw: e.t < S.TB.revienta + 0.75 ? 1.6 : 1, bomb: true }, (e.t < S.TB.revienta + 0.75 ? 13 : 9) + Math.floor(4 * r(2)), 3, r(3) < 0.6 ? 3 : 2, 4, e.t < S.TB.revienta + 0.75 ? 11 : 6); });
  // cuatro de cada diez casquillos rotos se quedan haciendo arco un rato: tres soplidos de chispas, cada vez más flojos
  S.estallidos.forEach((e, j) => { const r = n => h2(j + 31.3, n + 0.9), p = bombilla(A, e.c, e.f, e.i); if (r(1) < 0.42) for (let n = 0; n < 3; n++) suceso({ rel: 'q', t: e.t + 0.13 + n * 0.21 + 0.16 * r(n + 2), p: [p[0], p[1] + 0.02, p[2]], s: 500 + j * 5 + n, g: 0.42 - 0.08 * n, arco: true }, 6 - n, 0, n === 0 ? 1 : 0, 0, 4 - n); });
  // en el fotograma 0, dos arcos en el ladrillo, donde el fogonazo se ve (contra una ventana blanca no destaca)
  [[0, 3, 1.28, 1.7], [2, 4, -1.30, 1.5], [2, 1, -1.34, 1.9]].forEach(([c, f, dx, y], j) => suceso({ rel: 'q', t: -0.004 - 0.010 * j, p: [xCol(A, c) + dx, yPiso(f) + y, CASA.z + 0.10], s: 900 + j, g: 1.9, gw: 1.6, arco: true }, 18, 0, 3, 0, 9));
  // el chispazo de vez en cuando: en cada palabra de las frases 1 y 2, en una ventana de las columnas R o T o en un casquillo ya reventado (así no hay huecos entre traca y traca). El primero, justo antes del fotograma 0
  const fin3 = T.sin3, HI = [...new Set([-0.78, -0.62, -0.45, -0.30, -0.14, -0.012, ...Object.entries(T).filter(([k, v]) => typeof v === 'number' && k !== 'end' && v < fin3).map(q => q[1])])].sort((a, b) => a - b), CH = []; HI.forEach((t, j) => { CH.push(t + 0.12 * h1(j + 3)); const s = HI[j + 1] ?? fin3; if (s - t > 0.42) CH.push(mx(t, s, 0.55)); });
  CH.forEach((t, j) => { const r = n => h2(j + 71.3, n * 1.9), cerca = t > T.han - 0.3, c = cerca || r(1) < 0.5 ? 0 : 2, f = 1 + Math.floor((cerca ? 1.99 : 3.99) * r(2)), ya = S.estallidos.filter(e => e.t < t - 0.5 && (!cerca || (e.c === 0 && e.f < 3))); if (j % 2 && ya.length > 8) { const e = ya[Math.floor(r(3) * ya.length)], p = bombilla(A, e.c, e.f, e.i); suceso({ rel: 'q', t, p: [p[0], p[1] + 0.03, p[2]], s: 200 + j, g: 0.62, arco: true }, 4, 1, 1, 0); }
    else suceso({ rel: 'q', t, p: [xCol(A, c) + (r(4) < 0.5 ? -1 : 1) * (0.25 + 0.6 * r(5)), yPiso(f) + 1.15 + 0.9 * r(6), CASA.z + 0.10], s: 200 + j, g: 0.8, arco: true }, 12, 0, 3, 0, 5); });
  // la chispa grande que corre por la guirnalda de la placita: va soltando chispas a su paso
  const NC = 44, dC = S.TB.cruza1 - S.TB.cruza0, tope = S.TB.casa - S.TB.casa + 0.80; for (let j = 0; j < NC; j++) { const u = (j + 0.5) / NC, q = enCruza(u); suceso({ rel: 't', t: S.TB.cruza0 + u * dC, p: q, s: 400 + j, g: 0 }, 5, 0, 1, 0); const x = SU[SU.length - 1]; for (const c of x.ch) { c.vida = Math.min(c.vida, tope); if (c.tipo === 2) { c.vida = Math.min(tope, 0.7); } } x.fin = tope + 0.1; }

  const TZ = makeTrazos(THREE, 2600, 22), LU = makeLaminas(THREE, 60, 8.5, [A.x - CASA.ancho / 2, A.x + CASA.ancho / 2], true), HU = makeLaminas(THREE, 420, 20), FL = makeLaminas(THREE, 420, 23); G.add(TZ.M, LU.M, HU.M, FL.M);
  const gris = (() => { const c = E.amb.clone().multiplyScalar(0.62).add(new THREE.Vector3(0.05, 0.06, 0.045)), f = x => Math.pow(cl(x / (x + 0.55) * 1.35), 0.4545); return [f(c.x), f(c.y), f(c.z)]; })();                 // el humo, del color del cielo que lo alumbra

  // ---------------------------------------------------------------- un fotograma
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), uno = V(1, 1, 1), nada = V(0, 0, 0), pos = V();
  function set(t) {
    const q = S.cuentoA(t); let k = 0;
    // el tirón que le da a la guirnalda cada bombilla que revienta: se columpia y se para
    const tiron = {}; if (q !== null) for (const [c, f, t0, , dt] of S.tracas) { const a = q - t0; if (a > 0 && a < 3) tiron[c + '_' + f] = (0.30 * Math.min(1, a / (dt * NB)) * Math.exp(-a / 0.9)); }
    for (let j = 0; j < N; j++) {
      const b = L[j]; let vt = 230; if (b.casa !== 'X') vt = S.volt(b.casa, b.c, b.f, t); const ed = b.e ? S.edadE(b.e, t) : -1, tr = b.casa === 'A' ? tiron[b.c + '_' + b.f] || 0 : 0;
      const gx = 0.035 * S.brisa(t, b.i * 0.7 + b.f * 2 + b.c) + tr * Math.sin((q ?? 0) * 13 + b.i * 1.9), gz = 0.045 * S.brisa(t, b.i * 1.3 + b.f + 4) + tr * Math.sin((q ?? 0) * 11.3 + b.i * 2.6 + 1);
      pos.set(b.p[0], b.p[1] + CU, b.p[2]); q4.setFromEuler(eu.set(gx, h1(j) * 6.28, gz)); m4.compose(pos, q4, uno); CAS.setMatrixAt(j, m4);
      if (b.e) { b.m = m4.clone(); m4.compose(pos, q4, ed >= 0 ? uno : nada); ROT.setMatrixAt(k++, m4); }
      m4.compose(pos, q4, ed >= 0 ? nada : uno); VID.setMatrixAt(j, m4); const fl = Math.min(6, Math.pow(Math.max(0, vt) / 230, 3.4)); aL.setXYZW(j, fl, sm(245, 340, vt), h1(j + 9), 0);
    }
    CAS.instanceMatrix.needsUpdate = VID.instanceMatrix.needsUpdate = ROT.instanceMatrix.needsUpdate = aL.needsUpdate = true; ROT.visible = q !== null;
    TZ.vacia(); LU.vacia(); HU.vacia(); FL.vacia(); const claro = {};
    for (const e of SU) {
      const a = (e.rel === 'q' ? (q === null ? -1 : q) : t) - e.t; if (a < 0) continue;
      if (a < (e.g > 1.4 ? 0.108 : 0.075) && e.g > 0) {                                                                  // el fogonazo: 2–3 fotogramas, cada uno con otra forma
        const n = Math.floor(a * 60 + 1e-6), z = (e.g > 1.4 ? [1, 0.92, 0.70, 0.46, 0.27, 0.14, 0.06] : [1, 0.84, 0.52, 0.26, 0.12])[n] ?? 0.06, g = e.g * (e.arco ? 0.85 : 1) * cl(Math.hypot(e.p[0] - cam.position.x, e.p[1] - cam.position.y, e.p[2] - cam.position.z) / 9.5, 0.62, 1.4); FL.pon(0, e.p, 0.95 * g * z, 0.95 * g * z, h2(e.s, n) * 6.28, n > 1 ? [1, 0.74, 0.34] : [0.46, 0.70, 1.0], 1, Math.floor(1 + 97 * h2(e.s, n + 3)));
      }
      if (a < 0.20 && e.g > 0.3) { const k = Math.min(1, 1.1 * e.g) * Math.exp(-a / 0.065), z = Math.round((e.p[0] - A.x) / 3.55) * 10 + Math.floor(e.p[1] / 3); if (!(z in claro) || claro[z].k < k) claro[z] = { k, p: e.p, a }; }                // en cada terraza, solo el fogonazo más fuerte: si se sumaran todos los de la traca, la pared se quemaría
      if (e.bomb) {
        for (let j = 0; j < 3; j++) { const d = 0.8 + 1.0 * h2(e.s, j), b = a - 0.02 - j * 0.09 * h2(e.s, j + 20), g = 0.6 + 0.8 * h2(e.s, j + 31); if (b > 0 && b < d) { const x = b / d; HU.pon(1, [e.p[0] + (h2(e.s, j + 5) - 0.5) * 0.30 * Math.sqrt(x) + 0.05 * b, e.p[1] + 0.05 + 0.50 * b * (0.5 + 1.0 * h2(e.s, j + 8)) , e.p[2] + 0.16 * Math.sqrt(x)], 0.05 + 0.24 * g * Math.sqrt(x), 0.05 + 0.27 * g * Math.sqrt(x), h2(e.s, j) * 6, gris, (0.22 + 0.24 * h2(e.s, j + 41)) * Math.pow(1 - x, 1.3) * Math.min(1, b / 0.12), e.s + j * 0.31 + b * 0.25); } }
        if (a > 0.25 && a < 4.2) HU.pon(2, [e.p[0], e.p[1] + 0.03 + 0.30, e.p[2]], 0.13, 0.30, 0, gris, 0.55 * sm(0.25, 0.8, a) * (1 - sm(2.2, 4.2, a)), e.s + Math.min(0.99, a * 0.2));
        if (a < 1.3) TZ.pon([e.p[0] - 0.006, e.p[1] + 0.024, e.p[2] + 0.02], [e.p[0] + 0.006, e.p[1] + 0.020, e.p[2] + 0.02], 0.006, calor(0.75 * (1 - a / 1.3)), 0.9 * (1 - a / 1.3));       // las varillas, al rojo
      }
      if (a < e.fin) for (const c of e.ch) { const b = a - c.t0; if (b < 0 || b >= c.vida) continue;
        if (c.tipo !== 3) pintaChispa(TZ, c, b); else { const p = donde(c, b), gi = c.s * 40 + b * (18 + 22 * c.s), br = Math.pow(Math.abs(Math.sin(gi)), 7); FL.pon(4, p, c.w * (0.35 + 0.65 * Math.abs(Math.cos(gi * 0.7))), c.w, gi, [mx(0.62, 1, br), mx(0.72, 1, br), mx(0.84, 1, br)], (0.16 + 0.84 * br) * Math.min(1, (c.vida - b) * 5), 0); } }
    }
    for (const z of Object.values(claro)) for (let j = 0; j < 2; j++) LU.pon(3, [z.p[0], z.p[1] + 0.05, CASA.z + 0.18], 2.7 - j * 0.9, 2.3 - j * 0.8, 0, z.a < 0.05 ? [0.80, 0.92, 1.0] : [1.0, 0.88, 0.70], z.k * (j ? 0.55 : 0.9));
    const u = S.cruza(t); if (u >= 0 && u < 1) { const p = enCruza(u), n = Math.floor(t * 60 + 0.01), g = 0.75 + 0.35 * h1(n); FL.pon(0, p, 0.70 * g, 0.70 * g, h1(n + 5) * 6.28, [1, 0.80, 0.42], 1, 1 + Math.floor(97 * h1(n + 11))); }
    TZ.cierra(renderer); LU.cierra(); HU.cierra(); FL.cierra();
  }
  return { G, set, cuenta: () => ({ chispas: TZ.n, humo: HU.n, fogonazos: FL.n, sucesos: SU.length }) };
}
