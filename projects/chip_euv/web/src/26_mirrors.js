// ---------------------------------------------------------------- «Así funciona: el chip»: LOS ESPEJOS Y ALEMANIA (frase 5, 23,6–30,2 s)
// «Su luz rebota en espejos tan lisos que, del tamaño de Alemania, su mayor bulto sería de una décima de milímetro» (ZEISS: si un espejo EUV
// tuviera el tamaño de Alemania, su mayor irregularidad sería de unos 0,1 mm).
// En su propio sitio (MIR.O = (0, −200, 0)): la óptica por dentro, recreada sin marcas. Una cámara de vacío oscura (media virola con nervios) y
// dentro una torre con seis espejos multicapa (molibdeno y silicio: dorado oscuro con tornasol violeta) en módulos de metal negro. La luz llega del
// plasma por arriba, se concentra en el foco intermedio (un punto brillante) y baja en zigzag de espejo en espejo hasta la oblea (beam).
// Luego el último espejo se aplana, se pone de frente y crece mientras la torre se apaga, hasta ser un espejo enorme con el contorno de
// Alemania (germany); en el centro del país una lupa enseña el bulto más grande: «0,1 mm» (bump).
const MIR = { O: new THREE.Vector3(0, -200, 0) };
// ---- el trazado (coordenadas locales del grupo, metros). El zigzag va en un plano vertical girado 40° hacia el fondo (d): los espejos impares a un
// lado (A: delante a la izquierda, se ven por detrás, con su módulo) y los pares al otro (B: detrás a la derecha, se ven de cara).
const MIR_L = (() => { const a = 0.7, d = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), hw = 0.46, ys = [1.36, 1.0, 0.64, 0.28, -0.08, -0.44, -0.8];
  const P = ys.map((y, i) => d.clone().multiplyScalar(i % 2 ? -hw : hw).setY(y));          // P0 = foco intermedio (lado B) · P1…P6 = espejos
  P.push(P[6].clone().add(new THREE.Vector3(-0.1, -0.52, 0.36)));                           // P7 = la oblea (abajo, hacia delante)
  const src = P[0].clone().add(P[0].clone().sub(P[1]).normalize().multiplyScalar(1.6));      // de dónde llega la luz del plasma (fuera de cuadro)
  const N = [null]; for (let i = 1; i <= 6; i++) N.push(P[i + 1].clone().sub(P[i]).normalize().sub(P[i].clone().sub(P[i - 1]).normalize()).normalize());   // normal = bisectriz
  return { d, P, N, path: [src, ...P], rad: [0.13, 0.005, 0.1, 0.085, 0.09, 0.075, 0.085, 0.09, 0.004], R: [0, 0.2, 0.17, 0.19, 0.16, 0.18, 0.2] }; })();
// Alemania sobre el espejo (disco de radio 1): lon/lat → plano (equirectangular a 51° N); alto del país = 1,6 (cabe con margen en el disco)
const mirLL = (lon, lat) => [(lon - 10.45) * Math.cos(51.15 * Math.PI / 180) / 7.79 * 1.6, (lat - 51.15) / 7.79 * 1.6];
// pose final del espejo gigante: centro, normal (hacia la cámara de «germany»), distancia de esa cámara, radio; dónde está el bulto (Hesse/Turingia)
const MIR_G = { C: new THREE.Vector3(0, 0.2, 0.5), N: new THREE.Vector3(-0.21, 0.05, 0.976).normalize(), D: 6.0, R: 0.95, at: mirLL(9.8, 51.45), ring: 0.27 };
// giro que pone +z en la normal n con «arriba» lo más vertical posible
function mirQuat(n) { const z = n.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); }
// encuadres propuestos (coordenadas del MUNDO): [px, py, pz, lx, ly, lz, fov]
const MIR_CAMS = (() => { const O = MIR.O, w = v => [+(v.x + O.x).toFixed(3), +(v.y + O.y).toFixed(3), +(v.z + O.z).toFixed(3)];
  const at = (tx, ty, tz, az, el, dist, fov = 34) => { const T = new THREE.Vector3(tx, ty, tz), D = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); return [...w(T.clone().addScaledVector(D, dist)), ...w(T), fov]; };
  const G = MIR_G, q = mirQuat(G.N), ex = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const B = G.C.clone().addScaledVector(ex, G.at[0] * G.R).addScaledVector(ey, (G.at[1] - 0.1) * G.R);
  const F = MIR_L.P[0];
  return { focus: [...w(F.clone().add(new THREE.Vector3(-0.35, -0.05, 1.1))), ...w(F), 34], start: at(0.0, 1.02, 0.0, -0.24, 0.1, 2.85), follow: at(0, 0.45, 0, -0.26, 0.07, 3.3), full: at(0, 0.05, 0, -0.24, 0.06, 4.9),
    germany: [...w(G.C.clone().addScaledVector(G.N, G.D).addScaledVector(ex, 0.5).addScaledVector(ey, 0.45)), ...w(G.C), 34], bump: [...w(B.clone().addScaledVector(G.N, 2.9).addScaledVector(ex, 0.12).addScaledVector(ey, 0.1)), ...w(B), 34] }; })();

