// ---------------------------------------------------------------- «Así funciona: el chip»: EL CIRCUITO, LOS TRANSISTORES Y LA UÑA (frase 6: 30,55–36,0 s)
// Dos sitios, lejos de todo lo demás:
//  · LA OBLEA (CHP.O = (0, −150, 0), a escala real): oblea de 300 mm pulida como un espejo (gris plata, irisación de difracción, cuadrícula de chips)
//    sobre su mesa. El haz violeta baja fino, en abanico, hasta la rendija de exposición sobre UN chip (10 × 10 mm, en el centro). La rendija barre el
//    chip y deja dibujada cada capa: pistas paralelas que cambian de dirección en cada capa, con sus vías; lo recién expuesto brilla y se enfría a cobre
//    (la última capa, a aluminio) y entre capa y capa crece el dieléctrico (vidrio). Con «finger» la oblea se desvanece y queda el chip terminado
//    sobre la uña de un dedo de verdad (una sola superficie de piel con poros y huellas; uña con lúnula, cutícula y borde libre).
//  · LA CIUDAD (CHP.CO = (0, −152, 0), una maqueta de ≈ 1,8 m): los transistores «en grande» para volar por encima a 10–50 cm: sustrato, aletas de
//    silicio, puertas que las cruzan (con espaciadores), epitaxias de fuente y drenador, contactos y cuatro niveles de cobre con sus vías, cortados en
//    terrazas (al fondo, todo el cobre; delante, solo los transistores), con calima y contraluz.
//    Por el cobre corren unas señales cian (la corriente).
// Encuadres sugeridos (mundo): CHP_CAMS. Estado: chipAt(t, { beam, layers, city, finger, … }) (ver abajo).
const CHP = { O: new THREE.Vector3(0, -150, 0), CO: new THREE.Vector3(0, -152, 0), die: 0.010, pitch: 0.0102, wr: 0.15, vh: [0.019, 0.042],   // vh: alturas del velo (m)
  // altura de cada capa sobre el chip (m): tres finas (lámina dibujada) y tres gruesas (pistas de verdad); exageradas para que se vea que se apilan
  LY: [[0.000018, 0.00003], [0.00006, 0.000072], [0.0001, 0.000112], [0.00015, 0.00021], [0.00027, 0.00034], [0.00042, 0.00052]] };
// encuadres sugeridos [px, py, pz, lx, ly, lz, fov] en coordenadas del MUNDO (luces: lightRig(punto mirado, 0,06, RIG.chip), como en 30_story, sirve para todos;
// en la ciudad, r = 0,08–0,1 da una luz algo más abierta)
const CHP_CAMS = (() => { const o = CHP.O, c = CHP.CO, W = (p, l, f = 30) => [o.x + p[0], o.y + p[1], o.z + p[2], o.x + l[0], o.y + l[1], o.z + l[2], f],
  C = (p, l, f = 30) => [c.x + p[0], c.y + p[1], c.z + p[2], c.x + l[0], c.y + l[1], c.z + l[2], f];
  // wafer: la oblea y el haz · die → die2: el chip mientras se dibuja (acercándose despacio; die2, a 4,9 cm, aún sin velo) · city → cityEnd: de los niveles de
  // cobre a los transistores (vuelo) · cityClose: los transistores de cerca · finger → finger2: el chip sobre la uña (a ≈ 12 cm, girando un poco alrededor)
  return { wafer: W([0.0, 0.29, 0.41], [0, 0, -0.012]), die: W([0, 0.047, 0.034], [0, 0.0003, 0.0005]), die2: W([0.002, 0.04, 0.029], [0, 0.0003, 0.0005]),
    city: C([0, 0.40, 0.06], [0, 0.03, -0.26]), cityEnd: C([0.03, 0.11, -0.56], [0, 0.01, -0.8]), cityClose: C([0.07, 0.075, -0.76], [0.02, 0.01, -0.88]),
    finger: W([0.045, 0.065, 0.085], [-0.003, -0.006, 0]), finger2: W([0.066, 0.068, 0.066], [-0.003, -0.006, 0]) }; })();
function chpTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const chpSs = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const chpSmin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };

