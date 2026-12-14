// «IA en el espacio»: EL SATÉLITE de Kyber Galaxy (la pieza héroe de las frases 4–8). La caja de cómputo (72 GPU + 36 CPU, sin cables:
// marco de aluminio negro y manta térmica de oro) montada en el frente de su satélite: el cuerpo (bus, con espejos OSR, sensores de
// estrellas, propulsores, antena y terminal láser), dos alas solares de 6 paneles que se despliegan en acordeón, dos radiadores blancos
// que se abren como alas (de canto al Sol, como los de verdad), los circuitos de líquido que llevan el calor de los chips a los
// radiadores, la caja de cristal con la vista térmica (los chips y el calor que se amontona hasta llenarla), las ondas infrarrojas que
// salen de los radiadores y el polvo de oro (la luz del Sol) que entra en las células.
//   import { crearSatelite } from './satelite.js';   const SAT = crearSatelite(THREE, MT, TM);   scene.add(SAT.grupo);   SAT.set(estado)
// EJES DEL GRUPO (metros): origen = centro de la caja; +z = HACIA EL SOL (el director gira el grupo para que su +z mire al Sol); las alas
// a lo largo de ±x con las células mirando a +z; los radiadores a lo largo de ±y en el plano y–z (normal ±x: de canto al Sol). El cuerpo
// está detrás de la caja (−z). Simetría de 180° alrededor de z: ala derecha (+x) y radiador de arriba (+y, con su bisagra en la arista +x)
// por un lado; ala izquierda (−x) y radiador de abajo (−y, bisagra en la arista −x) por el otro. Envergadura desplegada ≈ 16 m; de
// punta a punta de los radiadores ≈ 7,1 m.
// set(estado): números; lo que falta toma su valor por defecto; el mismo estado da la misma imagen (sin relojes; azar con semilla). Es
// barato (solo mueve piezas y uniformes): se puede llamar varias veces por fotograma (subfotogramas del desenfoque de movimiento).
//   alas        0–1 (1)   alas solares. 0 = plegadas contra el cuerpo; 0–0,32 el yugo sale y el paquete se abre del cuerpo; 0,3–1 los
//                         paneles se abren uno tras otro en acordeón; 1 = abiertas (cada panel ±0,7° fuera del plano, como los de verdad)
//   alasAz      grados (−14)  hacia dónde miran las células de las alas abiertas: giro hacia +x (−14 = algo hacia −x) …
//   alasEl      grados (9)    … y hacia +y. Con (0, 0) miran justo al Sol. El reflejo del Sol se ve donde la normal de las células es la
//                         bisectriz entre el Sol y la cámara: con (−14, 9), en la cámara de cerca de tramo4 (de −38° a −12° hacia −x,
//                         +0,32 en y, 24 → 19 m) el reflejo cruza las alas de la izquierda a la derecha. (−40…40; se aplican con alas 0–0,32)
//   brillo      0–2 (1)   chispas de Sol en las células (unas pocas, cerca del reflejo) y el brillo de una célula a otra (0 = sin ellos)
//   radiadores  0–1 (1)   radiadores. 0 = plegados (dos tramos) contra el costado; 0–0,6 el tramo de la raíz sube como un ala
//                         (gira 180°); 0,35–1 se abre el segundo tramo; 1 = rectos a lo largo de ±y
//   radGiro     grados (0) los radiadores giran sobre su eje largo (0 = de canto al Sol; 10–20 = cogen algo de luz). −30…30
//   liquido     0–1 (1)   hasta dónde ha llegado el líquido caliente: 0–0,1 tubos de dentro de la caja; 0,1–0,3 tubos de la caja a la raíz
//                         de cada radiador; 0,3–0,84 el serpentín del radiador (de la raíz a la punta); 0,84–0,9 el regreso por el borde;
//                         0,9–1 el regreso a la caja. Se ve como un brillo naranja en los tubos (vista normal) y con su temperatura (térmica)
//   flujo       s (0)     tiempo de los pulsos que corren por los tubos en el sentido del líquido
//   luzTubos    0–2 (1)   intensidad del brillo naranja de los tubos en la vista normal (0 = cobre sin brillo aunque haya líquido)
//   cristal     0–1 (0)   la manta de oro de la caja se borra de arriba abajo (con un borde de luz) y queda de cristal: se ven las 6 hojas
//                         con los 72 chips (silicio + 8 memorias HBM cada uno), las 36 CPU con su placa fría y los colectores de cobre, todo
//                         en la cara −x de cada hoja (la que ven las cámaras del lado −x); el volumen de calor aparece con 0–0,5
//   calor       0–1 (0,5) temperatura de los chips y de la caja (vista térmica): 0 = fríos (morado), 0,5 = rojo-naranja, 1 = blanco; el
//                         volumen de calor crece desde los chips (0,3: hilos en cada fila) y por encima de ≈ 0,6 llena la caja
//   chipsLuz    0–1 (0)   los chips se encienden también en la vista normal (brillo con el color de su temperatura)
//   rojoRad     0–1 (−1)  los radiadores brillan en la vista normal con el color térmico de su temperatura (solo lo caliente: la raíz
//                         amarilla-naranja, la punta roja). −1 (por defecto) = 0,75 × ondas
//   ondas       0–1 (0)   ondas infrarrojas: conchas de luz roja que salen de las dos caras de cada radiador; nacen planas, con su forma, y
//                         al alejarse se abomban, se redondean, crecen y se apagan; brillan sobre todo de canto (de frente casi no tapan).
//                         Solo con los radiadores abiertos (radiadores > 0,88)
//   tOndas      s (0)     tiempo de las ondas (3 por cara en vuelo: una nueva cada 0,9 s; cada una vive 2,7 s y se aleja ≈ 3 m)
//   polvo       0–1 (0)   polvo de oro: trazos de luz dorada paralelos a la luz del Sol que bajan hacia las células, se encienden en sus
//                         últimos ≈ 2 m y se apagan en ellas con un destello (solo en los paneles que miran al Sol)
//   tPolvo      s (0)     tiempo del polvo (cada trazo tarda ≈ 2–3 s desde que nace, a 4,2 m de su célula)
//   laser       0–1 (0)   la boca del terminal láser se enciende (verde)
// Vista térmica: el director pone TM.U.term = 1 y TM.U.plano (todo lo de esta pieza está termizado, menos las ondas y el polvo, que son
// luz). Temperaturas: chips 0,5–1 (calor), caja 0,22–0,7 (calor), líquido 0,93 → 0,62 (se enfría por el radiador), radiadores según el
// líquido (raíz caliente, punta más fría), células 0,42, cuerpo y mantas 0,13–0,2.
// Mantas (oro y plata): de lejos suben su rugosidad con lo que ocupa un téxel en pantalla (las arrugas filtradas ya no dispersan el Sol):
// siguen doradas y brillantes en vez de reflejar el negro del espacio.
// anclas (Vector3 en coordenadas del grupo; las que se mueven se actualizan en set()): caja, chips, cpu, alaIzq, alaDer, radIzq, radDer,
//   radArriba (= radDer), radAbajo (= radIzq), tubo, tuboAbajo, laser, antena, bus, puntaAlaIzq, puntaAlaDer.
// Coste: ≈ 153.000 triángulos, ≈ 170 llamadas de dibujo.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function crearSatelite(THREE, MT, TM) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const PI = Math.PI;

  // ------------------------------------------------------------------ medidas (m)
  const CX = 0.62, CY = 1.10, CZ = 0.75, FR = 0.045;                 // la caja (origen en su centro) y el grueso de su marco
  const BX = 1.30, BY = 2.00, BZ = 1.10;                              // el cuerpo (bus), detrás de la caja
  const BZ0 = -CZ / 2, BZ1 = -CZ / 2 - BZ, BZC = (BZ0 + BZ1) / 2;     // cara delantera (−0,375), trasera (−1,475) y centro del bus
  // alas: NP paneles de PW × PH (grueso PT, hueco PG); yugo de largo YL con su bisagra (eje y) en el costado; el ala queda en z = HZ
  const NP = 6, PW = 1.0, PH = 1.96, PT = 0.03, PG = 0.04, PD = (PT + 0.014) / 2, YL = 1.05;
  const HX = BX / 2 + 0.13, HZ = -0.42;
  // radiadores: 2 tramos de RL (largo, y) × RW (ancho, z), grueso RT; eje de la bisagra de la raíz a lo largo de z en (RPX, RPY)
  const RL = 1.22, RW = 0.98, RT = 0.026, RG = 0.03, RZ0 = -0.47, RZ1 = RZ0 - RW, RZC = (RZ0 + RZ1) / 2;
  const RPX = BX / 2 + 0.03, RPY = BY / 2 + 0.03, RD = (RT + 0.024) / 2, RYH = RG + RL + RG / 2;   // RYH: bisagra del medio (y local)
  const RTUBO = 0.018;                                                  // radio del tubo del serpentín (sobresale ≈ 5 mm de cada cara)

  // ------------------------------------------------------------------ ayudas de geometría
  const M = (geo, mat, cs = true, rs = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cs; m.receiveShadow = rs; return m; };
  const rbox = (sx, sy, sz, r = 0.004, seg = 2) => new RoundedBoxGeometry(sx, sy, sz, seg, Math.min(r, sx / 2.05, sy / 2.05, sz / 2.05));
  const mat4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));
  // lote: junta geometrías colocadas del mismo material en UNA malla (menos llamadas de dibujo en cada subfotograma)
  function lote() {
    const L = [];
    const o = {
      add(g, p, r, s) { L.push(g.clone().applyMatrix4(mat4(p, r, s))); return o; },
      addM(g, m) { L.push(g.clone().applyMatrix4(m)); return o; },
      malla(mat, cs = true, rs = true) {
        const todosIdx = L.every(g => g.index);                       // (RoundedBoxGeometry no tiene índice: entonces, ninguno)
        const gs = L.map(g => { const h = todosIdx || !g.index ? g : g.toNonIndexed(); for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return h; });
        return M(mergeGeometries(gs, false), mat, cs, rs);
      },
    };
    return o;
  }
  // manta (MLI) abombada: w × h en el plano xy (normal +z), abombado b en el centro, uv en metros / esc
  function manta(w, h, b, nx = 12, ny = 12, esc = 0.42, sem = 0) {
    const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
    const ou = 0.37 * w + 3.7 * rnd(sem * 7.3 + 1), ov = 0.21 * h + 3.1 * rnd(sem * 5.1 + 2);   // (cada manta, sus arrugas)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = 2 * x / w, v = 2 * y / h;
      p.setZ(i, b * (1 - u ** 4) * (1 - v ** 4)); uv.setXY(i, x / esc + ou, y / esc + ov);
    }
    g.computeVertexNormals(); return g;
  }
  // camino de tubo: polilínea con las esquinas redondeadas (radio rc)
  function camino(pts, rc) {
    const P = pts.map(p => (p.isVector3 ? p.clone() : V(...p))), cp = new THREE.CurvePath();
    let prev = P[0];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1];
      const da = a.clone().sub(b), dc = c.clone().sub(b), la = da.length(), lc = dc.length();
      const r = Math.min(rc, la * 0.48, lc * 0.48);
      const p1 = b.clone().addScaledVector(da.normalize(), r), p2 = b.clone().addScaledVector(dc.normalize(), r);
      if (prev.distanceTo(p1) > 1e-5) cp.add(new THREE.LineCurve3(prev, p1));
      cp.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2));
      prev = p2;
    }
    cp.add(new THREE.LineCurve3(prev, P[P.length - 1]));
    return cp;
  }
  // tubo por un camino, con su recorrido en cada vértice: aM (metros desde la caja) y aS (0–1, el recorrido «de diseño» de liquido)
  function tuboS(path, r, m0, mapaS, rs = 8, paso = 0.025) {
    const L = path.getLength(), n = Math.max(4, Math.ceil(L / paso));
    const g = new THREE.TubeGeometry(path, n, r, rs, false);
    const cnt = g.attributes.position.count, aM = new Float32Array(cnt), aS = new Float32Array(cnt);
    for (let v = 0; v < cnt; v++) { const i = Math.floor(v / (rs + 1)), m = m0 + L * i / n; aM[v] = m; aS[v] = mapaS(m); }
    g.setAttribute('aM', new THREE.BufferAttribute(aM, 1)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    return g;
  }
  // barra (cilindro) de a a b
  const barra = (a, b, r, seg = 10) => { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
  // torno: perfil [[r, z], …] alrededor de z
  const torno = (pts, n = 32) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), n); g.rotateX(PI / 2); return g; };

  // ------------------------------------------------------------------ texturas propias (una vez)
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const texDe = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // panel solar entero: borde, dos bloques de 8 × 20 células (la rejilla de MT.texCelulas) separados por un canal con su barra colectora
  function texPanel() {
    const cel = MT.texCelulas(8, 4), ci = cel.map.image, ri = cel.rough.image;
    const W = 1024, H = 2048, bx = 18, by = 22, gap = 20, bw = (W - 2 * bx - gap) / 2, th = (H - 2 * by) / 5;
    const [c, g] = lienzo(W, H), [r, gr] = lienzo(W, H);
    g.fillStyle = '#1b1d22'; g.fillRect(0, 0, W, H); gr.fillStyle = '#b4b4b4'; gr.fillRect(0, 0, W, H);
    for (let b = 0; b < 2; b++) for (let k = 0; k < 5; k++) {
      const x = bx + b * (bw + gap), y = by + k * th;
      g.drawImage(ci, x, y, bw, th); gr.drawImage(ri, x, y, bw, th);
    }
    // (las células de materiales.js son casi negras: un velo azul las aclara un poco, para que el ala se lea de lejos)
    g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(40,62,170,0.2)';
    for (let b = 0; b < 2; b++) g.fillRect(bx + b * (bw + gap), by, bw, H - 2 * by);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(200,204,212,0.85)'; g.fillRect(W / 2 - 3, by, 6, H - 2 * by);               // barra colectora del canal
    g.fillStyle = 'rgba(150,154,160,0.9)';                                                             // pletinas de las bisagras
    for (const y of [0.18, 0.82]) { g.fillRect(0, H * y - 14, 10, 28); g.fillRect(W - 10, H * y - 14, 10, 28); }
    return { map: texDe(c, true), rough: texDe(r, false) };
  }
  // radiador: pintura blanca con dos juntas por tramo, el borde y un tono que varía un poco
  function texRadiador() {
    const [c, g] = lienzo(256, 512);
    g.fillStyle = '#f1f1ec'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${200 + rnd(i) * 40 | 0},${200 + rnd(i + 3) * 40 | 0},${195 + rnd(i + 5) * 40 | 0},0.05)`; g.fillRect(rnd(i + 7) * 256, rnd(i + 9) * 512, 30 + rnd(i + 11) * 80, 30 + rnd(i + 13) * 120); }
    g.fillStyle = 'rgba(120,122,126,0.9)'; for (const v of [1 / 3, 2 / 3]) g.fillRect(0, 512 * v - 1.5, 256, 3);
    g.strokeStyle = 'rgba(150,152,156,0.9)'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 508);
    return texDe(c, true);
  }
  // espejos OSR (reflectores solares ópticos): baldosas de espejo de 4 cm con la junta oscura y alguna más azulada
  function texOSR() {
    const W = 512, H = 1024, n = 26, m = 48, [c, g] = lienzo(W, H), [r, gr] = lienzo(W, H);
    g.fillStyle = '#2a2c30'; g.fillRect(0, 0, W, H); gr.fillStyle = '#909090'; gr.fillRect(0, 0, W, H);
    const tw = W / n, th = H / m;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const k = rnd(i * 71 + j * 13), v = 205 + k * 40 | 0, b = k > 0.93 ? 30 : 0;
      g.fillStyle = `rgb(${v - b},${v - b * 0.5 | 0},${v})`; g.fillRect(i * tw + 1.2, j * th + 1.2, tw - 2.4, th - 2.4);
      gr.fillStyle = `rgb(${10 + k * 25 | 0},${10 + k * 25 | 0},${10 + k * 25 | 0})`; gr.fillRect(i * tw + 1.2, j * th + 1.2, tw - 2.4, th - 2.4);
    }
    return { map: texDe(c, true), rough: texDe(r, false) };
  }

  // ------------------------------------------------------------------ materiales (clones de materiales.js; cada uno con su temperatura)
  const U = {                                                          // uniformes propios, compartidos por varios materiales
    liq: { value: 1 }, flujo: { value: 0 }, luzTubo: { value: 1 }, rojo: { value: 0 }, chLuz: { value: 0 }, frente: { value: 9 }, brillo: { value: 1 },
  };
  const T = v => ({ value: v });
  const tCaja = T(0.4), tChip = T(0.74), tHbm = T(0.65), tPcb = T(0.57), tCpu = T(0.62);
  // termizar + lo propio: (1) un término de temperatura calculado en el vértice (GLSL; puede usar `transformed` y atributos propios),
  // (2) brillo propio en la vista normal (emisivo), (3) código al principio del fragmento (descartar). clave = programa propio.
  function termX(mat, temp, clave, o = {}) {
    TM.termizar(mat, temp, o.op || {});
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, o.uniforms || {});
      if (!sh.vertexShader.includes('vTempL = tl;')) console.error('ERROR satelite.js: termico.js ha cambiado (falta «vTempL = tl;»)');
      // (cada trozo en sus propias líneas: los #if / #ifdef tienen que empezar línea)
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + (o.declV || '') + '\nvarying vec3 vSat;\n')
        .replace('vTempL = tl;', `\n${o.codigoV || ''}\n vTempL = tl + (${o.extra || '0.0'}); vSat = vec3(${o.vSat || '0.0, 0.0, 0.0'});\n`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + (o.declF || '') + '\nvarying vec3 vSat;\n')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (o.inicio || '') + '\n')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.emis || '') + '\n');
    };
    mat.customProgramCacheKey = () => 'satX|' + clave;
    mat.needsUpdate = true;
    return mat;
  }
  const term = (mat, t, op) => TM.termizar(mat, typeof t === 'object' ? t : T(t), op);
  // el borrado de la manta de la caja (cristal): se descarta lo que queda por encima del frente (y de la caja, con una ondulación)
  const BORRA = {
    uniforms: { uFrente: U.frente },
    vSat: 'transformed.y + 0.03 * sin(transformed.x * 21.0 + transformed.z * 15.0) + 0.016 * sin(transformed.x * 57.0 - transformed.z * 43.0), 0.0, 0.0',
    declF: 'uniform float uFrente;',
    inicio: 'if (vSat.x > uFrente) discard;',
    emis: 'totalEmissiveRadiance += vec3(0.55, 0.85, 1.0) * 7.0 * exp(-pow((uFrente - vSat.x) / 0.01, 2.0));',
  };
  // el líquido en un tubo: s (0–1 de diseño) y m (metros) → llenado, temperatura, pulsos y la cabeza brillante del frente
  const FLUIDO = (sE, mE) => `float sF = ${sE}, mF = ${mE};
    float llen = clamp((uLiq - sF) / 0.012 + 0.5, 0.0, 1.0) * step(0.0005, uLiq);
    float thF = 0.93 - 0.31 * smoothstep(0.3, 0.9, sF);
    float pulF = pow(0.5 + 0.5 * cos(6.2832 * (mF / 0.42 - uFlujo * 1.4)), 3.0);
    float cabF = exp(-pow((uLiq - sF) / 0.012, 2.0)) * step(0.0005, uLiq) * step(uLiq, 0.999);`;
  const tuboMat = (base, t0, clave, sE = 'aS', mE = 'aM', decl = 'attribute float aS; attribute float aM;') => termX(base, T(t0), clave, {
    uniforms: { uLiq: U.liq, uFlujo: U.flujo, uLuz: U.luzTubo },
    declV: decl + ' uniform float uLiq, uFlujo;',
    codigoV: FLUIDO(sE, mE),
    extra: `(thF - ${t0.toFixed(3)}) * llen`,
    vSat: 'llen * (0.62 + 0.38 * pulF) + cabF * 1.4, thF, 0.0',
    declF: 'uniform float uLuz;',
    emis: 'totalEmissiveRadiance += paletaTermica(vSat.y) * vSat.x * uLuz * 2.6;',
  });

  // manta arrugada vista de lejos: el mapa de arrugas se filtra (mipmaps), la manta se queda lisa como un espejo y, contra el negro,
  // se ve oscura; se sube la rugosidad con lo que ocupa un téxel en pantalla (las arrugas siguen dispersando el Sol: oro brillante)
  const RUGOSO = `
