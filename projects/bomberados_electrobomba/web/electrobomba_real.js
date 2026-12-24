// «¿Se para sola?» — LA ELECTROBOMBA (Adrián, ficha «JUEVES 24» en Notion). Una sola cámara que no para, sin cortes, con
// el mismo estilo que «¿Cóncavo o convexo?» (dentro de la máquina → sale con el agua → el mundo real):
//  1 · DENTRO de la electrobomba sumergible, debajo del rodete axial, mirándolo (primer fotograma = portada); al oír «garaje
//      inundado» sale de espaldas por una ranura de la rejilla.
//  2 · «sin agua, ¿seguirá girando o se parará sola?»: sube, sale del agua y se aleja: el garaje inundado entero (columnas
//      con la marca del agua, tubos de luz reflejados, el coche medio hundido, la rampa con la luz de la calle).
//  3–8 · «📋 LO QUE SALE EN EXAMEN» (1/6 … 6/6): el motor eléctrico (rayos X: la camisa transparente, el bobinado de cobre,
//      el ⚡ por el cable), lejos / sin ventilación, sumergible / de superficie, achique (sube la rampa: la manguera echa el agua
//      al imbornal de la calle; bomberos y vecinos), velocidad siempre igual (no se regula), entrada y salida axial (flechas
//      por el eje) y bajas presiones (el manómetro).
//  9 · «¿y cuando falta líquido?»: el nivel baja (pasa por delante de la cámara), la BOYA cae, clic: el rodete se para y la
//      manguera deja de echar agua. «B · SE PARA SOLA ✓».
//  10 · sale por la rampa a la calle; el móvil ENTERO con una pregunta tipo examen, y dentro del mismo móvil se abre el temario
//      Élite organizado por temas; placa ÉLITE BOMBEROS, «TODO EL MATERIAL ORGANIZADO», 75 €.
// Cámara a ≥ 2,5 m de las personas. Nada atraviesa nada. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { construirCalle, cordon, hP, SY, PORTAL, BALC, yPiso } from '../../bomberados_diametros/web/calle.js';
import { racor, orientaRacor } from '../../bomberados_diametros/web/equipo.js';
import { angMix } from '../../bomberados_diametros/web/mov.js';
import { makeElectrobomba, B as EB, inclinacionBoya, makeBombaSuperficie, makeGenerador, texBurbuja, texMota, MANO_A0, MANO_A1 } from './bomba.js';
import { construirGaraje, construirPuerta, yR, pendienteR, GY, HC, RX0, RX1, COLS } from './garaje.js';
import { keysCamara } from './camara.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ------------------------------------------------------------------ la niebla del AGUA (por fragmento)
// Solo la parte del rayo cámara → punto que va por DEBAJO del nivel del agua se enturbia (y un poco de bruma en el aire de la
// calle). Usa THREE.Fog con sus uniformes: near = altura del agua (m), far = turbidez bajo el agua (1/m). Así la cámara cruza
// la superficie sin ningún salto.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogW = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n\t#ifdef FOG_EXP2\n\t\tuniform float fogDensity;\n\t#else\n\t\tuniform float fogNear;\n\t\tuniform float fogFar;\n\t#endif\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
	float fyc = cameraPosition.y, fyf = vFogW.y, fL = fogNear;
	float flo = min( fyc, fyf ), fhi = max( fyc, fyf );
	float ffr = ( fhi - flo < 1e-4 ) ? step( fyf, fL ) : clamp( ( fL - flo ) / ( fhi - flo ), 0.0, 1.0 );
	float fdd = length( vFogW - cameraPosition );
	float fA = ( 1.0 - exp( -0.0032 * fdd * ( 1.0 - ffr ) ) ) * smoothstep( -1.0, 0.5, fyc );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 0.58, 0.64, 0.69 ), fA );
	float fW = 1.0 - exp( - fogFar * fdd * ffr );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fW );
#endif`;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 400);
scene.add(cam);                                   // el móvil y el velo van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros): la calle de diametros (fachada en z = 0);
// el garaje debajo del bloque (garaje.js), la puerta y la rampa en x ∈ [4,6; 7,4]; la electrobomba al pie de la rampa
const PBW = V(6.0, GY, -14.6), PROT = Math.PI / 2;      // la electrobomba (su +X local, la ranura de salida, mira a −Z)
const IMB = V(4.8, 0.0, 3.76);                           // el imbornal de la calle (la rejilla del desagüe)
const ABP = V(12.0, 0, 5.55), AROT = Math.PI;            // la autobomba: el frente hacia −X, su costado derecho a la acera
const GENP = V(8.65, SY, 1.0);                           // el grupo electrógeno, en la acera
const PSZ = -8.2, PSX = 5.25;                            // la bomba de superficie, en la rampa seca (a la izquierda)
let E, AB, CALLE, GAR, PTA, PB, PS, GEN, PH, VELO, FRENTE, LUZAZUL, CHD, ESPUMA, BUR, MOT, REFL, CABLE, MANG, ROLLO, AGUA_INF;
const TECHO = [];
let BH, BC, BA;
const CUR = [], AZUL = [], ARRIBA = [], ABAJO = [], LUZ_G = [];
const M_B = new THREE.Matrix4(), M_Bi = new THREE.Matrix4(), Q_B = new THREE.Quaternion(), Q_Bi = new THREE.Quaternion();
const P2W = (x, y, z) => V(x, y, z).applyMatrix4(M_B);
const DIRB = v => v.clone().transformDirection(M_B);
const A2W = (x, y, z) => AB.localToWorld(V(x, y, z));
const BW = (x, y, z) => PBW.clone().add(V(x, y, z));
const gG = (x, z) => (z >= -0.3 ? hP(x, z) : (x > RX0 - 0.02 && x < RX1 + 0.02 && z > -13.3) ? yR(z) : GY);   // el suelo
const W = {};

// ------------------------------------------------------------------ el chorro de agua (de alabes) y sus gotas
const MAT_AGUA = () => new THREE.MeshPhysicalMaterial({ color: 0xdcecf6, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6, depthWrite: false });
let _vetas = null;
function texVetas() {
  if (_vetas) return _vetas;
  const Wd = 128, H = 512, c = lienzo(Wd, H), x = c.getContext('2d');
  x.fillStyle = 'rgb(150,150,150)'; x.fillRect(0, 0, Wd, H);
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 140; i++) {
    const cx = r() * Wd, cy = r() * H, L = 30 + r() * 190, w = 1.5 + r() * 5, claro = r() < 0.72;
    for (const ox of [-Wd, 0, Wd]) for (const oy of [-H, 0, H]) {
      const gr = x.createLinearGradient(0, cy + oy - L / 2, 0, cy + oy + L / 2), col = claro ? '255,255,255' : '40,40,40', a = claro ? 0.55 + 0.4 * r() : 0.45;
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.fillRect(cx + ox - w / 2, cy + oy - L / 2, w, L);
    }
  }
  _vetas = new THREE.CanvasTexture(c); _vetas.wrapS = _vetas.wrapT = THREE.RepeatWrapping; return _vetas;
}
class Chorro {
  constructor(o = {}) {
    const NS = this.NS = o.NS ?? 40, NR = this.NR = o.NR ?? 12;
    this.r0 = o.r0 ?? 0.02; this.r1 = o.r1 ?? 0.05;
    this.pos = new Float32Array(NS * (NR + 1) * 3); this.nor = new Float32Array(NS * (NR + 1) * 3);
    const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.uv = new Float32Array(NS * (NR + 1) * 2); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, MAT_AGUA()); this.mesh.material.map = texVetas(); this.mesh.material.alphaMap = texVetas(); this.mesh.frustumCulled = false; this.mesh.renderOrder = 25; this.mesh.castShadow = false;
    if (o.espuma) { const m = this.mesh.material; m.color.setHex(0xf4f1e8); m.opacity = 1.0; m.roughness = 0.55; m.clearcoat = 0.2; m.envMapIntensity = 0.7; }
    this.NG = o.NG ?? 40; this.gs = o.gotas ?? 0.012;
    this.gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), MAT_AGUA(), this.NG); this.gotas.frustumCulled = false; this.gotas.count = 0; this.gotas.castShadow = false;
    this.gotas.material.opacity = 0.8;
  }
  add(scene) { scene.add(this.mesh, this.gotas); return this; }
  set(t, O, D, v, t0, t1, tmax, camP, o = {}) {
    const g = V(0, -9.8, 0), NS = this.NS, NR = this.NR;
    const tf = cl(t - t0, 0, tmax), tc = t1 == null ? 0 : cl(t - t1, 0, tf);
    const vis = tf > tc + 0.004; this.mesh.visible = vis;
    const en = (tau, out) => out.copy(O).addScaledVector(D, v * tau).addScaledVector(g, 0.5 * tau * tau);
    if (vis) {
      const p = V(), tg = V(), sd = V(), up = V(), pp = V(1, 0, 0);
      for (let i = 0; i < NS; i++) {
        const tau = mx(tc, tf, i / (NS - 1)); en(tau, p);
        tg.copy(D).multiplyScalar(v).addScaledVector(g, tau).normalize();
        sd.crossVectors(tg, UP); if (sd.lengthSq() < 1e-6) sd.copy(pp); sd.normalize(); pp.copy(sd); up.crossVectors(sd, tg).normalize();
        const kk = tau / tmax, r = mx(this.r0, this.r1, Math.sqrt(kk)) * (1 + 0.12 * Math.sin(tau * 37 + t * 23)) * (i === 0 && tc > 0 ? 0.3 : 1) * (i === NS - 1 ? 0.55 : 1);
        for (let j = 0; j <= NR; j++) {
          const a = j / NR * TAU, c = Math.cos(a), s = Math.sin(a), q = (i * (NR + 1) + j) * 3;
          const ry = r * (1 + 0.15 * Math.sin(a * 3 + tau * 19 + t * 11));
          this.pos[q] = p.x + (sd.x * c + up.x * s) * ry; this.pos[q + 1] = p.y + (sd.y * c + up.y * s) * ry; this.pos[q + 2] = p.z + (sd.z * c + up.z * s) * ry;
          this.nor[q] = sd.x * c + up.x * s; this.nor[q + 1] = sd.y * c + up.y * s; this.nor[q + 2] = sd.z * c + up.z * s;
          const qu = (i * (NR + 1) + j) * 2; this.uv[qu] = j / NR * 2; this.uv[qu + 1] = (t - tau) * v / 0.45;
        }
      }
      const G = this.mesh.geometry; G.attributes.position.needsUpdate = true; G.attributes.normal.needsUpdate = true; G.attributes.uv.needsUpdate = true;
    }
    let n = 0; const m = new THREE.Matrix4(), p = V(), sp = o.spray ?? 1;
    for (let i = 0; i < this.NG && vis; i++) {
      const per = 0.5 + rnd(i * 3.1) * 0.4, fase = rnd(i * 7.7) * per, a = ((t - t0 + fase) % per + per) % per;
      const tb = t - a;
      if (tb < t0 || (t1 != null && tb > t1) || a > tmax) continue;
      const tau = Math.min(tmax, rnd(i * 1.3) * tmax + a);
      if (tau > tf) continue;
      en(tau, p);
      const lat = V(rnd(i * 2.1) - 0.5, rnd(i * 4.3) - 0.3, rnd(i * 5.9) - 0.5).multiplyScalar(0.9 * sp * (0.4 + tau / tmax));
      p.addScaledVector(lat, a);
      if (camP && p.distanceTo(camP) < 0.08) continue;
      const s = this.gs * (0.5 + rnd(i * 9.9));
      m.makeScale(s, s * 1.4, s).setPosition(p); this.gotas.setMatrixAt(n++, m);
    }
    this.gotas.count = n; this.gotas.instanceMatrix.needsUpdate = true; this.gotas.visible = n > 0;
  }
}

