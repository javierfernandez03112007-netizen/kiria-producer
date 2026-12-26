// KIT DE LA AUTOBOMBA (lo usa camion.js; el mueble del mupi coge de aquí las piezas y la chapa). Marco propio: +X costado del panel, Y arriba, +Z el morro.
//   Piezas: junta geometrías por material (pocas llamadas) · forma: caja redondeada, tubos, torno, chapas con huecos, superficies · Relieve: mapa de alturas de lo ya montado;
//   de él sale cuánta luz del cielo llega a cada vértice (rincones oscuros) y la textura del techo (polvo, pisadas, manchas y rincones) · materiales(): pintura, aluminio, damero…
//   con su polvo, sus cantos gastados y el reflejo de ESTE sitio (la fachada, el asfalto al sol y la sombra del camión), que no está en la foto del cielo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2, H = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tx = (c, srgb = true, rep = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

// ------------------------------------------------------------------ piezas fundidas por material
export class Piezas {
  constructor() { this.L = new Map(); this.op = {}; }
  // opciones (o en el estado P.op): flota (no tapa del todo lo de debajo: escalera, tubos) · tex (su cara de arriba usa la textura del techo) · luz (0–1, fija)
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o) { return this.mat(g, m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)), o); }
  mat(g, m, M, o) {
    if (g.userData.cache) g = g.clone(); g.applyMatrix4(M); const n = g.attributes.position.count; if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); for (let i = 0; i < n; i++) g.attributes.aK.setXY(i, 1, 0);
    if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push({ g, ...this.op, ...o }); return g;
  }
  cada(f) { for (const gs of this.L.values()) for (const q of gs) f(q); }
  monta(G) { const out = []; for (const [m, gs] of this.L) { const o = new THREE.Mesh(mergeGeometries(gs.map(q => q.g)), m); o.castShadow = !m.transparent; o.receiveShadow = true; o.renderOrder = m.userData.orden || 0; G.add(o); out.push(o); } this.L.clear(); return out; }
}
const CACHE = new Map(), guarda = (k, f) => { if (!CACHE.has(k)) { const g = mergeVertices(f(), 1e-5); g.userData.cache = true; CACHE.set(k, g); } return CACHE.get(k); };
export const RB = (w, h, d, r = 0.012, s = 1) => guarda(['b', w, h, d, r, s].join(), () => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.02, h / 2.02, d / 2.02)));
export const CY = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);
// cilindro de a hasta b; tubo por puntos
export const barra = (a, b, r, n = 8, r2 = r) => { const d = V(...b).sub(V(...a)), g = new THREE.CylinderGeometry(r2, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
export const tubo = (pts, r, seg = 24, rad = 8, cerrado = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), cerrado, 'centripetal'), seg, r, rad, cerrado);
// revolución alrededor de Y; perfil [[r, y], …] de abajo a arriba por fuera. Aristas vivas por encima de «corte» grados
export function torno(P, seg = 24, corte = 38) {
  const n = P.length, S = []; for (let i = 0; i + 1 < n; i++) { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy) || 1e-9; S.push([dy / l, -dr / l, l]); }
  const cc = Math.cos(corte * Math.PI / 180), nv = (i, j) => { const a = S[i], b = S[j]; if (!b || a[0] * b[0] + a[1] * b[1] < cc) return a; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i + 1 < n; i++) { const A = P[i], B = P[i + 1], na = nv(i, i - 1), nb = nv(i, i + 1), b = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(A[0] * c, A[1], A[0] * s, B[0] * c, B[1], B[0] * s); nor.push(na[0] * c, na[1], na[0] * s, nb[0] * c, nb[1], nb[0] * s); uv.push(j / seg, i / n, j / seg, (i + 1) / n); }
    for (let j = 0; j < seg; j++) { const a = b + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// malla de una función f(u, v) → [x, y, z], u y v de 0 a 1 (listas U y V: dónde van los cortes)
export function superficie(f, U, W, vuelta = false) {
  const pos = [], uv = [], idx = [], m = W.length; for (const u of U) for (const v of W) { pos.push(...f(u, v)); uv.push(u, v); }
  for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; vuelta ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const pasos = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mx(a, b, i / n));
// chapa plana de contorno P (y huecos) en el plano XY, de z = 0 a z = e, con el canto matado b
export function chapa(P, huecos, e, b = 0.005, seg = 2) {
  const pon = (s, L) => { L.forEach((p, i) => { if (p.arco) { const [cx, cy, r, a0, a1, hor] = p.arco; s.absarc(cx, cy, r, a0, a1, hor); } else i ? s.lineTo(...p) : s.moveTo(...p); }); s.closePath(); return s; };
  const s = pon(new THREE.Shape(), P); for (const h of huecos || []) s.holes.push(pon(new THREE.Path(), h));
  const g = new THREE.ExtrudeGeometry(s, { depth: e - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 20 }); g.translate(0, 0, b); const q = toCreasedNormals(g, 0.62), p = q.attributes.position.array, n = q.attributes.normal.array;
  // las dos caras grandes, con su normal exacta: si no, el canto redondo las tuerce y se ven los triángulos
  for (let i = 0; i < p.length; i += 9) { const z = p[i + 2]; if (Math.abs(p[i + 5] - z) < 1e-6 && Math.abs(p[i + 8] - z) < 1e-6 && (z < 1e-6 || z > e - 1e-6)) for (let k = 0; k < 9; k += 3) { n[i + k] = n[i + k + 1] = 0; n[i + k + 2] = z > e / 2 ? 1 : -1; } }
  return mergeVertices(q, 1e-5);
}
export const rect = (x0, x1, y0, y1, r = 0) => (r ? [[x0 + r, y0], [x1 - r, y0], { arco: [x1 - r, y0 + r, r, -H, 0, false] }, { arco: [x1 - r, y1 - r, r, 0, H, false] }, { arco: [x0 + r, y1 - r, r, H, Math.PI, false] }, { arco: [x0 + r, y0 + r, r, Math.PI, 3 * H, false] }] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
// UV en metros: por el plano dominante de cada cara
export function uvM(g, m = 1) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; u.setXY(i, a / m, b / m); } return g; }

