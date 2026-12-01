// ---------------------------------------------------------------- «Lotería de Navidad»: EL BOMBO, SUS BOLAS, LA BOLA QUE SALE, EL MAR DE 100.000 BOLAS Y EL GORDO
// · El bombo (centro de la esfera en (0; 1,55; −1,6), radio 0,9): jaula de latón pulido (36 meridianos y 15 paralelos, como un globo terráqueo,
//   con una puertecita con bisagras) que gira sobre un eje horizontal (x) apoyado en dos caballetes en A de latón, sobre una peana de madera
//   oscura; volante de manivela a la derecha (x +). Dentro, bolas de boj (Ø 28 mm: 1,5 × las reales de 18,8 mm) hasta un tercio: al girar, el
//   montón se queda abajo, su superficie se inclina y las dos capas de arriba ruedan cuesta abajo hacia delante (alguna bola salta por encima).
//   Solo se dibujan las bolas que se pueden ver (la capa pegada a la jaula, por debajo de la superficie, y las dos capas de arriba); el resto del
//   montón es una pieza oscura que tapa los huecos.
// · La bola que sale (s.out): asoma por una boca fija delante y abajo del bombo, rueda por un canal corto (dos carriles de latón) y cae en una copa
//   dorada sobre su columna (bola quieta en (0; 1,0; −0,6)), con su número grabado (s.num) de cara a la cámara (+z).
// · El mar de 100.000 bolas (316 × 316, cada 2,2 cm, centrado en x 0, z −1): no son mallas sino UNA caja que «traza rayos» contra la cuadrícula de
//   esferas (exactas a cualquier distancia, con su sombreado, oclusión, bordes suaves y, lejos, su promedio para que no salgan aguas). Salen del
//   suelo en una ola que nace en la peana del bombo. Una (x 0,3, z 0,8) se vuelve de oro, brilla e ilumina a sus vecinas (s.gold); s.dim apaga
//   las demás (todo el mar en penumbra menos el charco de luz de la dorada).
// · La bola del Gordo (Ø 10 cm, oro pulido con «EL GORDO» grabado) sube desde el suelo con su pedestal de oro y cojín de terciopelo rojo (como un
//   montacargas de teatro) hasta (0; 1,1; −0,4), y brilla suave.
// Estado: bomboAt(t, s), s = { spin, flow, glow, out, num, drum, sea, gold, dim, gordo, gordoSpin } (ver la función). Unidades: metros.
// Encuadres probados: BMB_CAMS (abajo). Anclas para etiquetas (mundo): BMB.C (centro del bombo), BMB.REST (la bola en la copa),
// BMB.goldP (la bola de oro del mar), BMB.GORDO (la bola del Gordo arriba).
const BMB = { C: _v(0, 1.55, -1.6), R: 0.9, RB: 0.0141, FILL: -0.2, TILT: 0.44, K: 0.55, MOUTH: 28,
  REST: _v(0, 1.0, -0.6), GORDO: _v(0, 1.1, -0.4), GR: 0.05,
  SEA: { N: 316, G: 0.022, R: 0.0098, CX: 0, CZ: -1, GI: 171, GJ: 239 } };
BMB.goldP = _v(BMB.SEA.CX + (BMB.SEA.GI - (BMB.SEA.N - 1) / 2) * BMB.SEA.G, BMB.SEA.R, BMB.SEA.CZ + (BMB.SEA.GJ - (BMB.SEA.N - 1) / 2) * BMB.SEA.G);   // (0,297; 0,0098; 0,793)
// encuadres probados en el laboratorio: cam [px, py, pz, lx, ly, lz, fov] y luces rig [cx, cy, cz, tamaño, 'stage'|'close'] (30_story.js); dof si conviene
const BMB_CAMS = {
  drum: { cam: [0, 1.75, 4.6, 0, 1.45, -1.6, 38], rig: [0, 1.5, -1.6, 1.2, 'stage'] },                       // el bombo entero de frente (quieto o girando)
  drumTop: { cam: [0, 2.15, 4.4, 0, 1.4, -1.6, 38], rig: [0, 1.5, -1.6, 1.2, 'stage'] },                     // algo más alto: se ve la superficie del montón
  drumHigh: { cam: [1.1, 2.5, 2.0, 0, 1.35, -1.6, 40], rig: [0, 1.4, -1.6, 1.2, 'stage'] },                  // tres cuartos desde arriba: el montón rodando
  chute: { cam: [0.32, 1.12, -0.18, 0, 1.06, -0.66, 35], rig: [0, 1.05, -0.66, 0.2, 'close'] },              // la boca, los carriles y la copa (la bola bajando)
  cup: { cam: [0.04, 1.06, -0.1, 0, 1.0, -0.6, 35], rig: [0, 1.0, -0.6, 0.2, 'close'], dof: 1 },             // el número en la copa, a 0,5 m
  cupClose: { cam: [0.05, 1.05, -0.32, 0, 1.0, -0.6, 35], rig: [0, 1.0, -0.6, 0.2, 'close'], dof: 1 },       // más cerca (0,28 m)
  seaWave: { cam: [0, 4.2, 4.8, 0, 0, -0.6, 42], rig: [0, 0, -1, 3, 'stage'] },                             // la ola de bolas alrededor del bombo
  seaHigh: { cam: [0.3, 5.0, 4.5, 0.3, 0, 0.2, 40], rig: [0.3, 0, 0.2, 3, 'stage'] },                        // el mar entero desde 5 m (con gold 1 y dim ≈ 0,9)
  seaGold: { cam: [0.3, 2.6, 3.2, 0.3, 0, 0.79, 40], rig: [0.3, 0, 0.79, 1.5, 'stage'] },                    // más cerca de la dorada (dim ≈ 0,85)
  seaLow: { cam: [0.55, 0.75, 1.6, 0.3, 0.0, 0.79, 40], rig: [0.3, 0, 0.79, 0.6, 'stage'], dof: 0.6 },      // a ras de las bolas, la dorada en medio
  gordo: { cam: [0, 1.2, 0.25, 0, 1.1, -0.4, 35], rig: [0, 1.1, -0.4, 0.25, 'close'], dof: 1 },              // la bola del Gordo de cerca
  gordoRise: { cam: [0, 1.3, 1.1, 0, 0.75, -0.4, 40], rig: [0, 0.8, -0.4, 0.5, 'stage'] } };                // el pedestal subiendo desde el suelo
BMB.RC = BMB.R - 0.0065 - BMB.RB - 0.002;          // radio de los centros de las bolas pegadas a la jaula