// ------------------------------------------------------------------ tubos (manguera, cable) por puntos del mundo
function tubo(pts, r, mat, paso = 0.07, radial = 10) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = c.getLength();
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, Math.ceil(L / paso)), r, radial, false), mat);
  m.castShadow = true; m.receiveShadow = true; m.userData.curva = c; m.userData.L = L; return m;
}

// ------------------------------------------------------------------ el móvil (el de alabes, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(s, 6), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.material.fog = false; } });
  return { group: G, tex, x };
}
function texCielo() {
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function texEstria() {     // la mancha del reflejo de un tubo en el agua: blanca en el centro, bordes suaves
  const c = lienzo(32, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 32, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 128);
  x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, 0, 128);
  h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.15, 'rgba(0,0,0,1)'); h.addColorStop(0.85, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 32, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texPulso() {      // el ⚡ que corre por el cable: una banda clara cada periodo
  const c = lienzo(256, 4), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 4);
  const g = x.createLinearGradient(96, 0, 160, 0); g.addColorStop(0, '#000'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(96, 0, 64, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function texEspuma() {     // la espuma del agua que cae en la rejilla: manchas blancas, más densas en el centro
  const c = lienzo(256, 256), x = c.getContext('2d'); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), 0.7) * 120, X = 128 + Math.cos(a) * d, Y = 128 + Math.sin(a) * d, R2 = 3 + r() * 11 * (1 - d / 150);
    x.beginPath(); x.arc(X, Y, Math.max(1.5, R2), 0, TAU); x.fillStyle = `rgba(245,246,240,${(0.25 + 0.6 * r()) * (1 - d / 135)})`; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function texEspiral() {    // manguera de aspiración: gris con la espiral clara
  const c = lienzo(64, 64), x = c.getContext('2d'); x.fillStyle = '#4a4e53'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#c9ccd0'; for (let i = -1; i < 3; i++) { x.save(); x.translate(i * 32, 0); x.beginPath(); x.moveTo(0, 64); x.lineTo(10, 64); x.lineTo(42, 0); x.lineTo(32, 0); x.closePath(); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ build
let CIELO = null, SOL0 = 1;
const AGUA_COL = new THREE.Color(0x33402f), FONDO_DENTRO = new THREE.Color(0x2a3a2f);
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 52, sombraRes: 2048 });
  const quiero = Math.atan2(0.55, 0.83), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(6, 0, -5.5));
  SOL0 = E.sol.intensity;
  scene.fog = new THREE.Fog(AGUA_COL, GY + 0.8, 0.75);
  CIELO = texCielo(); scene.background = CIELO;
  // ---- ARRIBA: la calle (sin tocar calle.js: el hueco de la puerta y el cierre de x = 6 se cambian aquí)
  const n0 = scene.children.length;
  CALLE = await construirCalle(scene, renderer);
  CALLE.luzVest.visible = false; CALLE.luzB.visible = false; CALLE.brillo.visible = false;
  abrirPuerta();
  AB = R.autobomba({ luces: true }); AB.position.copy(ABP); AB.rotation.y = AROT; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 12, 2); LUZAZUL.position.copy(A2W(3.75, 3.2, 0)); scene.add(LUZAZUL);
  GEN = makeGenerador(); GEN.G.position.copy(GENP); GEN.G.rotation.y = -Math.PI / 2; scene.add(GEN.G); GEN.G.updateMatrixWorld(true);
  W.enchufe = GEN.G.localToWorld(GEN.enchufe.clone());
  cordon(scene, [V(2.0, SY, 13.95), V(3.7, SY, 13.95), V(5.4, SY, 13.95), V(7.1, SY, 13.95), V(8.7, SY, 13.95)]);
  await personas();
  for (const o of scene.children.slice(n0)) if (!o.isLight && o !== cam) ARRIBA.push(o);
  // ---- la puerta (marco, persiana subida) y el imbornal: siempre a la vista
  PTA = construirPuerta(scene, IMB);
  // ---- ABAJO: el garaje, la rampa, la electrobomba, la manguera, el cable, la bomba de superficie
  GAR = construirGaraje(); scene.add(GAR.G); ABAJO.push(GAR.G);
  for (const L of [...GAR.LUCES, GAR.LUZR]) { scene.add(L); LUZ_G.push(L); }
  GAR.G.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o !== GAR.agua) o.material.envMapIntensity = 0.1; });
  GAR.agua.material.envMapIntensity = 0.12;
  // bajo el agua: la cara de abajo de la superficie, opaca (como un espejo turbio), y fuera lo que está entero por encima
  AGUA_INF = new THREE.Mesh(GAR.agua.geometry, new THREE.MeshStandardMaterial({ color: 0x6f8a78, roughness: 0.18, metalness: 0.0, normalMap: GAR.ondas, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.BackSide, envMapIntensity: 0.25 }));
  AGUA_INF.position.copy(GAR.agua.position); AGUA_INF.renderOrder = -1; AGUA_INF.visible = false; GAR.G.add(AGUA_INF);
  GAR.G.updateMatrixWorld(true);
  for (const o of GAR.G.children) { if (o === GAR.agua || o === AGUA_INF) continue; const b = new THREE.Box3().setFromObject(o); if (b.min.y > GY + 0.86) TECHO.push(o); }
  // el filtrado anisótropo (8) cuesta mucho en el suelo y el techo del garaje, que se ven de refilón: 2 abajo, 4 en la calle
  const aniso = (raiz, n, salvo) => raiz.traverse(o => { if (!o.isMesh || (salvo && salvo(o))) return; for (const m of [].concat(o.material)) for (const kk of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (m && m[kk] && m[kk].anisotropy > n) { m[kk].anisotropy = n; m[kk].needsUpdate = true; } });
  aniso(GAR.G, 2); aniso(PTA.G, 2);
  // el hormigón del garaje es muy rugoso: sin mapa de rugosidad ni de oclusión (dos lecturas de textura menos por píxel)
  GAR.G.traverse(o => { if (!o.isMesh || o === GAR.agua || o === AGUA_INF) return; const m = o.material; if (m && m.isMeshStandardMaterial && m.roughnessMap) { m.roughnessMap = null; m.aoMap = null; m.roughness = Math.max(m.roughness, 0.85); m.needsUpdate = true; } });
  const gente = new Set(); for (const P of [BH, BC, BA, ...CUR]) P.G.traverse(o => gente.add(o));
  for (const o of ARRIBA) aniso(o, 4, m => gente.has(m));
  PB = makeElectrobomba({ ranura: 0, boya: Math.PI / 2, manometro: 0.82, prensa: -2.62, asa: 2.39 });
  PB.G.position.copy(PBW); PB.G.rotation.y = PROT; scene.add(PB.G); ABAJO.push(PB.G);
  PB.G.updateMatrixWorld(true); M_B.copy(PB.G.matrixWorld); M_Bi.copy(M_B).invert(); Q_B.setFromRotationMatrix(M_B); Q_Bi.copy(Q_B).invert();
  for (const m of Object.values(PB.mats)) if (m.isMeshStandardMaterial) m.envMapIntensity = 0.55;
  FRENTE = new THREE.PointLight(0xffe6c2, 0, 0.9, 2); FRENTE.castShadow = false; scene.add(FRENTE); LUZ_G.push(FRENTE);
  mangueras();
  // burbujas (en el marco de la bomba) y motas de suciedad en el agua (en el mundo): planos que miran a la cámara
  BUR = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texBurbuja(), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }), 90);
  BUR.count = 0; BUR.frustumCulled = false; BUR.renderOrder = 20; PB.G.add(BUR);
  MOT = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texMota(), color: 0xb9b08c, transparent: true, depthWrite: false, opacity: 0.55 }), 260);
  MOT.count = 0; MOT.frustumCulled = false; MOT.renderOrder = 19; scene.add(MOT); ABAJO.push(MOT);
  // los reflejos de los tubos en el agua: manchas sobre la superficie, donde la cámara vería el tubo reflejado
  REFL = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texEstria(), color: 0xc9dcd6, transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }), GAR.TUBOS.length);
  REFL.count = 0; REFL.frustumCulled = false; REFL.renderOrder = 11; scene.add(REFL); ABAJO.push(REFL);
  // el chorro de la manguera en el imbornal
  CHD = new Chorro({ r0: 0.03, r1: 0.055, NS: 28, NG: 48, gotas: 0.011, espuma: true }).add(scene);
  ESPUMA = new THREE.Mesh(new THREE.CircleGeometry(0.21, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texEspuma(), transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  ESPUMA.position.set(W.finM.x - 0.3, 0.008, W.finM.z + 0.14); ESPUMA.renderOrder = 4; scene.add(ESPUMA);
  ARRIBA.push(CHD.mesh, CHD.gotas, ESPUMA);
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}
// el hueco de la puerta del garaje en la fachada de calle.js (x ∈ [4,6; 7,4]) y fuera el cierre y su marco de x = 6
function abrirPuerta() {
  const yB = yPiso(BALC.f), yT = CALLE.yT;
  const HU = [{ x0: PORTAL.x - PORTAL.w / 2, x1: PORTAL.x + PORTAL.w / 2, y0: SY - 0.01, y1: SY + PORTAL.h }, { x0: BALC.x - BALC.w / 2, x1: BALC.x + BALC.w / 2, y0: yB + 0.02, y1: yB + BALC.h },
    { x0: RX0, x1: RX1, y0: SY - 0.01, y1: SY + HC }];
  for (const o of scene.children) {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'ShapeGeometry') continue;
    o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
    if (Math.abs(b.min.x + 15) > 0.01 || Math.abs(b.max.x - 15) > 0.01 || Math.abs(b.min.z) > 0.01 || Math.abs(b.max.z) > 0.01) continue;
    const sh = new THREE.Shape(); sh.moveTo(-15, -0.2); sh.lineTo(15, -0.2); sh.lineTo(15, yT); sh.lineTo(-15, yT); sh.lineTo(-15, -0.2);
    for (const h of HU) { const p = new THREE.Path(); p.moveTo(h.x0, h.y0); p.lineTo(h.x0, h.y1); p.lineTo(h.x1, h.y1); p.lineTo(h.x1, h.y0); p.lineTo(h.x0, h.y0); sh.holes.push(p); }
    const g = new THREE.ShapeGeometry(sh, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.0, uv.getY(i) / 2.0);
    o.geometry.dispose(); o.geometry = g; W.muro = o; break;
  }
  const M = new THREE.Matrix4(), p = V(), q = new THREE.Quaternion(), s = V(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const o of scene.children) {
    if (!o.isInstancedMesh) continue; let tocado = false;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); if (Math.abs(p.x - 6) < 0.02 && Math.abs(p.y - (SY + 1.45)) < 0.02 && p.z > 0 && p.z < 0.06) { o.setMatrixAt(i, Z); tocado = true; } }
    if (tocado) o.instanceMatrix.needsUpdate = true;
  }
}
// la manguera de impulsión (de la boca de arriba al imbornal), el cable (del prensaestopas al grupo electrógeno) y la bomba
// de superficie en la rampa con su manguera de aspiración en el agua
function mangueras() {
  const rM = 0.03, a = P2W(0, EB.YO, 0);
  const P = [a, a.clone().add(V(0, 0.07, 0)), V(6.1, GY + 0.69, -14.45), V(6.33, GY + 0.36, -14.08), V(6.47, GY + rM + 0.01, -13.62)];
  for (let z = -13.15; z < -0.45; z += 0.75) P.push(V(6.55 + 0.05 * Math.sin(z * 0.63), yR(z) + rM, z));
  P.push(V(6.55, SY + rM, -0.1), V(6.45, SY + rM, 0.85), V(6.1, SY + rM, 1.8), V(5.65, SY + rM, 2.65), V(5.4, SY + rM, 3.2), V(5.28, SY + rM, 3.42), V(5.18, SY + rM, 3.5), V(5.08, SY + rM, 3.54));
  MANG = tubo(P, rM, new THREE.MeshStandardMaterial({ color: 0xb8321c, roughness: 0.7, envMapIntensity: 0.4 }), 0.06, 12);
  scene.add(MANG); ABAJO.push(MANG);
  const c = MANG.userData.curva; W.finM = c.getPoint(1); W.dirM = c.getTangent(1).normalize();
  { const r1 = racor(45, false); orientaRacor(r1, a.clone().add(V(0, 0.02, 0)), V(0, -1, 0)); scene.add(r1); ABAJO.push(r1); }
  { const r2 = racor(45, false); orientaRacor(r2, W.finM.clone().addScaledVector(W.dirM, -0.06), W.dirM); scene.add(r2); ARRIBA.push(r2); }
  // el cable: sale del prensaestopas, baja por el costado, va por el suelo y sube la rampa junto a la pared derecha
  const pr0 = P2W(PB.P.prensa.x, PB.P.prensa.y, PB.P.prensa.z), dP = DIRB(PB.dir(-2.62)), rC = 0.009;
  const C = [pr0, pr0.clone().addScaledVector(dP, 0.05).add(V(0, 0.02, 0)), PBW.clone().addScaledVector(dP, 0.21).setY(GY + 0.33), PBW.clone().addScaledVector(dP, 0.3).setY(GY + rC),
    V(6.55, GY + rC, -13.95), V(6.98, GY + rC, -13.35)];
  for (let z = -12.9; z < -0.5; z += 0.9) C.push(V(7.02 + 0.03 * Math.sin(z * 1.1), yR(z) + rC, z));
  C.push(V(7.06, SY + rC, -0.05), V(7.35, SY + rC, 0.45), V(7.85, SY + rC, 0.92), W.enchufe.clone().add(V(-0.12, -0.2 + rC, 0)), W.enchufe.clone().add(V(-0.05, -0.05, 0)), W.enchufe.clone());
  const pul = texPulso(); W.pulso = pul;
  CABLE = tubo(C, rC, new THREE.MeshStandardMaterial({ color: 0xd38a1e, roughness: 0.55, emissive: 0x7fd4ff, emissiveIntensity: 0, emissiveMap: pul, envMapIntensity: 0.4 }), 0.08, 8);
  pul.repeat.set(CABLE.userData.L / 2.6, 1);
  scene.add(CABLE); ABAJO.push(CABLE);
  // la bomba de superficie en la rampa (siguiendo la pendiente) y su manguera de aspiración
  PS = makeBombaSuperficie();
  const G0 = new THREE.Group(); G0.position.set(PSX, yR(PSZ), PSZ); G0.rotation.x = -Math.atan(pendienteR(PSZ)); G0.add(PS.G); PS.G.rotation.y = Math.PI / 2; scene.add(G0); ABAJO.push(G0); PS.G0 = G0;
  G0.updateMatrixWorld(true); const asp = PS.G.localToWorld(PS.aspiracion.clone()), dA = V(1, 0, 0).transformDirection(PS.G.matrixWorld);
  const rA = 0.04, S = [asp, asp.clone().addScaledVector(dA, 0.12), V(PSX - 0.02, yR(PSZ - 0.75) + rA + 0.03, PSZ - 0.75)];
  for (let z = PSZ - 1.4; z > -11.9; z -= 0.6) S.push(V(PSX - 0.05 + 0.06 * Math.sin(z * 1.7), yR(z) + rA, z));
  const esp = texEspiral(); esp.repeat.set(1, 1);
  const tA = tubo(S, rA, new THREE.MeshStandardMaterial({ map: esp, roughness: 0.5, envMapIntensity: 0.3 }), 0.06, 12);
  esp.repeat.set(tA.userData.L / 0.09, 1); scene.add(tA); ABAJO.push(tA);
  { const f = S[S.length - 1], k = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0x2b2d30, metalness: 0.6, roughness: 0.5 }));
    k.position.copy(f).add(V(0, 0.02, -0.08)); k.rotation.x = Math.PI / 2 - Math.atan(pendienteR(f.z)); k.castShadow = true; scene.add(k); ABAJO.push(k); W.pieAsp = f; }
  // tapón ciego en la impulsión de la bomba de superficie
  W.ps = PS.G.localToWorld(V(0, 0.2, 0));
}

