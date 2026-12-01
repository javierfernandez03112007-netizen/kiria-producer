// ---------------------------------------------------------------- «Lotería de Navidad»: EL PATIO DE BUTACAS
// La sala delante del escenario: moqueta con pendiente (y = −1,1 junto al escenario, sube ≈ 1 m hacia el fondo), 14 filas × 22 butacas de terciopelo
// rojo en arco (instanciadas), muñecos blancos sencillos (cabeza redonda, cuerpo grueso, sin cara) sentados en ≈ 80 % de las butacas (instanciados,
// 5 posturas), paredes de tela con pilastras doradas y apliques de luz cálida, anfiteatro al fondo. Un foco cálido desde arriba elige a UNO (fila 6,
// butaca 9 por defecto; se cuenta desde 0: fila 0 = la primera junto al escenario, butaca 0 = la de la izquierda mirando al escenario, x < 0) y el
// resto se queda en sombra.
// crowdAt(t, s), s = { k 0–1 (la sala visible y encendida), spot 0–1 (0–0,6: el foco aparece y busca hasta pararse en el elegido; 0,6–1: lo
//   ilumina y la sala se apaga), cheer 0–1 (el elegido se levanta 0–0,45, levanta los brazos 0,3–0,75 y los agita después), who [fila, butaca] }
// crowdSpot(s?) → posición (mundo) de las manos del elegido en ese estado (por defecto con los brazos arriba): el «target» de las monedas.
// La luz de la sala (ambiente cálido, apliques, el foco y el «apagarse») va dentro de los materiales de la sala: luces baratas, solo difusas, sin
// luces de three.js. Materiales Lambert (con la profundidad logarítmica se pinta todo lo tapado: la sala tiene que ser barata por píxel).
const CR = { ROWS: 14, SEATS: 22, PITCH: 0.56, Z0: 4.95, DZ: 0.84, ZC: -22, FL: -1.1, RZ0: 4.3, RAKE: 0.085, XW: 8.2, ZB: 17.7, NL: 10, FS: 0.92, who: [6, 9],
  U: { house: { value: new THREE.Color(0, 0, 0) }, dim: { value: 1 }, sp: { value: new THREE.Vector3(0, 9, 10) }, sd: { value: new THREE.Vector3(0, -1, 0) }, sa: { value: new THREE.Vector2(0.99, 0.995) },
    sc: { value: new THREE.Color(0, 0, 0) }, lp: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) }, lc: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) } },
  W: { sp: new THREE.Vector3(0, 9, 10), sd: new THREE.Vector3(0, -1, 0), lp: [] } };