// ------------------------------------------------------------------ RELIEVE: lo montado, visto por un eje. ejes [iu, iv, iw]: las dos del plano y la que mira al observador
export class Relieve {
  constructor(P, { ejes, u, v, nu, nv, piso, filtro = () => true }) {
    Object.assign(this, { ejes, u, v, nu, nv, piso }); const A = this.A = new Float32Array(nu * nv).fill(piso), C = this.C = new Float32Array(nu * nv), [iu, iv, iw] = ejes, du = nu / (u[1] - u[0]), dv = nv / (v[1] - v[0]), t = [new Float32Array(3), new Float32Array(3), new Float32Array(3)];
    P.cada(q => { if (!filtro(q)) return; const p = q.g.attributes.position.array, ix = q.g.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        for (let k = 0; k < 3; k++) { const o = ix[i + k] * 3; t[k][0] = (p[o + iu] - u[0]) * du - 0.5; t[k][1] = (p[o + iv] - v[0]) * dv - 0.5; t[k][2] = p[o + iw]; }
        const [a, b, c] = t, x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.3)), x1 = Math.min(nu - 1, Math.floor(Math.max(a[0], b[0], c[0]) + 0.3)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.3)), y1 = Math.min(nv - 1, Math.floor(Math.max(a[1], b[1], c[1]) + 0.3)), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-6) continue;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const l1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, l2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (l1 < -0.02 || l2 < -0.02 || l1 + l2 > 1.02) continue;
          const o = y * nu + x; if (q.flota) { C[o] = 1; continue; } const w = a[2] + (b[2] - a[2]) * l1 + (c[2] - a[2]) * l2; if (w > A[o]) A[o] = w; } } });
    // lo que flota tapa a medias, con el borde difuso
    const R = Math.round(0.13 * du), T = new Float32Array(nu * nv); for (let k = 0; k < 2; k++) { for (let y = 0; y < nv; y++) { let s = 0; for (let x = -R; x < nu; x++) { if (x + R < nu) s += C[y * nu + x + R]; if (x - R - 1 >= 0) s -= C[y * nu + x - R - 1]; if (x >= 0) T[y * nu + x] = s / (2 * R + 1); } } for (let x = 0; x < nu; x++) { let s = 0; for (let y = -R; y < nv; y++) { if (y + R < nv) s += T[(y + R) * nu + x]; if (y - R - 1 >= 0) s -= T[(y - R - 1) * nu + x]; if (y >= 0) C[y * nu + x] = s / (2 * R + 1); } } }
    this.D = Array.from({ length: 16 }, (_, k) => { const a = (k + 0.5) / 16 * TAU; return [Math.cos(a), Math.sin(a)]; }); this.r = [0.014, 0.03, 0.055, 0.09, 0.14, 0.21, 0.32, 0.48, 0.75, 1.2]; this.du = du; this.dv = dv; this.N = new Map();
    this.O = Int32Array.from(this.D.flatMap(([x, y]) => this.r.flatMap(r => [Math.round(x * r * du), Math.round(y * r * dv)]))); this.ir = this.r.map(r => 1 / r);
  }
  alto(a, b) { const x = Math.round((a - this.u[0]) * this.du - 0.5), y = Math.round((b - this.v[0]) * this.dv - 0.5); return x < 0 || y < 0 || x >= this.nu || y >= this.nv ? this.piso : this.A[y * this.nu + x]; }
  tapa(a, b) { const x = Math.round((a - this.u[0]) * this.du - 0.5), y = Math.round((b - this.v[0]) * this.dv - 0.5); return x < 0 || y < 0 || x >= this.nu || y >= this.nv ? 0 : this.C[y * this.nu + x]; }
  // 0–1: la luz del cielo (y del suelo) que llega al punto (a, b, w) con normal (na, nb, nw); «rebote»: lo que devuelven las paredes de al lado
  luz(a, b, w, na, nb, nw, rebote = 0.2) {
    const { O, ir, A, nu, nv, piso } = this, I = this.normal(na, nb, nw), x0 = Math.round((a - this.u[0]) * this.du - 0.5), y0 = Math.round((b - this.v[0]) * this.dv - 0.5), n = I[80]; let S = 0, Q = 0;
    for (let k = 0, o = 0, j = 0; k < 16; k++, j += 5) { const tot = I[j + 1]; if (tot <= 0) { o += 20; continue; } let h = -20; for (let i = 0; i < 10; i++, o += 2) { const x = x0 + O[o], y = y0 + O[o + 1], t = ((x < 0 || y < 0 || x >= nu || y >= nv ? piso : A[y * nu + x]) - w - 0.004) * ir[i]; if (t > h) h = t; }
      const q = I[j], s2 = h * h / (1 + h * h); let vis; if (q === 0) vis = h <= 0 ? tot : tot - n * s2 / 2; else { const g = Math.atan(h); vis = g >= I[j + 3] ? 0 : I[j + 4] - (g <= I[j + 2] ? I[j + 4] - tot : q * (g + h / (1 + h * h)) / 2 + n * s2 / 2); } S += vis + rebote * (tot - vis); Q += tot; } return Q > 0 ? S / Q : 1; }
  // lo que solo depende de la normal (se repite muchísimo): por dirección [q, total, ángulo mínimo, máximo, F(máximo)], y al final su componente hacia el observador
  normal(na, nb, nw) {
    const c = v => Math.round(v * 60) + 64, key = c(na) << 16 | c(nb) << 8 | c(nw); let I = this.N.get(key); if (I) return I; I = new Float64Array(81); const l = Math.hypot(na, nb, nw) || 1; na /= l; nb /= l; nw /= l; I[80] = nw;
    this.D.forEach(([cx, cy], k) => { let q = na * cx + nb * cy; if (Math.abs(q) < 1e-3 && nw > 0) q = 0; if (Math.hypot(q, nw) < 1e-4) return; const ps = Math.atan2(nw, q), t0 = Math.max(-H, ps - H), t1 = Math.min(H, ps + H), F = x => q * (x / 2 + Math.sin(2 * x) / 4) + nw * Math.sin(x) ** 2 / 2; I.set([q, F(t1) - F(t0), t0, t1, F(t1)], k * 5); }); this.N.set(key, I); return I; }
}