// ------------------------------------------------------------------ las personas
async function personas() {
  await R.cargarCuerpos();
  BH = R.bombero({ cuerpo: 'hombre', visera: false });                       // revisa la manguera en el imbornal
  BC = R.bombero({ cuerpo: 'hombre_alto', casco: 0xd9d6cf });                // trae un rollo de manguera al hombro
  BA = R.bombero({ cuerpo: 'hombre_ancho', era: false, visera: false });     // en el costado de la autobomba
  for (const P of [BH, BC, BA]) { scene.add(P.G); P.posar('depie'); }
  ROLLO = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.8 }));
  ROLLO.castShadow = true; scene.add(ROLLO);
  // vecinos en la acera de enfrente, detrás del cordón: miran la puerta del garaje, la manguera, al bombero
  const C = [
    [2.9, 14.6, 'movil', 31, { cuerpo: 'mujer', pelo_largo: true }],
    [4.2, 14.95, 'señalando', 42, { arriba: 0x8a2f2a }],
    [5.7, 14.5, 'brazos_cruzados', 53, { abrigo: true }],
    [7.6, 14.8, 'manos_bolsillos', 64, { cuerpo: 'mujer' }],
  ];
  C.forEach(([x, z, pose, seed, o], i) => {
    const P = R.curioso({ seed, ...o }); P.G.position.set(x, hP(x, z), z); scene.add(P.G);
    P.G.rotation.y = Math.atan2(6.0 - x, 0 - z) + (i % 2 ? 0.15 : -0.1);
    P.G.updateMatrixWorld(true);
    const opc = {};
    if (pose === 'señalando') { const d = P.mesh.worldToLocal(V(6.0, 1.3, 0.0)).sub(V(0, 1.45, 0)).normalize(); opc.hacia = d; }
    P.vida = { pose, opc, x, z, yaw: P.G.rotation.y, seed, i };
    CUR.push(P);
  });
}
const cabezaDe = P => P.G.position.clone().add(V(0, P.info.H * 0.93, 0));
// BH: baja por la acera siguiendo la manguera hasta el imbornal y se agacha a sujetarle la punta; tras el corte se levanta
const BH_A = V(6.9, 0, 0.75), BH_F = V(5.8, 0, 2.92), BH_Z = V(7.5, 0, 3.3);
function animBH(t) {
  const ruta = [{ t: -9, x: BH_A.x, z: BH_A.z }, { t: TL.bh0, x: BH_A.x, z: BH_A.z }, { t: TL.bh0 + 0.9, x: 6.75, z: 2.0 }, { t: TL.bh1, x: BH_F.x, z: BH_F.z }, { t: 99, x: BH_F.x, z: BH_F.z }];
  const punta = MANG.userData.curva.getPointAt(1 - 0.45 / MANG.userData.L);
  if (t < TL.bh1 + 0.05) { R.recorrido(BH, ruta, t, { mirar: punta, kMirar: 1, seed: 4, vivo: 1 }); BH.G.position.y = gG(BH.G.position.x, BH.G.position.z); return; }
  // tras el corte se levanta y va hacia la autobomba
  if (t > TL.bh2) { R.recorrido(BH, [{ t: -9, x: BH_F.x, z: BH_F.z }, { t: TL.bh2, x: BH_F.x, z: BH_F.z }, { t: TL.bh2 + 2.2, x: BH_Z.x, z: BH_Z.z }, { t: 99, x: BH_Z.x, z: BH_Z.z }], t,
    { mirar: t < TL.bh2 + 2.4 ? V(BH_Z.x + 2, 1.5, BH_Z.z + 1) : V(6.0, 1.3, 0.0), kMirar: 1, seed: 4, vivo: 1 }); BH.G.position.y = gG(BH.G.position.x, BH.G.position.z); return; }
  BH.G.position.set(BH_F.x, gG(BH_F.x, BH_F.z), BH_F.z); BH.G.rotation.y = Math.atan2(punta.x - BH_F.x, punta.z - BH_F.z); BH.G.updateMatrixWorld(true);
  const manos = BH.mesh.worldToLocal(punta.clone().add(V(0, 0.05, 0)));
  const k = sm(TL.bh1, TL.bh1 + 0.6, t) * (1 - sm(T.corta + 1.2, T.corta + 1.9, t));
  BH.mezclar(cl(k), () => BH.posar('depie'), () => BH.posar('rodilla', { manos, inclina: 0.8 }), { apoyar: true });
  BH.vivo(t, { k: 0.7, seed: 4, mirar: t < T.corta + 1.4 ? punta : V(6.0, SY + 1.2, -1.0), kMirar: 1 });
}
// BC: trae un rollo de manguera al hombro por la acera, desde la autobomba hacia la puerta; luego lo deja en el suelo
const BC_R = () => [{ t: -9, x: 15.6, z: 2.3 }, { t: TL.bc0, x: 15.6, z: 2.3 }, { t: TL.bc0 + 3.6, x: 10.1, z: 2.05 }, { t: 99, x: 10.1, z: 2.05 }];
function animBC(t) {
  const lleva = t < TL.bc0 + 3.9;
  R.recorrido(BC, BC_R(), t, { mirar: lleva ? null : cabezaDe(BH), kMirar: 1, seed: 7, vivo: 1, pose: () => (lleva ? ['hombro'] : ['depie']) });
  BC.G.position.y = gG(BC.G.position.x, BC.G.position.z);
  BC.G.updateMatrixWorld(true); BC.mesh.updateMatrixWorld(true);
  if (lleva && BC.rollo) { const c = BC.aMundo(BC.rollo.c), e = BC.rollo.eje.clone().transformDirection(BC.mesh.matrixWorld); ROLLO.position.copy(c); ROLLO.quaternion.setFromUnitVectors(V(1, 0, 0), e); ROLLO.scale.set(BC.rollo.ancho, BC.rollo.r, BC.rollo.r); }
  else { const p = BC.G.localToWorld(V(0.45, 0, 0.35)); ROLLO.position.set(p.x, gG(p.x, p.z) + 0.25, p.z); ROLLO.quaternion.setFromAxisAngle(UP, BC.G.rotation.y + Math.PI / 2); ROLLO.scale.set(0.09, 0.25, 0.25); ROLLO.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0)); }
}
// BA: en el costado de la autobomba, con las manos en el panel; mira el panel y, de vez en cuando, hacia la puerta
const BA_P = V(12.7, 0, 3.86);
function animBA(t) {
  BA.G.position.set(BA_P.x, gG(BA_P.x, BA_P.z), BA_P.z); BA.G.rotation.y = 0.06; BA.G.updateMatrixWorld(true);
  const panel = BA.mesh.worldToLocal(V(BA_P.x + 0.05, 1.08, 4.28));
  BA.posar('sujetar', { manos: panel, ancho: 0.34 });
  const mira = Math.sin(t * 0.35 + 1.2) > 0.55 ? V(6.0, 1.2, 0.0) : V(BA_P.x + 0.1, 1.2, 4.3);
  BA.vivo(t, { k: 0.8, seed: 11, mirar: mira, kMirar: 1 });
}
function mirarCur(i, t) {
  const S = [
    [-9, () => (i % 2 ? V(6.0, 1.3, 0.0) : cabezaDe(BH))],
    [TL.bh1 + 0.3 + 0.25 * i, () => (i === 1 ? V(6.0, 1.3, 0.0) : W.finM.clone())],
    [T.corta + 0.8 + 0.3 * i, () => (i % 2 ? cabezaDe(BH) : V(6.0, 1.4, 0.0))],
    [TL.bc0 + 1.0 + 0.4 * i, () => (i === 2 ? cabezaDe(BC) : V(6.0, 1.5, 0.0))],
  ];
  let k = 0; while (k + 1 < S.length && S[k + 1][0] <= t) k++;
  const b = S[k][1](), u = k > 0 ? sm(S[k][0], S[k][0] + 0.55, t) : 1;
  return u >= 1 ? b : S[k - 1][1]().lerp(b, u);
}
function animCur(t) {
  CUR.forEach(P => {
    const v = P.vida, m = mirarCur(v.i, t);
    P.G.position.set(v.x, hP(v.x, v.z), v.z);
    P.G.rotation.y = v.pose === 'movil' ? angMix(v.yaw, Math.atan2(m.x - v.x, m.z - v.z), 0.75) : v.yaw;
    P.posar(v.pose, { ...v.opc });
    P.vivo(t, { seed: v.seed, mirar: m, kMirar: 0.9 });
  });
}
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere();
function sombrasGente(on0) {
  for (const P of [BH, BC, BA, ...CUR]) {
    _sp.center.setFromMatrixPosition(P.G.matrixWorld); _sp.center.y += 0.9; _sp.radius = 4.0;
    const on = on0 && _fr.intersectsSphere(_sp);
    P.G.traverse(o => { if (o.isMesh) { if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = on && o.userData.cs0; } });
  }
}

