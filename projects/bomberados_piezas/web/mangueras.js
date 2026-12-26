// LAS MANGUERAS de «Faltan tres piezas»: 70, 45 y 25 mm, cintas planas y vacías o tubos redondos y tensos, con la OLA de agua que las hincha a su paso,
// y la COLUMNA DE AGUA (rayos X) de la que cuelga de la fachada. Todo es función pura de lo que se pasa en cada fotograma.
//   const mat = await materialManguera(THREE, R, JUEGO.camion);                              // opcional: new Manguera ya crea el suyo con { color, raya } (o con { mat })
//   const M = new Manguera(THREE, R, { d: 70, ...JUEGO.camion, NS, NR, hS, muro, dobleces, semilla }); scene.add(M.G);
//   M.set(pts, { P: ola(F), moj, visible, lado, fuerza, t })                                 // pts: [x, z] apoyado · [x, y, z] o Vector3 en el aire (y = eje)
//   M.ini, M.fin → { p, d } (centro de la punta y hacia fuera) · M.L · M.punto(s) · M.dir(s) · M.columna(k, t) SIEMPRE después de set
//   ola(F, { dir, ancho }) → P con el frente en F metros (dir 1: el agua corre hacia s creciente; −1: hacia s = 0). Para que el latigazo se apague solo, sigue moviendo F hasta L + 2,5.
//   trazaVertical({ x, muro, yBar, zBar, rBar, pie: [x, z], lleno, dentro, fondo }) → pts de la que cuelga: del suelo del balcón (y = dentro) a la barandilla, por la fachada hasta el pie y por el suelo hasta «pie».
//   e.lejos (0–1): la ola para planos de dron: más larga, con más latigazo, más bulto y más separada de la pared. Entonces F va de −1,5 a L + 4.
//   hS puede tener escalones (bordillos): la manguera empieza a subir antes del canto y lo monta en curva.
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const gau = (x, w) => Math.exp(-(x / w) * (x / w));
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rui = (x, k = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mx(rnd(i + k * 57.3), rnd(i + 1 + k * 57.3), u) * 2 - 1; };      // ruido suave −1…1

export const RADIO = d => (d === 25 ? 0.017 : (d + 9) / 2000);
export const JUEGO = { camion: { color: 0xa81d15, raya: 0xe9e5da }, otro: { color: 0xf8b400, raya: 0x17439a } };

export function ola(F, { dir = 1, ancho = 0.6 } = {}) { const P = s => (dir > 0 ? sm(F + ancho / 2, F - ancho / 2, s) : sm(F - ancho / 2, F + ancho / 2, s)); P.F = F; P.dir = dir; return P; }

export function trazaVertical({ x = 0, muro = 0, yBar = 10, zBar = 0.12, rBar = 0.024, pie = [0, 2], lleno = 0, r = 0.017, dentro = yBar - 0.95, fondo = 0.6 } = {}) {
  const e = rBar + mx(0.0085, r + 0.001, lleno), z = Math.max(muro + r + 0.012, zBar + e), rc = mx(0.16, 0.42, lleno), y0 = mx(0.006, r, lleno), zi = zBar - e, yf = dentro + y0 + 0.003, ri = Math.min(mx(0.14, 0.40, lleno), (yBar - yf) * 0.6);
  const dx = pie[0] - x, dz = pie[1] - z, l = Math.hypot(dx, dz) || 1, q = m => [x + dx / l * m, z + dz / l * m], p = [];
  // dentro: por el suelo del balcón y arriba en curva abierta (con presión no hace codos)
  p.push([x + 0.16, yf, zi - ri - fondo], [x + 0.07, yf, zi - ri - fondo * 0.4], [x + 0.03, yf, zi - ri]); for (const a of [0.25, 0.5, 0.75]) p.push([x + 0.03 * (1 - a), yf + ri * (1 - Math.cos(a * Math.PI / 2)), zi - ri * (1 - Math.sin(a * Math.PI / 2))]);
  p.push([x, yf + ri, zi], [x, mx(yf + ri, yBar, 0.55), zi], [x, yBar - 0.05, zi]);
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); p.push([x, yBar + e * Math.sin(a), zBar + e * Math.cos(a)]); }        // la vuelta a la barra, un arco de verdad
  p.push([x, yBar - 0.05, zBar + e], [x, yBar - 0.5, z]);
  for (const k of [0.8, 0.6, 0.4, 0.22]) p.push([x, mx(rc, yBar, k), z]);
  p.push([x, rc + 0.35, z], [x, rc, z]);
  for (const a of [0.25, 0.5, 0.75]) { const [X, Z] = q(rc * (1 - Math.cos(a * Math.PI / 2))); p.push([X, y0 + (rc - y0) * (1 - Math.sin(a * Math.PI / 2)), Z]); }
  for (const m of [rc, rc + 0.25]) { const [X, Z] = q(m); p.push([X, y0, Z]); }
  p.push([pie[0], y0, pie[1]]); return p;
}
// máximo en ±w metros y dos medias de ±w/2: suaviza H (muestras en S) sin quedar nunca por debajo de H
function envuelve(S, H, n, w) {
  const pasa = (A, h, m) => { const B = new Float32Array(n); let a = 0, b = 0, su = 0; for (let i = 0; i < n; i++) { while (b < n && S[b] <= S[i] + h) su += A[b++]; while (S[a] < S[i] - h) su -= A[a++]; if (m) { let q = -1e9; for (let j = a; j < b; j++) if (A[j] > q) q = A[j]; B[i] = q; } else B[i] = su / (b - a); } return B; };
  return pasa(pasa(pasa(H, w, true), w / 2), w / 2);
}

