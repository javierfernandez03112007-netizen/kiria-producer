// «IA en el espacio» · TRAMO DE LAS FRASES 8 Y 9 (contrato de main.js):
//   8 «El primero sube en 2027… y tus preguntas a la IA podrían contestarse allí arriba.»
//   9 «Mándaselo a quien se lo pregunta todo a ChatGPT.»
// desde F[8][0] − 0,1 hasta el final. El mundo es el de tramo1.js: 520 km sobre Madrid, de noche, mirando al este antes del amanecer.
//   · entrada: barrido rápido que baja del negro del espacio (corte escondido: tramo6.js acaba con el barrido hacia arriba).
//   · «El primero sube»: en órbita, la cofia (sin marcas) se abre en dos y sale la caja; «2027»: cifras 3D al lado.
//   · «y tus preguntas»: la cámara cae 500 km hasta Madrid (las luces de la ciudad de cerca); de la ciudad sale un punto de luz
//     («TU PREGUNTA», desde tu móvil) que sube por un hilo fino hasta el satélite; de lado, con el amanecer al fondo.
//   · «contestarse allí arriba»: destello en el satélite y la respuesta baja en oro por el mismo hilo («LA RESPUESTA»).
//   · frase 9: la cámara vuelve al satélite (del punto de luz a la caja) y acaba en el encuadre del fotograma 0: la caja se despliega en el
//     armario, se apagan los chips y queda la silueta oscura con el borde de la Tierra detrás → bucle con el principio.
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font, FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import * as T1 from './tramo1.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R2D = THREE.MathUtils.degToRad;
const UP = V(0, 1, 0);
export const tramo = { nombre: 'tramo8 (frases 8 y 9: 2027, tu pregunta y el bucle)', desde: (M, F) => F[8][0] - 0.1, hasta: () => 1e9 };

let K, M, F, FIN, P0, MAD, Q1;
let CONJ = null, CIFRAS = null, CIUDAD = null, HILO = null, BRILLOS = null;

// ------------------------------------------------------------------ piezas propias de este tramo
const rnd = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const gauss = R => Math.sqrt(-2 * Math.log(Math.max(1e-6, R()))) * Math.cos(6.2831853 * R());

// la cofia de un cohete (dos mitades blancas con ojiva, sin marcas) sobre la última etapa, con la caja dentro (la pone dirige)
function crearConjunto(MT) {
  const g = new THREE.Group();
  const R = 0.74, y0 = -0.92, y1 = 0.74, yT = 2.02;
  const L = yT - y1, rho = (R * R + L * L) / (2 * R), pf = [new THREE.Vector2(R, y0)];
  for (let i = 0; i <= 30; i++) { const s = L * i / 30; pf.push(new THREE.Vector2(Math.max(0.0006, Math.sqrt(Math.max(0, rho * rho - s * s)) + R - rho), y1 + s)); }
  const pfIn = pf.map(v => new THREE.Vector2(Math.max(0.0005, v.x - 0.024), v.y));
  const matIn = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.9, metalness: 0.0, side: THREE.BackSide });
  const borde = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.6, metalness: 0.3 });
  const mitad = (phi0, lado) => {
    const piv = new THREE.Group(); piv.position.set(lado * R, y0, 0);
    const h = new THREE.Group(); h.position.set(-lado * R, -y0, 0); piv.add(h);
    const fuera = new THREE.Mesh(new THREE.LatheGeometry(pf, 44, phi0, Math.PI), MT.blanco); fuera.castShadow = fuera.receiveShadow = true;
    const dentro = new THREE.Mesh(new THREE.LatheGeometry(pfIn, 44, phi0, Math.PI), matIn);
    // el canto de la junta (las dos tiras donde se separan las mitades)
    for (const z of [1, -1]) {
      const tira = new THREE.Mesh(new THREE.BoxGeometry(0.012, y1 - y0, 0.026), borde); tira.position.set(0, (y0 + y1) / 2, z * (R - 0.012)); h.add(tira);
    }
    h.add(fuera, dentro); g.add(piv);
    return piv;
  };
  const A = mitad(0, 1), B = mitad(Math.PI, -1);
  // la última etapa (negra) con su aro y el adaptador sobre el que va la caja
  const etapa = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 1.8, 48), MT.aluNegro); etapa.position.y = y0 - 0.9; etapa.castShadow = etapa.receiveShadow = true;
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.035, R * 1.035, 0.07, 48), MT.aluGris); aro.position.y = y0 - 0.035;
  const adap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, 0.3, 36), MT.aluGris); adap.position.y = y0 + 0.15; adap.castShadow = adap.receiveShadow = true;
  g.add(etapa, aro, adap);
  g.visible = false;
  return { grupo: g, A, B, R, y0, hueco: V(0, y0 + 0.3, 0) };       // hueco: donde se apoya la caja (encima del adaptador)
}