// ------------------------------------------------------------------ tiempos (todo colgado de las cues)
let T = {}, TL = {}, KEYS = [], HELP = {}, LIN = null;
const nrm = w => w.toLowerCase().normalize('NFC').replace(/[^0-9a-záéíóúñü]/g, '');
function wt(l, w, k = 1, def = 0) { if (!LIN || !LIN[l - 1]) return def; let c = 0; for (const x of LIN[l - 1].words) if (nrm(x.w) === nrm(w) && ++c === k) return x.start - 0.03; return def; }
function setupTimes() {
  T = { ...CUE, end: END };
  TL.c1 = T.inundado + 0.1;                                   // sale de la bomba por la ranura
  TL.reve = T.sola + 0.25;                                    // el garaje entero
  TL.pie = T.superficie - 0.1;                                // al pie de la rampa, mirando la bomba de superficie
  TL.sube = TL.pie + 0.7;                                     // a media rampa
  TL.puerta = T.achique - 0.12;                               // en la puerta, mirando el imbornal
  TL.baja0 = Math.max(TL.puerta + 0.6, T.velocidad - 0.15);   // vuelve abajo
  TL.x1 = T.regula - 0.25;                                    // junto a la bomba (rayos X)
  TL.sale = T.laB + 0.35;                                     // sale a la calle
  TL.bh0 = TL.puerta - 1.9; TL.bh1 = TL.puerta - 0.25;        // el bombero baja por la acera y se agacha en el imbornal
  TL.bh2 = Math.max(T.corta + 2.0, TL.sale + 0.4);              // y luego va hacia la autobomba
  TL.bc0 = T.prepara - 0.2;                                   // el del rollo
  TL.ph0 = T.prepara + 0.25;                                  // el móvil sube
  TL.marca = TL.ph0 + 0.7;                                    // la B marcada en la pregunta
  TL.aviso = T.material - 0.45; TL.pdf = T.organizado + 0.05; // el aviso del temario y la ventana
  TL.pag = T.cientos - 0.25;                                  // la página de la electrobomba
  TL.placa = T.elite - 0.3;
  HELP = { V, T, TL, P2W, BW };
  KEYS = keysCamara(T, TL, { P: P2W, D: (x, y, z) => DIRB(V(x, y, z)), B: BW, V, yR, SY, GY });
}
// el nivel del agua sobre el suelo del garaje: baja despacio; cuando falta líquido, deprisa hasta que la boya corta
function nivel(t) {
  if (t <= T.falta) return mx(0.80, 0.62, cl((t - TL.c1) / (T.falta - TL.c1)));
  if (t <= T.corta) return 0.62 - 0.23 * Math.pow((t - T.falta) / (T.corta - T.falta), 1.6);
  return 0.39;
}
// el giro del rodete (vueltas): siempre igual (1,25 vueltas/s en pantalla) y, tras el corte, se para en 0,9 s
const W0 = 1.25, PARA = 0.9;
function tGiro(t) { const tc = T.corta; if (t <= tc) return t; const u = Math.min(t - tc, PARA); return tc + u - u * u / (2 * PARA); }
const kBomba = t => 1 - sm(T.corta, T.corta + PARA, t);
// rayos X (la camisa transparente, el motor, el agua clara)
const kRX = t => sm(T.motor - 0.25, T.motor + 0.2, t) * (1 - sm(T.lejos - 0.55, T.lejos - 0.1, t)) + sm(TL.x1 - 0.75, TL.x1 - 0.15, t) * (1 - sm(TL.sale + 0.1, TL.sale + 0.6, t));

// ------------------------------------------------------------------ la cámara
function hermite(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  const p0 = get(K[i]), p1 = get(K[i + 1]), m0 = sl(i).multiplyScalar(h), m1 = sl(i + 1).multiplyScalar(h);
  if (u < 0) return p0.clone().addScaledVector(m0, u);
  if (u > 1) return p1.clone().addScaledVector(m1, u - 1);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m0, u3 - 2 * u2 + u).addScaledVector(p1, -2 * u3 + 3 * u2).addScaledVector(m1, u3 - u2);
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermite(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  const v = apunta(P, Fo, s.x, s.y), u = hermite(t, k => k[5] || UP);
  v.push(u.x, u.y, u.z); return v;
}
const kDentro = t => 1 - sm(TL.c1 - 0.3, TL.c1 + 0.3, t);

// ------------------------------------------------------------------ la bomba: giro, rayos X, flechas, boya, manómetro, burbujas
const FLP = [];          // los caminos del agua por dentro (marco de la bomba): 6 alrededor del eje
for (let k = 0; k < 6; k++) {
  const a = k * TAU / 6 + 0.35, c = Math.cos(a), s = -Math.sin(a), P = (r, y) => V(r * c, y, r * s);
  FLP.push(new THREE.CatmullRomCurve3([P(0.26, 0.11), P(0.17, 0.12), P(0.08, 0.15), P(0.05, 0.215), P(0.075, 0.27), P(0.108, 0.32), P(0.108, 0.47), P(0.07, 0.55), P(0.012, 0.61), P(0.0, 0.68), P(0.0, 0.8)]));
}
const _mm = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _p = V();
function animBomba(t, kd) {
  const tg = tGiro(t), th = TAU * W0 * tg;
  PB.IMP.rotation.y = -th; PB.ROT.rotation.y = -th;
  const k = kRX(t);
  for (const m of [PB.mats.acero, PB.mats.azul]) { m.opacity = mx(1, 0.13, k); m.depthWrite = k < 0.5; }
  PB.RX.visible = k > 0.01;
  const el = win(t, T.electrico - 0.15, T.electrico + 1.1);
  PB.mats.cobre.emissiveIntensity = 0.18 * k + 0.9 * el * (0.75 + 0.25 * Math.sin(t * 31));
  // las flechas del agua: por los 6 caminos, solo con rayos X y mientras bombea
  const kf = win(t, T.entrada - 0.35, T.corta + 0.9) * k, vel = 0.42, fase = tg * vel;
  let n = 0;
  if (kf > 0.02) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
    const u = ((i / 4 + fase / FLP[j].getLength() + j * 0.037) % 1 + 1) % 1, p = FLP[j].getPointAt(u, _p), d = FLP[j].getTangentAt(u);
    const s = 0.72 * kf * sm(0, 0.08, u) * (1 - sm(0.9, 1, u)) * mx(0.35, 1, kBomba(t)); if (s < 0.02) continue;
    _q.setFromUnitVectors(UP, d); _mm.compose(p, _q, _s.set(s, s, s)); PB.FL.setMatrixAt(n++, _mm);
  }
  PB.FL.count = n; PB.FL.instanceMatrix.needsUpdate = true; PB.FL.visible = n > 0;
  // la boya: sigue la superficie (inclinación según el nivel); el manómetro: presión baja mientras bombea, 0 al parar
  const h = nivel(t);
  PB.PIV.rotation.z = inclinacionBoya(h) + 0.04 * Math.sin(t * 2.1) * sm(0.3, 0.6, h - EB.YA + 0.3);
  const bar = 1.6 * kBomba(t) + 0.05 * Math.sin(t * 13) * kBomba(t);
  PB.MAN.userData.aguja.rotation.x = Math.PI - mx(MANO_A0, MANO_A1, cl(bar / 10));
  // burbujas: dentro de la cámara de la rejilla (arremolinadas, suben al rodete) y entrando por las ranuras
  const camL = cam.position.clone().applyMatrix4(M_Bi), qL = Q_Bi.clone().multiply(cam.quaternion);
  n = 0;
  for (let i = 0; i < 90 && kd > 0.01 || (i < 40 && n < 40 && kBomba(t) > 0.05 && i < 90); i++) {
    const per = 1.1 + rnd(i * 1.7) * 1.3, a = (((tg + rnd(i * 2.9) * per) / per) % 1 + 1) % 1;
    const r0 = mx(0.03, 0.135, rnd(i * 3.3)), ang = rnd(i * 4.4) * TAU + tg * (2.2 + rnd(i) * 1.5) * (1 - a * 0.3);
    const r = r0 * (1 - 0.6 * a), y = mx(0.06, 0.225, Math.pow(a, 0.9));
    _p.set(r * Math.cos(ang), y, -r * Math.sin(ang));
    let s = (0.0016 + 0.0034 * rnd(i * 5.3)) * sm(0, 0.15, a) * (1 - sm(0.85, 1, a)) * mx(0.25, 1, kBomba(t));
    if (s < 1e-5 || _p.distanceTo(camL) < 0.012) continue;
    _mm.compose(_p, qL, _s.set(s, s, s)); BUR.setMatrixAt(n++, _mm);
  }
  BUR.count = n; BUR.instanceMatrix.needsUpdate = true; BUR.visible = n > 0;
}
// motas de suciedad en el agua (alrededor de la bomba y del camino de la cámara bajo el agua)
function animMotas(t, L) {
  const q = cam.quaternion; let n = 0;
  for (let i = 0; i < 260; i++) {
    const zona = i < 70 ? 0 : 1;
    const cx = zona ? 6.0 : 6.0, cz = zona ? -15.6 : -14.6, ex = zona ? 1.6 : 0.45, ez = zona ? 2.4 : 0.45;
    const x = cx + (rnd(i * 1.1) - 0.5) * 2 * ex + 0.05 * Math.sin(t * 0.3 + i), z = cz + (rnd(i * 2.3) - 0.5) * 2 * ez + 0.05 * Math.cos(t * 0.27 + i * 1.3);
    const y = GY + 0.02 + rnd(i * 3.7) * 0.95 + 0.03 * Math.sin(t * 0.5 + i * 0.7);
    if (y > L - 0.01) continue;
    _p.set(x, y, z); const d = _p.distanceTo(cam.position); if (d < 0.05) continue;
    const s = (zona ? 0.006 : 0.0035) * (0.6 + rnd(i * 5.9)) * Math.min(1, d / 0.15);
    _mm.compose(_p, q, _s.set(s, s, s)); MOT.setMatrixAt(n++, _mm);
  }
  MOT.count = n; MOT.instanceMatrix.needsUpdate = true; MOT.visible = n > 0;
}
// el reflejo de cada tubo: el punto de la superficie donde la cámara ve la imagen del tubo (espejo en y = L)
function reflejos(L) {
  const c = cam.position, yc = c.y - L; let n = 0;
  if (yc > 0.02) for (const tb of GAR.TUBOS) {
    const yt = tb.y - L, kk = yc / (yc + yt), a = V(tb.x, 0, tb.z);
    const dx = Math.sin(tb.ry) * tb.L / 2, dz = Math.cos(tb.ry) * tb.L / 2;
    const p0 = V(c.x + (a.x - dx - c.x) * kk, L + 0.003, c.z + (a.z - dz - c.z) * kk), p1 = V(c.x + (a.x + dx - c.x) * kk, L + 0.003, c.z + (a.z + dz - c.z) * kk);
    const len = p0.distanceTo(p1), mid = p0.clone().add(p1).multiplyScalar(0.5);
    if (mid.x < -1.4 || mid.x > 13.4 || mid.z < -25.2 || mid.z > -13.35 && !(mid.x > RX0 && mid.x < RX1)) continue;
    _q.setFromAxisAngle(UP, Math.atan2(p1.x - p0.x, p1.z - p0.z));
    _mm.compose(mid, _q, _s.set(0.09 * kk + 0.02, 1, len * 1.1)); REFL.setMatrixAt(n++, _mm);
  }
  REFL.count = n; REFL.instanceMatrix.needsUpdate = true; REFL.visible = n > 0;
}