// ------------------------------------------------------------------ el tejido: sarga 2/2 en gris (el color y la raya los pone el sombreador), 64 × 64 mm
let TEJ = null;
function tejido(THREE) {
  if (TEJ) return TEJ;
  const W = 512, c = document.createElement('canvas'), a = document.createElement('canvas'); c.width = c.height = a.width = a.height = W; const x = c.getContext('2d'), im = x.createImageData(W, W), hh = new Float32Array(W * W), N = 36;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const u = i / W * N, v = j / W * N, iu = Math.floor(u), iv = Math.floor(v), arriba = (iu + iv) % 4 < 2, fu = Math.abs(Math.sin(Math.PI * u)), fv = Math.abs(Math.sin(Math.PI * v));
    const h = arriba ? 0.5 + 0.5 * Math.pow(fv, 0.6) : 0.2 + 0.42 * Math.pow(fu, 0.6) * fv, k = (0.66 + 0.34 * h) * (0.94 + 0.08 * rnd(iv * 3.1 + 5)) * (0.95 + 0.07 * rnd(iu * 7.7 + 1)); hh[j * W + i] = h;
    const o = (j * W + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255 * Math.min(1, k); im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const y = a.getContext('2d'), n = y.createImageData(W, W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const dx = hh[j * W + (i + W - 1) % W] - hh[j * W + (i + 1) % W], dy = hh[((j + W - 1) % W) * W + i] - hh[((j + 1) % W) * W + i], k = 0.9, l = 127.5 / Math.hypot(dx * k, dy * k, 1), o = (j * W + i) * 4; n.data[o] = 127.5 + dx * k * l; n.data[o + 1] = 127.5 - dy * k * l; n.data[o + 2] = 127.5 + l; n.data[o + 3] = 255; }
  y.putImageData(n, 0, 0);
  const T = q => { const t = new THREE.CanvasTexture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return (TEJ = [T(c), T(a)]);
}
const GL = `
float qH(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float qN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(qH(i),qH(i+vec3(1,0,0)),f.x),mix(qH(i+vec3(0,1,0)),qH(i+vec3(1,1,0)),f.x),f.y),mix(mix(qH(i+vec3(0,0,1)),qH(i+vec3(1,0,1)),f.x),mix(qH(i+vec3(0,1,1)),qH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float qF(vec3 p){ return qN(p)*.55+qN(p*2.13+3.7)*.29+qN(p*4.31+8.1)*.16; }
float sarga(vec2 h,float k,float per){ float p=.0034*exp2(k), n=floor(per/p+.5); vec2 a=6.28318*vec2(h.x/p,h.y*n); return sin(a.x*.72)*cos(a.y*.5+.4)*.95+sin(a.x+a.y)*.42; }`;

export async function materialManguera(THREE, R, { color = JUEGO.camion.color, raya = JUEGO.camion.raya } = {}) { return haz(THREE, { color, raya }); }
function haz(THREE, { color, raya }) {
  const [map, normalMap] = tejido(THREE), C = h => new THREE.Color(h);
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.86, metalness: 0 });
  const U = { uCo: { value: C(color) }, uRa: { value: C(raya) }, uPer: { value: 0.2 }, uCol: { value: 0 }, uTop: { value: 0 }, uDir: { value: 1 }, uLc: { value: 1 }, uNiv: { value: 0 }, uT: { value: 0 } };
  m.userData.def = { color, raya };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aH; attribute float aM; varying vec4 vH; varying float vM;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvH=aH; vM=aM;');
    // vH: x = metros, y = vuelta (0–1), z = cuánto llena, w = luz que llega · vM = mojada
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vH; varying float vM; uniform vec3 uCo,uRa; uniform float uPer,uCol,uTop,uDir,uLc,uNiv,uT;\n' + GL)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
        float mj, kCol=0., kSu; { float te=vH.y*6.28318, rr=uPer/6.28318; vec3 q=vec3(vH.x*9.,sin(te)*rr*62.,cos(te)*rr*62.); float a=qF(q), b=qF(q*4.7+3.), c=qN(vec3(vH.x*46.,vH.y*uPer*430.,2.)), d=qN(vec3(vH.x*1.7+7.,sin(te)*.5,cos(te)*.5)), e=qN(vec3(vH.x*7.,vH.y*uPer*900.,9.));
          float pv=length(vec2(dFdx(vH.y),dFdy(vH.y))); pv=pv>.4?.02:pv; float pxm=max(length(vec2(dFdx(vH.x),dFdy(vH.x))),uPer*pv), L=log2(max(pxm,1e-5)*4.1/.0034), k0=clamp(floor(L),0.,4.), fk=L<0.?0.:smoothstep(.15,.85,clamp(L-k0,0.,1.));
          float tr=mix(sarga(vH.xy,k0,uPer),sarga(vH.xy,min(k0+1.,4.),uPer),fk)*(.55+.9*b), av=smoothstep(-.4,1.1,L)*smoothstep(4.6,3.0,L);
          float te0=texture2D(map,vMapUv).r;
          // la raya, a lo largo de cada cara, algo comida por el roce; el borde sigue los hilos
          float ds=abs(fract(vH.y*2.)-.5)*.5*uPer, an=uPer*.036, ry=clamp((an-ds+.0006*(te0-.7))/max(pv*uPer,4e-4)+.5,0.,1.); ry*=1.-.75*smoothstep(.60,.78,b)*smoothstep(.40,.65,a);
          ry*=mix(1.,.14,smoothstep(.35,1.3,pxm/an));                               // de lejos (dron) manda el color: la raya no lo ensucia
          vec3 base=mix(uCo*mix(.80,1.12,a),uRa*mix(.60,.98,a)*mix(.80,1.,smoothstep(.3,.6,b)),ry);
          base*=mix(te0*te0*1.18,1.,.25)*(1.+.17*av*tr);
          // suciedad de asfalto, roces a lo largo y los cantos por donde se pliega (la costura), más gastados
          float cn=pow(abs(cos(te)),mix(14.,46.,vH.z)); float su=smoothstep(.46,.78,a)*.42+smoothstep(.58,.76,b)*.30+smoothstep(.70,.88,c)*.14+smoothstep(.45,.85,d)*.34; su=clamp(su*1.25+cn*(.16+.34*b)+.10+ry*.10,0.,.85);
          base*=1.+.16*smoothstep(.003,.012,pxm); float hc=1.-abs(cos(te)), pes=smoothstep(.0016,.0004,abs(hc*rr-.0009))*step(.35,fract(vH.x*190.)); base*=1.-.30*pes*smoothstep(.0022,.0008,pxm);
          base=mix(base,vec3(dot(base,vec3(.3,.5,.2)))*1.25,.03+.10*d); base=mix(base,vec3(.17,.155,.135)*(.65+.7*b),su*.62); float ro=smoothstep(.74,.92,e)*smoothstep(.42,.6,d); base=mix(base,base*1.35+vec3(.05),ro*.5);
          mj=clamp(vM*(1.25-.6*(1.-b)),0.,1.); base*=mix(1.,.52,mj); base*=mix(1.,vH.w,.5); kSu=su; diffuseColor.rgb=base;
          kCol=uCol*smoothstep(-.06,.06,(vH.x-uTop)*uDir); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.90,.66,vH.z),.34,mj); roughnessFactor=mix(roughnessFactor,.95,kSu*.5*(1.-mj));')
      // rayos X: el tejido se vuelve translúcido entre la barandilla y el racor del pie, y dentro se ve el agua
      .replace('#include <emissivemap_fragment>', `
        if(kCol>.001){ float u=(vH.x-uTop)*uDir, nf=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.), ce=smoothstep(.22,.66,nf), ag=smoothstep(uNiv-.012,uNiv+.012,u), pr=clamp(u/uLc,0.,1.);
          float on=qN(vec3(u*14.-uT*2.2,vH.y*9.,uT*.8)), bu=smoothstep(.80,.9,qN(vec3(u*60.+uT*9.,vH.y*26.,3.)));
          vec3 agua=mix(vec3(.015,.20,.80),vec3(.10,.55,1.15),smoothstep(.35,.8,on)*.7+.2*nf)*mix(.85,1.15,pr)+vec3(.35,.5,.6)*bu; vec3 hueco=vec3(.045,.06,.085);
          float men=smoothstep(.022,.006,abs(u-uNiv))*step(.01,uNiv); vec3 X=mix(hueco,agua,ag)+vec3(.7,.9,1.)*men;
          float k=kCol*mix(.10,.94,ce); diffuseColor.rgb*=1.-k; totalEmissiveRadiance+=X*k; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vH.w; reflectedLight.indirectSpecular*=vH.w*vH.w;');
  }; m.customProgramCacheKey = () => 'mangueras_piezas_1';
  m.userData.uniformes = () => U; return m;
}

// ------------------------------------------------------------------ LA MANGUERA
export class Manguera {
  constructor(THREE, R, o = {}) {
    const d = o.d ?? 45, NS = o.NS ?? 260, NR = o.NR ?? (d === 25 ? 14 : 18), r = RADIO(d), V = () => new THREE.Vector3();
    Object.assign(this, { THREE, d, r, NS, NR, hS: o.hS || (() => 0), muro: o.muro ?? null, dob: o.dobleces ?? 1, sem: o.semilla ?? d, L: 0, G: new THREE.Group() }); this.G.name = o.nombre || 'manguera' + d;
    // material propio (sus uniformes de diámetro y de columna son de cada manguera); el programa y las texturas se comparten
    this.mat = haz(THREE, o.mat ? o.mat.userData.def : { color: o.color ?? JUEGO.camion.color, raya: o.raya ?? JUEGO.camion.raya }); this.U = this.mat.userData.uniformes(); this.per = TAU * r; this.U.uPer.value = this.per;
    const nv = NS * (NR + 1), F3 = (n, k) => new Float32Array(n * k); this.pos = F3(nv, 3); this.nor = F3(nv, 3); this.uv = F3(nv, 2); this.aH = F3(nv, 4); this.aM = F3(nv, 1);
    const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(), at = (g, n, a, k) => { const q = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; };
    this.Q = [at(g, 'position', this.pos, 3), at(g, 'normal', this.nor, 3), at(g, 'uv', this.uv, 2), at(g, 'aH', this.aH, 4), at(g, 'aM', this.aM, 1)]; g.setIndex(idx);
    const malla = this.malla = new THREE.Mesh(g, this.mat); malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false; malla.name = this.G.name; this.G.add(malla);
    // sombras de contacto: una cinta oscura en el suelo y, si hay muro, otra en la pared
    const cinta = nom => { const p = F3(NS * 4, 3), c = F3(NS * 4, 4), hi = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; hi.push(a, a + 1, b, a + 1, b + 1, b); }
      const hg = new THREE.BufferGeometry(), q = [at(hg, 'position', p, 3), at(hg, 'color', c, 4)]; hg.setIndex(hi);
      const s = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x08090b, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })); s.frustumCulled = false; s.renderOrder = 3; s.name = nom; this.G.add(s); return { p, c, q, s }; };
    this.sS = cinta('sombra_suelo'); this.sM = this.muro == null ? null : cinta('sombra_muro');
    this.ini = { p: V(), d: V() }; this.fin = { p: V(), d: V() }; this.ND = 640; this.D = Array.from({ length: this.ND }, V); this.acc = new Float32Array(this.ND);
    this.C = Array.from({ length: NS }, V); this.T = Array.from({ length: NS }, V); this.B = Array.from({ length: NS }, V); this.s_ = new Float32Array(NS); this.f_ = new Float32Array(NS); for (const k of ['su_', 've_', 'vs_', 'ap_']) this[k] = new Float32Array(NS); for (const k of ['veD', 'gD', 'kD', 'roD']) this[k] = new Float32Array(this.ND); this.llano = !o.hS; this.v = Array.from({ length: 5 }, V); this.halo = null;
  }
  // e: { P(s, L) 0–1 (o un número; mejor, ola(F)), moj 0–1 o (s, L) → 0–1, visible (m), lado (hacia dónde cae el ancho donde la manguera sube en vertical; [1, 0, 0]), fuerza (de la ola, 1), t (vibración) }
  set(pts, e = {}) {
    const { THREE, NS, NR, r, hS, D, acc, ND, C, T, B, s_, f_, muro } = this, P = e.P ?? 0, Pf = typeof P === 'function' ? P : () => P, moj = e.moj ?? 0, Mf = typeof moj === 'function' ? moj : () => moj, vis = e.visible;
    // recorrido: los puntos [x, z] van a la altura del suelo (peso 1) y los [x, y, z], a la suya (peso 0). El suelo se envuelve: sube antes del canto de un bordillo y lo monta en curva
    const n = pts.length, sue = pts.map(q => (!q.isVector3 && q.length === 2 ? 1 : 0)), cur = new THREE.CatmullRomCurve3(pts.map(q => (q.isVector3 ? q.clone() : q.length === 2 ? new THREE.Vector3(q[0], 0, q[1]) : new THREE.Vector3(q[0], q[1], q[2]))), false, 'centripetal');
    const { veD, gD, kD, roD, su_, ve_, vs_, ap_ } = this, mide = () => { acc[0] = 0; for (let i = 1; i < ND; i++) acc[i] = acc[i - 1] + D[i].distanceTo(D[i - 1]); };
    for (let i = 0; i < ND; i++) { cur.getPoint(i / (ND - 1), D[i]); gD[i] = hS(D[i].x, D[i].z); } mide();
    for (let i = 0; i < ND; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(ND - 1, i + 1); veD[i] = sm(0.35, 0.85, Math.abs(D[i1].y - D[i0].y) / Math.max(1e-6, acc[i1] - acc[i0])); }
    const VE = envuelve(acc, veD, ND, 0.45), G = this.llano ? gD : envuelve(acc, gD, ND, 2.5 * r + 0.09);
    if (!this.llano) { for (let i = 0; i < ND; i++) { const u = i / (ND - 1) * (n - 1), k = Math.min(n - 2, Math.floor(u)); D[i].y += mx(sue[k], sue[k + 1], u - k) * G[i]; } mide(); }
    const L = this.L = acc[ND - 1], Lv = vis == null ? L : cl(vis, 0.02, L), sem = this.sem; this.G.visible = vis == null || vis > 0.02;
    // los anillos se aprietan donde el recorrido se curva (la barandilla, el codo del pie, un bordillo) y se abren en lo recto
    const [w1, up, a_, b_, c_] = this.v; kD[0] = kD[ND - 1] = 0; for (let i = 1; i < ND - 1; i++) { a_.subVectors(D[i], D[i - 1]); b_.subVectors(D[i + 1], D[i]); const l = (a_.length() + b_.length()) / 2; kD[i] = l < 1e-6 ? 0 : a_.angleTo(b_) / l; }
    const K = envuelve(acc, kD, ND, 0.05), K2 = envuelve(acc, kD, ND, 0.26), ro0 = NS / L; roD[0] = 0; let ra = 0; for (let i = 0; i < ND; i++) { const k = Math.min(1 / 0.0055, Math.max(ro0, 14 * Math.pow(K[i], 0.72))); if (i) roD[i] = roD[i - 1] + (k + ra) / 2 * (acc[i] - acc[i - 1]); ra = k; }
    let q = 0; while (q < ND - 2 && acc[q + 1] < Lv) q++; const roT = mx(roD[q], roD[q + 1], cl((Lv - acc[q]) / Math.max(1e-6, acc[q + 1] - acc[q]))); q = 0;
    for (let i = 0; i < NS; i++) { const x = roT * i / (NS - 1); while (q < ND - 2 && roD[q + 1] < x) q++; const k = cl((x - roD[q]) / Math.max(1e-6, roD[q + 1] - roD[q])), s = s_[i] = mx(acc[q], acc[q + 1], k); C[i].copy(D[q]).lerp(D[q + 1], k); su_[i] = mx(G[q], G[q + 1], k); ve_[i] = mx(veD[q], veD[q + 1], k); vs_[i] = mx(VE[q], VE[q + 1], k); ap_[i] = 1 - sm(5, 24, mx(K2[q], K2[q + 1], k)); f_[i] = cl(Pf(s, L)); }
    const tang = () => { for (let i = 0; i < NS; i++) T[i].copy(C[Math.min(NS - 1, i + 1)]).sub(C[Math.max(0, i - 1)]).normalize(); };
    // el marco sale SOLO del recorrido (nunca de la ola): el ancho, horizontal; en la vertical, siempre hacia «lado»
    const lz = a_.set(...(e.lado || [1, 0, 0])).normalize(); tang();
    for (let i = 0; i < NS; i++) {
      const t = T[i], h = Math.hypot(t.x, t.z), k = sm(0.18, 0.6, h); w1.copy(i ? B[i - 1] : lz); const kv = i ? ve_[i] : 1; w1.multiplyScalar(1 - kv).addScaledVector(lz, kv * (i && B[i - 1].dot(lz) < 0 ? -1 : 1));
      w1.addScaledVector(t, -w1.dot(t)); if (w1.lengthSq() < 1e-4) w1.set(-t.z, 0, t.x); w1.normalize(); b_.set(-t.z, 0, t.x); if (h > 1e-4) b_.multiplyScalar(1 / h); if (b_.dot(w1) < 0) b_.negate(); if (!i && h > 0.6) w1.copy(b_); B[i].copy(w1).multiplyScalar(1 - k).addScaledVector(b_, k).normalize();
    }
    // por dónde pasa por encima de la barandilla (ahí está sujeta) y qué lado queda dentro de la casa (ahí no hay pared que la pare)
    let iT = 0, dentro = 0; if (muro != null) { for (let i = 1; i < NS; i++) if (C[i].y > C[iT].y) iT = i; if (C[0].z < muro) dentro = -1; else if (C[NS - 1].z < muro && vis == null) dentro = 1; } const sT = s_[iT], suj = muro != null && iT > 0 && iT < NS - 1;
    // el frente de la ola: lo da ola(F) o se busca donde P cambia más deprisa
    let F = P.F, dir = P.dir ?? 1, fz = e.fuerza ?? 1; if (F == null) { let m = 0, k = -1; for (let i = 1; i < NS; i++) { const g = Math.abs(f_[i] - f_[i - 1]) / Math.max(1e-6, s_[i] - s_[i - 1]); if (g > m) { m = g; k = i; } } if (k < 0) fz = 0; else { dir = f_[k - 1] > f_[k] ? 1 : -1; let sa = 0, st = 0; for (let i = 1; i < NS; i++) { const g = Math.abs(f_[i] - f_[i - 1]); sa += g * (s_[i] + s_[i - 1]) / 2; st += g; } F = sa / st; fz *= sm(0.4, 1.6, m); } }
    const lj = cl(e.lejos ?? 0), wl = 1 + 1.1 * lj, A = mx(0.065 + 1.8 * r, 0.30, lj) * fz, H = mx(0.045 + 2.0 * r, 0.21, lj) * fz, tt = e.t ?? 0; this.frente = fz ? F : null;
    for (let i = 0; i < NS; i++) {
      const s = s_[i], f = f_[i], c = C[i], ve = ve_[i], ent = sm(0.05, 0.75, s) * sm(0.05, 0.75, Lv - s) * (suj ? sm(0.05, 0.65, Math.abs(s - sT)) : 1), dl = fz ? dir * (F - s) / wl : 99, sd = B[i];                        // dl > 0: por ahí ya ha pasado el agua
      // vacía serpentea; llena se tensa. Colgada, solo unas ondas largas
      const va = 0.045 * Math.sin(s * 2.1 + sem) * (0.6 + 0.6 * rui(s * 0.45, sem)) + 0.016 * rui(s * 3.1, sem + 3), ll = 0.012 * Math.sin(s * 0.9 + sem), vc = (0.024 * Math.sin(s * 1.25 + sem) + 0.013 * rui(s * 2.3, sem + 5)) * (1 + 1.6 * lj);
      let lat = mx(mx(va, vc, ve), ll * (1 - ve), f), sub = (1 - f) * (1 - ve) * (0.020 * Math.pow(Math.max(0, rui(s * 1.9, sem + 9)), 1.5) + 0.004 * Math.max(0, rui(s * 9, sem + 2)));
      let fue = (1 - f) * ve * (0.016 + 0.020 * rui(s * 1.3, sem + 11));
      if (fz && dl > -1.6) { lat += (1 - 0.15 * ve) * A * (Math.sin(dl * 5.2 - 0.5 + F * 1.3 + tt * 3) * gau(dl - 0.22, 0.52) + (dl > 0 ? 0.42 * Math.sin(dl * 4.1 + F * 2.1) * sm(0, 0.7, dl) * Math.exp(-dl / 0.9) : 0)); sub += (1 - vs_[i]) * H * (gau(dl + 0.02, 0.24) + 0.30 * gau(dl - 0.78, 0.22)); fue += ve * sm(0.1, 1.1, c.y - su_[i]) * H * 1.2 * gau(dl - 0.12 * lj, 0.3); }
      c.addScaledVector(sd, ent * lat); c.y += ent * sub; if (muro != null && ve > 0) c.z += ent * fue;
    }
    tang();
    for (let i = 0; i < NS; i++) {                                             // el mismo ancho del recorrido, puesto perpendicular a la nueva dirección: así la cinta no gira al pasar la ola
      const t = T[i], h = Math.hypot(t.x, t.z), k = (1 - ve_[i]) * sm(0.18, 0.6, h); w1.copy(B[i]).addScaledVector(t, -B[i].dot(t)).normalize(); b_.set(-t.z, 0, t.x).multiplyScalar(1 / Math.max(1e-4, h)); if (b_.dot(B[i]) < 0) b_.negate(); B[i].copy(w1).multiplyScalar(1 - k).addScaledVector(b_, k).normalize();
    }
    // la sección: superelipse de perímetro casi constante, cinta ↔ tubo; la cinta da alguna media vuelta de canto (una a cada lado, sin acumular)
    const { pos, nor, uv, aH, aM, sS, sM } = this, R1 = NR + 1, bf = 0.0024 + 0.034 * r, e0 = 1.3 * r, e1 = 7.5 * r, sep = 0.0022, nuv = Math.max(1, Math.round(this.per / 0.064));
    const arc = this.arc || (this.arc = new Float32Array(R1)), giros = [], z0 = rnd(sem * 5.3 + 2) < 0.5 ? 1 : 0, nG = rnd(sem * 2.9 + 8) < 0.3 ? 1 : 99; if (this.dob) for (let m = 0, sk = 0.8 + 2.7 * rnd(sem * 3.7 + 1); sk < L - 1.1 && m < nG; m++) { giros.push([sk, 0.15 + 0.25 * rnd(m * 4.1 + sem * 1.9 + 6)]); sk += 2.6 + 2.4 * rnd(m * 7.3 + sem * 2.3 + 4); }
    for (let i = 0; i < NS; i++) {
      const s = s_[i], f = f_[i], c = C[i], tg = T[i], sd = B[i], ve = ve_[i], ap = ap_[i], dl = fz ? dir * (F - s) / wl : 99, cu = Math.max(sm(e1, e0, s), sm(e1, e0, Lv - s)), hin = f * (1 + (fz ? mx(0.34, 0.62, lj) * ap * Math.min(1.2, fz) * gau(dl - 0.30, 0.20) : 0));
      let b = mx(bf, r, hin), a = Math.max(b, Math.sqrt(Math.max(0, 2.4 * r * r - 1.4 * b * b))); const n = mx(mx(3.3, 2, sm(0, 0.75, f)), 2, cu), ex = 2 / n; a = mx(a, r, cu); b = mx(b, r, cu);
      const pl = (1 - f) * (1 - cu); const pa = pl * mx(0.15, 1, ap); let vu = ap * (0.09 * rui(s * 1.6, sem + 21) + ve * (0.42 * Math.sin(s * 0.8 + sem) + 0.20 * rui(s * 1.9, sem + 4))); giros.forEach(([sk, an], m) => { vu += this.dob * ((m + z0) % 2 ? -1 : 1) * Math.PI * sm(sk - an, sk + an, s); });
      vu *= pl; const cf = Math.cos(vu), sf = Math.sin(vu); up.crossVectors(sd, tg).normalize();
      const ey = Math.abs(sd.y) * a + Math.hypot(a * sf, b * cf), g0 = hS(c.x, c.z), pared = muro != null && (!dentro || dentro * (i - iT) < 0); c.y = Math.max(c.y, su_[i] + ey * (1 - ve) + sep); let zm = -1e9;
      if (pared) { const ez = Math.hypot(a * sf, b * cf) * ve + b * (1 - ve); c.z = Math.max(c.z, muro + ez + 0.003); zm = muro + sep; }
      const gi = f * 0.03 * Math.sin(s * 0.7 + sem), w = Mf(s, L), am = 0.0011 + 0.03 * r;
      let la = 0, xa = 0, ya = 0; for (let j = 0; j <= NR; j++) {
        const th = (j % NR) / NR * TAU, co = Math.cos(th), si = Math.sin(th), ac = Math.abs(co), px = a * Math.sign(co) * Math.pow(ac, ex), py = b * Math.sign(si) * Math.pow(Math.abs(si), ex) * (1 + pa * (-0.30 + 0.95 * sm(0.55, 0.95, ac))) + pa * (am * rui(s * 13 + co * 1.7, sem + 31) * (1 - ac * 0.4) + 0.10 * r * rui(s * 3.3, sem + 41) * co * ac), X = px * cf - py * sf, Y = px * sf + py * cf, o = i * R1 + j; if (j) la += Math.hypot(px - xa, py - ya); xa = px; ya = py; arc[j] = la;
        const y = Math.max(c.y + sd.y * X + up.y * Y, g0 + sep), z = Math.max(c.z + sd.z * X + up.z * Y, zm);
        pos[o * 3] = c.x + sd.x * X + up.x * Y; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z; uv[o * 2] = s / 0.064;
        const oy = up.y * Y + sd.y * X, luzS = mx(0.32, 1, sm(-0.004, 0.05, y - g0 + 0.6 * Math.max(0, oy))), luzM = zm > -1e8 ? mx(0.45, 1, sm(0, 0.045, z - muro + 0.5 * Math.max(0, z - c.z))) : 1; aH[o * 4] = s; aH[o * 4 + 2] = f; aH[o * 4 + 3] = luzS * luzM; aM[o] = w;
      }
      for (let j = 0; j <= NR; j++) { const o = i * R1 + j, v = arc[j] / la + gi; aH[o * 4 + 1] = v; uv[o * 2 + 1] = v * nuv; }
      const alt = c.y - g0 - b, an = Math.hypot(a * cf, b * sf), ks = (1 - sm(0.0, 0.09, alt)) * (1 - ve); let hx = -tg.z, hz = tg.x; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      for (let m = 0; m < 4; m++) { const sg = m < 2 ? -1 : 1, den = m === 1 || m === 2, w2 = den ? an * 0.94 : an + 0.012 + 0.55 * b, k = (den ? 0.35 : 1) * (0.003 + 0.22 * b), o = i * 4 + m, X = c.x + hx * w2 * sg + 0.62 * k, Z = c.z + hz * w2 * sg - 0.78 * k; sS.p[o * 3] = X; sS.p[o * 3 + 2] = Z; sS.p[o * 3 + 1] = hS(X, Z) + 0.0016; sS.c[o * 4 + 3] = den ? 0.66 * ks : 0; }
      if (sM) { const dz = c.z - muro, km = pared ? ve * (1 - sm(0.03, 0.20, dz)) : 0; for (let m = 0; m < 4; m++) { const sg = m < 2 ? -1 : 1, den = m === 1 || m === 2, w2 = den ? an * 0.9 : an + 0.010 + 0.6 * b + 0.25 * dz, o = i * 4 + m; sM.p[o * 3] = c.x + w2 * sg + dz * 0.30; sM.p[o * 3 + 1] = c.y - dz * 0.25; sM.p[o * 3 + 2] = muro + 0.0016; sM.c[o * 4 + 3] = den ? 0.50 * km : 0; } }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j <= NR; j++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(NS - 1, i + 1), j0 = j === 0 ? NR - 1 : j - 1, j1 = j === NR ? 1 : j + 1, p = (i1 * R1 + j) * 3, m = (i0 * R1 + j) * 3, u = (i * R1 + j1) * 3, v = (i * R1 + j0) * 3, o = (i * R1 + j) * 3;
      a_.set(pos[p] - pos[m], pos[p + 1] - pos[m + 1], pos[p + 2] - pos[m + 2]); b_.set(pos[u] - pos[v], pos[u + 1] - pos[v + 1], pos[u + 2] - pos[v + 2]); c_.crossVectors(a_, b_); const l = c_.length(); if (l < 1e-12) c_.set(0, 1, 0); else c_.multiplyScalar(1 / l); nor[o] = c_.x; nor[o + 1] = c_.y; nor[o + 2] = c_.z;
    }
    for (const x of this.Q) x.needsUpdate = true; for (const x of sS.q) x.needsUpdate = true; if (sM) for (const x of sM.q) x.needsUpdate = true;
    this.ini.p.copy(C[0]); this.ini.d.copy(T[0]).negate(); this.fin.p.copy(C[NS - 1]); this.fin.d.copy(T[NS - 1]); this.U.uCol.value = 0; if (this.halo) this.halo.visible = false; return this;
  }
  _en(A, s) { const S = this.s_; let i = 0, b = this.NS - 1; while (b - i > 1) { const m = (i + b) >> 1; if (S[m] <= s) i = m; else b = m; } return A[i].clone().lerp(A[b], cl((s - S[i]) / Math.max(1e-6, S[b] - S[i]))); }
  punto(s) { return this._en(this.C, s); }                       // el eje ya apoyado y con sus ondas, a s metros del principio
  dir(s) { return this._en(this.T, s).normalize(); }
  // LA COLUMNA DE AGUA (después de set): k 0 → 1: el tejido se vuelve translúcido (0–0,25), el agua sube hasta arriba (0,1–0,7) y las flechas bajan apretando hacia el racor del pie (desde 0,55)
  columna(k, t = 0, o = {}) {
    const { THREE, NS, C, T, s_, U } = this; if (k <= 0.001) { U.uCol.value = 0; if (this.halo) this.halo.visible = false; return this; }
    let iT = 0; for (let i = 1; i < NS; i++) if (C[i].y > C[iT].y) iT = i; const sT = s_[iT], dir = sT < s_[NS - 1] / 2 ? 1 : -1, Lc = dir > 0 ? s_[NS - 1] - sT : sT, niv = Lc * (1 - sm(0.10, 0.70, k)) - 0.03, ent = sm(0, 0.25, k);
    U.uCol.value = ent; U.uTop.value = sT; U.uDir.value = dir; U.uLc.value = Lc; U.uNiv.value = niv; U.uT.value = t;
    if (!this.halo) {
      const g = new THREE.BufferGeometry(), at = (n, m) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(NS * 2 * m), m).setUsage(THREE.DynamicDrawUsage)), ix = []; at('position', 3); at('aT', 3); at('aU', 2); for (let i = 0; i < NS - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
      this.UH = { uK: { value: 0 }, uF: { value: 0 }, uLc: { value: 1 }, uNiv: { value: 0 }, uFase: { value: 0 }, uA: { value: 0.055 }, uR: { value: this.r } };
      const m = new THREE.ShaderMaterial({ uniforms: this.UH, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        vertexShader: `attribute vec3 aT; attribute vec2 aU; varying vec2 vU; varying float vA; uniform float uA,uLc,uR; void main(){ vec4 c=modelViewMatrix*vec4(position,1.); vec3 tv=normalize((modelViewMatrix*vec4(aT,0.)).xyz), ld=cross(tv,normalize(-c.xyz)); float l=length(ld); ld/=max(l,.05); float a=mix(uR*1.05,uA*(1.+.35*smoothstep(uLc-1.6,uLc,aU.x)),smoothstep(.10,.50,aU.x)); vU=aU; vA=a; c.xyz+=ld*aU.y*a; vec4 p=projectionMatrix*c; vec4 q=projectionMatrix*vec4(c.xyz*(1.-.07/length(c.xyz)),1.); p.z=q.z/q.w*p.w; gl_Position=p; }`,
        fragmentShader: `varying vec2 vU; varying float vA; uniform float uK,uF,uLc,uNiv,uFase,uR;
        void main(){ float u=vU.x, x=abs(vU.y)*vA; if(u<.08) discard; float px=max(fwidth(vU.y)*vA,1e-5), pr=clamp(u/uLc,0.,1.), ag=smoothstep(uNiv-.01,uNiv+.01,u);
          float fin=smoothstep(.08,.28,u), bd=vA*.80, den=clamp((bd-x)/px+.5,0.,1.), bor=clamp((x-(bd-max(.0045,1.3*px)))/px+.5,0.,1.)*den, fu=smoothstep(vA,bd,x)*(1.-den);
          // la funda: azul, más densa hacia el pie (más metros de agua encima, más presión); por fuera, un borde que se deshace
          vec3 co=mix(vec3(.02,.26,.86),vec3(.0,.13,.66),pr); float al=ag*(den*mix(.26,.46,pr)+fu*.22); al*=mix(1.,.0,smoothstep(uR*1.25,uR*1.02,x)); co=mix(co,vec3(.02,.16,.62),smoothstep(uR,bd,x)*.6); co=mix(co,vec3(.40,.78,1.),bor*.8); al=max(al,bor*ag*.80); al=max(al,den*(1.-ag)*.10); al=max(al,bor*(1.-ag)*.35);
          float men=smoothstep(.030,.010,abs(u-uNiv))*den*step(.0,uNiv); co=mix(co,vec3(.85,.96,1.),men); al=max(al,men*.95);
          // las flechas: puntas que bajan y se apelotonan contra el racor
          float dq=2.1+2.55*pr*pr, q=u*2.1+u*u*u/(uLc*uLc)*.85-uFase, g=(fract(q+x*.95*dq)-.5)/dq, gr=mix(.030,.044,pr), fl=clamp((gr-abs(g))/px+.5,0.,1.)*clamp((bd*.80-x)/px+.5,0.,1.)*step(uNiv,u)*uF; co=mix(co,vec3(1.),fl); al=max(al,fl*mix(.86,1.,pr));
          al*=uK*fin; if(al<.004) discard; gl_FragColor=vec4(co,al);
          #include <colorspace_fragment>
        }` });
      this.halo = new THREE.Mesh(g, m); this.halo.frustumCulled = false; this.halo.renderOrder = 6; this.halo.name = 'columna_agua'; this.G.add(this.halo);
    }
    const g = this.halo.geometry.attributes, p = g.position.array, a = g.aT.array, u = g.aU.array; for (let i = 0; i < NS; i++) for (let m = 0; m < 2; m++) { const q = i * 2 + m; p[q * 3] = C[i].x; p[q * 3 + 1] = C[i].y; p[q * 3 + 2] = C[i].z; a[q * 3] = T[i].x * dir; a[q * 3 + 1] = T[i].y * dir; a[q * 3 + 2] = T[i].z * dir; u[q * 2] = (s_[i] - sT) * dir; u[q * 2 + 1] = m ? 1 : -1; }
    g.position.needsUpdate = g.aT.needsUpdate = g.aU.needsUpdate = true; const H = this.UH; H.uK.value = ent; H.uF.value = sm(0.55, 0.75, k); H.uLc.value = Lc; H.uNiv.value = niv; H.uFase.value = (t * (o.ritmo ?? 2.6)) % 1; H.uA.value = o.ancho ?? 0.055; this.halo.visible = true; return this;
  }
}