// ---------------------------------------------------------------- utilidades de geometría y materiales
// cajas alineadas con los ejes [x0, y0, z0, x1, y1, z1] → una sola geometría (posición, normal, uv)
const CHP_BOXF = [[[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]];
function chpBoxes(list) { const n = list.length, P = new Float32Array(n * 72), N = new Float32Array(n * 72), U = new Float32Array(n * 48), I = new Uint32Array(n * 36), uv = [0, 0, 1, 0, 1, 1, 0, 1];
  list.forEach((b, k) => { let f = 0; for (const [nn, cs] of CHP_BOXF) { const v0 = k * 24 + f * 4; cs.forEach((c, j) => { const v = v0 + j; P[v * 3] = b[c[0] ? 3 : 0]; P[v * 3 + 1] = b[c[1] ? 4 : 1]; P[v * 3 + 2] = b[c[2] ? 5 : 2];
      N[v * 3] = nn[0]; N[v * 3 + 1] = nn[1]; N[v * 3 + 2] = nn[2]; U[v * 2] = uv[j * 2]; U[v * 2 + 1] = uv[j * 2 + 1]; });
    I.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], (k * 6 + f) * 6); f++; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
// prisma unidad a lo largo de z (−0,5…0,5) con sección 1 × 1 de esquinas redondeadas (normales suaves en las esquinas): pistas, aletas, puertas
function chpBeamGeo(r = 0.2, n = 2) { const ring = [], cs = [[0.5 - r, 0.5 - r, 0], [-0.5 + r, 0.5 - r, 0.5], [-0.5 + r, -0.5 + r, 1], [0.5 - r, -0.5 + r, 1.5]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= n; k++) { const a = (a0 + k / n * 0.5) * Math.PI; ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  const P = [], N = [], I = [], m = ring.length;
  for (const z of [-0.5, 0.5]) for (const [x, y, nx, ny] of ring) { P.push(x, y, z); N.push(nx, ny, 0); }
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; I.push(i, j, m + j, i, m + j, m + i); }
  for (const [z, s] of [[-0.5, -1], [0.5, 1]]) { const b = P.length / 3; P.push(0, 0, z); N.push(0, 0, s); for (const [x, y] of ring) { P.push(x, y, z); N.push(0, 0, s); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (s > 0) I.push(b, b + 1 + i, b + 1 + j); else I.push(b, b + 1 + j, b + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
// prisma de caras planas (sección = polígono convexo en sentido antihorario, de y = 0 a 1) a lo largo de z: epitaxias de fuente y drenador
function chpFacetGeo(pts) { const P = [], N = [], I = [], m = pts.length;
  for (let i = 0; i < m; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % m], l = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / l, ny = -(x1 - x0) / l, b = P.length / 3;
    P.push(x0, y0, -0.5, x1, y1, -0.5, x1, y1, 0.5, x0, y0, 0.5); for (let k = 0; k < 4; k++) N.push(nx, ny, 0); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const cx = pts.reduce((a, p) => a + p[0], 0) / m, cy = pts.reduce((a, p) => a + p[1], 0) / m;
  for (const [z, s] of [[-0.5, -1], [0.5, 1]]) { const b = P.length / 3; P.push(cx, cy, z); N.push(0, 0, s); for (const [x, y] of pts) { P.push(x, y, z); N.push(0, 0, s); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (s > 0) I.push(b, b + 1 + i, b + 1 + j); else I.push(b, b + 1 + j, b + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
// posición en el mundo para los sombreadores (con instancias)
const CHP_WV = ['#include <common>\nvarying vec3 vChpW;', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvChpW = (modelMatrix * wq).xyz; }'];
function chpWorldPos(sh) { sh.vertexShader = sh.vertexShader.replace('#include <common>', CHP_WV[0]).replace('#include <project_vertex>', CHP_WV[1]);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vChpW;'); }
// calima de la ciudad: niebla por distancia a la cámara + fundido (hzFade = 1: todo calima, para que la ciudad salga del fondo). El color de la calima es
// el del propio fondo en esa dirección (el mismo degradado y halo que la esfera del fondo, S.bgU): lo lejano se funde con el fondo sin horizonte
// (el mismo sombreador sirve de VELO para la oblea y el dedo: CHP_VL, sin calima por distancia, solo el fundido al color del fondo)
const CHP_HZ = { hzK: { value: 0.95 }, hzFade: { value: 0 } }, CHP_VL = { hzK: { value: 0 }, hzFade: { value: 0 } };
function chpHaze(m, add = false, HZ = CHP_HZ) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); const B = S.bgU; Object.assign(sh.uniforms, HZ, { bgTop: B.top, bgBot: B.bot, bgHalo: B.halo, bgFwd: B.fwd, bgHK: B.haloK, bgHW: B.haloW });
    if (!/vChpW/.test(sh.vertexShader)) chpWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 bgTop, bgBot, bgHalo, bgFwd; uniform float hzK, hzFade, bgHK, bgHW;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n{ vec3 dv = normalize(vChpW - cameraPosition); vec3 hc = mix(bgBot, bgTop, smoothstep(0.0, 1.0, dv.y * 0.5 + 0.5)) + bgHalo * bgHK * pow(max(0.0, dot(dv, normalize(bgFwd))), bgHW);' +
        ' float hd = hzK * length(vViewPosition); float hz = max(1.0 - exp(-hd * hd), hzFade); ' + (add ? 'gl_FragColor.rgb *= 1.0 - hz; }' : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, hc, hz); }')); };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => k0 + '|chpHaze' + (add ? 'A' : ''); return m; }
// pista de una capa del chip: metal con el «brillo de exposición» justo detrás de la rendija (gX: x de la rendija en el mundo, gDir: sentido del barrido)
// y un plano de corte que solo deja ver lo ya expuesto
function chpLayerMat(o) { const m = new THREE.MeshStandardMaterial(o), U = { gX: { value: 0 }, gDir: { value: 1 }, gK: { value: 0 }, gA: { value: 0 }, gW: { value: 0.0007 }, gCol: { value: new THREE.Color(0xb59bff) } };
  m.userData.U = U; m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)]; m.clipShadows = true;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); chpWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gX, gDir, gK, gA, gW; uniform vec3 gCol;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float b = (gX - vChpW.x) * gDir; totalEmissiveRadiance += gCol * (gK * exp(-max(b, 0.0) / gW) + gA); }'); };
  m.customProgramCacheKey = () => 'chpLayer'; return m; }
// vidrio que solo refleja (negro y aditivo): el dieléctrico que crece entre capa y capa del chip
function chpGlass(o = {}) { return new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.85, iridescenceIOR: 1.45,
  iridescenceThicknessRange: [220, 640], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 1.5, ...o }); }
// reflejos de la oblea y del chip: una sala oscura con una caja de luz grande al fondo y arriba (la oblea, que es un espejo, la refleja: gris plata),
// una tira en el techo y unos paneles de color (violeta del haz, cian, ámbar)
function chpEnv() { const sc = new THREE.Scene(), dome = new THREE.SphereGeometry(10, 48, 24), pp = dome.attributes.position, col = [], c = new THREE.Color(), top = new THREE.Color('#6d7486'), hor = new THREE.Color('#101219'), bot = new THREE.Color('#030305');
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / 10; if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.85)); else c.copy(hor).lerp(bot, Math.min(1, -y * 4)); col.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sc.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const soft = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1), a = (1 - chpSs(0.72, 1, u)) * (1 - chpSs(0.6, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  const panel = (dir, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));   // cajas de luz de bordes suaves
    const d = new THREE.Vector3(...dir).normalize(); m.position.copy(d).multiplyScalar(8); m.lookAt(0, 0, 0); sc.add(m); };
  panel([0, 0.5, -1], 7, 2.3, '#e4ebff', 1.85); panel([-0.75, 0.55, -0.75], 4, 2.2, '#e8eeff', 1.4); panel([0, 1, 0.25], 6, 0.9, '#c9d5ff', 0.4); panel([-1, 0.3, -0.25], 2.6, 4.5, '#7a5cff', 0.55);
  panel([1, 0.22, -0.35], 2.2, 4, '#2ad8ff', 0.3); panel([0.55, 0.06, 1], 4, 1.1, '#ff9a4a', 0.25); panel([-0.7, 0.6, 0.6], 3, 1.6, '#ffffff', 0.3);
  return PMREM.fromScene(sc, 0.025).texture; }
// color espectral (λ en nm → RGB, aproximación de Zucconi) para la difracción
const CHP_SPEC = `vec3 chpB3(vec3 x, vec3 y0){ vec3 y = 1. - x * x; return clamp(y - y0, 0., 1.); }
vec3 chpSpec(float w){ float x = clamp((w - 400.) / 300., 0., 1.);
  return chpB3(vec3(3.54585104, 2.93225262, 2.41593945) * (x - vec3(0.69549072, 0.49228336, 0.27699880)), vec3(0.02312639, 0.15225084, 0.52607955))
       + chpB3(vec3(3.90307140, 3.21182957, 3.96587128) * (x - vec3(0.11748627, 0.86755042, 0.66077860)), vec3(0.84897130, 0.88445281, 0.73949448)); }`;

// ---------------------------------------------------------------- EL CHIP: plano de bloques y pistas de cada capa
// bloques del chip (mm, centrado; x0, z0, x1, z1, tipo): dos núcleos grandes, cuatro pequeños, GPU (4 × 5 núcleos iguales), NPU, cachés SRAM, imagen
const CHP_FP = [[-4.45, -4.45, -2.4, -1.85, 'cpu'], [-2.3, -4.45, -0.25, -1.85, 'cpu'], [-4.45, -1.75, -0.25, 0.55, 'sram'], [0.35, -4.45, 4.45, 0.55, 'gpu'],
  [-4.45, 0.65, -1.55, 4.45, 'npu'], [-1.45, 0.65, 0.05, 1.6, 'cpu2'], [0.15, 0.65, 1.6, 1.6, 'cpu2'], [-1.45, 1.7, 0.05, 2.6, 'cpu2'], [0.15, 1.7, 1.6, 2.6, 'cpu2'],
  [1.7, 0.65, 4.45, 2.6, 'isp'], [-1.45, 2.7, 4.45, 4.45, 'sram']];
// rectángulos de una capa L (1–6): [x0, z0, x1, z1, k] en mm (k: 0 pista, 1 vía, 2 pad). Las capas impares van a lo largo de x; las pares, de z.
function chpRects(L) { const R = rng(97 + L * 13), out = [], hor = L % 2 === 1;
  const put = (c, a, b, w, k = 0) => { if (b - a < 0.012) return; out.push(hor ? [a, c - w / 2, b, c + w / 2, k] : [c - w / 2, a, c + w / 2, b, k]); };
  if (L <= 4) { const P0 = [0.045, 0.055, 0.07, 0.15][L - 1];
    for (const [x0, z0, x1, z1, ty] of CHP_FP) { const p = P0 * ({ cpu: 1, cpu2: 0.92, sram: 0.84, gpu: 1.05, npu: 0.95, isp: 1.12 }[ty]), w = p * 0.5;
      if (ty === 'gpu') { const nx = 4, nz = 5, tw = (x1 - x0) / nx, th = (z1 - z0) / nz, ch = 0.09;      // núcleos de la GPU: el mismo dibujo repetido
        for (let ti = 0; ti < nx; ti++) for (let tj = 0; tj < nz; tj++) { const RT = rng(400 + L), tx0 = x0 + ti * tw + ch / 2, tz0 = z0 + tj * th + ch / 2, tx1 = tx0 + tw - ch, tz1 = tz0 + th - ch;
          const d0 = hor ? tz0 : tx0, d1 = hor ? tz1 : tx1, e0 = hor ? tx0 : tz0, e1 = hor ? tx1 : tz1, n = Math.floor((d1 - d0) / p);
          for (let i = 0; i < n; i++) { const c = d0 + (i + 0.5) * p; if (i % 9 === 4) { put(c, e0, e1, w * 1.7); continue; } let a = e0 + RT() * p * 3;
            while (a < e1) { const b = Math.min(e1, a + p * (2 + RT() * RT() * 26)); if (RT() > 0.15) put(c, a, b, w); a = b + p * (0.8 + RT() * 3); } } }
        continue; }
      const c0 = hor ? z0 : x0, c1 = hor ? z1 : x1, a0 = hor ? x0 : z0, a1 = hor ? x1 : z1, n = Math.floor((c1 - c0) / p), off = ((c1 - c0) - n * p) / 2;
      for (let i = 0; i < n; i++) { const c = c0 + off + (i + 0.5) * p;
        if (ty === 'sram') { const sg = p * 4.2, gp = p * 1.4, ph = (i % 2) * (sg + gp) * 0.5; for (let a = a0 + ph; a < a1; a += sg + gp) put(c, a, Math.min(a1, a + sg), w); continue; }
        if (i % 12 === 6) { put(c, a0, a1, w * 1.8); continue; }                                            // raíl de alimentación
        let a = a0 + R() * p * 4; while (a < a1) { const b = Math.min(a1, a + p * (2 + R() * R() * 45)); if (R() > 0.12) put(c, a, b, w); a = b + p * (0.8 + R() * 4.5); } } }
    // anillo de entrada/salida: pistas cortas hacia los pads (perpendiculares al borde) y buses a lo largo del borde
    const p = P0 * 1.3;
    for (let c = -4.45 + p / 2; c < 4.45; c += p) { if (R() > 0.3) { put(c, -4.95, -4.55, p * 0.5); put(c, 4.55, 4.95, p * 0.5); } }
    for (let q = 0; q < 4; q++) { const c = 4.6 + q * 0.09; put(c, -4.5, 4.5, 0.045); put(-c, -4.5, 4.5, 0.045); }
    if (L <= 3) for (const r of out.slice()) if (r[4] === 0 && R() < 0.35) { const l = hor ? r[2] - r[0] : r[3] - r[1], w2 = hor ? r[3] - r[1] : r[2] - r[0], t = R() * Math.max(0, l - w2);  // vías
      out.push(hor ? [r[0] + t, r[1] - w2 * 0.1, r[0] + t + w2 * 1.1, r[3] + w2 * 0.1, 1] : [r[0] - w2 * 0.1, r[1] + t, r[2] + w2 * 0.1, r[1] + t + w2 * 1.1, 1]); } }
  else if (L === 5) { for (const [x0, z0, x1, z1, ty] of CHP_FP) { const p = ty === 'sram' ? 0.5 : 0.3, c0 = z0 + 0.06, c1 = z1 - 0.06;   // a lo largo de x, por bloques
      for (let c = c0 + p / 2; c < c1; c += p) { let a = x0 + 0.05 + R() * 0.3; while (a < x1 - 0.05) { const b = Math.min(x1 - 0.05, a + 0.5 + R() * 2.2); put(c, a, b, ty === 'gpu' ? 0.09 : 0.12); a = b + 0.12 + R() * 0.35; } } } }
  else { for (const [x0, z0, x1, z1] of CHP_FP) { const n = Math.max(2, Math.round((x1 - x0) / 0.8)); for (let i = 0; i < n; i++) put(x0 + (i + 0.5) * (x1 - x0) / n, z0 + 0.02, z1 - 0.02, 0.07);   // rejilla de alimentación por bloque
      out.push([x0, z0, x1, z0 + 0.035, 0], [x0, z1 - 0.035, x1, z1, 0], [x0, z0, x0 + 0.035, z1, 0], [x1 - 0.035, z0, x1, z1, 0]); }                                   // y su contorno
    for (let q = -4.35; q <= 4.36; q += 0.3) for (const s of [-1, 1]) { out.push([q - 0.11, s * 4.72 - 0.11, q + 0.11, s * 4.72 + 0.11, 2]); if (Math.abs(q) < 4.3) out.push([s * 4.72 - 0.11, q - 0.11, s * 4.72 + 0.11, q + 0.11, 2]); }
    for (const e of [4.93, 4.87]) { out.push([-e, -e, e, -e + 0.03, 0], [-e, e - 0.03, e, e, 0], [-e, -e, -e + 0.03, e, 0], [e - 0.03, -e, e, e, 0]); } }       // anillo de sellado
  return out; }
// lámina de una capa fina (lienzo 2048 px = 10 mm): pistas de cobre opacas, vías de wolframio, transparente entre pistas
function chpLayerCanvas(rects, col, viaCol, px = 2048) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10;
  for (const [x0, z0, x1, z1, k] of rects) { g.fillStyle = k === 1 ? viaCol : col; g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); } return c; }