// ------------------------------------------------------------------ la pantalla del móvil: la pregunta, el aviso y el temario
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function cabecera(x, titulo, dcha) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 56, SCR_W, 84);
  T2(x, titulo, 36, 112, 50, '#fff', 'left');
  if (dcha) T2(x, dcha, SCR_W - 34, 108, 26, 'rgba(255,255,255,0.75)', 'right', 'Inter', 700);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, SCR_W, 2);
}
function barraEstado(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 56);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, SCR_W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 69, 21, 29, 14);
}
// 1 · una pregunta tipo examen (las opciones: solo las dos de la ficha; la B, marcada)
const OPC = [['A', 'SIGUE GIRANDO EN VACÍO'], ['B', 'SE PARA SOLA']];
function pantallaExamen(x, t) {
  x.fillStyle = '#16181c'; x.fillRect(0, 0, SCR_W, SCR_H);
  const t0 = TL.ph0;
  T2(x, 'PREGUNTA 23 DE 100', 40, 196, 34, 'rgba(255,255,255,0.6)', 'left');
  rrx(x, 40, 214, SCR_W - 80, 10, 5); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill(); rrx(x, 40, 214, (SCR_W - 80) * 0.23, 10, 5); x.fillStyle = '#FF7A1A'; x.fill();
  const seg = Math.max(0, 30 - Math.floor(Math.max(0, t - t0) * 1.6));
  rrx(x, SCR_W - 160, 160, 120, 46, 23); x.fillStyle = seg < 10 ? '#E5483B' : 'rgba(255,255,255,0.14)'; x.fill(); T2(x, `00:${String(seg).padStart(2, '0')}`, SCR_W - 100, 194, 32, '#fff', 'center', 'Inter', 700);
  x.font = '400 52px Bebas'; const L = envolver(x, 'SI A UNA ELECTROBOMBA LE FALTA LÍQUIDO…', SCR_W - 90);
  L.forEach((l, i) => T2(x, l, 40, 300 + i * 58, 52, '#fff', 'left'));
  const y0 = 300 + L.length * 58 + 40, km = e2(pr(t, TL.marca, 0.3));
  OPC.forEach(([le, s], i) => {
    const y = y0 + i * 128, k = pr(t, t0 + 0.5 + i * 0.12, 0.3); if (k <= 0) return;
    x.save(); x.globalAlpha = k; x.translate((1 - e2(k)) * 40, 0);
    const ok = i === 1 && km > 0;
    rrx(x, 40, y, SCR_W - 80, 108, 22); x.fillStyle = ok ? `rgba(61,220,132,${0.08 + 0.2 * km})` : 'rgba(255,255,255,0.08)'; x.fill(); x.lineWidth = 3; x.strokeStyle = ok ? `rgba(61,220,132,${0.3 + 0.7 * km})` : 'rgba(255,255,255,0.18)'; x.stroke();
    x.beginPath(); x.arc(96, y + 54, 30, 0, TAU); x.fillStyle = ok ? '#3DDC84' : '#2a2d33'; x.fill(); T2(x, le, 96, y + 70, 44, ok ? '#0A0C10' : '#fff');
    x.font = '400 40px Bebas'; const l2 = envolver(x, s, SCR_W - 250); l2.forEach((q, j) => T2(x, q, 148, y + 66 + (j - (l2.length - 1) / 2) * 42, 40, '#fff', 'left'));
    if (ok) { x.save(); x.globalAlpha *= km; x.strokeStyle = '#3DDC84'; x.lineWidth = 8; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(SCR_W - 112, y + 56); x.lineTo(SCR_W - 96, y + 72); x.lineTo(SCR_W - 66, y + 38); x.stroke(); x.restore(); }
    x.restore();
  });
  cabecera(x, 'TEST · TIPO EXAMEN', 'BOMBAS');
}
// 2 · el aviso: «TEMARIO ÉLITE · TEMA: BOMBAS» baja desde arriba; un toque lo abre
function aviso(x, t) {
  const k = e3(pr(t, TL.aviso, 0.35)) * (1 - e3(pr(t, TL.pdf, 0.3))); if (k <= 0) return;
  x.save(); x.translate(0, mx(-200, 0, k));
  rrx(x, 20, 70, SCR_W - 40, 150, 28); x.fillStyle = 'rgba(40,43,50,0.97)'; x.fill();
  rrx(x, 44, 98, 92, 92, 20); x.fillStyle = '#E5483B'; x.fill(); T2(x, 'PDF', 90, 160, 42, '#fff');
  T2(x, 'TEMARIO ÉLITE BOMBEROS', 158, 138, 38, '#fff', 'left'); T2(x, 'TEMA: BOMBAS · ELECTROBOMBA', 158, 184, 30, 'rgba(255,255,255,0.7)', 'left');
  const kt = pr(t, TL.pdf - 0.25, 0.35);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.6, 145, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,255,255,${0.45 * (1 - kt)})`; x.fill(); }
  x.restore();
}
// 3 · la ventana del temario: TODO EL MATERIAL ORGANIZADO por temas (filas genéricas; la de BOMBAS, marcada)
function pantallaIndice(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  T2(x, 'TODO EL MATERIAL', 36, 222, 58, '#121417', 'left'); T2(x, 'ORGANIZADO', 36, 282, 58, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(36, 298, 140, 6);
  for (let i = 0; i < 9; i++) {
    const y = 336 + i * 104, es = i === 4, k = pr(t, TL.pdf + 0.15 + i * 0.05, 0.25); if (k <= 0) continue;
    x.save(); x.globalAlpha = k;
    rrx(x, 28, y, SCR_W - 56, 88, 16); x.fillStyle = es ? '#fff3e8' : '#ffffff'; x.fill(); x.lineWidth = es ? 4 : 2; x.strokeStyle = es ? '#FF7A1A' : 'rgba(0,0,0,0.08)'; x.stroke();
    T2(x, `TEMA ${String(i + 1).padStart(2, '0')}`, 52, y + 56, 34, es ? '#FF7A1A' : '#8a8f96', 'left');
    if (es) { T2(x, 'BOMBAS · ELECTROBOMBA', 200, y + 58, 38, '#121417', 'left'); }
    else { x.fillStyle = 'rgba(18,20,23,0.12)'; rrx(x, 200, y + 30, 150 + 120 * rnd(i * 3.1), 14, 7); x.fill(); rrx(x, 200, y + 54, 90 + 90 * rnd(i * 7.3), 10, 5); x.fill(); }
    x.restore();
  }
  const kt = pr(t, TL.pag - 0.3, 0.35);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.55, 336 + 4 * 104 + 44, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,122,26,${0.4 * (1 - kt)})`; x.fill(); }
  cabecera(x, 'TEMARIO ÉLITE', 'TEMAS');
  x.restore();
}
// 4 · la página de la electrobomba: lo de la ficha
const PUNTOS = ['MOTOR DE ARRASTRE ELÉCTRICO', 'SE PUEDE INSTALAR LEJOS O SIN VENTILACIÓN', 'GENERALMENTE SUMERGIBLE (O DE SUPERFICIE)', 'PRINCIPALMENTE PARA ACHIQUE',
  'VELOCIDAD SIEMPRE IGUAL: NO SE REGULA', 'ENTRADA Y SALIDA AXIAL: BAJAS PRESIONES', 'INTERRUPTOR FLOTADOR (BOYA): NO TRABAJA EN VACÍO'];
