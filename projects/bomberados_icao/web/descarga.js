// DESCARGA.JS — más de 3.000 litros de agua que caen de un helicóptero sobre el pinar: masa, jirones, velo y gotas; golpe contra las copas y vapor (r170, sin postproceso).
//   const D = await makeDescarga(THREE, R, { renderer, E, scene });  scene.add(D.G);  D.set(t, e, cam);          (cam ya colocada: set pinta el vapor en un pase aparte)
//   e = { t0, dur, boca: [[t, x, y, z], …], suelo: { a, b, c }, copas, viento: [x, y, z], vapor: 0–1 [, prisa: 1, brillo: 0.10, pesa: true] }
//   Terreno y pinos: uniforms: { ...D.mojadoU }, fragmentShader: D.mojadoGLSL + '… float m = mojado(vW, t); …'     D.huella → { t1, t2, centro, eje, largo, ancho }   D.mojadoEn(x, z) → instante
// · Cada gota sigue una fórmula cerrada de su edad (gravedad + rozamiento lineal + viento). Las de un mismo «dedo» salen juntas y se separan solo por el rozamiento: la gorda
//   delante, la llovizna detrás; de ahí salen los jirones y el velo, sin dibujarlos. · Fichas horneadas por descarga_hornear.py, ordenadas de lejos a cerca y con la sombra
//   que el agua se hace a sí misma (rejilla en la CPU). · Vapor: volumen con rayos; bultos y sombra gruesa en una rejilla de la CPU, coliflor en la tarjeta.
// t en segundos, el mismo reloj que e.t0. prisa: multiplica la velocidad de la caída (1 = la de verdad: 2,1–2,2 s para 24 m; 1,3 → 1,7 s). brillo: luz naranja del fuego en lo de abajo.
// Función pura de t (la tabla de impactos sale solo de e). Pintado: vapor 20 · bloque del primer instante 20,5 · agua 21 · gotas 23 (cada pase sabe si el otro va delante).
import { ruido3 } from './descarga_ruido.js';
const AQUI = new URL('.', import.meta.url).href, G0 = 9.81, TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mx = (a, b, x) => a + (b - a) * x;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const gau = i => Math.sqrt(-2 * Math.log(1 - 0.9995 * rnd(i))) * Math.cos(TAU * rnd(i + 0.137));
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const NA = 48, NB = 52, NP = 8, NV = 130, NS = 190, NG = 11000, ND = 1300;                   // dedos del bloque y de la boca, fichas por dedo, velo, salpicaduras, gotas, goteo

const FV = /* glsl */`attribute vec4 iP, iA, iC; attribute vec2 iD; varying vec2 vU; varying vec4 vC; varying vec3 vN2, vR, vD;
void main() {
  vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); vec3 a = (viewMatrix * vec4(iA.xyz, 0.0)).xyz; float l = length(a.xy); vec2 u = l > 1e-4 ? a.xy / l : vec2(0.0, 1.0), d = vec2(u.y, -u.x);
  float fl = iD.x, st = mix(1.0, iA.w, l); vec2 q = position.xy * 2.0; mv.xy += (d * q.x * fl / sqrt(st) + u * q.y * sqrt(st)) * iP.w;
  vR = vec3(d * fl, 0.0); vN2 = vec3(u, 0.0); float f = floor(iC.z + 0.5); vec2 c = vec2(mod(f, 4.0), 3.0 - floor(f / 4.0)); vU = (c + 0.5 + position.xy * 0.985) * 0.25;
  vC = iC; vD = vec3(iD.y, 0.0, length(mv.xyz)); gl_Position = projectionMatrix * mv; if (iC.x * smoothstep(1.5, 4.0, -mv.z) < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FF = /* glsl */`uniform sampler2D tJ; uniform vec3 uSol, uSolV, uCie, uSue, uFue; varying vec2 vU; varying vec4 vC; varying vec3 vN2, vR, vD; layout(location = 1) out vec4 o1;