// ---- sombreadores (con la profundidad logarítmica del motor)
const MIR_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP;
void main(){ vU = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`;
// el haz: cono de luz que se ve como un volumen (denso en el eje, transparente en los bordes); len = parte dibujada (0–1)
const MIR_BEAM_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float len, k, pw, time, segL, seed;
varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float d = (len - vU.y) * segL; if (d < 0.0) discard;
  float f = abs(dot(normalize(vN), normalize(vV))), a = pow(f, pw) * k;
  a *= smoothstep(0.0, 0.08, d) * (0.9 + 0.1 * sin(vU.y * segL * 26.0 - time * 16.0 + seed));
  gl_FragColor = vec4(col * a, 1.0); }`;
// el contorno de Alemania: núcleo fino (cinta estrecha); se dibuja con dos «plumas» que salen del norte (draw 0–1)
const MIR_LINE_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aS; attribute float aD; varying float vS; varying float vD;
void main(){ vS = aS; vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#include <logdepthbuf_vertex>
}`;
const MIR_LINE_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 core; uniform float draw, k; varying float vS; varying float vD;
void main(){
#include <logdepthbuf_fragment>
  if (vD > draw) discard;
  float s = abs(vS), c = exp(-s * s * 2.2), head = exp(-pow((draw - vD) * 45.0, 2.0)) * step(draw, 0.999);
  gl_FragColor = vec4(core * c * k * (1.0 + 3.0 * head), 1.0); }`;
// el halo del contorno: una cadena de manchas suaves (instancias) a lo largo del camino; no se puede «doblar» como una cinta ancha
const MIR_BLOB_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 iP; attribute float iD; uniform float size; varying vec2 vQ; varying float vD;
void main(){ vQ = position.xy * 2.0; vD = iD; gl_Position = projectionMatrix * modelViewMatrix * vec4(iP + position.xy * size, 0.0, 1.0);
#include <logdepthbuf_vertex>
}`;
const MIR_BLOB_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 glow; uniform float draw, k; varying vec2 vQ; varying float vD;
void main(){
#include <logdepthbuf_fragment>
  if (vD > draw) discard;
  float head = exp(-pow((draw - vD) * 45.0, 2.0)) * step(draw, 0.999);
  gl_FragColor = vec4(glow * exp(-dot(vQ, vQ) * 5.0) * k * (1.0 + 2.0 * head), 1.0); }`;
// el aro de la lupa (neón) y el cristal con lo que se ve aumentado (una escena pequeña aparte, en su propia textura)
const MIR_RING_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float d = length(vP.xy) - 1.0, c = exp(-d * d * 5200.0), g = exp(-d * d * 150.0);
  gl_FragColor = vec4(col * (c + g * 0.22) * k, 1.0); }`;
const MIR_LENS_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D tI; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  vec2 p = vP.xy; float r = length(p); if (r > 1.0) discard;
  vec2 q = p * (0.9 + 0.1 * r * r);
  vec3 c = texture2D(tI, q * 0.5 + 0.5).rgb * (1.0 - 0.5 * smoothstep(0.6, 1.0, r));
  float arc = smoothstep(0.04, 0.0, abs(r - 0.9)) * smoothstep(0.35, 0.95, dot(p / max(r, 1e-4), vec2(-0.6, 0.8)));
  c += vec3(0.55, 0.5, 0.9) * arc * 0.3;
  gl_FragColor = vec4(c, k * smoothstep(1.0, 0.975, r)); }`;
// fondo del espejo gigante: negro con un resplandor violeta muy suave detrás (tapa el fondo general en este tramo)
const MIR_BACK_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float r = length(vP.xy); vec3 c = vec3(0.0025, 0.002, 0.005) + col * exp(-r * r * 40.0);
  gl_FragColor = vec4(c, k); }`;
// los espejos muy pulidos (rugosidad 0,03) dan picos especulares de ~10⁶ con el foco principal: en la imagen de medio flotante eso es infinito
// (un píxel negro en vez de un brillo) y en la captura cúbica el desenfoque lo convierte en NaN por todo el entorno → se recorta la salida
const mirClampOBC = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.rgb = min(gl_FragColor.rgb, vec3(400.0));'); };
function mirShader(fs, uniforms, o = {}) { return new THREE.ShaderMaterial({ vertexShader: o.vs || MIR_VS, fragmentShader: fs, uniforms, transparent: true, depthWrite: false, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: o.side ?? THREE.DoubleSide }); }

// ---- reflejos de los espejos pulidos: una sala oscura con un cielo en degradado (resplandor violeta en el horizonte) y tiras de luz alrededor,
// para que una cara mire hacia donde mire siempre refleje algo (con darkEnv casi todo era negro y las caras se veían como agujeros)
function mirEnvMap(seed = 11, k = 1) { const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; void main(){ float e = vD.y; vec3 c = vec3(0.006, 0.004, 0.014) + vec3(0.09, 0.045, 0.2) * exp(-abs(e + 0.04) * 6.0) + vec3(0.015, 0.03, 0.07) * smoothstep(0.35, 1.0, e); gl_FragColor = vec4(c * ${k.toFixed(3)}, 1.0); }` }));
  sky.renderOrder = -1; sc.add(sky);
  const R = rng(seed), cols = ['#c4b0ff', '#6f8dff', '#ffd2a8', '#ffffff', '#8a63ff', '#9fd8ff'];
  for (let i = 0; i < 18; i++) { const az = i / 18 * Math.PI * 2 + R() * 0.25, el = (R() - 0.4) * 1.2, w = 0.6 + R() * 3.2, h = 0.08 + R() * 0.25, vert = R() < 0.3;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(vert ? h : w, vert ? w : h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar((0.7 + R() * 2.2) * k), side: THREE.DoubleSide }));
    m.position.set(Math.sin(az) * Math.cos(el) * 8, Math.sin(el) * 8, Math.cos(az) * Math.cos(el) * 8); m.lookAt(0, 0, 0); sc.add(m); }
  return PMREM.fromScene(sc, 0.012).texture; }

// el espejo protagonista (el 6, el que crece) refleja un estudio suave: cielo oscuro y unas pocas manchas de luz grandes y difusas alrededor de la
// dirección de la cámara de «germany» (así el espejo gigante se ve pulido, con degradados, sin rectángulos duros encima)
function mirSoftEnv() { const sc = new THREE.Scene(), G = MIR_G, q = mirQuat(G.N), ex = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(q), tex = mirGlowTex(1.0);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float e = vD.y; vec3 c = vec3(0.008, 0.006, 0.018) + vec3(0.05, 0.025, 0.11) * exp(-abs(e + 0.04) * 3.0); gl_FragColor = vec4(c, 1.0); }' }));
  sky.renderOrder = -1; sc.add(sky);
  const blob = (th, ph, s, col) => { const d = G.N.clone().multiplyScalar(Math.cos(th)).addScaledVector(ex, Math.sin(th) * Math.cos(ph)).addScaledVector(ey, Math.sin(th) * Math.sin(ph));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(...col), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(d.multiplyScalar(8)); m.lookAt(0, 0, 0); sc.add(m); };
  blob(0.3, 2.55, 6.5, [0.26, 0.25, 0.34]); blob(0.34, 2.4, 7.5, [0.14, 0.08, 0.36]); blob(0.4, -0.55, 6, [0.06, 0.1, 0.32]);      // arriba a la izquierda, un brillo plateado
  blob(0.55, 1.15, 3.2, [0.3, 0.2, 0.12]); blob(0.12, -2.3, 4.5, [0.08, 0.05, 0.2]);                                           // un toque dorado arriba a la derecha
  blob(0.62, -2.5, 5, [0.24, 0.12, 0.52]); blob(0.8, -1.2, 4, [0.3, 0.29, 0.42]); blob(0.95, -2.0, 6, [0.08, 0.05, 0.2]);       // (lo que refleja mientras gira y crece: nunca se queda negro)
  { const d = G.N.clone().multiplyScalar(Math.cos(0.3)).addScaledVector(ex, Math.sin(0.3) * Math.cos(2.35)).addScaledVector(ey, Math.sin(0.3) * Math.sin(2.35));     // una tira de luz larga y fina: el «brillo de espejo»
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.68, 1.0), side: THREE.DoubleSide })); m.position.copy(d.multiplyScalar(8)); m.lookAt(0, 0, 0); m.rotateZ(-0.75); sc.add(m); }
  return PMREM.fromScene(sc, 0.04).texture; }