// ---- luz «barata» solo en los materiales del bombo (no se añaden luces a la escena: no cambia su número ni se recompila nada). Una para la luz
// de dentro del bombo (s.glow) y otra para la bola del Gordo sobre su cojín. Posición en coordenadas de la CÁMARA (se pone en bomboAt).
function bmbLU() { return { bmbLP: { value: new THREE.Vector3() }, bmbLC: { value: new THREE.Color(0, 0, 0) }, bmbLR: { value: 1 } }; }
function bmbLit(m, U) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 bmbLP, bmbLC; uniform float bmbLR;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (bmbLC.r + bmbLC.g + bmbLC.b > 0.0) { vec3 L = bmbLP - geometryPosition; float d2 = dot(L, L), att = 1.0 / (1.0 + d2 / (bmbLR * bmbLR)); vec3 l = L * inversesqrt(max(d2, 1e-8));
        float nl = max(dot(geometryNormal, l), 0.0), nh = max(dot(geometryNormal, normalize(l + geometryViewDir)), 0.0);
        reflectedLight.directDiffuse += bmbLC * (att * nl) * BRDF_Lambert(material.diffuseColor);
        reflectedLight.directSpecular += bmbLC * (att * nl) * material.specularColor * (0.3 + 2.5 * pow(nh, 30.0)); }`); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbLit'; return m; }

// ---- profundidad logarítmica por VÉRTICE (no en cada píxel): three.js la escribe en cada píxel (gl_FragDepth) y eso apaga la prueba de
// profundidad temprana, así que todo lo tapado se sombrea igual. En mallas de triángulos pequeños (las bolas) el error es despreciable y,
// dibujadas de cerca a lejos, lo que queda detrás se descarta antes de sombrearlo
function bmbVDepth(m) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifdef USE_LOGDEPTHBUF\nuniform float logDepthBufFC;\n#endif')
      .replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n#ifdef USE_LOGDEPTHBUF\ngl_Position.z = (log2(max(1e-6, gl_Position.w + 1.0)) * logDepthBufFC - 1.0) * gl_Position.w;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <logdepthbuf_fragment>', ''); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbVD'; return m; }
// ---- textura de una bola (equirrectangular: x = longitud, y = latitud; u = 0,25 mira a +z): boj crema con vetas finas y el número quemado a
// láser dos veces (delante y detrás), estrecho para que quepa. mode 'col' (color), 'bump' (el número hundido)
function bmbBallDraw(g, x0, y0, w, num, mode, seed) { const h = w / 2, R = rng(seed), k = w / 1024; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.translate(x0, y0);
  if (mode === 'col') { g.fillStyle = '#e8d1a0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const yy = R() * h, a = 0.025 + R() * 0.06, f = 1 + Math.floor(R() * 3), ph = R() * 6.28;
      g.strokeStyle = R() > 0.45 ? `rgba(160,112,58,${a})` : `rgba(255,246,220,${a})`; g.lineWidth = (0.6 + R() * 1.8) * k; g.beginPath();
      for (let x = 0; x <= w; x += w / 96) { const y = yy + Math.sin(x / w * 6.2832 * f + ph) * h * 0.025; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(150,100,50,0.12)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(150,100,50,0.12)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  } else { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }
  const fs = Math.round(h * 0.27); g.font = `900 ${fs}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of [0.25, 0.75]) { g.save(); g.translate(u * w, h * 0.465); g.scale(0.6, 1);
    if (mode === 'col') { g.shadowColor = 'rgba(120,64,20,0.6)'; g.shadowBlur = fs * 0.09; g.fillStyle = '#4a2810'; } else { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = fs * 0.05; g.fillStyle = '#1c1c1c'; }
    g.fillText(num, 0, 0); g.restore(); }
  g.restore(); }
function bmbBallCanvas(num, w = 1024, mode = 'col', seed = 3) { const c = document.createElement('canvas'); c.width = w; c.height = w / 2; bmbBallDraw(c.getContext('2d'), 0, 0, w, num, mode, seed); return c; }
// atlas de 4 × 4 bolas con números distintos (las del bombo: cada una coge una casilla). Casilla c: columna c % 4, fila c / 4 empezando por abajo
function bmbAtlasCanvas(cw = 256) { const c = document.createElement('canvas'); c.width = cw * 4; c.height = cw * 2; const g = c.getContext('2d'), R = rng(77);
  for (let k = 0; k < 16; k++) bmbBallDraw(g, (k % 4) * cw, (3 - Math.floor(k / 4)) * cw / 2, cw, String(Math.floor(R() * 100000)).padStart(5, '0'), 'col', 5 + k); return c; }