const CRfloorY = z => CR.FL + Math.max(0, z - CR.RZ0) * CR.RAKE;
// butaca (fila r, número j) → [x, y, z, giro]: filas en arco alrededor de (0, ZC), mirando al escenario
function CRseat(r, j) { const R = CR.Z0 + r * CR.DZ - CR.ZC, a = (j - (CR.SEATS - 1) / 2) * CR.PITCH / R, z = CR.ZC + R * Math.cos(a); return [R * Math.sin(a), CRfloorY(z), z, a]; }
// ---- la luz de la sala dentro de los materiales (posiciones ya en el espacio de la cámara): ambiente cálido, apliques (difusos), el foco que
// elige a uno y «crDim», que apaga todo lo demás. crVel: brillo de terciopelo a ras (más luz donde la superficie se ve de canto)
const CR_FRAG = `
{ vec3 crPv = - vViewPosition, crV = normalize(vViewPosition), crBD = BRDF_Lambert(material.diffuseColor);
  float crG = 1.0 + crVel * pow(1.0 - clamp(dot(normal, crV), 0.0, 1.0), 3.0);
  reflectedLight.directDiffuse *= crDim * crG; reflectedLight.indirectDiffuse *= crDim * crG; reflectedLight.directSpecular *= crDim; reflectedLight.indirectSpecular *= crDim;
  reflectedLight.indirectDiffuse += crHouse * crBD * crG;
  for (int i = 0; i < CR_NL; i++) { vec3 L = crLp[i] - crPv; float d2 = dot(L, L); if (d2 < 30.0) { float at = 1.0 / (1.0 + d2 * 0.45); at *= at * (1.0 - d2 / 30.0);
    reflectedLight.directDiffuse += crLc[i] * (at * max(dot(normal, L * inversesqrt(max(d2, 1e-4))), 0.0)) * crBD; } }
  vec3 crL = normalize(crSp - crPv); float crC = smoothstep(crSa.x, crSa.y, dot(-crL, crSd));
  if (crC > 0.0) { reflectedLight.directDiffuse += crSc * (crC * max(dot(normal, crL), 0.0)) * crBD * crG;
    reflectedLight.directSpecular += crSc * (crC * pow(max(dot(normal, normalize(crL + crV)), 0.0), 30.0) * 0.04); }
}`;
function CRpatch(m, vel = 0) {
  m.onBeforeCompile = sh => { const U = CR.U; Object.assign(sh.uniforms, { crHouse: U.house, crDim: U.dim, crSp: U.sp, crSd: U.sd, crSa: U.sa, crSc: U.sc, crLp: U.lp, crLc: U.lc, crVel: { value: vel } });
    sh.fragmentShader = `#define CR_NL ${CR.NL}\nuniform vec3 crHouse, crSp, crSd, crSc; uniform float crDim, crVel; uniform vec2 crSa; uniform vec3 crLp[CR_NL]; uniform vec3 crLc[CR_NL];\n` +
      sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + CR_FRAG); };
  m.customProgramCacheKey = () => 'crowd'; return m;
}
const CRlam = (o, vel = 0) => CRpatch(new THREE.MeshLambertMaterial(o), vel);
// las luces baratas, del mundo a la cámara que de verdad pinta (justo antes de cada render de la escena)
const _crA = new THREE.Vector3();
function CRview(c) { const U = CR.U, M = c.matrixWorldInverse; U.sp.value.copy(CR.W.sp).applyMatrix4(M); U.sd.value.copy(CR.W.sd).transformDirection(M);
  CR.W.lp.forEach((p, i) => U.lp.value[i].copy(p).applyMatrix4(M)); }
// ---- un muñeco blanco articulado (cápsulas y esferas gruesas): cadera, pecho, cuello, hombros, codos, manos, caderas, rodillas, pies. lo = ligero
function CRfig(m, lo) { const g = new THREE.Group(), J = {}, rs = lo ? 8 : 16, cs = lo ? 2 : 5;
  const cap = (r, l, sx = 1, sz = 1) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, cs, rs), m); c.scale.set(sx, 1, sz); return c; };
  const ball = (r, sx, sy, sz) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, lo ? 12 : 26, lo ? 8 : 18), m); b.scale.set(sx, sy, sz); return b; };
  const piv = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  J.hip = piv(g, 0, 0.93, 0); J.hip.add(ball(0.165, 1.2, 0.78, 0.92));
  J.chest = piv(J.hip, 0, 0.04, 0); const tor = cap(0.175, 0.24, 1.15, 0.8); tor.position.y = 0.29; J.chest.add(tor);
  J.neck = piv(J.chest, 0, 0.58, 0); const nk = cap(0.06, 0.06); nk.position.y = 0.03; J.neck.add(nk); J.head = ball(0.14, 0.95, 1.05, 1); J.head.position.y = 0.18; J.neck.add(J.head);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R';
    const sh = piv(J.chest, sd * 0.215, 0.49, 0), ua = cap(0.07, 0.2); ua.position.y = -0.13; sh.add(ua);
    const el = piv(sh, 0, -0.27, 0), fa = cap(0.064, 0.18); fa.position.y = -0.12; el.add(fa);
    const hd = piv(el, 0, -0.26, 0); hd.add(ball(0.068, 0.9, 1.05, 0.75));
    const hp = piv(J.hip, sd * 0.1, -0.02, 0), th = cap(0.095, 0.3); th.position.y = -0.21; hp.add(th);
    const kn = piv(hp, 0, -0.42, 0), sn = cap(0.078, 0.3); sn.position.y = -0.21; kn.add(sn);
    const ft = piv(kn, 0, -0.43, 0), fo = cap(0.062, 0.1); fo.rotation.x = Math.PI / 2; fo.position.set(0, -0.01, -0.06); ft.add(fo);
    Object.assign(J, { ['sh' + k]: sh, ['el' + k]: el, ['h' + k]: hd, ['hp' + k]: hp, ['kn' + k]: kn }); }
  g.scale.setScalar(CR.FS); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData.J = J; return g; }