void main() {
  vec4 j = texture2D(tJ, vU); float a = j.r; a = smoothstep(vD.x, 1.0, a) * (1.0 + 0.35 * vD.x); a = 1.0 - pow(1.0 - min(a, 0.96), max(vC.x, 0.02) * 2.0); a *= min(1.0, vC.x * 2.2); if (a < 0.012) discard;
  vec2 g = j.gb * 2.0 - 1.0; vec3 n = normalize(vec3(vR.xy * g.x + vN2.xy * g.y, 0.55));
  float lu = 0.5 + 0.5 * dot(n, uSolV), fino = 1.0 - j.r; lu = lu * lu * 1.25 + 0.42 * fino * fino;                                         // cara al sol, y el borde fino que se enciende a contraluz
  float ci = 0.62 + 0.38 * n.y; vec3 c = uSol * lu * vC.y + uCie * ci * (0.38 + 0.62 * vC.y) * (0.80 + 0.20 * fino) + uSue * (1.0 - ci) + uFue * vC.w * (0.5 - 0.5 * n.y);
  gl_FragColor = vec4(sqrt(c * 0.5) * a, a); o1 = vec4(vD.z * a, 0.0, 0.0, a);
}`;
// gotas: rayitas de lo que recorren en 1/110 s
const GV = /* glsl */`attribute vec4 iP, iA; uniform float uAlto; varying vec2 vQ; varying float vA; varying float vS;
void main() {
  vec4 m = viewMatrix * vec4(iP.xyz, 1.0), n = viewMatrix * vec4(iP.xyz + iA.xyz, 1.0); float dc = max(0.1, -m.z), px = projectionMatrix[1][1] / dc * uAlto * 0.5, r = iP.w, w = max(r, 0.62 / px); vA = abs(iA.w) * min(1.0, r / w * 1.35) * smoothstep(1.5, 4.0, dc); vS = iA.w < 0.0 ? 0.0 : 1.0;
  if (vA < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 d = n.xy - m.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0); vec2 q = position.xy * 2.0; vQ = q; m.xy += d * q.y * (w * 1.15 + l * 0.5) + vec2(-d.y, d.x) * q.x * w * 1.15; gl_Position = projectionMatrix * m;
}`;
const GF = /* glsl */`uniform vec3 uSol, uCie; varying vec2 vQ; varying float vA; varying float vS; void main() { float a = vA * (1.0 - smoothstep(0.45, 1.0, abs(vQ.x))) * (1.0 - smoothstep(0.55, 1.0, abs(vQ.y))); if (a < 0.02) discard; gl_FragColor = vec4(uSol * mix(0.12, 0.95, vS) + uCie, 1.0); ${FIN} gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`;
// el bloque: la pesa de hierro hecha agua, que se estira, se arruga y se rompe
const BV = /* glsl */`uniform vec4 uH; uniform vec3 uVb; uniform float uEd; uniform sampler3D tR; varying vec3 vL, vW, vN1; 
vec3 sitio(vec3 p, out float n) { float h = p.y, a = uEd, m = mix(2.1, 1.25, h); vec3 q = vec3(p.x * m, -4.9 + 3.6 * h, p.z * m); n = texture(tR, q * 0.11 + vec3(0.0, a * 0.7, 0.0)).b - 0.5; float n2 = texture(tR, q * 0.29 + vec3(0.3, a * 0.9, 0.0)).b - 0.5, f = smoothstep(0.02, 0.45, a);
  q.xz *= 1.0 + a * (0.55 + 0.7 * (1.0 - h)) * f + (n * 0.5 + n2 * 0.25) * f; q.y += -4.905 * a * a - a * (1.0 - h) * 1.2 + (n * 1.6 + n2 * 0.8) * f - a * a * 6.0 * max(0.0, n) ; return q + uH.xyz + uVb * a; }
void main() { float n; vW = sitio(position, n); vL = position; vN1 = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
const BF = /* glsl */`uniform vec3 uSol, uSolD, uCie, uSue; uniform float uEd; uniform sampler2D tJ; varying vec3 vL, vW, vN1;
void main() {                                                                                          // la espuma sale de las mismas fichas que el resto del agua
  bool lx = abs(vN1.x) > 0.5, ly = abs(vN1.y) > 0.5; vec3 T1 = lx ? vec3(0.0, 0.0, -vN1.x) : vec3(ly ? 1.0 : vN1.z, 0.0, 0.0), T2 = ly ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0); float lat = dot(vL, T1), al = ly ? -vL.z * 0.5 : vL.y - 0.5, f = lx ? 1.0 : ly ? 2.0 : vN1.z > 0.0 ? 0.0 : 3.0;
  vec2 u = vec2(lat * 0.25, al * 0.52 - 0.03 + uEd * 0.35); vec4 j = texture2D(tJ, (vec2(f, 3.0) + 0.5 + u) * 0.25), j2 = texture2D(tJ, (vec2(mod(f + 1.0, 4.0), 3.0) + 0.24 + 0.52 * abs(mod(vec2(lat * 0.75, al * 1.6 + uEd * 1.3) + 0.3, 2.0) - 1.0)) * 0.25);
  float k = max(j.r, j2.r * 0.75) - 0.8 * smoothstep(0.06, 0.17, uEd) * smoothstep(0.55, 1.0, max(abs(lat), 2.0 * abs(al))), roto = smoothstep(0.08, 0.21, uEd) * 1.25 - 0.12, a = smoothstep(roto - 0.12, roto + 0.12, k) * mix(1.0, smoothstep(0.10, 0.50, abs(dot(vN1, normalize(cameraPosition - vW)))), smoothstep(0.03, 0.09, uEd)); if (a < 0.02) discard;
  vec2 g = (j.gb * 2.0 - 1.0) * 0.75 + (j2.gb * 2.0 - 1.0) * 0.55; vec3 n = normalize(vN1 * 0.75 + T1 * g.x + T2 * g.y); float lu = 0.5 + 0.5 * dot(n, uSolD), es = smoothstep(0.38, 0.88, k + 0.35 * smoothstep(0.0, 0.18, uEd));
  vec3 blanco = uSol * (lu * lu * 1.25 + 0.05) + uCie * (0.62 + 0.38 * n.y), agua = uCie * vec3(0.36, 0.50, 0.53) + uSol * vec3(0.16, 0.20, 0.20) * lu, v = normalize(cameraPosition - vW); float br = pow(max(0.0, dot(reflect(-v, n), uSolD)), 30.0) * 1.2;
  gl_FragColor = vec4(mix(agua + br * uSol, blanco, es), 1.0); ${FIN} gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;
// vapor
const VV = /* glsl */`varying vec2 vN; void main() { vN = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const VF = /* glsl */`precision highp float; precision highp sampler3D; uniform sampler3D tR, tF; uniform mat4 uInv; uniform vec3 uCam, uSolD, uSol, uCie, uSue, uFue, uA, uB, uDes; uniform float uFuerza; varying vec2 vN; layout(location = 1) out vec4 o1;
float dens(vec3 p, vec4 f, float fino) { vec3 q = (p - uDes) * 0.068; float b, m = texture(tR, q * 0.43 + 0.37).g; q += (m - 0.5) * vec3(0.16, 0.10, -0.14); b = texture(tR, q).b; float g = fino > 0.5 ? texture(tR, q * 2.7 + 0.31).b : 0.5, h = fino > 0.9 ? texture(tR, q * 6.1 + 0.11).b : 0.5;
  float e = f.r * 2.0 - 1.0, viejo = f.b; return clamp((e + (b - 0.52) * 1.15 + (m - 0.5) * 0.65 + (g - 0.5) * (0.42 + 0.45 * viejo) + (h - 0.5) * 0.30 - viejo * 1.05) * mix(5.5, 2.0, viejo), 0.0, 1.0) * mix(1.0, 0.25, viejo); }
void main() {
  gl_FragColor = vec4(0.0); o1 = vec4(0.0); vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam), i0 = (uA - uCam) / rd, i1 = (uB - uCam) / rd, mi = min(i0, i1), ma = max(i0, i1);
  float t = max(max(mi.x, mi.y), max(mi.z, 0.5)), tb = min(ma.x, min(ma.y, ma.z)); if (tb <= t) return; vec3 K = 1.0 / (uB - uA);
  float Tr = 1.0, z = 0.0, zw = 0.0; vec3 C = vec3(0.0); float paso = 0.0;
  for (int i = 0; i < 52; i++) { if (t > tb || Tr < 0.03) break; vec3 p = uCam + rd * t; vec4 f = texture(tF, (p - uA) * K); float e = f.r * 2.0 - 1.0; if (e < -0.72) { t += 1.5; continue; }
    float d = dens(p, f, 1.0); if (d < 0.01) { paso = 0.7; t += paso; continue; } if (paso > 0.0) { float q = t - paso, r = t; for (int k = 0; k < 3; k++) { float m = 0.5 * (q + r); vec3 pq = uCam + rd * m; if (dens(pq, texture(tF, (pq - uA) * K), 1.0) > 0.01) r = m; else q = m; } t = r + 0.12; paso = 0.0; p = uCam + rd * t; f = texture(tF, (p - uA) * K); e = f.r * 2.0 - 1.0; d = dens(p, f, 1.0); }
    vec3 ps = p + uSolD * 0.9; vec3 pm = p + uSolD * 0.45; float s1 = dens(ps, texture(tF, (ps - uA) * K), 0.0), s0 = dens(pm, texture(tF, (pm - uA) * K), 0.6), od = s1 * 1.1 + s0 * 0.75, so = f.g * (0.88 * exp(-od * 1.5) + 0.12), am = (0.34 + 0.66 * exp(-max(e, 0.0) * 2.6)) * (0.62 + 0.38 * exp(-s0 * 1.3)), dt = 0.58;
    vec3 L = uSol * so * 0.80 + uCie * am * 0.92 + uSue * 0.2 * (1.0 - f.a) + uFue * (1.0 - f.a) * (1.0 - f.a) * 0.6; float a = 1.0 - exp(-d * dt * 1.35 * uFuerza); C += Tr * a * L; z += Tr * a * t; zw += Tr * a; Tr *= 1.0 - a; t += dt; }
  float A = 1.0 - Tr; A = A > 0.97 ? 1.0 : A / 0.97; gl_FragColor = vec4(C / max(1e-4, 1.0 - Tr) * A, A); o1 = vec4(z / max(zw, 1e-4) * A, 0.0, 0.0, 1.0);
}`;
const CF = /* glsl */`uniform sampler2D tH, tZ, tHA, tZA; uniform float uRaiz, uDel; uniform mat4 uInv, uPV; uniform vec3 uCam; varying vec2 vN;
void main() { vec2 u = vN * 0.5 + 0.5; vec4 v = texture2D(tH, u); if (v.a < 0.006) discard; float t = texture2D(tZ, u).r / v.a; vec4 w = uInv * vec4(vN, 1.0, 1.0); vec4 c = uPV * vec4(uCam + normalize(w.xyz / w.w - uCam) * t, 1.0); gl_FragDepth = clamp(c.z / c.w * 0.5 + 0.5, 0.0, 1.0);
  float a = v.a; if (uDel > 0.5) { vec4 g = texture2D(tHA, u); a *= 1.0 - g.a * smoothstep(-1.0, 1.5, t - texture2D(tZA, u).r / max(g.a, 0.01)) * 0.96; } vec3 col = v.rgb / v.a; gl_FragColor = vec4(uRaiz > 0.5 ? col * col * 2.0 : col, 1.0); ${FIN} gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`;
const mojadoGLSL = /* glsl */`uniform sampler2D tMoj; uniform vec4 uMojR; uniform vec3 uMojS; uniform float uMojC;
// 0 seco … 1 recién empapado. w: punto del mundo; t: el mismo reloj que set()
float mojado(vec3 w, float t) { vec2 u = (w.xz - uMojR.xy) * uMojR.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0; vec4 m = texture2D(tMoj, u); float baja = max(0.0, uMojS.x + uMojS.y * w.x + uMojS.z * w.z + uMojC - w.y) / 11.0; return m.g * smoothstep(0.0, 0.30, t - m.r - baja); }
`;

export async function makeDescarga(THREE, R, { renderer, E, scene }) {
  const G = new THREE.Group(); G.name = 'descarga'; G.frustumCulled = false; const V3 = (...a) => new THREE.Vector3(...a);
  const tJ = await new THREE.TextureLoader().loadAsync(AQUI + 'descarga/jirones.webp'); tJ.colorSpace = THREE.NoColorSpace; tJ.generateMipmaps = true; tJ.minFilter = THREE.LinearMipmapLinearFilter; tJ.anisotropy = 1; tJ.premultiplyAlpha = false;
  const tR = ruido3(THREE), PREM = { transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const SD = V3(-0.649, 0.742, -0.168).normalize(); if (E?.dir) SD.copy(E.dir).normalize();
  const S = { value: new THREE.Color(0.991, 1.0, 0.912).multiplyScalar(4.434 * 0.318 * 0.86) }, C = { value: new THREE.Color(0.30, 0.355, 0.43) }, U0 = { value: new THREE.Color(0.075, 0.085, 0.085) }, F0 = { value: new THREE.Color(1.0, 0.34, 0.07) };
  // ------------------------------------------------------------ fichas
  const NF = (NA + NB) * NP + NV + NS, inst = (n, k) => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); for (const [a, s] of Object.entries(k)) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, b); } return g; };
  const gF = inst(NF, { iP: 4, iA: 4, iC: 4, iD: 2 }), uF = { tJ: { value: tJ }, uSol: S, uSolV: { value: V3() }, uCie: C, uSue: U0, uFue: F0 };
  const mF = new THREE.Mesh(gF, new THREE.ShaderMaterial({ uniforms: uF, vertexShader: FV, fragmentShader: FF, side: THREE.DoubleSide, ...PREM, depthTest: false, toneMapped: false })); mF.frustumCulled = false; const esA = new THREE.Scene(); esA.add(mF);
  const gG = inst(NG + ND, { iP: 4, iA: 4 }), uG = { uSol: S, uCie: C, uAlto: { value: 1920 } }, mG = new THREE.Mesh(gG, new THREE.ShaderMaterial({ uniforms: uG, vertexShader: GV, fragmentShader: GF, side: THREE.DoubleSide, ...PREM })); mG.frustumCulled = false; mG.renderOrder = 23; G.add(mG);
  const gB = new THREE.BoxGeometry(2, 1, 2, 22, 22, 22).translate(0, 0.5, 0), uB = { uH: { value: new THREE.Vector4() }, uVb: { value: V3() }, uEd: { value: 0 }, tR: { value: tR }, tJ: { value: tJ }, uSol: S, uSolD: { value: SD }, uCie: C, uSue: U0 };
  const mB = new THREE.Mesh(gB, new THREE.ShaderMaterial({ uniforms: uB, vertexShader: BV, fragmentShader: BF, ...PREM })); mB.frustumCulled = false; mB.renderOrder = 20.5; G.add(mB);
  // ------------------------------------------------------------ vapor
  const N3 = 38, dF = new Uint8Array(N3 * N3 * N3 * 4), tF = new THREE.Data3DTexture(dF, N3, N3, N3); tF.format = THREE.RGBAFormat; tF.type = THREE.UnsignedByteType; tF.minFilter = tF.magFilter = THREE.LinearFilter; tF.unpackAlignment = 1; tF.needsUpdate = true;
  const uV = { tR: { value: tR }, tF: { value: tF }, uInv: { value: new THREE.Matrix4() }, uCam: { value: V3() }, uSolD: { value: SD }, uSol: S, uCie: C, uSue: U0, uFue: { value: new THREE.Color() }, uA: { value: V3() }, uB: { value: V3() }, uDes: { value: V3() }, uFuerza: { value: 1 } };
  const esV = new THREE.Scene(), caV = new THREE.Camera(), plano = () => new THREE.PlaneGeometry(2, 2), qV = new THREE.Mesh(plano(), new THREE.ShaderMaterial({ uniforms: uV, vertexShader: VV, fragmentShader: VF, depthTest: false, depthWrite: false, toneMapped: false })); qV.frustumCulled = false; esV.add(qV);
  const uC = { tH: { value: null }, tZ: { value: null }, uRaiz: { value: 0 }, uDel: { value: 0 }, tHA: { value: null }, tZA: { value: null }, uInv: uV.uInv, uCam: uV.uCam, uPV: { value: new THREE.Matrix4() } }, mV = new THREE.Mesh(plano(), new THREE.ShaderMaterial({ uniforms: uC, vertexShader: VV, fragmentShader: CF, ...PREM })); mV.frustumCulled = false; mV.renderOrder = 20; mV.visible = false; G.add(mV);
  const uA = { ...uC, tH: { value: null }, tZ: { value: null }, uRaiz: { value: 1 }, uDel: { value: 0 }, tHA: { value: null }, tZA: { value: null } }, mA = new THREE.Mesh(plano(), new THREE.ShaderMaterial({ uniforms: uA, vertexShader: VV, fragmentShader: CF, ...PREM })); mA.frustumCulled = false; mA.renderOrder = 21; mA.visible = false; G.add(mA);
  const RES = window.VAPOR_RES || 480, RESA = window.AGUA_RES || 0.7; let rt = null, rtA = null; const sz = new THREE.Vector2();
  // ------------------------------------------------------------ mojado
  const NM = 64, dM = new Float32Array(NM * NM * 4), hM = new Uint16Array(NM * NM * 4), tM = new THREE.DataTexture(hM, NM, NM, THREE.RGBAFormat, THREE.HalfFloatType); tM.minFilter = tM.magFilter = THREE.LinearFilter;
  const mojadoU = { tMoj: { value: tM }, uMojR: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uMojS: { value: V3() }, uMojC: { value: 13 } };

  // ------------------------------------------------------------ la tabla: de dónde sale, con qué velocidad y cuándo golpea cada ficha. Solo depende de e
  let firma = '', P = [], GO = [], VA = [], DR = [], W = [2.6, 0, -1.2], e = null; const huella = { t1: 0, t2: 0, centro: [0, 0], eje: [0, 1], largo: 0, ancho: 0 };
  function boca(t) { const b = e.boca, n = b.length; if (n === 1) return [b[0][1], b[0][2], b[0][3], 0, 0, 0]; let i = 0; while (i < n - 2 && t > b[i + 1][0]) i++; const p = b[i], q = b[i + 1], d = Math.max(1e-4, q[0] - p[0]), u = (t - p[0]) / d, c = Math.max(-0.5, u), r = [];
    for (let k = 1; k < 4; k++) r.push(p[k] + (q[k] - p[k]) * c); const a = b[Math.max(0, i - 1)], z = b[Math.min(n - 1, i + 2)], D = Math.max(1e-4, z[0] - a[0]); for (let k = 1; k < 4; k++) r.push((z[k] - a[k]) / D); return r; }
  // posición y velocidad a la edad a: rozamiento lineal k → velocidad límite g/k
  const O = new Float64Array(6);
  function vuela(p, a) { const k = p.k, x = Math.exp(-k * a), f = (1 - x) / k, vy = W[1] - G0 / k; O[3] = W[0] + (p.v[0] - W[0]) * x; O[4] = vy + (p.v[1] - vy) * x; O[5] = W[2] + (p.v[2] - W[2]) * x;
    O[0] = p.p[0] + W[0] * a + (p.v[0] - W[0]) * f; O[1] = p.p[1] + vy * a + (p.v[1] - vy) * f; O[2] = p.p[2] + W[2] * a + (p.v[2] - W[2]) * f; return O; }
  const copa = (x, z) => e.suelo.a + e.suelo.b * x + e.suelo.c * z + (e.copas ?? 13);
  function impacto(p, baja = 0) { let a = 0, b = 14; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, o = vuela(p, m); if (o[1] > copa(o[0], o[2]) - baja) a = m; else b = m; } return b; }
  function sale(i, bloque, s, sep) {                              // de dónde y con qué velocidad: s 0 (cabeza) … 1 (cola)
    const pr = 1; if (bloque) { const I = Math.floor(i) + 1, h = (I * 0.8191725 + 0.1) % 1, m = mx(2.1, 1.25, h) * 0.86, u = (I * 0.6710436 + 0.3) % 1 * 2 - 1, w = (I * 0.5497005 + 0.3) % 1 * 2 - 1, tau = 0.005 + 0.05 * h + 0.05 * s, o = boca(e.t0 + tau);
      return { tau, p: [o[0] + u * m, o[1] - 4.75 + 3.3 * h, o[2] + w * m], v: [o[3] + u * 2.7 + gau(i * 5.3) * sep, o[4] - 1.0 - 3.4 * (1 - 0.7 * h) * rnd(I * 7.7 + 2) ** 1.6, o[5] + w * 2.7 + gau(i * 7.9 + 5) * sep] }; }
    const f = Math.pow((i % NB + rnd(i * 1.9)) / NB, 1.05), tau = 0.10 + (e.dur - 0.10) * f + 0.10 * s, o = boca(e.t0 + tau), q = 1 - 0.45 * sm(0.7, 1, f);
    return { tau, p: [o[0] + gau(i * 3.3 + 9) * 0.45, o[1] - 1.3, o[2] + gau(i * 4.1 + 2) * 0.45], v: [o[3] + gau(i * 5.3) * sep * 1.45, o[4] - 5.0 * q, o[5] + gau(i * 7.9 + 5) * sep * 1.45], q };
  }
  function tabla() {
    P = []; GO = []; VA = []; DR = []; W = e.viento || [2.6, 0, -1.2]; const imp = [];
    for (let c = 0; c < NA + NB; c++) { const bl = c < NA, id = c * 13.7 + 1, kc = mx(0.15, 0.46, rnd(id + 4) ** 1.4) + (bl ? 0 : 0.05), tam = mx(0.62, 1.55, rnd(id + 6) ** 1.3), se = mx(0.75, 1.7, rnd(id + 9) ** 2);
      for (let j = 0; j < NP; j++) { const s = j / (NP - 1), i = id + j * 0.0, o = sale(bl ? c + 0.5 : c - NA, bl, s, 1.12 * se), r = n => gau(id * 3.7 + j * 11.3 + n) * (0.35 + 0.85 * s);
        const p = { ...o, k: kc * (1 + 4.6 * s ** 1.5) * mx(0.9, 1.12, rnd(id + j * 3.3)), s, r0: tam * mx(0.80, 0.95, s) * (bl ? 1.15 : 0.95), cre: mx(0.34, 0.74, s), a: mx(1, 0.62, s) * (o.q ?? 1), f: j === 1 && bl ? Math.floor(rnd(id + j) * 4) : 4 + Math.floor(rnd(id * 1.3 + j * 7.1) * 6), st: mx(1.75, 2.3, s) * mx(0.9, 1.25, rnd(id + j * 5.1)), fl: rnd(id + j * 9.7) < 0.5 ? -1 : 1, se: rnd(id + j * 2.9), c };
        p.v = [p.v[0] + r(1), p.v[1] + r(2) * 0.6 + 4.2 * s - 1.2 * (1 - s) * rnd(id + 15), p.v[2] + r(3)]; p.ai = impacto(p, 1.0 + 2.5 * p.se); P.push(p); const q = vuela(p, p.ai); imp.push([q[0], q[2], e.t0 + p.tau + p.ai, 1 - 0.6 * s, q[3], q[4], q[5], q[1], p]); } }
    for (let i = 0; i < NV; i++) { const bl = i % 5 < 2, o = sale(bl ? i * 2 + 70.5 : i * 1.7 % NB, bl, rnd(i + 0.4), 2.1), p = { ...o, k: mx(0.55, 2.6, rnd(i * 1.7 + 8) ** 1.5), s: 1, r0: mx(0.9, 1.6, rnd(i + 31)), cre: mx(0.7, 1.35, rnd(i + 77)), a: mx(0.30, 0.55, rnd(i + 12)), f: 10 + Math.floor(rnd(i * 2.1 + 3) * 3), st: mx(1.1, 1.8, rnd(i + 5)), fl: rnd(i + 9) < 0.5 ? -1 : 1, se: rnd(i + 21), velo: 1, c: i }; p.ai = impacto(p, 2); P.push(p); }
    // salpicadura: de los golpes más gordos
    imp.sort((a, b) => b[3] - a[3] || a[2] - b[2]); const ng = Math.min(imp.length, Math.floor(NS * 1.0));
    for (let i = 0; i < ng; i++) { const m = imp[Math.floor(i / ng * imp.length * 0.62)], g = rnd(i * 3.3) * TAU, q = mx(1.5, 6.5, rnd(i * 1.3 + 4)), ho = [m[4] * 0.22 + Math.cos(g) * q, mx(2.0, 7.5, rnd(i * 2.7 + 1)), m[6] * 0.22 + Math.sin(g) * q];
      P.push({ salp: 1, tau: m[2] - e.t0 + 0.05 * rnd(i), p: [m[0] + Math.cos(g) * 0.5, m[7] + 0.4, m[1] + Math.sin(g) * 0.5], v: ho, k: 1.5, s: 0.5, r0: mx(0.35, 0.7, rnd(i + 3)), cre: mx(1.4, 2.8, rnd(i + 8)), a: mx(0.55, 0.95, rnd(i + 2)), f: 13 + Math.floor(rnd(i * 5.7) * 3), st: mx(1.0, 1.5, rnd(i + 61)), fl: rnd(i + 19) < 0.5 ? -1 : 1, se: rnd(i + 41), ai: 99, vida: mx(0.55, 1.15, rnd(i + 17)), c: i }); }
    // gotas sueltas, pegadas a los dedos
    for (let i = 0; i < NG; i++) { const d = P[Math.floor(rnd(i * 1.13 + 0.7) * (NA + NB)) * NP], s = rnd(i * 2.71) ** 0.8, L = i % 4 === 0 ? 2.1 : 1.2; const p = { tau: d.tau + 0.12 * s, p: [d.p[0] + gau(i + 0.21) * 0.3, d.p[1] + gau(i + 0.31) * 0.3, d.p[2] + gau(i + 0.43) * 0.3], v: [d.v[0] + gau(i * 1.9 + 1) * 0.95 * L, d.v[1] + gau(i * 2.3 + 2) * 0.75 * L, d.v[2] + gau(i * 3.1 + 3) * 0.95 * L], k: d.k * (0.8 + 4.5 * s * s), r: mx(0.008, 0.028, rnd(i * 4.7) ** 3), a: mx(0.35, 0.95, rnd(i * 3.9)), se: rnd(i * 5.9), n: 0 }; p.ai = impacto(p, 3 * p.se); GO.push(p); }
    // huella y mapa de lo mojado
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, sw = 0, cx = 0, cz = 0, t1 = 1e9, t2 = 0; for (const m of imp) { x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); z0 = Math.min(z0, m[1]); z1 = Math.max(z1, m[1]); sw += m[3]; cx += m[0] * m[3]; cz += m[1] * m[3]; t1 = Math.min(t1, m[2]); } { const o = imp.map(m => [m[2], m[3]]).sort((a, b) => a[0] - b[0]); let q = 0; for (const m of o) { q += m[1]; if (q > 0.85 * sw) { t2 = m[0]; break; } } } cx /= sw; cz /= sw;
    let a = 0, b = 0, c = 0; for (const m of imp) { const u = m[0] - cx, w = m[1] - cz; a += u * u * m[3]; b += u * w * m[3]; c += w * w * m[3]; } a /= sw; b /= sw; c /= sw; const an = 0.5 * Math.atan2(2 * b, a - c), h = Math.hypot((a - c) / 2, b);
    Object.assign(huella, { t1, t2, centro: [cx, cz], eje: [Math.cos(an), Math.sin(an)], largo: 4 * Math.sqrt((a + c) / 2 + h), ancho: 4 * Math.sqrt((a + c) / 2 - h) });
    const ma = 5; x0 -= ma; x1 += ma; z0 -= ma; z1 += ma; mojadoU.uMojR.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); mojadoU.uMojS.value.set(e.suelo.a, e.suelo.b, e.suelo.c); mojadoU.uMojC.value = e.copas ?? 13;
    for (let j = 0; j < NM; j++) for (let i = 0; i < NM; i++) { const x = mx(x0, x1, (i + 0.5) / NM), z = mx(z0, z1, (j + 0.5) / NM), o = (j * NM + i) * 4; let s = 0, tw = 0, q = 0; for (const m of imp) { const d = ((m[0] - x) ** 2 + (m[1] - z) ** 2) / 3.6; if (d > 9) continue; const g = Math.exp(-d) * m[3]; s += g; const y = g * Math.exp(-(m[2] - t1) * 2.2); q += y; tw += y * m[2]; } dM[o] = s > 1e-6 && q > 1e-9 ? tw / q : t2 + 0.5; dM[o + 1] = 1 - Math.exp(-s * 1.5); }
    for (let i = 0; i < dM.length; i++) hM[i] = THREE.DataUtils.toHalfFloat(dM[i]); tM.needsUpdate = true;
    // goteo entre las ramas, durante dos o tres segundos
    for (let i = 0; i < ND; i++) { const m = imp[Math.floor(rnd(i * 1.37 + 5) * imp.length)], n = rnd(i * 2.9 + 1); DR.push({ t: m[2] + 0.15 + 2.6 * n * n, x: m[0] + gau(i + 0.7) * 1.3, z: m[1] + gau(i + 0.9) * 1.3, y: mx(0.25, 1.0, rnd(i * 3.7)), r: mx(0.012, 0.030, rnd(i * 4.3) ** 2), a: mx(0.4, 0.8, rnd(i + 2.2)) * (1 - 0.6 * n) }); }
    // vapor: burbujas que nacen de los golpes y suben
    const lim = 0.55 * Math.hypot(huella.largo, huella.ancho) / 1.41, vi = imp.filter(m => m[3] > 0.45 && Math.hypot(m[0] - cx, m[1] - cz) < lim); for (let i = 0; i < 46; i++) { const m = vi[Math.floor((i + rnd(i * 1.9)) / 46 * vi.length * 0.999)], g = rnd(i * 2.3 + 6) * TAU, q = Math.sqrt(rnd(i * 4.1 + 2)), dx = m[0] - cx, dz = m[1] - cz, dl = Math.hypot(dx, dz) + 1, gr = i % 3 === 0 ? 1 : 0;
      VA.push({ t: Math.min(m[2], t1 + 0.9) + 0.02 + 0.40 * rnd(i * 3.3), x: cx + dx * 0.85 + Math.cos(g) * q, z: cz + dz * 0.85 + Math.sin(g) * q, u: dx / dl * mx(1, 2.6, q), w: dz / dl * mx(1, 2.6, q), sube: mx(3.2, 10.5, rnd(i * 5.1 + 1)) * (gr ? 1.45 : 1) * (1.2 - 0.05 * dl), r: mx(1.5, 3.4, rnd(i * 6.7)) * (gr ? 1.2 : 1), vida: mx(2.9, 5.0, rnd(i * 7.3)), fa: rnd(i + 0.6) * TAU }); }
  }

  // ------------------------------------------------------------ sombra del agua sobre sí misma: rejilla anclada al mundo
  const TAPA = window.TAPA ?? 3.6, Q = 1.5, NX = 30, NY = 34, NZ = 34, RE = new Float32Array(NX * NY * NZ), ord = new Uint32Array(NF), dist = new Float32Array(NF), tmp = new Float32Array(NF * 14);
  const tri = (x, y, z, f) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i > NX - 2 || j > NY - 2 || k > NZ - 2) return; const u = x - i, v = y - j, w = z - k; for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, c = q >> 2; f(((k + c) * NY + j + b) * NX + i + a, (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)); } };
  const v3 = V3(); let RX = 0, RY = 0, RZ = 0;

  function agua(t, cam) {
    const ts = t - e.t0, pr = e.prisa ?? 1; let n = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9; const cp = v3.setFromMatrixPosition(cam.matrixWorld), cx = cp.x, cy = cp.y, cz = cp.z, me = cam.matrixWorld.elements, fx = -me[8], fy = -me[9], fz = -me[10];
    for (const p of P) { let a = (ts - p.tau) * pr; if (a <= 0) continue; let al, rad, x, y, z, vx, vy, vz;
      if (p.salp) { if (a > p.vida) continue; vuela(p, a); const u = a / p.vida; rad = p.r0 + p.cre * (1 - Math.exp(-3 * a)); al = p.a * sm(0, 0.10, u) * (1 - u) ** 1.2; [x, y, z, vx, vy, vz] = O; if (y < copa(x, z) - 6) al *= 0.4; vx *= -1; vy = -Math.max(2.5, Math.abs(vy)); vz *= -1; }
      else { const b = a - p.ai; if (b > 0.55) continue; vuela(p, b > 0 ? p.ai : a); [x, y, z, vx, vy, vz] = O; rad = p.r0 * (0.42 + 0.58 * sm(0, 0.45, a)) + p.cre * Math.min(a, 2.6) ** 0.85; al = p.a * sm(0, 0.06, a);
        const de = p.velo ? 1 / (1 + 0.30 * a * a) : 1 / (1 + mx(0.05, 0.30, p.s) * a * a); al *= de;
        const wo = Math.min(1, a * 0.6) * (0.2 + 0.5 * p.s); x += Math.sin(a * 3.1 + p.se * 40) * 0.35 * wo; z += Math.cos(a * 2.7 + p.se * 23) * 0.35 * wo;
        if (b > 0) { const f = (1 - Math.exp(-4 * b)) / 4 * 0.4; x += vx * f; z += vz * f; y -= 6.5 * b; al *= (1 - b / 0.55) ** 1.6 * 0.85; vx *= 0.3; vz *= 0.3; rad *= 1 + 0.25 * b; } vx -= W[0]; vy -= W[1]; vz -= W[2]; const q = mx(0.16, 1, sm(0.35, 1.7, a)); vx *= q; vz *= q; vy = Math.min(vy, -3.2); }   // recién soltada, el agua cuelga: los jirones caen a plomo aunque el helicóptero vaya lanzado
      if (al < 0.045) continue; const vl = Math.hypot(vx, vy, vz) + 1e-3, o = n * 14; tmp[o] = x; tmp[o + 1] = y; tmp[o + 2] = z; tmp[o + 3] = rad; tmp[o + 4] = -vx / vl; tmp[o + 5] = -vy / vl; tmp[o + 6] = -vz / vl; tmp[o + 7] = 1 + (p.st - 1) * sm(0, 9, vl) * (p.salp ? 1 : sm(0, 0.45, a)); tmp[o + 8] = al; tmp[o + 9] = 0; tmp[o + 10] = p.f; tmp[o + 11] = 0; tmp[o + 12] = p.fl; tmp[o + 13] = p.salp ? 0.02 + 0.5 * sm(0.3, 1, a / p.vida) : p.velo ? 0.02 : 0.02 + 0.10 * p.s * sm(0.5, 2, a);
      tmp[o + 11] = (e.brillo ?? 0.10) * Math.exp(-Math.max(0, y - copa(x, z)) / 7); x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); dist[n] = (x - cx) * fx + (y - cy) * fy + (z - cz) * fz + (p.velo ? 0.6 : 0); ord[n] = n; n++; }
    gF.instanceCount = n; if (n) {
      const ix = Math.floor(x0 / Q) - 1, iy = Math.floor(y0 / Q) - 1, iz = Math.floor(z0 / Q) - 1; RE.fill(0); RX = ix; RY = iy; RZ = iz;
      for (let i = 0; i < n; i++) { const o = i * 14, m = tmp[o + 8] * tmp[o + 3] ** 2 * 0.45; tri(tmp[o] / Q - ix, tmp[o + 1] / Q - iy, tmp[o + 2] / Q - iz, (q, w) => { RE[q] += m * w; }); }
      let m = 0; for (let i = 0; i < n; i++) { const o = i * 14; let s = 0; for (let j = 1; j < 9; j++) { const d = j * 1.35 + 0.2; tri((tmp[o] + SD.x * d) / Q - ix, (tmp[o + 1] + SD.y * d) / Q - iy, (tmp[o + 2] + SD.z * d) / Q - iz, (q, w) => { s += RE[q] * w; }); } tmp[o + 9] = 0.05 + 0.95 * Math.exp(-s * 0.19); let c = 0, X = cx - tmp[o], Y = cy - tmp[o + 1], Z = cz - tmp[o + 2]; const l = Math.hypot(X, Y, Z); X /= l; Y /= l; Z /= l; for (let j = 1; j < 8; j++) { const d = 0.6 + j * 1.35; tri((tmp[o] + X * d) / Q - ix, (tmp[o + 1] + Y * d) / Q - iy, (tmp[o + 2] + Z * d) / Q - iz, (q, w) => { c += RE[q] * w; }); } tmp[o + 8] *= 1 - sm(TAPA * 0.7, TAPA, c); if (tmp[o + 8] > 0.012) ord[m++] = i; }
      const L = ord.subarray(0, m); L.sort((a, b) => dist[b] - dist[a] || a - b); const A = gF.attributes, a = A.iP.array, b = A.iA.array, c = A.iC.array, d = A.iD.array;
      gF.instanceCount = m; for (let i = 0; i < m; i++) { const o = L[i] * 14; for (let q = 0; q < 4; q++) { a[i * 4 + q] = tmp[o + q]; b[i * 4 + q] = tmp[o + 4 + q]; c[i * 4 + q] = tmp[o + 8 + q]; } d[i * 2] = tmp[o + 12]; d[i * 2 + 1] = tmp[o + 13]; }
      for (const k in A) if (k !== 'position') { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * A[k].itemSize); A[k].needsUpdate = true; }
    }
     uF.uSolV.value.copy(SD).transformDirection(cam.matrixWorldInverse);
    mA.visible = false; if (n && gF.instanceCount) {
      renderer.getDrawingBufferSize(sz); const es = Math.min(RESA, Math.max(1080, sz.x * 0.35) / sz.x), w = Math.round(sz.x * es), h = Math.round(sz.y * es); if (!rtA) { rtA = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); rtA.textures[1].type = THREE.HalfFloatType; } else if (rtA.width !== w || rtA.height !== h) rtA.setSize(w, h);
      let a0 = 1, a1 = -1, b0 = 1, b1 = -1; const m = uC.uPV.value.elements, py = cam.projectionMatrix.elements[5], px = cam.projectionMatrix.elements[0], q = gF.attributes.iP.array; for (let i = 0; i < gF.instanceCount; i++) { const X = q[i * 4], Y = q[i * 4 + 1], Z = q[i * 4 + 2], r = q[i * 4 + 3] * 1.6, W4 = m[3] * X + m[7] * Y + m[11] * Z + m[15]; if (W4 < 0.5) { if (W4 > -r) { a0 = b0 = -1; a1 = b1 = 1; } continue; } const x = (m[0] * X + m[4] * Y + m[8] * Z + m[12]) / W4, y = (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / W4, rx = r * px / W4, ry = r * py / W4; a0 = Math.min(a0, x - rx); a1 = Math.max(a1, x + rx); b0 = Math.min(b0, y - ry); b1 = Math.max(b1, y + ry); }
      a0 = cl(a0, -1, 1); a1 = cl(a1, -1, 1); b0 = cl(b0, -1, 1); b1 = cl(b1, -1, 1); if (a1 > a0 && b1 > b0) { recorta([mA], a0, a1, b0, b1); pase(rtA, esA, cam); uA.tH.value = rtA.textures[0]; uA.tZ.value = rtA.textures[1]; mA.visible = true; } }
    // gotas
    let g = 0; const A = gG.attributes, a = A.iP.array, b = A.iA.array; const mete = (x, y, z, r, vx, vy, vz, al) => { const o = g * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = r; b[o] = vx / 110; b[o + 1] = vy / 110; b[o + 2] = vz / 110; b[o + 3] = al; g++; };
    for (const p of GO) { const ed = (ts - p.tau) * pr; if (ed <= 0.03 || ed > p.ai + 0.0) continue; vuela(p, ed); let al = p.a * sm(0.06, 0.4, ed), dn = 0; if (n) tri(O[0] / Q - RX, O[1] / Q - RY, O[2] / Q - RZ, (q, w) => { dn += RE[q] * w; }); al *= 0.03 + 0.97 * Math.exp(-dn * 0.7); let so = 0; if (n && al > 0.03) for (let j = 1; j < 5; j++) tri((O[0] + SD.x * j * 1.7) / Q - RX, (O[1] + SD.y * j * 1.7) / Q - RY, (O[2] + SD.z * j * 1.7) / Q - RZ, (q, w) => { so += RE[q] * w; }); const T = Math.exp(-so * 0.35); al *= 0.5 + 0.5 * T; if (al > 0.03) mete(O[0], O[1], O[2], p.r, O[3], O[4], O[5], T < 0.45 ? -al : al); }
    for (const p of DR) { const ed = t - p.t; if (ed <= 0) continue; const su = e.suelo.a + e.suelo.b * p.x + e.suelo.c * p.z, y = su + (e.copas ?? 13) * p.y - 7.5 * (ed - (1 - Math.exp(-2 * ed)) / 2); if (y < su) continue; mete(p.x, y, p.z, p.r, 0, -7.5, 0, -p.a * 0.7); }
    gG.instanceCount = g; mG.visible = g > 0; for (const k of ['iP', 'iA']) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, g * 4); A[k].needsUpdate = true; } renderer.getDrawingBufferSize(sz); uG.uAlto.value = sz.y;
    const ed = ts * pr; mB.visible = e.pesa !== false && ed >= 0 && ed < 0.22; if (mB.visible) { const o = boca(e.t0); uB.uH.value.set(o[0], o[1], o[2], 0); uB.uVb.value.set(o[3], o[4], o[5]); uB.uEd.value = ed; }
  }

  const recorta = (L, a0, a1, b0, b1) => { for (const m of L) { const p = m.geometry.attributes.position; p.setXY(0, a0, b1); p.setXY(1, a1, b1); p.setXY(2, a0, b0); p.setXY(3, a1, b0); p.needsUpdate = true; } }, cc = new THREE.Color();
  function pase(d, es, ca) { const p = renderer.getRenderTarget(), ac = renderer.autoClear, au = renderer.shadowMap.autoUpdate, al = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(d); renderer.clear(true, false, false); renderer.autoClear = false; renderer.render(es, ca); renderer.setRenderTarget(p); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au; renderer.setClearColor(cc, al); }
  const cen = [];
  function vapor(t, cam) {
    mV.visible = false; uA.uDel.value = 0; const fu = e.vapor ?? 1; if (fu <= 0.001) return; cen.length = 0; let A = [1e9, 1e9, 1e9], B = [-1e9, -1e9, -1e9];
    for (const p of VA) { const s = t - p.t; if (s <= 0 || s > p.vida) continue; const de = s - (1 - Math.exp(-1.6 * s)) / 1.6, x = p.x + W[0] * de * (0.55 + 0.07 * p.sube) + p.u * (1 - Math.exp(-1.3 * s)) * 1.6, z = p.z + W[2] * de + p.w * (1 - Math.exp(-1.3 * s)) * 1.6, r = p.r * (0.22 + 0.78 * (1 - Math.exp(-s / 0.42))) * (1 + 0.16 * s), y = copa(p.x, p.z) - 3.6 + p.sube * (1 - Math.exp(-s / 0.85)) * 1.25 + 1.0 * s + 0.25 * Math.sin(s * 1.7 + p.fa);
      const vi = sm(0.28, 1, s / p.vida), c = [x, y, z, r, vi, sm(0, 0.12, s)]; cen.push(c); for (let k = 0; k < 3; k++) { A[k] = Math.min(A[k], c[k] - r * 1.75); B[k] = Math.max(B[k], c[k] + r * 1.75); } }
    if (!cen.length) return;
    // rejilla: e (0–1 = −1…1) · sol que llega · edad · altura
    const n = N3, cel = [0, 1, 2].map(k => (B[k] - A[k]) / n), OD = vapor.od || (vapor.od = new Float32Array(n * n * n)), F = vapor.f || (vapor.f = new Float32Array(n * n * n)), VJ = vapor.v || (vapor.v = new Float32Array(n * n * n)); F.fill(-1); VJ.fill(0); const PE = vapor.p || (vapor.p = new Float32Array(n * n * n)); PE.fill(1e-4);
    for (const c of cen) { const R2 = c[3] * 1.75, i0 = [0, 1, 2].map(k => Math.max(0, Math.floor((c[k] - R2 - A[k]) / cel[k]))), i1 = [0, 1, 2].map(k => Math.min(n - 1, Math.ceil((c[k] + R2 - A[k]) / cel[k])));
      for (let k = i0[2]; k <= i1[2]; k++) for (let j = i0[1]; j <= i1[1]; j++) for (let i = i0[0]; i <= i1[0]; i++) { const X = A[0] + (i + 0.5) * cel[0] - c[0], Y = A[1] + (j + 0.5) * cel[1] - c[1], Z = A[2] + (k + 0.5) * cel[2] - c[2], d = Math.sqrt(X * X + Y * Y * 1.15 + Z * Z) / c[3], v = 1 - d - (1 - c[5]); if (v < -0.75) continue; const o = (k * n + j) * n + i, f = F[o], h = cl(0.5 + 0.5 * (v - f) / 0.35); F[o] = f + (v - f) * h + 0.35 * h * (1 - h) * 0.6; const w = Math.max(0, v + 0.75) ** 2; VJ[o] += c[4] * w; PE[o] += w; } }
    const st = 1.5; for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { let s = 0; if (F[o] > -0.75) for (let q = 1; q < 8; q++) { const d = q * st + 0.4, a = Math.round(i + SD.x * d / cel[0]), b = Math.round(j + SD.y * d / cel[1]), c = Math.round(k + SD.z * d / cel[2]); if (a < 0 || b < 0 || c < 0 || a >= n || b >= n || c >= n) break; const u = (c * n + b) * n + a; s += cl((F[u] + 0.08) * 2.2) * (1 - 0.8 * VJ[u] / PE[u]); } const u = o * 4; dF[u] = cl(F[o] * 0.5 + 0.5) * 255; dF[u + 1] = (0.03 + 0.97 * Math.exp(-s * 0.62)) * 255; dF[u + 2] = cl(VJ[o] / PE[o]) * 255; dF[u + 3] = cl((A[1] + (j + 0.5) * cel[1] - copa(A[0] + (i + 0.5) * cel[0], A[2] + (k + 0.5) * cel[2]) + 4) / 14) * 255; }
    tF.needsUpdate = true; const dt = t - huella.t1, de = dt - (1 - Math.exp(-1.6 * dt)) / 1.6; uV.uDes.value.set(W[0] * de, 7.5 * (1 - Math.exp(-dt / 0.85)) + 1.0 * dt, W[2] * de); uV.uA.value.set(...A); uV.uB.value.set(...B); uV.uFuerza.value = fu; uV.uFue.value.copy(F0.value).multiplyScalar((e.brillo ?? 0.10) * Math.exp(-dt * 1.0) * 2.2);
    
    // solo el trozo de pantalla donde está
    let a0 = 1, a1 = -1, b0 = 1, b1 = -1, cerca = false; for (let q = 0; q < 8; q++) { const c = new THREE.Vector4(q & 1 ? B[0] : A[0], q >> 1 & 1 ? B[1] : A[1], q >> 2 ? B[2] : A[2], 1).applyMatrix4(uC.uPV.value); if (c.w < 0.1) { cerca = true; break; } a0 = Math.min(a0, c.x / c.w); a1 = Math.max(a1, c.x / c.w); b0 = Math.min(b0, c.y / c.w); b1 = Math.max(b1, c.y / c.w); } if (cerca) { a0 = b0 = -1; a1 = b1 = 1; } a0 = cl(a0, -1, 1); a1 = cl(a1, -1, 1); b0 = cl(b0, -1, 1); b1 = cl(b1, -1, 1); if (a1 <= a0 || b1 <= b0) return;
    renderer.getDrawingBufferSize(sz); const L = RES, H = Math.round(L), Wd = Math.round(L * sz.x / sz.y); if (!rt) { rt = new THREE.WebGLRenderTarget(Wd, H, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); } else if (rt.width !== Wd || rt.height !== H) rt.setSize(Wd, H);
    recorta([qV, mV], a0, a1, b0, b1); pase(rt, esV, caV);
    uC.tH.value = rt.textures[0]; uC.tZ.value = rt.textures[1]; uA.uDel.value = 1; uA.tHA.value = uC.tH.value; uA.tZA.value = uC.tZ.value; mV.visible = true;
  }

  function set(t, ee, cam) {
    if (!ee || !(ee.boca?.length)) { G.visible = false; return; } e = ee; const f = JSON.stringify([e.t0, e.dur, e.boca, e.suelo, e.copas, e.viento, e.prisa]); if (f !== firma) { firma = f; tabla(); }
    G.visible = t >= e.t0 && t < Math.max(huella.t2, huella.t1) + 9; if (!G.visible) return; cam.updateMatrixWorld(); uV.uCam.value.setFromMatrixPosition(cam.matrixWorld); uC.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); uV.uInv.value.copy(uC.uPV.value).invert(); agua(t, cam); vapor(t, cam);
  }
  function mojadoEn(x, z) { const r = mojadoU.uMojR.value, i = Math.floor((x - r.x) * r.z * NM), j = Math.floor((z - r.y) * r.w * NM); if (i < 0 || j < 0 || i >= NM || j >= NM) return { t: Infinity, f: 0 }; const o = (j * NM + i) * 4; return { t: dM[o], f: dM[o + 1] }; }
  return { G, set, mojadoGLSL, mojadoU, huella, mojadoEn, get tri() { return (gF.instanceCount + gG.instanceCount) * 2 + (mB.visible ? gB.index.count / 3 : 0) + 4; } };
}
