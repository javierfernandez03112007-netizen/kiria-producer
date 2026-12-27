// ACABADO: las 12 técnicas de Javi (27-12-2026) en un solo motor de imagen para cualquier vídeo con three.js. Guía: engine/ACABADO.md
//
//   import { Acabado } from '…/engine/web/acabado.js';
//   const A = new Acabado({ w: 1080, h: 1920, pasadas: 12 });
//   A.foto({ escena, camara, t, pon: t => {…mueve la escena…}, luz, niebla, oclusion, tinta, resplandor, tono, agua });   // → A.lienzo
//
// La idea que lo hace real: cada fotograma es la media de N «pasadas» completas de la escena. En cada una cambia un poco el punto de la
// lente, el punto de la lámpara, el instante y el sitio del píxel. La media da, sin trucos: sombras con penumbra de verdad (5), desenfoque
// de lente y de movimiento, bordes limpios, y oclusión (4), niebla (10) y reflejos (8) sin grano. Todo es función pura de t: cualquier
// máquina puede empezar en cualquier fotograma.
import * as THREE from 'three';

export const RUIDO = /* glsl */`      // 3 · RUIDO PROCEDURAL (para cualquier material)
float azar(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float azar2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(azar(i), azar(i+vec3(1,0,0)), f.x), mix(azar(i+vec3(0,1,0)), azar(i+vec3(1,1,0)), f.x), f.y), mix(mix(azar(i+vec3(0,0,1)), azar(i+vec3(1,0,1)), f.x), mix(azar(i+vec3(0,1,1)), azar(i+vec3(1,1,1)), f.x), f.y), f.z); }
float nube(vec3 p){ return .5*ruido(p)+.25*ruido(p*2.03+7.1)+.125*ruido(p*4.01+3.7)+.0625*ruido(p*8.05+1.3); }
float ruido2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(azar2(i), azar2(i+vec2(1,0)), f.x), mix(azar2(i+vec2(0,1)), azar2(i+vec2(1,1)), f.x), f.y); }
`;
const halton = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const disco = (u, v) => { const a = 2 * u - 1, b = 2 * v - 1; if (!a && !b) return [0, 0]; const [r, p] = Math.abs(a) > Math.abs(b) ? [a, Math.PI / 4 * b / a] : [b, Math.PI / 2 - Math.PI / 4 * a / b]; return [r * Math.cos(p), r * Math.sin(p)]; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), VS = 'varying vec2 u; void main(){ u = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }';
const COMUN = /* glsl */`
varying vec2 u; uniform sampler2D tC, tD; uniform mat4 iP, iV; uniform vec2 px, cn; uniform vec3 ojo; uniform float sem;
float zv(vec2 p){ float d = texture2D(tD, p).r; return cn.x*cn.y/(cn.y-d*(cn.y-cn.x)); }                // distancia al plano de la cámara
vec3 pv(vec2 p, float z){ vec4 q = iP*vec4(p*2.-1., 0., 1.); q.xyz /= q.w; return q.xyz*(z/-q.z); }       // punto en el espacio de la cámara
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
`;