// el silicio de debajo (transistores: tramas muy finas, cada bloque con su tono)
function chpBaseCanvas(px = 2048) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10, R = rng(5);
  g.fillStyle = '#2a2932'; g.fillRect(0, 0, px, px);
  const tone = { cpu: '#353342', cpu2: '#33323f', sram: '#2c3a3c', gpu: '#3a3240', npu: '#3d3632', isp: '#323848' };
  for (const [x0, z0, x1, z1, ty] of CHP_FP) { const X = (x0 + 5) * s, Z = (z0 + 5) * s, Wd = (x1 - x0) * s, Hd = (z1 - z0) * s; g.fillStyle = tone[ty]; g.fillRect(X, Z, Wd, Hd);
    g.fillStyle = 'rgba(160,150,190,0.10)'; const st = ty === 'sram' ? 3 : 4; for (let i = 0; i < Wd; i += st) g.fillRect(X + i, Z, 1, Hd);
    g.fillStyle = 'rgba(20,18,28,0.35)'; for (let k = 0; k < Wd * Hd / 900; k++) g.fillRect(X + R() * Wd, Z + R() * Hd, 2 + R() * 14, 1 + R() * 3); }
  g.strokeStyle = 'rgba(190,195,210,0.5)'; g.lineWidth = s * 0.05; g.strokeRect(s * 0.08, s * 0.08, px - s * 0.16, px - s * 0.16); return c; }

// el chip terminado visto desde fuera (lienzo de px × px = 10 mm): gris plata, cada bloque con su tono y su trama, la rejilla de aluminio y los pads
let CHP_LOOK = null;
function chpDieLook(px = 1024) { if (CHP_LOOK && CHP_LOOK.width === px) return CHP_LOOK; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10;
  g.fillStyle = '#6a6f79'; g.fillRect(0, 0, px, px);
  const tone = { cpu: '#7a7e86', cpu2: '#767a83', sram: '#626d6e', gpu: '#7d7a80', npu: '#837d74', isp: '#6e7581' };
  for (const [x0, z0, x1, z1, ty] of CHP_FP) { g.fillStyle = tone[ty]; g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); }
  for (const [L, col] of [[2, 'rgba(140,112,104,0.12)'], [3, 'rgba(150,120,110,0.16)'], [4, 'rgba(160,125,110,0.22)'], [5, 'rgba(170,135,118,0.26)'], [6, 'rgba(176,182,192,0.38)']]) { g.fillStyle = col; for (const [x0, z0, x1, z1] of chpRects(L)) g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); }
  if (px >= 512) CHP_LOOK = c; return c; }
