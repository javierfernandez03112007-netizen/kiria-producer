// ---------------------------------------------------------------- «Lotería de Navidad»: LAS MONEDAS
// Moneda genérica de «1 €» de diseño PROPIO (nunca el de verdad): centro plateado, corona de latón dorado, Ø 23 mm × 2,3 mm, canto estriado fino.
// El relieve va dibujado en un lienzo (cara A: un «1» grande con el «€» y un anillo de 16 estrellas; cara B: un sol de rayos y un anillo de perlas)
// con desgaste: suciedad en los huecos, puntos altos pulidos y rayitas (color y rugosidad). Mesita redonda de madera oscura con tapete de
// terciopelo rojo (tapa a 0,95 m) en (0, 1,0), delante en el centro del escenario.
// coinsAt(t, s), s = { table 0–1 (la mesita), pos [x,y,z] (dónde está la pila; por defecto sobre la mesa), from [x,y,z] (de dónde salen: el décimo),
//   stack 0–1 (las 20 vuelan desde «from» y se apilan una a una), split 0–1 (0–0,5: las 14 de arriba se deslizan a pos − 8 cm en x; 0,5–1: las 6
//   de abajo a pos + 8 cm; splitL / splitR, 0–1, para moverlas por separado; gap: la separación, 0,08 m), vanish 0–1 (las 7 de arriba se deshacen en
//   polvo dorado: quedan 13), fly 0–1 (las 13 vuelan una tras otra en arco, girando, hasta «target» y desaparecen allí; en el aire crecen hasta
//   flyScale, 2 por defecto, para leerse de lejos), target [x,y,z] (por defecto, las manos del elegido: crowdSpot(); también vale un estado del
//   público { cheer, who }), rain 0–1 (lluvia de 700 monedas sobre x −3..3, z −3..−1: es el AVANCE de la lluvia, pensado para ≈ 2,9 s; al llegar a 1 quedan
//   todas en el suelo; rainScale: su tamaño, 2 por defecto, para que en planos generales se lean como monedas), floor (altura donde caen: número o
//   función (x, z) → y; 0 por defecto), dim 0–1 (el oro se apaga) }
const CN = { R: 0.0115, T: 0.0023, N: 20, NR: 700, TOP: 0.95, X: 0, Z: 1.0, RAIN_T: 2.9, SPLIT: 0.08, U: { glow: { value: new THREE.Color(3.2, 1.6, 0.35) } } };
const CN_NOISE = `float cnH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cnNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cnH(i), cnH(i + vec3(1., 0., 0.)), f.x), mix(cnH(i + vec3(0., 1., 0.)), cnH(i + vec3(1., 1., 0.)), f.x), f.y),
    mix(mix(cnH(i + vec3(0., 0., 1.)), cnH(i + vec3(1., 0., 1.)), f.x), mix(cnH(i + vec3(0., 1., 1.)), cnH(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
`;
// ---- las texturas (atlas 2048 × 1280): cara A en (512, 512), cara B en (1536, 512), radio 490 px; el canto en la franja y = 1056–1248
function CNtex() {
  const AW = 2048, AH = 1280, FR = 490, E0 = 1056, E1 = 1248, lv = v => `rgb(${v},${v},${v})`;
  const C2 = (w, h) => { const c = cnv(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };      // lienzos en la CPU (rápidos de leer y de difuminar)
  const hc = C2(AW, AH), g = hc.getContext('2d'); g.fillStyle = lv(128); g.fillRect(0, 0, AW, AH);
  // relieve suave: las formas de un grupo se pintan una vez en una capa y la capa se pega dos veces (pared difuminada + meseta)
  const lay = C2(AW, AH), lg = lay.getContext('2d');
  const relief = (draw, hi = 206) => { for (const [v, b] of [[hi - 26, 2.6], [hi, 0.7]]) { lg.clearRect(0, 0, AW, AH); lg.fillStyle = lg.strokeStyle = lv(v); draw(lg); g.save(); g.filter = `blur(${b}px)`; g.drawImage(lay, 0, 0); g.restore(); } };
  const ring = (cx, rho, w, v) => { lg.clearRect(0, 0, AW, AH); lg.strokeStyle = lv(v); lg.lineWidth = w; lg.beginPath(); lg.arc(cx, 512, rho * FR, 0, 7); lg.stroke(); g.save(); g.filter = 'blur(0.9px)'; g.drawImage(lay, 0, 0); g.restore(); };
  const star = (c, x, y, r, rot, n = 5, k = 0.42) => { c.moveTo(x + Math.sin(rot) * r, y - Math.cos(rot) * r); for (let i = 1; i < 2 * n; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); };
  // cara A: «1» grande y «€» (abajo a la derecha), anillo de 16 estrellas en la corona, filete junto al listel y la junta de los dos metales
  relief(c => { c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '900 430px Inter'; c.fillText('1', 512 - 58, 512 + 156); c.font = '900 175px Inter'; c.fillText('€', 512 + 128, 512 + 156); });
  relief(c => { c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; star(c, 512 + Math.sin(a) * 0.795 * FR, 512 - Math.cos(a) * 0.795 * FR, 0.052 * FR, a); } c.fill(); }, 200);
  ring(512, 0.877, 5, 178);
  // cara B: sol de 36 rayos, botón central con una estrella de 8 puntas grabada y anillo de 40 perlas
  relief(c => { c.beginPath(); for (let k = 0; k < 36; k++) { const a0 = k / 36 * Math.PI * 2, a1 = a0 + Math.PI / 36; c.moveTo(1536 + Math.sin(a0) * 0.15 * FR, 512 - Math.cos(a0) * 0.15 * FR);
    c.lineTo(1536 + Math.sin(a0) * 0.645 * FR, 512 - Math.cos(a0) * 0.645 * FR); c.lineTo(1536 + Math.sin(a1) * 0.645 * FR, 512 - Math.cos(a1) * 0.645 * FR); c.lineTo(1536 + Math.sin(a1) * 0.15 * FR, 512 - Math.cos(a1) * 0.15 * FR); c.closePath(); } c.fill(); }, 178);
  relief(c => { c.beginPath(); c.arc(1536, 512, 0.115 * FR, 0, 7); c.fill(); }, 204);
  lg.clearRect(0, 0, AW, AH); lg.fillStyle = lv(150); lg.beginPath(); star(lg, 1536, 512, 0.085 * FR, 0, 8, 0.45); lg.fill(); g.save(); g.filter = 'blur(0.8px)'; g.drawImage(lay, 0, 0); g.restore();
  relief(c => { c.beginPath(); for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = 1536 + Math.sin(a) * 0.795 * FR, y = 512 - Math.cos(a) * 0.795 * FR; c.moveTo(x + 0.024 * FR, y); c.arc(x, y, 0.024 * FR, 0, 7); } c.fill(); }, 200);
  ring(1536, 0.877, 5, 178);
  for (const cx of [512, 1536]) ring(cx, 0.7, 6, 72);
  // canto: estrías finas (128 en la vuelta: encajan sin costura)
  for (let x = 0; x < AW; x++) { const c = Math.cos(x / 16 * Math.PI * 2), v = 128 + 78 * Math.sign(c) * Math.pow(Math.abs(c), 0.55); g.fillStyle = lv(Math.round(v)); g.fillRect(x, E0, 1, E1 - E0); }
  const nrm = CNnormal(hc, 4.2);
  // desgaste: huecos (más bajos que su entorno) sucios y mates, puntos altos pulidos, manchas suaves y rayitas
  const bc = C2(AW, AH), bg = bc.getContext('2d'); bg.filter = 'blur(6px)'; bg.drawImage(hc, 0, 0);
  const sc = C2(AW, AH), sg = sc.getContext('2d'), R = rng(41); sg.lineCap = 'round';
  for (let i = 0; i < 320; i++) { const cx = i % 2 ? 512 : 1536, a = R() * 6.283, r = Math.sqrt(R()) * FR, x = cx + Math.sin(a) * r, y = 512 - Math.cos(a) * r, L = 12 + R() * 110, b = R() * 6.283;
    sg.strokeStyle = `rgba(255,255,255,${0.2 + R() * 0.6})`; sg.lineWidth = 0.6 + R() * 1.4; sg.beginPath(); sg.moveTo(x, y);
    sg.quadraticCurveTo(x + Math.cos(b) * L * 0.5 + (R() - 0.5) * 14, y + Math.sin(b) * L * 0.5 + (R() - 0.5) * 14, x + Math.cos(b) * L, y + Math.sin(b) * L); sg.stroke(); }
  const H0 = g.getImageData(0, 0, AW, AH).data, B0 = bg.getImageData(0, 0, AW, AH).data, S0 = sg.getImageData(0, 0, AW, AH).data, NZ = noise2(rng(43), 256, 160, 5);
  const cc = C2(AW, AH), cg = cc.getContext('2d'), ci = cg.createImageData(AW, AH), rc = C2(AW, AH), rg = rc.getContext('2d'), ri = rg.createImageData(AW, AH);
  const GD = [231, 192, 116], SV = [212, 211, 206]; let sd = 12345;
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) { const i = (y * AW + x) * 4, fx = x < 1024 ? 512 : 1536, d = Math.sqrt((x - fx) * (x - fx) + (y - 512) * (y - 512)) / FR;
    const silver = y < 1024 && d < 0.7, base = silver ? SV : GD, r0 = y >= 1024 ? 0.3 : silver ? 0.27 : 0.23;
    const h = H0[i] / 255, b = B0[i] / 255, cav = clamp((b - h) * 6), peak = clamp((h - b) * 5), n = NZ[((y >> 3) % 160) * 256 + ((x >> 3) % 256)] - 0.5, s = S0[i + 3] / 255;
    sd = (sd * 1103515245 + 12345) & 0x7fffffff; const fr = sd / 0x7fffffff - 0.5;
    const k = (1 - cav * 0.6) * (1 + peak * 0.12) * (1 + n * 0.16 + fr * 0.03) * (1 - s * 0.05);
    ci.data[i] = Math.min(255, base[0] * k); ci.data[i + 1] = Math.min(255, base[1] * k); ci.data[i + 2] = Math.min(255, base[2] * k); ci.data[i + 3] = 255;
    const ro = clamp(r0 + cav * 0.4 - peak * 0.1 + n * 0.14 + s * 0.14 + fr * 0.05, 0.08, 1) * 255; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = ro; ri.data[i + 3] = 255; }
  cg.putImageData(ci, 0, 0); rg.putImageData(ri, 0, 0);
  const map = texOf(cc), rough = texOf(rc); rough.colorSpace = THREE.NoColorSpace;
  return { map, nrm, rough };
}
// mapa de normales a partir de la altura (como normalFrom, pero sin llamadas por píxel: el atlas es grande)
function CNnormal(hc, k) { const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, c = cnv(w, h), g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(w, h), D = im.data;
  for (let y = 0; y < h; y++) { const y0 = ((y + h - 1) % h) * w, y1 = ((y + 1) % h) * w, yc = y * w;
    for (let x = 0; x < w; x++) { const x0 = (x + w - 1) % w, x1 = (x + 1) % w, dx = (src[(yc + x1) * 4] - src[(yc + x0) * 4]) / 255 * k, dy = (src[(y1 + x) * 4] - src[(y0 + x) * 4]) / 255 * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (yc + x) * 4;
      D[i] = (-dx * l * 0.5 + 0.5) * 255; D[i + 1] = (dy * l * 0.5 + 0.5) * 255; D[i + 2] = (l * 0.5 + 0.5) * 255; D[i + 3] = 255; } }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
// ---- la moneda: un perfil torneado (cara B, canto, cara A); las juntas van repetidas para tener aristas y coordenadas de textura aparte.
// Las caras llevan coordenadas planas (atlas) y el canto, la franja de las estrías. lo = versión ligera (lluvia); ring = solo listel y canto (la
// moneda con otra encima: su cara no se ve, y con la profundidad logarítmica no hay descarte temprano: pintarla sería trabajo perdido)
function CNgeo(seg, lo, ring) {
  const R = CN.R, h = CN.T / 2, hf = h - 0.00015;
  let F = lo ? [[0, h - 0.00008], [0.93, h], [1, h - 0.0003]] : [[0, hf], [0.904, hf], [0.915, h - 0.00004], [0.925, h], [0.975, h], [0.99, h - 0.00008], [0.998, h - 0.0002], [1, h - 0.00032]];
  if (ring) F = F.slice(1);
  const nb = F.length, bot = F.map(([r, y]) => [r * R, -y]), top = F.slice().reverse().map(([r, y]) => [r * R, y]);
  const pts = [...bot, bot[nb - 1], top[0], ...top], np = pts.length;
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), P = g.attributes.position, UV = g.attributes.uv;
  for (let i = 0; i <= seg; i++) for (let j = 0; j < np; j++) { const k = i * np + j, x = P.getX(k), y = P.getY(k), z = P.getZ(k);
    if (j < nb) UV.setXY(k, 0.75 - x / R * 0.23926, 0.6 - z / R * 0.38281);                 // cara B (abajo)
    else if (j >= nb + 2) UV.setXY(k, 0.25 + x / R * 0.23926, 0.6 - z / R * 0.38281);       // cara A (arriba)
    else UV.setXY(k, i / seg, 0.025 + (y + h) / (2 * h) * 0.15); }                           // canto
  return g;
}
// se deshace: ruido 3D en el espacio de la moneda; lo que queda por debajo del umbral se descarta y el borde brilla (polvo dorado)
function CNdissolve(m) {
  m.onBeforeCompile = sh => { sh.uniforms.cnGlow = CN.U.glow;
    sh.vertexShader = 'attribute float aDis;\nvarying float vDis;\nvarying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDis = aDis; vLoc = position;');
    sh.fragmentShader = 'varying float vDis;\nvarying vec3 vLoc;\nuniform vec3 cnGlow;\n' + CN_NOISE + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float cnE = 0.0; if (vDis > 0.0) { float n = cnNoise(vLoc * 1300.0) * 0.65 + cnNoise(vLoc * 4100.0) * 0.35, th = vDis * 1.2 - 0.1; if (n < th) discard; cnE = 1.0 - smoothstep(0.0, 0.07, n - th); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cnGlow * cnE * cnE;'); };
  m.customProgramCacheKey = () => 'cnDis';
}
// ---- la mesita: pie torneado de madera oscura, tablero con canto moldurado, tapete de terciopelo rojo (abombado en el borde) y un cordón dorado
function CNplanarUV(g, s) { const P = g.attributes.position, UV = g.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, P.getX(i) / s + 0.5, P.getZ(i) / s + 0.5); return g; }
function CNtable() { const G = new THREE.Group(), T = CN.TOP;
  const wt = woodTex('#2c180c', '#120802', '#523019', 9); wt.center.set(0.5, 0.5); wt.rotation = Math.PI / 2; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 1);
  const wood = new THREE.MeshStandardMaterial({ map: wt, color: 0x9a7a66, roughness: 0.34, envMapIntensity: 0.4 });
  // (sin las caras que quedan tapadas: el plato del pie bajo el tablero y el fondo del hueco bajo el terciopelo)
  const ped = lathe([[0.001, 0], [0.18, 0], [0.188, 0.01], [0.182, 0.026], [0.15, 0.04], [0.09, 0.052], [0.062, 0.075], [0.056, 0.1], [0.07, 0.118], [0.07, 0.13], [0.046, 0.15], [0.04, 0.2],
    [0.033, 0.45], [0.03, 0.62], [0.036, 0.69], [0.052, 0.71], [0.052, 0.725], [0.036, 0.745], [0.032, 0.84], [0.05, 0.86], [0.11, T - 0.05]], 48, wood); G.add(ped);
  const top = lathe([[0.001, T - 0.05], [0.205, T - 0.05], [0.232, T - 0.046], [0.243, T - 0.034], [0.244, T - 0.02], [0.238, T - 0.01], [0.226, T - 0.006], [0.214, T - 0.006], [0.211, T - 0.012]], 72, wood); G.add(top);
  // terciopelo: brillo de terciopelo (sheen) y pelo fino (mapa de relieve de ruido)
  const nc = cnv(256, 256), ng = nc.getContext('2d'), id = ng.createImageData(256, 256), NZ = noise2(rng(19), 256, 256, 6), R = rng(23);
  for (let i = 0; i < 256 * 256; i++) { const v = 196 + NZ[i] * 40 + R() * 22; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = Math.min(255, v); id.data[i * 4 + 3] = 255; } ng.putImageData(id, 0, 0);
  const vt = texOf(nc, [6, 6]);
  // (terciopelo barato: material estándar con el brillo de terciopelo a ras —más luz donde la superficie se ve de canto— en vez de «sheen»)
  const velvet = new THREE.MeshLambertMaterial({ color: 0x33060c, map: vt });
  velvet.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float g = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * 1.1; reflectedLight.directDiffuse *= 1.0 + g; reflectedLight.indirectDiffuse *= 1.0 + g; }`); };
  velvet.customProgramCacheKey = () => 'cnVelvet';
  const vel = lathe([[0, T - 0.012], [0.206, T - 0.012], [0.2105, T - 0.0075], [0.209, T - 0.003], [0.203, T - 0.0006], [0.19, T], [0, T]], 72, velvet); CNplanarUV(vel.geometry, 0.42); G.add(vel);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.2115, 0.0034, 8, 96), GOLD_M()); cord.rotation.x = Math.PI / 2; cord.position.y = T - 0.0075; cord.castShadow = true; G.add(cord);
  G.position.set(CN.X, 0, CN.Z); G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return G;
}
// ---- puntos que brillan (destellos de las monedas, polvo dorado, estelas): tamaño en metros (con un mínimo en píxeles), color HDR, suma de luz
// (cut > 0: se recorta el borde y escribe profundidad, para que el desenfoque de cámara no lo tome por fondo)
function CNpoints(n, map, cut = 0) {
  const g = new THREE.BufferGeometry(), A = { pos: new Float32Array(n * 3), size: new Float32Array(n), col: new Float32Array(n * 3), n: 0 };
  g.setAttribute('position', new THREE.BufferAttribute(A.pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(A.size, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(A.col, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, uH: { value: H * PR / 2 }, minPx: { value: 1.6 * PR }, maxPx: { value: 160 * PR }, cut: { value: cut } }, transparent: true, depthWrite: cut > 0, blending: THREE.AdditiveBlending,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aSize; attribute vec3 aCol; uniform float uH, minPx, maxPx; varying vec3 vCol;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float px = aSize * projectionMatrix[1][1] * uH / max(1e-4, -mv.z); vCol = aCol * (px < minPx ? px * px / (minPx * minPx) : 1.0);
  gl_PointSize = clamp(px, minPx, maxPx);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
uniform sampler2D map; uniform float cut; varying vec3 vCol;
void main(){
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(map, gl_PointCoord); if (t.a < cut) discard; gl_FragColor = vec4(vCol * t.rgb * t.a, 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; p.userData = A;
  A.put = (x, y, z, s, r, gg, b) => { if (A.n >= n) return; const i = A.n++; A.pos[i * 3] = x; A.pos[i * 3 + 1] = y; A.pos[i * 3 + 2] = z; A.size[i] = s; A.col[i * 3] = r; A.col[i * 3 + 1] = gg; A.col[i * 3 + 2] = b; };
  A.begin = () => { A.n = 0; };
  A.end = () => { g.setDrawRange(0, A.n); for (const k of ['position', 'aSize', 'aCol']) g.attributes[k].needsUpdate = true; p.visible = A.n > 0; };
  return p;
}
function CNflareTex() { return canvasTex(128, 128, (g, w, h) => { const c = w / 2, r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,.55)'); r.addColorStop(0.35, 'rgba(255,255,255,.08)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (const [a, L, wd, op] of [[0, 1, 2.2, 0.9], [Math.PI / 2, 1, 2.2, 0.9], [Math.PI / 4, 0.55, 1.4, 0.35], [-Math.PI / 4, 0.55, 1.4, 0.35]]) { g.save(); g.translate(c, c); g.rotate(a);
    const lg = g.createLinearGradient(-c * L, 0, c * L, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${op})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(-c * L, -wd / 2, 2 * c * L, wd); g.restore(); } }); }
function CNdotTex() { return canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }); }

function buildCoins(parent) { const G = new THREE.Group(); parent.add(G); CN.G = G;
  const T = CNtex(); CN.texs = T;
  CN.mat = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.nrm, roughnessMap: T.rough, metalness: 1, roughness: 1, envMapIntensity: 1.35 }); CNdissolve(CN.mat);
  CN.matR = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.nrm, roughnessMap: T.rough, metalness: 1, roughness: 1, envMapIntensity: 1.6 });
  CN.table = CNtable(); G.add(CN.table); CN.tk = 1;
  // las 20 monedas de la historia (detalladas) y las de la lluvia (ligeras)
  const gh = CNgeo(96, false); CN.dis = new THREE.InstancedBufferAttribute(new Float32Array(CN.N), 1); gh.setAttribute('aDis', CN.dis);
  CN.hero = new THREE.InstancedMesh(gh, CN.mat, CN.N); CN.hero.castShadow = CN.hero.receiveShadow = true; CN.hero.frustumCulled = false; G.add(CN.hero);
  const gr = CNgeo(96, false, true); gr.setAttribute('aDis', new THREE.InstancedBufferAttribute(new Float32Array(CN.N), 1));      // las tapadas: solo listel y canto
  CN.heroR = new THREE.InstancedMesh(gr, CN.mat, CN.N); CN.heroR.castShadow = CN.heroR.receiveShadow = true; CN.heroR.frustumCulled = false; G.add(CN.heroR);
  CN.st = Array.from({ length: CN.N }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0, dis: 0 }));
  CN.rain = new THREE.InstancedMesh(CNgeo(20, true), CN.matR, CN.NR); CN.rain.castShadow = true; CN.rain.receiveShadow = true; CN.rain.frustumCulled = false; G.add(CN.rain);
  // sombra de contacto (oclusión) bajo la moneda de abajo de cada montón
  const bt = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.75)'); r.addColorStop(0.42, 'rgba(0,0,0,0.6)'); r.addColorStop(0.62, 'rgba(0,0,0,0.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const bgeo = new THREE.PlaneGeometry(1, 1); bgeo.rotateX(-Math.PI / 2);
  CN.blob = new THREE.InstancedMesh(bgeo, new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), CN.N); CN.blob.frustumCulled = false; CN.blob.renderOrder = 2; G.add(CN.blob);
  CN.glint = CNpoints(CN.N + CN.NR + 40, CNflareTex()); G.add(CN.glint);
  CN.dust = CNpoints(900, CNdotTex(), 0.3); G.add(CN.dust);
  // azar fijo de cada moneda: desplazamiento en la pila, giro, eje y vueltas del vuelo, separación al salir del décimo
  const R = rng(77); CN.h = Array.from({ length: CN.N }, () => ({ jx: (R() - 0.5) * 0.0008, jz: (R() - 0.5) * 0.0008, yaw: R() * 6.283, ax: R() * 6.283, turns: 2 + 2 * Math.floor(R() * 2),
    bx: (R() - 0.5) * 2, bz: (R() - 0.5) * 2, jx2: (R() - 0.5) * 0.0008, jz2: (R() - 0.5) * 0.0008, sg: R() < 0.5 ? -1 : 1, sp: R(), dust: rng(100 + Math.floor(R() * 1e6)) }));
  for (const c of CN.h) { c.D = Array.from({ length: 60 }, () => { const r = c.dust; return [Math.sqrt(r()) * CN.R, r() * 6.283, (r() - 0.5) * CN.T, r(), 0.6 + r() * 0.9, (r() - 0.5) * 2, r() * 6.283, 0.4 + r() * 0.9]; }); }
  for (const i of [5, 12, 19]) CN.h[i].yaw = (CN.h[i].yaw - Math.PI) * 0.03;      // la de arriba de cada montón, con el «1 €» de cara (mirando desde +z)
  const Q = rng(91); CN.r = Array.from({ length: CN.NR }, () => { const u = Q(), v = Q(), ax = Q() * 6.283;
    return { x: (u + Q() + Q() - 1.5) / 1.5 * 3.2, z: -2 + (v + Q() - 1) * 1.05, y0: 8.8 + Q() * 1.6, vt: 9 + Q() * 3, del: Math.pow(Q(), 0.8) * 0.8, axx: Math.cos(ax), axz: Math.sin(ax), w: 9 + Q() * 14,
      flip: Q() < 0.5 ? 0 : 1, yaw: Q() * 6.283, vx: (Q() - 0.5) * 0.7, vz: (Q() - 0.5) * 0.5, wa: Q() * 6.283, b1: 0.03 + Q() * 0.05, sp: Q() }; });
  CN.floorKey = null; return G;
}
const CNV = { p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), pos: new THREE.Vector3(), from: new THREE.Vector3(), tgt: new THREE.Vector3(),
  n: new THREE.Vector3(), v: new THREE.Vector3(), l: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), ax: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), cam: new THREE.Vector3(), key: new THREE.Vector3(), h: new THREE.Vector3(), zero: new THREE.Matrix4().makeScale(0, 0, 0) };
// un destello va un poco por delante de su moneda (hacia la cámara) para que la propia moneda no lo tape
function CNglint(G, p, s, r, g, b) { CNV.h.subVectors(CNV.cam, p).normalize().multiplyScalar(0.02).add(p); G.put(CNV.h.x, CNV.h.y, CNV.h.z, s, r, g, b); }
// fundido de la mesa (solo cambia los materiales cuando cambia k)
function CNfade(G, k) { G.traverse(o => { if (!o.material) return; const m = o.material; m.transparent = k < 0.999; m.opacity = k; m.depthWrite = k > 0.5; }); }
// destello de una moneda: cuánto refleja la luz principal (o la del techo) hacia la cámara según hacia dónde mira su cara (n)
function CNspark(p, n, sharp) { const V = CNV; V.v.subVectors(V.cam, p).normalize(); V.l.subVectors(V.key, p).normalize().add(V.v).normalize();
  const a = Math.abs(n.dot(V.l)), b = Math.abs(n.dot(V.h.copy(V.v).add(V.up).normalize())); return Math.pow(a, sharp) + 0.5 * Math.pow(b, sharp * 1.5); }
// altura del suelo de la lluvia (número o función), calculada una vez por moneda
function CNfloor(f) { if (f === CN.floorKey) return; CN.floorKey = f; const g = 9.8;
  for (const c of CN.r) { c.yg = typeof f === 'function' ? f(c.x, c.z) : (f ?? 0); const dh = Math.max(0.01, c.y0 - c.yg - CN.T / 2); c.tf = c.vt / g * Math.acosh(Math.exp(dh * g / (c.vt * c.vt))); } }

function coinsAt(t, s) { const V = CNV, N = CN.N, Tk = CN.T;
  cam.getWorldPosition(V.cam); V.key.copy(S.L && S.L.key.intensity > 0 ? S.L.key.position : V.a.set(-3, 9, 6));
  // la mesa
  const tk = clamp(s.table ?? 1); CN.table.visible = tk > 0.002; if (Math.abs(tk - CN.tk) > 1e-4) { CN.tk = tk; CNfade(CN.table, tk); }
  const dim = clamp(s.dim ?? 0); CN.mat.color.setScalar(1 - 0.78 * dim); CN.matR.color.setScalar(1 - 0.78 * dim); const gk = 1 - dim;
  const pos = Array.isArray(s.pos) ? V.pos.set(s.pos[0], s.pos[1], s.pos[2]) : V.pos.set(CN.X, CN.TOP, CN.Z);
  const from = Array.isArray(s.from) ? V.from.set(s.from[0], s.from[1], s.from[2]) : V.from.copy(pos).add(V.a.set(0, 0.22, 0));
  const fly = clamp(s.fly ?? 0), vanish = clamp(s.vanish ?? (fly > 0 ? 1 : 0)), split = clamp(s.split ?? 0), gap = s.gap ?? CN.SPLIT, fsc = s.flyScale ?? 2;
  const sL = clamp(s.splitL ?? split * 2), sR = clamp(s.splitR ?? split * 2 - 1), stack = clamp(s.stack ?? (sL > 0 || sR > 0 || vanish > 0 || fly > 0 ? 1 : 0));
  // a dónde vuelan: un punto, o las manos del elegido (crowdSpot con el estado del público)
  if (Array.isArray(s.target)) V.tgt.set(s.target[0], s.target[1], s.target[2]);
  else if (typeof crowdSpot === 'function') V.tgt.copy(crowdSpot(s.target && typeof s.target === 'object' ? s.target : (window.LAB && typeof labOf === 'function' ? labOf(t).crowd : undefined)));
  else V.tgt.set(0, 0.6, 9);
  const G = CN.glint.userData, D = CN.dust.userData; G.begin(); D.begin();
  // ---- las 20 monedas de la historia
  const DS = 0.3, FD = 0.32;
  for (let i = 0; i < N; i++) { const c = CN.h[i]; let vis = true, dis = 0, sc = 1, flying = false;
    V.p.set(pos.x + c.jx, pos.y + (i + 0.5) * Tk - 0.0002, pos.z + c.jz); V.q.setFromAxisAngle(V.up, c.yaw);
    // 1) salen del décimo y se apilan una a una (arco con un poco de vuelo hacia un lado; giran en el aire y caen planas)
    const a0 = i * (1 - DS) / (N - 1), u = clamp((stack - a0) / DS);
    if (u <= 0) vis = false;
    else if (u < 1) { const e = 1 - (1 - u) * (1 - u); V.c.set((from.x + V.p.x) / 2 + c.bx * 0.045, Math.max(from.y, V.p.y) + 0.07, (from.z + V.p.z) / 2 + c.bz * 0.03);
      V.a.copy(from).multiplyScalar((1 - e) * (1 - e)).addScaledVector(V.c, 2 * e * (1 - e)).addScaledVector(V.p, e * e); V.p.copy(V.a);
      V.ax.set(Math.cos(c.ax), 0, Math.sin(c.ax)); V.q2.setFromAxisAngle(V.ax, (1 - e) * Math.PI * c.turns); V.q.premultiply(V.q2); sc = eo(clamp(u / 0.22)); flying = true; }
    // 2) el reparto: las 14 de arriba se deslizan a la izquierda (se salen de la pila y caen a la mesa), las 6 de abajo a la derecha
    if (vis && i >= 6 && sL > 0) { const l = i - 6, w = eio(clamp((sL - l * 0.012) / (1 - 13 * 0.012))), dx = gap * w, y1 = pos.y + (l + 0.5) * Tk - 0.0002;
      const drop = clamp((dx - CN.R * 1.05) / 0.022); V.p.x = lerp(V.p.x, pos.x - gap + c.jx2, w); V.p.z = lerp(V.p.z, pos.z + c.jz2, w);
      V.p.y = lerp(V.p.y, y1, drop * drop); V.q.setFromAxisAngle(V.up, c.yaw + 0.25 * c.sg * w); }
    if (vis && i < 6 && sR > 0) { const w = eio(clamp((sR - i * 0.02) / 0.9)); V.p.x = lerp(V.p.x, pos.x + gap + c.jx2, w); V.p.z = lerp(V.p.z, pos.z + c.jz2, w); V.q.setFromAxisAngle(V.up, c.yaw - 0.2 * c.sg * w); }
    // 3) las 7 de arriba se deshacen en polvo dorado (de arriba abajo)
    if (vis && i >= 13 && vanish > 0) { const k = 19 - i, a = k * 0.085, w = (vanish - a) / 0.42; dis = clamp(w);
      if (dis >= 1) vis = false; else { V.p.y += 0.0012 * dis; sc *= 1 - 0.08 * dis; }
      // polvo: cada mota nace cuando el frente pasa por ella y sube girando
      for (let j = 0; j < 60; j++) { const d = c.D[j], b = d[3] * 0.85, age = (w - b) / (0.55 * d[7]); if (age <= 0 || age >= 1) continue;
        const r = d[0] + age * 0.012 * d[4], an = d[1] + age * d[5] * 2.5, x = pos.x + c.jx + Math.cos(an) * r, z = pos.z + c.jz + Math.sin(an) * r, y = pos.y + (i + 0.5) * Tk + d[2] + age * 0.05 * d[4] + age * age * 0.03;
        const f = (1 - age) * (1 - age) * (0.6 + 0.4 * Math.sin(t * 13 + d[6] * 7)); D.put(x, y, z, 0.0006 + 0.0008 * d[7], 5 * f * gk, 3.2 * f * gk, 1.0 * f * gk); } }
    // 4) las 13 que quedan vuelan una tras otra en arco hasta el elegido, girando, y desaparecen allí con un chispazo
    if (vis && i <= 12 && fly > 0) { const k = 12 - i, a = k * 0.05, wr = (fly - a) / FD, w = clamp(wr);
      if (wr > 0.9) { const bb = (wr - 0.9) / 0.35; if (bb < 1) for (let j = 0; j < 10; j++) { const d = c.D[j], r = 0.03 + bb * 0.16 * d[4], an = d[1], el = d[5] * 1.2, f = (1 - bb) * (1 - bb);
        D.put(V.tgt.x + Math.cos(an) * Math.cos(el) * r, V.tgt.y + Math.sin(el) * r + 0.05 * bb, V.tgt.z + Math.sin(an) * Math.cos(el) * r, 0.012, 4 * f * gk, 2.6 * f * gk, 0.8 * f * gk); } }
      if (w >= 1) vis = false;
      else if (w > 0) { V.a.copy(V.p); const dist = V.a.distanceTo(V.tgt), uh = w * w * (3 - 2 * w) * 0.3 + w * 0.7, hh = 0.2 + 0.075 * dist;
        const path = (q, out) => out.lerpVectors(V.a, V.tgt, q).setY(lerp(V.a.y, V.tgt.y, q) + 4 * hh * q * (1 - q));
        path(uh, V.p); V.ax.subVectors(V.tgt, V.a).setY(0); if (V.ax.lengthSq() < 1e-8) V.ax.set(1, 0, 0); V.ax.normalize(); V.ax.set(-V.ax.z, 0, V.ax.x); V.q2.setFromAxisAngle(V.ax, uh * Math.PI * 2 * 3.0 + c.sp); V.q.premultiply(V.q2);
        sc = (w > 0.86 ? Math.max(0.0001, 1 - (w - 0.86) / 0.14) : 1) * lerp(1, fsc, ss(clamp(w / 0.25))); flying = true;   // crece un poco en el aire (se lee de lejos)
        // estela: la moneda un instante antes
        for (let j = 1; j <= 14; j++) { const q = Math.max(0, uh - j * 0.011); path(q, V.b); const f = (1 - j / 15) * 0.8 * clamp(w / 0.08) * Math.min(1, sc); D.put(V.b.x, V.b.y, V.b.z, 0.016 * (1 - j / 17), 2.4 * f * gk, 1.5 * f * gk, 0.5 * f * gk); } } }
    // la moneda
    { const o = CN.st[i]; o.p.copy(V.p); o.q.copy(V.q); o.s = vis ? Math.max(0.0001, sc) : 0; o.dis = dis; CN.dis.array[i] = dis; }
    if (vis && flying) { V.n.set(0, 1, 0).applyQuaternion(V.q); const sp = CNspark(V.p, V.n, 60), d = V.p.distanceTo(V.cam), fk = clamp((d - 0.6) / 1.5) * sc;
      if (fk > 0.01) CNglint(G, V.p, 0.045 + 0.06 * sp, (1.2 + 7 * sp) * fk * gk, (0.85 + 5 * sp) * fk * gk, (0.35 + 2.2 * sp) * fk * gk); }
    // sombra de contacto: solo la moneda que toca la mesa
    const hgt = V.p.y - Tk / 2 - pos.y, bk = vis ? clamp(1 - Math.abs(hgt) / 0.003) * sc : 0;
    CN.blob.setMatrixAt(i, V.m.compose(V.b.set(V.p.x, pos.y + 0.0003, V.p.z), V.q2.identity(), V.s.set(CN.R * 2.9 * bk + 1e-5, 1, CN.R * 2.9 * bk + 1e-5)));
  }
  // las que tienen otra entera apoyada encima (plana, centrada a menos del ancho del listel) van sin caras
  const flat = q => 1 - 2 * (q.x * q.x + q.z * q.z) > 0.9999, Z0 = V.zero;
  for (let i = 0; i < N; i++) { const a = CN.st[i]; let cov = false;
    if (Math.abs(a.s - 1) < 1e-3 && flat(a.q)) for (let j = 0; j < N && !cov; j++) { const b = CN.st[j]; if (j === i || Math.abs(b.s - 1) > 1e-3 || b.dis > 0 || !flat(b.q)) continue;
      cov = Math.abs(b.p.y - a.p.y - Tk) < 0.0004 && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < 0.00085; }
    V.m.compose(a.p, a.q, V.s.setScalar(a.s)); CN.hero.setMatrixAt(i, cov ? Z0 : V.m); CN.heroR.setMatrixAt(i, cov ? V.m : Z0); }
  CN.hero.instanceMatrix.needsUpdate = true; CN.heroR.instanceMatrix.needsUpdate = true; CN.dis.needsUpdate = true; CN.blob.instanceMatrix.needsUpdate = true;
  // ---- la lluvia: cada moneda cae con rozamiento del aire (velocidad límite), girando sin parar, toca el suelo plana, bota un poco y se queda
  const rain = clamp(s.rain ?? 0); CN.rain.visible = rain > 0;
  if (rain > 0) { CNfloor(s.floor); const g = 9.8, tau0 = rain * CN.RAIN_T, rsc = s.rainScale ?? 2;
    for (let i = 0; i < CN.NR; i++) { const c = CN.r[i], tau = tau0 - c.del; let vis = tau > 0;
      if (vis) { if (tau < c.tf) { const y = c.y0 - c.vt * c.vt / g * Math.log(Math.cosh(g * tau / c.vt)), dt = tau - c.tf; V.p.set(c.x + c.vx * dt, y, c.z + c.vz * dt);
          V.q.setFromAxisAngle(V.up, c.yaw); V.ax.set(c.axx, 0, c.axz); V.q2.setFromAxisAngle(V.ax, c.w * (c.tf - tau) + c.flip * Math.PI); V.q.multiply(V.q2); }
        else { const tp = tau - c.tf, d1 = 2 * Math.sqrt(2 * c.b1 / g), b2 = c.b1 * 0.2, d2 = 2 * Math.sqrt(2 * b2 / g);
          const by = tp < d1 ? c.b1 * 4 * (tp / d1) * (1 - tp / d1) : tp < d1 + d2 ? b2 * 4 * ((tp - d1) / d2) * (1 - (tp - d1) / d2) : 0;
          V.p.set(c.x, c.yg + Tk / 2 * rsc + by, c.z); const wob = 0.4 * Math.exp(-6 * tp) * Math.sin(20 * tp);
          V.q.setFromAxisAngle(V.up, c.yaw); V.ax.set(Math.cos(c.wa), 0, Math.sin(c.wa)); V.q2.setFromAxisAngle(V.ax, wob + c.flip * Math.PI); V.q.multiply(V.q2); } }
      V.s.setScalar(vis ? rsc : 0); CN.rain.setMatrixAt(i, V.m.compose(V.p, V.q, V.s));
      if (vis && gk > 0.01) { V.n.set(0, 1, 0).applyQuaternion(V.q); const sp = CNspark(V.p, V.n, 40) * (0.75 + 0.25 * Math.sin(t * 9 + c.sp * 30));
        if (sp > 0.04) CNglint(G, V.p, (0.05 + 0.06 * sp) * rsc, 5 * sp * gk, 3.4 * sp * gk, 1.2 * sp * gk); } }
    CN.rain.instanceMatrix.needsUpdate = true; }
  G.end(); D.end();
}
