// «Asiento trasero»: LA CARRETERA DE NOCHE vista desde los ojos de quien conduce (el interior del coche lo pone montar.py encima).
// Espacio del coche en metros (−Y delante, +X izquierda, +Z arriba), el mismo que Blender: todo encaja sin ajustar nada a ojo.
// La carretera es plana y se dobla con las curvas: así el reflejo en el asfalto mojado es exacto (se pinta el mundo del revés, z → −z).
// Salida: brillo real (cd/m²) en escala logarítmica, para que montar.py haga la exposición de toda la imagen junta.
import * as THREE from 'three';
import { COMUN as COMUN0, RUTA, TUNEL } from './luz.glsl.js';
const TUN = !!window.TUNEL, COMUN = TUN ? COMUN0 + TUNEL : COMUN0;          // capítulo 2 con la A: la carretera entra en un túnel (web/tunel.js)

const ESC = window.ESCALA || 0.6667, W = Math.round(1080 * ESC), H = Math.round(1920 * ESC);
const V3 = (...a) => new THREE.Vector3(...a), rad = x => x * Math.PI / 180;
const OJO = V3(0.38, -0.02, 1.24);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: false });
renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.appendChild(renderer.domElement); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const gl = renderer.getContext(); window.glLost = () => gl.isContextLost();
const U = { uLargas: { value: 1 }, uNiebla: { value: 0.0075 }, uOjo: { value: OJO.clone() }, uRuta: { value: null }, uS0: { value: 0 }, uSc: { value: 0 }, uEsp: { value: 1 }, uT: { value: 0 }, uPulso: { value: 0 }, uRayo: { value: 0 },
  uRes: { value: new THREE.Vector2(W, H) }, uCorte: { value: 0.5 } };
if (TUN) Object.assign(U, { uLuces: { value: null }, uTun: { value: new THREE.Vector2(1e6, 2e6) }, uCar: { value: 0 }, uPil: { value: 0 }, uSent: { value: 1 }, uRefl: { value: 1 } });
const mat = (vs, fs, u = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...u }, side: THREE.DoubleSide, ...o });

// ------------------------------------------------------------------ trazado
let D = null; const PASO = 0.5, LARGO = 1400; let TX, TY, TH;
function trazar() {
  const n = Math.round(LARGO / PASO); TX = new Float64Array(n); TY = new Float64Array(n); TH = new Float64Array(n);
  const k = s => D.curvas.reduce((a, [p, q, c]) => a + c * Math.min(1, Math.max(0, (s - p) / 14)) * Math.min(1, Math.max(0, (q - s) / 14)), 0);
  for (let i = 1; i < n; i++) { const s = i * PASO; TH[i] = TH[i - 1] + k(s - PASO / 2) * PASO; const m = (TH[i] + TH[i - 1]) / 2; TX[i] = TX[i - 1] + Math.sin(m) * PASO; TY[i] = TY[i - 1] - Math.cos(m) * PASO; }
}
const en = (A, s) => { const x = Math.min(A.length - 1.001, Math.max(0, s / PASO)), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); };
const datos = new Float32Array(332 * 4), texRuta = new THREE.DataTexture(datos, 332, 1, THREE.RGBAFormat, THREE.FloatType); U.uRuta.value = texRuta;
let ATRAS = 14;
function ponerRuta(s, desvio, rumbo) {
  const th = en(TH, s) + rad(rumbo), u = -1.75 + desvio, x0 = en(TX, s) + Math.cos(en(TH, s)) * u, y0 = en(TY, s) + Math.sin(en(TH, s)) * u, c = Math.cos(-th), z = Math.sin(-th), s0 = Math.floor(s) - ATRAS;
  for (let i = 0; i < 332; i++) { const q = s0 + i, dx = en(TX, q) - x0, dy = en(TY, q) - y0; datos[i * 4] = dx * c - dy * z; datos[i * 4 + 1] = dx * z + dy * c; datos[i * 4 + 2] = en(TH, q) - th; }
  texRuta.needsUpdate = true; U.uS0.value = s0; U.uSc.value = s; if (TUN) U.uCar.value = s;
}
// relámpago del final (los otros dos se ven por el espejo y los pinta el montaje): los mismos golpes de luz que montar.py
const relampago = t => { const [t0, g] = D.rayo_fin || [1e9, [0]], j = Math.round(t * D.fps) - Math.round(t0 * D.fps); return j >= 0 && j < g.length ? g[j] : 0; };
const val = (k, t) => { const A = D[k], x = Math.min(A.length - 1.001, Math.max(0, t * D.fps)), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); };

// ------------------------------------------------------------------ texturas
const PH = '/bomberados/plantillas/realismo/cache/ph/tex/';
const cargar = (f, srgb, rep = true) => new Promise((ok, mal) => new THREE.TextureLoader().load(f, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t); }, undefined, () => mal(new Error(f))));
const mundo = new THREE.Scene(), cam = new THREE.Camera(); cam.matrixAutoUpdate = false;
function malla(g, m, orden = 0) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = orden; mundo.add(o); return o; }
let azar = 7; const rnd = () => { azar = (azar * 16807) % 2147483647; return azar / 2147483647; };