// ---------------------------------------------------------------- LA OBLEA, LA MESA Y EL HAZ
function chpBuildWafer(G) { const W = new THREE.Group(); G.add(W); CHP.W = W;
  const tile = document.createElement('canvas'); tile.width = tile.height = 137; { const t = tile.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(chpDieLook(1024), 0, 0, 137, 137); }
  const PX = 4096, mm = PX / 300, wtex = canvasTex(PX, PX, (g) => { g.fillStyle = '#b4b9c1'; g.fillRect(0, 0, PX, PX);   // fuera del dibujo y en las calles: silicio pulido (refleja más)
    g.save(); g.beginPath(); g.arc(PX / 2, PX / 2, 147 * mm, 0, Math.PI * 2); g.clip();
    const P = CHP.pitch * 1000, n = Math.ceil(150 / P);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const cx = i * P, cz = j * P; if (Math.hypot(Math.max(0, Math.abs(cx) - 5), Math.max(0, Math.abs(cz) - 5)) > 147) continue;
      g.drawImage(tile, PX / 2 + (cx - 5) * mm, PX / 2 + (cz - 5) * mm, 10 * mm, 10 * mm); }
    g.restore(); g.strokeStyle = 'rgba(70,74,82,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(PX / 2, PX / 2, 147 * mm, 0, Math.PI * 2); g.stroke(); });
  wtex.anisotropy = 8;
  // la oblea: disco de 300 mm y 0,78 mm con el canto redondeado y la muesca de orientación
  const sh = new THREE.Shape(), r0 = CHP.wr - 0.0003, NP = 720; for (let i = 0; i <= NP; i++) { const a = i / NP * Math.PI * 2, da = Math.abs(((a - 4.4 + Math.PI) % (2 * Math.PI)) - Math.PI);
    const r = r0 - Math.max(0, 0.0011 - da * r0 * 0.75); if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0002, bevelEnabled: true, bevelThickness: 0.00029, bevelSize: 0.0003, bevelSegments: 4, curveSegments: 1 });
  { const uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.3 + 0.5, p.getY(i) / 0.3 + 0.5); }
  CHP.dfU = { dfLp: { value: new THREE.Vector3() }, dfLc: { value: new THREE.Color() }, dfK: { value: 0.35 }, dfD: { value: 430 }, dfD2: { value: 5200 }, dfL2: { value: new THREE.Vector3(0, 0.42, -1).normalize() }, dfO: { value: CHP.O.clone() } };
  const mkTop = (map, o = {}) => { const top = new THREE.MeshPhysicalMaterial({ map, metalness: 1, roughness: 0.045, iridescence: 0.12, iridescenceIOR: 1.45, iridescenceThicknessRange: [260, 520], envMapIntensity: 1, ...o });
  top.onBeforeCompile = sh2 => { Object.assign(sh2.uniforms, CHP.dfU); chpWorldPos(sh2);
    sh2.fragmentShader = sh2.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 dfLp, dfLc, dfL2, dfO; uniform float dfK, dfD, dfD2;\n' + CHP_SPEC)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(cameraPosition - vChpW), L = normalize(dfLp - vChpW); vec2 tg = V.xz + L.xz, t2 = V.xz + dfL2.xz;   // difracción: componente tangencial
        vec3 c = vec3(0.), c2 = vec3(0.);
        for (int k = -1; k <= 1; k++) { float f = 1.0 + float(k) * 0.07; c += chpSpec(dfD * f * abs(tg.x)) + chpSpec(dfD * f * abs(tg.y));
          for (int m = 1; m <= 2; m++) { float fm = float(m); c2 += (chpSpec(dfD2 * f * abs(t2.x) / fm) + chpSpec(dfD2 * f * abs(t2.y) / fm)) / fm; } }
        vec2 q = abs(fract((vChpW.xz - dfO.xz) / ${(CHP.pitch).toFixed(5)} + 0.5) - 0.5) * ${(CHP.pitch).toFixed(5)};   // calles entre chips: no difractan
        float r = length(vChpW.xz - dfO.xz), msk = (1.0 - smoothstep(0.1465, 0.1475, r)) * (1.0 - smoothstep(0.0049, 0.00502, max(q.x, q.y)));
        totalEmissiveRadiance += (c * dfLc * 0.5 + c2 * 0.1) * dfK * msk / 3.0; }`); }; return top; }, top = mkTop(wtex); CHP.mkTop = mkTop;
  const edge = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 1, roughness: 0.2 });
  const waf = new THREE.Mesh(geo, [top, edge]); waf.rotation.x = -Math.PI / 2; waf.position.y = -(0.0002 + 0.00029); waf.receiveShadow = true; W.add(waf); CHP.waf = waf;   // la cara de arriba, en y = 0
  // los chips vecinos del central, con más detalle (5 × 5 chips en una lámina de 2048 px; el central es un agujero: ahí está el chip de verdad)
  { const NPX = 2048, ext = CHP.pitch * 5, k = NPX / (ext * 1000), look = chpDieLook(1024), nt = canvasTex(NPX, NPX, (g) => { g.fillStyle = '#b4b9c1'; g.fillRect(0, 0, NPX, NPX); g.imageSmoothingQuality = 'high';
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = NPX / 2 + (i * CHP.pitch * 1000 - 5) * k, y = NPX / 2 + (j * CHP.pitch * 1000 - 5) * k; if (i === 0 && j === 0) g.clearRect(x + 1, y + 1, 10 * k - 2, 10 * k - 2); else g.drawImage(look, x, y, 10 * k, 10 * k); } });
    const nm = mkTop(nt, { alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), near = new THREE.Mesh(new THREE.PlaneGeometry(ext, ext), nm); near.rotation.x = -Math.PI / 2; near.position.y = 0.000004; near.receiveShadow = true; W.add(near); CHP.wafNear = nm; }
  waf.onBeforeRender = () => { const k = S.L && S.L.key; if (k) { CHP.dfU.dfLp.value.copy(k.position); CHP.dfU.dfLc.value.copy(k.color).multiplyScalar(Math.min(2, k.intensity / Math.max(0.01, k.position.distanceTo(CHP.O) ** 1.4) * 0.02)); } };
  // la mesa: el portaobleas negro (con un bisel metálico) y la plataforma, más grande y mate
  const chM = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.5, metalness: 0.35 }), stM = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.62, metalness: 0.25 }), riM = new THREE.MeshStandardMaterial({ color: 0x5b606a, roughness: 0.25, metalness: 1 });
  const ch = cyl(0.153, 0.153, 0.012, chM, 128); ch.position.y = -0.00078 - 0.006; W.add(ch);
  const ri = new THREE.Mesh(new THREE.TorusGeometry(0.153, 0.0012, 8, 160), riM); ri.rotation.x = Math.PI / 2; ri.position.y = -0.0008; W.add(ri);
  const st = cyl(0.34, 0.34, 0.03, stM, 128); st.position.y = -0.0128 - 0.015; W.add(st);
  CHP.wafMats = [top, edge, chM, stM, riM, CHP.wafNear];
  // el haz: un abanico fino de luz violeta que baja hasta la rendija (dos tiras que miran siempre a la cámara, con perfil gaussiano) + la rendija y su resplandor
  const B = new THREE.Group(); G.add(B); CHP.beam = B;
  const bt = canvasTex(64, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1) * 2 - 1, v = 1 - y / (h - 1);   // v = 0 abajo
      const a = Math.exp(-u * u * 3.2) * (0.25 + 0.75 * Math.exp(-v * 3.5)) * (1 - chpSs(0.85, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  bt.colorSpace = THREE.NoColorSpace;
  CHP.beamM = new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(0x8f6bff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const NR = 24; CHP.beamQ = [[CHP.beamM, 1], [CHP.beamM.clone(), 0.28]].map(([m, k]) => { const gq = new THREE.BufferGeometry(), uv = [], ix = [];   // tira de 24 filas (sin la deformación de un trapecio de 2 triángulos)
    for (let r = 0; r <= NR; r++) uv.push(0, r / NR, 1, r / NR); for (let r = 0; r < NR; r++) { const a = r * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NR + 1) * 6), 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gq.setIndex(ix);
    const q = new THREE.Mesh(gq, m); q.renderOrder = 8; q.frustumCulled = false; q.userData.k = k; B.add(q); return q; });
  CHP.beamQ[1].material.color.set(0xd8c8ff);
  CHP.slitM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd9c8ff).multiplyScalar(5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.slit = new THREE.Mesh(new THREE.BoxGeometry(0.00011, 0.00002, 0.0104), CHP.slitM); CHP.slit.renderOrder = 9; B.add(CHP.slit);
  const gt = canvasTex(128, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  CHP.slitGM = new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(0x9a74ff).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.slitG = new THREE.Mesh(new THREE.PlaneGeometry(0.0022, 0.0112), CHP.slitGM); CHP.slitG.rotation.x = -Math.PI / 2; CHP.slitG.renderOrder = 9; B.add(CHP.slitG);
  // el campo que se expone: un cuadrado violeta muy suave sobre todo el chip
  const ft = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1), a = (1 - chpSs(0.78, 1, u)) * (1 - chpSs(0.78, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  ft.colorSpace = THREE.NoColorSpace;
  CHP.fieldM = new THREE.MeshBasicMaterial({ map: ft, color: new THREE.Color(0x6d4cff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.field = new THREE.Mesh(new THREE.PlaneGeometry(0.0124, 0.0124), CHP.fieldM); CHP.field.rotation.x = -Math.PI / 2; CHP.field.position.y = 0.000006; CHP.field.renderOrder = 7; G.add(CHP.field);
  return W; }

// ---------------------------------------------------------------- EL CHIP (en el centro de la oblea): silicio + 6 capas + vías + dieléctrico
function chpBuildDie(G) { const D = new THREE.Group(); G.add(D); CHP.D = D; const s = CHP.die, mm = 0.001;
  const baseT = chpTex(chpBaseCanvas());
  const siM = new THREE.MeshStandardMaterial({ color: 0x3a3c44, metalness: 0.55, roughness: 0.42 }), topM = new THREE.MeshStandardMaterial({ map: baseT, metalness: 0.5, roughness: 0.3 }), botM = new THREE.MeshStandardMaterial({ color: 0x4a4d55, metalness: 0.6, roughness: 0.55 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(s, 0.0003, s), [siM, siM, topM, botM, siM, siM]); base.position.y = 0.000005 - 0.00015; base.castShadow = true; base.receiveShadow = true; D.add(base); CHP.base = base;
  const cols = ['#a9705a', '#b27a62', '#b9846a', '#bd8a6d', '#c39475', '#aeb3bb'], via = '#a3a8b0';
  CHP.L = []; const R = [1, 2, 3, 4, 5, 6].map(chpRects);
  for (let i = 0; i < 6; i++) { const [y0, y1] = CHP.LY[i];
    if (i < 3) { const t = chpTex(chpLayerCanvas(R[i], cols[i], via));
      const m = chpLayerMat({ map: t, metalness: 1, roughness: 0.3, alphaTest: 0.12, alphaToCoverage: true, side: THREE.DoubleSide });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.x = -Math.PI / 2; p.position.y = y1; D.add(p); CHP.L.push({ obj: p, mats: [m] }); continue; }
    const m = chpLayerMat({ color: cols[i], metalness: 1, roughness: i === 5 ? 0.32 : 0.26 }), vm = chpLayerMat({ color: via, metalness: 1, roughness: 0.3 });
    vm.clippingPlanes = m.clippingPlanes; vm.userData.U = m.userData.U; vm.onBeforeCompile = m.onBeforeCompile;
    const boxes = R[i].map(([x0, z0, x1, z1]) => [x0 * mm, y0, z0 * mm, x1 * mm, y1, z1 * mm]);
    const grp = new THREE.Group(); D.add(grp); grp.add(new THREE.Mesh(chpBoxes(boxes), m));
    // vías hacia la capa de abajo: en los cruces con las pistas de debajo (las de la capa 4 bajan a la lámina 3)
    const vias = [], yb = CHP.LY[i - 1][1], rnd = rng(700 + i);
    if (i === 3) { for (const b of R[i]) if (rnd() < 0.5) { const w = b[2] - b[0], zc = b[1] + rnd() * (b[3] - b[1] - w); vias.push([b[0] * mm + w * 0.15 * mm, yb, zc * mm, b[2] * mm - w * 0.15 * mm, y0, (zc + w * 0.7) * mm]); } }
    else { const lo = R[i - 1].filter(r => r[4] === 0);   // en los cruces de cada pista con las de la capa de debajo
      for (const b of R[i]) { if (b[4] !== 0) continue; for (const r of lo) { const ix0 = Math.max(b[0], r[0]), ix1 = Math.min(b[2], r[2]), iz0 = Math.max(b[1], r[1]), iz1 = Math.min(b[3], r[3]);
          if (ix1 - ix0 > 0.02 && iz1 - iz0 > 0.02 && rnd() < (i === 5 ? 0.55 : 0.22)) { const ex = (ix1 - ix0) * 0.12, ez = (iz1 - iz0) * 0.12; vias.push([(ix0 + ex) * mm, yb, (iz0 + ez) * mm, (ix1 - ex) * mm, y0, (iz1 - ez) * mm]); } } } }
    if (vias.length) grp.add(new THREE.Mesh(chpBoxes(vias), vm));
    CHP.L.push({ obj: grp, mats: [m, vm] }); }
  // el dieléctrico que crece capa a capa (vidrio: solo reflejos, con un velo azulado muy leve) y la pasivación del chip terminado
  CHP.diel = new THREE.Mesh(new THREE.BoxGeometry(s, 1, s), chpGlass({ envMapIntensity: 1.1, iridescence: 0.6 })); CHP.diel.renderOrder = 4; D.add(CHP.diel);
  CHP.dielT = new THREE.Mesh(new THREE.BoxGeometry(s, 1, s), new THREE.MeshStandardMaterial({ color: 0x1d2436, transparent: true, opacity: 0.12, roughness: 0.3, metalness: 0.3, depthWrite: false })); CHP.dielT.renderOrder = 3; D.add(CHP.dielT);
  CHP.topM = CHP.mkTop(chpTex(chpDieLook(1024)), { transparent: true, opacity: 0, depthWrite: false, iridescence: 0.75, iridescenceThicknessRange: [300, 780], clearcoat: 1, clearcoatRoughness: 0.05, roughness: 0.2, metalness: 0.55 });
  CHP.topM.userData.envK = 1.7; CHP.top = new THREE.Mesh(new THREE.PlaneGeometry(s, s), CHP.topM); CHP.top.rotation.x = -Math.PI / 2; CHP.top.position.y = CHP.LY[5][1] + 0.000012; CHP.top.renderOrder = 5; D.add(CHP.top);
  return D; }

// ---------------------------------------------------------------- LA CIUDAD DE TRANSISTORES (maqueta: 1 unidad = 1 m de mundo; y = 0 en la superficie del silicio)
function chpBuildCity(parent) { const C = new THREE.Group(); C.position.copy(CHP.CO); parent.add(C); CHP.C = C;
  const R = rng(2024), X0 = -0.42, X1 = 0.42, Z0 = -1.35, Z1 = 0.6, TZ = [-0.66, -0.42, -0.16, 0.1], GP = 0.018;   // TZ: dónde empieza (z) cada nivel de cobre: terrazas
  const std = (c, met, rou, o = {}) => chpHaze(new THREE.MeshStandardMaterial({ color: c, metalness: met, roughness: rou, ...o }));
  const M = { si: std(0x262b35, 0.5, 0.36), fin: std(0x9aa6b8, 0.5, 0.25), gate: std(0xc49a4e, 1, 0.3), spc: chpHaze(new THREE.MeshPhysicalMaterial({ color: 0x6f7889, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 })),
    sdn: std(0x5d7f99, 0.4, 0.3), sdp: std(0xa77f8a, 0.4, 0.3), w: std(0xb4bac4, 1, 0.26), cu: std(0xffffff, 1, 0.26),
    sti: chpHaze(new THREE.MeshPhysicalMaterial({ color: 0x0e1422, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1 })) }; M.sti.userData.envK = 0.45; M.si.userData.envK = 0.6;
  const beam = chpBeamGeo(0.22, 2), beamF = chpBeamGeo(0.4, 3), box = new THREE.BoxGeometry(1, 1, 1);
  const sdG = chpFacetGeo([[-0.5, 0], [0.5, 0], [0.56, 0.4], [0.3, 0.92], [-0.3, 0.92], [-0.56, 0.4]]);
  const I = {}, put = (key, geo, mat, x, y, z, sx, sy, sz, ry = 0, col = null) => { (I[key] ||= { geo, mat, L: [] }).L.push([x, y, z, sx, sy, sz, ry, col]); };
  const cuCol = [0xbf8060, 0xc48866, 0xc9906c, 0xcd9873].map(h => new THREE.Color(h));
  // sustrato y aislamiento (óxido entre aletas), que siguen hasta perderse en la calima
  const sub = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 5), M.si); sub.position.set(0, -0.03, -0.6); sub.receiveShadow = true; C.add(sub);
  const sti = new THREE.Mesh(new THREE.BoxGeometry(4, 0.005, 5), M.sti); sti.position.set(0, 0.0025, -0.6); sti.receiveShadow = true; C.add(sti);
  // aletas (en grupos de 3; un grupo n y uno p forman una fila de celdas), puertas que las cruzan, espaciadores, epitaxias y contactos
  const nb = Math.floor((X1 - X0) / 0.05), xb = b => X0 + 0.025 + b * 0.05, rows = Math.floor((Z1 - Z0) / GP);
  const finAt = []; for (let b = 0; b < nb; b++) { const segs = []; let z = Z0; while (z < Z1) { const len = GP * (5 + Math.floor(R() * 8)), z1 = Math.min(Z1, z + len); segs.push([z + GP * 0.5, z1 - GP * 0.5]); z = z1; }
    finAt.push(segs); for (const [za, zb] of segs) for (let k = 0; k < 3; k++) put('fin', beamF, M.fin, xb(b) + (k - 1) * 0.0095, 0.008, (za + zb) / 2, 0.0036, 0.016, zb - za); }
  const finOn = (b, z) => finAt[b].some(([a, c]) => z > a && z < c);
  for (let k = 0; k < rows; k++) { const zg = Z0 + (k + 0.5) * GP;
    for (let b = 0; b + 1 < nb; b += 2) { const xa = xb(b) - 0.0165, xc = xb(b + 1) + 0.0165, xm = (xa + xc) / 2, L = xc - xa;
      put('gate', beam, M.gate, xm, 0.012, zg, 0.006, 0.014, L, Math.PI / 2);                                          // puerta: abraza las aletas (de 5 a 19 mm)
      put('spc', beam, M.spc, xm, 0.0102, zg - 0.0035, 0.001, 0.0104, L + 0.0008, Math.PI / 2); put('spc', beam, M.spc, xm, 0.0102, zg + 0.0035, 0.001, 0.0104, L + 0.0008, Math.PI / 2);   // espaciadores: algo más bajos que la puerta
      if (R() < 0.12) { const yt = zg > TZ[0] ? 0.0365 : 0.026; put('wc', box, M.w, (xb(b) + xb(b + 1)) / 2, (0.019 + yt) / 2, zg, 0.004, yt - 0.019, 0.004); } }
    if (k + 1 < rows) { const zm = zg + GP / 2; for (let b = 0; b < nb; b++) { if (!finOn(b, zm)) continue;
        if (R() < 0.3 && zm < TZ[0]) continue;                                                                          // aquí y allá, la aleta desnuda entre puertas
        for (let k = 0; k < 3; k++) put(b % 2 ? 'sdp' : 'sdn', sdG, b % 2 ? M.sdp : M.sdn, xb(b) + (k - 1) * 0.0095, 0.005, zm, 0.0072, 0.0128, GP - 0.006 - 0.0038);   // epitaxia: un diamante en cada aleta
        if (R() < (zm > TZ[0] ? 0.45 : 0.15)) { const yt = zm > TZ[0] ? 0.0365 : 0.024; put('wt', beam, M.w, xb(b), (0.016 + yt) / 2, zm, 0.0034, yt - 0.016, 0.022, Math.PI / 2); } } } }
  // cobre: M1 (a lo largo de z), M2 (x), M3 (z), M4 (x), cada nivel más grueso y más espaciado; vías en los cruces
  const lev = [{ d: 'z', p: 0.012, w: 0.0056, y0: 0.0365, y1: 0.0445, z0: TZ[0], l: [0.03, 0.2], g: [0.008, 0.03] }, { d: 'x', p: 0.014, w: 0.0062, y0: 0.0505, y1: 0.0595, z0: TZ[1], l: [0.04, 0.28], g: [0.01, 0.04] },
    { d: 'z', p: 0.022, w: 0.0092, y0: 0.0665, y1: 0.0785, z0: TZ[2], l: [0.06, 0.3], g: [0.012, 0.05] }, { d: 'x', p: 0.036, w: 0.0165, y0: 0.0855, y1: 0.1015, z0: TZ[3], l: [0.1, 0.45], g: [0.015, 0.05] }];
  const segsOf = lev.map((L, li) => { const out = []; if (L.d === 'z') { for (let x = X0 + L.p / 2; x < X1; x += L.p) { let z = L.z0 + R() * L.g[1]; while (z < Z1) { const z1 = Math.min(Z1, z + L.l[0] + R() * R() * (L.l[1] - L.l[0]) * 1.6); if (z1 - z > 0.01 && R() > 0.06) out.push([x, z, z1]); z = z1 + L.g[0] + R() * (L.g[1] - L.g[0]); } } }
    else { for (let z = L.z0 + L.p / 2; z < Z1; z += L.p) { let x = X0 + R() * L.g[1]; while (x < X1) { const x1 = Math.min(X1, x + L.l[0] + R() * R() * (L.l[1] - L.l[0]) * 1.6); if (x1 - x > 0.01 && R() > 0.06) out.push([z, x, x1]); x = x1 + L.g[0] + R() * (L.g[1] - L.g[0]); } } }
    for (const s of out) { const c = cuCol[li].clone().multiplyScalar(0.8 + R() * 0.3), wide = Math.round(((L.d === 'z' ? s[0] - X0 : s[0] - L.z0) / L.p)) % 7 === 3, w = L.w * (wide ? 1.7 : 1);   // cada 7 pistas, un raíl ancho
      if (L.d === 'z') put('cu' + li, beam, M.cu, s[0], (L.y0 + L.y1) / 2, (s[1] + s[2]) / 2, w, L.y1 - L.y0, s[2] - s[1], 0, c);
      else put('cu' + li, beam, M.cu, (s[1] + s[2]) / 2, (L.y0 + L.y1) / 2, s[0], w, L.y1 - L.y0, s[2] - s[1], Math.PI / 2, c); }
    return out; });
  for (let li = 0; li + 1 < lev.length; li++) { const A = segsOf[li], B = segsOf[li + 1], La = lev[li], Lb = lev[li + 1];
    const zs = La.d === 'z' ? A : B, xs = La.d === 'z' ? B : A;   // zs: tramos a lo largo de z [x, z0, z1]; xs: a lo largo de x [z, x0, x1]
    for (const a of zs) for (const b of xs) { if (b[0] <= a[1] || b[0] >= a[2] || a[0] <= b[1] || a[0] >= b[2]) continue; if (R() > 0.16) continue;
      const vw = Math.min(La.w, Lb.w) * 0.9; put('via', box, M.cu, a[0], (La.y1 + Lb.y0) / 2, b[0], vw, Lb.y0 - La.y1 + 0.001, vw, 0, cuCol[li + 1]); } }
  // el dieléctrico entre niveles: una lámina oscura y translúcida bajo cada nivel de cobre (lo de debajo se ve, más apagado), cortada en cada terraza
  [[0.034, 0.22], [0.0475, 0.34], [0.0628, 0.38], [0.0818, 0.4]].forEach(([y, op], k) => { const m = chpHaze(new THREE.MeshStandardMaterial({ color: 0x020308, transparent: true, opacity: op, roughness: 0.7, metalness: 0, depthWrite: false }));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 0.04, Z1 - TZ[k]), m); f.rotation.x = -Math.PI / 2; f.position.set((X0 + X1) / 2, y, (TZ[k] + Z1) / 2); f.renderOrder = 2 + k; C.add(f); });
  // señales: destellos cian que corren por algunas pistas de M1 y M2 cerca del camino de la cámara (la corriente; s.pulse)
  { const cand = []; segsOf[0].forEach(q => { if (Math.abs(q[0]) < 0.2 && q[2] - q[1] > 0.06 && q[1] > -0.7) cand.push({ d: 'z', c: q[0], a: q[1], b: q[2], y: (lev[0].y0 + lev[0].y1) / 2 + 0.0045, w: lev[0].w }); });
    segsOf[1].forEach(q => { if (q[0] > -0.42 && q[0] < 0.25 && q[2] - q[1] > 0.06 && Math.abs((q[1] + q[2]) / 2) < 0.25) cand.push({ d: 'x', c: q[0], a: q[1], b: q[2], y: (lev[1].y0 + lev[1].y1) / 2 + 0.0047, w: lev[1].w }); });
    const RP = rng(77), NPU = 56; CHP.pulses = []; for (let i = 0; i < NPU && cand.length; i++) { const q = cand[Math.floor(RP() * cand.length)]; CHP.pulses.push({ ...q, ph: RP(), sp: (0.25 + RP() * 0.35) / (q.b - q.a), dir: RP() < 0.5 ? 1 : -1 }); }
    CHP.pulseM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x35c8ff).multiplyScalar(1.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    CHP.pulse = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 8), CHP.pulseM, CHP.pulses.length); CHP.pulse.frustumCulled = false; CHP.pulse.renderOrder = 9; C.add(CHP.pulse); }
  // crea las instancias
  const _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _p2 = new THREE.Vector3(), _s2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  CHP.cityN = 0;
  for (const k in I) { const { geo, mat, L } = I[k], im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, z, sx, sy, sz, ry, col], i) => { _q2.setFromAxisAngle(up, ry); _m.compose(_p2.set(x, y, z), _q2, _s2.set(sx, sy, sz)); im.setMatrixAt(i, _m); if (col) im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; C.add(im); CHP.cityN += L.length; }
  return C; }

// ---------------------------------------------------------------- LA YEMA DEL DEDO (mm; la punta hacia −z, el dorso hacia +y; la uña con su centro en x = z = 0)
// UNA sola superficie (campo de distancias → «marching cubes»): falange distal con la yema llena, la punta redonda, el nudillo de la última articulación y parte
// de la falange media. La uña (lámina aparte, abombada) asoma entre los pliegues de piel: los laterales y el de la cutícula montan sobre sus bordes.
const CHP_FG = { zs: -3.2, Lt: 8.3 };
// abertura de la uña (mm): mitad de anchura W(z) (algo más estrecha en la raíz) y raíz en arco zP(x) (la cutícula); el lecho acaba en z ≈ −5 (hiponiquio)
const chpNW = z => 6.7 - 0.45 * chpSs(-2, 6.5, z), chpNP = x => 6.9 - 2.3 * (x / 6.7) ** 2;
function chpFingerSD(x, y, z, base) { const F = CHP_FG, kn = Math.exp(-(((z - 15.5) / 3.6) ** 2)), u = clamp((z - 13) / 12);
  const a = 7.8 + 0.5 * u + 0.3 * kn, bd = 5.95 + 0.35 * u + 0.35 * kn, bp = 6.35 + 0.5 * u;
  let yc = -5.95, s = 1;
  if (z < F.zs) { const q = (F.zs - z) / F.Lt; if (q >= 1) return (q - 1) * F.Lt + 0.02; s = Math.sqrt(1 - q * q); yc -= 2.0 * q * q; }
  const up = y > yc, b = up ? bd : bp, p = up ? 2.6 : 2.15, dx = Math.abs(x) / (a * s), dy = Math.abs(y - yc) / (b * s);
  let d = (Math.pow(Math.pow(dx, p) + Math.pow(dy, p), 1 / p) - 1) * Math.min(a, b) * Math.max(s, 0.35);
  { const ex = x / 6.0, ey = (y + 9.7) / 3.3, ez = (z + 4.8) / 6.2; d = chpSmin(d, (Math.sqrt(ex * ex + ey * ey + ez * ez) - 1) * 3.3, 2.2); }   // la yema, más llena por abajo y delante
  d = Math.max(d, z - 47);
  if (base) return d;
  // los pliegues de piel alrededor de la uña (a los lados y, más alto, el de la raíz) montan sobre sus bordes
  const D = chpSs(yc + 0.35 * bd, yc + 0.75 * bd, y);
  if (D > 0) { const eL = Math.abs(x) - chpNW(z), eP = z - chpNP(x), e = Math.max(eL, eP), w = chpSs(-0.4, 0.4, eP - eL);
    const h = lerp(0.5 * chpSs(-6.5, -2.5, z), 0.6, w), c = lerp(0.2, 0.1, w), si = lerp(0.28, 0.3, w), so = lerp(0.8, 1.3, w);
    d -= h * Math.exp(-(((e - c) / (e > c ? so : si)) ** 2)) * D; }
  return d; }
// marching cubes (tablas de three) con vértices compartidos → malla indexada (de «dedos», 13_skin.js)
const CHP_MCE = [[0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2]];
function chpMarch(f, x0, y0, z0, x1, y1, z1, h) { const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, F = new Float32Array(nx * ny * nz); let q = 0;
  for (let k = 0; k < nz; k++) { const z = z0 + k * h; for (let j = 0; j < ny; j++) { const y = y0 + j * h; for (let i = 0; i < nx; i++, q++) F[q] = -f(x0 + i * h, y, z); } }
  const id = (i, j, k) => i + nx * (j + ny * k), vmap = new Map(), P = [], I = [];
  const vert = (i, j, k, ax) => { const key = id(i, j, k) * 3 + ax; let v = vmap.get(key); if (v !== undefined) return v;
    const a = F[id(i, j, k)], b = F[ax === 0 ? id(i + 1, j, k) : ax === 1 ? id(i, j + 1, k) : id(i, j, k + 1)], t = a === b ? 0.5 : a / (a - b);
    v = P.length / 3; P.push(x0 + (i + (ax === 0 ? t : 0)) * h, y0 + (j + (ax === 1 ? t : 0)) * h, z0 + (k + (ax === 2 ? t : 0)) * h); vmap.set(key, v); return v; };
  const CC = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let ci = 0; for (let c = 0; c < 8; c++) if (F[id(i + CC[c][0], j + CC[c][1], k + CC[c][2])] < 0) ci |= 1 << c;
    if (ci === 0 || ci === 255) continue; const o = ci << 4;
    for (let e = 0; triTable[o + e] !== -1; e += 3) for (let m = 0; m < 3; m++) { const E = CHP_MCE[triTable[o + e + m]]; I.push(vert(i + E[0], j + E[1], k + E[2], E[3])); } }
  return { P, I }; }
// altura del dorso (sin el lecho de la uña) en (x, z): bisección del campo
function chpDorsal(x, z) { let lo = -6, hi = 2; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (chpFingerSD(x, m, z, true) < 0) lo = m; else hi = m; } return (lo + hi) / 2; }
// piel: textura de detalle (poros, manchitas), mapa de relieve (poros, líneas finas, arrugas del nudillo, huellas de la yema) — uv cilíndricas
function chpSkinTex() { const Wt = 1024, Ht = 1024, R = rng(31);
  const det = canvasTex(Wt, Ht, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const N = noise2(R, 128, 128, 5), im = g.getImageData(0, 0, w, h);
    const N2 = noise2(rng(32), 128, 128, 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = N[((y >> 3) % 128) * 128 + ((x >> 3) % 128)], n2 = N2[((y >> 1) % 128) * 128 + ((x >> 1) % 128)], i = (y * w + x) * 4, k = 0.88 + n * 0.2 + (n2 - 0.5) * 0.06, rd = Math.max(0, n - 0.55) * 0.25;
      im.data[i] = 255 * Math.min(1, k * (1.0 + rd * 0.2)); im.data[i + 1] = 255 * Math.min(1, k * (0.975 - rd)); im.data[i + 2] = 255 * Math.min(1, k * (0.97 - rd * 0.8)); }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${120 + R() * 40 | 0},${60 + R() * 30 | 0},${50 + R() * 20 | 0},${0.05 + R() * 0.08})`; const r = 0.5 + R() * 1.1; g.beginPath(); g.arc(R() * w, R() * h, r, 0, 7); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(200,70,60,${0.04 + R() * 0.05})`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 3, 0, 7); g.fill(); } });
  det.wrapS = det.wrapT = THREE.RepeatWrapping;
  const hc = document.createElement('canvas'); hc.width = Wt; hc.height = Ht; const g = hc.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, Wt, Ht);
  const V = z => (1 - (z + 14) / 64) * Ht, U = u => u * Wt;                                                          // uv → lienzo
  for (let i = 0; i < 46000; i++) { g.strokeStyle = `rgba(${R() < 0.6 ? '105,105,105' : '150,150,150'},${0.05 + R() * 0.06})`; g.lineWidth = 0.6 + R() * 0.5; let x = R() * Wt, y = R() * Ht, a = (R() < 0.5 ? 0.6 : -0.6) + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.7;
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { a += (R() - 0.5) * 0.8; x += Math.cos(a) * (0.8 + R() * 1.4); y += Math.sin(a) * (0.8 + R() * 1.4); g.lineTo(x, y); } g.stroke(); }   // microrrelieve en rombos
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(40,40,40,${0.25 + R() * 0.35})`; g.beginPath(); g.arc(R() * Wt, R() * Ht, 0.5 + R() * 0.9, 0, 7); g.fill(); }   // poros
  // arrugas del dorso sobre la última articulación (z ≈ 11–17 mm), solo por arriba (u ≈ 0,3–0,7)
  for (let k = 0; k < 9; k++) { const z = 11.0 + k * 0.7 + (R() - 0.5) * 0.4, y = V(z), u0 = 0.3 + R() * 0.08, u1 = 0.62 + R() * 0.08, ph = R() * 9, am = 1 + R() * 2.5, cu = (R() - 0.5) * 80;
    for (const [c, lw, dy] of [['rgba(45,45,45,0.4)', 1.4 + R() * 1.2, 0], ['rgba(185,185,185,0.25)', 1.2, 2.2]]) { g.strokeStyle = c; g.lineWidth = lw;
      g.beginPath(); for (let u = u0; u <= u1; u += 0.006) { const x = U(u), yy = y + dy + Math.sin(u * 31 + ph) * am + Math.sin(u * 87 + ph * 2) * 0.7 + (u - 0.5) ** 2 * cu; if (u === u0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); } }   // arrugas del nudillo, irregulares
  // huellas: crestas en arcos alrededor del centro de la yema (cara de abajo: u ≈ 1 ≡ 0)
  for (const cu of [0, 1]) { const cx = U(cu), cy = V(-4.6); for (let k = 2; k < 46; k++) { g.strokeStyle = 'rgba(40,40,40,0.4)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(cx + Math.sin(k) * 2, cy, k * 9.6, k * 6.9, 0.15, 0, Math.PI * 2); g.stroke(); } }
  const nrm = normalFrom(hc, 2.0); return { det, nrm }; }
// la uña: textura (lecho rosado, lúnula, banda distal y borde libre blanco; estrías a lo largo) y su relieve
function chpNailTex() { const Wt = 512, Ht = 1024, R = rng(41);
  const map = canvasTex(Wt, Ht, (g, w, h) => { const Y = v => (1 - v) * h;
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#bf7f7c'); gr.addColorStop(0.15, '#d4948e'); gr.addColorStop(0.5, '#dc9d95'); gr.addColorStop(0.85, '#d4948e'); gr.addColorStop(1, '#bf7f7c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const lu = g.createRadialGradient(w / 2, Y(0.02), 0, w / 2, Y(0.02), w * 0.42); lu.addColorStop(0, 'rgba(238,214,208,0.9)'); lu.addColorStop(0.72, 'rgba(238,214,208,0.75)'); lu.addColorStop(1, 'rgba(238,214,208,0)');
    g.save(); g.scale(1, 0.55); g.fillStyle = lu; g.beginPath(); g.arc(w / 2, Y(0.02) / 0.55, w * 0.42, 0, Math.PI * 2); g.fill(); g.restore();          // lúnula
    g.fillStyle = 'rgba(205,120,115,0.5)'; g.fillRect(0, Y(0.885), w, h * 0.014);                                                                          // banda onicodérmica
    const fe = g.createLinearGradient(0, Y(0.875), 0, Y(1)); fe.addColorStop(0, '#efe4da'); fe.addColorStop(0.5, '#f6efe6'); fe.addColorStop(1, '#ece3d8'); g.fillStyle = fe; g.fillRect(0, 0, w, Y(0.875));   // borde libre
    for (let i = 0; i < 90; i++) { const x = R() * w; g.fillStyle = `rgba(${R() < 0.5 ? '255,240,235' : '170,100,95'},${0.04 + R() * 0.06})`; g.fillRect(x, 0, 1 + R() * 3, h); } });
  const hc = document.createElement('canvas'); hc.width = Wt; hc.height = Ht; const g = hc.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, Wt, Ht);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '100,100,100' : '160,160,160'},${0.25 + R() * 0.3})`; g.fillRect(R() * Wt, 0, 1.5 + R() * 4, Ht); }
  return { map, nrm: normalFrom(hc, 1.5) }; }
// piel que deja pasar la luz (truco de dispersión bajo la superficie): la luz «envuelve» más el rojo y los bordes finos se encienden a contraluz
function chpSkinSSS(m, k = 1) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
        float nlw = dot( geometryNormal, directLight.direction );
        vec3 sw = clamp( ( vec3( nlw ) + vec3( 0.24, 0.1, 0.07 ) ) / vec3( 1.24, 1.1, 1.07 ), 0.0, 1.0 );
        vec3 irrD = sw * sw * directLight.color;
        float bt = pow( saturate( dot( geometryViewDir, -normalize( directLight.direction + geometryNormal * 0.4 ) ) ), 3.0 ) * ${k.toFixed(3)};
        reflectedLight.directDiffuse += bt * 0.14 * dot( directLight.color, vec3( 0.3333 ) ) * vec3( 1.0, 0.42, 0.34 ) * material.diffuseColor;`)
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += irrD * BRDF_Lambert( material.diffuseColor );')); };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => k0 + '|chpSSS' + k; return m; }
function chpBuildFinger(G) { const F = new THREE.Group(), FI = new THREE.Group(); G.add(F); F.add(FI); CHP.finger = F; F.visible = false;
  FI.scale.setScalar(0.001);                                                                                       // la yema se modela en mm
  // la piel: una sola superficie
  const { P, I } = chpMarch((x, y, z) => chpFingerSD(x, y, z, false), -9.6, -15.2, -12.2, 9.6, 1.6, 47.5, 0.24);
  const n = P.length / 3, N = new Float32Array(n * 3), COL = new Float32Array(n * 3), UV = new Float32Array(n * 2), e = 0.035, sd = (x, y, z) => chpFingerSD(x, y, z, false);
  const base = new THREE.Color('#c39d92'), red = new THREE.Color('#bc7e77'), pale = new THREE.Color('#cda9a0'), cut = new THREE.Color('#e2cdc6'), dark = new THREE.Color('#ad8374'), cc = new THREE.Color(), RN = rng(77), NZ = noise2(RN, 64, 64, 4);
  for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const gx = sd(x + e, y, z) - sd(x - e, y, z), gy = sd(x, y + e, z) - sd(x, y - e, z), gz = sd(x, y, z + e) - sd(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    N[v * 3] = gx / gl; N[v * 3 + 1] = gy / gl; N[v * 3 + 2] = gz / gl;
    const ang = Math.atan2(x, y + 5.95); UV[v * 2] = ang / (2 * Math.PI) + 0.5; UV[v * 2 + 1] = (z + 14) / 64;
    const dors = chpSs(-4, 0.5, y), palm = 1 - chpSs(-9, -5, y), tip = chpSs(0, -9, z), eL = Math.abs(x) - chpNW(z), eP = z - chpNP(x), en = Math.max(eL, eP);
    cc.copy(base).lerp(pale, 0.3 * chpSs(5, 7.5, Math.abs(x)) * (1 - palm));
    cc.lerp(red, clamp(0.4 * tip * (0.5 + 0.5 * palm) + 0.22 * palm * chpSs(6, -4, z) + 0.35 * dors * Math.exp(-(((en - 0.9) / 0.9) ** 2)) * chpSs(-6.5, -3, z)));   // yema y piel alrededor de la uña, más rojas
    cc.lerp(dark, 0.2 * dors * Math.exp(-(((z - 14.3) / 2.4) ** 2)));                                              // el nudillo, algo más oscuro
    cc.lerp(cut, 0.6 * dors * Math.exp(-(((eP - 0.05) / 0.12) ** 2)) * chpSs(-0.5, 0.2, eP - eL));                // la cutícula, clara y fina
    cc.multiplyScalar(1 - 0.28 * dors * Math.exp(-((en / 0.12) ** 2)) * chpSs(-6.5, -3, z));                       // el surco donde la piel toca la uña
    const nn = NZ[(((z + 14) * 1.6 | 0) & 63) * 64 + ((x * 3 + 64) & 63)]; cc.multiplyScalar(0.91 + nn * 0.18); cc.lerp(red, 0.18 * dors * Math.exp(-(((z - 14) / 3.5) ** 2)));
    COL[v * 3] = cc.r; COL[v * 3 + 1] = cc.g; COL[v * 3 + 2] = cc.b; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(COL, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const tx = chpSkinTex();
  CHP.skinM = chpSkinSSS(new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tx.det, normalMap: tx.nrm, normalScale: new THREE.Vector2(0.34, 0.34), roughness: 0.46, sheen: 0.16, sheenColor: new THREE.Color(0xffd0c0),
    sheenRoughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3, clearcoatNormalMap: tx.nrm, clearcoatNormalScale: new THREE.Vector2(0.6, 0.6), specularIntensity: 0.5, emissive: 0x100605, emissiveIntensity: 0.1 }));   // brillo graso de la piel, roto por el microrrelieve
  CHP.skinM.userData.envK = 0.4;
  const skin = new THREE.Mesh(geo, CHP.skinM); skin.castShadow = true; skin.receiveShadow = true; FI.add(skin);
  // la uña: lámina curva de 0,5 mm que sigue el dorso, metida bajo los pliegues por los lados y por la raíz; el borde libre sigue recto más allá de la yema
  const nu = 44, nv = 72, zR = u => chpNP(u * 7) + 0.7, zE = u => -6.55 + 1.0 * u * u, zF = -4.6;
  const top = [], bot = [], uvs = [], crown = (u, x, z) => 0.5 + 0.15 * (1 - u * u) - 0.6 * chpSs(0.88, 1, Math.abs(u)) - 0.6 * chpSs(chpNP(x) - 0.1, chpNP(x) + 0.4, z);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, z = lerp(zR(u), zE(u), v), x = u * (chpNW(Math.max(z, -5)) + 0.35) * (z < -5 ? lerp(1, 0.96, chpSs(-5, -6.6, z)) : 1);
    let y; if (z >= zF) y = chpDorsal(x, z) + crown(u, x, z); else { const y0 = chpDorsal(x, zF) + crown(u, x, zF), y1 = chpDorsal(x, zF + 0.5) + crown(u, x, zF + 0.5); y = y0 + (y0 - y1) / 0.5 * (zF - z) * 0.85; }   // el borde libre sigue recto
    top.push(x, y, z); bot.push(x, y - 0.5, z); uvs.push((u + 1) / 2, v); }
  const ng = new THREE.BufferGeometry(), NV = (nu + 1) * (nv + 1), pos = new Float32Array(NV * 6), uv2 = new Float32Array(NV * 4); pos.set(top, 0); pos.set(bot, NV * 3); uv2.set(uvs, 0); uv2.set(uvs, NV * 2);
  const idx = [], id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); idx.push(a, b, c, a, c, d, NV + a, NV + c, NV + b, NV + a, NV + d, NV + c); }
  const rim = (list) => { for (let k = 0; k + 1 < list.length; k++) { const a = list[k], b = list[k + 1]; idx.push(a, b, NV + b, a, NV + b, NV + a); } };
  { const L1 = [], L2 = [], L3 = [], L4 = []; for (let i = 0; i <= nu; i++) { L1.push(id(i, nv)); L3.push(id(nu - i, 0)); } for (let j = 0; j <= nv; j++) { L2.push(id(0, j)); L4.push(id(nu, nv - j)); } rim(L1); rim(L2); rim(L3); rim(L4); }
  ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(uv2, 2)); ng.setIndex(idx); ng.computeVertexNormals();
  const nt = chpNailTex();
  CHP.nailM = new THREE.MeshPhysicalMaterial({ map: nt.map, normalMap: nt.nrm, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, specularIntensity: 0.6, emissive: 0x2a0c0a, emissiveIntensity: 0.15 });
  CHP.nailM.userData.envK = 0.9;
  const nail = new THREE.Mesh(ng, CHP.nailM); nail.castShadow = true; nail.receiveShadow = true; FI.add(nail); CHP.nail = nail;
  // colocación: la uña bajo el chip (el centro de la uña toca la cara de abajo del chip)
  CHP.nailTop = chpDorsal(0, 0) + 0.65; FI.position.y = -0.000296 - CHP.nailTop * 0.001;
  F.rotation.y = Math.PI / 2;                                                                                       // la punta hacia −x
  CHP.fingerMats = [CHP.skinM, CHP.nailM];
  return F; }