// ---- piezas
// cara del espejo: disco unidad (cara hacia +z) un poco cóncavo, con un «morph» que lo deja plano (para cuando crece)
function mirDiscGeo(nr = 20, nt = 128, sag = 0.03) { const pos = [], nor = [], uv = [], fp = [], fn = [], idx = [];
  for (let j = 0; j <= nr; j++) { const r = j / nr; for (let k = 0; k <= nt; k++) { const a = k / nt * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, nx = -2 * sag * x, ny = -2 * sag * y, l = Math.hypot(nx, ny, 1);
    pos.push(x, y, sag * (r * r - 1)); nor.push(nx / l, ny / l, 1 / l); uv.push(0.5 + x / 2, 0.5 + y / 2); fp.push(x, y, 0); fn.push(0, 0, 1); } }
  for (let j = 0; j < nr; j++) for (let k = 0; k < nt; k++) { const a = j * (nt + 1) + k, b = a + nt + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(fp, 3)]; g.morphAttributes.normal = [new THREE.Float32BufferAttribute(fn, 3)]; return g; }
// pieza de revolución alrededor de z (perfil [r, z] recorrido de modo que la cara de fuera quede a la derecha)
const mirLathe = (pr, n = 96) => new THREE.LatheGeometry(pr.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2);
// junta las piezas fijas por material en pocas mallas (cientos de tornillos y barras → pocas llamadas de dibujo)
function mirMerge(src, dst) { const A = new Map(); src.updateMatrixWorld(true); dst.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(dst.matrixWorld).invert();
  src.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; if (!A.has(o.material)) A.set(o.material, []); A.get(o.material).push(g); });
  for (const [m, gs] of A) { const me = new THREE.Mesh(mergeGeometries(gs), m); me.castShadow = me.receiveShadow = true; dst.add(me); } }
// viga entre dos puntos (sección w × h)
function mirBeam(a, b, w, h, m) { const d = b.clone().sub(a), L = d.length(), me = new THREE.Mesh(new THREE.BoxGeometry(w, h, L), m); me.position.copy(a).add(b).multiplyScalar(0.5); me.lookAt(b); return me; }
function mirGlowTex(r0 = 0.6) { return canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2 * r0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.62)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }

