// ---------------------------------------------------------------- «Lotería de Navidad»: LAS HOJAS DEL CALENDARIO («con un décimo al año…»)
// Hojas de calendario de taco («22 · DICIEMBRE») que se arrancan una tras otra y vuelan hacia arriba dando vueltas mientras el contador sube
// hasta «100.000 AÑOS». calAt(t, { k: 0–1 (cuántas han salido), from: [x,y,z] (de dónde salen), up: altura que suben, op })
const CAL = { N: 70 };
function calTex() { return canvasTex(512, 640, (g, w, h) => {
  g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(80,60,40,.16)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#b3161f'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.09}px Inter`; g.fillText('DICIEMBRE', w / 2, h * 0.1);
  g.fillStyle = '#1d1a17'; g.font = `900 ${h * 0.5}px Inter`; g.fillText('22', w / 2, h * 0.56);
  g.fillStyle = '#b3161f'; g.font = `700 ${h * 0.07}px Inter`; g.fillText('SORTEO DE NAVIDAD', w / 2, h * 0.88);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#d8d0c2'; g.beginPath(); g.arc(w * (0.1 + i * 0.1), h * 0.012, w * 0.012, 0, Math.PI * 2); g.fill(); } }); }
function buildCalendar(parent) { const G = new THREE.Group(); parent.add(G); CAL.G = G;
  const geo = new THREE.PlaneGeometry(0.12, 0.15, 6, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * Math.sin(p.getY(i) / 0.15 * Math.PI));   // hoja un poco curvada
  geo.computeVertexNormals();
  CAL.mat = new THREE.MeshStandardMaterial({ map: calTex(), roughness: 0.8, side: THREE.DoubleSide, transparent: true });
  CAL.mesh = new THREE.InstancedMesh(geo, CAL.mat, CAL.N); CAL.mesh.castShadow = true; CAL.mesh.frustumCulled = false; G.add(CAL.mesh);
  const R = rng(21); CAL.p = Array.from({ length: CAL.N }, () => ({ a: R() * 6.28, r: 0.25 + R() * 0.9, spin: [R() * 8 - 4, R() * 8 - 4, R() * 8 - 4], dz: R() })); return G; }
const _mC = new THREE.Matrix4(), _qC = new THREE.Quaternion(), _eC = new THREE.Euler(), _pC = new THREE.Vector3(), _sC = new THREE.Vector3();
function calAt(t, s) { const k = clamp(s.k ?? 0), F = s.from || [0, 1, 0], up = s.up ?? 2.4; CAL.G.visible = k > 0.001 && (s.op ?? 1) > 0.01; if (!CAL.G.visible) return;
  CAL.mat.opacity = s.op ?? 1;
  for (let i = 0; i < CAL.N; i++) { const P = CAL.p[i], u = clamp(k * 1.6 - i / CAL.N * 0.9), e = eo(u);
    if (u <= 0) { _sC.setScalar(0.0001); _mC.compose(_pC.set(F[0], F[1], F[2]), _qC.identity(), _sC); CAL.mesh.setMatrixAt(i, _mC); continue; }
    _pC.set(F[0] + Math.cos(P.a) * P.r * e, F[1] + up * e + 0.15 * Math.sin(t * 2 + i), F[2] + Math.sin(P.a) * P.r * e * 0.6);
    _eC.set(-Math.PI / 2 * (1 - e) + P.spin[0] * u, P.spin[1] * u, P.spin[2] * u); _qC.setFromEuler(_eC); _sC.setScalar(1 - 0.35 * clamp((u - 0.75) / 0.25));
    _mC.compose(_pC, _qC, _sC); CAL.mesh.setMatrixAt(i, _mC); }
  CAL.mesh.instanceMatrix.needsUpdate = true; }