// ---------------------------------------------------------------- montaje
function buildChip(parent) { const G = new THREE.Group(); G.position.copy(CHP.O); parent.add(G); CHP.G = G;
  CHP.env = chpEnv();
  chpBuildWafer(G); chpBuildDie(G); chpBuildFinger(G);
  // el velo: todo lo de la oblea, el chip y el dedo puede fundirse con el fondo (al picar hacia la ciudad o al volver de ella)
  { const seen = new Set(); CHP.veilAdd = []; G.traverse(o => { for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m);
      if (m.isMeshStandardMaterial) chpHaze(m, m.blending === THREE.AdditiveBlending, CHP_VL); else if (m.isMeshBasicMaterial) CHP.veilAdd.push(m); } }); }
  useEnv(G, CHP.env, 1);
  chpBuildCity(parent); useEnv(CHP.C, CHP.env, 0.9);
  return G; }
// estado: beam 0–1 (el haz, la rendija y el campo expuesto) · layers 0–6 (capas dibujadas: la capa i la barre la rendija mientras layers va de i a i+1;
// las pares de izquierda a derecha, las impares de vuelta) · city 0–1 (la ciudad sale del color del fondo; con 1 se oculta la oblea) · finger 0–1 (la oblea
// se desvanece, 0–0,6, y aparece la yema con el chip encima, 0,25–0,85; el chip se cubre de su pasivación gris plata) · pulse 0–1 (señales por el cobre,
// 1 por defecto) · wafer (opcional: fuerza la oblea visible/oculta) · on · en el laboratorio: dieOff (sin el chip, para ver la uña), dieTop (pasivación)
const _chpM = new THREE.Matrix4(), _chpQ = new THREE.Quaternion(), _chpP = new THREE.Vector3(), _chpS = new THREE.Vector3(), _chpY = new THREE.Vector3(0, 1, 0);
function chipAt(t, s) { s = s || {}; const bm = clamp(s.beam ?? 0), ly = clamp(s.layers ?? 0, 0, 6), ct = clamp(s.city ?? 0), fg = clamp(s.finger ?? 0), on = s.on !== false;
  // velo automático: si la cámara baja a menos de ≈ 3 cm del plano de la oblea, todo se funde con el fondo (antes de que el plano cercano de la cámara,
  // a 2 cm, corte el chip); por debajo de la oblea, no se dibuja. s.veil lo fuerza (0–1); s.autoVeil = false lo apaga
  const hc = cam.position.y - CHP.O.y, veil = Math.max(s.autoVeil === false ? 0 : 1 - chpSs(CHP.vh[0], CHP.vh[1], hc), clamp(s.veil ?? 0)); CHP_VL.hzFade.value = veil;
  const wv = s.wafer ?? (ct < 0.999 ? 1 : 0); CHP.G.visible = on && wv > 0.001 && veil < 0.999 && hc > -0.001; CHP.C.visible = on && ct > 0.001;
  CHP_HZ.hzFade.value = 1 - eio(ct);
  // las señales por el cobre (aparecen con la ciudad)
  { const pk = (s.pulse ?? 1) * chpSs(0.5, 1, ct); CHP.pulse.visible = pk > 0.01 && CHP.C.visible; CHP.pulseM.opacity = 0.85 * pk;
    if (CHP.pulse.visible) CHP.pulses.forEach((q, i) => { const u = ((q.ph + t * q.sp) % 1 + 1) % 1, v = q.dir > 0 ? u : 1 - u, a = lerp(q.a, q.b, v), f = Math.sin(Math.PI * u);
      if (q.d === 'z') _chpP.set(q.c, q.y, a); else _chpP.set(a, q.y, q.c); _chpQ.setFromAxisAngle(_chpY, q.d === 'z' ? 0 : Math.PI / 2);
      _chpS.set(q.w * 0.5 * f + 1e-5, q.w * 0.3 * f + 1e-5, 0.03 * f + 1e-5); _chpM.compose(_chpP, _chpQ, _chpS); CHP.pulse.setMatrixAt(i, _chpM); });
    CHP.pulse.instanceMatrix.needsUpdate = true; }
  // las capas: cada una la descubre la rendija al pasar (de izquierda a derecha las impares, de vuelta las pares)
  const x0 = CHP.O.x - CHP.die / 2 - 0.0003, span = CHP.die + 0.0006; let slitX = x0, slitY = CHP.LY[0][1], cur = -1;
  CHP.L.forEach((L, i) => { const p = clamp(ly - i), dir = i % 2 === 0 ? 1 : -1, xs = dir > 0 ? x0 + span * p : x0 + span * (1 - p);
    L.obj.visible = p > 0.0005; const U = L.mats[0].userData.U, pl = L.mats[0].clippingPlanes[0]; pl.normal.set(-dir, 0, 0); pl.constant = dir * xs;
    U.gX.value = xs; U.gDir.value = dir; U.gK.value = p < 1 ? 2.2 * Math.max(bm, 0.3) : 0; U.gW.value = 0.00045; U.gA.value = p >= 1 ? 0.12 * Math.exp(-(ly - i - 1) * 4) * bm : 0;
    if (p > 0 && p < 1) { slitX = xs; slitY = CHP.LY[i][1]; cur = i; } });
  if (cur < 0) { const i = Math.floor(ly); slitX = i % 2 === 0 ? x0 : x0 + span; slitY = CHP.LY[clamp(i - 1, 0, 5)][1]; }   // entre capa y capa (y al final), donde acabó la anterior
  // el dieléctrico crece con las capas
  { const i = Math.min(5, Math.floor(ly)), p = clamp(ly - i), yTop = ly <= 0 ? 0.00001 : lerp(i > 0 ? CHP.LY[i - 1][1] + 0.000008 : 0.00001, CHP.LY[i][1] + 0.000008, eio(p));
    for (const d of [CHP.diel, CHP.dielT]) { d.visible = ly > 0.02; d.scale.y = Math.max(0.000001, yTop - 0.000006); d.position.y = 0.000006 + d.scale.y / 2; }
    CHP.dielT.material.opacity = 0.1 + 0.08 * clamp(ly / 6); const fin = chpSs(5.6, 6, ly); CHP.diel.material.iridescence = 0.5 + 0.5 * fin; CHP.diel.material.envMapIntensity = 1.0 + 0.6 * fin; }
  // el haz, la rendija y el campo expuesto
  const B = CHP.beam, bk = bm * (1 - fg); B.visible = bk > 0.002; B.position.set(slitX - CHP.O.x, slitY + 0.000012, 0);
  { const fl = 0.93 + 0.07 * Math.sin(t * 37); CHP.beamQ.forEach(q => { q.material.opacity = (q.userData.k < 1 ? 0.95 : 0.5) * bk * fl; }); }
  CHP.slitM.opacity = bk * (cur >= 0 || ly <= 0 ? 1 : 0.35); CHP.slitGM.opacity = 0.7 * bk;
  CHP.field.visible = bk > 0.002; CHP.fieldM.opacity = 0.1 * bk; CHP.field.position.y = slitY + 0.000004;
  // el abanico mira a la cámara: su anchura aparente depende de por dónde se mire (fino de frente, ancho de lado)
  if (B.visible) { B.updateWorldMatrix(true, false); const bp = _v().setFromMatrixPosition(B.matrixWorld), ph = Math.atan2(cam.position.x - bp.x, cam.position.z - bp.z), cs = Math.abs(Math.cos(ph)), sn = Math.abs(Math.sin(ph));
    CHP.beamQ.forEach(q => { q.rotation.y = ph; const k = q.userData.k, hb = (0.00006 * cs + 0.0053 * sn) * (k < 1 ? 0.8 : 1) + 0.0002 * k, ht = (0.0026 * cs + 0.014 * sn) * k + 0.0006, H = 0.22, a = q.geometry.attributes.position, n = a.count / 2 - 1;
      for (let r = 0; r <= n; r++) { const v = r / n, hw = lerp(hb, ht, v); a.setXYZ(r * 2, -hw, H * v, 0); a.setXYZ(r * 2 + 1, hw, H * v, 0); } a.needsUpdate = true; }); }
  // la oblea se desvanece y aparece el dedo con el chip encima
  const fw = 1 - chpSs(0, 0.6, fg), ff = chpSs(0.25, 0.85, fg);
  CHP.W.visible = fw > 0.002; for (const m of CHP.wafMats) { m.transparent = fw < 0.999; m.opacity = fw; m.depthWrite = fw > 0.5; }
  CHP.finger.visible = ff > 0.002; for (const m of CHP.fingerMats) { m.transparent = ff < 0.999; m.opacity = ff; }
  CHP.finger.position.y = -0.0025 * (1 - eo(ff)); CHP.D.visible = !s.dieOff;
  const tk = Math.max(0.3 * chpSs(5.7, 6, ly), chpSs(0.15, 0.7, fg), s.dieTop ?? 0); CHP.top.visible = tk > 0.002; CHP.topM.opacity = tk; CHP.topM.depthWrite = tk > 0.98;
  const solid = Math.max(chpSs(0.15, 0.7, fg), s.dieTop ?? 0); CHP.dielT.material.opacity = lerp(CHP.dielT.material.opacity, 0.93, solid); CHP.dielT.material.depthWrite = solid > 0.98;
  if (veil > 0) for (const m of CHP.veilAdd) m.opacity *= 1 - veil; }