function buildMirrors(parent) { const G = new THREE.Group(); G.position.copy(MIR.O); parent.add(G); MIR.G = G; G.updateMatrixWorld(true);
  const L = MIR_L, env = darkEnv(['#8a63ff', '#3a8cff', '#ffd2a0', '#ffffff'], 1.1), menv = mirEnvMap(); MIR.env = env; MIR.menv = menv; MIR.gt = glowTex(); MIR.fpT = mirGlowTex(0.8);
  const T = new THREE.Group(); G.add(T); MIR.T = T;          // la torre (se apaga cuando el espejo crece)
  const face = () => new THREE.MeshPhysicalMaterial({ color: 0xcfc6b6, metalness: 1, roughness: 0.03, iridescence: 0.85, iridescenceIOR: 1.8, iridescenceThicknessRange: [280, 620] });
  const M = MIR.M = { face: face(), face6: face(), sub: new THREE.MeshPhysicalMaterial({ color: 0x1c1713, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
    bevel: new THREE.MeshStandardMaterial({ color: 0x8e939c, metalness: 1, roughness: 0.2 }), anod: new THREE.MeshStandardMaterial({ color: 0x131419, metalness: 0.75, roughness: 0.36 }),
    anod2: new THREE.MeshStandardMaterial({ color: 0x1f2127, metalness: 0.6, roughness: 0.42 }), steel: new THREE.MeshStandardMaterial({ color: 0x80868f, metalness: 1, roughness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6, metalness: 0.1 }), wall: new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.65, roughness: 0.42 }) };
  M.sub6 = M.sub.clone(); M.bevel6 = M.bevel.clone(); M.wall.userData.envK = 0.6; M.anod.userData.envK = 0.8;
  // ---- los seis espejos (cara + vidrio cerámico + bisel pulido) y sus módulos (aro con tornillos, tapa trasera, bípodes, placa, actuador, brazo)
  const discG = mirDiscGeo(), th = 0.28, sideG = new THREE.CylinderGeometry(1, 1, th, 96, 1, true).rotateX(Math.PI / 2).translate(0, 0, -th / 2), bevG = new THREE.TorusGeometry(1, 0.012, 8, 128).translate(0, 0, -0.008);
  const cellG = mirLathe([[1.03, 0.03], [1.03, -th - 0.09], [1.13, -th - 0.09], [1.16, -th - 0.06], [1.16, 0.0], [1.13, 0.03], [1.035, 0.03]]);
  const potG = mirLathe([[0.0001, -th - 0.2], [0.9, -th - 0.2], [1.02, -th - 0.15], [1.05, -th - 0.09], [1.05, -th]]);
  const boltG = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10).rotateX(Math.PI / 2), plateS = (() => { const s = new THREE.Shape(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, b = a + Math.PI * 2 / 3, p = [Math.cos(a) * 0.82, Math.sin(a) * 0.82], q = [Math.cos(b) * 0.82, Math.sin(b) * 0.82];
    const k = 0.22, A = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], B = [lerp(p[0], q[0], 1 - k), lerp(p[1], q[1], 1 - k)]; if (i === 0) s.moveTo(A[0], A[1]); else s.lineTo(A[0], A[1]); s.lineTo(B[0], B[1]); const c = Math.cos(b) * 0.82, d = Math.sin(b) * 0.82; s.quadraticCurveTo(c, d, lerp(c, Math.cos(b + Math.PI * 2 / 3) * 0.82, k), lerp(d, Math.sin(b + Math.PI * 2 / 3) * 0.82, k)); } return s; })();
  const plateG = new THREE.ExtrudeGeometry(plateS, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
  const HW = new THREE.Group(); G.add(HW);                 // piezas fijas (se juntan al final)
  const colA = new THREE.Vector3(-0.9, 0, 0.3), colB = new THREE.Vector3(0.88, 0, -0.56);
  MIR.mir = [null]; MIR.fp = [null];
  for (let i = 1; i <= 6; i++) { const P = L.P[i], q = mirQuat(L.N[i]), r = L.R[i], six = i === 6;
    const core = new THREE.Group(); core.position.copy(P); core.quaternion.copy(q); core.scale.setScalar(r); (six ? G : T).add(core);
    const f = new THREE.Mesh(discG, six ? M.face6 : M.face); f.receiveShadow = true; core.add(f);
    const sd = new THREE.Mesh(sideG, six ? M.sub6 : M.sub), bv = new THREE.Mesh(bevG, six ? M.bevel6 : M.bevel); core.add(sd, bv);
    for (const o of [sd, bv]) { o.castShadow = true; o.receiveShadow = true; }
    if (six) { const bk = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateY(Math.PI).translate(0, 0, -th), M.sub6); core.add(bk); }
    // la mancha de luz del haz sobre la cara (misma forma curva que la cara, un pelo por encima)
    const fpm = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ map: MIR.fpT, color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    fpm.position.z = 0.006; fpm.renderOrder = 3; core.add(fpm); MIR.fp.push(fpm); MIR.mir.push({ core, face: f, P, q, r });
    // el módulo (en un grupo con la pose del espejo; luego se junta todo)
    const mt = new THREE.Group(); mt.position.copy(P); mt.quaternion.copy(q); mt.scale.setScalar(r); HW.add(mt);
    mt.add(new THREE.Mesh(cellG, M.anod)); mt.add(new THREE.Mesh(potG, M.anod2));
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI * 2, b = new THREE.Mesh(boltG, M.steel); b.position.set(Math.cos(a) * 1.095, Math.sin(a) * 1.095, 0.045); mt.add(b); }
    const zb = -th - 0.2, zp = -th - 0.5;
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 3;
      for (const s of [-1, 1]) { const p0 = new THREE.Vector3(Math.cos(a + s * 0.2) * 0.85, Math.sin(a + s * 0.2) * 0.85, zb), p1 = new THREE.Vector3(Math.cos(a) * 0.62, Math.sin(a) * 0.62, zp + 0.04); mt.add(bar(p0, p1, 0.024, M.steel, 10)); }
      for (const s of [-1, 1]) { const bb = new THREE.Mesh(boltG, M.steel); bb.position.set(Math.cos(a + s * 0.5) * 0.7, Math.sin(a + s * 0.5) * 0.7, zb - 0.01); bb.rotation.x = Math.PI; mt.add(bb); } }
    const pl = new THREE.Mesh(plateG, M.anod2); pl.position.z = zp - 0.06; mt.add(pl);
    const act = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 32).rotateX(Math.PI / 2), M.anod); act.position.z = zp - 0.2; mt.add(act);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 32).rotateX(Math.PI / 2), M.steel); cap.position.z = zp - 0.35; mt.add(cap);
    // brazo hasta su columna (A delante-izquierda, B detrás-derecha) y un cable
    const back = new THREE.Vector3(0, 0, zp - 0.3).multiplyScalar(r).applyQuaternion(q).add(P), side = i % 2 ? colA : colB, cp = new THREE.Vector3(side.x, back.y, side.z);
    HW.add(mirBeam(back, cp, 0.05, 0.07, M.anod2)); const clamp1 = rbox(0.16, 0.12, 0.16, M.anod, 0.015); clamp1.position.copy(cp); HW.add(clamp1);
    const mid = back.clone().lerp(cp, 0.5).add(new THREE.Vector3(0, -0.09, 0)); HW.add(tube([back.clone().add(new THREE.Vector3(0, -0.03, 0)), mid, cp.clone().add(new THREE.Vector3(0, -0.05, 0))], 0.009, M.rubber, 24));
  }
  // ---- estructura: dos columnas, suelo y la cámara de vacío (media virola detrás, con nervios horizontales)
  for (const c of [colA, colB]) { const col = rbox(0.12, 3.5, 0.12, M.anod2, 0.02); col.position.set(c.x, 0.15, c.z); HW.add(col);
    for (let y = -1.4; y < 1.9; y += 0.55) { const fl = rbox(0.17, 0.17, 0.03, M.anod, 0.01); fl.rotation.x = Math.PI / 2; fl.position.set(c.x, y, c.z); HW.add(fl); } }
  { const flo = rbox(2.6, 2.0, 0.1, M.wall, 0.03); flo.rotation.x = Math.PI / 2; flo.position.set(0, -1.56, -0.15); HW.add(flo);
    const RV = 2.1, a1 = Math.PI * 0.76;                                     // la virola rodea la torre salvo ±43° por delante (por donde mira la cámara)
    M.shell = M.wall.clone(); M.shell.side = THREE.BackSide;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(RV, RV, 5.6, 96, 1, true, Math.PI - a1, 2 * a1), M.shell); shell.position.set(0, 0.25, -0.15); HW.add(shell);
    for (let y = -1.55; y <= 2.7; y += 0.42) { const rib = new THREE.Mesh(new THREE.TorusGeometry(RV - 0.03, 0.028, 8, 96, 2 * a1), M.anod2); rib.rotation.set(Math.PI / 2, 0, Math.PI / 2 - a1 + Math.PI); rib.position.set(0, y + 0.2, -0.15); HW.add(rib); }
    for (const az of [-0.9, -0.3, 0.35, 0.95]) { const st = rbox(0.09, 5.5, 0.06, M.anod, 0.015); st.position.set(Math.sin(az) * (RV - 0.06), 0.25, -0.15 - Math.cos(az) * (RV - 0.06)); st.rotation.y = -az; HW.add(st); } }
  // ---- el foco intermedio: diafragma con un agujero, sujeto a la columna B, con una jaula hacia arriba (por donde llega la luz)
  { const P0 = L.P[0], dz = L.P[1].clone().sub(P0).normalize(), q = mirQuat(dz), A = new THREE.Group(); A.position.copy(P0); A.quaternion.copy(q); HW.add(A);
    const pl = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.1, 48), M.anod); A.add(pl); const pb = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.1, 48).rotateY(Math.PI), M.anod); pb.position.z = -0.012; A.add(pb);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 48), M.steel); A.add(rim);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 10, 48), M.anod2); rg.position.z = -0.42; A.add(rg);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.3; A.add(bar(new THREE.Vector3(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0), new THREE.Vector3(Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.42), 0.01, M.anod2, 8)); }
    A.updateMatrixWorld(true); const a0 = new THREE.Vector3(0.12, 0, -0.1).applyMatrix4(A.matrix); HW.add(mirBeam(a0, new THREE.Vector3(colB.x, a0.y, colB.z), 0.04, 0.05, M.anod2)); }
  // ---- la oblea abajo, en su mesa
  { const P7 = L.P[7], ch = cyl(0.2, 0.2, 0.05, M.anod, 64); ch.position.set(P7.x, P7.y - 0.03, P7.z); HW.add(ch); const st = rbox(0.7, 0.55, 0.1, M.anod2, 0.02); st.rotation.x = Math.PI / 2; st.position.set(P7.x, P7.y - 0.11, P7.z); HW.add(st);
    MIR.wafM = new THREE.MeshPhysicalMaterial({ color: 0x9aa3ae, metalness: 1, roughness: 0.06, iridescence: 0.8, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 700] });
    const wf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 96), MIR.wafM); wf.rotation.x = -Math.PI / 2; wf.position.copy(P7).add(new THREE.Vector3(0, -0.004, 0)); wf.receiveShadow = true; T.add(wf); }
  mirMerge(HW, T); G.remove(HW);
  // ---- el haz: 8 tramos (llegada → foco intermedio → 6 espejos → oblea), cada uno un cono de luz, un halo más ancho y un núcleo fino
  const B = new THREE.Group(); G.add(B); MIR.B = B; MIR.segs = []; MIR.Lc = [0];
  const coneG = (r0, r1, n = 40) => new THREE.CylinderGeometry(r1, r0, 1, n, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < 8; i++) { const a = L.path[i], b = L.path[i + 1], d = b.clone().sub(a), len = d.length(); MIR.Lc.push(MIR.Lc[i] + len);
    const mk = (r0, r1, col, k, pw) => { const u = { col: { value: new THREE.Color(...col) }, len: { value: 0 }, k: { value: k }, pw: { value: pw }, time: { value: 0 }, segL: { value: len }, seed: { value: i * 1.7 } };
      const me = new THREE.Mesh(coneG(r0, r1), mirShader(MIR_BEAM_FS, u)); me.position.copy(a); me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); me.scale.set(1, len, 1); me.frustumCulled = false; me.renderOrder = 4; B.add(me); return { me, u, k0: k }; };
    const parts = [mk(L.rad[i], L.rad[i + 1], [0.42, 0.2, 1.0], 0.8, 2.2), mk(L.rad[i] * 1.9 + 0.01, L.rad[i + 1] * 1.9 + 0.01, [0.3, 0.14, 0.9], 0.12, 3.0), mk(Math.max(0.002, L.rad[i] * 0.07), Math.max(0.002, L.rad[i + 1] * 0.07), [0.8, 0.55, 1.6], 0.45, 1.4)];
    MIR.segs.push({ parts, len }); }
  MIR.Ltot = MIR.Lc[8];
  const spr = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: MIR.gt, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.scale.setScalar(s); m.renderOrder = 6; B.add(m); return m; };
  MIR.head = spr(0xc8a8ff, 0.2); MIR.headC = spr(0xffffff, 0.06); MIR.ifG = spr(0x9a6bff, 0.26); MIR.ifC = spr(0xffffff, 0.05); MIR.ifS = spr(0xb59bff, 1); MIR.ifS.scale.set(0.55, 0.012, 1); for (const o of [MIR.ifG, MIR.ifC, MIR.ifS]) o.position.copy(L.P[0]);   // ifS: destello alargado (de objetivo de cine)
  MIR.wfG = spr(0xb08cff, 0.12); MIR.wfG.position.copy(L.P[7]).add(new THREE.Vector3(0, 0.004, 0));
  MIR.headL = new THREE.PointLight(0x9468ff, 0, 1.4, 2); B.add(MIR.headL); MIR.ifL = new THREE.PointLight(0x9a6bff, 0, 1.6, 2); MIR.ifL.position.copy(L.P[0]); B.add(MIR.ifL);
  // ---- Alemania: un grupo pegado a la cara del espejo 6 (coordenadas del disco unidad); el contorno llega al cargar el mapa
  const m6 = MIR.mir[6], MP = new THREE.Group(); MP.position.z = 0.004; m6.core.add(MP); MIR.map = MP;
  MIR.lineU = { core: { value: new THREE.Color(1.5, 1.15, 2.6) }, draw: { value: 0 }, k: { value: 1 } };
  PENDING.push(loadTopo('/engine/geo/countries-50m.json').then(cs => mirGermany(cs)).catch(e => console.error('ERROR mapa ' + e)));
  MIR.backU = { col: { value: new THREE.Color(0.022, 0.011, 0.05) }, k: { value: 0 } };
  MIR.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mirShader(MIR_BACK_FS, MIR.backU, { normal: true })); MIR.back.renderOrder = -50; MIR.back.frustumCulled = false;
  MIR.back.position.copy(MIR_G.C).addScaledVector(MIR_G.N, -7); MIR.back.quaternion.copy(mirQuat(MIR_G.N)); MIR.back.scale.setScalar(16); G.add(MIR.back);
  // ---- la lupa: punto, aro de neón, cristal (con una escena pequeña aumentada) y el rótulo «0,1 mm»
  const [bx, by] = MIR_G.at, rr0 = MIR_G.ring;
  MIR.dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: MIR.gt, color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  MIR.dot.position.set(bx, by, 0.006); MIR.dot.renderOrder = 9; MP.add(MIR.dot);
  MIR.ringU = { col: { value: new THREE.Color(1.6, 1.25, 2.8) }, k: { value: 0 } };
  MIR.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.3, 160, 1), mirShader(MIR_RING_FS, MIR.ringU)); MIR.ring.position.set(bx, by, 0.01); MIR.ring.renderOrder = 8; MP.add(MIR.ring);
  mirMini();
  MIR.lensU = { tI: { value: MIR.rt.texture }, k: { value: 0 } };
  MIR.lens = new THREE.Mesh(new THREE.CircleGeometry(1, 96), mirShader(MIR_LENS_FS, MIR.lensU, { normal: true, side: THREE.FrontSide })); MIR.lens.material.depthWrite = true; MIR.lens.position.set(bx, by, 0.008); MIR.lens.renderOrder = 7; MP.add(MIR.lens);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const g = c.getContext('2d'), txt = '0,1 mm'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, 190, 940);
    g.shadowColor = '#9a6bff'; g.shadowBlur = 54; g.fillStyle = '#9a6bff'; g.fillText(txt, 512, 152); g.shadowBlur = 18; g.fillStyle = '#f6f0ff'; g.fillText(txt, 512, 152);
    const tx2 = new THREE.CanvasTexture(c); tx2.colorSpace = THREE.SRGBColorSpace; tx2.anisotropy = 8;
    MIR.lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5 * 300 / 1024), new THREE.MeshBasicMaterial({ map: tx2, color: new THREE.Color(1.5, 1.5, 1.5), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    MIR.lab.position.set(bx + 0.02, by - rr0 - 0.12, 0.012); MIR.lab.renderOrder = 9; MP.add(MIR.lab); }
  MIR.q6 = m6.q.clone(); MIR.qG = mirQuat(MIR_G.N);
  // reflejos: el metal de la torre con la sala oscura del motor; las caras pulidas, el bisel y la oblea con la sala de tiras de luz
  useEnv(G, env, 1);
  // los espejos de la torre reflejan la torre de verdad (una cámara cúbica en su centro, cada fotograma: el haz violeta, las monturas…);
  // el 6 (el que crece) refleja el estudio suave; la oblea, la sala de tiras
  MIR.cubeRT = new THREE.WebGLCubeRenderTarget(Math.max(64, Math.round(192 * PR)), { type: THREE.HalfFloatType }); MIR.cubeCam = new THREE.CubeCamera(0.05, 40, MIR.cubeRT); MIR.cubeCam.position.set(0, 0.28, 0.05); G.add(MIR.cubeCam);
  for (let f = 0; f < 6; f++) { renderer.setRenderTarget(MIR.cubeRT, f); renderer.setClearColor(0x000000, 1); renderer.clear(); } renderer.setRenderTarget(null);
  MIR.senv = mirSoftEnv();
  M.faceS = M.face.clone(); for (const m of [M.face, M.face6, M.faceS, M.bevel, M.bevel6, MIR.wafM]) m.onBeforeCompile = mirClampOBC;
  for (const [m, e, k] of [[M.face, MIR.cubeRT.texture, 1.6], [M.faceS, menv, 0.7], [M.bevel, menv, 0.8], [M.face6, MIR.senv, 1.1], [M.bevel6, MIR.senv, 0.8], [MIR.wafM, menv, 1.2]]) { m.envMap = e; m.envMapIntensity = k; m.needsUpdate = true; }
  T.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  MIR.tmats = new Set(); T.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) MIR.tmats.add(o.material); }); MIR.tmats.add(M.faceS);
  for (const m of MIR.tmats) m.userData.base = { c: m.color.clone(), e: m.envMapIntensity, cc: m.clearcoat ?? 0, si: m.specularIntensity ?? 1, op: m.opacity, tr0: m.transparent, dw: m.depthWrite };
  return G; }