function bmbAtlas(m) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float bmbCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (vMapUv + vec2(mod(bmbCell, 4.0), floor(bmbCell / 4.0 + 0.01))) * 0.25;'); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbAt'; return m; }
// «EL GORDO» grabado en la bola de oro (dos veces, con estrellas entre medias y dos filetes): 'col' (más oscuro dentro), 'rough', 'bump'
function bmbGordoCanvas(mode, w = 2048) { const h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const bg = { col: '#ffffff', rough: '#333333', bump: '#ffffff' }[mode], fg = { col: '#a77b3c', rough: '#7a7a7a', bump: '#3a3a3a' }[mode];
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg;
  if (mode === 'bump') { g.shadowColor = fg; g.shadowBlur = 3; }
  const fs = Math.round(h * 0.2); g.font = `900 ${fs}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of [0.25, 0.75]) { g.save(); g.translate(u * w, h * 0.5); g.scale(0.74, 1); g.fillText('EL GORDO', 0, fs * 0.04); g.restore(); }
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); };
  for (const u of [0, 0.5, 1]) star(u * w, h * 0.5, fs * 0.3);
  g.lineWidth = h * 0.008; for (const y of [0.355, 0.645]) { g.beginPath(); g.moveTo(0, y * h); g.lineTo(w, y * h); g.stroke(); }
  return c; }
function bmbPillow(w, h, seg = 48) { const g = new THREE.SphereGeometry(1, seg, seg / 2 + 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), px = Math.sign(x) * Math.abs(x) ** 0.42, pz = Math.sign(z) * Math.abs(z) ** 0.42, e = Math.max(Math.abs(px), Math.abs(pz));
    p.setXYZ(i, px * w / 2, Math.sign(y) * Math.abs(y) ** 0.6 * (1 - 0.4 * e ** 4) * h / 2, pz * w / 2); }
  g.computeVertexNormals(); return g; }
function bmbCTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }
// color de una bola (multiplica la textura): un poco más clara u oscura, algo más amarilla o más rosada
function bmbTint(R, A, i) { const v = 0.84 + R() * 0.2, w = R() - 0.5; A[i * 3] = v * (1.0 + w * 0.06); A[i * 3 + 1] = v * (0.985 + w * 0.02); A[i * 3 + 2] = v * (0.95 - w * 0.1); }

// ---- el mar: una caja (de y = 0 a la altura de las bolas) cuyo sombreador traza el rayo de la cámara por la cuadrícula de celdas (2D, celda a celda)
// y prueba la esfera de cada celda; varias esferas casi tocadas se mezclan por cobertura (bordes suaves); el hueco entre bolas es suelo en sombra.
// Escribe la profundidad del punto tocado (para el desenfoque y para que la bola de oro, que es una malla, se vea bien).
const BMB_SEA_PARS = `uniform vec4 bmbGrid, bmbWave, bmbHole, bmbHole2, bmbGold; uniform vec2 bmbWaveR; uniform vec3 bmbGoldP; uniform float bmbR, bmbPxA, bmbDim;
varying vec3 vBmbW;
float bmbH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// cuánto ha salido la bola de la celda c (0 = bajo el suelo; 1 = apoyada; un poco más de 1 = da un saltito al salir)
float bmbUp(vec2 c){
  if (c.x < 0.0 || c.y < 0.0 || c.x >= bmbGrid.w || c.y >= bmbGrid.w) return 0.0;
  vec2 w = bmbGrid.xy + c * bmbGrid.z;
  if (w.x > bmbHole.x && w.x < bmbHole.y && w.y > bmbHole.z && w.y < bmbHole.w) return 0.0;
  if (length(w - bmbHole2.xy) < bmbHole2.z) return 0.0;
  if (bmbGold.w > 0.5 && all(equal(c, bmbGold.xy))) return 0.0;
  vec2 dq = max(abs(w - bmbWave.xy) - bmbWaveR, 0.0);
  float u = clamp((bmbWave.z - length(dq) - bmbH(c) * 0.16) / bmbWave.w, 0.0, 1.0);
  return 1.0 - pow(1.0 - u, 3.0) + 0.45 * sin(u * 3.14159) * (1.0 - u); }
vec3 bmbAlb(vec2 c){ float h1 = bmbH(c + 17.0), h2 = bmbH(c * 1.7 + 3.0) - 0.5; return vec3(0.70, 0.535, 0.30) * (0.74 + 0.34 * h1 * h1) * vec3(1.0 + h2 * 0.08, 0.985 + h2 * 0.03, 0.95 - h2 * 0.16); }`;
const BMB_SEA_TRACE = `
vec3 bmbN = vec3(0.0, 1.0, 0.0), bmbP = vBmbW; float bmbAO = 1.0, bmbDk = 1.0;
{ float fw = length(fwidth(vBmbW.xz)) / bmbGrid.z, kf = smoothstep(0.24, 0.7, fw);
  vec3 rd = normalize(vBmbW - cameraPosition), p0 = vBmbW; float t0 = length(vBmbW - cameraPosition), G0 = bmbGrid.z, R0 = bmbR;
  float tF = rd.y < -1e-5 ? -p0.y / rd.y : 10.0;
  vec2 q = (p0.xz - bmbGrid.xy) / G0 + 0.5, cell = floor(q), dir = rd.xz / G0, st = sign(dir), inv = 1.0 / max(abs(dir), vec2(1e-6));
  vec2 tM = vec2(dir.x >= 0.0 ? cell.x + 1.0 - q.x : q.x - cell.x, dir.y >= 0.0 ? cell.y + 1.0 - q.y : q.y - cell.y) * inv;
  vec3 aC = vec3(0.0), aN = vec3(0.0); float aA = 0.0, aO = 0.0; bool hit = false;
  for (int k = 0; k < 14; k++) {
    float up = bmbUp(cell);
    if (up > 0.002) {
      vec3 cc = vec3(bmbGrid.x + cell.x * G0, R0 * (2.0 * up - 1.0), bmbGrid.y + cell.y * G0), oc = p0 - cc;
      float b = dot(oc, rd), dd = max(dot(oc, oc) - b * b, 0.0), m = sqrt(dd) - R0, tc = max(-b, 0.0);
      float cov = clamp(0.5 - m / ((t0 + tc) * bmbPxA), 0.0, 1.0);
      if (cov > 0.0) { float th = m < 0.0 ? -b - sqrt(max(R0 * R0 - dd, 0.0)) : tc; vec3 hp = p0 + rd * max(th, 0.0);
        if (hp.y > 0.0) { vec3 nn = normalize(hp - cc); float w = (1.0 - aA) * cov;
          aC += w * bmbAlb(cell); aN += w * nn; aO += w * mix(0.18, 1.0, smoothstep(-0.6, 0.75, nn.y)) * mix(0.45, 1.0, clamp(hp.y / (1.4 * R0), 0.0, 1.0)); aA += w;
          if (!hit && aA > 0.5) { hit = true; bmbP = hp; }
          if (aA > 0.995) break; } } }
    float tn = min(tM.x, tM.y); if (tn > tF) break;
    if (tM.x < tM.y) { tM.x += inv.x; cell.x += st.x; } else { tM.y += inv.y; cell.y += st.y; } }
  vec3 fp = p0 + rd * tF; vec2 fc = floor((fp.xz - bmbGrid.xy) / G0 + 0.5);
  float pres = min(bmbUp(fc), min(min(bmbUp(fc + vec2(1.0, 0.0)), bmbUp(fc - vec2(1.0, 0.0))), min(bmbUp(fc + vec2(0.0, 1.0)), bmbUp(fc - vec2(0.0, 1.0)))));
  if (aA < 0.5 && pres < 0.9) discard;                                 // entre bolas que aún no han salido del todo (o sin bolas) se ve el suelo del escenario
  float rest = 1.0 - aA; aC += rest * vec3(0.014, 0.009, 0.006); aN += rest * vec3(0.0, 1.0, 0.0); aO += rest * 0.35;
  if (!hit) bmbP = fp + vec3(0.0, 0.0012, 0.0);
  // lejos, cada bola mide un par de píxeles: en vez de dibujarlas una a una (saldrían aguas) se usa su promedio
  aC = mix(aC, vec3(0.56, 0.43, 0.25) * 0.85, kf); aN = mix(aN, vec3(0.0, 1.0, 0.0), kf); aO = mix(aO, 0.62, kf);
  { vec2 gd = bmbP.xz - bmbGoldP.xz; bmbDk = mix(1.0, 0.03, pow(bmbDim, 0.8) * (1.0 - exp(-dot(gd, gd) / 0.06))); }   // «dim»: todo más oscuro menos alrededor de la dorada
  diffuseColor.rgb = aC; bmbN = normalize(aN); bmbAO = aO; roughnessFactor = mix(0.3, 0.9, rest * (1.0 - kf));
  #ifdef USE_LOGDEPTHBUF
  { vec4 hv = viewMatrix * vec4(bmbP, 1.0); gl_FragDepth = log2(1.0 - hv.z) * logDepthBufFC * 0.5; }
  #endif
}`;
const BMB_SEA_LIGHT = `
{ reflectedLight.indirectDiffuse *= bmbAO * bmbDk; reflectedLight.indirectSpecular *= bmbAO * bmbDk; reflectedLight.directDiffuse *= mix(0.28, 1.0, bmbAO) * bmbDk; reflectedLight.directSpecular *= bmbDk;
  vec3 L = bmbGoldP + vec3(0.0, 0.02, 0.0) - bmbP; float d2 = dot(L, L), att = bmbGold.z / (1.0 + d2 / 0.004), nl = max(dot(bmbN, L * inversesqrt(max(d2, 1e-8))), 0.0);
  reflectedLight.directDiffuse += vec3(1.0, 0.55, 0.16) * (att * (0.3 + 0.7 * nl)) * BRDF_Lambert(material.diffuseColor) * bmbAO; }`;
function bmbSeaMat() { const S0 = BMB.SEA, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 });
  const U = BMB.seaU = { bmbGrid: { value: new THREE.Vector4(S0.X0, S0.Z0, S0.G, S0.N) }, bmbR: { value: S0.R }, bmbWave: { value: new THREE.Vector4(0, -1.45, -1, 0.42) }, bmbWaveR: { value: new THREE.Vector2(1.35, 0.95) },
    bmbHole: { value: new THREE.Vector4(1, -1, 1, -1) }, bmbHole2: { value: new THREE.Vector4(0, 0, 0, 0) }, bmbGold: { value: new THREE.Vector4(S0.GI, S0.GJ, 0, 0) }, bmbGoldP: { value: new THREE.Vector3() }, bmbPxA: { value: 0.0004 }, bmbDim: { value: 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBmbW;').replace('#include <project_vertex>', '#include <project_vertex>\nvBmbW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + BMB_SEA_PARS).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + BMB_SEA_TRACE)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(bmbN, 0.0)).xyz);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + BMB_SEA_LIGHT); };
  m.customProgramCacheKey = () => 'bmbSea'; return m; }
// lo mismo en JS (para la bola de oro, que sale con la ola como las demás)
function bmbUpJS(i, j, front, W) { const S0 = BMB.SEA, x = S0.X0 + i * S0.G, z = S0.Z0 + j * S0.G, dx = Math.max(Math.abs(x) - 1.35, 0), dz = Math.max(Math.abs(z + 1.45) - 0.95, 0);
  const u = clamp((front - Math.hypot(dx, dz) - 0.08) / W); return 1 - Math.pow(1 - u, 3) + 0.45 * Math.sin(u * Math.PI) * (1 - u); }

// ---------------------------------------------------------------- construcción
function buildBombo(parent) { const G = new THREE.Group(); parent.add(G); BMB.G = G;
  const R0 = BMB.R, RB = BMB.RB, d = 2 * RB, RC = BMB.RC, Rr = rng(21);
  BMB.LU = bmbLU(); BMB.LG = bmbLU();
  const brass = bmbLit(new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 1, roughness: 0.2, envMapIntensity: 1.3 }), BMB.LU);
  const brassD = bmbLit(new THREE.MeshStandardMaterial({ color: 0xc0903f, metalness: 1, roughness: 0.3, envMapIntensity: 1.15 }), BMB.LU);   // algo más mate: soportes
  const wood = new THREE.MeshStandardMaterial({ map: M.wood.map, roughness: 0.3, metalness: 0, envMapIntensity: 1.1 }); BMB.mats = { brass, brassD, wood };   // nogal barnizado (sin capa de barniz aparte: es mucha superficie)
  // ---- todo el bombo (D: en el suelo bajo su centro; s.drum lo escala desde ahí)
  const D = new THREE.Group(); D.position.set(0, 0, BMB.C.z); G.add(D); BMB.D = D;
  // peana de madera oscura barnizada con zócalo de latón (x ±1,35; z de −2,4 a −0,5 en el mundo; arriba en y = 0,14)
  const slab = rbox(2.7, 1.9, 0.12, wood, 0.03); slab.rotation.x = -Math.PI / 2; slab.position.set(0, 0.08, 0.15); D.add(slab);
  const foot = rbox(2.76, 1.96, 0.024, brassD, 0.008); foot.rotation.x = -Math.PI / 2; foot.position.set(0, 0.012, 0.15); D.add(foot);
  // los dos caballetes en A con su travesaño y el cojinete del eje arriba
  const AX = 1.03, AY = BMB.C.y;
  for (const sx of [-1, 1]) { const x = sx * AX, top = _v(x, AY, 0);
    for (const sz of [-1, 1]) { D.add(bar(_v(x, 0.14, sz * 0.52), top, 0.026, brass, 20)); const fp = cyl(0.046, 0.052, 0.022, brassD, 28); fp.position.set(x, 0.151, sz * 0.52); D.add(fp); }
    D.add(bar(_v(x, 0.62, -0.345), _v(x, 0.62, 0.345), 0.014, brass, 12));
    const hb = cyl(0.074, 0.074, 0.1, brassD, 36); hb.rotation.z = Math.PI / 2; hb.position.copy(top); D.add(hb);
    for (const o of [-0.05, 0.05]) { const hc = cyl(0.082, 0.082, 0.014, brass, 36); hc.rotation.z = Math.PI / 2; hc.position.set(x + o, AY, 0); D.add(hc); } }
  // ---- la jaula que gira (eje x)
  const SP = new THREE.Group(); SP.position.y = BMB.C.y; D.add(SP); BMB.SP = SP;
  { const parts = [], rb = 0.0065;
    for (let k = 0; k < 36; k++) { const g = new THREE.TorusGeometry(R0, k % 9 === 0 ? 0.0095 : rb, 6, 64, 160 * D2); g.rotateZ(10 * D2); g.rotateX(k * 10 * D2); parts.push(g); }   // meridianos (de polo a polo, en el eje)
    for (let la = -70; la <= 70; la += 10) { const a = la * D2, g = new THREE.TorusGeometry(R0 * Math.cos(a), la === 0 ? 0.011 : rb, 6, Math.round(130 * Math.cos(a)) + 24); g.rotateY(Math.PI / 2); g.translate(R0 * Math.sin(a), 0, 0); parts.push(g); }
    for (const sx of [-1, 1]) { const a = 80 * D2, g = new THREE.TorusGeometry(R0 * Math.cos(a), 0.012, 8, 48); g.rotateY(Math.PI / 2); g.translate(sx * R0 * Math.sin(a), 0, 0); parts.push(g); }
    const cage = new THREE.Mesh(mergeGeometries(parts), brass); cage.castShadow = true; cage.receiveShadow = true; SP.add(cage); BMB.cage = cage; }
  // los polos: un cono de latón de la jaula al eje, y el eje
  for (const sx of [-1, 1]) { const hub = lathe([[0, 0], [0.158, 0], [0.15, 0.012], [0.09, 0.048], [0.052, 0.07], [0.046, 0.085], [0.052, 0.094], [0.04, 0.1], [0, 0.1]], 48, brass);
    hub.rotation.z = -sx * Math.PI / 2; hub.position.x = sx * 0.876; SP.add(hub); }
  for (const [x0, x1] of [[-1.13, -0.95], [0.95, 1.34]]) { const ax = cyl(0.03, 0.03, x1 - x0, brassD, 24); ax.rotation.z = Math.PI / 2; ax.position.x = (x0 + x1) / 2; SP.add(ax); }
  // la puertecita (delante con spin = 0): marco, rejilla, tres bisagras y el pomo. sp(a, f): a = ángulo desde el polo +x, f = meridiano (90 = +z)
  { const sp = (a, f, r) => _v(r * Math.cos(a * D2), r * Math.sin(a * D2) * Math.cos(f * D2), r * Math.sin(a * D2) * Math.sin(f * D2)), dr = R0 + 0.013;
    const arc = (a0, a1, f0, f1, r) => Array.from({ length: 9 }, (_, i) => sp(lerp(a0, a1, i / 8), lerp(f0, f1, i / 8), r));
    for (const [a0, a1, f0, f1] of [[79, 101, 79, 79], [79, 101, 101, 101], [79, 79, 79, 101], [101, 101, 79, 101]]) SP.add(tube(arc(a0, a1, f0, f1, dr), 0.0075, brass, 24, false, 8));
    for (const [a, f] of [[79, 79], [79, 101], [101, 79], [101, 101]]) { const c = sph(0.0095, brass, 12, 8); c.position.copy(sp(a, f, dr)); SP.add(c); }
    for (const a of [86.3, 93.7]) SP.add(tube(arc(a, a, 79, 101, dr - 0.002), 0.0042, brass, 20, false, 6));
    for (const f of [86.3, 93.7]) SP.add(tube(arc(79, 101, f, f, dr - 0.002), 0.0042, brass, 20, false, 6));
    for (const a of [81, 88.5, 96]) { const p = sp(a, 102.3, dr), q = sp(a + 3.5, 102.3, dr), k = cyl(0.0085, 0.0085, 0.03, brassD, 16); k.position.copy(p).lerp(q, 0.5); k.quaternion.setFromUnitVectors(_v(0, 1, 0), q.clone().sub(p).normalize()); SP.add(k); }
    const knob = sph(0.012, brassD, 16, 12); knob.position.copy(sp(90, 77, dr + 0.008)); SP.add(knob);
    const kb = bar(sp(90, 78.5, dr), sp(90, 77, dr + 0.008), 0.004, brassD, 8); SP.add(kb); }
  // ---- el volante de la manivela (gira con el bombo)
  const CR = new THREE.Group(); CR.position.set(1.22, BMB.C.y, 0); D.add(CR); BMB.CR = CR;
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.014, 10, 80), brass); rim.rotation.y = Math.PI / 2; rim.castShadow = true; CR.add(rim);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; CR.add(bar(_v(0, 0, 0), _v(0, Math.cos(a) * 0.25, Math.sin(a) * 0.25), 0.008, brass, 10)); }
    const hw = cyl(0.046, 0.046, 0.06, brassD, 28); hw.rotation.z = Math.PI / 2; CR.add(hw);
    const arm = cyl(0.008, 0.008, 0.09, brass, 12); arm.rotation.z = Math.PI / 2; arm.position.set(0.045, 0.25, 0); CR.add(arm);
    const grip = lathe([[0, 0], [0.016, 0.004], [0.019, 0.04], [0.015, 0.075], [0.017, 0.085], [0, 0.09]], 24, wood); grip.rotation.z = -Math.PI / 2; grip.position.set(0.088, 0.25, 0); CR.add(grip); }
  // ---- las bolas (SC: centro de la esfera, no gira; PF: el «marco del montón», que se inclina al girar)
  const SC = new THREE.Group(); SC.position.y = BMB.C.y; D.add(SC); BMB.SC = SC;
  const PF = new THREE.Group(); SC.add(PF); BMB.PF = PF;
  const bt = bmbCTex(bmbAtlasCanvas()); bt.anisotropy = 1;                     // (bolas pequeñas: el filtrado anisótropo solo cuesta)
  // (Phong y no PBR: hay miles de píxeles de bolas y el escenario tiene siete luces; el boj es casi mate y de lejos no se nota)
  BMB.ballM = bmbAtlas(bmbVDepth(bmbLit(new THREE.MeshPhongMaterial({ map: bt, specular: 0x3a3428, shininess: 34, emissive: 0x2a1f12, emissiveMap: bt }), BMB.LU)));
  // capa pegada a la jaula: puntos de Fibonacci en la esfera (casi hexagonal) con algo de desorden; van con la jaula
  const NW = Math.round(4 * Math.PI * RC * RC / (0.866 * (1.04 * d) ** 2)), WP = BMB.WP = new Float32Array(NW * 3), WQ = BMB.WQ = new Float32Array(NW * 4), WC = BMB.WC = new Float32Array(NW * 3), WN = BMB.WN = new Uint8Array(NW);
  for (let i = 0; i < NW; i++) { const y = 1 - 2 * (i + 0.5) / NW, r = Math.sqrt(1 - y * y), th = i * 2.399963229728653, j = 0.25 * d / RC;
    _p.set(r * Math.cos(th) + (Rr() - 0.5) * j, y + (Rr() - 0.5) * j, r * Math.sin(th) + (Rr() - 0.5) * j).normalize().multiplyScalar(RC - Rr() * 0.12 * d);
    WP[i * 3] = _p.x; WP[i * 3 + 1] = _p.y; WP[i * 3 + 2] = _p.z; WN[i] = Math.floor(Rr() * 16); _q.setFromEuler(_e.set(Rr() * 6.28, Rr() * 6.28, Rr() * 6.28)); WQ.set([_q.x, _q.y, _q.z, _q.w], i * 4); bmbTint(Rr, WC, i); }
  // las dos capas de arriba: filas a lo largo de z (cuesta abajo), cada una con su velocidad; dan la vuelta (salen por delante y entran por detrás)
  const SU = []; for (const L of [0, 1]) { const y = BMB.FILL - L * 0.8 * d, a = Math.sqrt(RC * RC - y * y) - 0.4 * d, dx = 0.93 * d;
    for (let x = -a + 0.5 * dx + L * 0.47 * dx; x < a; x += dx) { const H = Math.sqrt(Math.max(0, a * a - x * x)); if (H < d) continue; const n = Math.floor(2 * H / (1.04 * d)), sp = (L ? 0.55 : 1) * (0.82 + Rr() * 0.36), off = Rr();
      for (let i = 0; i < n; i++) SU.push([x, y, H, (i + off) / n, sp, Rr(), Rr(), L]); } }
  const NS = SU.length, SQ = BMB.SQ = new Float32Array(NS * 4), SCc = BMB.SCc = new Float32Array(NS * 3), SN = BMB.SN = new Uint8Array(NS); BMB.SU = SU;
  for (let i = 0; i < NS; i++) { _q.setFromEuler(_e.set(Rr() * 6.28, Rr() * 6.28, Rr() * 6.28)); SQ.set([_q.x, _q.y, _q.z, _q.w], i * 4); bmbTint(Rr, SCc, i); SN[i] = Math.floor(Rr() * 16); }
  const NB = NW + NS; BMB.ballG = [new THREE.SphereGeometry(RB, 8, 6), new THREE.SphereGeometry(RB, 18, 13)]; BMB.balls = new THREE.InstancedMesh(BMB.ballG[0], BMB.ballM, NB);
  BMB.tmp = { P: new Float32Array(NB * 3), Q: new Float32Array(NB * 4), S: new Float32Array(NB), C: new Float32Array(NB * 3), K: new Float32Array(NB), N: new Float32Array(NB), I: new Uint32Array(NB) };
  BMB.cellA = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1); BMB.cellA.setUsage(THREE.DynamicDrawUsage); for (const g of BMB.ballG) g.setAttribute('bmbCell', BMB.cellA);
  BMB.balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); BMB.balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3); BMB.balls.instanceColor.setUsage(THREE.DynamicDrawUsage);
  BMB.balls.castShadow = false; BMB.balls.receiveShadow = false; BMB.balls.frustumCulled = false; SC.add(BMB.balls);   // (la sombra de las varillas sobre ellas no se notaba)
  // el resto del montón: un casquete oscuro detrás de la capa de la jaula, con tapa bajo las dos capas de arriba
  { const rp = RC - 0.75 * d, yc = BMB.FILL - 1.45 * d, a0 = Math.asin(yc / rp), prof = [[0, -rp]];
    for (let k = 1; k <= 24; k++) { const a = lerp(-Math.PI / 2, a0, k / 24); prof.push([rp * Math.cos(a), rp * Math.sin(a)]); } prof.push([0, yc]);
    const px = lathe(prof, 64, bmbVDepth(bmbLit(new THREE.MeshStandardMaterial({ color: 0x4a3722, roughness: 0.85 }), BMB.LU))); px.castShadow = false; px.renderOrder = 1; PF.add(px); BMB.proxy = px; }   // (después de las bolas: lo tapado ni se sombrea)
  BMB.glowS = glowSprite(0xffb050, 1.5, 0); BMB.glowS.position.y = BMB.FILL * 0.6; SC.add(BMB.glowS); BMB.glowS.visible = false;
  // ---- la boca, el canal y la copa (fijos). Dirección de la boca: 28° por debajo de la horizontal, hacia delante
  const dm = _v(0, -Math.sin(BMB.MOUTH * D2), Math.cos(BMB.MOUTH * D2)), CC = _v(0, BMB.C.y, 0);
  const P0 = CC.clone().addScaledVector(dm, 0.78), P1 = CC.clone().addScaledVector(dm, 0.952), REST = _v(0, BMB.REST.y, BMB.REST.z - BMB.C.z), E = _v(0, REST.y + 0.014, REST.z - 0.024);
  BMB.path = { P0, P1, E, REST };
  { const dc = E.clone().sub(P1), L = dc.length(); dc.normalize(); const nu = _v(0, dc.z, -dc.y), rw = 0.0095, rd = Math.sqrt((RB + 0.0028) ** 2 - rw * rw);
    // el canal: dos carriles de latón (la bola rueda apoyada en los dos) con tres traviesas en U por debajo
    const A0 = P1.clone().addScaledVector(dc, -0.02).addScaledVector(nu, -rd), A1 = E.clone().addScaledVector(dc, 0.012).addScaledVector(nu, -rd);
    for (const sx of [-1, 1]) { const o = _v(sx * rw, 0, 0); D.add(bar(A0.clone().add(o), A1.clone().add(o), 0.0028, brass, 12)); const cap = sph(0.0034, brass, 10, 8); cap.position.copy(A1).add(o); D.add(cap); }
    for (const k of [0.15, 0.55, 0.92]) { const c = A0.clone().lerp(A1, k), u = new THREE.Mesh(new THREE.TorusGeometry(rw, 0.0022, 6, 20, Math.PI), brassD);
      u.matrix.makeBasis(_v(1, 0, 0), nu.clone().negate(), dc.clone().negate()).setPosition(c); u.matrixAutoUpdate = false; u.castShadow = true; D.add(u); }
    // la boca: un collar con su embudo, fijo, justo fuera de la jaula (de ahí salen los carriles)
    const mo = lathe([[0.024, -0.016], [0.028, -0.01], [0.028, 0.004], [0.0235, 0.01], [0.0195, 0.01], [0.0195, -0.016], [0.024, -0.016]], 40, brassD);
    mo.quaternion.setFromUnitVectors(_v(0, 1, 0), dc); mo.position.copy(P1).addScaledVector(dc, -0.012); D.add(mo);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.0045, 10, 40), brass); rg.quaternion.setFromUnitVectors(_v(0, 0, 1), dc); rg.position.copy(P1).addScaledVector(dc, -0.026); rg.castShadow = true; D.add(rg);
    // soporte de la boca (varilla hasta la peana)
    const sb = bar(_v(0, 0.14, P1.z - 0.004), P1.clone().addScaledVector(nu, -0.028), 0.0055, brassD, 10); D.add(sb); }
  // la copa (como una huevera dorada) sobre su columna; la bola queda con el número entero a la vista
  { const yc = REST.y + (0.024 - RB), bowl = [], prof = [[0, 0.14], [0.05, 0.14], [0.05, 0.152], [0.036, 0.166], [0.022, 0.186], [0.017, 0.21], [0.015, 0.84], [0.02, 0.862], [0.015, 0.88], [0.012, 0.9], [0.018, 0.912], [0.016, 0.924]];
    const cup = [[0.016, 0.924], [0.008, 0.931], [0.0065, 0.95], [0.0115, 0.955], [0.007, 0.962], [0.011, 0.97], [0.0158, 0.978], [0.0188, 0.986], [0.0197, 0.9915], [0.0178, 0.9938]];
    for (let k = 0; k <= 12; k++) { const a = lerp(40, 0, k / 12) * D2; bowl.push([0.024 * Math.sin(a), yc - 0.024 * Math.cos(a)]); }
    const col = lathe(prof.concat([[0, 0.924]]), 40, brass); col.position.set(0, 0, REST.z); D.add(col);
    const cp = lathe(cup.concat(bowl), 64, brass); cp.position.set(0, 0, REST.z); D.add(cp); BMB.cupM = cp; }
  // la bola que sale (con su número grabado; se redibuja si cambia s.num)
  BMB.num = '07421'; BMB.outTex = bmbCTex(bmbBallCanvas(BMB.num, 1024, 'col', 7)); BMB.outBump = bmbCTex(bmbBallCanvas(BMB.num, 1024, 'bump', 7), false);
  BMB.outM = new THREE.MeshPhysicalMaterial({ map: BMB.outTex, bumpMap: BMB.outBump, bumpScale: 2, roughness: 0.42, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
  BMB.out = new THREE.Mesh(new THREE.SphereGeometry(RB, 64, 48), BMB.outM); BMB.out.castShadow = true; BMB.out.receiveShadow = true; BMB.out.visible = false; D.add(BMB.out);
  // ---- el mar de 100.000 bolas (una caja) y la bola de oro (una malla)
  const S0 = BMB.SEA; S0.X0 = S0.CX - (S0.N - 1) / 2 * S0.G; S0.Z0 = S0.CZ - (S0.N - 1) / 2 * S0.G;
  { const bx = new THREE.BoxGeometry(S0.N * S0.G, 2.3 * S0.R, S0.N * S0.G); bx.translate(S0.CX, 1.15 * S0.R, S0.CZ);
    BMB.sea = new THREE.Mesh(bx, bmbSeaMat()); BMB.sea.receiveShadow = true; BMB.sea.castShadow = false; BMB.sea.frustumCulled = false; BMB.sea.visible = false; G.add(BMB.sea); }
  BMB.cBox = new THREE.Color(0xe2cb9c); BMB.cGold = new THREE.Color(0xffc75a);
  BMB.goldM = new THREE.MeshPhysicalMaterial({ color: BMB.cBox.clone(), roughness: 0.45, metalness: 0, emissive: 0xff7c08, emissiveIntensity: 0, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 1.4 });
  BMB.gold = new THREE.Mesh(new THREE.SphereGeometry(S0.R, 48, 32), BMB.goldM); BMB.gold.castShadow = true; BMB.gold.visible = false; G.add(BMB.gold);
  BMB.goldS = glowSprite(0xffa832, 0.3, 0); BMB.goldS.material.depthTest = false; BMB.goldS.renderOrder = 30; G.add(BMB.goldS); BMB.goldS.visible = false;
  // ---- el Gordo: pedestal de oro, cojín de terciopelo rojo con borlas y la bola (GG en el suelo; sube desde y = −1,25)
  const GG = new THREE.Group(); GG.position.set(BMB.GORDO.x, 0, BMB.GORDO.z); G.add(GG); BMB.GG = GG; GG.visible = false;
  { const gm = bmbLit(new THREE.MeshStandardMaterial({ color: 0xd6a548, metalness: 1, roughness: 0.18, envMapIntensity: 1.35 }), BMB.LG);
    const ped = lathe([[0, 0], [0.1, 0], [0.1, 0.022], [0.088, 0.034], [0.066, 0.052], [0.05, 0.075], [0.04, 0.11], [0.035, 0.85], [0.042, 0.866], [0.036, 0.882], [0.04, 0.925], [0.06, 0.968], [0.072, 0.988], [0.072, 1.0], [0, 1.0]], 64, gm); GG.add(ped);
    for (const y of [0.11, 0.85]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0.5 ? 0.042 : 0.037, 0.0045, 8, 40), gm); r.rotation.x = Math.PI / 2; r.position.y = y + 0.006; GG.add(r); }
    const vel = bmbLit(new THREE.MeshPhysicalMaterial({ color: 0x3a030a, roughness: 0.9, sheen: 0.55, sheenColor: new THREE.Color(0xb0122a), sheenRoughness: 0.34, envMapIntensity: 0.3 }), BMB.LG);
    const cu = new THREE.Mesh(bmbPillow(0.136, 0.05), vel); cu.position.y = 1.03; cu.castShadow = true; cu.receiveShadow = true; GG.add(cu);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const b = sph(0.0065, gm, 12, 8); b.position.set(x * 0.059, 1.012, z * 0.059); GG.add(b);
      const ts = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.032, 12), gm); ts.position.set(x * 0.061, 0.992, z * 0.061); ts.castShadow = true; GG.add(ts); }
    BMB.gordoTex = { col: bmbCTex(bmbGordoCanvas('col')), rough: bmbCTex(bmbGordoCanvas('rough'), false), bump: bmbCTex(bmbGordoCanvas('bump'), false) };
    BMB.gordoM = new THREE.MeshPhysicalMaterial({ color: 0xffcf73, metalness: 1, roughness: 1, map: BMB.gordoTex.col, roughnessMap: BMB.gordoTex.rough, bumpMap: BMB.gordoTex.bump, bumpScale: 3,
      emissive: 0xff9a30, emissiveMap: BMB.gordoTex.col, emissiveIntensity: 0, envMapIntensity: 1.5 });
    BMB.gordo = new THREE.Mesh(new THREE.SphereGeometry(BMB.GR, 96, 64), BMB.gordoM); BMB.gordo.position.y = BMB.GORDO.y; BMB.gordo.castShadow = true; BMB.gordo.receiveShadow = true; GG.add(BMB.gordo);
    BMB.gordoS = glowSprite(0xffb347, 0.22, 0); BMB.gordoS.position.y = BMB.GORDO.y; GG.add(BMB.gordoS); }
  return G; }

// ---------------------------------------------------------------- estado
const _bmbQ = new THREE.Quaternion(), _bmbQ2 = new THREE.Quaternion(), _bmbQ3 = new THREE.Quaternion(), _bmbM = new THREE.Matrix4(), _bmbP = new THREE.Vector3(), _bmbS = new THREE.Vector3(), _bmbX = new THREE.Vector3(1, 0, 0);
// las bolas de dentro: las de la jaula giran con ella (solo las que quedan bajo la superficie del montón) y las dos capas de arriba ruedan.
// Para que cueste poco (SwiftShader): solo las que pueden verse (de la jaula, las de la cara que mira a la cámara; las de arriba, si la cámara
// está por encima de la superficie) y ordenadas de cerca a lejos (así la prueba de profundidad descarta pronto lo que queda tapado)
const _bmbCL = new THREE.Vector3(), _bmbFr = new THREE.Frustum(), _bmbPV = new THREE.Matrix4();
function bmbBalls(spin, flow, tilt) { const B = BMB.balls, A = B.instanceMatrix.array, CA = B.instanceColor.array, RB = BMB.RB, d = 2 * RB, cut = BMB.FILL - 0.45 * d;
  const cs = Math.cos(spin), sn = Math.sin(spin), c2 = Math.cos(spin - tilt), s2 = Math.sin(spin - tilt), WP = BMB.WP, WQ = BMB.WQ, WC = BMB.WC, NW = WP.length / 3;
  const T = BMB.tmp, P = T.P, Q = T.Q, Sc = T.S, Cc = T.C, Kd = T.K, Nc = T.N, CE = BMB.cellA.array; let n = 0;
  BMB.SC.updateWorldMatrix(true, false); _bmbCL.copy(cam.position); BMB.SC.worldToLocal(_bmbCL); const cx = _bmbCL.x, cy = _bmbCL.y, cz = _bmbCL.z;
  _bmbPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(BMB.SC.matrixWorld); _bmbFr.setFromProjectionMatrix(_bmbPV); const PL = _bmbFr.planes;
  const put = (px, py, pz, q, sc, C, ci, cell) => { for (let k = 0; k < 6; k++) { const pl = PL[k]; if (pl.normal.x * px + pl.normal.y * py + pl.normal.z * pz + pl.constant < -RB) return; }   // fuera del cuadro
    P[n * 3] = px; P[n * 3 + 1] = py; P[n * 3 + 2] = pz; Q[n * 4] = q.x; Q[n * 4 + 1] = q.y; Q[n * 4 + 2] = q.z; Q[n * 4 + 3] = q.w; Sc[n] = sc;
    Cc[n * 3] = C[ci * 3]; Cc[n * 3 + 1] = C[ci * 3 + 1]; Cc[n * 3 + 2] = C[ci * 3 + 2]; Kd[n] = (px - cx) ** 2 + (py - cy) ** 2 + (pz - cz) ** 2; Nc[n] = cell; n++; };
  _bmbQ.setFromAxisAngle(_bmbX, spin);
  for (let i = 0; i < NW; i++) { const x = WP[i * 3], y = WP[i * 3 + 1], z = WP[i * 3 + 2], yp = y * c2 - z * s2; if (yp > cut) continue;
    const py = y * cs - z * sn, pz = y * sn + z * cs, vx = cx - x, vy = cy - py, vz = cz - pz;
    if (x * vx + py * vy + pz * vz < -0.08 * BMB.RC * Math.sqrt(vx * vx + vy * vy + vz * vz)) continue;              // de espaldas a la cámara: tapada por el montón
    const k = clamp((cut - yp) / (0.8 * d)); _bmbQ2.set(WQ[i * 4], WQ[i * 4 + 1], WQ[i * 4 + 2], WQ[i * 4 + 3]).premultiply(_bmbQ); put(x, py, pz, _bmbQ2, 0.6 + 0.4 * k, WC, i, BMB.WN[i]); }
  const SU = BMB.SU, SQ = BMB.SQ, SCc = BMB.SCc, ct = Math.cos(tilt), st = Math.sin(tilt), K = BMB.K; _bmbQ3.setFromAxisAngle(_bmbX, tilt);
  if (cy * ct + cz * st > BMB.FILL + 0.02) for (let i = 0; i < SU.length; i++) { const b = SU[i], x0 = b[0], y0 = b[1], H = b[2], sp = b[4], r1 = b[5], r2 = b[6], trav = spin * K * sp;
    let u = (b[3] + trav / (2 * H)) % 1; if (u < 0) u += 1;
    const zz = -H + 2 * H * u, ke = clamp(Math.min(u, 1 - u) * 2 * H / d / 1.4);            // en los extremos de la fila se hunde (sale y entra bajo las demás)
    const r3 = (r1 * 7919 + r2 * 104729) % 1; let y = y0 - (1 - ke) * 0.9 * d + (r3 - 0.5) * 0.3 * d;   // (algo de desorden: no quedan en filas perfectas)
    if (!b[7]) { y += flow * 0.2 * d * Math.abs(Math.sin(trav / d * 0.9 + r1 * 40));            // la capa de arriba bota al rodar
      if (r1 < 0.014) { let v = (trav / (2 * H) * 1.7 + r2) % 1; if (v < 0) v += 1; y += flow * (0.05 + r2 * 0.1) * 4 * v * (1 - v); } }   // y unas pocas saltan por encima
    const xx = x0 + (r3 - 0.5) * 0.12 * d + flow * (r2 - 0.5) * 0.14 * d * Math.sin(trav / d * 0.7 + r1 * 9);
    _bmbQ2.set(SQ[i * 4], SQ[i * 4 + 1], SQ[i * 4 + 2], SQ[i * 4 + 3]).premultiply(_bmbQ.setFromAxisAngle(_bmbX, -trav / RB)).premultiply(_bmbQ3);
    put(xx, y * ct - zz * st, y * st + zz * ct, _bmbQ2, 0.55 + 0.45 * ke, SCc, i, BMB.SN[i]); }
  const I = T.I.subarray(0, n); for (let i = 0; i < n; i++) I[i] = i; I.sort((a, b) => Kd[a] - Kd[b]);
  B.geometry = BMB.ballG[n && Math.sqrt(Kd[I[0]]) * BMB.D.scale.x < 1.1 ? 1 : 0];             // de cerca, bolas más redondas (hay pocas en el cuadro)
  for (let j = 0; j < n; j++) { const i = I[j]; _bmbP.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); _bmbQ2.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]);
    _bmbM.compose(_bmbP, _bmbQ2, _bmbS.setScalar(Sc[i])); _bmbM.toArray(A, j * 16); CA[j * 3] = Cc[i * 3]; CA[j * 3 + 1] = Cc[i * 3 + 1]; CA[j * 3 + 2] = Cc[i * 3 + 2]; CE[j] = Nc[i]; }
  B.count = n; for (const [at, k] of [[B.instanceMatrix, 16], [B.instanceColor, 3], [BMB.cellA, 1]]) { at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, n) * k); at.needsUpdate = true; } }   // (solo se sube lo usado)
// la bola que sale: de dentro del montón a la boca (0–0,15), canal abajo acelerando (0,15–0,48), cae en la copa (0,48–0,58), se mece y se para
// (0,58–0,9). Rueda sobre el eje x y acaba con el número de frente (+z).
function bmbOut(u, num) { const O = BMB.out; O.visible = u > 0.001; if (!O.visible) return;
  if (num !== BMB.num) { BMB.num = num; const a = bmbBallCanvas(num, 1024, 'col', 7), b = bmbBallCanvas(num, 1024, 'bump', 7);
    BMB.outTex.image = a; BMB.outTex.needsUpdate = true; BMB.outBump.image = b; BMB.outBump.needsUpdate = true; }
  const { P0, P1, E, REST } = BMB.path, RB = BMB.RB, L01 = P0.distanceTo(P1), L12 = P1.distanceTo(E), L23 = E.distanceTo(REST), Ltot = L01 + L12 + L23; let s;
  if (u < 0.15) { const k = eio(u / 0.15); O.position.lerpVectors(P0, P1, k); s = k * L01; }
  else if (u < 0.48) { const k = (u - 0.15) / 0.33, kk = k * k; O.position.lerpVectors(P1, E, kk); s = L01 + kk * L12; }
  else if (u < 0.58) { const k = (u - 0.48) / 0.1; O.position.set(0, lerp(E.y, REST.y, k * k), lerp(E.z, REST.z + 0.004, k)); s = L01 + L12 + k * (L23 + 0.004); }
  else { const k = clamp((u - 0.58) / 0.32), dz = 0.004 * Math.exp(-3.2 * k) * Math.cos(k * Math.PI * 5.5) * (1 - k); O.position.set(0, REST.y + dz * dz / (2 * (0.024 - RB)), REST.z + dz); s = Ltot + dz; }
  O.rotation.set(-(s - Ltot) / RB, 0, 0); }
// s (todo opcional; bomboAt(t, {}) = el bombo quieto):
//   spin  rad   giro del bombo (eje x; con spin > 0 la cara de delante baja y el montón rueda hacia delante). 0
//   flow  0–1   cuánto se inclina y rueda el montón (≈ 25° y botes). Por defecto min(1, |spin| / 0,8): bájalo a 0 cuando el bombo se pare
//   glow  0–1   luz cálida dentro del bombo. 0
//   out   0–1   la bola que sale: 0 dentro · 0,15 en la boca · 0,48 al final de los carriles · 0,58 en la copa · 0,9 quieta. 0
//   num   texto su número ('07421'; un número se rellena con ceros a 5 cifras)
//   drum  0–1   el bombo entero (peana, canal y copa incluidos) escala desde el suelo bajo su centro. 1
//   sea   0–1   el mar de 100.000 bolas sale del suelo en una ola desde la peana (a 1, completo). 0
//   gold  0–1   la bola de oro del mar (x 0,297, z 0,793): se vuelve de oro, brilla e ilumina a sus vecinas. 0
//   dim   0–1   el resto del mar en penumbra (menos el charco de luz de la dorada). 0
//   gordo 0–1   sube la bola del Gordo con su pedestal desde el suelo (llega a 0,7; brilla de 0,45 a 1). 0
//   gordoSpin rad  giro de la bola del Gordo (eje y; 0 = «EL GORDO» de cara a +z)
function bomboAt(t, s) {
  const spin = s.spin ?? 0, flow = clamp(s.flow ?? Math.min(1, Math.abs(spin) / 0.8)), glow = clamp(s.glow ?? 0), out = clamp(s.out ?? 0),
    num = typeof s.num === 'number' ? String(Math.round(s.num)).padStart(5, '0') : String(s.num ?? '07421'),
    drum = clamp(s.drum ?? 1), sea = clamp(s.sea ?? 0), gold = clamp(s.gold ?? 0), gordo = clamp(s.gordo ?? 0);
  const dk = drum >= 0.999 ? 1 : eio(drum); BMB.D.visible = dk > 0.002;
  if (BMB.D.visible) { BMB.D.scale.setScalar(Math.max(1e-3, dk)); BMB.SP.rotation.x = spin; BMB.CR.rotation.x = spin;
    const tilt = BMB.TILT * eio(flow) * (spin < 0 ? -1 : 1); BMB.PF.rotation.x = tilt; bmbBalls(spin, flow, tilt); bmbOut(out, num);
    BMB.SC.updateWorldMatrix(true, false); _bmbP.setFromMatrixPosition(BMB.SC.matrixWorld);
    BMB.LU.bmbLP.value.copy(_bmbP).applyMatrix4(cam.matrixWorldInverse); BMB.LU.bmbLC.value.setRGB(1.0, 0.6, 0.26).multiplyScalar(4.5 * glow); BMB.LU.bmbLR.value = 0.6 * dk;
    BMB.glowS.visible = glow > 0.01; BMB.glowS.material.opacity = 0.32 * glow; }
  // ---- el mar
  BMB.sea.visible = sea > 0.001; const S0 = BMB.SEA, U = BMB.seaU;
  if (BMB.sea.visible) { const W = U.bmbWave.value.w, front = lerp(-0.2, 3.75 + 0.16 + W + 0.05, sea); U.bmbWave.value.z = front;
    if (BMB.D.visible) U.bmbHole.value.set(-1.37 * dk, 1.37 * dk, BMB.C.z - 0.82 * dk, BMB.C.z + 1.12 * dk); else U.bmbHole.value.set(1, -1, 1, -1);
    U.bmbHole2.value.set(BMB.GORDO.x, BMB.GORDO.z, gordo > 0.001 ? 0.105 : 0, 0); U.bmbDim.value = clamp(s.dim ?? 0); U.bmbPxA.value = 2 * Math.tan(cam.fov * D2 / 2) / (H * PR);
    const up = bmbUpJS(S0.GI, S0.GJ, front, W), gk = eio(gold); BMB.gold.visible = gold > 0.001 && up > 0.002;
    U.bmbGold.value.set(S0.GI, S0.GJ, 22 * gk * gk, BMB.gold.visible ? 1 : 0);
    if (BMB.gold.visible) { const lift = 0.003 * gk; BMB.gold.position.set(BMB.goldP.x, S0.R * (2 * up - 1) + lift, BMB.goldP.z); BMB.gold.rotation.y = t * 0.8;
      BMB.goldM.color.copy(BMB.cBox).lerp(BMB.cGold, gk); BMB.goldM.metalness = gk; BMB.goldM.roughness = lerp(0.45, 0.16, gk); BMB.goldM.emissiveIntensity = gk * gk * (4 + 0.4 * Math.sin(t * 5));
      U.bmbGoldP.value.copy(BMB.gold.position); BMB.goldS.visible = gk > 0.02; BMB.goldS.position.copy(BMB.gold.position); BMB.goldS.material.opacity = 0.7 * gk; BMB.goldS.scale.setScalar(0.12 + 0.16 * gk); } else BMB.goldS.visible = false; }
  else { BMB.gold.visible = false; BMB.goldS.visible = false; }
  // ---- el Gordo
  BMB.GG.visible = gordo > 0.001;
  if (BMB.GG.visible) { const r = eo(clamp(gordo / 0.7)), gl = eio(clamp((gordo - 0.45) / 0.55)); BMB.GG.position.y = -1.25 * (1 - r);
    BMB.gordo.rotation.set(0, (s.gordoSpin ?? 0) + (1 - r) * 2.4, 0); BMB.gordoM.emissiveIntensity = gl * (0.32 + 0.05 * Math.sin(t * 3));
    BMB.gordoS.material.opacity = 0.3 * gl; BMB.gordoS.visible = gl > 0.01; BMB.gordoS.scale.setScalar(0.2 + 0.04 * gl);
    BMB.GG.updateWorldMatrix(true, false); _bmbP.set(0, BMB.GORDO.y, 0).applyMatrix4(BMB.GG.matrixWorld);
    BMB.LG.bmbLP.value.copy(_bmbP).applyMatrix4(cam.matrixWorldInverse); BMB.LG.bmbLC.value.setRGB(1.0, 0.62, 0.25).multiplyScalar(0.25 * gl); BMB.LG.bmbLR.value = 0.08; }
}