function pantallaPagina(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, Wp = SCR_W - 32, Hp = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, Wp, Hp);
  T2(x, 'ÉLITE BOMBEROS · TEMA: BOMBAS', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'LA ELECTROBOMBA', X0 + 24, Y0 + 108, 62, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 122, 156, 6);
  PUNTOS.forEach((s, i) => {
    const k = pr(t, TL.pag + 0.2 + i * 0.07, 0.25); if (k <= 0) return;
    x.save(); x.globalAlpha = k; const y = Y0 + 196 + i * 132, ult = i === PUNTOS.length - 1;
    if (ult) { rrx(x, X0 + 14, y - 18, Wp - 28, 120, 14); x.fillStyle = '#eaf7ef'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1aa35a'; x.stroke(); }
    x.beginPath(); x.arc(X0 + 44, y + 22, 9, 0, TAU); x.fillStyle = ult ? '#1aa35a' : '#E5483B'; x.fill();
    x.font = '400 40px Bebas'; const L = envolver(x, s, Wp - 90); L.forEach((q, j) => T2(x, q, X0 + 66, y + 36 + j * 42, 40, ult ? '#0b7a43' : '#2a2e34', 'left'));
    x.restore();
  });
  cabecera(x, 'TEMARIO ÉLITE', 'PDF');
  x.restore();
}
function pintarPantalla(t) {
  const x = PH.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const kp = e3(pr(t, TL.pdf, 0.45)), kg = e3(pr(t, TL.pag, 0.45));
  if (kp < 1) { pantallaExamen(x, t); aviso(x, t); }
  if (kp > 0 && kg < 1) { if (kp < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kp) - 18, 56, 18, SCR_H); } pantallaIndice(x, SCR_W * (1 - kp) - SCR_W * 0.25 * kg, t); }
  if (kg > 0) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kg) - 18, 56, 18, SCR_H); pantallaPagina(x, SCR_W * (1 - kg), t); }
  barraEstado(x);
  PH.tex.needsUpdate = true;
}
// el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la placa, más pequeño y abajo
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.34, kfin), ys = mx(1000, 1352, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
}
function colocarVelo(t) {
  const op = t > TL.ph0 - 0.25 ? 0.64 * e2(pr(t, TL.ph0 - 0.25, 0.8)) : 0;
  VELO.visible = op > 0.004; if (!VELO.visible) return;
  const tf = Math.tan(cam.fov * Math.PI / 360), hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = op;
}