// las cifras «2027» de chapa blanca con la cara encendida (Inter Black, como en el vídeo de la Luna)
async function crearCifras() {
  let fuente;
  try { const L = new TTFLoader(); L.reversed = true; fuente = new Font(await L.loadAsync('../../../engine/fonts/Inter-Black.otf')); }
  catch (e) { console.error('ERROR fuente 3D (Inter Black)', e); fuente = await new FontLoader().loadAsync('./node_modules/three/examples/fonts/helvetiker_bold.typeface.json'); }
  const cara = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.0, emissive: 0xfff1d8, emissiveIntensity: 0.9 });
  const lados = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.35, metalness: 0.85 });
  const g = new THREE.Group(), cifras = [];
  let x = 0;
  for (const ch of '2027') {
    const geo = new TextGeometry(ch, { font: fuente, size: 0.34, depth: 0.07, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 2 });
    geo.computeBoundingBox(); const bb = geo.boundingBox, w = bb.max.x - bb.min.x;
    geo.translate(-bb.min.x - w / 2, -0.17, -0.035);
    const m = new THREE.Mesh(geo, [cara, lados]); m.castShadow = true;
    const p = new THREE.Group(); p.position.x = x + w / 2; p.add(m); g.add(p); cifras.push(p); x += w + 0.05;
  }
  for (const c of cifras) c.position.x -= (x - 0.05) / 2;
  g.visible = false;
  return { grupo: g, cifras };
}

