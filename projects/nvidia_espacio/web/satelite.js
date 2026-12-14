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
// set(estado): números; lo que falta toma su valor por defecto; el mismo estado da la misma imagen (sin relojes; azar con semilla).
//   alas        0–1 (1)   alas solares. 0 = plegadas contra el cuerpo; 0–0,35 el yugo sale y el paquete se abre del cuerpo; 0,3–0,96 los
//                         paneles se abren uno tras otro en acordeón; 1 = planas, mirando al Sol
//   radiadores  0–1 (1)   radiadores. 0 = plegados (dos tramos) contra el costado; 0–0,6 el tramo de la raíz sube como un ala
//                         (gira 180°); 0,35–1 se abre el segundo tramo; 1 = rectos a lo largo de ±y
//   radGiro     grados (0) los radiadores giran sobre su eje largo (0 = de canto al Sol; 10–20 = cogen algo de luz, más bonitos)
//   liquido     0–1 (1)   hasta dónde ha llegado el líquido caliente: 0–0,1 tubos de dentro de la caja; 0,1–0,3 tubos de la caja a la raíz
//                         de cada radiador; 0,3–0,84 el serpentín del radiador (de la raíz a la punta); 0,84–0,9 el regreso por el borde;
//                         0,9–1 el regreso a la caja. Se ve como un brillo naranja en los tubos (vista normal) y con su temperatura (térmica)
//   flujo       s (0)     tiempo de los pulsos que corren por los tubos en el sentido del líquido
//   luzTubos    0–2 (1)   intensidad del brillo naranja de los tubos en la vista normal (0 = cobre sin brillo aunque haya líquido)
//   cristal     0–1 (0)   la manta de oro de la caja se borra de arriba abajo (con un borde de luz) y queda de cristal: se ven las 6 hojas
//                         con los 72 chips (silicio + 8 memorias HBM cada uno), las 36 CPU con su placa fría y los colectores de cobre
//   calor       0–1 (0,5) temperatura de los chips y de la caja (vista térmica): 0 = fríos (morado), 0,5 = rojo-naranja, 1 = blanco; el
//                         volumen de calor crece desde los chips y por encima de ≈ 0,6 llena la caja de naranja
//   chipsLuz    0–1 (0)   los chips se encienden también en la vista normal (brillo con el color de su temperatura)
//   rojoRad     0–1 (0)   los radiadores brillan en rojo en la vista normal (el color térmico de su temperatura, solo lo caliente)
//   ondas       0–1 (0)   ondas infrarrojas: frentes con la forma del radiador que salen de sus dos caras, crecen y se apagan al alejarse
//   tOndas      s (0)     tiempo de las ondas (una nueva cada 0,72 s por cara; cada una vive 3,6 s y se aleja ≈ 3,4 m)
//   polvo       0–1 (0)   polvo de oro: chispas que llegan desde el Sol (+z) y se absorben en las células (más en lo que mira al Sol)
//   tPolvo      s (0)     tiempo del polvo (cada chispa tarda ≈ 2–3 s en llegar)
//   laser       0–1 (0)   la boca del terminal láser se enciende (verde)
// Vista térmica: el director pone TM.U.term = 1 y TM.U.plano (todo lo de esta pieza está termizado). Temperaturas: chips 0,5–1 (calor),
// caja 0,22–0,7 (calor), líquido 0,92 → 0,62 (se enfría por el radiador), radiadores según el líquido (raíz caliente, punta más fría),
// células 0,42, cuerpo y mantas 0,13–0,2.
// anclas (Vector3 en coordenadas del grupo; las que se mueven se actualizan en set()): caja, chips, cpu, alaIzq, alaDer, radIzq, radDer,
//   radArriba (= radDer), radAbajo (= radIzq), tubo, tuboAbajo, laser, antena, bus, puntaAlaIzq, puntaAlaDer.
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
        const gs = L.map(g => { const h = g.index ? g : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return h; });
        return M(mergeGeometries(gs, false), mat, cs, rs);
      },
    };
    return o;
  }
  // manta (MLI) abombada: w × h en el plano xy (normal +z), abombado b en el centro, uv en metros / esc
  function manta(w, h, b, nx = 12, ny = 12, esc = 0.42) {
    const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = 2 * x / w, v = 2 * y / h;
      p.setZ(i, b * (1 - u ** 4) * (1 - v ** 4)); uv.setXY(i, x / esc + 0.37 * w, y / esc + 0.21 * h);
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
    liq: { value: 1 }, flujo: { value: 0 }, luzTubo: { value: 1 }, rojo: { value: 0 }, chLuz: { value: 0 }, frente: { value: 9 },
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
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + (o.declV || '') + '\nvarying vec3 vSat;')
        .replace('vTempL = tl;', `${o.codigoV || ''}\n vTempL = tl + (${o.extra || '0.0'}); vSat = vec3(${o.vSat || '0.0, 0.0, 0.0'});`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + (o.declF || '') + '\nvarying vec3 vSat;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (o.inicio || ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.emis || ''));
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

  const mMarco = term(MT.aluNegro.clone(), tCaja);
  const mOroCaja = termX(MT.oro.clone(), tCaja, 'oroCaja', BORRA);
  const mCintaCaja = termX(MT.mliPlata.clone(), tCaja, 'cintaCaja', BORRA);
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
  const mPlata = term(MT.mliPlata.clone(), 0.13), mOroBus = term(MT.oro.clone(), 0.15);
  mOroBus.normalMap = MT.normalArrugas(19, 1);
  const mOscuro = term(MT.aceroOscuro.clone(), 0.2), mCable = term(MT.cable.clone(), 0.26), mBlanco = term(MT.blanco.clone(), 0.2);
  const tp = texPanel();
  const mCelulas = term(Object.assign(MT.celulas.clone(), { map: tp.map, roughnessMap: tp.rough }), 0.42);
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
  const HOJAS = [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2], FILAS = [-0.4125, -0.2475, -0.0825, 0.0825, 0.2475, 0.4125], ZG = 0.165;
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
        sus.push({ p: [x + 0.0035, y, zg], s: [0.003, 0.105, 0.115] });
        for (const dz of [-0.0145, 0.0145]) dies.push({ p: [x + 0.0058, y, zg + dz], s: [0.0016, 0.034, 0.025], a: to });
        for (const dy of [-0.031, 0.031]) for (const dz of [-0.0195, -0.0065, 0.0065, 0.0195]) hbm.push({ p: [x + 0.006, y + dy, zg + dz], s: [0.0022, 0.012, 0.0105] });
      }
      sus.push({ p: [x + 0.0035, y, 0], s: [0.003, 0.075, 0.075] });
      cpu.push({ p: [x + 0.011, y, 0], s: [1, 1, 1] });
    }));
    inst(caja1.clone(), mSustrato, sus);
    inst(caja1.clone(), mDie, dies, 'aTo');
    inst(caja1.clone(), mHbm, hbm);
    inst(rbox(0.012, 0.062, 0.062, 0.003), mCpu, cpu);
    // colectores de cobre: dos tubos verticales por hoja (delante y detrás) y cuatro colectores horizontales arriba y abajo
    const cil = new THREE.CylinderGeometry(0.008, 0.008, 1, 10, 24);
    inst(cil.clone(), mManifV, HOJAS.flatMap(x => [-0.27, 0.27].map(z => ({ p: [x + 0.014, 0, z], s: [1, 0.96, 1] }))));
    inst(cil.clone(), mManifH, [-1, 1].flatMap(sy => [-0.27, 0.27].map(z => ({ p: [0.014, sy * 0.492, z], r: [0, 0, PI / 2], s: [1.2, 0.44, 1.2] }))));
  }
  anclas.caja = V(0, 0, 0);
  anclas.chips = V(HOJAS[5] + 0.007, FILAS[3], ZG);
  anclas.cpu = V(HOJAS[5] + 0.017, FILAS[3], 0);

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
    for (const [z, ry] of [[BZ0 - 0.008, 0], [BZ1 + 0.008, PI]]) for (const s of [-1, 1]) pl.add(manta(wF + 0.01, hF / 2 + 0.004, 0.024, 12, 12), [0, s * hF / 4, z], [0, ry, 0]);
    for (const s of [-1, 1]) for (const k of [-1, 1]) or.add(manta(wF / 2 + 0.006, dF + 0.01, 0.022, 10, 10), [k * wF / 4, s * (BY / 2 - 0.008), BZC], [-s * PI / 2, 0, 0]);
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
  // @@CONTINUA@@
}