// ---- las dos transiciones con la ciudad, listas para camAt (u 0→1 en el tramo que se quiera; devuelven la cámara y los valores de city / finger que tocan)
// Acercarse o alejarse en escala logarítmica a lo largo del eje de un encuadre (la mira fija): el zum se ve constante, como un objetivo que entra.
// A mitad (u = 0,5) todo es color de fondo (el velo por un lado, la calima de la ciudad por otro) y la cámara cambia de sitio sin que se note.
// chpDive: del chip (CHP_CAMS.die2) se mete en él hasta fundirse y, ya en la ciudad, baja hacia CHP_CAMS.city mientras la ciudad sale del fondo.
// chpRise: de la ciudad (CHP_CAMS.cityEnd) se aleja mientras se funde y, junto al chip sobre la uña, se aleja de 3 cm a CHP_CAMS.finger (el velo se levanta solo).
function chpAxisCam(E, d) { const l = _v(E[3], E[4], E[5]), dir = _v(E[0], E[1], E[2]).sub(l).normalize(); return { p: l.clone().addScaledVector(dir, d), l, f: E[6] || 30, roll: 0 }; }
const chpCamDist = E => Math.hypot(E[0] - E[3], E[1] - E[4], E[2] - E[5]), chpLog = (a, b, u) => a * Math.pow(b / a, u);
function chpDive(u) { u = clamp(u); const E = CHP_CAMS.die2, C = CHP_CAMS.city;
  if (u < 0.5) { const k = u / 0.5; return { cam: chpAxisCam(E, chpLog(chpCamDist(E), 0.021, k * k)), city: 0, finger: 0 }; }
  const k = (u - 0.5) / 0.5, e = 1 - (1 - k) * (1 - k); return { cam: chpAxisCam(C, chpLog(chpCamDist(C) * 4, chpCamDist(C), e)), city: chpSs(0, 0.75, k), finger: 0 }; }
function chpRise(u) { u = clamp(u); const E = CHP_CAMS.cityEnd, F = CHP_CAMS.finger;
  if (u < 0.5) { const k = u / 0.5; return { cam: chpAxisCam(E, chpLog(chpCamDist(E), chpCamDist(E) * 4, k * k)), city: 1 - chpSs(0.25, 1, k), finger: 1 }; }
  const k = (u - 0.5) / 0.5, e = 1 - (1 - k) * (1 - k); return { cam: chpAxisCam(F, chpLog(0.03, chpCamDist(F), e)), city: 0, finger: 1 }; }