// Madrid de noche visto desde arriba: miles de puntos de luz (el centro denso, las rondas, las radiales y los pueblos de alrededor;
// la forma es un EJEMPLO, no un mapa). Encima de la textura de la NASA, que de cerca se ve borrosa.
function crearCiudad() {
  const R = rnd(7), P = [], C = [], S = [];
  const naranja = [1.0, 0.58, 0.24], blanca = [1.0, 0.9, 0.74];
  const pon = (x, y, br, col) => { const v = V(-y, K.RT, -x).normalize().multiplyScalar(K.RT + 0.25); P.push(v.x, v.y, v.z); C.push(col[0] * br, col[1] * br, col[2] * br); S.push(0.8 + R() * 0.9); };
  // manchas: la ciudad no es una mancha redonda (barrios más y menos densos, parques y huecos)
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const mancha = (x, y) => 0.5 + 0.22 * Math.sin(x * 0.55 + ph[0]) * Math.sin(y * 0.47 + ph[1]) + 0.18 * Math.sin(x * 1.3 + y * 0.9 + ph[2]) + 0.1 * Math.sin(x * 2.9 - y * 2.3 + ph[3]);
  const urbano = (n, sx, sy, brA, brB, pBl) => { let k = 0; while (k < n) { const x = gauss(R) * sx, y = gauss(R) * sy; if (R() > mancha(x, y)) continue; pon(x, y, brA + R() * brB, R() < pBl ? blanca : naranja); k++; } };
  urbano(2600, 2.3, 2.8, 1.1, 0.8, 0.45);                       // el centro (más blanco: LED)
  urbano(3800, 5.6, 7.0, 0.5, 0.55, 0.22);                      // la ciudad
  urbano(1800, 11, 12.5, 0.4, 0.4, 0.12);                       // el cinturón
  // las rondas: casi anillos, con su ondulación
  for (const [a, b, n] of [[4.2, 5.6, 380], [8.5, 10.0, 520], [14.5, 16.5, 700]]) {
    const f1 = R() * 6.28, f2 = R() * 6.28;
    for (let i = 0; i < n; i++) { const an = R() * 6.2832, w = 1 + 0.07 * Math.sin(3 * an + f1) + 0.04 * Math.sin(5 * an + f2); pon(Math.cos(an) * a * w + gauss(R) * 0.1, Math.sin(an) * b * w + gauss(R) * 0.1, 0.85 + R() * 0.5, naranja); }
  }
  // las radiales (algo curvas) y los pueblos que van dejando
  for (const gr of [92, 40, -12, -88, -138, 128]) {
    const an = R2D(gr + (R() - 0.5) * 8), ux = Math.cos(an), uy = Math.sin(an), cu = (R() - 0.5) * 0.012, fa = R() * 6.28;
    for (let i = 0; i < 300; i++) { const d = 3 + R() * 58, la = cu * d * d + 0.6 * Math.sin(d * 0.12 + fa); pon(ux * d - uy * la + gauss(R) * 0.12, uy * d + ux * la + gauss(R) * 0.12, 0.75 + R() * 0.45, naranja); }
    for (let k = 0; k < 3; k++) { const d = 12 + R() * 36, la = cu * d * d + 0.6 * Math.sin(d * 0.12 + fa), sx = ux * d - uy * la, sy = uy * d + ux * la, s = 0.6 + R() * 1.2, n = 90 + R() * 170; for (let i = 0; i < n; i++) pon(sx + gauss(R) * s, sy + gauss(R) * s, 0.7 + R() * 0.6, R() < 0.2 ? blanca : naranja); }
  }
  // carreteras secundarias: caminos que salen de la ciudad dando pequeños giros
  for (let k = 0; k < 34; k++) {
    let an = R() * 6.2832, x = Math.cos(an) * (7 + R() * 8), y = Math.sin(an) * (8 + R() * 8);
    const n = 40 + R() * 90;
    for (let i = 0; i < n; i++) { an += (R() - 0.5) * 0.25; x += Math.cos(an) * 0.45; y += Math.sin(an) * 0.45; if (R() < 0.8) pon(x + gauss(R) * 0.06, y + gauss(R) * 0.06, 0.45 + R() * 0.35, naranja); }
  }
  // pueblos sueltos
  for (let k = 0; k < 52; k++) { const an = R() * 6.2832, d = 18 + R() * 64, sx = Math.cos(an) * d, sy = Math.sin(an) * d, s = 0.3 + R() * 0.6, n = 12 + R() * 50; for (let i = 0; i < n; i++) pon(sx + gauss(R) * s, sy + gauss(R) * s, 0.6 + R() * 0.5, naranja); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('col', new THREE.BufferAttribute(new Float32Array(C), 3));
  geo.setAttribute('tam', new THREE.BufferAttribute(new Float32Array(S), 1));
  const U = { k: { value: 1 }, pr: { value: window.PR || 1 }, tam0: { value: 1.7 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 col; attribute float tam; uniform float k, pr, tam0; varying vec3 vC;
      void main(){ vC = col * k; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = tam * tam0 * pr; }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(q)); gl_FragColor = vec4(vC * a, 1.0); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2; pts.visible = false;
  return { obj: pts, U };
}

// el hilo de luz de Madrid al satélite (puntos muy juntos: grosor constante en pantalla, como el anillo de orbita.js).
// u = 0 en la ciudad, 1 en el satélite. q = dónde va la pregunta (azul); rr = dónde va la respuesta (oro, baja de 1 a 0).
// Dos tandas: 3000 puntos repartidos por igual (el hilo visto de lejos) y 6000 cada vez más juntos hacia el satélite (de 1 m a 100 km, en
// logaritmos), para que en la vuelta de la frase 9, con la cámara ya pegada al satélite, el hilo siga siendo una línea y no puntos sueltos.
// En la vuelta (vuelta = 1) manda la tanda que sale bien junta en pantalla y la luz no depende de lo juntos que estén (realce = la luz
// que tenía el hilo visto de lado, para que no cambie al empezar la vuelta).
function crearHilo() {
  const L = MAD.distanceTo(P0), N1 = 3000, N2 = 6000, N = N1 + N2, RL = 1e5, dMin = 0.001;
  const pos = new Float32Array(N * 3), uu = new Float32Array(N), paso = new Float32Array(N), tanda = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let u;
    if (i < N1) { u = i / (N1 - 1); paso[i] = L / (N1 - 1); }
    else { const d = dMin * Math.pow(RL, (i - N1) / (N2 - 1)); u = 1 - d / L; paso[i] = d * Math.log(RL) / (N2 - 1); tanda[i] = 1; }
    // (guardados desde el satélite: a 6900 km del centro de la Tierra un float32 solo distingue medio metro y de cerca el hilo saldría a puntos)
    const p = MAD.clone().lerp(P0, u).sub(P0); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; uu[i] = u;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('u', new THREE.BufferAttribute(uu, 1));
  geo.setAttribute('paso', new THREE.BufferAttribute(paso, 1)); geo.setAttribute('tanda', new THREE.BufferAttribute(tanda, 1));
  const U = { q: { value: -1 }, rr: { value: 2 }, on: { value: 1 }, pr: { value: window.PR || 1 }, grosor: { value: 3.2 },
    vuelta: { value: 0 }, pasoU: { value: L / (N1 - 1) }, realce: { value: 3 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float u, paso, tanda; uniform float q, rr, on, pr, grosor, vuelta, pasoU, realce; varying vec3 vC;
      void main(){
        vec3 c = vec3(0.0);
        if (u <= q) { float d = q - u; c = vec3(0.5, 0.78, 1.0) * (0.5 + 2.6 * exp(-d * 28.0)); }
        if (u >= rr) { float d = u - rr; c = vec3(1.0, 0.68, 0.26) * (0.6 + 3.0 * exp(-d * 28.0)); }
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = grosor * pr;
        // separación en pantalla entre puntos, en grosores (km → px a esa profundidad; el alto de la imagen son 1920·pr px)
        float aPx = projectionMatrix[1][1] * 960.0 / (max(-mv.z, 1e-6) * grosor);
        float sU = pasoU * aPx, sP = paso * aPx, w;
        if (vuelta < 0.5) w = tanda < 0.5 ? 1.0 : 0.0;
        else { float x = smoothstep(0.35, 0.6, sU); w = (tanda < 0.5 ? 1.0 - x : x) * min(1.0, sP / 0.5) * realce; }
        vC = c * on * w;
      }`,
    fragmentShader: `varying vec3 vC; void main(){ if (dot(vC, vC) < 1e-6) discard; vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(q)); gl_FragColor = vec4(vC * a, 1.0); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3; pts.visible = false; pts.position.copy(P0);
  return { obj: pts, U };
}

// tres destellos: el satélite (blanco dorado), la pregunta (azul) y la respuesta (oro)
function crearBrillos() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  geo.setAttribute('col', new THREE.BufferAttribute(new Float32Array(9), 3));
  geo.setAttribute('tam', new THREE.BufferAttribute(new Float32Array(3), 1));
  const U = { pr: { value: window.PR || 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 col; attribute float tam; uniform float pr; varying vec3 vC;
      void main(){ vC = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = tam * pr; }`,
    fragmentShader: `varying vec3 vC; void main(){ if (dot(vC, vC) < 1e-6) discard; vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
      float a = exp(-r * r * 50.0) * 5.0 + exp(-r * 6.5) * 0.55 + max(0.0, 1.0 - abs(q.x) * 55.0) * max(0.0, 1.0 - r) * 0.45 + max(0.0, 1.0 - abs(q.y) * 55.0) * max(0.0, 1.0 - r) * 0.45;
      gl_FragColor = vec4(vC * a, 1.0); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; pts.visible = false;
  const set = (i, p, col, k, tam) => {
    geo.attributes.position.setXYZ(i, p.x, p.y, p.z); geo.attributes.col.setXYZ(i, col[0] * k, col[1] * k, col[2] * k); geo.attributes.tam.setX(i, tam);
    geo.attributes.position.needsUpdate = geo.attributes.col.needsUpdate = geo.attributes.tam.needsUpdate = true;
  };
  return { obj: pts, set };
}

export async function preparar(k) {
  K = k; M = K.M; F = K.F; FIN = K.FIN;
  const W = T1.mundo1(); Q1 = W.Q; P0 = W.P0;
  MAD = V(0, K.RT + 0.3, 0);                     // Madrid, justo debajo (tramo1.js gira la Tierra para que así sea)
  CONJ = crearConjunto(K.MT); K.scene.add(CONJ.grupo); K.HUDS.push(CONJ.grupo);
  CIFRAS = await crearCifras(); K.scene.add(CIFRAS.grupo); K.HUDS.push(CIFRAS.grupo);
  CIUDAD = crearCiudad(); K.LEJOS.add(CIUDAD.obj); K.HUDS.push(CIUDAD.obj);
  HILO = crearHilo(); K.LEJOS.add(HILO.obj); K.HUDS.push(HILO.obj);
  BRILLOS = crearBrillos(); K.LEJOS.add(BRILLOS.obj); K.HUDS.push(BRILLOS.obj);
}

// ------------------------------------------------------------------ cámara: a dónde mira (km, LEJOS), desde qué dirección, a qué distancia (km)
const cam = (mir, dir, dist, fov, up = UP) => ({ mir, dir: dir.clone().normalize(), dist, fov, up });
const aM = p => p.clone().sub(P0).multiplyScalar(1000);          // km (LEJOS) → m (CERCA)
const GIRO_W = (typeof window !== 'undefined' && window.GIRO_W) || 0.065;   // (ancho del giro hacia Madrid en la caída; ver «la caída»)

export function dirige(t, r, k) {
  K = k;
  const { sm, cl, lerp, eio, zoom, et, ventana } = K;
  const A = K.P.armario;
  const ini = tramo.desde(M, F);

  // ---- tiempos (de las marcas de la voz)
  const tAbre = M.sube - 0.1;                   // se abre la cofia
  const tDive = M.preguntas - 1.0;              // la cámara cae hacia Madrid
  const tCity = M.preguntas - 0.12;             // ya sobre la ciudad
  const tSube = M.preguntas + 0.3;              // sale la pregunta
  const tLlega = M.ia2 + 0.5;                   // llega al satélite: destello
  const tBaja0 = tLlega + 0.2, tBaja1 = M.arriba2 + 0.55;   // la respuesta baja
  const tPush = Math.max(tBaja1 + 0.05, F[9][0] - 0.3), tPushFin = tPush + 1.5;
  // (se apaga de golpe justo antes del bucle: el fotograma 0 está apagado y tramo1.js enciende la ola a los 0,1 s; si se apagaba en
  // tDespliega + 1,4, el bucle pasaba más de 1 s a oscuras)
  const tDespliega = tPushFin - 0.1, tPuertas = tDespliega + 1.0, tApaga = FIN - 0.45;

  r.P0 = P0.clone(); r.Q = Q1;
  // las luces de las ciudades de la textura (borrosas de cerca): bajan sobre Madrid (allí mandan los puntos de crearCiudad) y vuelven
  r.luces = 1 - 0.97 * sm(t, tDive + 0.3, tCity) + 0.6 * sm(t, tSube, tSube + 0.8) + 0.37 * sm(t, tPush, tPushFin);
  // el Sol: asomando por el borde en la cofia (dora la caja); se esconde mientras estamos abajo (en el bucle vuelve a estar escondido)
  const el = -19.35 - 4.05 * sm(t, tDive + 0.2, tCity + 0.5);
  r.SOL = K.solDir(8, el);
  r.sombra = { centro: V(0, 0, 0), radio: 3.2 };
  r.mb = 6;
  r.relleno = T1.RELLENO;                        // (la misma luz de relleno que el principio: bucle)

  // ---- la pregunta y la respuesta (posición en el hilo)
  const uQ = t < tSube ? 0 : (() => { const x = cl((t - tSube) / (tLlega - tSube)); return x * x * (3 - 2 * x); })();
  const uR = 1 - sm(t, tBaja0, tBaja1);
  const enHilo = u => MAD.clone().lerp(P0, u);

  // ---- las cámaras de cada momento
  const dirA = V(0.95, 0.28, -0.2);              // desde el sur, algo por encima: el Sol (este-sureste) a la derecha y detrás; al fondo, el borde norte
  const camA = s => { const kk = cl((s - ini) / (tDive - ini)); return cam(P0.clone().add(V(0, 0.35e-3, 0)), dirA.clone().applyAxisAngle(UP, R2D(lerp(-8, 10, kk))), lerp(9.2, 7.6, eio(kk)) / 1000, 34); };
  const dirC1 = V(0.3, 0.78, 0.55);              // sobre Madrid, desde el oeste (+z) y algo al sur
  const camC1 = s => { const kk = cl((s - tCity) / 1.2); return cam(MAD.clone(), dirC1.clone().applyAxisAngle(UP, R2D(-6 * kk)), lerp(300, 270, kk), 40); };
  const dirC2 = V(0.3, 0.14, 0.94);              // de lado, desde el oeste: el amanecer al fondo (este)
  const camC2 = s => {
    const u = s < tBaja0 ? uQ : uR, kk = cl((s - tSube) / (tPush - tSube));
    return cam(MAD.clone().add(V(0, 150 + 160 * u, 0)), dirC2.clone().applyAxisAngle(UP, R2D(lerp(-4, 5, kk))), lerp(880, 830, kk), 40);
  };
  // (con el armario ya abierto, el final se quedaba quieto 1,6 s: la cámara rodea el armario 16° en sentido contrario a su giro y se frena
  // justo en el encuadre del fotograma 0, sin velocidad propia, así el bucle no se nota)
  const giroFin = s => R2D(16) * (1 - sm(s, tPushFin - 0.5, FIN));
  const camKS = s => {
    const [px, py, pz, mx, my, mz, fov] = T1.camaraIni(s - FIN);
    const p = V(px, py, pz), m = V(mx, my, mz);
    return cam(P0.clone().addScaledVector(m, 0.001), p.clone().sub(m).applyAxisAngle(UP, giroFin(s)), p.distanceTo(m) / 1000, fov);
  };

  let c, mirOff = 0;
  if (t < tDive) {
    c = camA(t);
    // entrada: barrido que baja del negro del espacio
    const kw = cl((t - ini) / 0.32);
    // (0,45: la punta de la cofia asoma con ≈ 0,40 × la distancia; con 3,2 y con 0,8 había 0,2 y 0,1 s de negro antes de que entrara)
    if (kw < 1) { mirOff = c.dist * 0.45 * (1 - kw) * (1 - kw); r.mb = 8; }
  } else if (t < tCity) {
    // la caída: la cámara se aleja de la caja en línea recta hacia su sitio sobre Madrid (≈ 230 km de altura: siempre bajando, sin
    // pasar más cerca de la textura borrosa), con el avance en logaritmos (de metros a cientos de km); primero mira a la caja que se
    // queda atrás y después gira hacia la ciudad
    const a = camA(tDive), b = camC1(tCity), kk = cl((t - tDive) / (tCity - tDive));
    const pA = a.mir.clone().addScaledVector(a.dir, a.dist), pB = b.mir.clone().addScaledVector(b.dir, b.dist);
    const R0 = pA.distanceTo(pB) / a.dist, g = (Math.exp(Math.log(R0) * eio(kk)) - 1) / (R0 - 1);
    // (el giro hacia la ciudad empieza cuando la caja aún se ve: con sm(g, 0,002, 0,35) quedaban 10 fotogramas negros a 60 fps entre la
    // caja ya invisible y las luces; la inclinación crece ≈ 4,6·g / w² rad y la Tierra entra a ≈ 30°: con w = 0,065, 2 fotogramas)
    const p = pA.clone().lerp(pB, g), mir = a.mir.clone().lerp(b.mir, sm(g, 0, GIRO_W));
    c = cam(mir, p.clone().sub(mir), p.distanceTo(mir), lerp(a.fov, b.fov, sm(g, 0.01, 0.5)));
    r.mb = 8;
  } else if (t < tPush) {
    // sobre la ciudad → de lado (sube la pregunta, baja la respuesta)
    const a = camC1(t), b = camC2(t), kk = sm(t, tSube - 0.15, tSube + 0.75);
    c = cam(a.mir.clone().lerp(b.mir, kk), a.dir.clone().lerp(b.dir, kk), Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), kk)), lerp(a.fov, b.fov, kk));
  } else {
    // vuelta al satélite y al encuadre del fotograma 0 (las primeras claves de tramo1.js, con el tiempo t − FIN)
    const b = camKS(t);
    if (t < tPushFin) {
      const a = camC2(tPush), kk = cl((t - tPush) / (tPushFin - tPush));
      const dist = zoom(a.dist, b.dist, kk), kl = Math.log(a.dist / dist) / Math.log(a.dist / b.dist);
      c = cam(a.mir.clone().lerp(b.mir, sm(kk, 0.0, 0.35)), a.dir.clone().lerp(b.dir, sm(kl, 0.2, 0.9)), dist, lerp(a.fov, b.fov, sm(kl, 0.3, 1)));
      r.mb = 8;
      r.cercaL = Math.min(1, Math.max(0.005, dist * 0.3));   // (el hilo pasa a menos de 1 km de la cámara: que no lo corte el plano cercano)
    } else c = b;
  }
  const pCam = c.mir.clone().addScaledVector(c.dir, c.dist);
  const mCam = c.mir.clone().addScaledVector(UP, mirOff);
  K.camara(aM(pCam), aM(mCam), c.fov, c.up);
  const distM = c.dist * 1000;
  K.rango(Math.max(1, distM));

  // ---- la cofia, la caja y las cifras (solo de cerca)
  const cerca = t < tDive + 0.5;
  const qC = new THREE.Quaternion().setFromEuler(new THREE.Euler(R2D(-14), Math.atan2(dirA.x, dirA.z) - Math.PI / 2 + R2D(8), R2D(10), 'YXZ'));
  if (cerca) {
    CONJ.grupo.visible = true; CONJ.grupo.quaternion.copy(qC); CONJ.grupo.position.set(0, -0.15, 0);
    // las dos mitades: giran sobre su bisagra de abajo y luego se sueltan y se alejan girando
    const kA = cl((t - tAbre) / 0.55), th = R2D(62) * eio(kA);
    const suelta = Math.max(0, t - (tAbre + 0.55));
    for (const [piv, lado] of [[CONJ.A, 1], [CONJ.B, -1]]) {
      piv.rotation.set(0, 0, -lado * (th + R2D(38) * suelta));
      piv.position.set(lado * (CONJ.R + 1.6 * suelta + 0.4 * suelta * suelta), CONJ.y0 - 0.25 * suelta, lado * 0.12 * suelta);
    }
    CIFRAS.grupo.visible = true;
    // encima de la caja (cuando ya se han apartado las dos mitades)
    const dr = V(1, 0, 0).applyQuaternion(K.cam.quaternion);
    CIFRAS.grupo.position.set(0, 1.3 + 0.45 * sm(t, tAbre + 0.3, tDive + 0.6), 0).addScaledVector(dr, 0.04);
    CIFRAS.grupo.quaternion.copy(K.cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(UP, R2D(-14)));
    CIFRAS.cifras.forEach((cf, i) => {
      const x = cl((t - (M.anio - 0.06 + i * 0.07)) / 0.28);
      const s = x <= 0 ? 0.0001 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);   // sale con un pequeño rebote
      cf.scale.setScalar(Math.max(0.0001, s)); cf.rotation.y = (1 - x) * 1.2;
    });
  }
  // la caja (el armario plegado): dentro de la cofia, sale despacio; al final, el armario del fotograma 0
  if (A) {
    A.grupo.visible = true;
    if (t < tPush) {
      const sale = sm(t, tAbre + 0.3, tDive + 0.6) * 0.55;
      const slot = CONJ.hueco.clone().add(V(0, 0.55 + sale, 0));
      const cajaL = A.anclas && A.anclas.caja ? A.anclas.caja.clone() : V(0, 0, 0);
      A.grupo.quaternion.copy(qC).multiply(new THREE.Quaternion().setFromAxisAngle(UP, sale * 0.5));
      A.grupo.position.copy(slot.applyQuaternion(qC).add(CONJ.grupo.position)).sub(cajaL.applyQuaternion(A.grupo.quaternion));
      A.set({ encendidos: 0, contados: 0, brillo: 1, puertas: 1, cables: t - FIN, pliegue: 1, fantasma: 0 });
    } else {
      A.grupo.quaternion.copy(T1.giroIni(t - FIN)); A.grupo.position.set(0, 0, 0);
      A.set({ encendidos: 72 * (1 - sm(t, tApaga, tApaga + 0.3)), contados: 0, brillo: 1 + 1.5 * (1 - sm(t, tPush, tPush + 0.5)),
        puertas: 1, cables: t - FIN, pliegue: 1 - sm(t, tDespliega, tDespliega + 1.3), fantasma: 0 });
    }
    A.grupo.visible = distM < 60000 && (t < tDive + 0.5 || t >= tPush);
  }

  // ---- lo de lejos: la ciudad, el hilo, el satélite como punto de luz, la pregunta y la respuesta
  if (t >= tDive) {
    const dMad = pCam.distanceTo(MAD);
    CIUDAD.obj.visible = true; CIUDAD.U.k.value = 0.7 * Math.min(1.2, Math.pow(280 / dMad, 0.85)) * sm(t, tDive + 0.2, tCity);
    HILO.obj.visible = true;
    HILO.U.q.value = t < tSube ? -1 : uQ; HILO.U.rr.value = t < tBaja0 ? 2 : uR;
    // en la vuelta (frase 9) el hilo de oro se queda encendido: la cámara sube por él hasta el satélite y se apaga cuando ya se ve la caja
    const vuelta = t >= tPush;
    HILO.U.vuelta.value = vuelta ? 1 : 0;
    HILO.U.on.value = vuelta ? sm(distM, 15, 70) : sm(c.dist, 40, 220);
    BRILLOS.obj.visible = true;
    const flash = Math.max(0, 1 - Math.abs(t - tLlega) / 0.18);
    // el punto de luz del satélite sigue hasta que la caja ya se ve (a 40 m ocupa ≈ 2 % del alto); en la vuelta, más fuerte y hasta más cerca
    const kPunto = vuelta ? sm(distM, 15, 150) : sm(distM, 40, 2500), kV = vuelta ? sm(t, tPush, tPush + 0.35) : 0;
    BRILLOS.set(0, P0, [1.0, 0.92, 0.76], (0.8 + 4.0 * flash + 1.8 * kV) * kPunto, 30 + 30 * flash + 24 * kV);
    const pulso = 0.6 + 0.4 * Math.sin((t - tCity) * 18.0);
    const kq = t < tSube ? sm(t, tCity, tCity + 0.15) * pulso : (t < tLlega ? 1 : 0);
    BRILLOS.set(1, enHilo(uQ), [0.6, 0.82, 1.0], 1.4 * kq, 26);
    BRILLOS.set(2, enHilo(uR), [1.0, 0.72, 0.3], t >= tBaja0 && t < tBaja1 + 0.15 ? 1.6 : 0, 30);
    if (flash > 0) r.exposicion = 1 + 0.25 * flash;
    // rótulos
    et(r, { txt: 'TU PREGUNTA', sub: 'desde tu móvil', ancla: aM(enHilo(uQ)), dx: 0.12, dy: 0.16, op: ventana(t, tCity + 0.1, tLlega - 0.1, 0.15), fr: 0.44, punto: true, linea: true });
    et(r, { txt: 'LA RESPUESTA', ancla: aM(enHilo(uR)), dx: 0.05, dy: -0.1, op: ventana(t, tBaja0 + 0.1, tBaja1, 0.15), fr: 0.44, punto: true, linea: true });
  }
  return r;
}