// el contorno de Alemania (TopoJSON de world-atlas: la tierra firme y las islas) → un núcleo fino (cinta estrecha) + un halo de manchas suaves
// y un relleno muy tenue. El camino se re-muestrea cada 0,008 (≈ 4 km) y se suaviza: el neón no hace «pelos» en los picos de la costa.
function mirGermany(cs) { const de = cs.find(c => c.name === 'Germany'); if (!de) { console.error('ERROR sin Alemania en el mapa'); return; }
  const resample = (R, st) => { const n = R.length, cum = [0]; for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const T = cum[n], M = Math.max(8, Math.round(T / st)), out = []; let j = 0;
    for (let k = 0; k < M; k++) { const d = k * T / M; while (cum[j + 1] < d) j++; const u = (d - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]), a = R[j], b = R[(j + 1) % n]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } return out; };
  const smooth = (R, w) => R.map((_, i) => { let x = 0, y = 0; for (let k = -w; k <= w; k++) { const q = R[(i + k + R.length) % R.length]; x += q[0]; y += q[1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; });
  // estuarios y fiordos estrechos (el Elba, el Weser, Kiel…): si el borde vuelve a pasar a menos de 0,012 (≈ 6 km) de sí mismo tras un rodeo largo, se
  // corta el rodeo (si no, al suavizar, la ría se queda en una raya suelta hacia dentro)
  const neck = R => { const out = []; for (let i = 0; i < R.length; i++) { out.push(R[i]); let len = 0;
      for (let j = i + 1; j < Math.min(R.length, i + 160); j++) { len += Math.hypot(R[j][0] - R[j - 1][0], R[j][1] - R[j - 1][1]); if (len > 0.06 && Math.hypot(R[j][0] - R[i][0], R[j][1] - R[i][1]) < 0.012) { i = j - 1; break; } } } return out; };
  const rings = de.rings.map(r => { let R = r.map(([lo, la]) => mirLL(lo, la)); if (R.length > 2 && Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) < 1e-9) R.pop(); if (R.length > 100) R = neck(R); return smooth(smooth(resample(R, 0.008), 2), 1); }).sort((a, b) => b.length - a.length);
  const pos = [], aS = [], aD = [], idx = [], hw = 0.0065, bP = [], bD = [];
  rings.forEach((R, ri) => { const n = R.length; let top = 0; for (let i = 1; i < n; i++) if (R[i][1] > R[top][1]) top = i;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const p = R[(top + i) % n], pa = R[(top + i - 1 + n) % n], pb = R[(top + i + 1) % n]; let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const u = i / n, d = ri === 0 ? 2 * Math.min(u, 1 - u) : 0.86 + 0.1 * u + ri * 0.005;     // la tierra firme: dos plumas desde el norte; las islas, al final
      for (const s of [-1, 1]) { pos.push(p[0] - ty * hw * s, p[1] + tx * hw * s, 0); aS.push(s); aD.push(d); }
      if (i < n) { bP.push(p[0], p[1]); bD.push(d); } }
    for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1));
  MIR.line = new THREE.Mesh(g, mirShader(MIR_LINE_FS, MIR.lineU, { vs: MIR_LINE_VS })); MIR.line.renderOrder = 6; MIR.line.frustumCulled = false; MIR.map.add(MIR.line);
  const q = new THREE.PlaneGeometry(1, 1), bg = new THREE.InstancedBufferGeometry(); bg.index = q.index; bg.setAttribute('position', q.attributes.position);
  bg.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(bP), 2)); bg.setAttribute('iD', new THREE.InstancedBufferAttribute(new Float32Array(bD), 1)); bg.instanceCount = bD.length;
  MIR.blobU = { glow: { value: new THREE.Color(0.5, 0.25, 1.1) }, draw: MIR.lineU.draw, k: { value: 0.075 }, size: { value: 0.1 } };
  MIR.blobs = new THREE.Mesh(bg, mirShader(MIR_BLOB_FS, MIR.blobU, { vs: MIR_BLOB_VS })); MIR.blobs.renderOrder = 5; MIR.blobs.frustumCulled = false; MIR.map.add(MIR.blobs);
  const sh = new THREE.Shape(rings[0].map(([x, y]) => new THREE.Vector2(x, y)));
  MIR.fill = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0x8a63ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); MIR.fill.renderOrder = 4; MIR.map.add(MIR.fill); }