// ------------------------------------------------------------------ materiales
export const RUIDO = `
float qH(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float qN(vec3 x){ x=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*x; vec3 i=floor(x), f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(qH(i),qH(i+vec3(1,0,0)),f.x),mix(qH(i+vec3(0,1,0)),qH(i+vec3(1,1,0)),f.x),f.y),mix(mix(qH(i+vec3(0,0,1)),qH(i+vec3(1,0,1)),f.x),mix(qH(i+vec3(0,1,1)),qH(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const TAM = [2.64, 7.92];                                            // lo que abarca la textura del techo (x, z)
// U: uniformes comunes { tSuc, uFac (fachada al sol), uAsf (asfalto al sol), uLed } · o: { fis, polvo, bajos, canto (cuánto se gasta el canto), cCanto, sitio, var }
export function mat(par, U, o = {}) {
  const m = o.fis ? new THREE.MeshPhysicalMaterial(par) : new THREE.MeshStandardMaterial(par), uK = { value: new THREE.Vector4(o.polvo ?? 1, o.bajos ?? 1, o.canto ?? 0, o.sitio ?? 1) }, uCan = { value: new THREE.Color(o.cCanto ?? 0x9a9a98) }, uVar = { value: new THREE.Vector4(o.var ?? 0.1, o.pule ?? 0.8, o.grano ?? 1, o.espejo ?? 0) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uK, uCan, uVar });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vQ, vN0, vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK; vQ=position; vN0=normal; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vK; varying vec3 vQ, vN0, vW; uniform sampler2D tSuc; uniform vec4 uK; uniform vec3 uCan, uFac, uAsf, uLed; uniform vec4 uVar;\n` + RUIDO + `
      // lo que se refleja en este sitio: el bloque de enfrente (z = 0, 25 m de alto, con sus ventanas) y el asfalto, con la sombra del camión
      vec3 sitio(vec3 r, vec3 rad, float ru){
        if(r.z<-.04&&r.y>-.02){ float t=vW.z/-r.z, h=vW.y+r.y*t, X=vW.x+r.x*t, s=.35+t*(.015+ru*.6); vec2 f=abs(fract(vec2(X/2.6,(h-3.6)/2.95))-.5); float b=clamp(s*.42,.03,.5), v=smoothstep(.28+b,.28-b,f.x)*smoothstep(.27+b,.27-b,f.y)*(1.-smoothstep(.18,.5,b));
          rad=mix(rad,uFac*(1.-.66*v),smoothstep(25.2+s,25.2-s,h)*smoothstep(15.6+s,15.6-s,abs(X))); }
        if(r.y<0.){ float t=vW.y/max(-r.y,.03), s=.06+t*ru*.5; vec2 q=vW.xz+r.xz*t; float so=smoothstep(-1.3+s,-1.3-s,q.x)*smoothstep(-7.2-s,-7.2+s,q.x)*smoothstep(18.4-s,18.4+s,q.y)*smoothstep(28.4+s,28.4-s,q.y)*step(vW.x,0.); rad=mix(rad,uAsf*mix(1.,.20,so),smoothstep(0.,-.06,r.y)); }
        if(uVar.w>0.&&r.z<-.02){ // el techo de la cabina, espejo del frente del carrozado (rojo, al sol) y del puente de luces
          float t=(vQ.z-1.2)/-r.z, y=vQ.y+r.y*t, x=vQ.x+r.x*t, s=.012+t*ru*.8; rad=mix(rad,vec3(1.05,.085,.055),uVar.w*smoothstep(2.91+s,2.91-s,y)*smoothstep(1.26+s,1.26-s,abs(x)));
          if(vQ.z>3.06){ t=(vQ.z-3.065)/-r.z; y=vQ.y+r.y*t; x=vQ.x+r.x*t; s=.008+t*ru*.8; rad=mix(rad,mix(vec3(.03),mix(vec3(.05,.12,.55),vec3(.95),smoothstep(.20,.18,abs(x))),smoothstep(2.702-s,2.716+s,y)),uVar.w*smoothstep(2.79+s,2.79-s,y)*smoothstep(.985+s,.985-s,abs(x))); } }
        return rad; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float arr=smoothstep(.30,.92,vN0.y), n1=qN(vQ*vec3(3.3,2.3,3.3)), n2=qN(vQ*21.+3.), n3=qN(vQ*97.);
        vec4 su=vQ.y>2.4?texture2D(tSuc,vec2(vQ.z/${TAM[1].toFixed(2)}+.5,vQ.x/${TAM[0].toFixed(2)}+.5)):vec4(.35*n1,0.,0.,1.); float ao=mix(vK.x,su.a,vK.y);
        diffuseColor.rgb*=1.+uVar.x*(1.3*n1+.7*n2-1.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.22+.035,su.g*arr*uVar.y); diffuseColor.rgb*=1.-.62*su.b*arr;
        float ca=1.-max(abs(vN0.x),max(abs(vN0.y),abs(vN0.z))), kC=uK.z*smoothstep(.05,.22,ca)*smoothstep(.50,.66,n3*.55+n1*.45); diffuseColor.rgb=mix(diffuseColor.rgb,uCan*(.7+.5*n2),kC);
        float gr=uVar.z*(n2-.5), kS=uK.x*arr*clamp(su.r+.42*(1.-ao)*(1.+gr)-.04,0.,.9)*(1.+.44*gr)+uK.y*(1.-arr)*(smoothstep(1.15,.40,vQ.y+.5*(n1-.5))*(.26+.34*n2)+.07*smoothstep(.52,.85,qH(floor(vec3(vQ.x*47.+3.*n2,1.,vQ.z*47.+3.*n2)))*(.4+.6*n1)));
        kS=clamp(kS,0.,.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.215,.190)*(1.+.5*gr),kS);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor+.10*gr+.12*su.g*arr*uVar.y,.95,max(kS,kC*.6)),.04,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-kS;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(vQ.x>1.05&&vQ.z<1.25&&vQ.y<2.74) totalEmissiveRadiance+=diffuseColor.rgb*(1.-.6*metalnessFactor)*uLed*(.35+.65*smoothstep(-.2,.9,vN0.x))*.10/(.10+(2.72-vQ.y)*(2.72-vQ.y))*vK.x;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=(1.-kS)*(1.-kC);\n#endif')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        if(uK.w>0.){ vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); radiance=mix(radiance,sitio(rw,radiance,material.roughness),uK.w);
        #ifdef USE_CLEARCOAT\n clearcoatRadiance=mix(clearcoatRadiance,sitio(rw,clearcoatRadiance,material.clearcoatRoughness),uK.w);\n#endif
        }`)
      .replace('#include <aomap_fragment>', `{ reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao*ao,1.,.12);
        #ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect*=ao*ao;\n#endif
        }`); };
  m.customProgramCacheKey = () => 'camion' + (o.fis ? 'F' : 'S'); return m;
}