export class Acabado {
  constructor({ w = 1080, h = 1920, pasadas = 12, sombra = 2048, lienzo } = {}) {
    this.w = w; this.h = h; this.pasadas = pasadas;
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); this.lienzo = this.r.domElement;
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.toneMapping = THREE.NoToneMapping; this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.autoClear = false; this.sombra = sombra;
    const RT = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.color = RT(w, h, { depthBuffer: true }); this.color.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); this.suma = RT(w, h); this.ao = RT(w / 2, h / 2); this.fog = RT(w / 2, h / 2); this.espejo = RT(w * .6, h * .6, { depthBuffer: true });
    this.br = []; for (let i = 0, a = w / 2, b = h / 2; i < 7; i++, a /= 2, b /= 2) this.br.push([RT(a, b), RT(a, b)]);
    this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.qc = new THREE.Camera();
    this.mats(); this.camE = new THREE.PerspectiveCamera(); this.mE = new THREE.Matrix4();
  }
  _mat(fs, un, o = {}) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...o }); }
  mats() {
    const base = () => ({ tC: null, tD: null, iP: new THREE.Matrix4(), iV: new THREE.Matrix4(), px: new THREE.Vector2(), cn: new THREE.Vector2(), ojo: V(), sem: 0 });
    // 4 · OCLUSIÓN AMBIENTAL en pantalla (además de la calculada con rayos en cada vértice, aDat.x)
    this.mAO = this._mat(COMUN + /* glsl */`uniform float radio, fuerza;
void main(){ float z = zv(u); if (z > cn.y*.9) { gl_FragColor = vec4(1.); return; } vec3 P = pv(u, z);
  vec3 dx = pv(u+vec2(px.x,0.), zv(u+vec2(px.x,0.)))-P, dx2 = P-pv(u-vec2(px.x,0.), zv(u-vec2(px.x,0.))), dy = pv(u+vec2(0.,px.y), zv(u+vec2(0.,px.y)))-P, dy2 = P-pv(u-vec2(0.,px.y), zv(u-vec2(0.,px.y)));
  vec3 N = normalize(cross(abs(dx.z) < abs(dx2.z) ? dx : dx2, abs(dy.z) < abs(dy2.z) ? dy : dy2)); float g = ign(gl_FragCoord.xy+sem*5.588238)*6.2831853, g2 = ign(gl_FragCoord.yx+sem*7.31+17.), oc = 0.; vec2 esc = radio/z*vec2(px.x/px.y*.5, .5)*(-1./iP[1][1])*-1.;
  esc = radio/z*.5/vec2(iP[0][0], iP[1][1]);
  for (int i = 0; i < 9; i++) { float f = (float(i)+g2)/9., a = g+float(i)*2.3999632; vec2 q = u+vec2(cos(a), sin(a))*esc*f; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue; vec3 D = pv(q, zv(q))-P; float l = length(D); oc += max(0., dot(N, D/max(l, 1e-5))-.06)*smoothstep(radio*1.6, radio*.25, l); }
  gl_FragColor = vec4(clamp(1.-oc/9.*2.2*fuerza, 0., 1.)); }`, { ...base(), radio: .2, fuerza: 1 });
    // 10 · NIEBLA VOLUMÉTRICA: baja, con ruido, con la sombra de la lámpara principal; halo exacto (integral) de hasta 24 luces pequeñas
    this.mFog = this._mat(RUIDO + COMUN + /* glsl */`#include <packing>
uniform float dens, alto, base, g, tiempo, lejos, ruidoE, ruidoK, haloK; uniform vec3 colA, colL, dirL, posL; uniform sampler2D tS; uniform mat4 mS; uniform float hayS; uniform int nL; uniform vec4 pL[24]; uniform vec3 cL[24];
void main(){ float z = zv(u); vec3 vp = pv(u, z), wp = (iV*vec4(vp, 1.)).xyz, d = wp-ojo; float L = min(length(d), lejos); d = normalize(d); float T = 1.; vec3 S = vec3(0.); const int N = 14; float j = ign(gl_FragCoord.xy+sem*5.588238);
  if (dens > 0.) { float a = 0.; for (int i = 0; i < N; i++) { float b = L*pow((float(i)+1.)/float(N), 1.6), s = mix(a, b, j), ds = b-a; a = b; vec3 p = ojo+d*s; float h = max(0., p.y-base), k = dens*exp(-h/alto); if (k*ds < 1e-5) continue;
      k *= mix(1., smoothstep(.28, .72, nube(p*ruidoE+vec3(tiempo*.05, -tiempo*.02, tiempo*.03)))*2., ruidoK); vec3 li = colA; vec3 l = posL-p; float at = 1.; if (dirL.x*dirL.x+dirL.y*dirL.y+dirL.z*dirL.z > 0.) l = dirL; else { at = 1./max(dot(l, l), .05); } l = normalize(l);
      float sh = 1.; if (hayS > .5) { vec4 q = mS*vec4(p, 1.); q.xyz /= q.w; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && q.z < 1.) sh = step(q.z-.002, unpackRGBAToDepth(texture2D(tS, q.xy))); else sh = .0; }
      float c = dot(l, d), fase = (1.-g*g)/pow(1.+g*g-2.*g*c, 1.5)*.25; li += colL*at*sh*fase; float t = exp(-k*ds); S += T*(1.-t)*li; T *= t; } }
  for (int i = 0; i < 24; i++) { if (i >= nL) break; vec3 q = pL[i].xyz-ojo; float b = dot(q, d), h = sqrt(max(dot(q, q)-b*b, pL[i].w*pL[i].w)); S += cL[i]*haloK*(atan((L-b)/h)+atan(b/h))/h; }
  gl_FragColor = vec4(S, T); }`, { ...base(), dens: 0, alto: 1, base: 0, g: .55, tiempo: 0, lejos: 60, ruidoE: .8, ruidoK: .8, haloK: .004, colA: V(), colL: V(), dirL: V(), posL: V(), tS: null, mS: new THREE.Matrix4(), hayS: 0, nL: 0, pL: Array.from({ length: 24 }, () => new THREE.Vector4()), cL: Array.from({ length: 24 }, () => V()) });
    // junta cada pasada: color × oclusión, niebla y 6 · CONTORNO DE TINTA (con un frente que convierte el dibujo en realidad)
    this.mJunta = this._mat(RUIDO + COMUN + /* glsl */`uniform sampler2D tA, tF; uniform float peso, hayA, hayF, hayT, tono, grosor, borde, trama; uniform vec4 frente; uniform vec3 papel, tintaC; uniform vec2 pxm;
vec4 fino(sampler2D t, float z){ vec2 b = (floor(u/pxm-.5)+.5)*pxm; vec4 s = vec4(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 q = b+vec2(float(i&1), float(i>>1))*pxm, f = 1.-abs(u-q)/pxm; float k = (max(f.x*f.y, 0.)+.002)/(1e-3+abs(zv(q)-z)/z); s += texture2D(t, q)*k; w += k; } return s/w; }
void main(){ vec3 c = min(texture2D(tC, u).rgb, vec3(60.)); float z = zv(u); if (hayA > .5) { float a = fino(tA, z).r, l = dot(c, vec3(.3,.6,.1)); c *= mix(a, 1., smoothstep(.6, 4., l)); } vec4 F = hayF > .5 ? fino(tF, z) : vec4(0.,0.,0.,1.); vec3 real = c*F.a+F.rgb;
  if (hayT > .5) { vec3 vp = pv(u, z), wp = (iV*vec4(vp, 1.)).xyz; float k = 0.; if (frente.w < 1e5) { float r = length(wp-frente.xyz)+(nube(wp*2.6)-.47)*borde*2.2; k = z > cn.y*.9 ? 1. : smoothstep(-borde, borde, r-frente.w); } else k = 0.; k = frente.w < 0. ? 1. : k;
    if (k > .001) { vec2 e = px*grosor; float zs = 0., cs = 0.; vec3 P = vp, N0 = normalize(cross(dFdx(vp), dFdy(vp)));
      float a = zv(u+vec2(e.x,0.)), b = zv(u-vec2(e.x,0.)), cc = zv(u+vec2(0.,e.y)), dd = zv(u-vec2(0.,e.y)); float lap = abs(a+b-2.*z)+abs(cc+dd-2.*z); zs = smoothstep(.006, .03, lap/z); vec3 X = pv(u+vec2(e.x,0.), a)-pv(u-vec2(e.x,0.), b), Y = pv(u+vec2(0.,e.y), cc)-pv(u-vec2(0.,e.y), dd);
      vec3 g1 = texture2D(tC, u+vec2(e.x,0.)).rgb, g2 = texture2D(tC, u-vec2(e.x,0.)).rgb, g3 = texture2D(tC, u+vec2(0.,e.y)).rgb, g4 = texture2D(tC, u-vec2(0.,e.y)).rgb; vec3 W = vec3(.3,.6,.1); float l1 = log(.02+dot(g1,W)), l2 = log(.02+dot(g2,W)), l3 = log(.02+dot(g3,W)), l4 = log(.02+dot(g4,W)); cs = smoothstep(.55, 1.5, abs(l1-l2)+abs(l3-l4));
      float lu = clamp(log(1.+dot(real, W)*tono)/1.6, 0., 1.), tr = 0.; vec2 s = gl_FragCoord.xy+sem*0.; float n1 = ruido2(s*.05)*3.; if (lu < .62) tr = max(tr, smoothstep(.62, .2, lu)*smoothstep(.35, .75, sin((s.x+s.y)*.55+n1)*.5+.5)); if (lu < .32) tr = max(tr, smoothstep(.32, .05, lu)*smoothstep(.35, .75, sin((s.x-s.y)*.55+n1)*.5+.5)); if (lu < .12) tr = max(tr, .8);
      float tn = clamp(max(max(zs, cs*.85), tr*trama)*(.75+.5*ruido2(s*.21)), 0., 1.); vec3 dib = mix(papel*(.94+.08*ruido2(s*.8)), tintaC, tn); float filo = smoothstep(0., .5, k)*smoothstep(1., .5, k); real = mix(real, dib, smoothstep(.25, .75, k))+filo*vec3(1.4,.75,.3)*.35; } }
  gl_FragColor = vec4(real*peso, peso); }`, { ...base(), tA: null, tF: null, peso: 1, hayA: 0, hayF: 0, hayT: 0, tono: 3, grosor: 1.2, borde: .35, trama: .8, frente: new THREE.Vector4(0, 0, 0, 1e6), papel: V(.82, .77, .68), tintaC: V(.03, .025, .03), pxm: new THREE.Vector2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    // 11 · RESPLANDOR: siete tamaños de halo, del filo al ambiente
    this.mBaja = this._mat(/* glsl */`varying vec2 u; uniform sampler2D tC; uniform vec2 px; uniform float primero, corte; void main(){ vec3 s = vec3(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float k = (x == 0 ? 2. : 1.)*(y == 0 ? 2. : 1.); vec3 c = texture2D(tC, u+vec2(float(x), float(y))*px*1.15).rgb; if (primero > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(corte*.5, corte*1.5, l); k /= 1.+l*.12; } s += c*k; w += k; } gl_FragColor = vec4(s/w, 1.); }`, { tC: null, px: new THREE.Vector2(), primero: 0, corte: .8 });
    this.mSube = this._mat(/* glsl */`varying vec2 u; uniform sampler2D tC, tB; uniform vec2 px; uniform float k; void main(){ vec3 s = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(tC, u+vec2(float(x), float(y))*px).rgb*(x == 0 ? 2. : 1.)*(y == 0 ? 2. : 1.); gl_FragColor = vec4(texture2D(tB, u).rgb+s/16.*k, 1.); }`, { tC: null, tB: null, px: new THREE.Vector2(), k: 1 });
    // 12 · MAPEO TONAL (AgX), color de cine, viñeta, grano de película y tramado para que no haya bandas
    this.mFin = this._mat(RUIDO + /* glsl */`varying vec2 u; uniform sampler2D tC, tB; uniform float expo, kB, vin, grano, sat, contr, sem; uniform vec3 sombras, luces; uniform vec2 tam;
vec3 agx(vec3 v){ v = mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859)*v; v = clamp((log2(max(v, vec3(1e-10)))+12.47393)/16.5, 0., 1.); vec3 a = v*v, b = a*a; return 15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232; }
vec3 agxF(vec3 v){ return pow(max(vec3(0.), mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405)*v), vec3(2.2)); }
void main(){ vec3 c = mix(texture2D(tC, u).rgb, texture2D(tB, u).rgb, kB)*expo; vec2 d = (u-.5)*vec2(tam.x/tam.y, 1.); c *= mix(1., smoothstep(.95, .25, length(d)), vin); c = agx(c); float l = dot(c, vec3(.2126,.7152,.0722)); c = max(vec3(0.), l+(c-l)*sat); c = pow(c, vec3(contr)); c = agxF(c); c = pow(clamp(c, 0., 1.), vec3(1./2.2)); l = dot(c, vec3(.3,.6,.1)); c += sombras*(1.-l)*(1.-l)+luces*l*l;
  float g = azar(vec3(gl_FragCoord.xy, sem))+azar(vec3(gl_FragCoord.yx+31., sem+7.))-1.; c += g*(grano*(.35+.65*(1.-abs(2.*l-1.)))+.6/255.); gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`, { tC: null, tB: null, expo: 1, kB: .08, vin: .5, grano: .018, sat: 1.12, contr: 1.12, sem: 0, sombras: V(), luces: V(), tam: new THREE.Vector2(this.w, this.h) });
  }
  _pase(m, rt, limpia = true) { this.q.material = m; this.r.setRenderTarget(rt); if (limpia) this.r.clear(true, false, false); this.r.render(this.qs, this.qc); }
  // 8 · REFLEJO PLANO: la escena vista desde debajo del agua (o de un suelo pulido) a la altura y
  _reflejo(esc, cam, y, oculta) {
    const E = this.camE; E.copy(cam, false); E.matrixAutoUpdate = false; const M = this.mE.set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1); E.matrixWorld.multiplyMatrices(M, cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(1, -1, 1)); E.matrixWorldInverse.copy(E.matrixWorld).invert(); E.projectionMatrix.copy(cam.projectionMatrix);
    E.matrix.copy(E.matrixWorld); const p = new THREE.Plane(V(0, 1, 0), -y).applyMatrix4(E.matrixWorldInverse), c = new THREE.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant), P = E.projectionMatrix, e = P.elements;     // recorta lo que hay bajo el agua
    const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - .0005; e[14] = c.w; E.projectionMatrixInverse.copy(P).invert();
    this.pvE = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, new THREE.Matrix4().copy(E.matrixWorldInverse)); const v = oculta.map(o => o.visible); oculta.forEach(o => { o.visible = false; }); const mu = E.matrixWorldAutoUpdate; E.matrixWorldAutoUpdate = false;
    this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.espejo); this.r.clear(); this.r.render(esc, E); this.r.shadowMap.autoUpdate = true; E.matrixWorldAutoUpdate = mu; oculta.forEach((o, i) => { o.visible = v[i]; });
  }
  foto(o) {
    const { escena, camara } = o, r = this.r, N = o.pasadas || this.pasadas, t = o.t || 0, L = o.luz, ob = o.obturador ?? 0, sm = Math.floor(t * 1000) % 977; r.setRenderTarget(this.suma); r.setClearColor(0, 0); r.clear();
    for (let i = 0; i < N; i++) {
      const j = N === 1 ? [.5, .5, .5, .5, .5, .5, .5] : [2, 3, 5, 7, 11, 13, 17].map(b => halton(i + 1, b)), ti = t + ((i + .5) / N - .5) * ob; if (o.pon) o.pon(ti, i);
      camara.updateMatrixWorld(); const cam = (this.cam ||= new THREE.PerspectiveCamera()); cam.copy(camara, false); cam.aspect = this.w / this.h; camara.getWorldPosition(cam.position); camara.getWorldQuaternion(cam.quaternion); cam.scale.set(1, 1, 1);
      cam.setViewOffset(this.w, this.h, j[0] - .5 + (o.dx || 0), j[1] - .5 + (o.dy || 0), this.w, this.h); cam.updateProjectionMatrix();
      if (o.lente && o.foco) {     // lente: el punto de vista se mueve en un disco y el plano de foco no se mueve
        const [a, b] = disco(j[2], j[3]), A = a * o.lente, B = b * o.lente; cam.position.add(V(A, B, 0).applyQuaternion(cam.quaternion)); const P = cam.projectionMatrix.elements, e0 = P[0], e5 = P[5]; P[8] -= A / o.foco * e0; P[9] -= B / o.foco * e5; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
      cam.updateMatrixWorld(); const ls = [].concat(L || []);     // 5 · SOMBRAS SUAVES: la lámpara tiene tamaño
      ls.forEach((l, n) => { l.p0 ||= l.position.clone(); if (!l.radio) return; const [a, b] = disco((j[4] + n * .37) % 1, (j[5] + n * .61) % 1), d = l.target ? l.target.position.clone().sub(l.p0).normalize() : V(0, -1, 0), x = V(0, 1, 0).cross(d); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const y = d.clone().cross(x); l.position.copy(l.p0).addScaledVector(x, a * l.radio).addScaledVector(y, b * l.radio); l.updateMatrixWorld(); });
      if (o.enPasada) o.enPasada(i, N, j, cam);
      if (o.agua) { this._reflejo(escena, cam, o.agua.y, o.agua.oculta || []); if (o.agua.listo) o.agua.listo(this.espejo.texture, this.pvE, i); }
      r.setRenderTarget(this.color); r.setClearColor(0, 1); r.clear(); r.render(escena, cam);
      const pon = m => { const q = m.uniforms; q.tC.value = this.color.texture; q.tD.value = this.color.depthTexture; q.iP.value.copy(cam.projectionMatrixInverse); q.iV.value.copy(cam.matrixWorld); q.px.value.set(1 / this.w, 1 / this.h); q.cn.value.set(cam.near, cam.far); q.ojo.value.copy(cam.position); q.sem.value = (i * 1.0 + sm * 3) % 1024; return q; };
      if (o.oclusion) { const q = pon(this.mAO); q.radio.value = o.oclusion.radio ?? .2; q.fuerza.value = o.oclusion.fuerza ?? 1; this._pase(this.mAO, this.ao); }
      const n = o.niebla; if (n) {
        const q = pon(this.mFog); for (const k of ['dens', 'alto', 'base', 'g', 'lejos', 'ruidoE', 'ruidoK', 'haloK']) if (n[k] !== undefined) q[k].value = n[k]; q.tiempo.value = ti; q.colA.value.set(...(n.ambiente || [0, 0, 0])); q.colL.value.set(...(n.luz || [0, 0, 0])); const l = n.sombra; q.hayS.value = 0; q.dirL.value.set(0, 0, 0);
        if (l) { q.posL.value.copy(l.position); if (l.isDirectionalLight) q.dirL.value.copy(l.position).sub(l.target.position).normalize(); if (l.shadow && l.shadow.map) { q.hayS.value = 1; q.tS.value = l.shadow.map.texture; q.mS.value.copy(l.shadow.matrix); } }
        const P = n.puntos || []; q.nL.value = Math.min(24, P.length); P.slice(0, 24).forEach((p, k) => { q.pL.value[k].set(p.p.x, p.p.y, p.p.z, p.r || .05); q.cL.value[k].set(...p.c); }); this._pase(this.mFog, this.fog);
      }
      const q = pon(this.mJunta); q.tA.value = this.ao.texture; q.tF.value = this.fog.texture; q.peso.value = 1 / N; q.hayA.value = o.oclusion ? 1 : 0; q.hayF.value = n ? 1 : 0; q.pxm.value.set(1 / this.ao.width, 1 / this.ao.height); const T = o.tinta; q.hayT.value = T ? 1 : 0; if (T) { q.frente.value.set(...(T.centro || [0, 0, 0]), T.radio ?? -1); for (const k of ['borde', 'grosor', 'trama', 'tono']) if (T[k] !== undefined) q[k].value = T[k]; if (T.papel) q.papel.value.set(...T.papel); if (T.color) q.tintaC.value.set(...T.color); }
      this._pase(this.mJunta, this.suma, false);
      ls.forEach(l => l.position.copy(l.p0));
    }
    const R = o.resplandor || {}, n = this.br.length; let a = this.suma; for (let i = 0; i < n; i++) { const q = this.mBaja.uniforms; q.tC.value = a.texture; q.px.value.set(1 / a.width, 1 / a.height); q.primero.value = i ? 0 : 1; q.corte.value = R.corte ?? .8; this._pase(this.mBaja, this.br[i][0]); a = this.br[i][0]; }
    let b = this.br[n - 1][0]; for (let i = n - 2; i >= 0; i--) { const q = this.mSube.uniforms; q.tC.value = b.texture; q.tB.value = this.br[i][0].texture; q.px.value.set(1 / b.width, 1 / b.height); q.k.value = R.ancho ?? .85; this._pase(this.mSube, this.br[i][1]); b = this.br[i][1]; }
    const F = this.mFin.uniforms, to = o.tono || {}; F.tC.value = this.suma.texture; F.tB.value = b.texture; F.expo.value = to.exposicion ?? 1; F.kB.value = R.fuerza ?? .06; F.vin.value = to.vineta ?? .45; F.grano.value = to.grano ?? .016; F.sat.value = to.saturacion ?? 1.15; F.contr.value = to.contraste ?? 1.12; F.sem.value = Math.round(t * 60) % 509; F.sombras.value.set(...(to.sombras || [0, 0, 0])); F.luces.value.set(...(to.luces || [0, 0, 0])); this._pase(this.mFin, null);
    return this.lienzo;
  }
}

