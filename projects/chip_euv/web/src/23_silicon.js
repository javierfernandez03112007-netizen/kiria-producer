// ---------------------------------------------------------------- «Así funciona: el chip»: DE LA ARENA A LA OBLEA
// Todo en el sitio del móvil (debajo de él): los granos de arena caen del chip y forman un montón; el montón se funde (silicio líquido, naranja) dentro de
// un crisol que aparece mientras la cámara se aleja; una semilla toca el baño y sube girando: crece el lingote (método Czochralski), al rojo abajo y gris
// metálico al enfriarse; se tumba, un hilo lo corta en obleas que se separan, y una viene hacia la cámara (espejo con un leve tornasol).
const SIL = { P0: new THREE.Vector3(0, -0.14, 0), N: 5200 };
function buildSilicon(parent) { const G = new THREE.Group(); G.position.copy(SIL.P0); parent.add(G); SIL.G = G;
  // la mesa oscura donde cae la arena
  // (transparente para poder desvanecerla cuando sale el crisol; un poco «hacia atrás» en profundidad para que el baño, a su misma altura, siempre gane)
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.92, metalness: 0.05, envMapIntensity: 0.2, transparent: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.renderOrder = -1; G.add(top); SIL.table = top;
  // granos: icosaedros deformados, tonos de cuarzo (blanco translúcido, beige, ámbar)
  const geo = new THREE.IcosahedronGeometry(0.00085, 0); { const p = geo.attributes.position, R = rng(3); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.75 + R() * 0.5), p.getY(i) * (0.7 + R() * 0.5), p.getZ(i) * (0.75 + R() * 0.5)); geo.computeVertexNormals(); }
  SIL.grainM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, clearcoat: 0.25, emissive: 0xff7a1a, emissiveIntensity: 0, envMapIntensity: 0.45 });
  SIL.grains = new THREE.InstancedMesh(geo, SIL.grainM, SIL.N); SIL.grains.castShadow = true; SIL.grains.receiveShadow = true; SIL.grains.frustumCulled = false; G.add(SIL.grains);
  const R = rng(7), cols = ['#c9a46b', '#b48a55', '#d8c091', '#8f6b44', '#a7865c', '#e2d2b0', '#7a5a3a'], c = new THREE.Color();
  SIL.g = []; for (let i = 0; i < SIL.N; i++) { // destino en el montón (cono de 5 cm de radio y 3,5 cm de alto) y origen (el chip, arriba)
    const r = 0.042 * Math.sqrt(R()), a = R() * Math.PI * 2, h = 0.03 * (1 - r / 0.042) * (0.8 + 0.2 * R()) + 0.001;
    SIL.g.push({ to: [Math.cos(a) * r, h, Math.sin(a) * r], from: [(R() - 0.5) * 0.014, 0.17 + (R() - 0.5) * 0.004, (R() - 0.5) * 0.014 - 0.0026], d: R() * 0.9, rot: [R() * 6, R() * 6, R() * 6], s: 0.7 + R() * 0.6 });
    SIL.grains.setColorAt(i, c.set(cols[i % cols.length])); }
  SIL.grains.instanceColor.needsUpdate = true;
  // el crisol: grafito por fuera, cuarzo blanco por dentro, el baño de silicio fundido y el resplandor
  const CR = new THREE.Group(); G.add(CR); SIL.cr = CR;
  const grM = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.7, metalness: 0.3 }), qzM = new THREE.MeshPhysicalMaterial({ color: 0xf2efe8, roughness: 0.25, transmission: 0, clearcoat: 0.6, emissive: 0xff6a10, emissiveIntensity: 0.15 });
  { const prof = [[0.0, 0], [0.27, 0], [0.3, 0.02], [0.3, 0.2], [0.31, 0.21]].map(([x, y]) => new THREE.Vector2(x, y)); const out = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), grM); CR.add(out);
    const ip = [[0.0, 0.012], [0.25, 0.012], [0.28, 0.03], [0.28, 0.205]].map(([x, y]) => new THREE.Vector2(x, y)); const inn = new THREE.Mesh(new THREE.LatheGeometry(ip, 96), qzM); inn.material.side = THREE.DoubleSide; CR.add(inn); }
  SIL.meltM = new THREE.MeshStandardMaterial({ color: 0x331000, emissive: 0xff7d22, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0.4 });
  SIL.crM = [grM, qzM, SIL.meltM]; SIL.crM.forEach(m => { m.transparent = true; });     // aparecen poco a poco (a la vez que la mesa se va)
  SIL.melt = new THREE.Mesh(new THREE.CircleGeometry(0.275, 96), SIL.meltM); SIL.melt.userData.noShadow = true; SIL.melt.rotation.x = -Math.PI / 2; SIL.melt.position.y = 0.15; CR.add(SIL.melt);
  SIL.meltL = new THREE.PointLight(0xff8a30, 0, 3, 2); SIL.meltL.position.y = 0.4; CR.add(SIL.meltL);
  // la semilla y el lingote (perfil: cuello fino, hombro y cuerpo; se escala en largo al crecer)
  const ING = new THREE.Group(); CR.add(ING); SIL.ing = ING;
  SIL.ingM = new THREE.MeshPhysicalMaterial({ color: 0x7d838c, metalness: 1, roughness: 0.24, clearcoat: 0.5, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 1.0 });
  SIL.ingM.emissiveMap = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffb060'); gr.addColorStop(0.05, '#ff7a20'); gr.addColorStop(0.22, '#7a2200'); gr.addColorStop(0.4, '#000000'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });   // al rojo solo abajo (junto al baño)
  { const prof = [[0.0, 0], [0.15, 0], [0.152, 0.01], [0.152, 0.62], [0.1, 0.7], [0.03, 0.75], [0.008, 0.78], [0.008, 0.95], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
    SIL.ingMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), SIL.ingM); ING.add(SIL.ingMesh); }
  SIL.rod = cyl(0.006, 0.006, 1.4, new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.3 }), 12); SIL.rod.position.y = 0.95 + 0.7; ING.add(SIL.rod);
  // las obleas (discos de 30 cm, pulidos como un espejo, con un leve tornasol) para el corte
  SIL.wafM = new THREE.MeshPhysicalMaterial({ color: 0xb8bfc8, metalness: 1, roughness: 0.04, clearcoat: 1, iridescence: 0.55, iridescenceIOR: 1.5, iridescenceThicknessRange: [300, 600], envMapIntensity: 1.3 });
  // el corte: 14 rodajas del cuerpo del lingote (x de −0,475 a 0,145 con el lingote tumbado). Al cortarse son tan gruesas que juntas SON el lingote (el
  // canto, del mismo metal); luego se separan y adelgazan hasta obleas, con las caras pulidas como un espejo
  SIL.X0 = -0.475; SIL.PITCH = 0.62 / 14;
  SIL.slabM = new THREE.MeshPhysicalMaterial({ color: 0x7d838c, metalness: 1, roughness: 0.24, clearcoat: 0.5, envMapIntensity: 1.0 });
  SIL.waf = []; const WG = new THREE.Group(); CR.add(WG); SIL.wg = WG; const wgeo = new THREE.CylinderGeometry(0.152, 0.152, 1, 96);
  for (let i = 0; i < 14; i++) { const w = new THREE.Mesh(wgeo, [SIL.slabM, SIL.wafM, SIL.wafM]); w.visible = false; WG.add(w); SIL.waf.push(w); }
  SIL.wire = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false })); SIL.wire.visible = false; WG.add(SIL.wire);
  // los hilos de la sierra: uno entre cada dos rodajas, atraviesan el lingote de arriba abajo
  SIL.wireM = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false, transparent: true }); SIL.wires = new THREE.Group(); SIL.wires.visible = false; WG.add(SIL.wires);
  for (let i = 1; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0013, 0.0013, 0.42), SIL.wireM); b.userData.noShadow = true; b.position.x = SIL.X0 + i * SIL.PITCH; SIL.wires.add(b); }
  G.traverse(o => { if (o.isMesh && o !== SIL.grains && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
  SIL.env = darkEnv(['#6c8cff', '#ffffff', '#ffb36a'], 1.4); useEnv(WG, SIL.env, 0.9);
  SIL.slabM.envMap = null; SIL.slabM.envMapIntensity = 1.0; SIL.slabM.needsUpdate = true;     // el canto refleja como el lingote (el entorno del estudio)
  // la punta del lingote (hombro y cuello): al cortarse se separa y sale del cuadro por la derecha (después de useEnv: comparte material con el lingote)
  { const prof = [[0, 0], [0.152, 0], [0.1, 0.08], [0.03, 0.13], [0.008, 0.16], [0.008, 0.33], [0, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
    SIL.cap = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), SIL.ingM); SIL.cap.rotation.z = -Math.PI / 2; SIL.cap.castShadow = SIL.cap.receiveShadow = true; SIL.cap.visible = false; WG.add(SIL.cap); }
  return G; }
const _ms = new THREE.Matrix4(), _qs = new THREE.Quaternion(), _es = new THREE.Euler(), _ps = new THREE.Vector3(), _ss = new THREE.Vector3();
// fall: 0–1 (la arena cae del chip al montón) · melt: 0–1 (se funde) · scale: tamaño del crisol (0 = no está … 1) · grow: 0–1 (crece el lingote)
// cool: 0–1 (se enfría a gris) · tilt: 0–1 (se tumba) · cut: 0–1 (el hilo lo corta y las obleas se separan) · pick: 0–1 (una oblea viene a cámara)
function siliconAt(t, s) { const fall = clamp(s.fall ?? 0), melt = clamp(s.melt ?? 0), sc = s.scale ?? 0, grow = clamp(s.grow ?? 0), cool = clamp(s.cool ?? 0), tilt = clamp(s.tilt ?? 0), cut = clamp(s.cut ?? 0), pick = clamp(s.pick ?? 0);
  SIL.G.visible = s.on !== false;
  // la arena
  SIL.grains.visible = fall > 0.001 && melt < 0.999;
  if (SIL.grains.visible) { for (let i = 0; i < SIL.N; i++) { const g = SIL.g[i], u = clamp((fall * 1.9 - g.d) / 1), e = u * u, land = u >= 1;
      _ps.set(lerp(g.from[0], g.to[0], u), lerp(g.from[1], g.to[1], e), lerp(g.from[2], g.to[2], u));
      const m = eio(clamp(melt * 1.4 - g.d * 0.4)); _ps.y -= m * (g.to[1] + 0.004); _ps.x *= 1 - 0.15 * m; _ps.z *= 1 - 0.15 * m;
      _es.set(g.rot[0] + (land ? 0 : t * 6), g.rot[1], g.rot[2] + (land ? 0 : t * 4)); _qs.setFromEuler(_es); _ss.setScalar(g.s * (u > 0 ? 1 : 0.001) * (1 - 0.6 * m)); _ms.compose(_ps, _qs, _ss); SIL.grains.setMatrixAt(i, _ms); }
    SIL.grains.instanceMatrix.needsUpdate = true; SIL.grainM.emissiveIntensity = 2.2 * eio(melt); SIL.grainM.emissive.setRGB(1, 0.42 + 0.1 * melt, 0.08); }
  // el crisol y el baño: aparecen al fundirse (escalan desde el tamaño del montón)
  const keep = pick > 0.25;                          // al venir la oblea a cámara, se quita lo demás (va a entrar en la máquina)
  SIL.cr.children.forEach(o => { if (o !== SIL.wg) o.visible = !keep; });
  // (el crisol aparece poco a poco mientras la mesa de la arena se desvanece; cr = 0–1)
  const cr = clamp(s.cr ?? (sc > 0.02 ? 1 : 0)), CS = 0.42;
  SIL.cr.visible = sc > 0.001 && cr > 0.002; SIL.cr.scale.setScalar(Math.max(0.001, sc)); SIL.cr.position.y = -0.15 * sc;
  SIL.crM.forEach(m => { m.opacity = cr; m.depthWrite = cr > 0.5; }); SIL.table.visible = cr < 0.998; SIL.table.material.opacity = 1 - cr; SIL.table.material.depthWrite = cr < 0.5;
  SIL.meltM.emissiveIntensity = 2.4 * (1 - 0.3 * cool) * (0.92 + 0.08 * Math.sin(t * 7)); SIL.meltL.intensity = 4 * sc * (1 - cool * 0.5) * cr;
  // el lingote: la semilla baja colgada de su varilla, toca el baño y el lingote crece hacia arriba (primero fino como la semilla, luego con todo su grosor)
  const seed = clamp(s.seed ?? 1), ingOn = (grow > 0.001 || (s.seed ?? 0) > 0.001) && pick < 0.999; SIL.ing.visible = ingOn;
  if (ingOn) { const L = eio(grow), tl = eio(tilt), rs = lerp(0.055, 1, ss(clamp(L / 0.32))); SIL.ingMesh.scale.set(rs, Math.max(0.02, L), rs); SIL.ingM.emissiveIntensity = 1.6 * (1 - cool);
    if (tilt <= 0) { SIL.ing.position.set(0, 0.15, 0); SIL.ingMesh.position.y = 0; SIL.ing.rotation.set(0, t * 0.6, 0); }          // crece desde el baño, girando
    else { SIL.ing.position.set(0, 0.15 + 0.475 + 0.075 * tl, 0); SIL.ingMesh.position.y = -0.475; SIL.ing.rotation.set(0, 0, -Math.PI / 2 * tl); }   // se tumba por su centro
    SIL.rod.position.y = 0.95 * L + 0.7 + 0.3 * (1 - eio(seed)) / Math.max(0.05, sc); SIL.rod.visible = tilt <= 0; SIL.ingMesh.visible = grow > 0.001 && cut < CS; }
  // el corte: los hilos de la sierra atraviesan el lingote de arriba abajo; entonces el lingote ya son 14 rodajas que se separan como un abanico y
  // adelgazan hasta obleas; la punta sale por la derecha y la oblea del medio viene a cámara
  const n = SIL.waf.length, fan = clamp((cut - CS) / (1 - CS)); SIL.wire.visible = false;
  SIL.wg.position.set(0, 0.7, 0); SIL.wg.rotation.y = 0;
  SIL.wires.visible = cut > 0.001 && cut < 0.48; SIL.wires.position.y = lerp(0.2, -0.2, clamp((cut - 0.06) / 0.34)) - 0.05 * clamp((cut - 0.4) / 0.08); SIL.wireM.opacity = clamp(cut / 0.06) * (1 - clamp((cut - 0.4) / 0.08));
  SIL.cap.visible = cut >= CS && pick < 0.999; SIL.cap.position.set(0.145 + 0.6 * eio(clamp(fan / 0.6)), 0, 0);
  SIL.waf.forEach((w, i) => { w.visible = cut >= CS; if (!w.visible) return; const k = eio(clamp(fan * 1.3 - i * 0.012)), x = lerp(SIL.X0 + (i + 0.5) * SIL.PITCH, (i - (n - 1) / 2) * 0.05, k);
    w.scale.set(1, lerp(SIL.PITCH * 0.999, 0.012, k), 1); w.rotation.set(0, 0, Math.PI / 2 + (i - (n - 1) / 2) * 0.06 * k); w.position.set(x, 0, 0);
    if (i === Math.floor(n / 2)) { const p = eio(clamp(pick * 1.6)), ld = eio(clamp((pick - 0.62) / 0.38));      // viene a cámara (de cara) y luego baja de canto: «entra en la máquina»
      w.position.set(lerp(x, 0, p), lerp(0, 0.1, p) - 0.75 * ld, lerp(0, 0.32, p)); w.rotation.set(lerp(0, Math.PI / 2, p) - Math.PI / 2 * 0.9 * ld, 0, lerp(Math.PI / 2, 0, p)); } }); }