// posturas sentadas: ch = pecho hacia atrás, n = cabeza (x arriba, y gira, z ladea), s = hombro (x adelante, z abierto), e = codo; r* = brazo derecho distinto
const CR_POSES = [{ ch: 0.12, nx: 0.04, ny: 0, nz: 0, sx: 0.34, sz: 0.1, ex: 1.15 }, { ch: 0.16, nx: 0, ny: 0.16, nz: 0.06, sx: 0.12, sz: 0.36, ex: 1.35 },
  { ch: -0.06, nx: 0.12, ny: -0.1, nz: 0, sx: 0.55, sz: 0.16, ex: 1.5 }, { ch: 0.22, nx: 0.08, ny: -0.34, nz: -0.05, sx: 0.14, sz: 0.34, ex: 1.3 },
  { ch: 0.1, nx: 0.1, ny: 0.12, nz: 0.12, sx: 0.34, sz: 0.1, ex: 1.15, rsx: 0.95, rsz: 0.12, rex: 2.35 }];
function CRsit(J, v) { const P = CR_POSES[v];
  J.hip.position.set(0, 0.6, 0.02); J.hip.rotation.set(0, 0, 0); J.chest.rotation.set(P.ch, 0, 0); J.neck.rotation.set(P.nx, P.ny, P.nz);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R', R = sd > 0 && P.rsx !== undefined;
    J['hp' + k].rotation.set(1.5, 0, sd * 0.05); J['kn' + k].rotation.set(-1.45, 0, 0);
    J['sh' + k].rotation.set(R ? P.rsx : P.sx, 0, sd * (R ? P.rsz : P.sz)); J['el' + k].rotation.set(R ? P.rex : P.ex, 0, 0); } }
// el elegido: de sentado a de pie (0–0,45) y con los brazos arriba (0,3–0,75); al final los agita (con t)
function CRcheer(J, c, t) { const up = eio(clamp(c / 0.45)), arms = eio(clamp((c - 0.3) / 0.45)), wave = clamp((c - 0.72) / 0.28);
  CRsit(J, 0); J.hip.position.set(0, lerp(0.6, 0.93, up) + 0.022 * wave * Math.abs(Math.sin(t * 6.5)), lerp(0.02, -0.14, up));
  J.chest.rotation.set(lerp(0.12, -0.04, up), 0, 0); J.neck.rotation.set(lerp(0.04, 0.3, arms), 0, 0);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R', ph = t * 7.5 + (sd < 0 ? 0 : 1.9);
    J['hp' + k].rotation.set(lerp(1.5, 0, up), 0, sd * lerp(0.05, 0.03, up)); J['kn' + k].rotation.set(lerp(-1.45, 0, up), 0, 0);
    J['sh' + k].rotation.set(lerp(0.34, Math.PI * 0.96, arms) + 0.1 * wave * Math.sin(ph), 0, sd * (lerp(0.1, 0.42, arms) + 0.1 * wave * Math.sin(ph + 1.1)));
    J['el' + k].rotation.set(lerp(1.15, 0.28, arms), 0, 0); } }
// la geometría de un muñeco sentado (postura v), toda en una pieza para instanciar
function CRbake(v) { const f = CRfig(null, true); CRsit(f.userData.J, v); f.updateMatrixWorld(true); const parts = [];
  f.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.deleteAttribute('uv'); parts.push(g); }); return mergeGeometries(parts); }
// caja redondeada ligera (w en x, h en y, d en z)
function CRrb(w, h, d, r) { const b = Math.min(r, d * 0.45), s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.002, Math.min(r, (w - 2 * b) / 2, (h - 2 * b) / 2)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; }
const CRmerge = gs => mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g));
// ---- lienzos: moqueta (granate con un dibujo de rombos), tela de las paredes y frente del anfiteatro
function CRcarpet() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b0d12'; g.fillRect(0, 0, w, h); const R = rng(5);
  g.strokeStyle = 'rgba(150,70,40,0.18)'; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.moveTo(i * 64 + 256, 0); g.lineTo(i * 64, 256); g.stroke(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.05 + R() * 0.1})` : `rgba(140,50,45,${0.04 + R() * 0.08})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }); }