// ------------------------------------------------------------------ el suelo: asfalto, pintura, grava, cuneta y ladera
function suelo(T) {
  const S = []; for (let x = -10; x < 70; x += 1) S.push(x); for (let x = 70; x < 150; x += 2) S.push(x); for (let x = 150; x <= 306; x += 4) S.push(x);
  const Us = [-46, -36, -28, -22, -17.5, -14, -11.5, -9.6, -8.2, -7.1, -6.3, -5.7, -5.25, -4.9, -4.5, -4.05, -3.5, -2, 0, 2, 3.5, 4.05, 4.3, 4.6, 4.9, 5.2, 5.6, 6.1, 6.8, 7.7, 8.8, 10.2, 12, 14.4, 17.5, 21.5, 27, 34, 44];
  const p = [], ix = [], n = Us.length; for (const s of S) for (const u of Us) p.push(s, u, 0);
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const vs = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; uniform float uSc; in vec3 position; out vec3 vP; out vec2 vS; out vec3 vN;
  ${TUN ? 'uniform float uSent;' : ''}
  void main(){ float s = floor(uSc / 4.) * 4. + position.x${TUN ? ' * uSent' : ''}, u = position.y, h = altura(u, s); vS = vec2(s, u); vP = aCoche(s, u, h);
    float e = .35; vec3 a = aCoche(s + e, u, altura(u, s + e)) - vP, b = aCoche(s, u + e, altura(u + e, s)) - aCoche(s, u - e, altura(u - e, s)); vN = normalize(cross(b, a)); if (vN.z * uEsp < 0.) vN = -vN;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const fs = COMUN + `uniform sampler2D tAsf, tAsfN, tGra, tGraN, tMon, tMonN, tHoj, tHojN, tRef; uniform vec2 uRes; uniform float uEsp, uT; in vec3 vP; in vec2 vS; in vec3 vN; out vec4 o;
  uniform vec2 uGota; ${TUN ? 'uniform float uRefl;' : ''}
  float linea(float x, float c, float a){ float w = fwidth(x) * .7 + .004; return smoothstep(a + w, a - w, abs(x - c)); }
  void main(){
    vec3 p = vP; float s = vS.x, u = vS.y, r = length(p - uOjo); if (uEsp < 0. && abs(u) < 4.1) discard;
    vec3 n0 = normalize(vN), tg = normalize(cross(vec3(1, 0, 0) + 1e-4, n0)), v = normalize(uOjo - p); if (uEsp < 0.) n0.z *= -1.;
    float asf = smoothstep(4.0 + .10 * ruido(vec2(s * 1.7, 3.)), 3.92, abs(u));
    vec3 L = vec3(0.); vec3 pl = vec3(p.xy, abs(uEsp) * p.z * uEsp);
    if (asf > .001) {                                                                 // asfalto mojado
      vec2 q = vec2(u, s); float cerca = smoothstep(46., 9., r);
      vec3 c = texture(tAsf, q / 2.3).rgb; vec3 m = (texture(tAsfN, q / 1.15).xyz * 2. - 1.) * .8 + (texture(tAsfN, q / 3.1 + .3).xyz * 2. - 1.) * .7;
      float rodada = exp(-pow((abs(abs(u) - 1.75) - .78) / .30, 2.)); float agua = smoothstep(.36, .70, fbm(q * vec2(.55, .16)) + rodada * .22 + smoothstep(2.9, 3.9, abs(u)) * .12);
      #ifdef TUNEL
      float den = smoothstep(uTun.x - 1., uTun.x + 15., s); agua = agua * (1. - den) + den * .75 * exp(-max(0., s - uTun.x) / 26.) * exp(-pow((abs(abs(u) - 1.75) - .78) / .17, 2.)) * smoothstep(.25, .6, fbm(vec2(u * 3., s * .5)));          // dentro está seco: solo las rodadas mojadas que se van perdiendo
      #endif
      vec3 n = normalize(vec3(m.xy * mix(.55, .18, agua) * vec2(1., -1.), 1.));
      vec3 a, b; float ea = faro(p, 1., a), eb = faro(p, -1., b); float grano = ea * (max(dot(n, a), 0.) * .8 + .055) + eb * (max(dot(n, b), 0.) * .8 + .055);
      float parche = mix(.72, 1.15, ruido(q * vec2(.33, .045))) * mix(1., .72, linea(u, -.42 + .03 * sin(s * .4), .02) * step(.5, ruido(vec2(s * .05, 2.))));
      L = c * mix(.62, .30, agua) * parche * grano / 3.1416 * .70;
      float viejo = .55 + .45 * smoothstep(.30, .62, fbm(q * 5.) + .12);                // pintura gastada
      float pin = max(linea(abs(u), 3.5, .075), linea(u, 0., .055) * smoothstep(.02, .0, abs(fract(s / 7.5) - .5) - .235)) * viejo;
      L = mix(L, vec3(.92, .94, .88) * (ea + eb) * mix(.050, .022, agua), pin);
      float f = .02 + .98 * pow(1. - max(v.z, 0.), 5.); vec2 uv = gl_FragCoord.xy / uRes, dis = m.xy * vec2(.010, .004) * mix(1.6, .5, agua) * cerca; vec3 R = vec3(0.); float sw = 0.;
      float raya = mix(.030, .010, agua) * smoothstep(120., 12., r) + .003, jit = hash1(gl_FragCoord.xy + uT * 61.);
      for (int i = 0; i < 7; i++) { float k = (float(i) + jit) / 7. * 2. - 1., w = exp(-k * k * 2.); R += textureLod(tRef, uv + dis + vec2(0., k * raya), 1.).rgb * w; sw += w; }
      L += R / sw * f * mix(.30, .82, agua)
      #ifdef TUNEL
        * mix(1., .16 + .9 * agua, den) * uRefl
      #endif
      ;
      // salpicaduras de la lluvia: puntitos que saltan donde da la luz
      vec2 g = q * 5.5; vec2 id = floor(g); vec3 h = hash3(id + floor(uT * 9. + hash1(id) * 9.) * 13.); float d = length((fract(g) - .2 - h.xy * .6) * vec2(1., .55)); float fw = fwidth(g.x) + fwidth(g.y);
      L += step(.80, h.z) * smoothstep(.09 + fw * .5, .02, d) * (ea + eb) * .007 * smoothstep(34., 10., r) * min(1., .16 / (fw + .05))
      #ifdef TUNEL
        * step(s, uTun.x)
      #endif
      ;
      #ifdef TUNEL
      vec3 al = mix(c * mix(.62, .30, agua) * parche * .92, vec3(.62, .60, .55), pin * .8); L += al * lamparas(vec3(s, u, 0.), normalize(vec3(n.y, n.x, n.z * 1.6)), .04) / 3.1416 * SODIO / FARO + al * pilotos(p, vec3(0., 0., 1.)) / 3.1416 * vec3(1., .045, .02);
      #endif
    }
    if (asf < .999) {
      vec2 q = vec2(u, s); float izq = step(0., u), au = abs(u); float gr = smoothstep(5.6, 4.7, au + (fbm(q * 1.3) - .5) * 1.1);
      vec3 cg = texture(tGra, q / 1.9).rgb, cm = texture(tMon, vec2(u * .16 + p.z * .20, s * .20)).rgb, ch = texture(tHoj, q / 2.7).rgb;
      vec3 ng = texture(tGraN, q / 1.9).xyz * 2. - 1., nm = texture(tMonN, vec2(u * .16 + p.z * .20, s * .20)).xyz * 2. - 1., nh = texture(tHojN, q / 2.7).xyz * 2. - 1.;
      float roca = izq * smoothstep(.52, .70, fbm(vec2(s * .07, 5.)) + .1) * smoothstep(5.4, 6.4, u) * smoothstep(13., 9., u);
      vec3 c = mix(ch * vec3(.50, .56, .36), cm * vec3(.78, .74, .68), roca), m = mix(nh, nm * 1.5, roca); c = mix(c, vec3(dot(cg, vec3(.3, .5, .2))) * vec3(.50, .47, .42), gr); m = mix(m, ng, gr);
      vec3 n = normalize(n0 + (tg * m.y + cross(n0, tg) * m.x) * 1.15);
      float e = lambert(pl, n, .16); L = mix(c * 1.7 * (.6 + .8 * ruido(q * .8)) * e / 3.1416, L, asf);
    }
    L = L * FARO + CIELO * .05; o = vec4(bruma(L, p, 1.), 1.);
  }`;
  return malla(g, mat(vs, fs, T), 1);
}

// ------------------------------------------------------------------ árboles y matas: recortes que miran a los ojos, iluminados por lo que les llega
function recortes(tex, lista, ret, fan = 0) {                 // fan > 0: un fantasma (translúcido, pálido, sin pies)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(lista.flat()), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(lista.map(() => [rnd(), rnd(), rnd() * 2 - 1, rnd()]).flat()), 4)); g.instanceCount = lista.length;
  const vs = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; uniform float uSc, uAsp, uT, uVer; in vec3 position; in vec4 iA, iB; out vec3 vP; out vec2 vU; out vec2 vC;
  void main(){ float ds = iA.x - uSc; vU = vec2(iB.x > .5 ? position.x + .5 : .5 - position.x, position.y); vC = vec2(iB.y, iB.w);
    if (ds < -4. || ds > uVer) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec3 b = aCoche(iA.x, iA.y, altura(iA.y, iA.x) + iA.w); vec2 d = normalize(b.xy - uOjo.xy); vec3 der = vec3(-d.y, d.x, 0.);
    float viento = sin(uT * 1.7 + iB.y * 40.) * .006 + sin(uT * 3.1 + iB.w * 30.) * .003;
    vP = b + der * (position.x * iA.z * uAsp + (position.y * position.y * viento + position.y * iB.z * .03) * iA.z) + vec3(0., 0., position.y * iA.z * uEsp); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const fs = COMUN + `uniform sampler2D tM; uniform float uRet, uEsp, uT, uLod; in vec3 vP; in vec2 vU, vC; out vec4 o;
  ${fan ? 'uniform float uFan;' : ''}
  void main(){ vec4 t = texture(tM, vU); float j = hash1(gl_FragCoord.xy + floor(uT * 977.)); ${fan ? 'if (t.a < .02) discard;' : 'if (t.a < mix(.18, .62, j)) discard;'} vec3 c = t.rgb / max(t.a, .2); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .55) * vec3(1., .98, .92);
    vec3 pl = vec3(vP.xy, vP.z * uEsp); float e = luxTotal(pl); vec3 L = c * mix(.75, 1.15, vC.x) * mix(vec3(1.), vec3(1.10, .98, .82), vC.y * .5) * e / 3.1416 * uRet * FARO + CIELO * c * .5; ${fan ? 'L = (vec3(dot(L, vec3(.3, .55, .15))) + .05 * e / 3.1416 * uRet * FARO) * vec3(.84, .98, 1.12); o = vec4(bruma(L, vP, 1.), t.a * uFan * smoothstep(.02, .42, vU.y));' : 'o = vec4(bruma(L, vP, 1.), 1.);'} }`;
  return (alto, asp, ver) => malla(g, mat(vs, fs, { tM: { value: tex }, uAsp: { value: asp }, uRet: { value: ret }, uVer: { value: ver }, uFan: { value: fan } }, fan ? { transparent: true, depthWrite: false } : {}), fan ? 8 : 2);
}

// ------------------------------------------------------------------ quitamiedos, hitos y paneles de curva
function quitamiedos() {
  const perfil = [[0, .47], [-.028, .50], [-.062, .535], [-.062, .575], [-.012, .61], [-.062, .645], [-.062, .685], [-.028, .72], [0, .75]], S = []; for (let x = -10; x <= 170; x += 1) S.push(x);
  const p = [], q = [], ix = [], n = perfil.length; for (const s of S) perfil.forEach(([a, z], j) => { p.push(s, a, z); q.push(j / (n - 1)); });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(ix);
  const vs = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; uniform float uSc; in vec3 position; in float aV; out vec3 vP; out vec2 vS;
  void main(){ float s = floor(uSc) + position.x; vS = vec2(s, aV); vP = aCoche(s, -4.62 - position.y * -1., position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const fs = COMUN + `uniform float uEsp; in vec3 vP; in vec2 vS; out vec4 o;
  void main(){ ${TUN ? 'if (vS.x > uTun.x - .4) discard; ' : ''}vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(uOjo - vP); if (dot(n, v) < 0.) n = -n; vec3 pl = vec3(vP.xy, vP.z * uEsp); if (uEsp < 0.) n.z = -n.z;
    float suc = .55 + .45 * fbm(vec2(vS.x * 1.3, vS.y * 5.)), junta = smoothstep(.03, .012, abs(fract(vS.x / 4.) - .5) * 4.); vec3 a, b; float ea = faro(pl, 1., a), eb = faro(pl, -1., b); vec3 vl = normalize(vec3(uOjo) - pl);
    float dif = (ea * max(dot(n, a), .06) + eb * max(dot(n, b), .06)) * .16 / 3.1416, esp = ea * pow(max(dot(n, normalize(a + vl)), 0.), 60.) + eb * pow(max(dot(n, normalize(b + vl)), 0.), 60.);
    vec3 L = vec3(.86, .92, 1.) * (dif * suc + esp * .10 * suc) * (1. - .7 * junta) * FARO + CIELO * .10; o = vec4(bruma(L, vP, 1.), 1.); }`;
  malla(g, mat(vs, fs), 1);
}
// piezas pequeñas repetidas (postes, hitos): cajas con su sitio en la carretera; tipo 0 = poste de acero, 1 = hito, 2 = panel de curva
function cajas(lista) {
  const c = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = c.index; g.setAttribute('position', c.attributes.position); g.setAttribute('normal', c.attributes.normal);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(lista.map(l => l.slice(0, 4)).flat()), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(lista.map(l => l.slice(4, 8)).flat()), 4)); g.instanceCount = lista.length;
  const vs = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; uniform float uSc; in vec3 position, normal; in vec4 iA, iB; out vec3 vP, vL, vN; out vec2 vT;
  void main(){ float ds = iA.x - uSc; if (ds < -6. || ds > 220.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec3 r = punto(iA.x); vec3 q = position * iB.xyz; q.z += iB.z * .5 + iA.z; vP = aCoche(iA.x - q.y, iA.y + q.x, q.z + (iB.w < .5 ? 0. : min(altura(iA.y, iA.x), 0.))); vL = position; vT = vec2(iB.w, iA.w);
    vN = vec3(cos(r.z) * normal.x - sin(r.z) * normal.y, sin(r.z) * normal.x + cos(r.z) * normal.y, normal.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const fs = COMUN + `uniform float uEsp; in vec3 vP, vL, vN; in vec2 vT; out vec4 o;
  void main(){ vec3 pl = vec3(vP.xy, vP.z * uEsp), n = normalize(vN); float ep = luxTotal(pl), e = lambert(pl, n, .05); vec3 L;
    if (vT.x < .5) L = vec3(.30, .32, .34) * e / 3.1416;
    else if (vT.x < 1.5) { float z = vL.z + .5; float banda = step(.70, z) * step(z, .92) * smoothstep(-.02, .02, z - .70); L = mix(vec3(.50), vec3(.03), banda) * e / 3.1416; float cat = step(.745, z) * step(z, .875) * step(abs(vL.x), .30) * step(.4, vL.y); L = mix(L, mix(vec3(1., .50, .05), vec3(1., .95, .85), vT.y) * ep * 1.6, cat); }
    else { vec2 q = vec2(vL.x * vT.y, vL.z); float ch = abs(fract((q.x + abs(q.y) * .62) * 2. + .12) - .5) * 2.; vec3 c = mix(vec3(.004, .035, .16), vec3(.95, .97, 1.), smoothstep(.46, .54, ch)); float bor = step(.455, max(abs(vL.x), abs(vL.z))); c = mix(c, vec3(.95), bor); L = vL.y > .3 ? c * ep * .34 : vec3(.12) * e; }
    o = vec4(bruma(L * FARO + CIELO * .05, vP, 1.), 1.); }`;
  malla(g, mat(vs, fs), 1);
}

// ------------------------------------------------------------------ lluvia delante del coche (cada gota es una raya hacia ti)
function lluvia() {
  const N = 2600, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = []; for (let i = 0; i < N; i++) a.push(rnd(), rnd(), rnd(), rnd()); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = N;
  const vs = COMUN + `uniform mat4 projectionMatrix, viewMatrix; uniform float uT, uDt; uniform vec2 uRes; in vec3 position; in vec4 iA; out float vE; out float vX;
  void main(){ vec3 c = vec3(14., 24., 7.5), o = vec3(-6.6, -26.2, -.4), vel = vec3(.5 + iA.w, 16.0, -8.2 - iA.w * 1.6); vec3 p = o + mod(iA.xyz * c + vel * uT, c); vec3 q = p + vel * uDt; 
    vec4 A = projectionMatrix * viewMatrix * vec4(p, 1.), B = projectionMatrix * viewMatrix * vec4(q, 1.); if (A.w < .3 || B.w < .3 || p.z < 0.${TUN ? ' || uCar - p.y > uTun.x' : ''}) { gl_Position = vec4(2.); vE = 0.; return; }
    vec2 d = (B.xy / B.w - A.xy / A.w) * uRes; float l = length(d); d = l > .01 ? d / l : vec2(0., 1.); vec2 per = vec2(-d.y, d.x); float r = A.w, px = uRes.y * projectionMatrix[1][1] * .5 * (.0011 + .0008 * iA.w) / r, w = max(px, .62);
    vec4 P = mix(A, B, position.y); P.xy += (per * position.x * w + d * (position.y * 2. - 1.) * .5) * 2. / uRes * P.w; gl_Position = P; vX = position.x; vE = luxTotal(p) * min(px / w, 1.) * smoothstep(.6, 1.6, r) * exp(-uNiebla * r); }`;
  const fs = COMUN + `in float vE; in float vX; out vec4 o; uniform float uBri; void main(){ o = vec4(FARO * vE * uBri * (1. - vX * vX), 1.); }`;
  const m = malla(g, mat(vs, fs, { uDt: { value: 0.002 }, uBri: { value: 0.0060 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthWrite: false }), 9); LL = m; return m;
}
let LL = null;

// ------------------------------------------------------------------ pantalla completa: cielo + halo de la lluvia en los faros, y el cristal con gotas y limpias
const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const VS = 'precision highp float; in vec3 position; void main(){ gl_Position = vec4(position.xy, 0., 1.); }', quad = new THREE.Mesh(TRI), ESCQ = new THREE.Scene(); quad.frustumCulled = false; ESCQ.add(quad);
const pase = (m, dst) => { quad.material = m; renderer.setRenderTarget(dst); renderer.render(ESCQ, cam); };
const RAYO = `uniform vec3 uDer, uArr, uDel; uniform vec2 uTan; uniform vec2 uRes; vec3 rayo(vec2 px){ vec2 q = px / uRes * 2. - 1.; return normalize(uDel + uDer * q.x * uTan.x + uArr * q.y * uTan.y); }\n`;
const CU = { uDer: { value: V3() }, uArr: { value: V3() }, uDel: { value: V3() }, uTan: { value: new THREE.Vector2() } };
const matCielo = mat(VS, COMUN + RAYO + `uniform float uEsp, uRayo; out vec4 o; void main(){ vec3 d = rayo(gl_FragCoord.xy); float h = abs(d.z), ag = atan(d.x, -d.y); float nub = fbm(vec2(ag * 2.2, h * 5.)); o = vec4(CIELO * (.55 + .75 * nub) * mix(1.25, .75, smoothstep(0., .4, h)) + vec3(.70, .86, 1.16) * 4.5 * uRayo * (.35 + 1.1 * nub) * mix(1., .22, smoothstep(.16, .42, h)) * smoothstep(-.004, .004, d.z * uEsp + .022 - .080 * ruido(vec2(ag * 6., 3.)) - .046 * ruido(vec2(ag * 23., 9.)) - .020 * ruido(vec2(ag * 90., h * 40.))), 1.); }`, CU, { depthTest: false, depthWrite: false });
const matHalo = mat(VS, COMUN + RAYO + `uniform sampler2D tC, tZ; uniform mat4 uInvP; uniform float uT; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / uRes; float z = texture(tZ, uv).r; vec4 q = uInvP * vec4(uv * 2. - 1., z * 2. - 1., 1.); float fin = min(length(q.xyz / q.w), 70.); vec3 d = rayo(gl_FragCoord.xy); float j = hash1(gl_FragCoord.xy + fract(uT) * 91.), s = 0.;
  for (int i = 0; i < 12; i++) { float a = (float(i) + j) / 12., r = 1.6 * pow(fin / 1.6, a), dr = r * log(max(fin / 1.6, 1.0001)) / 12.; vec3 p = uOjo + d * r; if (p.z > -.05) s += luxTotal(p) * exp(-uNiebla * r) * dr${TUN ? ' * (uCar - p.y > uTun.x ? .22 : 1.)' : ''}; }
  o = vec4(texture(tC, uv).rgb + FARO * s * 2.2e-5 * (.8 + .4 * fbm(d.xz * 9. + uT * vec2(.4, .9))), 1.); }`, { ...CU, tC: { value: null }, tZ: { value: null }, uInvP: { value: new THREE.Matrix4() } }, { depthTest: false, depthWrite: false });

const matCristal = mat(VS, COMUN + RAYO + `uniform sampler2D tC; uniform float uT, uFoco, uPulso, uLimpia${TUN ? ', uSeco, uMoja' : ''}; uniform vec4 uLimp[6]; out vec4 o;
const float PERL = 1.62;
uniform vec4 uCaja; vec3 esc(vec2 uv, float lod){ return textureLod(tC, clamp(uv, uCaja.xy, uCaja.zw), lod).rgb; }
// escobilla: ángulo del brazo en cada instante (0 = tumbada a la derecha) y segundos desde que pasó por un punto
float brazo(float t, float amp){ return amp * (.5 - .5 * cos(6.28318 * t / PERL)); }
float desde(float ang, float t, float amp){ float x = clamp(ang / amp, 0., 1.), c = acos(1. - 2. * x) / 6.28318 * PERL, m = mod(t, PERL); float a = m - c, b = m - (PERL - c); if (a < 0.) a += PERL; if (b < 0.) b += PERL; return min(a, b); }
// una capa de gotas: devuelve la inclinación (xy) y cuánto tapa (z); tL = segundos desde el último barrido
vec4 gotas(vec2 q, float escala, float tL, float sem, float blan){ vec2 g = q * escala, id = floor(g), f = fract(g) - .5; vec3 h = hash3(id + sem), k = hash3(id + sem + 41.); float nace = h.z * 1.9; float viva = smoothstep(nace, nace + .05, tL) * step(hash1(id + sem + 77.), .62); if (viva <= 0.) return vec4(0.);
  float r = mix(.13, .40, k.x * k.x) * (.75 + .25 * smoothstep(nace, nace + .8, tL)); vec2 c = (h.xy - .5) * (1. - 2. * r) * .95; vec2 d = f - c; float an = k.y * 6.28; d += .10 * r * vec2(sin(atan(d.y, d.x) * 2. + an), cos(atan(d.y, d.x) * 3. + an)); d.y *= mix(1., .82, k.z);
  float x = length(d) / r; float m = smoothstep(1. + blan, 1. - blan, x) * viva; return vec4(d / r * smoothstep(0., 1., x), m, k.z); }
void main(){
  vec2 px = gl_FragCoord.xy, uv = px / uRes; vec3 d = rayo(px); float g = degrees(atan(-d.x, -d.y)), pxr = uTan.y * 2. / uRes.y;   // radianes por píxel
  // punto del cristal: el parabrisas es una hoja curva (medida del modelo); a los lados, las ventanillas
  vec2 q; float tL = 9., tapa = 0.; float dist; bool par = g > -30. && g < 67.;
  if (par) { float t = .8; for (int i = 0; i < 4; i++) { vec3 p = uOjo + d * t; float F = p.y - (2.159 * p.z - 3.402 + .332 * p.x * p.x), dF = d.y - 2.159 * d.z - .664 * p.x * d.x; t -= F / dF; t = clamp(t, .2, 3.); }
    vec3 p = uOjo + d * t; dist = t; q = vec2(p.x, (p.z - 1.) * 2.379);
    vec2 P1 = vec2(.60, -.16), P2 = vec2(-.02, -.18); vec2 a = q - P1, b = q - P2; float ra = length(a), rb = length(b), fa = degrees(atan(a.y, -a.x)), fb = degrees(atan(b.y, -b.x)); float bl = mix(.010, .003, uFoco) + pxr * t * 1.2;
    if (ra > .13 && ra < .80 && fa > 3. && fa < 103.) tL = min(tL, desde(fa - 3., uLimpia, 100.)); if (rb > .13 && rb < .72 && fb > 3. && fb < 98.) tL = min(tL, desde(fb - 3., uLimpia, 95.));
    for (int i = 0; i < 6; i++) { float dt = (float(i) + .5) / 6. / 60.; float A = radians(3. + brazo(uLimpia + dt, 100.)), B = radians(3. + brazo(uLimpia + dt, 95.));
      vec2 u1 = vec2(-cos(A), sin(A)), u2 = vec2(-cos(B), sin(B)); float l1 = dot(a, u1), h1 = abs(dot(a, vec2(-u1.y, u1.x))), l2 = dot(b, u2), h2 = abs(dot(b, vec2(-u2.y, u2.x)));
      float an1 = .0065 + .012 * smoothstep(.50, .10, l1), an2 = .0065 + .012 * smoothstep(.45, .10, l2);
      tapa += smoothstep(an1 + bl, an1 - bl * .6, h1) * smoothstep(.80 + bl, .80 - bl, l1) * step(0., l1) / 6.; tapa += smoothstep(an2 + bl, an2 - bl * .6, h2) * smoothstep(.72 + bl, .72 - bl, l2) * step(0., l2) / 6.; }
    tapa = min(tapa, 1.);
  } else { float s = g > 0. ? -.72 : .72; dist = clamp((s - uOjo.x) / d.x, .2, 4.); vec3 p = uOjo + d * dist; q = vec2(p.y, p.z); tL = 3.; }
  float blan = mix(.55, .10, uFoco);
  q.y *= .52; ${TUN ? 'if (tL < 8.9) tL = max(tL - uSeco, 0.);' : ''}
  vec4 G = vec4(0.); vec4 a = gotas(q, 62., tL, 1., blan), b = gotas(q + 3.7, 105., tL * 1.3, 9., blan), c = gotas(q * vec2(1., .9) + 7.1, 190., tL * 1.6, 23., blan); float e = 34.; vec4 w = tL > 2.5 ? gotas(q + 1.3, 38., tL, 57., blan) : vec4(0.);
  G = w.z > .01 ? w : a.z > .01 ? a : b.z > .01 ? b : c; float mask = max(max(a.z, b.z * .9), max(c.z * .7, w.z));
  // película de agua recién barrida
  float film = exp(-tL * 7.) * .35${TUN ? ' * uMoja' : ''}; vec2 of = vec2(ruido(q * vec2(90., 9.)) - .5, ruido(q * vec2(60., 14.) + 5.) - .5) * film * .010;
  vec3 col; float lod = uFoco * 3.2;
  if (uFoco > .02) { vec3 s = vec3(0.); float n = 0.; float R = uFoco * .034, j = hash1(px) * 6.28; for (int i = 0; i < 26; i++) { float r = sqrt((float(i) + .5) / 26.), an = float(i) * 2.39996 + j; vec2 k = vec2(cos(an) * uRes.y / uRes.x, sin(an)) * r * R; s += esc(uv + of + k, lod * .55); n += 1.; } col = s / n; }
  else col = esc(uv + of, 0.);
  if (mask > .003) { vec2 n = G.xy; float rr = dot(n, n); vec2 re = uv - n * vec2(uRes.y / uRes.x, 1.) * (.085 + .10 * rr); vec3 dentro = esc(re, mix(4.2, 3., uFoco)) * mix(1.25, .55, smoothstep(.35, 1., rr)); float luz = smoothstep(.30, .0, length(n - vec2(-.30, .42))) * .22;
    dentro += (col + vec3(.05)) * luz * uFoco + vec3(1., .05, .03) * uPulso * mix(.12, 1., uFoco) * (.10 * smoothstep(.45, .95, rr) + .15 * smoothstep(.22, .0, length(n - vec2(.32, -.40)))); col = mix(col, dentro, mask * mix(.20, .95, uFoco)); }
  col = mix(col, vec3(.0035, .0036, .004), tapa);
  float h = (hash1(px + 17.) + hash1(px + 53.) - 1.) / 255.; vec3 l = log(max(col, 1e-5) / 2e-3) / log(2.5e5); o = vec4(clamp(l + h, 0., 1.), 1.);
}`, { ...CU, tC: { value: null }, uFoco: { value: 0 }, uLimpia: { value: 0 }, uSeco: { value: 0 }, uMoja: { value: 1 }, uCaja: { value: new THREE.Vector4(.002, .002, .998, .998) } }, { depthTest: false, depthWrite: false });
const matSuma = mat(VS, 'precision highp float; uniform sampler2D tA; uniform vec2 uRes; out vec4 o; uniform float uP; void main(){ o = vec4(min(texture(tA, gl_FragCoord.xy / uRes).rgb, 400.) * uP, 1.); }', { tA: { value: null }, uP: { value: 1 } }, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
const rtA = RT(W, H, { depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }), rtR = RT(W >> 1, H >> 1, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rtH = RT(W, H), rtS = RT(W, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

// ------------------------------------------------------------------ la mirada
function mirar(t) {
  const g = rad(val('guin', t)), c = rad(val('cab', t) + val('coche_cab', t)), r = rad(val('alab', t) + val('coche_alab', t)), f = rad(val('fov', t));
  const del = V3(-Math.sin(g) * Math.cos(c), -Math.cos(g) * Math.cos(c), Math.sin(c)), der0 = V3(-Math.cos(g), Math.sin(g), 0), arr0 = der0.clone().cross(del);
  const der = der0.clone().multiplyScalar(Math.cos(r)).addScaledVector(arr0, Math.sin(r)), arr = arr0.clone().multiplyScalar(Math.cos(r)).addScaledVector(der0, -Math.sin(r));
  cam.matrixWorld.makeBasis(der, arr, del.clone().negate()).setPosition(OJO); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const n = 0.1, k = Math.tan(f / 2);
  cam.projectionMatrix.makePerspective(-n * k * W / H, n * k * W / H, n * k, -n * k, n, 600); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  CU.uDer.value.copy(der); CU.uArr.value.copy(arr); CU.uDel.value.copy(del); CU.uTan.value.set(k * W / H, k); matHalo.uniforms.uInvP.value.copy(cam.projectionMatrixInverse);
}
function pintar(t, dst, esp) {
  U.uEsp.value = esp; U.uRes.value.set(dst.width, dst.height); mundo.visible = true; if (LL) LL.visible = esp > 0; TS.tRef.value = esp > 0 ? rtR.texture : null;
  pase(matCielo, dst); renderer.clearDepth(); renderer.setRenderTarget(dst); renderer.render(mundo, cam);
}
let TS = {};
window.renderAt = function (t, K = val('guin', t) > 20 ? 14 : window.SUB || 8) {   // mirando de lado todo pasa más deprisa: más pasos de estela
  const sh = 0.5 / D.fps; if (gl.isContextLost()) return;
  const poner = q => { U.uT.value = q; U.uRayo.value = relampago(t); if (TUN) U.uLargas.value = 1 - .93 * Math.min(1, Math.max(0, (t - D.t_boca + .12) / .30)); ponerRuta(val('s', q), val('desvio', q), val('rumbo', q)); mirar(q); };
  poner(t + sh / 2); pintar(t, rtR, -1);
  renderer.setRenderTarget(rtS); renderer.setClearColor(0, 1); renderer.clear(); if (LL) LL.material.uniforms.uDt.value = sh / K;
  for (let k = 0; k < K; k++) { poner(t + (k + 0.5) / K * sh); pintar(t, rtA, 1); matSuma.uniforms.tA.value = rtA.texture; matSuma.uniforms.uP.value = 1 / K; U.uRes.value.set(W, H); pase(matSuma, rtH2()); }
  poner(t + sh / 2); U.uRes.value.set(W, H); matHalo.uniforms.tC.value = rtSuma.texture; matHalo.uniforms.tZ.value = rtA.depthTexture; pase(matHalo, rtS);
  matCristal.uniforms.tC.value = rtS.texture; matCristal.uniforms.uFoco.value = val('foco', t); matCristal.uniforms.uLimpia.value = (TUN ? Math.min(t, D.t_para) : t) + 0.35; if (TUN) { const q = Math.max(0, t - D.t_boca); matCristal.uniforms.uSeco.value = q - Math.max(0, t - D.t_para); matCristal.uniforms.uMoja.value = 1 - Math.min(1, q / .9); } U.uPulso.value = val('pulso', t); pase(matCristal, null); renderer.setRenderTarget(null);
};
const rtSuma = RT(W, H); let sumaT = -1; function rtH2() { return rtSuma; }
const _ra = window.renderAt; window.renderAt = (t, K) => { renderer.setRenderTarget(rtSuma); renderer.setClearColor(0, 1); renderer.clear(); _ra(t, K); };
// solo se calcula el recuadro por donde se ve la carretera (out/cajas.json, de montar.py --cajas)
let CAJAS = null; const DEST = [[rtA], [rtSuma], [rtS]].flat();
function recortar(t) {
  const f = Math.round(t * D.fps), b = CAJAS && CAJAS[f] && !window.SIN_CAJA ? CAJAS[f] : [0, 0, 1, 1], x0 = Math.floor(b[0] * W), x1 = Math.ceil(b[2] * W), y0 = Math.floor((1 - b[3]) * H), y1 = Math.ceil((1 - b[1]) * H);
  for (const r of DEST) { r.scissorTest = false; renderer.setRenderTarget(r); renderer.setClearColor(0, 1); renderer.clear(); r.scissor.set(x0, y0, x1 - x0, y1 - y0); r.scissorTest = true; } renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.clear(); renderer.setScissor(x0, y0, x1 - x0, y1 - y0); renderer.setScissorTest(true);
  matCristal.uniforms.uCaja.value.set((x0 + 2) / W, (y0 + 2) / H, (x1 - 2) / W, (y1 - 2) / H);
}
// Lucía en el arcén: un fantasma al fondo, con la cabeza baja (no mira nunca); pasa el limpia (fotograma 1166) y ya no está
const LUCIA = [], ARCEN = { s: 651.5, u: -3.86, luz: .30, ve: .62, pasos: [[0, 1074, 1166]] };
const _rl = window.renderAt; window.renderAt = (t, K) => { const f = Math.round(t * D.fps); for (const [m, a, b] of LUCIA) m.visible = f >= a && f < b && (TUN || !window.CAP2); _rl(t, K); };
const _rb = window.renderAt; window.renderAt = (t, K) => { recortar(t); _rb(t, K); };
window.png = () => renderer.domElement.toDataURL('image/png');
// mirando hacia atrás desde el espejo (solo en el túnel): lo que se ve por la luneta, sin parabrisas
const AW = 1440, AH = 336, ATR = {}; window.renderAtras = function (t, K = window.SUBA || 6) {
  if (gl.isContextLost()) return; const sh = .5 / D.fps, [ox, oy, oz] = [-.07, 0, 1.31], c = rad(-2.6), kx = .45, ky = .105;
  if (!ATR.a) { renderer.setSize(AW, AH); ATR.a = RT(AW, AH, { depthBuffer: true }); ATR.s = RT(AW, AH); ATR.m = mat(VS, COMUN + `uniform sampler2D tC; uniform vec2 uRes; out vec4 o; void main(){ vec3 c = texture(tC, gl_FragCoord.xy / uRes).rgb; float h = (hash1(gl_FragCoord.xy + 17.) + hash1(gl_FragCoord.xy + 53.) - 1.) / 255.; o = vec4(clamp(log(max(c, 1e-5) / 2e-3) / log(2.5e5) + h, 0., 1.), 1.); }`, { tC: { value: null } }, { depthTest: false, depthWrite: false }); }
  ATRAS = 315; U.uSent.value = -1; U.uRefl.value = 0; U.uPil.value = .42; U.uEsp.value = 1; U.uOjo.value.set(ox, oy, oz); if (LL) LL.visible = false; U.uRes.value.set(AW, AH);
  const del = V3(0, Math.cos(c), Math.sin(c)), der = V3(1, 0, 0), arr = der.clone().cross(del); cam.matrixWorld.makeBasis(der, arr, del.clone().negate()).setPosition(ox, oy, oz); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.makePerspective(-.1 * kx, .1 * kx, .1 * ky, -.1 * ky, .1, 600); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); CU.uDer.value.copy(der); CU.uArr.value.copy(arr); CU.uDel.value.copy(del); CU.uTan.value.set(kx, ky);
  renderer.setScissorTest(false); renderer.setRenderTarget(ATR.s); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < K; i++) { const q = t + (i + .5) / K * sh; U.uT.value = q; ponerRuta(val('s', q), val('desvio', q), val('rumbo', q)); TS.tRef.value = null; pase(matCielo, ATR.a); renderer.clearDepth(); renderer.setRenderTarget(ATR.a); renderer.render(mundo, cam); matSuma.uniforms.tA.value = ATR.a.texture; matSuma.uniforms.uP.value = 1 / K; pase(matSuma, ATR.s); }
  ATR.m.uniforms.tC.value = ATR.s.texture; pase(ATR.m, null); renderer.setRenderTarget(null);
};

(async () => {
  try {
    const B = '/projects/asiento_trasero/out/'; D = await (await fetch(B + (window.LINEA || 'linea.json'))).json(); trazar(); try { CAJAS = await (await fetch(B + (window.CAJAS_ || 'cajas.json'))).json(); } catch (e) { CAJAS = null; }
    const [a, an, g, gn, m, mn, h, hn] = await Promise.all([cargar(PH + 'asphalt_02/diff.jpg', true), cargar(PH + 'asphalt_02/nor.jpg'), cargar(PH + 'gravel_road/diff.jpg', true), cargar(PH + 'gravel_road/nor.jpg'), cargar(PH + 'aerial_grass_rock/diff.jpg', true), cargar(PH + 'aerial_grass_rock/nor.jpg'), cargar(PH + 'hierba/diff.jpg', true), cargar(PH + 'hierba/nor.jpg')]);
    TS = { tAsf: { value: a }, tAsfN: { value: an }, tGra: { value: g }, tGraN: { value: gn }, tMon: { value: m }, tMonN: { value: mn }, tHoj: { value: h }, tHojN: { value: hn }, tRef: { value: rtR.texture } }; suelo(TS);
    const med = (await Promise.all([0, 1, 2].map(async i => (await fetch(B + `arboles/medidas_${i}.json`)).json()))).flat(), matas = await (await fetch(B + 'arboles/matas.json')).json();
    // siembra: la ladera de la izquierda muy cerrada; a la derecha copas que suben desde el barranco, con huecos por donde no se ve nada
    const BOCA = TUN ? D.boca : 1e6, L = med.map(() => []), LM = matas.map(() => []); const altos = med.map((x, i) => i).filter(i => med[i].alto > 8), bajos = med.map((x, i) => i).filter(i => med[i].alto <= 9.5);
    const poner = (s, u, i, e) => { if (s > BOCA + 90) return; L[i].push([s, u, med[i].alto * e, s > BOCA + .5 ? Math.max(-0.25, 7.2 - Math.max(0, u - 5) * 1.0) : -0.25]); };
    for (let s = -5; s < 1330; s += 2.1) {
      if (rnd() < .62) poner(s + rnd() * 2, 6.6 + rnd() * 2.6, bajos[Math.floor(rnd() * bajos.length)], .45 + rnd() * .55);
      if (rnd() < .80) poner(s + rnd() * 2, 9.5 + rnd() * 5, Math.floor(rnd() * med.length), .75 + rnd() * .5);
      if (rnd() < .80) poner(s + rnd() * 2, 15 + rnd() * 12, altos[Math.floor(rnd() * altos.length)], .9 + rnd() * .5);
      const hueco = Math.sin(s * .021 + 1.3) > .45; if (!hueco && rnd() < .55) poner(s + rnd() * 2, -6.4 - rnd() * 2.5, bajos[Math.floor(rnd() * bajos.length)], .55 + rnd() * .6);
      if (!hueco && rnd() < .8) poner(s + rnd() * 2, -9 - rnd() * 6, altos[Math.floor(rnd() * altos.length)], .85 + rnd() * .5);
      if (rnd() < (hueco ? .25 : .8)) poner(s + rnd() * 2, -16 - rnd() * 14, altos[Math.floor(rnd() * altos.length)], 1 + rnd() * .5);
    }
    for (let s = -5; s < 1330; s += .30) for (const lado of [1, -1]) { if (rnd() < .80) { const i = Math.floor(rnd() * matas.length), arb = matas[i].ancho > .45 && matas[i].alto > .4 && i > 4; if (arb && rnd() < .6) continue; if (s > BOCA - 1.2) continue; const u = arb ? 5.0 + rnd() * 2.2 : 4.12 + Math.pow(rnd(), 1.6) * 2.4; LM[i].push([s + rnd() * .3, u * lado, matas[i].alto * (arb ? .9 + rnd() * .9 : .8 + rnd() * .9), -.02]); } }
    const tx = await Promise.all(med.map(x => cargar(B + 'arboles/' + x.img, true, false))), tm = await Promise.all(matas.map(x => cargar(B + 'arboles/' + x.img, true, false)));
    med.forEach((x, i) => { recortes(tx[i], L[i], 4.6)(x.alto, x.ancho / x.alto, 260); }); matas.forEach((x, i) => { if (LM[i].length) recortes(tm[i], LM[i], 1.6)(x.alto, x.ancho / x.alto, 70); });
    if (TUN) { const T = await import('./tunel.js'); await T.hacer({ THREE, U, D, mat, malla, cargar, PH, COMUN, RUTA, rnd, poner, med, altos, mundo }); }
    quitamiedos(); const FINC = Math.min(1330, BOCA - 1.5), C = []; for (let s = 0; s < FINC; s += 4) C.push([s, -4.72, 0, 0, .10, .06, .70, 0]);
    for (let s = 3; s < FINC; s += 20) { C.push([s, -4.32, 0, 0, .13, .06, 1.02, 1]); C.push([s + 1, 4.42, 0, 1, .13, .06, 1.02, 1]); }
    for (const [p, q, k] of D.curvas) if (Math.abs(k) > 1 / 100) for (let s = p + 6; s < Math.min(q, FINC); s += 10) C.push([s, k > 0 ? -5.0 : 4.95, .95, k > 0 ? 1 : -1, 1.15, .05, .55, 2]);
    cajas(C); lluvia();
    // Lucía de pie en el arcén (tinta.py cartel). Va la última para no cambiar el azar de los árboles
    if (TUN) Object.assign(ARCEN, D.ella_boca);
    for (const [i, a, b] of ARCEN.pasos) { const j = await (await fetch(B + `lucia/pie${i}.json`)).json(), m = recortes(await cargar(B + `lucia/pie${i}.png`, true, false), [[ARCEN.s, ARCEN.u, j.alto, 0]], ARCEN.luz, ARCEN.ve)(j.alto, j.asp, 90); m.geometry.attributes.iB.array.set([.2, .5, 0, .3]); m.geometry.attributes.iB.needsUpdate = true; LUCIA.push([m, a, b]); }
    window.S = { mundo, U, matCristal, matHalo, D, renderer }; window.dbgEval = s => eval(s); window.ready = true;
  } catch (e) { window.failed = String(e && e.stack || e); }
})();