// ------------------------------------------------------------------ 7 · DISPERSIÓN INTERNA y 9 · LUZ DE BORDE, dentro del material
// Porcelana, cera, piel de muñeca, leche: la luz entra, da la vuelta y sale. aDat por vértice = (oclusión, translucidez, borde, pieza).
const PARS_LUZ = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `float dn = dot( geometryNormal, directLight.direction ); float dotNL = saturate( dn );
	vec3 envuelto = clamp( ( vec3( dn ) + uEnvuelve ) / ( 1. + uEnvuelve ), 0., 1. ); vec3 pasa = uPasa * vTr * pow( saturate( dot( geometryViewDir, -normalize( directLight.direction + geometryNormal * .35 ) ) ), 3. ) * 1.6;`).replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += ( envuelto * envuelto * ( 3. - 2. * envuelto ) * .5 + envuelto * .5 + pasa ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
export function interno(mat, o = {}) {
  const un = mat.userData.un = { uEnvuelve: { value: V(...(o.envuelve || [.34, .24, .18])) }, uPasa: { value: V(...(o.pasa || [1, .55, .32])) }, uCor: { value: V(...(o.corazon || [0, 0, 0])) }, uCorP: { value: V(...(o.corazonEn || [0, 0, 0])) }, uCorR: { value: o.corazonRadio ?? .06 }, uBorde: { value: V(...(o.borde || [0, 0, 0])) }, uBordeD: { value: V(...(o.bordeDir || [0, 0, -1])) }, uSucio: { value: o.sucio ?? .5 }, ...(o.uniforms || {}) };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDat; varying vec4 vDat; varying vec3 vRep;' + (o.vertPars || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDat = aDat; vRep = position;' + (o.vert || ''));
    if (o.vertNor) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vertNor);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDat; varying vec3 vRep; uniform vec3 uEnvuelve, uPasa, uCor, uCorP, uBorde, uBordeD; uniform float uCorR, uSucio; float vTr;\n' + RUIDO + (o.fragPars || '')).replace('#include <lights_physical_pars_fragment>', PARS_LUZ)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvTr = vDat.y; { float sr = nube(vRep*38.)*.6+nube(vRep*vec3(9.,3.,9.))*.4; roughnessFactor = clamp(roughnessFactor+(sr-.47)*.22*uSucio, .03, 1.); diffuseColor.rgb *= 1.-uSucio*.10*smoothstep(.45, .75, nube(vRep*21.+4.))-uSucio*.35*(1.-vDat.x)*(1.-vDat.x); }' + (o.frag || ''))
      .replace('#include <aomap_fragment>', `{ float ao = vDat.x; reflectedLight.indirectDiffuse *= mix(vec3(ao), pow(vec3(ao), vec3(.55,.8,1.)), .6); reflectedLight.indirectSpecular *= mix(saturate(pow(dot(normal, normalize(vViewPosition))+ao, exp2(-16.*material.roughness-1.))-1.+ao), ao, .5);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= ao;
#endif
vec3 dc = vRep-uCorP; float lc = length(dc*vec3(1.,.82,1.)); totalEmissiveRadiance += uCor*exp(-lc/uCorR)*(.35+.65*vTr)*(.25+.75*ao); vec3 wn = inverseTransformDirection(normal, viewMatrix); float fr = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.2); totalEmissiveRadiance += uBorde*fr*smoothstep(-.1, .9, dot(wn, uBordeD))*ao; ${o.fragLuz || ''} }`);
  };
  mat.customProgramCacheKey = () => 'interno' + (o.clave || ''); return mat;
}