// chapa damero (lágrimas de 3 cm, tamaño real) y persiana de lamas
export function damero() {
  const N = 256, [c, x] = lienzo(N, N), [n, y] = lienzo(N, N); x.fillStyle = '#c3c6c8'; x.fillRect(0, 0, N, N); y.fillStyle = 'rgb(128,128,255)'; y.fillRect(0, 0, N, N);     // 12 cm de lado
  for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { const X = 32 + 64 * i, Y = 32 + 64 * j, g = ((i + j) & 1 ? 1 : -1) * Math.PI / 4; for (const k of [x, y]) { k.save(); k.translate(X, Y); k.rotate(g); k.scale(1, 0.30); }
    x.fillStyle = 'rgba(84,86,88,0.34)'; x.beginPath(); x.arc(0, 6, 31, 0, TAU); x.fill(); x.fillStyle = '#e4e6e7'; x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.fill(); x.restore(); y.restore();
    for (const s of [-1, 1]) { y.save(); y.translate(X, Y); y.rotate(g); y.beginPath(); y.ellipse(0, s * 4.2, 26, 4.4, 0, 0, TAU); const a = g + H, nx = Math.cos(a) * s, ny = -Math.sin(a) * s; y.fillStyle = `rgb(${128 + 88 * nx | 0},${128 + 88 * ny | 0},205)`; y.fill(); y.restore(); } }
  return [tx(c, true, true), tx(n, false, true)];
}
// rejilla antideslizante: lamas de aluminio con agujeros de labio levantado (10 cm de lado)
export function rejilla() {
  const N = 256, [c, x] = lienzo(N, N); x.fillStyle = '#a9acae'; x.fillRect(0, 0, N, N); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const X = 64 + 128 * i, Y = 64 + 128 * j; x.fillStyle = '#e2e4e5'; x.beginPath(); x.arc(X, Y, 47, 0, TAU); x.fill(); x.fillStyle = '#101113'; x.beginPath(); x.arc(X, Y, 37, 0, TAU); x.fill(); }
  for (let i = 0; i < 4; i++) { const X = 64 * i; x.fillStyle = '#d6d9da'; x.beginPath(); x.arc((X + 128) % 256, i % 2 ? 0 : 128, 10, 0, TAU); x.fill(); } x.fillStyle = '#1a1b1d'; x.fillRect(0, 0, N, 5); x.fillRect(0, N - 5, N, 5); return tx(c, true, true);
}
// rótulo de vinilo: geometría plana y material (gastado por los bordes). o: { fondo, ancho (0–1 de la caja), brillo }
export function vinilo(U, w, h, txt, col, o = {}) {
  const k = o.res ?? 320, [c, x] = lienzo(Math.round(w * k), Math.round(h * k)); if (o.fondo) { x.fillStyle = o.fondo; x.fillRect(0, 0, c.width, c.height); }
  x.font = '400 400px Bebas, "Bebas Neue", "Arial Narrow", sans-serif'; const q = x.measureText(txt), a = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent, l = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, e = Math.min(c.height * (o.alto ?? 0.94) / a, c.width * (o.ancho ?? 0.98) / l);
  x.save(); x.translate(c.width / 2, c.height / 2); x.scale(e * (o.ensancha ?? 1), e); x.fillStyle = col; x.fillText(txt, (q.actualBoundingBoxLeft - q.actualBoundingBoxRight) / 2, (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); x.restore();
  if (!o.nuevo) { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h * 260; i++) { x.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * rnd(i + w * 7)})`; x.beginPath(); x.ellipse(rnd(i * 1.7 + h) * c.width, rnd(i * 2.3 + w) * c.height, 0.6 + 2.6 * rnd(i + 0.2) ** 3, 0.5 + 1.6 * rnd(i + 0.4) ** 2, rnd(i) * 3, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; }
  return mat({ map: tx(c), transparent: true, depthWrite: false, roughness: o.rugo ?? 0.38, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, U, { polvo: o.polvo ?? 0.8, bajos: 0.5, sitio: o.sitio ?? 1, var: 0.05 });
}