// ------------------------------------------------------------------ fotograma
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
const _m = new THREE.Matrix4();
const CAJA_PUERTA = new THREE.Box3(V(RX0, SY, -0.45), V(RX1, SY + HC, 0.12));
let ESTADO = null;
// cuatro juegos de luces (precompilados): 'D' dentro de la bomba (la luz de la cámara), 'G0' el garaje, 'G1' el garaje viendo la
// puerta (con el sol de la calle), 'C' la calle (sol y las azules de la autobomba)
const ESTADOS = ['D', 'G0', 'G1', 'C'];
function luces(e) {
  if (ESTADO === e) return; ESTADO = e;
  FRENTE.visible = e === 'D';
  for (const L of [...GAR.LUCES, GAR.LUZR]) L.visible = e !== 'C';
  E.sol.visible = e === 'G1' || e === 'C';
  LUZAZUL.visible = e === 'C';
}
const FONDO = new THREE.Color();
const CAJAS = new Map(), _S = new THREE.Matrix4(), _frP = new THREE.Frustum(), _v4 = new THREE.Vector4(), _sph = new THREE.Sphere();
function prepararCajas() {
  const din = new Set([...[BH, BC, BA, ...CUR].map(P => P.G), ROLLO, CHD.mesh, CHD.gotas]);
  for (const o of ARRIBA) { if (din.has(o)) continue; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) CAJAS.set(o, b); }
}
function frustumPuerta() {   // la parte de la vista que pasa por el hueco de la puerta (la cámara, dentro); null si no se puede
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  for (const [x, y] of [[RX0, SY], [RX1, SY], [RX0, SY + HC], [RX1, SY + HC]]) {
    _v4.set(x, y, 0, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
    if (_v4.w <= 0.05) return null;
    const nx = _v4.x / _v4.w, ny = _v4.y / _v4.w; x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny);
  }
  x0 = Math.max(x0 - 0.02, -1); x1 = Math.min(x1 + 0.02, 1); y0 = Math.max(y0 - 0.02, -1); y1 = Math.min(y1 + 0.02, 1);
  if (x1 <= x0 || y1 <= y0) return null;
  _S.set(2 / (x1 - x0), 0, 0, -(x1 + x0) / (x1 - x0), 0, 2 / (y1 - y0), 0, -(y1 + y0) / (y1 - y0), 0, 0, 1, 0, 0, 0, 0, 1);
  _frP.setFromProjectionMatrix(_S.multiply(_pm)); return _frP;
}
function cullPuerta() {
  const fp = frustumPuerta(); if (!fp) return;
  for (const o of ARRIBA) {
    if (!o.visible) continue;
    const b = CAJAS.get(o);
    if (b) { o.visible = fp.intersectsBox(b); continue; }
    _sph.center.setFromMatrixPosition(o.matrixWorld); _sph.center.y += 0.9; _sph.radius = 1.4; o.visible = fp.intersectsSphere(_sph);
  }
}
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]);
  const upv = v.length > 9 ? V(v[7], v[8], v[9]).normalize() : V(0, 1, 0);
  _m.lookAt(cam.position, V(v[3], v[4], v[5]), upv); cam.quaternion.setFromRotationMatrix(_m);
  const kd = window.CAM_OVR ? (window.KD ?? kDentro(t)) : kDentro(t);
  const h = nivel(t), L = GY + h, k = kRX(t), bajoAgua = cam.position.z < -0.3 && cam.position.y < L - 0.004;
  const densidad = mx(mx(0.75, 1.3, kd), 0.16, k);
  cam.fov = v[6]; cam.near = mx(0.03, 0.0022, sm(0.05, 0.6, kd));
  cam.far = kd > 0.5 ? 30 : bajoAgua ? Math.min(400, 6 / densidad + 0.5) : 400;   // bajo el agua turbia no se ve más allá
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  FRENTE.position.copy(cam.position).addScaledVector(V(0, 0, -1).applyQuaternion(cam.quaternion), 0.02); FRENTE.intensity = (window.FRENTE_I ?? 0.8) * Math.pow(kd, 2);
  // el agua: nivel, ondas, turbidez (más dentro de la bomba; casi clara con rayos X)
  GAR.agua.position.y = L; GAR.ondas.offset.set(t * 0.021, t * 0.034); GAR.agua.material.opacity = mx(0.42, 0.26, k);
  scene.fog.near = L; scene.fog.far = densidad;
  scene.fog.color.copy(AGUA_COL).lerp(FONDO_DENTRO, kd);
  // qué se ve: dentro de la bomba, solo la bomba; abajo, la calle solo si se ve la puerta; fuera, el garaje solo si se ve la puerta
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  const dentro = kd > 0.9999 && t < TL.c1, abajo = cam.position.z < 0;
  const verP = _fr.intersectsBox(CAJA_PUERTA) && !(bajoAgua && cam.position.distanceTo(V(6, SY + 1, 0)) > cam.far);
  const arriba = !dentro && (!abajo || verP), garaje = !dentro && (abajo || verP);
  for (const o of ARRIBA) o.visible = arriba;
  for (const o of ABAJO) o.visible = garaje;
  { const inf = garaje && bajoAgua && !dentro; GAR.agua.visible = !inf; AGUA_INF.visible = inf; AGUA_INF.position.y = L - 0.001; for (const o of TECHO) o.visible = !inf; }
  PB.G.visible = true; PTA.G.visible = !dentro;
  luces(kd > 0.001 ? 'D' : abajo ? (verP ? 'G1' : 'G0') : 'C');
  if (dentro || bajoAgua) { FONDO.copy(scene.fog.color); scene.background = FONDO; } else scene.background = CIELO;
  // la bomba, el agua, las personas, la manguera
  animBomba(t, kd);
  if (garaje) { animMotas(t, L); reflejos(L); } else { MOT.visible = false; REFL.visible = false; }
  if (arriba) { animBH(t); animBC(t); animBA(t); animCur(t); for (const P of [BH, BC, BA, ...CUR]) P.G.updateMatrixWorld(true); }
  if (arriba && cam.position.z < -0.35 && !window.SIN_CULL) cullPuerta();     // después de mover a la gente (función pura de t)
  sombrasGente(arriba);
  // el chorro de la manguera en el imbornal: echa agua hasta que la bomba se para (y lo que queda en la manguera)
  { const kb = kBomba(t), D = W.dirM.clone().setY(W.dirM.y - 0.1).normalize();
    CHD.set(t, W.finM.clone().addScaledVector(W.dirM, 0.035), D, 1.9 * mx(0.45, 1, kb), -30, T.corta + 0.75, 0.21, cam.position, { spray: 0.6 });
    if (!arriba) { CHD.mesh.visible = false; CHD.gotas.visible = false; }
    const ke = arriba ? cl(kb * 1.2) : 0; ESPUMA.visible = ke > 0.02;
    if (ESPUMA.visible) { ESPUMA.material.opacity = 0.92 * ke; ESPUMA.rotation.y = t * 0.9; const s = 1 + 0.06 * Math.sin(t * 7.3); ESPUMA.scale.set(s * mx(0.6, 1, ke), 1, s * mx(0.6, 1, ke)); ESPUMA.material.map.offset.set(t * 0.31, -t * 0.17); } }
  // el ⚡ por el cable (al oír «eléctrico»)
  { const kp = win(t, T.electrico - 0.75, T.electrico + 0.9); CABLE.material.emissiveIntensity = 2.6 * kp; W.pulso.offset.x = t * 2.4; }
  // las luces azules de la autobomba
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); }); LUZAZUL.intensity = 7 * Math.max(f, f2 * 0.6);
  colocarMovil(t);
  colocarVelo(t);
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', BLUE2 = '#3D8BFF';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function bloque(t, a, renglones, o = {}) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const L = renglones.map(rg => { g.font = `400 ${rg.px}px Bebas`; const sp = g.measureText(' ').width, ws = rg.w.map(([p]) => g.measureText(p).width); return { ...rg, sp, ws, W: ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1) }; });
  const Wm = Math.max(...L.map(l => l.W)), es = Wm > 940 ? 940 / Wm : 1;
  const lh = L.map(l => l.px * 1.12 * es), h = lh.reduce((p, q) => p + q, 0) + 30 * es, w = Wm * es + 76;
  const y = o.top !== undefined ? o.top + h / 2 : o.y;
  const t0 = o.t0 ?? Math.min(...renglones.flatMap(rg => rg.w.map(q => q[1])));
  const s = 0.9 + 0.1 * bk(pr(t, t0, 0.35)); g.translate(o.x ?? 540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  if (o.borde) { g.lineWidth = 5; g.strokeStyle = o.borde; g.stroke(); }
  let yy = -h / 2 + 15 * es;
  L.forEach((l, j) => {
    const px = l.px * es, base = yy + px * 0.92; let x = -l.W * es / 2;
    l.w.forEach(([p, tp], i) => {
      const k = pr(t, tp, 0.16), ww = l.ws[i] * es;
      if (k > 0) { g.save(); g.globalAlpha *= k; const kk = l.key && l.key.includes(p), col = kk ? l.kcol : l.col;
        txt(p, x, base + (1 - e2(k)) * 12, px, col, 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, base + px * 0.14, ww, 8); } g.restore(); }
      x += ww + l.sp * es;
    });
    yy += lh[j];
  });
  g.restore();
  return { y0: y - h / 2, y1: y + h / 2 };
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, -13); g.lineTo(13, 13); g.moveTo(13, -13); g.lineTo(-13, 13); g.stroke(); g.restore(); }
// un rótulo con su raya hasta el punto (del mundo o de la pantalla); la caja entre ymin y ymax
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300, ymin = 480) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, ymin + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < ymin - 10 && by > p.y) { const s = (ymin - 10 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: ymin - 10 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 24, p.y + Math.sin(ang) * 24); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }
// una opción: la letra en su pastilla y el texto
function cara(letra, nombre, col, k = 1, px = 60) {
  g.save(); g.scale(mx(0.7, 1, bk(k)), mx(0.7, 1, bk(k)));
  g.font = `400 ${px}px Bebas`; const tw = g.measureText(nombre).width, w = tw + 150, h = px * 1.5;
  rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 52, 0, 32, 0, TAU); g.fillStyle = col; g.fill(); txt(letra, -w / 2 + 52, 20, 54, '#0A0C10', 400, 'center', 'Bebas');
  txt(nombre, -w / 2 + 100, px * 0.36, px, '#FFFFFF', 400, 'left', 'Bebas');
  g.restore();
}
function chip(texto, col, px = 56) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 60, h = px * 1.45; rr(-w / 2, -h / 2, w, h, 20); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }
// «VELOCIDAD SIEMPRE IGUAL»: un indicador con la aguja quieta; «NO SE REGULA»: el mando tachado
function velocidad(t, a) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const cx = 330, cy = 1560, R0 = 150, a0 = Math.PI * 1.1, a1 = Math.PI * 1.9;
  rr(cx - 200, cy - 190, 400, 300, 30); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
  g.lineCap = 'round'; g.lineWidth = 18; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(cx, cy, R0 - 20, a0, a1); g.stroke();
  for (let i = 0; i <= 8; i++) { const an = mx(a0, a1, i / 8); g.lineWidth = i % 4 ? 4 : 7; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(cx + Math.cos(an) * (R0 - 48), cy + Math.sin(an) * (R0 - 48)); g.lineTo(cx + Math.cos(an) * (R0 - 34), cy + Math.sin(an) * (R0 - 34)); g.stroke(); }
  const an = mx(a0, a1, 0.62) + 0.006 * Math.sin(t * 40);     // la aguja: siempre en el mismo sitio
  g.lineWidth = 9; g.strokeStyle = GOLD2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * (R0 - 40), cy + Math.sin(an) * (R0 - 40)); g.stroke();
  g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fillStyle = GOLD2; g.fill();
  const ki = pr(t, T.igual - 0.06, 0.2); if (ki > 0) { g.save(); g.globalAlpha *= ki; txt('SIEMPRE IGUAL', cx, cy + 78, 52, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
  // el mando
  const mx0 = 760, kr = pr(t, wt(7, 'no', 1, T.regula - 0.3) - 0.06, 0.2);
  rr(mx0 - 180, cy - 190, 360, 300, 30); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = kr > 0 ? RED2 : 'rgba(255,255,255,0.4)'; g.stroke();
  g.beginPath(); g.arc(mx0, cy - 30, 78, 0, TAU); g.fillStyle = '#3a3e45'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#c9ced6'; g.stroke();
  for (let i = 0; i < 18; i++) { const b = i * TAU / 18; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(mx0 + Math.cos(b) * 64, cy - 30 + Math.sin(b) * 64); g.lineTo(mx0 + Math.cos(b) * 76, cy - 30 + Math.sin(b) * 76); g.stroke(); }
  g.lineWidth = 8; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(mx0, cy - 30); g.lineTo(mx0 + Math.cos(-1.1) * 52, cy - 30 + Math.sin(-1.1) * 52); g.stroke();
  if (kr > 0) { g.save(); g.globalAlpha *= kr; g.lineWidth = 14; g.strokeStyle = RED2; g.beginPath(); g.arc(mx0, cy - 30, 104, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(mx0 - 74, cy - 104); g.lineTo(mx0 + 74, cy + 44); g.stroke();
    txt('NO SE REGULA', mx0, cy + 78, 52, RED2, 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
}
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  let px = 132; g.font = `400 ${px}px Bebas`; let tw = g.measureText('ÉLITE BOMBEROS').width;
  if (tw > 860) { px = Math.floor(px * 860 / tw); g.font = `400 ${px}px Bebas`; tw = g.measureText('ÉLITE BOMBEROS').width; }
  const pw = tw + 110, ph = px * 1.42;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  const t1 = T.todo10 - 0.08;
  bloque(t, pr(t, t1 - 0.1, 0.25), [{ px: 58, col: '#FFFFFF', key: ['ORGANIZADO'], kcol: GOLD2, w: [['TODO', t1], ['EL', t1 + 0.07], ['MATERIAL', t1 + 0.14], ['ORGANIZADO', t1 + 0.21]] }], { y: 770 });
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 940); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 76); g.restore(); }
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    PB.G.updateMatrixWorld(true);
    // 1 · el gancho
    { const a = win(t, T.dentro - 0.12, T.sinagua - 0.12); if (a > 0.01) { g.save(); g.globalAlpha = a; const s = mx(0.7, 1, bk(pr(t, T.dentro - 0.12, 0.4))); g.translate(540, 1480); g.scale(s, s); etiqueta('💧 DENTRO DE LA ELECTROBOMBA', CYAN2, 74); g.restore(); } }
    { const a = win(t, T.garaje - 0.1, T.sinagua - 0.12); if (a > 0.01) { g.save(); g.globalAlpha = a; const s = mx(0.7, 1, bk(pr(t, T.garaje - 0.1, 0.4))); g.translate(540, 1618); g.scale(s, s); etiqueta('EN UN GARAJE INUNDADO', BLUE2, 62); g.restore(); } }
    // 2 · la pregunta; A y B; comenta
    bloque(t, win(t, T.sinagua - 0.25, T.comenta - 0.12), [
      { px: 96, col: '#FFFFFF', key: ['AGUA,'], kcol: CYAN2, w: [['SIN', wt(2, 'sin', 1, T.sinagua - 0.2) - 0.06], ['AGUA,', T.sinagua - 0.06]] },
      { px: 76, col: '#FFFFFF', w: [['¿SEGUIRÁ', wt(2, 'seguirá', 1, T.girando - 0.5) - 0.06], ['GIRANDO', T.girando - 0.06]] },
      { px: 76, col: '#FFFFFF', w: [['O', wt(2, 'o', 1, T.parara - 0.3) - 0.06], ['SE', wt(2, 'se', 1, T.parara - 0.15) - 0.06], ['PARARÁ', T.parara - 0.06], ['SOLA?', T.sola - 0.06]] }], { top: 472 });
    { const fin = 1 - sm(T.letraA - 0.15, T.letraA + 0.15, t), kA = pr(t, T.girando - 0.06, 0.3), kB = pr(t, T.parara - 0.06, 0.3);
      if (kA * fin > 0.01) { g.save(); g.globalAlpha = kA * fin; g.translate(540, TY - 10); cara('A', 'SIGUE GIRANDO EN VACÍO', CYAN2, kA, 56); g.restore(); }
      if (kB * fin > 0.01) { g.save(); g.globalAlpha = kB * fin; g.translate(540, TY + 112); cara('B', 'SE PARA SOLA', GOLD2, kB, 56); g.restore(); } }
    bloque(t, win(t, T.comenta - 0.1, T.final + 0.62), [
      { px: 100, col: '#FFFFFF', key: ['A', 'B'], kcol: GOLD2, w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.08], ['A', T.letraA - 0.06], ['O', wt(2, 'o', 2, T.letraB - 0.2) - 0.06], ['B', T.letraB - 0.06]] },
      { px: 62, col: '#FFFFFF', key: ['A'], kcol: CYAN2, w: [['A', T.letraA], ['·', T.letraA], ['SIGUE', T.letraA], ['GIRANDO', T.letraA], ['EN', T.letraA], ['VACÍO', T.letraA]] },
      { px: 62, col: '#FFFFFF', key: ['B'], kcol: GOLD2, w: [['B', T.letraB], ['·', T.letraB], ['SE', T.letraB], ['PARA', T.letraB], ['SOLA', T.letraB]] },
      { px: 54, col: '#C9CED6', w: [['LA', wt(2, 'la', 1, T.respuesta - 0.15) - 0.06], ['RESPUESTA,', T.respuesta - 0.06], ['AL', wt(2, 'al', 1, T.final - 0.15) - 0.06], ['FINAL', T.final - 0.06]] }], { top: 472 });
    // 3–8 · lo que sale en examen (1/6 … 6/6)
    const IT = [T.motor, T.permite, T.generalmente, T.principalmente, T.velocidad, T.entrada];
    let ni = 0; while (ni < 6 && t >= IT[ni] - 0.1) ni++;
    const cab = win(t, T.sale - 0.15, T.falta - 0.25);
    let yI = 600;
    if (cab > 0.01) {
      const rg = [['📋', T.sale - 0.12], ['LO', wt(3, 'lo', 1, T.sale - 0.15) - 0.06], ['QUE', wt(3, 'que', 1, T.sale - 0.1) - 0.06], ['SALE', T.sale - 0.06], ['EN', wt(3, 'en', 1, T.examen - 0.12) - 0.06], ['EXAMEN', T.examen - 0.06]];
      if (ni > 0) rg.push([`${ni}/6`, IT[ni - 1] - 0.1]);
      const b = bloque(t, cab, [{ px: 64, col: '#FFFFFF', key: ['EXAMEN', `${ni}/6`], kcol: GOLD2, w: rg }], { top: 472, t0: T.sale - 0.12 }); if (b) yI = b.y1 + 14;
    }
    const item = (i, rows, t1) => bloque(t, win(t, IT[i] - 0.1, t1), rows, { top: yI });
    item(0, [{ px: 74, col: '#FFFFFF', key: ['ELÉCTRICO'], kcol: GOLD2, w: [['MOTOR', T.motor - 0.06], ['DE', wt(3, 'de', 1, T.arrastre - 0.1) - 0.06], ['ARRASTRE', T.arrastre - 0.06], ['ELÉCTRICO', T.electrico - 0.06]] }], T.permite - 0.1);
    item(1, [{ px: 64, col: '#FFFFFF', w: [['PERMITE', T.permite - 0.06], ['INSTALARLA', wt(4, 'instalarla', 1, T.lejos - 0.5) - 0.06]] },
      { px: 74, col: '#FFFFFF', key: ['LEJOS', 'VENTILACIÓN'], kcol: GOLD2, w: [['LEJOS', T.lejos - 0.06], ['O', wt(4, 'o', 1, T.ventilacion - 0.3) - 0.06], ['SIN', wt(4, 'sin', 1, T.ventilacion - 0.15) - 0.06], ['VENTILACIÓN', T.ventilacion - 0.06]] }], T.generalmente - 0.1);
    item(2, [{ px: 74, col: '#FFFFFF', key: ['SUMERGIBLE,'], kcol: CYAN2, w: [['GENERALMENTE', T.generalmente - 0.06], ['SUMERGIBLE,', T.sumergible - 0.06]] },
      { px: 62, col: '#FFFFFF', key: ['SUPERFICIE'], kcol: GOLD2, w: [['AUNQUE', wt(5, 'aunque', 1, T.superficie - 0.8) - 0.06], ['PUEDE', wt(5, 'puede', 1, T.superficie - 0.5) - 0.06], ['SER', wt(5, 'ser', 1, T.superficie - 0.3) - 0.06], ['DE', wt(5, 'de', 1, T.superficie - 0.15) - 0.06], ['SUPERFICIE', T.superficie - 0.06]] }], T.principalmente - 0.1);
    item(3, [{ px: 74, col: '#FFFFFF', key: ['ACHIQUE'], kcol: GOLD2, w: [['PRINCIPALMENTE', T.principalmente - 0.06], ['PARA', wt(6, 'para', 1, T.achique - 0.3) - 0.06], ['ACHIQUE', T.achique - 0.06]] }], T.velocidad - 0.1);
    item(4, [{ px: 74, col: '#FFFFFF', key: ['IGUAL'], kcol: GOLD2, w: [['VELOCIDAD', T.velocidad - 0.06], ['SIEMPRE', wt(7, 'siempre', 1, T.igual - 0.35) - 0.06], ['IGUAL', T.igual - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['REGULA'], kcol: RED2, w: [['NO', wt(7, 'no', 1, T.regula - 0.3) - 0.06], ['SE', wt(7, 'se', 1, T.regula - 0.15) - 0.06], ['REGULA', T.regula - 0.06]] }], T.entrada - 0.1);
    item(5, [{ px: 74, col: '#FFFFFF', key: ['AXIAL'], kcol: CYAN2, w: [['ENTRADA', T.entrada - 0.06], ['Y', wt(8, 'y', 1, T.salida - 0.15) - 0.06], ['SALIDA', T.salida - 0.06], ['AXIAL', T.axial - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['BAJAS', 'PRESIONES'], kcol: GOLD2, w: [['POR', wt(8, 'por', 1, T.bajas - 0.4) - 0.06], ['ESO,', wt(8, 'eso', 1, T.bajas - 0.22) - 0.06], ['BAJAS', T.bajas - 0.06], ['PRESIONES', T.presiones - 0.06]] }], T.falta - 0.25);
    // los rótulos de cada punto, sobre las cosas (por debajo de los bloques)
    const YM = 880;
    rotulo(win(t, T.motor - 0.06, T.electrico - 0.05), P2W(...PB.dir(0.82).multiplyScalar(0.12).add(V(0, 0.4, 0)).toArray()), 260, 160, 300, 90, () => chip('MOTOR', GOLD2, 60), 1360, YM);
    rotulo(win(t, T.electrico - 0.06, T.permite - 0.15), P2W(PB.P.prensa.x, PB.P.prensa.y, PB.P.prensa.z), -250, 150, 330, 90, () => chip('⚡ ELÉCTRICO', GOLD2, 60), 1360, YM);
    rotulo(win(t, T.lejos - 0.06, T.generalmente - 0.15), V(7.02, yR(-6.2) + 0.02, -6.2), 200, 120, 250, 90, () => chip('LEJOS', GOLD2, 60), 1360, YM);
    rotulo(win(t, T.ventilacion - 0.06, T.generalmente - 0.15), V(4.9, GY + HC, -15.4), 120, 200, 420, 90, () => chip('SIN VENTILACIÓN', GOLD2, 60), 1360, YM);
    rotulo(win(t, T.sumergible - 0.06, T.sumergible + 0.75), P2W(0, 0.42, 0), -240, -160, 340, 90, () => chip('SUMERGIBLE', CYAN2, 60), 1360, YM);
    rotulo(win(t, T.superficie - 0.06, T.principalmente - 0.15), W.ps, 210, -170, 380, 90, () => chip('DE SUPERFICIE', GOLD2, 58), 1360, YM);
    rotulo(win(t, T.achique - 0.06, TL.baja0 + 0.05), MANG.userData.curva.getPointAt(1 - 0.32 / MANG.userData.L), 250, -170, 300, 90, () => chip('ACHIQUE', GOLD2, 62), 1360, YM);
    velocidad(t, win(t, T.velocidad - 0.08, T.entrada - 0.12));
    rotulo(win(t, T.entrada - 0.06, T.bajas - 0.1), P2W(...PB.dir(0.82).multiplyScalar(0.152).add(V(0, 0.12, 0)).toArray()), -230, 200, 290, 90, () => chip('ENTRADA', CYAN2, 60), 1400, YM);
    rotulo(win(t, T.salida - 0.06, T.bajas - 0.1), P2W(0, EB.YO + 0.03, 0), 250, -60, 260, 90, () => chip('SALIDA', CYAN2, 60), 1400, YM);
    rotulo(win(t, T.axial - 0.06, T.bajas - 0.1), P2W(0, 0.33, 0), 250, 150, 400, 90, () => chip('↑ POR EL EJE', CYAN2, 58), 1400, YM);
    rotulo(win(t, T.bajas - 0.06, T.falta - 0.25), P2W(PB.P.manometro.x, PB.P.manometro.y, PB.P.manometro.z), 230, 120, 400, 90, () => chip('BAJA PRESIÓN', GOLD2, 60), 1400, YM);
    // 9 · cuando falta líquido: la boya corta; no trabaja en vacío; la B
    bloque(t, win(t, wt(9, 'y', 1, T.falta - 0.4) - 0.08, wt(9, 'no', 1, T.vacio - 0.6) - 0.3), [
      { px: 84, col: '#FFFFFF', key: ['LÍQUIDO?'], kcol: CYAN2, w: [['¿Y', wt(9, 'y', 1, T.falta - 0.4) - 0.06], ['CUANDO', wt(9, 'cuando', 1, T.falta - 0.2) - 0.06], ['FALTA', T.falta - 0.06], ['LÍQUIDO?', T.liquido - 0.06]] }], { top: 472 });
    { PB.BOYA.updateMatrixWorld(true); const pb = PB.PIV.localToWorld(V(EB.LB, 0, 0));
      const ki = pr(t, T.interruptor - 0.06, 0.2), kb = pr(t, T.boya - 0.06, 0.2), kc = pr(t, T.corta - 0.06, 0.2);
      rotulo(win(t, T.interruptor - 0.08, TL.sale - 0.05), pb, 200, -330, 560, 220, () => {
        rr(-280, -110, 560, 220, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
        g.save(); g.globalAlpha *= ki; txt('INTERRUPTOR FLOTADOR', 0, -36, 58, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
        if (kb > 0) { g.save(); g.globalAlpha *= kb; txt('= BOYA', -112, 52, 66, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
        if (kc > 0) { g.save(); g.globalAlpha *= kc; txt('LA CORTA', 124, 52, 60, RED2, 400, 'center', 'Bebas'); g.restore(); }
      }, 1250, 640); }
    bloque(t, win(t, wt(9, 'no', 1, T.vacio - 0.6) - 0.08, TL.ph0 - 0.1), [
      { px: 84, col: '#FFFFFF', key: ['VACÍO'], kcol: GREEN2, w: [['NO', wt(9, 'no', 1, T.vacio - 0.6) - 0.06], ['TRABAJA', wt(9, 'trabaja', 1, T.vacio - 0.5) - 0.06], ['EN', wt(9, 'en', 1, T.vacio - 0.15) - 0.06], ['VACÍO', T.vacio - 0.06]] }], { top: 472 });
    bloque(t, win(t, T.laB - 0.1, TL.ph0 - 0.1), [{ px: 110, col: '#FFFFFF', key: ['B', 'SOLA'], kcol: GREEN2, w: [['B', T.laB - 0.08], ['·', T.laB - 0.08], ['SE', T.laB - 0.02], ['PARA', T.laB + 0.02], ['SOLA', T.laB + 0.06], ['✓', T.laB + 0.14]] }], { y: 1660, borde: GREEN2 });
    // 10 · la venta: debajo del móvil, y la placa
    bloque(t, win(t, T.prepara - 0.1, TL.placa + 0.15), [
      { px: 60, col: '#FFFFFF', key: ['OPOSICIÓN'], kcol: GOLD2, w: [['PREPARA', T.prepara - 0.06], ['TU', wt(10, 'tu', 1, T.oposicion - 0.15) - 0.06], ['OPOSICIÓN', T.oposicion - 0.06]] },
      { px: 54, col: '#FFFFFF', key: ['ORGANIZADO'], kcol: GOLD2, w: [['CON', wt(10, 'con', 1, T.material - 0.45) - 0.06], ['TODO', wt(10, 'todo', 1, T.material - 0.3) - 0.06], ['EL', wt(10, 'el', 1, T.material - 0.1) - 0.06], ['MATERIAL', T.material - 0.06], ['ORGANIZADO', T.organizado - 0.06]] },
      { px: 54, col: '#FFFFFF', key: ['CIENTOS'], kcol: RED2, w: [['SIN', wt(10, 'sin', 1, T.cientos - 0.65) - 0.06], ['GASTARTE', wt(10, 'gastarte', 1, T.cientos - 0.5) - 0.06], ['CIENTOS', T.cientos - 0.06], ['DE', wt(10, 'de', 1, T.cientos + 0.36) - 0.06], ['€', wt(10, 'euros', 1, T.cientos + 0.43) - 0.06]] }], { y: 1735 });
    placa(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones: la cámara a ≥ 2,5 m de las personas
function distancias(paso = 0.05) {
  const L = [['BH', BH], ['BC', BC], ['BA', BA], ...CUR.map((c, i) => ['C' + i, c])], out = {};
  for (let t = TL.c1 + 0.3; t <= T.end; t += paso) {
    update(t);
    for (const [n, P] of L) {
      const p = P.G.position, c = cam.position, y = cl(c.y, p.y, p.y + P.info.H), d = Math.hypot(c.x - p.x, c.y - y, c.z - p.z);
      if (!out[n] || d < out[n].d) out[n] = { d: +d.toFixed(2), t: +t.toFixed(2) };
    }
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { get E() { return E; }, scene, cam, THREE, renderer, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, proj, distancias,
  P2W, BW, nivel, get W() { return W; }, get PB() { return PB; }, get GAR() { return GAR; }, get B() { return { BH, BC, BA }; }, get CUR() { return CUR; }, ARRIBA, ABAJO, get CHD() { return CHD; }, get ESPUMA() { return ESPUMA; }, hP };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build();
    await R.listo();
    setupTimes();
    prepararCajas();
    // compila los dos juegos de luces con todo a la vista (así no hay tirones al pasar de abajo a la calle)
    update(TL.puerta);
    for (const o of [...ARRIBA, ...ABAJO, PB.RX, PB.FL, BUR, MOT, REFL, PH.group, VELO, CHD.mesh, CHD.gotas, ESPUMA, AGUA_INF]) o.visible = true;
    for (const e of ESTADOS) { ESTADO = null; luces(e); renderer.compile(scene, cam); }
    ESTADO = null;
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'electrobomba: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