// la escena pequeña que se ve dentro de la lupa: la superficie del espejo muy de cerca, rasante, con un bultito liso, una rejilla de medida y la cota
function mirMini() { const n = Math.max(128, Math.round(560 * PR)), rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, samples: 4 }); MIR.rt = rt;
  const sc = new THREE.Scene(); MIR.ms = sc;
  // cielo: negro arriba y un resplandor violeta en el horizonte; el espejo lo refleja (y el bulto, al ser curvo, coge un filo de luz en la cima)
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 vD; void main(){\n#include <logdepthbuf_fragment>\n float e = vD.y; vec3 c = vec3(0.004, 0.003, 0.01) + vec3(0.1, 0.05, 0.22) * exp(-abs(e - 0.01) * 10.0) + vec3(0.02, 0.012, 0.05) * exp(-abs(e - 0.01) * 2.5); gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), skyM); sky.renderOrder = -1; sc.add(sky);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), skyM)); const env = PMREM.fromScene(es, 0.01).texture;
  sc.fog = new THREE.Fog(new THREE.Color(0.06, 0.03, 0.14), 3, 11);
  const H = 0.085, sg = 0.13, pg = new THREE.PlaneGeometry(16, 16, 400, 400).rotateX(-Math.PI / 2), p = pg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H * Math.exp(-(x * x + z * z) / (2 * sg * sg))); } pg.computeVertexNormals(); MIR.miniH = H;
  const grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } });
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(16 / 0.6, 16 / 0.6); grid.colorSpace = THREE.NoColorSpace;
  const sm = new THREE.MeshPhysicalMaterial({ color: 0xcfc6b6, metalness: 1, roughness: 0.12, iridescence: 0.6, iridescenceIOR: 1.8, iridescenceThicknessRange: [280, 620], emissive: 0x6a48ff, emissiveMap: grid, emissiveIntensity: 0.2, envMap: env, envMapIntensity: 1.5 }); sm.onBeforeCompile = mirClampOBC;
  sc.add(new THREE.Mesh(pg, sm));
  const key = new THREE.DirectionalLight(0xe6deff, 0.6); key.position.set(-1.2, 1.0, 0.9); const rim = new THREE.DirectionalLight(0xb08cff, 1.2); rim.position.set(0.3, 1.2, -1.0); const gl = new THREE.DirectionalLight(0xf0e8ff, 3.5); gl.position.set(-0.4, 0.85, -0.45); sc.add(key, rim, gl);   // gl: brillo en la ladera del bulto
  // la cota: dos guías (cima del bulto y nivel del espejo) y una barra vertical con topes
  const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.4, 2.6), toneMapped: false }), xm = 0.36; MIR.mk = new THREE.Group(); sc.add(MIR.mk);
  const bar2 = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cm); b.position.set(x, y, z); MIR.mk.add(b); return b; };
  MIR.mkV = bar2(0.006, H, 0.006, xm, H / 2, 0); MIR.mkT = [bar2(0.05, 0.005, 0.005, xm, H, 0), bar2(0.05, 0.005, 0.005, xm, 0.001, 0)];
  MIR.mkG = []; for (let k = 0; k < 9; k++) MIR.mkG.push(bar2(0.018, 0.003, 0.003, 0.05 + k * 0.034, H, 0));
  MIR.mc = new THREE.PerspectiveCamera(24, 1, 0.01, 40); }

