// ---------------------------------------------------------------- «Lotería de Navidad»: EL TEATRO
// El escenario del sorteo (genérico): suelo de tablas de madera oscura barnizada, telón de terciopelo rojo con pliegues al fondo, bambalina
// ondulada arriba, embocadura dorada, guirnalda de lucecitas cálidas y conos de luz de los focos. Unidades: metros.
// Escenario: x de −7 a 7, z de −5 (telón) a 3,5 (borde), suelo en y = 0. El patio de butacas (25_crowd.js) está en z > 4, más bajo (y = −1,1).
const STG = { X: 7, Z0: -5.2, Z1: 3.5, H: 8.6, FLOOR: -1.1 };
const GOLD_M = () => new THREE.MeshStandardMaterial({ color: 0xc9973f, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 });
function stageFloorTex() { return canvasTex(1024, 1024, (g, w, h) => {
  const wt = woodTex('#2c1b10', '#160c06', '#4a2f1b', 4).image; g.drawImage(wt, 0, 0, w, h);
  const n = 12; for (let i = 0; i <= n; i++) { const x = i * w / n; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x - 1.5, 0, 3, h); g.fillStyle = 'rgba(255,220,180,0.05)'; g.fillRect(x + 2, 0, 2, h); }
  for (let i = 0; i < n; i++) { const y = hash(i * 7.7) * h; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * w / n, y, w / n, 2); }   // juntas de tabla
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + hash(i * 3.1) * 0.06})`; g.fillRect(hash(i * 1.3) * w, hash(i * 2.7) * h, 1 + hash(i) * 3, 1 + hash(i * 5.1) * 3); }
}); }
function buildStage(parent) { const G = new THREE.Group(); parent.add(G); STG.G = G;
  // suelo barnizado (las tablas van hacia el público)
  const ft = stageFloorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(4, 2.6); ft.anisotropy = 8;
  const floorM = new THREE.MeshPhysicalMaterial({ map: ft, color: 0xc89a78, roughness: 0.5, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.18, envMapIntensity: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * STG.X + 4, STG.Z1 - STG.Z0 + 1, 1, 1), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (STG.Z0 + STG.Z1) / 2 - 0.5); floor.receiveShadow = true; G.add(floor); STG.floor = floor;
  // frente del escenario (hasta el patio de butacas) con un listón dorado
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2 * STG.X + 4, -STG.FLOOR), new THREE.MeshStandardMaterial({ color: 0x120806, roughness: 0.8 })); front.position.set(0, STG.FLOOR / 2, STG.Z1); G.add(front);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(2 * STG.X + 4, 0.06, 0.08), GOLD_M()); lip.position.set(0, -0.03, STG.Z1 + 0.04); G.add(lip);
  // telón de terciopelo: pliegues (seno + algo de azar) y brillo de terciopelo (sheen)
  const cw = 20, chh = 10.5, seg = 420, cg = new THREE.PlaneGeometry(cw, chh, seg, 6), cp = cg.attributes.position, R = rng(11);
  const ph = Array.from({ length: 60 }, () => R() * 6.28);
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), k = Math.floor((x + cw / 2) / 0.62);
    cp.setZ(i, 0.2 * Math.sin((x + cw / 2) / 0.62 * Math.PI * 2 + ph[k % 60] * 0.15) + 0.05 * Math.sin(x * 7.3 + ph[(k + 7) % 60]) * (0.6 + 0.4 * y / chh)); }
  cg.computeVertexNormals();
  { const col = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i) + chh / 2, d = Math.hypot(x / 7.5, (y - 2.6) / 6.5), f = 0.38 + 0.62 * Math.exp(-d * d * 1.4); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; }
    cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x6a0812, vertexColors: true, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xc82434), sheenRoughness: 0.4, envMapIntensity: 1 });
  const curtain = new THREE.Mesh(cg, velvet); curtain.position.set(0, chh / 2 - 0.02, STG.Z0); curtain.receiveShadow = true; G.add(curtain); STG.curtain = curtain;
  // bambalina (cortina corta y ondulada arriba, delante del telón)
  { const vg = new THREE.PlaneGeometry(cw, 1.6, 300, 8), vp = vg.attributes.position;
    for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), y = vp.getY(i), sw = Math.cos((x / 2.2) * Math.PI) ; vp.setY(i, y - (0.35 + 0.35 * sw) * (0.5 - y / 1.6)); vp.setZ(i, 0.12 * Math.sin(x / 0.35 * Math.PI)); }
    vg.computeVertexNormals(); const val = new THREE.Mesh(vg, velvet); val.position.set(0, STG.H - 0.6, STG.Z0 + 0.9); G.add(val); }
  // embocadura dorada: dos columnas y el arco de arriba, con molduras
  const gold = GOLD_M(); STG.gold = gold;
  for (const sx of [-1, 1]) { const col = rbox(0.7, STG.H + 0.5, 0.6, gold, 0.06); col.position.set(sx * (STG.X + 0.35), (STG.H + 0.5) / 2, STG.Z1 - 0.5); G.add(col);
    for (let y = 0.4; y < STG.H; y += 1.1) { const ring = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.07, 0.7), gold); ring.position.set(sx * (STG.X + 0.35), y, STG.Z1 - 0.5); G.add(ring); } }
  const beam = rbox(2 * STG.X + 1.4, 0.9, 0.6, gold, 0.08); beam.position.set(0, STG.H + 0.3, STG.Z1 - 0.5); G.add(beam);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(2 * STG.X + 1.6, 0.08, 0.7), gold); beam2.position.set(0, STG.H - 0.17, STG.Z1 - 0.5); G.add(beam2);
  // guirnalda de lucecitas (catenaria) delante del telón y otra por la embocadura
  const bulbs = [], addString = (x0, x1, y, z, sag, n) => { for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u); bulbs.push(_v(x, y - sag * 4 * u * (1 - u), z)); } };
  addString(-6.6, -0.2, 6.8, STG.Z0 + 1.2, 1.0, 34); addString(0.2, 6.6, 6.8, STG.Z0 + 1.2, 1.0, 34); addString(-6.4, 6.4, 7.9, STG.Z1 - 0.9, 0.5, 60);
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.28).multiplyScalar(2.2), toneMapped: false }), bulbs.length);
  const M4 = new THREE.Matrix4(); bulbs.forEach((p, i) => { M4.makeTranslation(p.x, p.y, p.z); bm.setMatrixAt(i, M4); }); bm.frustumCulled = false; G.add(bm); STG.bulbs = bm;
  { const pg = new THREE.BufferGeometry().setFromPoints(bulbs); const pm = new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.6, 0.25), size: 0.42, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; G.add(pts); STG.glow = pts; }
  // conos de luz de los focos (polvo en el aire): conos aditivos muy suaves
  const coneM = new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, col: { value: new THREE.Color(1.0, 0.78, 0.5) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; uniform vec3 col; varying vec2 vU; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = (1.0 - vU.y) * 0.9 + 0.1; gl_FragColor = vec4(col * 0.05 * k * e * a, 1.0); }' });
  STG.cones = []; for (const [x, z] of [[-3.2, -1.5], [0, -0.5], [3.2, -1.5]]) { const cg2 = new THREE.CylinderGeometry(0.08, 1.6, STG.H, 32, 1, true); cg2.translate(0, -STG.H / 2, 0);
    const c = new THREE.Mesh(cg2, coneM); c.position.set(x * 0.9, STG.H, z); c.rotation.x = 0.06; G.add(c); STG.cones.push(c); }
  STG.coneM = coneM;
  // los focos del teatro (fijos, además de las luces que siguen a lo que mira la cámara): frontal desde la sala, dos laterales ámbar y uno que
  // deja un charco de luz en el telón
  STG.spots = [];
  const spot = (x, y, z, tx, ty, tz, I, col, ang = 0.42) => { const l = new THREE.SpotLight(col, I, 0, ang, 0.75, 2); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); G.add(l, l.target); l.userData.I = I; STG.spots.push(l); return l; };
  spot(0, 9.5, 10, 0, 0.6, -1.2, 900, 0xffdcae, 0.36); spot(-6.5, 8, 2.5, 0, 0.5, -1.5, 260, 0xffb070, 0.45); spot(6.5, 8, 2.5, 0, 0.5, -1.5, 260, 0xffb070, 0.45);
  spot(0, 9, -1.5, 0, 2.6, STG.Z0, 105, 0xff9a6a, 0.55);
  STG.env = darkEnv(['#ffb468', '#ff7a3a', '#ffe0b0'], 0.9); useEnv(G, STG.env, 1);
  STG.envMats = new Set(); G.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial) { m.userData.envBase = m.envMapIntensity; STG.envMats.add(m); } });
  return G; }
// k: intensidad de los conos de luz (0–1); L: intensidad de los focos del teatro (0–1, para oscurecer el escenario: transiciones por oscuridad).
// Con L baja también bajan los reflejos del entorno (del teatro y de la escena) y la luz «a mano» de los papelitos de la montaña; lo que se
// mira sigue iluminado por las luces que siguen a la cámara (lightRig). Llamar después de bgSet.
STG.amb = [];
function stageLook(k = 1, L = 1) { if (STG.coneM) STG.coneM.uniforms.k.value = k * L; for (const l of STG.spots || []) l.intensity = l.userData.I * L;
  const e = lerp(0.15, 1, L); for (const m of STG.envMats || []) m.envMapIntensity = m.userData.envBase * e;
  scene.environmentIntensity *= lerp(0.35, 1, L); const a = lerp(0.08, 1, L); for (const [u, c0] of STG.amb) u.value.copy(c0).multiplyScalar(a); }