function CRfabric() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#34090e'; g.fillRect(0, 0, w, h); const R = rng(9);
  for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '120,30,40'},${0.04 + R() * 0.08})`; g.fillRect(x, 0, 1 + R() * 2, h); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.06})`; g.fillRect(R() * w, R() * h, 1, 2 + R() * 4); } }); }
function CRparapet() { return canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#5a1018'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const x = i * 128 + 10; g.strokeStyle = '#c9973f'; g.lineWidth = 5; rr(g, x, 18, 108, 92, 14); g.stroke(); g.strokeStyle = 'rgba(255,220,150,0.35)'; g.lineWidth = 2; rr(g, x + 8, 26, 92, 76, 10); g.stroke(); } }); }

function buildCrowd(parent) { const G = new THREE.Group(); parent.add(G); CR.G = G; const R = rng(31);
  // materiales (todos con la luz de la sala)
  CR.velM = CRlam({ color: 0x7e1220 }, 1.5); CR.woodM = CRlam({ color: 0x2b1810 }); CR.figM = CRlam({ color: 0xe6e1d9 });
  CR.chM = CRlam({ color: 0xf0ece6, emissive: 0xffe2bd, emissiveIntensity: 0 });
  const ct = CRcarpet(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(9, 8); CR.floorM = CRlam({ map: ct }, 0.8);
  const ft = CRfabric(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(10, 4); CR.wallM = CRlam({ map: ft }, 1.0);
  CR.goldM = CRpatch(GOLD_M()); CR.darkM = CRlam({ color: 0x0b0607 });
  const pt = CRparapet(); pt.wrapS = THREE.RepeatWrapping; pt.repeat.set(5, 1); CR.parM = CRlam({ map: pt });
  // la moqueta (llano junto al escenario y pendiente hasta el fondo)
  { const L = CR.ZB - STG.Z1, g = new THREE.PlaneGeometry(2 * CR.XW, L, 1, 60); g.rotateX(-Math.PI / 2); g.translate(0, 0, STG.Z1 + L / 2); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, CRfloorY(P.getZ(i))); g.computeVertexNormals(); const f = new THREE.Mesh(g, CR.floorM); f.receiveShadow = true; G.add(f); }
  // paredes de tela con pilastras doradas y zócalo de madera, techo oscuro, fondo y anfiteatro
  const A = GAcc();
  for (const sx of [-1, 1]) { const w = new THREE.PlaneGeometry(CR.ZB - STG.Z1, 9.6); w.rotateY(-sx * Math.PI / 2); w.translate(sx * CR.XW, 3.7, (CR.ZB + STG.Z1) / 2); A.add(CR.wallM, w);
    for (let z = 4.6; z < CR.ZB - 0.5; z += 2.55) { A.box(CR.goldM, 0.12, 9.6, 0.16, sx * (CR.XW - 0.06), 3.7, z); A.box(CR.woodM, 0.06, 1.0, 2.43, sx * (CR.XW - 0.03), CRfloorY(z + 1.275) + 0.5, z + 1.275); } }
  { const w = new THREE.PlaneGeometry(2 * CR.XW, 9.6); w.rotateY(Math.PI); w.translate(0, 3.7, CR.ZB); A.add(CR.wallM, w);
    const c = new THREE.PlaneGeometry(2 * CR.XW, CR.ZB - STG.Z1); c.rotateX(Math.PI / 2); c.translate(0, 8.5, (CR.ZB + STG.Z1) / 2); A.add(CR.darkM, c); }
  const BZ = CR.ZB - 2.1, BY = 2.55;              // anfiteatro: losa, antepecho con paneles, barandilla dorada
  A.box(CR.darkM, 2 * CR.XW, 0.32, CR.ZB - BZ, 0, BY, (CR.ZB + BZ) / 2);
  { const p = new THREE.PlaneGeometry(2 * CR.XW, 0.85); p.rotateY(Math.PI); p.translate(0, BY + 0.58, BZ - 0.001); A.add(CR.parM, p); }
  A.box(CR.goldM, 2 * CR.XW, 0.06, 0.16, 0, BY + 1.03, BZ + 0.02); A.box(CR.goldM, 2 * CR.XW, 0.05, 0.08, 0, BY + 0.14, BZ - 0.02); A.box(CR.darkM, 2 * CR.XW, 0.5, 0.1, 0, BY + 0.58, BZ + 0.06);
  // puertas de salida bajo el anfiteatro (huecos oscuros con marco)
  for (const x of [-5.6, 5.6]) { A.box(CR.woodM, 1.4, 2.3, 0.06, x, CRfloorY(CR.ZB) + 1.15, CR.ZB - 0.03); A.box(CR.darkM, 1.15, 2.1, 0.07, x, CRfloorY(CR.ZB) + 1.05, CR.ZB - 0.05); }
  A.build(G).forEach(o => { o.castShadow = false; });
  // apliques de pared (latón y tulipa encendida) y lamparitas del anfiteatro: brillan; los de las paredes además alumbran (luces baratas)
  CR.bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.7, 0.38).multiplyScalar(3), toneMapped: false });
  const bulbs = [];
  for (const sx of [-1, 1]) for (let z = 4.6 + 1.27; z < CR.ZB - 0.5; z += 2.55) { const y = CRfloorY(z) + 2.05, x = sx * (CR.XW - 0.22); bulbs.push([x, y, z, 1]); CR.W.lp.push(_v(x - sx * 0.08, y + 0.05, z)); }
  for (let i = 0; i < 9; i++) bulbs.push([-6.4 + i * 1.6, BY + 1.18, BZ - 0.05, 0.75]);
  CR.W.lp.length = CR.NL;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = _v(0, 1, 0), ONE = _v(1, 1, 1);
  CR.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8), CR.bulbM, bulbs.length);
  bulbs.forEach(([x, y, z, s], i) => CR.bulbs.setMatrixAt(i, M4.compose(_v(x, y, z), Q.identity(), _v(s, s * 1.25, s)))); G.add(CR.bulbs);
  { const am = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), CR.goldM, bulbs.length);
    bulbs.forEach(([x, y, z, s], i) => { const wall = Math.abs(x) > 7; am.setMatrixAt(i, M4.compose(_v(x + (wall ? Math.sign(x) * 0.12 : 0), y - 0.09 * s, z + (wall ? 0 : 0.1)), Q.setFromAxisAngle(UP, wall ? 0 : Math.PI / 2), _v(s, s, s))); }); G.add(am); }
  CR.glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(bulbs.map(([x, y, z]) => _v(x, y, z))),
    new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.62, 0.3), size: 0.9, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  CR.glow.frustumCulled = false; G.add(CR.glow);
  // las butacas: terciopelo (asiento y respaldo) y madera (concha del respaldo, brazo y costado); el último brazo de cada fila aparte
  const cush = CRrb(0.47, 0.11, 0.46, 0.045); cush.translate(0, 0.4, -0.05);
  const back = CRrb(0.49, 0.56, 0.1, 0.07); back.rotateX(0.16); back.translate(0, 0.77, 0.2);
  const shell = CRrb(0.51, 0.6, 0.03, 0.07); shell.rotateX(0.16); shell.translate(0, 0.76, 0.265);
  const side = x => [new THREE.BoxGeometry(0.065, 0.045, 0.44).translate(x, 0.645, 0.0), new THREE.BoxGeometry(0.045, 0.6, 0.5).translate(x, 0.3, 0.03)];
  const NS = CR.ROWS * CR.SEATS, velG = CRmerge([cush, back]), darkG = CRmerge([shell, ...side(-0.28)]), endG = CRmerge(side(0.28));
  CR.velSeats = new THREE.InstancedMesh(velG, CR.velM, NS); CR.woodSeats = new THREE.InstancedMesh(darkG, CR.woodM, NS); CR.ends = new THREE.InstancedMesh(endG, CR.woodM, CR.ROWS);
  for (let r = 0; r < CR.ROWS; r++) for (let j = 0; j < CR.SEATS; j++) { const [x, y, z, a] = CRseat(r, j); M4.compose(_v(x, y, z), Q.setFromAxisAngle(UP, a), ONE);
    CR.velSeats.setMatrixAt(r * CR.SEATS + j, M4); CR.woodSeats.setMatrixAt(r * CR.SEATS + j, M4); if (j === CR.SEATS - 1) CR.ends.setMatrixAt(r, M4); }
  for (const o of [CR.velSeats, CR.woodSeats, CR.ends]) { o.castShadow = o.receiveShadow = true; G.add(o); }
  // el público: ≈ 80 % de las butacas, 5 posturas, un poco de variedad (tamaño, giro)
  const geos = [0, 1, 2, 3, 4].map(v => CRbake(v)), lists = [[], [], [], [], []]; CR.where = {};
  for (let r = 0; r < CR.ROWS; r++) for (let j = 0; j < CR.SEATS; j++) { if (R() > 0.8) { R(); R(); continue; } const v = Math.floor(R() * 5) % 5, s = 0.95 + R() * 0.1, dy = (R() - 0.5) * 0.24;
    const [x, y, z, a] = CRseat(r, j); CR.where[r + ',' + j] = [v, lists[v].length]; lists[v].push(M4.compose(_v(x, y, z), Q.setFromAxisAngle(UP, a + dy), _v(s, s, s)).clone()); }
  CR.people = lists.map((L, v) => { const im = new THREE.InstancedMesh(geos[v], CR.figM, Math.max(1, L.length)); L.forEach((m, i) => im.setMatrixAt(i, m)); im.count = L.length; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); im.userData.M = L; return im; });
  // el elegido (articulado, más detallado)
  CR.ch = CRfig(CR.chM, false); G.add(CR.ch); CR.hidden = null;
  // el haz del foco (cono aditivo, polvo en el aire)
  const cg = new THREE.CylinderGeometry(0.06, 1, 1, 40, 1, true); cg.translate(0, -0.5, 0);
  CR.coneM = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, col: { value: new THREE.Color(1.0, 0.8, 0.55) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vU; varying vec3 vN, vV;
void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
uniform float k; uniform vec3 col; varying vec2 vU; varying vec3 vN, vV;
void main(){
#include <logdepthbuf_fragment>
  float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.3), a = smoothstep(0.0, 0.18, vU.y) * (1.0 - smoothstep(0.85, 1.0, vU.y)) * (0.45 + 0.55 * vU.y); gl_FragColor = vec4(col * (k * e * a), 1.0); }` });
  CR.cone = new THREE.Mesh(cg, CR.coneM); CR.cone.frustumCulled = false; CR.cone.renderOrder = 6; G.add(CR.cone);
  CR.motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(160 * 3), 3)),
    new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.85, 0.6), size: 0.035, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  CR.motes.frustumCulled = false; G.add(CR.motes); CR.mr = Array.from({ length: 160 }, () => [R(), R() * 6.283, Math.sqrt(R()), R() * 6.283, 0.2 + R() * 0.6]);
  // las luces baratas se pasan a la cámara que pinta, justo antes de cada render de la escena
  const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, c, ...a) { prev.call(this, r, sc, c, ...a); if (CR.G.visible && c.isCamera) CRview(c); };
  CR.whoKey = ''; return G;
}
// coloca al elegido en su butaca (y quita su copia instanciada); pone su postura
const CRV = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), z: new THREE.Matrix4().makeScale(0, 0, 0) };
function CRchosen(t, s) { const who = s.who || CR.who, key = who[0] + ',' + who[1];
  if (key !== CR.whoKey) { if (CR.hidden) { const [v, i] = CR.hidden; CR.people[v].setMatrixAt(i, CR.people[v].userData.M[i]); CR.people[v].instanceMatrix.needsUpdate = true; }
    CR.hidden = CR.where[key] || null; if (CR.hidden) { const [v, i] = CR.hidden; CR.people[v].setMatrixAt(i, CRV.z); CR.people[v].instanceMatrix.needsUpdate = true; }
    const [x, y, z, a] = CRseat(who[0], who[1]); CR.ch.position.set(x, y, z); CR.ch.rotation.set(0, a, 0); CR.whoKey = key; }
  CRcheer(CR.ch.userData.J, clamp(s.cheer ?? 0), t); CR.ch.updateMatrixWorld(true); }
function crowdSpot(s) { if (!CR.ch) return _v(0, 0.6, 9); s = s || { cheer: 1 }; CRchosen(s.t ?? NOW, { who: s.who, cheer: s.cheer ?? 1 });
  const J = CR.ch.userData.J; J.hL.getWorldPosition(CRV.a); J.hR.getWorldPosition(CRV.b); return CRV.a.clone().add(CRV.b).multiplyScalar(0.5).add(_v(0, 0.06, 0)); }

function crowdAt(t, s) { const U = CR.U, W = CR.W, k = clamp(s.k ?? 1), spot = clamp(s.spot ?? 0), lock = ss(clamp((spot - 0.5) / 0.3));
  CR.G.visible = k > 0.002; if (!CR.G.visible) return;
  CRchosen(t, s);
  // la sala: luz de ambiente cálida y apliques; con el foco fijo, todo lo demás se apaga
  U.dim.value = k * (1 - 0.88 * lock); U.house.value.setRGB(1.0, 0.78, 0.58).multiplyScalar(0.36 * k * (1 - 0.85 * lock));
  const lk = 2.2 * k * (1 - 0.7 * lock); U.lc.value.forEach(c => c.set(1.0 * lk, 0.62 * lk, 0.3 * lk));
  CR.bulbM.color.setRGB(1.0, 0.7, 0.38).multiplyScalar(3 * k * (1 - 0.55 * lock)); CR.glow.material.opacity = 0.5 * k * (1 - 0.55 * lock);
  // el foco: aparece unas filas más atrás, busca entre la gente y frena en el elegido; luego le sigue (de pie, más alto)
  const who = s.who || CR.who, fade = ss(clamp(spot / 0.12)), u = eo(clamp(spot / 0.6));
  const [x0, y0, z0] = CRseat(Math.min(CR.ROWS - 1, who[0] + 4), Math.min(CR.SEATS - 1, who[1] + 6)), [x1, y1, z1] = CRseat(Math.max(0, who[0] - 2), Math.max(0, who[1] - 4));
  CR.ch.userData.J.chest.getWorldPosition(CRV.c); const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
  const ax = x0 * w0 + x1 * w1 + CRV.c.x * w2, ay = (y0 + 1.0) * w0 + (y1 + 1.0) * w1 + (CRV.c.y + 0.25) * w2, az = z0 * w0 + z1 * w1 + CRV.c.z * w2;
  const src = W.sp.set(ax + 0.4, 8.4, az - 1.6); W.sd.set(ax - src.x, ay - src.y, az - src.z).normalize();
  const ang = lerp(0.1, 0.085, lock); U.sa.value.set(Math.cos(ang), Math.cos(ang * 0.55)); U.sc.value.setRGB(1.0, 0.84, 0.62).multiplyScalar(9 * fade * (0.8 + 0.2 * lock));
  CR.chM.emissiveIntensity = 0.03 * lock; CRview(cam);
  // el haz visible
  const L = src.distanceTo(CRV.b.set(ax, ay - 0.9, az)), rb = Math.tan(ang) * L * 1.05; CR.cone.visible = fade > 0.01; CR.coneM.uniforms.k.value = 0.16 * fade * (0.75 + 0.25 * lock);
  CR.cone.position.copy(src); CR.cone.scale.set(rb, L, rb); CR.cone.quaternion.setFromUnitVectors(CRV.c.set(0, 1, 0), CRV.d.subVectors(src, CRV.b).normalize());
  // motas de polvo que flotan dentro del haz
  const P = CR.motes.geometry.attributes.position; CR.motes.visible = CR.cone.visible; CR.motes.material.opacity = 0.7 * fade;
  for (let i = 0; i < CR.mr.length; i++) { const m = CR.mr[i], h = (m[0] + t * 0.02 * m[4]) % 1, r = m[2] * Math.tan(ang) * L * h * 0.9, an = m[1] + t * 0.15 * m[4];
    CRV.d.lerpVectors(src, CRV.b, h); P.setXYZ(i, CRV.d.x + Math.cos(an) * r, CRV.d.y + Math.sin(m[3] + t * 0.3) * 0.05, CRV.d.z + Math.sin(an) * r); }
  P.needsUpdate = true;
}