#ifdef USE_NORMALMAP
    { vec2 dU = fwidth(vNormalMapUv) * 512.0; roughnessFactor = mix(roughnessFactor, 0.5, smoothstep(0.6, 5.0, max(dU.x, dU.y))); }
#endif
`;
  const oroMLI = () => Object.assign(MT.oro.clone(), { metalness: 0.9, roughness: 0.27, normalScale: new THREE.Vector2(1.15, 1.15) });
  const mMarco = term(MT.aluNegro.clone(), tCaja);
  const mOroCaja = termX(oroMLI(), tCaja, 'oroCaja', { ...BORRA, emis: BORRA.emis + '\n' + RUGOSO });
  const mCintaCaja = termX(MT.mliPlata.clone(), tCaja, 'cintaCaja', { ...BORRA, emis: BORRA.emis + '\n' + RUGOSO });
  const mBlancoCaja = termX(MT.blanco.clone(), tCaja, 'blancoCaja', BORRA);
  const mVidrio = term(MT.vidrio.clone(), tCaja, { opacoEnTermico: false });
  mVidrio.opacity = 0.11;
  const mDie = termX(MT.silicio.clone(), tChip, 'die', {
    uniforms: { uChLuz: U.chLuz }, declV: 'attribute float aTo;', extra: 'aTo',
    declF: 'uniform float uChLuz;', emis: 'totalEmissiveRadiance += paletaTermica(uTemp + vTempL) * uChLuz * 3.0;',
  });
  const mHbm = term(MT.hbm.clone(), tHbm), mPcb = term(MT.pcb.clone(), tPcb), mCpu = term(MT.cobre.clone(), tCpu);
  const mSustrato = term(new THREE.MeshPhysicalMaterial({ color: 0x14231c, metalness: 0.1, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3 }), tPcb);
  const mManifV = tuboMat(MT.cobre.clone(), 0.3, 'manifV', '0.08 * clamp(transformed.y + 0.5, 0.0, 1.0)', 'transformed.y', '');
  const mManifH = tuboMat(MT.cobre.clone(), 0.3, 'manifH', '0.09', 'transformed.y * 0.5', '');
  const mTubo = tuboMat(MT.cobre.clone(), 0.22, 'tubo');
  const mTuboRad = tuboMat(MT.blanco.clone(), 0.18, 'tuboRad');
  const mAlu = term(MT.aluGris.clone(), 0.24), mAluAla = term(MT.aluGris.clone(), 0.36);
  const mNegro = term(MT.aluNegro.clone(), 0.2), mCarbono = term(MT.aluNegro.clone(), 0.32);
  const mPlata = termX(MT.mliPlata.clone(), T(0.13), 'plata', { emis: RUGOSO });
  const mOroBus = termX(Object.assign(oroMLI(), { normalMap: MT.normalArrugas(19, 1) }), T(0.15), 'oroBus', { emis: RUGOSO });
  const mOscuro = term(MT.aceroOscuro.clone(), 0.2), mCable = term(MT.cable.clone(), 0.26), mBlanco = term(MT.blanco.clone(), 0.2);
  const tp = texPanel();
  // células: cada una con su vidrio un poco torcido (semilla por panel, aSem): cuando el Sol se refleja hacia la cámara chispean unas
  // pocas (y cambian al moverse la cámara) + un brillo ancho que varía de una célula a otra. Solo en los paneles ya abiertos (mirando al
  // Sol, sin sombras de otro panel). brillo (set) lo escala.
  const mCelulas = termX(Object.assign(MT.celulas.clone(), { map: tp.map, roughnessMap: tp.rough, roughness: 1.7, specularIntensity: 0.45, iridescence: 0.22, clearcoat: 0.15, clearcoatRoughness: 0.1 }), T(0.42), 'celulas', {
    uniforms: { uBrillo: U.brillo },
    declV: 'attribute float aSem;', vSat: 'aSem, 0.0, 0.0',
    declF: 'uniform float uBrillo;',
    emis: `#if NUM_DIR_LIGHTS > 0
      if (uBrillo > 0.0) {
        vec2 px = vMapUv * vec2(1024.0, 2048.0);
        float bl = step(512.0, px.x);
        vec2 ci = vec2(floor((px.x - 18.0 - bl * 504.0) / 60.5) + bl * 8.0, floor((2026.0 - px.y) / 100.2));
        vec2 sd = ci + vSat.x * vec2(31.7, 17.3);
        float hA = fract(sin(dot(sd, vec2(12.9898, 78.233))) * 43758.5453), hB = fract(sin(dot(sd, vec2(39.3468, 11.135))) * 24634.6345);
        float hC = fract(sin(dot(sd, vec2(73.156, 52.235))) * 15731.743);
        vec3 Ls = directionalLights[0].direction, Hs = normalize(Ls + normalize(vViewPosition));
        vec3 Tt = normalize(cross(normal, abs(normal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), Bt = cross(normal, Tt);
        float an = hA * 6.2832, rr = 0.01 + 0.04 * hB + 0.06 * pow(hB, 12.0);
        vec3 Nc = normalize(normal + (Tt * cos(an) + Bt * sin(an)) * rr);
        float gl = pow(max(dot(Nc, Hs), 0.0), 900.0) * 0.6 + pow(max(dot(normal, Hs), 0.0), 60.0) * 0.035 * (0.3 + hC);
        float cel = 1.0 - smoothstep(0.25, 0.5, roughnessFactor), abierto = smoothstep(0.85, 0.93, dot(normal, Ls));
        totalEmissiveRadiance += directionalLights[0].color * gl * cel * abierto * uBrillo * vec3(0.85, 0.9, 1.0);
      }
      #endif`,
  });
  const mDorso = term(MT.dorsoPanel.clone(), 0.38);
  const osr = texOSR();
  const mOSR = term(new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: osr.map, roughnessMap: osr.rough, metalness: 1.0, roughness: 1.0 }), 0.12);
  const mLente = new THREE.MeshPhysicalMaterial({ color: 0x0b1a16, metalness: 0.2, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new THREE.Color(0.2, 1.0, 0.45), emissiveIntensity: 0 });
  term(mLente, 0.25);
  const texRad = texRadiador();
  // radiador (un material por tramo): la temperatura sigue al líquido de la raíz (sA) a la punta (sB) del tramo; brillo rojo (rojoRad)
  const mRad = (sA, sB) => termX(Object.assign(MT.blanco.clone(), { map: texRad }), T(0.16), 'rad', {
    uniforms: { uLiq: U.liq, uRojo: U.rojo, uSA: { value: sA }, uSB: { value: sB } },
    declV: `uniform float uLiq, uSA, uSB;`,
    codigoV: `float sR = uSA + (uSB - uSA) * clamp((transformed.y - ${RG.toFixed(3)}) / ${RL.toFixed(3)}, 0.0, 1.0);
      float fR = clamp((uLiq - sR) / 0.03 + 0.5, 0.0, 1.0) * step(0.0005, uLiq);
      float thR = 0.93 - 0.31 * smoothstep(0.3, 0.9, sR);`,
    extra: '(thR * 0.9 - 0.16) * fR',
    declF: 'uniform float uRojo;',
    emis: 'totalEmissiveRadiance += paletaTermica(uTemp + vTempL) * uRojo * 1.7 * smoothstep(0.3, 0.6, uTemp + vTempL);',
  });

  const grupo = new THREE.Group(); grupo.name = 'satelite';
  const anclas = {};

  // ================================================================== LA CAJA (0,62 × 1,10 × 0,75 m; origen en su centro)
  const cajaG = new THREE.Group(); cajaG.name = 'caja'; grupo.add(cajaG);
  const OX = CX / 2 - FR, OY = CY / 2 - FR, OZ = CZ / 2 - FR;          // medio hueco interior
  const mantasCaja = [];
  {
    // marco: 12 aristas con los cantos redondeados y 8 esquinas
    const L = lote();
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) L.add(rbox(CX - 0.02, FR, FR, 0.01), [0, sy * (CY - FR) / 2, sz * (CZ - FR) / 2]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.add(rbox(FR, CY - 0.02, FR, 0.01), [sx * (CX - FR) / 2, 0, sz * (CZ - FR) / 2]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) L.add(rbox(FR, FR, CZ - 0.02, 0.01), [sx * (CX - FR) / 2, sy * (CY - FR) / 2, 0]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) L.add(rbox(FR + 0.014, FR + 0.014, FR + 0.014, 0.012), [sx * (CX - FR) / 2, sy * (CY - FR) / 2, sz * (CZ - FR) / 2]);
    cajaG.add(L.malla(mMarco));
    // mantas de oro abombadas (dos por cara, unidas con cinta) en la cara de delante (+z) y los costados (±x); botones blancos
    const oro = lote(), cinta = lote(), boton = lote(), btn = new THREE.CylinderGeometry(0.008, 0.008, 0.004, 12);
    const cara = (m, w, h) => {                                        // m: matriz de la cara (z local = hacia fuera)
      for (const s of [-1, 1]) {
        oro.addM(manta(w + 0.012, h / 2 + 0.006, 0.02), m.clone().multiply(mat4([0, s * h / 4, 0])));
        for (const bx of [-1, 1]) for (const by of [0.12, 0.88]) boton.addM(btn, m.clone().multiply(mat4([bx * (w / 2 - 0.03), s * h / 2 * by, 0.006], [PI / 2, 0, 0])));
      }
      cinta.addM(rbox(w + 0.01, 0.03, 0.004, 0.0015), m.clone().multiply(mat4([0, 0, 0.001])));
      for (const s of [-1, 1]) cinta.addM(rbox(w + 0.01, 0.022, 0.004, 0.0015), m.clone().multiply(mat4([0, s * (h / 2 - 0.006), 0.001])));
      for (const s of [-1, 1]) cinta.addM(rbox(0.022, h, 0.004, 0.0015), m.clone().multiply(mat4([s * (w / 2 - 0.006), 0, 0.001])));
    };
    cara(mat4([0, 0, CZ / 2 - 0.013]), 2 * OX, 2 * OY);
    for (const s of [-1, 1]) cara(mat4([s * (CX / 2 - 0.013), 0, 0], [0, s * PI / 2, 0]), 2 * OZ, 2 * OY);
    for (const [L2, mt] of [[oro, mOroCaja], [cinta, mCintaCaja], [boton, mBlancoCaja]]) { const m = L2.malla(mt); cajaG.add(m); mantasCaja.push(m); }
    // placas blancas de interfaz con el radiador (arriba y abajo) con sus tornillos
    const placa = lote(), torn = lote(), hex = new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 6);
    for (const s of [-1, 1]) {
      placa.add(rbox(2 * OX + 0.012, 0.012, 2 * OZ + 0.012, 0.004), [0, s * (CY / 2 - 0.009), 0]);
      for (let i = 0; i < 6; i++) for (const sz of [-1, 1]) torn.add(hex, [-OX + 0.04 + i * (2 * OX - 0.08) / 5, s * (CY / 2 - 0.001), sz * (OZ - 0.018)]);
      for (let i = 1; i < 6; i++) for (const sx of [-1, 1]) torn.add(hex, [sx * (OX - 0.018), s * (CY / 2 - 0.001), -OZ + i * (2 * OZ) / 6]);
    }
    const mp = placa.malla(mBlancoCaja); cajaG.add(mp); mantasCaja.push(mp);
    // tornillos de las esquinas del marco (tres por esquina y cara)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      for (const d of [0.08, 0.16, 0.24]) torn.add(hex, [sx * (CX / 2 - FR / 2), sy * (CY / 2 - d), CZ / 2 + 0.001], [PI / 2, 0, 0]);
      for (const d of [0.1, 0.2]) torn.add(hex, [sx * (CX / 2 + 0.001), sy * (CY / 2 - FR / 2), CZ / 2 - d], [0, 0, PI / 2]);
    }
    cajaG.add(torn.malla(mAlu, false, true));
  }
  // cristal (detrás de las mantas; solo se ve cuando se borran)
  const vidrioCaja = new THREE.Group(); cajaG.add(vidrioCaja);
  {
    const L = lote(), e = 0.022;
    L.add(new THREE.PlaneGeometry(2 * OX, 2 * OY), [0, 0, CZ / 2 - e]).add(new THREE.PlaneGeometry(2 * OX, 2 * OY), [0, 0, -CZ / 2 + e]);
    for (const s of [-1, 1]) L.add(new THREE.PlaneGeometry(2 * OZ, 2 * OY), [s * (CX / 2 - e), 0, 0], [0, PI / 2, 0]);
    for (const s of [-1, 1]) L.add(new THREE.PlaneGeometry(2 * OX, 2 * OZ), [0, s * (CY / 2 - e), 0], [PI / 2, 0, 0]);
    const m = L.malla(mVidrio, false, false); m.renderOrder = 2; vidrioCaja.add(m);
  }
  // DENTRO: 6 hojas verticales (planos y–z), cada una con 6 filas de [GPU · CPU · GPU] en su cara +x = 72 GPU + 36 CPU
  const interior = new THREE.Group(); cajaG.add(interior);
  // (los componentes en la cara −x de cada hoja: las cámaras del director miran la caja desde el lado −x)
  const HOJAS = [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2], FILAS = [-0.4125, -0.2475, -0.0825, 0.0825, 0.2475, 0.4125], ZG = 0.165, SX = -1;
  {
    const L = lote();
    for (const x of HOJAS) L.add(rbox(0.004, 0.96, 0.62, 0.0015), [x, 0, 0]);
    interior.add(L.malla(mPcb));
    const caja1 = new THREE.BoxGeometry(1, 1, 1), _m = new THREE.Matrix4();
    const inst = (geo, mat, lista, attr) => {
      const im = new THREE.InstancedMesh(geo, mat, lista.length); im.castShadow = false; im.receiveShadow = true;
      lista.forEach((q, i) => im.setMatrixAt(i, _m.compose(V(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]))), V(...(q.s || [1, 1, 1])))));
      if (attr) geo.setAttribute(attr, new THREE.InstancedBufferAttribute(new Float32Array(lista.map(q => q.a || 0)), 1));
      interior.add(im); return im;
    };
    const sus = [], dies = [], hbm = [], cpu = [];
    HOJAS.forEach((x, b) => FILAS.forEach((y, r) => {
      for (const zg of [-ZG, ZG]) {
        const to = (rnd(b * 17 + r * 5 + (zg > 0 ? 1 : 0)) - 0.5) * 0.07;
        sus.push({ p: [x + SX * 0.0035, y, zg], s: [0.003, 0.105, 0.115] });
        for (const dz of [-0.0145, 0.0145]) dies.push({ p: [x + SX * 0.0058, y, zg + dz], s: [0.0016, 0.034, 0.025], a: to });
        for (const dy of [-0.031, 0.031]) for (const dz of [-0.0195, -0.0065, 0.0065, 0.0195]) hbm.push({ p: [x + SX * 0.006, y + dy, zg + dz], s: [0.0022, 0.012, 0.0105] });
      }
      sus.push({ p: [x + SX * 0.0035, y, 0], s: [0.003, 0.075, 0.075] });
      cpu.push({ p: [x + SX * 0.011, y, 0], s: [1, 1, 1] });
    }));
    inst(caja1.clone(), mSustrato, sus);
    inst(caja1.clone(), mDie, dies, 'aTo');
    inst(caja1.clone(), mHbm, hbm);
    inst(rbox(0.012, 0.062, 0.062, 0.003), mCpu, cpu);
    // colectores de cobre: dos tubos verticales por hoja (delante y detrás) y cuatro colectores horizontales arriba y abajo
    const cil = new THREE.CylinderGeometry(0.008, 0.008, 1, 10, 24);
    inst(cil.clone(), mManifV, HOJAS.flatMap(x => [-0.27, 0.27].map(z => ({ p: [x + SX * 0.014, 0, z], s: [1, 0.96, 1] }))));
    inst(cil.clone(), mManifH, [-1, 1].flatMap(sy => [-0.27, 0.27].map(z => ({ p: [SX * 0.014, sy * 0.492, z], r: [0, 0, PI / 2], s: [1.2, 0.44, 1.2] }))));
  }
  anclas.caja = V(0, 0, 0);
  anclas.chips = V(HOJAS[0] + SX * 0.007, FILAS[3], ZG);
  anclas.cpu = V(HOJAS[0] + SX * 0.017, FILAS[3], 0);

  // ================================================================== EL CUERPO (bus): 1,30 × 2,00 × 1,10 m detrás de la caja
  const busG = new THREE.Group(); busG.name = 'bus'; grupo.add(busG);
  {
    busG.add(M(rbox(BX - 0.03, BY - 0.03, BZ - 0.03, 0.02), mOscuro));
    busG.children[0].position.z = BZC;
    // largueros de aluminio en las 12 aristas
    const L = lote(), e = 0.05;
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) L.add(rbox(BX, e, e, 0.008), [0, sy * (BY - e) / 2, BZC + sz * (BZ - e) / 2]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.add(rbox(e, BY, e, 0.008), [sx * (BX - e) / 2, 0, BZC + sz * (BZ - e) / 2]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) L.add(rbox(e, e, BZ, 0.008), [sx * (BX - e) / 2, sy * (BY - e) / 2, BZC]);
    busG.add(L.malla(mAlu));
    // mantas: plata delante y detrás (dos por cara), oro arriba y abajo; espejos OSR en los costados
    const pl = lote(), or = lote(), wF = BX - 2 * e, hF = BY - 2 * e, dF = BZ - 2 * e;
    // (de 2 × 2, abombadas y con arrugas grandes: de lejos no es una hoja blanca lisa; entre manta y manta se ve el cuerpo)
    let sm0 = 0;
    for (const [z, ry] of [[BZ0 - 0.008, 0], [BZ1 + 0.008, PI]]) for (const s of [-1, 1]) for (const k of [-1, 1]) pl.add(manta(wF / 2 - 0.006, hF / 2 - 0.006, 0.035, 10, 12, 0.75, ++sm0), [k * wF / 4, s * hF / 4, z], [0, ry, 0]);
    for (const s of [-1, 1]) for (const k of [-1, 1]) or.add(manta(wF / 2 - 0.004, dF + 0.01, 0.03, 10, 10, 0.7, ++sm0), [k * wF / 4, s * (BY / 2 - 0.008), BZC], [-s * PI / 2, 0, 0]);
    busG.add(pl.malla(mPlata), or.malla(mOroBus));
    const os = lote();
    for (const s of [-1, 1]) os.add(new THREE.PlaneGeometry(dF, hF), [s * (BX / 2 - 0.004), 0, BZC], [0, s * PI / 2, 0]);
    busG.add(os.malla(mOSR, false, true));
    // anillo del adaptador de lanzamiento (detrás) con sus tornillos, y 4 propulsores en las esquinas de detrás
    const an = torno([[0.39, 0], [0.47, 0], [0.47, -0.014], [0.43, -0.014], [0.43, -0.075], [0.455, -0.075], [0.455, -0.09], [0.39, -0.09], [0.39, 0]], 64);
    const ring = M(an, mAlu); ring.position.z = BZ1 - 0.012; busG.add(ring);
    const tl = lote(), hex = new THREE.CylinderGeometry(0.008, 0.008, 0.008, 6);
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; tl.add(hex, [Math.cos(a) * 0.442, Math.sin(a) * 0.442, BZ1 - 0.106], [PI / 2, 0, 0]); }
    const tob = lote(), noz = torno([[0.011, 0], [0.012, -0.02], [0.02, -0.042], [0.033, -0.078], [0.031, -0.079], [0.018, -0.042], [0.009, -0.02]], 24);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      tob.add(rbox(0.09, 0.09, 0.05, 0.01), [sx * 0.5, sy * 0.86, BZ1 - 0.02]);
      tob.addM(noz, mat4([sx * 0.5, sy * 0.86, BZ1 - 0.045], [sy * 0.22, -sx * 0.22, 0]));
    }
    busG.add(tl.malla(mAlu, false, true), tob.malla(mOscuro));
    // dos sensores de estrellas (cuerpo + parasol negro) arriba y detrás, mirando lejos del Sol y de la Tierra
    for (const sx of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(sx * 0.36, BY / 2 + 0.02, BZ1 + 0.16);
      g.lookAt(g.position.clone().add(V(sx * 0.35, 0.62, -0.7)));
      const cuerpo = M(rbox(0.1, 0.1, 0.12, 0.012), mNegro); cuerpo.position.z = 0.05; g.add(cuerpo);
      const par = M(torno([[0.036, 0.11], [0.06, 0.25], [0.064, 0.25], [0.04, 0.11]], 28), mNegro); g.add(par);
      const base = M(rbox(0.13, 0.13, 0.025, 0.006), mAlu); base.position.z = -0.02; g.add(base);
      busG.add(g);
    }
    // antena (parábola blanca en su cardán) debajo, mirando a la Tierra
    {
      const g = new THREE.Group(); g.position.set(0.32, -BY / 2, BZ1 + 0.36); busG.add(g);
      g.add(M(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 20), mAlu)); g.children[0].position.y = -0.03;
      const brazo = M(rbox(0.03, 0.16, 0.05, 0.008), mAlu); brazo.position.y = -0.12; g.add(brazo);
      const pts = []; for (let i = 0; i <= 12; i++) { const r = 0.21 * i / 12; pts.push([r, 0.05 * (r / 0.21) ** 2]); }
      const plato = M(torno([...pts, [0.213, 0.052], [0.212, 0.058], ...pts.slice().reverse().map(([r, z]) => [r * 0.99, z + 0.006])], 48), mBlanco);
      plato.rotation.x = PI / 2; plato.position.y = -0.26; g.add(plato);
      const L2 = lote();
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.4; L2.addM(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), mat4([Math.cos(a) * 0.1, -0.34, Math.sin(a) * 0.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); }
      L2.add(new THREE.CylinderGeometry(0.022, 0.016, 0.05, 16), [0, -0.43, 0]);
      g.add(L2.malla(mAlu));
      anclas.antena = V(0.32, -BY / 2 - 0.3, BZ1 + 0.36);
    }
    // terminal láser (enlace óptico): telescopio en su horquilla, arriba delante a la izquierda
    {
      const g = new THREE.Group(); g.position.set(-0.36, BY / 2 + 0.01, BZ0 - 0.3); busG.add(g);
      g.add(M(new THREE.CylinderGeometry(0.085, 0.095, 0.05, 28), mAlu)); g.children[0].position.y = 0.025;
      const hz = new THREE.Group(); hz.position.y = 0.05; hz.rotation.y = -0.8; g.add(hz);
      for (const s of [-1, 1]) { const b = M(rbox(0.018, 0.15, 0.06, 0.006), mAlu); b.position.set(s * 0.075, 0.075, 0); hz.add(b); }
      const tel = new THREE.Group(); tel.position.y = 0.12; tel.rotation.x = -0.75; hz.add(tel);
      const tubo = M(new THREE.CylinderGeometry(0.056, 0.056, 0.2, 32), mNegro); tubo.rotation.x = PI / 2; tel.add(tubo);
      const vis = M(torno([[0.056, 0.1], [0.066, 0.16], [0.07, 0.16], [0.06, 0.1]], 32), mNegro); tel.add(vis);
      const lente = M(new THREE.CircleGeometry(0.05, 32), mLente, false, false); lente.position.z = 0.102; tel.add(lente);
      const eje = M(new THREE.CylinderGeometry(0.02, 0.02, 0.17, 16), mAlu); eje.rotation.z = PI / 2; tel.add(eje);
      g.updateMatrixWorld(true);
      anclas.laser = busG.worldToLocal(lente.getWorldPosition(V(0, 0, 0)));   // busG está en el origen del grupo: es la misma posición
    }
    // sensores de sol y antenas de parche
    const pq = lote();
    for (const [x, y] of [[-0.5, 0.86], [0.5, -0.86]]) pq.add(new THREE.CylinderGeometry(0.02, 0.024, 0.02, 16), [x, y, BZ0 + 0.012], [PI / 2, 0, 0]);
    pq.add(rbox(0.12, 0.012, 0.12, 0.004), [-0.3, -BY / 2 - 0.006, BZ1 + 0.3]).add(rbox(0.1, 0.012, 0.1, 0.004), [0.1, BY / 2 + 0.006, BZ1 + 0.25]);
    busG.add(pq.malla(mBlanco));
  }
  anclas.bus = V(0, 0, BZC);

  // ================================================================== ALAS SOLARES (la derecha, +x; la izquierda es la misma girada 180° en z)
  // yugo (bisagra de eje y en el costado del bus) → panel 1 → … → panel 6, cada uno colgado del anterior por su bisagra (eje y) con el
  // pasador desplazado a un lado y a otro (pliegue en zigzag: plegados quedan apilados contra el costado, el yugo debajo)
  const DZ = k => (k === 0 ? 0.07 : (k % 2 ? -PD : PD));
  const geoPanel = new THREE.BoxGeometry(PW, PH, PT);
  const matsPanel = [mAluAla, mAluAla, mAluAla, mAluAla, mCelulas, mDorso];
  function crearAla(lado) {
    const fijo = new THREE.Group();
    // el motor del ala (gira el ala sobre su eje largo, como en los satélites de verdad) con los herrajes de la bisagra del yugo
    const eje = new THREE.Group(); eje.position.set(HX, 0, HZ); fijo.add(eje);
    const hf = lote();
    for (const s of [-1, 1]) hf.add(rbox(0.15, 0.09, 0.08, 0.01), [BX / 2 + 0.06 - HX, s * 0.45, 0]);
    hf.add(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 28), [BX / 2 + 0.02 - HX, 0, 0], [0, 0, PI / 2]);
    eje.add(hf.malla(mAlu));
    const raiz = new THREE.Group(); eje.add(raiz);
    // yugo de fibra de carbono: dos tubos que se abren, travesaño, diagonal y los herrajes de las dos puntas; un mazo de cables
    const yc = lote(), yf = lote();
    for (const s of [-1, 1]) {
      yc.add(barra(V(0.03, s * 0.45, 0), V(YL - 0.04, s * 0.8, 0.035), 0.02, 12));
      yf.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), [0, s * 0.45, 0]);
      yf.add(rbox(0.08, 0.1, 0.1, 0.01), [YL - 0.03, s * 0.8, 0.04]);
    }
    yc.add(barra(V(YL - 0.05, -0.8, 0.035), V(YL - 0.05, 0.8, 0.035), 0.016, 10)).add(barra(V(0.05, 0.45, 0.005), V(YL - 0.06, -0.78, 0.035), 0.012, 8));
    raiz.add(yc.malla(mCarbono), yf.malla(mAlu));
    raiz.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.38, 0.03), V(0.4, -0.52, 0.06), V(YL - 0.1, -0.7, 0.06)]), 24, 0.009, 6), mCable));
    const nodos = [], caras = [];
    let padre = raiz, dzp = 0;
    const bis = new THREE.CylinderGeometry(0.014, 0.014, 0.08, 12), hoja = rbox(0.06, 0.07, 0.008, 0.002), disco = new THREE.CylinderGeometry(0.022, 0.022, 0.008, 14);
    for (let k = 0; k < NP; k++) {
      const dz = DZ(k), n = new THREE.Group();
      n.position.set(k === 0 ? YL : PW + PG, 0, (k === 0 ? 0 : -dzp) + dz);
      padre.add(n);
      const gp = geoPanel.clone();
      gp.setAttribute('aSem', new THREE.Float32BufferAttribute(new Array(gp.attributes.position.count).fill(lado * 10 + k + 1), 1));
      const p = M(gp, matsPanel); p.position.set(PG / 2 + PW / 2, 0, -dz); n.add(p);
      // bisagras (dos nudillos en el pasador, una hoja en cada panel), puntos de amarre detrás y el mazo de cables del dorso
      const h = lote(), hp = lote();
      for (const y of [-0.62, 0.62]) {
        h.add(bis, [0, y, 0]).add(hoja, [0.035, y, -dz * 0.5]);
        if (k > 0) hp.add(hoja, [n.position.x - 0.035, y, n.position.z - dz * 0.5]);
      }
      for (const [x, y] of [[0.25, -0.55], [0.75, 0.55], [0.25, 0.55], [0.75, -0.55]]) h.add(disco, [PG / 2 + PW * x, y, -dz - PT / 2 - 0.004], [PI / 2, 0, 0]);
      h.add(rbox(PW, 0.025, 0.008, 0.003), [PG / 2 + PW / 2, -PH / 2 + 0.08, -dz - PT / 2 - 0.004]);
      n.add(h.malla(mAluAla));
      if (k > 0) padre.add(hp.malla(mAluAla));
      const c = new THREE.Object3D(); c.position.set(PG / 2 + PW / 2, 0, -dz + PT / 2 + 0.002); n.add(c); caras.push(c);
      nodos.push(n); padre = n; dzp = dz;
    }
    return { fijo, eje, raiz, nodos, caras };
  }
  const alaD = crearAla(1), alaI = crearAla(0);
  const alaIG = new THREE.Group(); alaIG.rotation.z = PI; alaIG.add(alaI.fijo);
  grupo.add(alaD.fijo, alaIG);
  const ALAS = [alaI, alaD];                                          // índice 0 = izquierda (−x), 1 = derecha (+x)
  // a: despliegue; az, el: hacia dónde miran las células ya abiertas (rad; az hacia +x, el hacia +y), las dos alas igual
  // los paneles abiertos no quedan perfectamente en un plano (±0,7°, fijo): el reflejo del Sol salta de un panel a otro
  const RES = [0, 1].map(i => Array.from({ length: NP }, (_, k) => (k ? (rnd(i * 37 + k * 11 + 5) - 0.5) * 1.4 * PI / 180 : 0)));
  function ponAlas(a, az, el) {
    const e = eio(sm(a, 0.0, 0.32));
    ALAS.forEach((A, i) => {
      const s = i ? 1 : -1;                                            // (el ala izquierda está girada 180° en z)
      A.eje.rotation.x = -s * el * e;
      A.raiz.rotation.y = (PI / 2) * (1 - e) + s * az * e;
      A.nodos[0].rotation.y = -PI * (1 - eio(sm(a, 0.04, 0.36)));
      for (let k = 1; k < NP; k++) {
        const ek = eio(sm(a, 0.3 + (k - 1) * 0.09, 0.6 + (k - 1) * 0.09));
        A.nodos[k].rotation.y = (DZ(k) > 0 ? -PI : PI) * (1 - ek) + (RES[i][k] - RES[i][k - 1]) * ek;
      }
    });
  }

  // ================================================================== RADIADORES Y CIRCUITO DEL LÍQUIDO (el de arriba; el de abajo, girado 180° en z)
  // fijo (en el bus): bornes en la caja, tubos de ida y vuelta y el cojinete de la bisagra; raíz (pasador, gira en z: se despliega) →
  // giro (gira en y alrededor de su línea central: radGiro) → cuerpo: tramo 1 con su serpentín, bisagra del medio → tramo 2.
  const zA = RZC + 0.04, zB = RZC - 0.04;                              // la ida y la vuelta cruzan la bisagra junto al eje de radGiro
  const yH = RG + 0.035, y0 = RG + 0.12, PR = (RL - 0.075 - 0.12) / 7; // colector de la raíz, primera pasada y paso del serpentín
  const zF = RZ0 - 0.035, zK = RZ1 + 0.085, zR = RZ1 + 0.035;          // esquinas delante y detrás de las pasadas; línea de regreso
  const yP = CY / 2;
  const caminoIda = camino([[0.17, yP + 0.05, 0.08], [0.17, yP + 0.12, 0.08], [0.17, yP + 0.12, BZ0 + 0.045], [0.17, RPY, BZ0 + 0.045], [0.17, RPY, zA], [RPX, RPY, zA]], 0.07);
  const caminoVuelta = camino([[RPX, RPY, zB], [0.07, RPY, zB], [0.07, RPY, BZ0 + 0.045], [0.07, yP + 0.17, BZ0 + 0.045], [0.07, yP + 0.17, -0.1], [0.07, yP + 0.05, -0.1]], 0.07);
  const ptsA = [[0, 0, zA], [0, yH, zA], [0, yH, zF], [0, y0, zF]];
  for (let k = 0; k < 7; k++) { const ze = k % 2 ? zF : zK; ptsA.push([0, y0 + k * PR, ze], [0, y0 + (k + 1) * PR, ze]); }
  ptsA.push([0, y0 + 7 * PR, zF], [0, RYH, zF]);
  const caminoA = camino(ptsA, PR / 2);
  const y8 = y0 + 8 * PR - RYH, yT = y8 + 7 * PR + PR / 2;             // en el tramo 2 (y local desde su bisagra)
  const ptsT = [[RD, 0, zF], [RD, y8, zF]];
  for (let j = 0; j < 7; j++) { const ze = j % 2 ? zF : zK; ptsT.push([RD, y8 + j * PR, ze], [RD, y8 + (j + 1) * PR, ze]); }
  ptsT.push([RD, y8 + 7 * PR, zF], [RD, yT, zF], [RD, yT, zR], [RD, yT - 0.2, zR]);
  const caminoT1 = camino(ptsT, PR / 2), caminoT2 = camino([[RD, yT - 0.2, zR], [RD, 0, zR]], 0.05);
  const caminoB = camino([[0, RYH, zR], [0, yH, zR], [0, yH, zB], [0, 0, zB]], 0.05);
  const LS = caminoIda.getLength(), LA = caminoA.getLength(), LT1 = caminoT1.getLength(), LT2 = caminoT2.getLength(), LB = caminoB.getLength(), LV = caminoVuelta.getLength();
  const m1 = LS, m2 = m1 + LA + LT1, m3 = m2 + LT2 + LB, m4 = m3 + LV;
  const mapaS = m => (m < m1 ? 0.1 + 0.2 * m / m1 : m < m2 ? 0.3 + 0.54 * (m - m1) / (m2 - m1) : m < m3 ? 0.84 + 0.06 * (m - m2) / (m3 - m2) : 0.9 + 0.1 * cl((m - m3) / (m4 - m3)));
  const sR7 = mapaS(m1 + LA);                                          // donde acaba el tramo 1 del serpentín
  const mRadR = mRad(0.3, sR7), mRadT = mRad(sR7, 0.84);
  const gIda = tuboS(caminoIda, 0.016, 0, mapaS), gVuelta = tuboS(caminoVuelta, 0.016, m3, mapaS);
  const gA = tuboS(caminoA, RTUBO, m1, mapaS, 8, 0.03), gT1 = tuboS(caminoT1, RTUBO, m1 + LA, mapaS, 8, 0.03);
  const gT2 = tuboS(caminoT2, RTUBO, m1 + LA + LT1, mapaS, 8, 0.03), gB = tuboS(caminoB, RTUBO, m2 + LT2, mapaS, 8, 0.03);
  const geoRadR = new THREE.BoxGeometry(RT, RL, RW, 1, 24, 1).translate(0, RG + RL / 2, RZC);
  const geoRadT = new THREE.BoxGeometry(RT, RL, RW, 1, 24, 1).translate(RD, RG / 2 + RL / 2, RZC);
  function crearRadiador() {
    const fijo = new THREE.Group();
    // bornes (en la placa blanca de la caja), tubos, abrazaderas y el cojinete de la bisagra
    const bo = lote();
    for (const [x, z] of [[0.17, 0.08], [0.07, -0.1]]) bo.add(new THREE.CylinderGeometry(0.034, 0.036, 0.01, 24), [x, yP + 0.002, z]).add(new THREE.CylinderGeometry(0.025, 0.025, 0.045, 6), [x, yP + 0.03, z]);
    for (const [x, y, z] of [[0.17, 0.85, BZ0 + 0.03], [0.07, 0.85, BZ0 + 0.03], [0.17, RPY - 0.02, -0.75], [0.07, RPY - 0.02, -0.75]]) bo.add(rbox(0.05, 0.03, 0.03, 0.006), [x, y, z]);
    bo.add(rbox(0.09, 0.08, 0.16, 0.012), [RPX - 0.01, RPY - 0.04, RZC]).add(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 16), [RPX, RPY, RZC], [PI / 2, 0, 0]);
    fijo.add(bo.malla(mAlu));
    fijo.add(M(gIda, mTubo), M(gVuelta, mTubo));
    const raiz = new THREE.Group(); raiz.position.set(RPX, RPY, 0); fijo.add(raiz);
    const giro = new THREE.Group(); giro.position.z = RZC; raiz.add(giro);
    const cuerpo = new THREE.Group(); cuerpo.position.z = -RZC; giro.add(cuerpo);
    cuerpo.add(M(geoRadR, mRadR), M(gA, mTuboRad), M(gB, mTuboRad));
    const ar = lote();
    for (const z of [RZ0 + 0.004, RZ1 - 0.004]) ar.add(rbox(0.034, RL, 0.016, 0.004), [0, RG + RL / 2, z]);
    ar.add(barra(V(0, 0.018, RZ1 + 0.02), V(0, 0.018, RZ0 - 0.02), 0.014, 12));
    for (const z of [RZ0 - 0.12, RZC + 0.15, RZ1 + 0.12]) ar.add(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 12), [-RD, RYH, z], [PI / 2, 0, 0]);
    cuerpo.add(ar.malla(mAlu));
    const punta = new THREE.Group(); punta.position.set(-RD, RYH, 0); cuerpo.add(punta);
    punta.add(M(geoRadT, mRadT), M(gT1, mTuboRad), M(gT2, mTuboRad));
    const at = lote();
    for (const z of [RZ0 + 0.004, RZ1 - 0.004]) at.add(rbox(0.034, RL, 0.016, 0.004), [RD, RG / 2 + RL / 2, z]);
    at.add(rbox(0.034, 0.016, RW + 0.02, 0.004), [RD, RG / 2 + RL + 0.004, RZC]);
    punta.add(at.malla(mAlu));
    return { fijo, raiz, giro, cuerpo, punta };
  }
  const radA = crearRadiador(), radB = crearRadiador();
  const radBG = new THREE.Group(); radBG.rotation.z = PI; radBG.add(radB.fijo);
  grupo.add(radA.fijo, radBG);
  const RADS = [radB, radA];                                           // 0 = abajo (radIzq, bisagra en −x), 1 = arriba (radDer, bisagra en +x)
  function ponRadiadores(r, giroDeg) {
    for (const R of RADS) {
      R.raiz.rotation.z = -PI * (1 - eio(sm(r, 0.0, 0.6)));
      R.punta.rotation.z = PI * (1 - eio(sm(r, 0.35, 1.0)));
      R.giro.rotation.y = THREE.MathUtils.degToRad(giroDeg);
    }
  }
  anclas.tubo = V(0.17, 0.85, BZ0 + 0.045);
  anclas.tuboAbajo = V(-0.17, -0.85, BZ0 + 0.045);

  // ================================================================== ONDAS INFRARROJAS (conchas de luz roja desde las dos caras)
  // Cada concha nace pegada a su cara, plana y con la forma del radiador (rectángulo redondeado); al alejarse se abomba, se redondea
  // (de lejos, el frente de una placa es una esfera), crece hacia los lados y se apaga. Brilla sobre todo donde se ve de canto
  // (fresnel) y se desvanece hacia su borde: de frente casi no tapa. Tiembla un poco (calor) y es más viva cerca de la raíz.
  const NO = 3, PER = 0.9, ODIST = 3.0, OH = RYH + RG / 2 + RL - RG;  // conchas en vuelo por cara, periodo (s), recorrido (m), largo
  const uOnd = { uT: { value: 0 }, uK: { value: 0 }, uPer: { value: PER }, uN: { value: NO }, uDist: { value: ODIST }, uW: { value: RW }, uH: { value: OH } };
  const geoOnda = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 28, 44));
  {
    const fa = [], la = [];
    for (const s of [-1, 1]) for (let i = 0; i < NO; i++) { fa.push(i / NO + (s > 0 ? 0.5 / NO : 0)); la.push(s); }
    geoOnda.setAttribute('aFase', new THREE.InstancedBufferAttribute(new Float32Array(fa), 1));
    geoOnda.setAttribute('aLado', new THREE.InstancedBufferAttribute(new Float32Array(la), 1));
    geoOnda.instanceCount = 2 * NO;
  }
  const matOnda = new THREE.ShaderMaterial({
    uniforms: uOnd, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aFase; attribute float aLado;
      uniform float uT, uPer, uN, uDist, uW, uH;
      varying float vPh, vS; varying vec3 vN, vWp; varying vec2 vQ;
      // q en [-0,5, 0,5]²: el punto de la concha en la fase ph (x: hacia fuera de la cara; y: a lo largo; z: a lo ancho)
      vec3 concha(vec2 q, float ph) {
        vec2 r = q * 2.0;
        float s = max(abs(r.x), abs(r.y));                          // 0 en el centro, 1 en el borde
        float p = mix(7.0, 2.2, sqrt(ph));                          // del rectángulo redondeado a la elipse
        float m = pow(pow(abs(r.x), p) + pow(abs(r.y), p), 1.0 / p);
        vec2 e = m > 1e-5 ? r * s / m : r;                          // el borde del cuadrado cae sobre la superelipse
        float g = 1.0 + 0.6 * ph;                                   // crece hacia los lados
        float h = (0.03 + 0.55 * ph) * 0.5 * uW;                    // abombado
        float t = 0.016 * sin(e.y * 7.0 - uT * 4.0 + aFase * 13.0) * ph;
        float x = 0.035 + ph * uDist + h * (1.0 - s * s) + t;
        return vec3(aLado * x, e.y * 0.5 * uH * g, e.x * 0.5 * uW * g);
      }
      void main() {
        float ph = fract(uT / (uPer * uN) + aFase);
        vec2 q = position.xy;
        vec3 p = concha(q, ph), pa = concha(q + vec2(0.004, 0.0), ph), pb = concha(q + vec2(0.0, 0.004), ph);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWp = wp.xyz; vN = mat3(modelMatrix) * cross(pa - p, pb - p); vPh = ph; vQ = q; vS = 2.0 * max(abs(q.x), abs(q.y));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `uniform float uK, uT; varying float vPh, vS; varying vec3 vN, vWp; varying vec2 vQ;
      ${TM.PALETA_GLSL}
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec3 v = normalize(cameraPosition - vWp), n = normalize(vN);
        float fres = pow(1.0 - abs(dot(n, v)), 2.0);
        float borde = smoothstep(1.0, 0.7, vS);
        float vida = smoothstep(0.0, 0.1, vPh) * pow(1.0 - vPh, 1.7);
        float tiembla = 0.7 + 0.6 * ruido(vQ * vec2(4.0, 7.0) + vec2(vPh * 3.0, -uT * 0.6));
        float raiz = 1.15 - 0.3 * (vQ.y + 0.5);
        float a = (0.07 + 1.5 * fres) * borde * vida * tiembla * raiz;
        gl_FragColor = vec4(paletaTermica(mix(0.68, 0.55, vPh)) * a * uK * 2.3, 1.0);
      }`,
  });
  for (const R of RADS) {
    const o = new THREE.Mesh(geoOnda, matOnda); o.position.set(0, RG + OH / 2, RZC); o.frustumCulled = false; o.renderOrder = 5;
    R.cuerpo.add(o); R.ondas = o;
  }

  // ================================================================== POLVO DE ORO (la luz del Sol que entra en las células)
  // Trazos de luz dorada que bajan del Sol (+z) hacia las células y se apagan en ellas con un destello. Nacen invisibles a ≈ 4 m y se
  // encienden al acercarse (no llenan el cielo de puntos); convergen sobre su célula. Cada uno es un rectángulo en pantalla de la cola
  // (dónde estaba hace un momento) a la cabeza, con un mínimo de grosor en píxeles y su brillo repartido si es más fino.
  const CARAS = [...alaI.caras, ...alaD.caras], NPOL = 720;
  const uPol = { uPan: { value: CARAS.map(() => new THREE.Matrix4()) }, uT: { value: 0 }, uK: { value: 0 }, uDist: { value: 4.2 }, uLen: { value: 0.6 }, uPx: { value: 1000 }, uRes: { value: new THREE.Vector2(1080, 1920) } };
  const gPol = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 1));
  {
    const n = NPOL, pan = new Float32Array(n), uv = new Float32Array(n * 2), fa = new Float32Array(n), ve = new Float32Array(n), se = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pan[i] = i % CARAS.length; uv[i * 2] = (rnd(i * 3.1 + 1) - 0.5) * PW * 0.96; uv[i * 2 + 1] = (rnd(i * 5.7 + 2) - 0.5) * PH * 0.97;
      fa[i] = rnd(i * 1.3 + 7); ve[i] = 1.5 + 0.9 * rnd(i * 2.9 + 3); se[i] = rnd(i * 4.3 + 9) * 6.28;
    }
    gPol.setAttribute('aPan', new THREE.InstancedBufferAttribute(pan, 1)); gPol.setAttribute('aUV', new THREE.InstancedBufferAttribute(uv, 2));
    gPol.setAttribute('aFase', new THREE.InstancedBufferAttribute(fa, 1)); gPol.setAttribute('aVel', new THREE.InstancedBufferAttribute(ve, 1));
    gPol.setAttribute('aSem', new THREE.InstancedBufferAttribute(se, 1));
    gPol.instanceCount = n;
  }
  const matPol = new THREE.ShaderMaterial({
    uniforms: uPol, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aPan; attribute vec2 aUV; attribute float aFase; attribute float aVel; attribute float aSem;
      uniform mat4 uPan[${CARAS.length}]; uniform float uT, uK, uDist, uLen, uPx; uniform vec2 uRes;
      varying vec2 vC; varying float vA, vFl, vL, vW;
      // d: metros que le faltan (hacia el Sol, +z); se acerca a su sitio dando una vuelta suave
      vec3 camino(vec3 tgt, float d) { float k = 0.018 * d; return tgt + vec3(sin(aSem + d * 0.8) * k, cos(aSem * 1.7 + d * 0.6) * k, d); }
      void main() {
        mat4 Mp = uPan[int(aPan + 0.5)];
        vec3 tgt = (Mp * vec4(aUV, 0.0, 1.0)).xyz, nrm = normalize(mat3(Mp) * vec3(0.0, 0.0, 1.0));
        float D = uDist + uLen, ph = fract(uT * aVel / D + aFase), d = uDist - ph * D;
        vec4 hc = projectionMatrix * (modelViewMatrix * vec4(camino(tgt, max(d, 0.0)), 1.0));
        vec4 tc = projectionMatrix * (modelViewMatrix * vec4(camino(tgt, max(d + uLen, 0.0)), 1.0));
        vA = 0.0; vFl = 0.0; vC = vec2(0.0); vL = 0.0; vW = 1.0;
        if (hc.w < 0.05 || tc.w < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 hs = hc.xy / hc.w * 0.5 * uRes, ts = tc.xy / tc.w * 0.5 * uRes, ax = hs - ts;
        float L = length(ax);
        vec2 dr = L > 1e-3 ? ax / L : vec2(1.0, 0.0), pr = vec2(-dr.y, dr.x);
        float wf = 0.009 * uPx / hc.w, w = max(wf, 1.0);              // medio grosor en px (9 mm; al menos 1 px)
        float al = position.x + 0.5;                                  // 0 = cola, 1 = cabeza
        vec2 sp = mix(ts - dr * w, hs + dr * w, al) + pr * w * position.y * 2.0;
        float cw = mix(tc.w, hc.w, al);
        gl_Position = vec4(sp / (0.5 * uRes) * cw, mix(tc.z / tc.w, hc.z / hc.w, al) * cw, cw);
        vC = vec2(mix(-w, L + w, al), position.y * 2.0 * w); vL = L; vW = w;
        vFl = d < 0.0 ? exp(d / (0.4 * uLen)) : exp(-pow(d / 0.06, 2.0));
        vA = uK * clamp(nrm.z, 0.0, 1.0) * smoothstep(0.25, 0.6, ph) * (0.3 + 0.7 * ph) * (wf / w);
      }`,
    fragmentShader: `varying vec2 vC; varying float vA, vFl, vL, vW;
      void main() {
        if (vA <= 0.0) discard;
        float lado = exp(-vC.y * vC.y / (vW * vW) * 2.2);
        float cola = pow(clamp(vC.x / max(vL, 1e-3), 0.0, 1.0), 1.6) * lado * step(0.0, vC.x);
        vec2 dh = vec2(vC.x - vL, vC.y);
        float cab = exp(-dot(dh, dh) / (vW * vW) * 1.6);
        vec3 c = vec3(1.0, 0.64, 0.24) * (cola * 0.55 + cab) + vec3(1.0, 0.88, 0.62) * cab * vFl * 3.0;
        gl_FragColor = vec4(c * vA * 1.8, 1.0);
      }`,
  });
  const polvo = new THREE.Mesh(gPol, matPol); polvo.frustumCulled = false; polvo.renderOrder = 6; grupo.add(polvo);
  const _vb = new THREE.Vector2();
  polvo.onBeforeRender = (renderer, sc, camera) => {
    const rt = renderer.getRenderTarget();
    if (rt) _vb.set(rt.width, rt.height); else renderer.getDrawingBufferSize(_vb);
    uPol.uRes.value.copy(_vb);
    uPol.uPx.value = _vb.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov || 30) / 2));
  };

  // ================================================================== EL CALOR DENTRO DE LA CAJA (volumen trazado por rayos; solo en térmico)
  const uVol = { uCal: { value: 0.5 }, uOn: { value: 0 }, uTerm: TM.U.term, uPlano: TM.U.plano, uAncho: TM.U.ancho, uB: { value: V(OX, OY, OZ) }, uInvM: { value: new THREE.Matrix4() }, uMod: { value: new THREE.Matrix4() } };
  const matVol = new THREE.ShaderMaterial({
    uniforms: uVol, transparent: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vLoc; void main(){ vLoc = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uCal, uOn, uTerm, uAncho; uniform vec4 uPlano; uniform vec3 uB; uniform mat4 uInvM, uMod;
      varying vec3 vLoc;
      ${TM.PALETA_GLSL}
      float campo(vec3 p, float sig){
        float hx = p.x - (${(SX * 0.006).toFixed(4)}) + 0.2, dx = hx - 0.08 * clamp(floor(hx / 0.08 + 0.5), 0.0, 5.0);
        float hy = p.y + 0.4125, dy = max(abs(hy - 0.165 * clamp(floor(hy / 0.165 + 0.5), 0.0, 5.0)) - 0.05, 0.0);
        float hz = p.z + 0.165, dz = max(abs(hz - 0.165 * clamp(floor(hz / 0.165 + 0.5), 0.0, 2.0)) - 0.055, 0.0);
        return exp(-(dx * dx + dy * dy + dz * dz) / (2.0 * sig * sig));
      }
      void main(){
        vec3 ro = (uInvM * vec4(cameraPosition, 1.0)).xyz, rd = normalize(vLoc - ro);
        vec3 t1 = (-uB - ro) / rd, t2 = (uB - ro) / rd, tmn = min(t1, t2), tmx = max(t1, t2);
        float tn = max(max(max(tmn.x, tmn.y), tmn.z), 0.0), tf = min(min(tmx.x, tmx.y), tmx.z);
        if (tf <= tn) discard;
        const int N = 28;
        float dt = (tf - tn) / float(N), j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        float sig = 0.012 + 0.11 * pow(uCal, 1.5), base = 0.78 * smoothstep(0.3, 1.0, uCal), tc = 0.62 + 0.38 * uCal;
        vec3 C = vec3(0.0); float Tr = 1.0;
        for (int i = 0; i < N; i++) {
          vec3 p = ro + rd * (tn + (float(i) + j) * dt);
          float h = campo(p, sig), T = max(base * (0.9 + 0.1 * h), tc * h);
          vec3 wp = (uMod * vec4(p, 1.0)).xyz;
          float kT = uTerm * (1.0 - smoothstep(-uAncho * 0.5, 0.0, dot(wp, uPlano.xyz) - uPlano.w));
          float a = 1.0 - exp(-22.0 * pow(smoothstep(0.28, 0.9, T), 2.0) * kT * dt);
          C += Tr * a * paletaTermica(T) * 1.25; Tr *= 1.0 - a;
        }
        gl_FragColor = vec4(C * uOn, (1.0 - Tr) * uOn);
      }`,
  });
  const volumen = new THREE.Mesh(new THREE.BoxGeometry(2 * OX, 2 * OY, 2 * OZ), matVol);
  volumen.renderOrder = 1; volumen.frustumCulled = false; interior.add(volumen);
  volumen.onBeforeRender = () => { uVol.uMod.value.copy(volumen.matrixWorld); uVol.uInvM.value.copy(volumen.matrixWorld).invert(); };

  // ================================================================== luces de estado (pequeñas, verdes y ámbar) y la boca del láser
  {
    const L = lote(), A = lote(), led = new THREE.SphereGeometry(0.0055, 10, 6);
    for (const [x, y] of [[CX / 2 - 0.022, -CY / 2 + 0.07], [CX / 2 - 0.022, -CY / 2 + 0.09]]) L.add(led, [x, y, CZ / 2 + 0.004]);
    A.add(led, [CX / 2 - 0.022, -CY / 2 + 0.11, CZ / 2 + 0.004]);
    for (const [x, y] of [[-0.55, -0.92], [0.55, 0.92]]) { L.add(led, [x, y, BZ0 + 0.03]); A.add(led, [x + 0.025, y, BZ0 + 0.03]); }
    L.add(led, [-0.36 + 0.09, BY / 2 + 0.04, BZ0 - 0.3]);
    grupo.add(L.malla(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.0, 0.45).multiplyScalar(5), toneMapped: false }), false, false));
    grupo.add(A.malla(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.55, 0.12).multiplyScalar(5), toneMapped: false }), false, false));
  }

  // ================================================================== set(estado) y anclas
  const _m = new THREE.Matrix4();
  // matriz de un objeto en coordenadas del grupo (sin depender de dónde haya puesto el director el grupo)
  const relGrupo = (o, m) => { m.identity(); for (let q = o; q && q !== grupo; q = q.parent) { q.updateMatrix(); m.premultiply(q.matrix); } return m; };
  const posGrupo = (o, local, dst) => dst.copy(local).applyMatrix4(relGrupo(o, _m));
  for (const k of ['alaIzq', 'alaDer', 'puntaAlaIzq', 'puntaAlaDer', 'radIzq', 'radDer']) anclas[k] = V(0, 0, 0);
  const _a = V(0, 0, 0), _b = V(0, 0, 0), CERO = V(0, 0, 0), PUNTA = V(PW / 2, 0, 0), MEDIO = V(0, RYH, RZC);
  const DEF = { alas: 1, alasAz: -14, alasEl: 9, brillo: 1, radiadores: 1, radGiro: 0, liquido: 1, flujo: 0, luzTubos: 1, cristal: 0, calor: 0.5, chipsLuz: 0, rojoRad: -1, ondas: 0, tOndas: 0, polvo: 0, tPolvo: 0, laser: 0 };
  const RAD = PI / 180;
  function set(e = {}) {
    const s = {};
    for (const k in DEF) { const v = e[k]; s[k] = typeof v === 'number' && Number.isFinite(v) ? v : DEF[k]; }
    const rad = cl(s.radiadores), cal = cl(s.calor), cr = cl(s.cristal);
    ponAlas(cl(s.alas), cl(s.alasAz, -40, 40) * RAD, cl(s.alasEl, -40, 40) * RAD); ponRadiadores(rad, cl(s.radGiro, -30, 30));
    U.brillo.value = Math.max(0, s.brillo);
    // líquido y radiadores al rojo (por defecto, rojoRad acompaña a las ondas)
    U.liq.value = cl(s.liquido); U.flujo.value = s.flujo; U.luzTubo.value = Math.max(0, s.luzTubos);
    U.rojo.value = cl(s.rojoRad >= 0 ? s.rojoRad : 0.75 * s.ondas);
    // calor: temperaturas de la caja y de los chips
    tCaja.value = 0.22 + 0.48 * cal; tChip.value = 0.5 + 0.48 * cal; tHbm.value = 0.44 + 0.42 * cal; tPcb.value = 0.36 + 0.4 * cal; tCpu.value = 0.45 + 0.42 * cal;
    U.chLuz.value = cl(s.chipsLuz);
    // cristal: la manta se borra de arriba abajo
    U.frente.value = cr <= 0 ? 9 : cr >= 1 ? -9 : 0.62 - 1.3 * eio(cr);
    for (const m of mantasCaja) { m.visible = cr < 1; m.castShadow = cr < 0.5; }
    vidrioCaja.visible = interior.visible = cr > 0;
    uVol.uCal.value = cal; uVol.uOn.value = cr > 0 ? sm(cr, 0, 0.5) : 0;
    // ondas (solo con los radiadores abiertos) y polvo de oro
    const kO = cl(s.ondas) * sm(rad, 0.88, 1.0);
    uOnd.uT.value = s.tOndas; uOnd.uK.value = kO;
    for (const R of RADS) R.ondas.visible = kO > 0.002;
    const kP = cl(s.polvo);
    polvo.visible = kP > 0.002; uPol.uK.value = kP; uPol.uT.value = s.tPolvo;
    if (polvo.visible) CARAS.forEach((c, i) => relGrupo(c, uPol.uPan.value[i]));
    mLente.emissiveIntensity = 5 * cl(s.laser);
    // anclas que se mueven con las alas y los radiadores
    ALAS.forEach((A, i) => {
      const n = i ? 'Der' : 'Izq';
      anclas['ala' + n].copy(posGrupo(A.caras[2], CERO, _a)).add(posGrupo(A.caras[3], CERO, _b)).multiplyScalar(0.5);
      posGrupo(A.caras[NP - 1], PUNTA, anclas['puntaAla' + n]);
    });
    posGrupo(radA.cuerpo, MEDIO, anclas.radDer); posGrupo(radB.cuerpo, MEDIO, anclas.radIzq);
  }
  anclas.radArriba = anclas.radDer; anclas.radAbajo = anclas.radIzq;
  set({});
  return { grupo, set, anclas };
}
