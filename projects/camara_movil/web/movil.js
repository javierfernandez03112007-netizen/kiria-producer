// «Cámara del móvil»: EL MÓVIL (genérico, sin marca) con su cámara de verdad: lo que ve la cámara trasera se pinta en vivo en la pantalla
// (una cámara de three.js en la lente, que renderiza la escena a una textura), con la interfaz de una app de cámara genérica encima.
// Unidades: metros. Origen en el centro del móvil; pantalla hacia +z, cámaras traseras hacia −z, arriba +y.
// Hecho como un móvil de verdad (Javi, 3-12: «literalmente real, perfecto y profesional»): marco de titanio con el canto redondeado y bandas de
// antena, cristal delantero y trasero (esmerilado), isla de cristal brillante, lentes con anillo de acero pulido, tapa de zafiro, la lente de
// dentro con su tratamiento (reflejos de colores) y el tubo con sus escalones, flash con sus anillos de Fresnel, micrófono, botones y USB-C.
// Medidas de un móvil actual de 6,1": 71,5 × 147 × 8,2 mm. La isla queda arriba a la izquierda vista por detrás (x > 0 aquí).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PW = 0.0715, PH = 0.147, PT = 0.0078, PR = 0.0102, PB = 0.0011, GL = 0.00035;   // ancho, alto, grosor del marco, radio de esquina, canto, grosor de cada cristal
const ISLA = { x: 0.0182, y: 0.0555, w: 0.0305, r: 0.0078, d: 0.0011 };                  // isla de cámaras (centro, lado, radio de esquina, alto)
const ZB = -PT / 2 - GL, ZI = ZB - ISLA.d;                                                 // cara de la trasera y cara de la isla
const LENTES = [[ISLA.x + 0.0062, ISLA.y + 0.0062], [ISLA.x + 0.0062, ISLA.y - 0.0062]];  // gran angular (arriba) y tele (abajo)
export const MV = { W: PW, H: PH, T: PT + 2 * GL, R: PR, PREV: [0.21, 0.205 + 0.615], LENS: V(LENTES[0][0], LENTES[0][1], ZI - 0.0012), ISLA, LENTES, ZI };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g, draw }; return t; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// (los puntos a mano: con lineTo + absarc, el principio de cada arco caía a 1e-18 del final de la recta, three.js no los juntaba y el bisel de
// ExtrudeGeometry salía en cuña en las rectas: en los primeros planos de la isla se veía un escalón en el canto)
function rrShape(w, h, r, seg = 32) { const x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2, P = [];
  const esquina = (cx, cy, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; P.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  esquina(x1 - r, y0 + r, -Math.PI / 2); esquina(x1 - r, y1 - r, 0); esquina(x0 + r, y1 - r, Math.PI / 2); esquina(x0 + r, y0 + r, Math.PI);
  const Q = []; for (const p of P) if (!Q.length || Q[Q.length - 1].distanceTo(p) > 1e-7) Q.push(p);
  if (Q[0].distanceTo(Q[Q.length - 1]) < 1e-7) Q.pop();
  return new THREE.Shape(Q); }
// placa redondeada: w × h en el plano xy, grosor d centrado en z = 0, radio de esquina r, canto redondeado b (los grupos: 0 = caras, 1 = canto)
function placa(w, h, d, r, b, hueco = null) { const s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.0002, r - b)); if (hueco) s.holes.push(new THREE.Path(rrShape(...hueco).getPoints(64).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.00002, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 6, curveSegments: 40 }); g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return g; }
// UV planas (x, y) → (u, v) para una placa o forma de w × h centrada
function uvPlanas(geo, w, h) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }

// interfaz de la app de cámara (genérica): barra arriba, modos, botón de disparo, miniatura de la última foto y botón de girar
function uiDraw(g, w, h, st = {}) {
  g.clearRect(0, 0, w, h);
  const top = h * (1 - MV.PREV[1]), bot = h * (1 - MV.PREV[0]);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, top); g.fillRect(0, bot, w, h - bot);
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = `600 ${h * 0.018}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  // barra de arriba: flash (rayo) y formato
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = w * 0.006; g.beginPath(); const fx = w * 0.12, fy = top * 0.55; g.moveTo(fx + 10, fy - 30); g.lineTo(fx - 8, fy + 4); g.lineTo(fx + 6, fy + 4); g.lineTo(fx - 10, fy + 30); g.stroke();
  g.fillText('4:3', w * 0.88, top * 0.55);
  // zoom: 0,5 · 1× · 2 sobre la vista
  const zy = bot - h * 0.035; [['0,5', -1], ['1×', 0], ['2', 1]].forEach(([s, k]) => { g.fillStyle = k === 0 ? 'rgba(20,20,20,0.7)' : 'rgba(20,20,20,0.45)'; g.beginPath(); g.arc(w / 2 + k * w * 0.12, zy, w * 0.045, 0, 7); g.fill(); g.fillStyle = k === 0 ? '#ffd54a' : '#fff'; g.font = `700 ${h * 0.014}px Inter, Arial`; g.fillText(s, w / 2 + k * w * 0.12, zy); });
  // modos
  g.font = `600 ${h * 0.016}px Inter, Arial`; [['VÍDEO', -1], ['FOTO', 0], ['RETRATO', 1]].forEach(([s, k]) => { g.fillStyle = k === 0 ? '#ffd54a' : 'rgba(255,255,255,0.8)'; g.fillText(s, w / 2 + k * w * 0.27, bot + h * 0.035); });
  // botón de disparo (st.press: 0–1, se hunde y oscurece), miniatura y girar
  const by = bot + h * 0.105, R0 = w * 0.105, p = st.press || 0;
  g.strokeStyle = '#fff'; g.lineWidth = w * 0.012; g.beginPath(); g.arc(w / 2, by, R0, 0, 7); g.stroke();
  g.fillStyle = `rgb(${255 - 70 * p},${255 - 70 * p},${255 - 70 * p})`; g.beginPath(); g.arc(w / 2, by, R0 * (0.84 - 0.08 * p), 0, 7); g.fill();
  if (st.thumb) { g.save(); rr(g, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13, w * 0.02); g.clip(); g.drawImage(st.thumb, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13); g.restore(); }
  else { g.fillStyle = 'rgba(60,60,60,0.9)'; rr(g, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13, w * 0.02); g.fill(); }
  g.fillStyle = 'rgba(60,60,60,0.9)'; g.beginPath(); g.arc(w * 0.815, by, w * 0.065, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = w * 0.007; g.beginPath(); g.arc(w * 0.815, by, w * 0.03, 0.4, 5.6); g.stroke();
}

// el fondo de la lente (lo que se ve a través de la tapa): el tubo negro con sus escalones y los cantos de las lentes de dentro
function lenteFondoTex() { return canvasTex(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#000'; g.fillRect(0, 0, w, w);
  const pasos = [[1.0, '#0c0c0e'], [0.9, '#08080a'], [0.8, '#0e0f12'], [0.68, '#060607'], [0.56, '#0a0b0d'], [0.44, '#030304']];
  for (const [r, col] of pasos) { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, 7); g.fill();
    const gr = g.createRadialGradient(c, c, r * c - 5, c, c, r * c); gr.addColorStop(0, 'rgba(150,150,160,0)'); gr.addColorStop(0.7, 'rgba(150,150,160,0.22)'); gr.addColorStop(1, 'rgba(150,150,160,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, r * c, 0, 7); g.fill(); }
  g.fillStyle = '#000'; g.beginPath(); g.arc(c, c, 0.3 * c, 0, 7); g.fill(); }); }
// flash: hundido en un aro oscuro; difusor esmerilado amarillo pálido con anillos de Fresnel suaves y el centro algo más cálido
function flashTex() { return canvasTex(256, 256, (g, w) => { const c = w / 2; g.fillStyle = '#26272a'; g.fillRect(0, 0, w, w);
  const N = 8; for (let i = 0; i < N; i++) { const r = c * 0.84 * (1 - i / N); g.fillStyle = i % 2 ? '#e6dec8' : '#d6cdb4'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); }
  const gr = g.createRadialGradient(c, c, 0, c, c, c * 0.5); gr.addColorStop(0, 'rgba(255,236,180,0.55)'); gr.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.84, 0, 7); g.fill(); }); }

export function makeMovil(renderer, o = {}) {
  const G = new THREE.Group();
  const tono = o.tono ?? 0x2c3544, tonoMarco = o.marco ?? 0x4f5866;   // titanio azul oscuro (cambiable)
  const M = {
    marco: new THREE.MeshPhysicalMaterial({ color: tonoMarco, metalness: 1, roughness: 0.28, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    banda: new THREE.MeshStandardMaterial({ color: 0x6c6862, metalness: 0.1, roughness: 0.55 }),
    trasera: new THREE.MeshPhysicalMaterial({ color: tono, metalness: 0, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.55 }),
    isla: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(tono).multiplyScalar(0.82), metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
    acero: new THREE.MeshPhysicalMaterial({ color: 0xc8c3ba, metalness: 1, roughness: 0.12 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x070708, metalness: 0.2, roughness: 0.45 }),
    hueco: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    cristal: new THREE.MeshPhysicalMaterial({ color: 0x030304, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    lente: new THREE.MeshPhysicalMaterial({ color: 0x040507, metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [280, 620], envMapIntensity: 1.4 }),
    fondo: new THREE.MeshStandardMaterial({ map: lenteFondoTex(), roughness: 0.6, metalness: 0 }),
    tapa: new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.0, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    flash: new THREE.MeshStandardMaterial({ map: flashTex(), roughness: 0.38, metalness: 0 }),
  };
  // ---- el marco: un anillo con el canto redondeado (por dentro, el hueco donde van los cristales)
  const marco = new THREE.Mesh(placa(PW, PH, PT, PR, PB, [PW - 0.003, PH - 0.003, PR - 0.0015]), M.marco); G.add(marco);
  // bandas de antena (líneas finas en el marco: dos arriba, dos abajo)
  // (a ras del marco: asoman 0,02 mm)
  for (const [x, y] of [[1, 0.052], [-1, 0.052], [1, -0.058], [-1, -0.058]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0014, PT * 0.62), M.banda); b.position.set(x * (PW / 2 - 0.00038), y, 0); G.add(b); }
  for (const [x, y] of [[0.021, 1], [-0.021, -1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0008, PT * 0.62), M.banda); b.position.set(x, y * (PH / 2 - 0.00038), 0); G.add(b); }
  // botones (encendido a la derecha de la pantalla, volumen a la izquierda) y USB-C con las rejillas del altavoz abajo
  const boton = (x, y, l) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0012, l, 6, 16), M.marco); b.scale.set(0.55, 1, 1.15); b.position.set(x, y, 0); G.add(b); };
  boton(PW / 2 + 0.0001, 0.026, 0.017); boton(-PW / 2 - 0.0001, 0.036, 0.009); boton(-PW / 2 - 0.0001, 0.019, 0.011); boton(-PW / 2 - 0.0001, 0.004, 0.011);
  // (agujeros pintados sobre el canto de abajo, mirando hacia −y)
  { const u = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(0.0088, 0.0026, 0.00125), 12).rotateX(Math.PI / 2), M.hueco); u.position.set(0, -PH / 2 - 0.00003, 0); G.add(u);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.00042, 12).rotateX(Math.PI / 2), M.hueco); h.position.set(s * (0.0098 + i * 0.0021), -PH / 2 - 0.00003, 0); G.add(h); } }
  // ---- cristal delantero (negro brillante) y trasero (esmerilado), metidos en el marco
  const FW = PW - 2 * PB + 0.0006, FH = PH - 2 * PB + 0.0006, FR = PR - PB + 0.0003;
  const frente = new THREE.Mesh(placa(FW, FH, GL * 2, FR, 0.00025), M.cristal); frente.position.z = PT / 2; G.add(frente);
  const trasera = new THREE.Mesh(placa(FW, FH, GL * 2, FR, 0.00025), M.trasera); trasera.position.z = -PT / 2; G.add(trasera);
  const relleno = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.004, PH - 0.004, PT - 0.0004), M.negro); G.add(relleno);   // (el interior: que no se vea a través)
  // ---- la pantalla encendida: vista en directo + interfaz, con las esquinas redondeadas
  const rt = new THREE.WebGLRenderTarget(480, 640, { type: THREE.HalfFloatType });   // lineal (sin recortar): el tono se aplica al pintar la pantalla
  const ui = canvasTex(540, 1170, (g, w, h) => uiDraw(g, w, h));
  const screenMat = new THREE.ShaderMaterial({
    uniforms: { view: { value: rt.texture }, ui: { value: ui }, gain: { value: 1.0 }, prev: { value: new THREE.Vector2(...MV.PREV) }, on: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D view, ui; uniform float gain, on; uniform vec2 prev; varying vec2 vUv;
      void main(){ vec3 c = vec3(0.0); if (vUv.y > prev.x && vUv.y < prev.y) c = texture2D(view, vec2(vUv.x, (vUv.y - prev.x) / (prev.y - prev.x))).rgb * gain;
        vec4 u = texture2D(ui, vUv); c = mix(c, u.rgb, u.a); gl_FragColor = vec4(c * on, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, toneMapped: true });
  const SW = FW - 0.0026, SH = FH - 0.0026, SR = FR - 0.0013, ZF = PT / 2 + GL;
  const screen = new THREE.Mesh(uvPlanas(new THREE.ShapeGeometry(rrShape(SW, SH, SR), 24), SW, SH), screenMat); screen.position.z = ZF + 0.00002; G.add(screen);
  // la cámara de delante (agujero en la pantalla)
  const frontal = new THREE.Mesh(new THREE.CircleGeometry(0.0017, 32), M.hueco); frontal.position.set(0, SH / 2 - 0.0058, ZF + 0.00004); G.add(frontal);
  // el cristal de delante: solo sus reflejos (negro sumado: el cielo se refleja encima de la pantalla, como en uno de verdad)
  const reflejo = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(FW - 0.0004, FH - 0.0004, FR - 0.0002), 24), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55 }));
  reflejo.position.z = ZF + 0.00007; reflejo.renderOrder = 3; G.add(reflejo);
  // ---- la isla de cámaras: cristal brillante del color de la trasera, con el canto redondeado
  const isla = new THREE.Group(); isla.position.set(ISLA.x, ISLA.y, 0); G.add(isla);
  const plat = new THREE.Mesh(placa(ISLA.w, ISLA.w, ISLA.d + 0.0002, ISLA.r, 0.00045), M.isla); plat.position.z = ZB - ISLA.d / 2 + 0.0001; isla.add(plat);
  // lentes: anillo de acero pulido (perfil girado), aro negro, fondo del tubo, la lente con tratamiento y la tapa de zafiro encima
  const perfil = [[0.0061, 0], [0.0061, 0.0008], [0.00605, 0.00112], [0.0059, 0.00128], [0.00565, 0.00138], [0.0053, 0.00142], [0.00505, 0.00138], [0.0049, 0.00126], [0.00485, 0.0009], [0.0048, 0.0006]].map(([r, h]) => new THREE.Vector2(r, h));
  const anilloGeo = new THREE.LatheGeometry(perfil, 96).rotateX(-Math.PI / 2);   // (eje +y → −z: hacia fuera de la trasera)
  for (const [x, y] of LENTES) {
    const L = new THREE.Group(); L.position.set(x, y, ZI); G.add(L);
    L.add(new THREE.Mesh(anilloGeo, M.acero));
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.0039, 0.00482, 64), M.negro); aro.rotation.y = Math.PI; aro.position.z = -0.0006; L.add(aro);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.0039, 64), M.fondo); fondo.rotation.y = Math.PI; fondo.position.z = -0.0003; L.add(fondo);
    // casquete de la lente de delante (r ≈ 2,9 mm, 0,63 mm de alto): la base justo encima del fondo, la punta por debajo de la tapa
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 64, 16, 0, Math.PI * 2, 0, 0.42).rotateX(-Math.PI / 2), M.lente);
    cupula.position.z = -0.00035 + 0.0072 * Math.cos(0.42); L.add(cupula);
    const tapa = new THREE.Mesh(new THREE.CircleGeometry(0.00485, 64), M.tapa); tapa.rotation.y = Math.PI; tapa.position.z = -0.00112; tapa.renderOrder = 4; L.add(tapa);
  }
  // flash, micrófono y sensor de luz (en la columna de dentro de la isla)
  const fx = ISLA.x - 0.0076;
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.0025, 48), M.flash); flash.rotation.y = Math.PI; flash.position.set(fx, ISLA.y + 0.0068, ZI - 0.00004); G.add(flash);
  const mic = new THREE.Mesh(new THREE.CircleGeometry(0.00035, 20), M.hueco); mic.rotation.y = Math.PI; mic.position.set(fx, ISLA.y - 0.0005, ZI - 0.00004); G.add(mic);
  const luz = new THREE.Mesh(new THREE.CircleGeometry(0.0013, 32), M.cristal); luz.rotation.y = Math.PI; luz.position.set(fx, ISLA.y - 0.0072, ZI - 0.00004); G.add(luz);
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
  marco.receiveShadow = trasera.receiveShadow = true;
  // la cámara que hace las fotos: en la lente principal, mirando hacia −z, foto vertical 3:4 (gran angular de ≈ 26 mm: 69° en vertical)
  const cam = new THREE.PerspectiveCamera(66, 3 / 4, 0.05, 600); cam.position.copy(MV.LENS); G.add(cam);   // (una cámara de three.js ya mira hacia −z)
  // dibuja la vista en directo (llamar antes de renderizar el fotograma)
  const live = (scene, ocultar = []) => { const old = renderer.getRenderTarget(); G.visible = false; const vis = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; });
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); G.visible = true; ocultar.forEach((o, i) => { o.visible = vis[i]; }); };
  const setUI = (st) => { const U = ui.userData; uiDraw(U.g, U.c.width, U.c.height, st); ui.needsUpdate = true; };
  return { G, screen, screenMat, cam, rt, ui, live, setUI, body: marco, M };
}