// estado por fotograma: s = { beam: 0–1 (la luz recorre los espejos), germany: 0–1 (el espejo crece hasta Alemania), bump: 0–1 (lupa y «0,1 mm») }
function mirrorsAt(t, s) { const L = MIR_L, beam = clamp(s.beam ?? 0), ger = clamp(s.germany ?? 0), bp = clamp(s.bump ?? 0);
  // ---- el haz: la luz que llega del plasma (tramo 0) se enciende en el primer 4 % de «beam»; luego la cabeza va a velocidad constante del foco
  // intermedio a la oblea; detrás, cada tramo queda encendido
  const hd = beam < 0.04 ? MIR.Lc[1] * beam / 0.04 : MIR.Lc[1] + (MIR.Ltot - MIR.Lc[1]) * (beam - 0.04) / 0.96, bk = 1 - ss(seg(ger, 0.0, 0.24));
  let hp = null;
  MIR.segs.forEach((sg, i) => { const u = clamp((hd - MIR.Lc[i]) / sg.len), on = u > 0.0005 && bk > 0.002;
    for (const o of sg.parts) { o.me.visible = on; o.u.len.value = u; o.u.time.value = t; o.u.k.value = o.k0 * bk; }
    if (u > 0 && u < 0.999) hp = L.path[i].clone().lerp(L.path[i + 1], u); });
  const hk = hp ? bk * clamp((MIR.Ltot - hd) / 0.25) : 0; MIR.head.visible = MIR.headC.visible = hk > 0.002;
  if (hp) { MIR.head.position.copy(hp); MIR.headC.position.copy(hp); MIR.headL.position.copy(hp); } MIR.head.material.opacity = MIR.headC.material.opacity = hk; MIR.headL.intensity = 0.9 * hk;
  const ifk = clamp((hd - MIR.Lc[1]) / 0.05) * bk, fl = 0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 13);
  MIR.ifG.material.opacity = 0.9 * ifk * fl; MIR.ifC.material.opacity = ifk; MIR.ifS.material.opacity = 0.35 * ifk * fl; MIR.ifG.visible = MIR.ifC.visible = MIR.ifS.visible = ifk > 0.002; MIR.ifL.intensity = 0.7 * ifk;
  // manchas de luz en los espejos: destello al llegar y luego brillo fijo
  for (let i = 1; i <= 6; i++) { const ar = hd - MIR.Lc[i + 1], kk = ar <= 0 ? 0 : Math.min(1, ar / 0.15) * (1 + 0.9 * Math.exp(-Math.max(0, ar - 0.15) / 0.6));
    const fpm = MIR.fp[i]; fpm.visible = kk > 0.002 && bk > 0.002; fpm.material.color.setRGB(0.42, 0.22, 1.0).multiplyScalar(0.75 * kk * bk * (i === 6 ? 1 - seg(ger, 0, 0.3) : 1)); }
  { const ar = clamp((hd - MIR.Lc[8] + 0.02) / 0.04) * bk; MIR.wfG.visible = ar > 0.002; MIR.wfG.material.opacity = ar; }
  // ---- Alemania: la torre se apaga, el espejo 6 se aplana, gira de frente, crece y sube al centro; el contorno se dibuja encima
  const tk = 1 - ss(seg(ger, 0.1, 0.62)); MIR.T.visible = tk > 0.002;
  // (MIR.live = false → sin reflejo vivo: las caras usan el entorno fijo; más rápido para vistas previas)
  const live = MIR.live !== false, fe = live ? MIR.cubeRT.texture : MIR.menv; if (MIR.M.face.envMap !== fe) { MIR.M.face.envMap = fe; MIR.M.face.envMapIntensity = live ? 1.6 : 0.9; MIR.M.face.userData.base.e = MIR.M.face.envMapIntensity; MIR.M.face.needsUpdate = true; }
  if (MIR.T.visible && live) { const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    // (en la captura las caras llevan el entorno fijo: los espejos se reflejan unos en otros sin bucle; sin el halo ancho, que lo velaría todo)
    for (let i = 1; i <= 5; i++) MIR.mir[i].face.material = MIR.M.faceS; for (const sg of MIR.segs) sg.parts[1].me.visible = false;
    MIR.cubeCam.update(renderer, scene);
    for (let i = 1; i <= 5; i++) MIR.mir[i].face.material = MIR.M.face; for (const sg of MIR.segs) sg.parts[1].me.visible = sg.parts[0].me.visible; renderer.shadowMap.autoUpdate = au; }
  // (la torre no se vuelve transparente: se le apaga la luz; color, reflejos y barniz bajan a negro y queda solo el espejo que crece)
  const tl = tk * tk; for (const m of MIR.tmats) { const B0 = m.userData.base; m.color.copy(B0.c).multiplyScalar(tl); m.envMapIntensity = B0.e * tl; if (m.isMeshPhysicalMaterial) { m.clearcoat = Math.max(1e-4, B0.cc * tl); m.specularIntensity = B0.si * tl; } }
  // (al final del apagado la torre, ya casi negra, se funde con el fondo: si desapareciera de golpe, se vería saltar el fondo y la luz del suelo)
  { const op = clamp(tk / 0.5), tr = op < 0.999; for (const m of MIR.tmats) { const B0 = m.userData.base; if (!!m.userData.tr !== tr) { m.userData.tr = tr; m.transparent = tr || B0.tr0; m.needsUpdate = true; }
      m.opacity = B0.op * op; m.depthWrite = tr ? op > 0.5 && B0.dw : B0.dw; } }
  // (crece de forma exponencial: el mismo «tanto por ciento» cada instante, que es como se ve crecer algo; va por delante de la torre, hacia la cámara)
  const gr = ss(seg(ger, 0.06, 0.86)), m6 = MIR.mir[6], R6 = L.R[6];
  m6.face.morphTargetInfluences[0] = ss(seg(ger, 0.04, 0.4)); MIR.fp[6].morphTargetInfluences[0] = m6.face.morphTargetInfluences[0];
  m6.core.position.copy(m6.P).lerp(MIR_G.C, gr).addScaledVector(MIR_G.N, 0.55 * Math.sin(Math.PI * gr)); m6.core.quaternion.copy(MIR.q6).slerp(MIR.qG, gr); m6.core.scale.setScalar(R6 * Math.pow(MIR_G.R / R6, gr));
  MIR.back.visible = ger > 0.002; MIR.backU.k.value = eio(seg(ger, 0.05, 0.55));
  MIR.M.face6.envMapRotation.set(0, -0.44 + 0.44 * eio(ger) + 0.1 * eio(bp), 0);      // el reflejo resbala por el espejo mientras gira y crece (se nota pulido)
  MIR.map.visible = ger > 0.3;
  if (MIR.line) { MIR.lineU.draw.value = ss(seg(ger, 0.42, 0.97)); MIR.line.visible = MIR.blobs.visible = MIR.lineU.draw.value > 0.001; MIR.fill.material.opacity = 0.035 * seg(ger, 0.85, 1.0); MIR.fill.visible = ger > 0.85; }
  // ---- la lupa: un punto en el centro de Alemania, de él sale el aro; dentro, la superficie de cerca (se acerca: aumento), la cota y «0,1 mm»
  const dk = eo(seg(bp, 0.0, 0.12)) * (1 - seg(bp, 0.3, 0.45)), rk = eo(seg(bp, 0.08, 0.4)), lk = seg(bp, 0.14, 0.42), zk = eio(seg(bp, 0.15, 0.7)), mk = seg(bp, 0.55, 0.78), ak = eo(seg(bp, 0.62, 0.86));
  MIR.dot.visible = dk > 0.002; MIR.dot.material.color.setRGB(1.4, 1.1, 2.4).multiplyScalar(dk); MIR.dot.scale.setScalar(0.07 * (0.6 + 0.4 * dk));
  MIR.ring.visible = rk > 0.002; MIR.ring.scale.setScalar(MIR_G.ring * Math.max(0.02, rk)); MIR.ringU.k.value = Math.min(1, rk * 1.5);
  MIR.lens.visible = lk > 0.002; MIR.lens.scale.setScalar(MIR_G.ring * 0.985 * Math.max(0.02, rk)); MIR.lensU.k.value = lk;
  const fk = ak > 0 ? ak * (ak < 0.5 ? (Math.sin(t * 61) > 0 ? 1 : 0.45) : 1) : 0; MIR.lab.visible = ak > 0.002; MIR.lab.material.opacity = fk;
  if (MIR.lens.visible) { const H = MIR.miniH, dist = lerp(4.2, 1.55, zk), c = MIR.mc; c.position.set(0.04, 0.03 + 0.06 * dist, dist); c.lookAt(0.12, H * 0.45, 0); c.updateMatrixWorld();
    MIR.mk.visible = mk > 0.001; MIR.mkV.scale.y = Math.max(0.001, eio(mk)); MIR.mkV.position.y = H * eio(mk) / 2; MIR.mkT[0].visible = mk > 0.95; MIR.mkT[1].visible = mk > 0.05; MIR.mkG.forEach((b, i) => { b.visible = mk > i / 9 * 0.8; });
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(MIR.rt); renderer.render(MIR.ms, c); renderer.setRenderTarget(prev); }
}
