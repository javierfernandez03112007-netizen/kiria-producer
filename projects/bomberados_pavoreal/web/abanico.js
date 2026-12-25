// LA COLA DE AGUA del pavo real (formador de cortina): el agua choca con la placa, en el origen, y sale en abanico VERTICAL de 180º en z = 0.
// Todo en la tarjeta gráfica y función pura de t: cada gota y cada velo saben a qué hora nacieron (S.reloj − edad) y con qué presión y apertura
// (S.historia, en una textura de 1 × 128). Vuelo con rozamiento lineal: sale a 23–28 m/s, se frena, se dobla y llueve.
//   const A = await makeAbanico(THREE, R, { scene, E, renderer, S, T, cam, M });   A.set(t, cam)  en cada fotograma, con la cámara ya puesta
//   A.punto(ang, r) → Vector3 (ang 0 = derecha, π = izquierda; r 0–1, del aparato al borde) · A.borde(u) → contorno de suelo a suelo (u 0 = izquierda, 1 = derecha)
// Orden de pintado: suelo mojado 3 · lámina de detrás (deforma lo que se ve a través) 26 · lámina de delante 27 · gotas 28 · neblina y salpicaduras 29.
import { COLA, VIENTO } from './sitios.js';

const NH = 128, EH = 3, NP = 27, TAU = 0.42, G9 = 9.8, Y0 = 0.075;                  // muestras y edad máxima de la historia; hilos de la placa; freno de las láminas; altura de la boca
const az = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const v0 = th => 23.2 + 5.0 * Math.pow(Math.max(0, Math.sin(th)), 1.2);             // velocidad de salida según el ángulo (la misma cuenta que en GLSL)

// ruido que se repite sin costuras: u = ángulo, v = hora de nacer. R hilos finos · G nubes · B gotas · A pendiente de G (para dar volumen con el sol)
function texturaHilos(THREE) {
  const N = 512, d = new Uint8Array(N * N * 4), pn = (px, py, s) => { const T = new Float32Array(px * py); for (let i = 0; i < T.length; i++) T[i] = az(i, s); return (u, v) => { const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = i % px, b = (i + 1) % px, c = (j % py) * px, e = ((j + 1) % py) * px; return (T[c + a] * (1 - f) + T[c + b] * f) * (1 - g) + (T[e + a] * (1 - f) + T[e + b] * f) * g; }; };
  const capa = L => { const F = L.map(([w, px, py], i) => [w, pn(px, py, i * 3.7 + px * 0.013 + w)]), o = new Float32Array(N * N); let a = 9, b = -9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [w, f] of F) s += w * f(x / N, y / N); o[y * N + x] = s; if (s < a) a = s; if (s > b) b = s; } for (let i = 0; i < o.length; i++) o[i] = (o[i] - a) / (b - a); return o; };
  const H = capa([[0.5, 48, 3], [0.36, 110, 6], [0.24, 230, 13]]), C = capa([[0.5, 18, 4], [0.3, 37, 11], [0.17, 80, 27], [0.09, 160, 61]]), D = new Float32Array(N * N), st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < 5600; i++) {                                 // rayitas de 1/90–1/60 s: a lo largo de v (la hora de nacer), finas en u
    const x = az(i, 21) * N, y = az(i, 22) * N, w = 0.75 + 0.9 * az(i, 23) ** 2, l = 4 + 5.5 * az(i, 24), k = 0.35 + 0.65 * az(i, 25);
    for (let j = Math.floor(y - l); j <= y + l; j++) for (let m = Math.floor(x - w - 1); m <= x + w + 1; m++) { const q = k * Math.max(0, 1 - ((m - x) / (w + 0.4)) ** 2) * Math.max(0, 1 - ((j - y) / l) ** 4), n = ((j + N) % N) * N + (m + N) % N; if (q > D[n]) D[n] = q; }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, p = C[y * N + (x + 3) % N] - C[y * N + (x + N - 3) % N]; d[i * 4] = 255 * st(0.2, 0.82, H[i]); d[i * 4 + 1] = 255 * st(0.15, 0.85, C[i]); d[i * 4 + 2] = 255 * D[i]; d[i * 4 + 3] = 255 * Math.min(1, Math.max(0, 0.5 + p * 1.8)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true; return t;
}

// ruido del suelo mojado (isótropo, sin costuras): R manchas grandes · G medianas · B y A pendiente de las ondas en x y z
function texturaSuelo(THREE) {
  const N = 256, d = new Uint8Array(N * N * 4), pn = (p, s) => { const T = new Float32Array(p * p); for (let i = 0; i < T.length; i++) T[i] = az(i, s); return (u, v) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = i % p, b = (i + 1) % p, c = (j % p) * p, e = ((j + 1) % p) * p; return (T[c + a] * (1 - f) + T[c + b] * f) * (1 - g) + (T[e + a] * (1 - f) + T[e + b] * f) * g; }; };
  const capa = (L, q) => { const F = L.map(([w, p], i) => [w, pn(p, q + i * 2.3)]), o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [w, f] of F) o[y * N + x] += w * f(x / N, y / N); return o; };
  const A = capa([[0.5, 5], [0.27, 11], [0.15, 23], [0.08, 47]], 61), B = capa([[0.55, 17], [0.3, 37], [0.15, 71]], 67), C = capa([[0.6, 14], [0.4, 31]], 71), c = x => 255 * Math.min(1, Math.max(0, x));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; d[i * 4] = c((A[i] - 0.5) * 1.7 + 0.5); d[i * 4 + 1] = c((B[i] - 0.5) * 1.5 + 0.5); d[i * 4 + 2] = c(0.5 + 3.2 * (C[y * N + (x + 1) % N] - C[y * N + (x + N - 1) % N])); d[i * 4 + 3] = c(0.5 + 3.2 * (C[((y + 1) % N) * N + x] - C[((y + N - 1) % N) * N + x])); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- GLSL común
const COMUN = `
uniform sampler2D uH; uniform vec3 uO, uW; uniform float uR, uEx;
vec2 hist(float a){ float x=clamp(a/${EH.toFixed(1)},0.,1.)*${(NH - 1).toFixed(1)}; int i=int(x); vec2 p=texelFetch(uH,ivec2(i,0),0).rg, q=texelFetch(uH,ivec2(min(i+1,${NH - 1}),0),0).rg; return mix(p,q,x-float(i)); }
float sale(float th){ return 23.2+5.0*pow(max(sin(th),0.),1.2); }
vec3 vuelo(float th,float a,float x0,float tau,float ze){ float e=1.-exp(-a/tau), gt=9.8*tau; return uO+vec3(x0*cos(th)*e+uW.x*(a-tau*e), (x0*sin(th)+gt*tau)*e-gt*a, x0*ze*e+uW.z*(a-tau*e)); }
vec3 veloc(float th,float a,float x0,float tau,float ze){ float q=exp(-a/tau)/tau, e=1.-q*tau, gt=9.8*tau; return vec3(x0*cos(th)*q+uW.x*e, (x0*sin(th)+gt*tau)*q-gt, x0*ze*q+uW.z*e); }
float tarda(float th){ return .035*(1.+sin(th*17.+1.)*sin(th*43.)); }
float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float penacho(float j,float b){ return .985+.085*sin(b*4.1+j*2.4)*sin(b*1.7+j*5.1)+.07*(h1(j)-.5); }
float fuerza(float k){ return pow(max(k,1e-4),uEx); }
// al abrirse, unos hilos van por delante de otros: el frente sale desgarrado
float abertura(float ab,float j){ return clamp(ab+ab*(1.-min(ab,1.))*(h1(j+9.)-.5)*1.5,0.,1.03); }
vec4 h4(vec2 p){ vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
`;
// los ojos de pluma: luz dentro del agua. tinte(p, n) → rgb y cuánto manda (0–1). n: 0–1, los hilos de agua (rompen los anillos en barbas)
const OJOS = `
uniform vec4 uOj[3]; uniform vec4 uPl[25]; uniform vec2 uPk; uniform float uHayO;
float azo(float n){ return fract(sin(n*91.7+1.3)*43758.5453); }
float barba(float x,float l){ float i=floor(x), f=x-i; return mix(azo(i+l),azo(i+1.+l),smoothstep(.15,.85,f)); }
vec4 ocelo(vec2 q,float n){
  float ba=barba(atan(q.x,q.y+1.35)*34.+200.,0.), d=length(q)+(ba-.5)*.17+(n-.5)*.20;
  float p=length(q*vec2(1.,1.12)-vec2(0.,.03))+(n-.5)*.10+(ba-.5)*.05+.30*exp(-q.x*q.x/.010)*smoothstep(.05,-.30,q.y);
  vec3 c=vec3(.26,.62,.33); c=mix(c,vec3(.80,.74,.34),smoothstep(1.22,1.06,d)); c=mix(c,vec3(.60,.31,.10),smoothstep(1.02,.90,d)); c=mix(c,vec3(.82,.52,.19),smoothstep(.86,.72,d)*(.5+.5*ba));
  c=mix(c,vec3(.02,.52,.62),smoothstep(.70,.61,d)); c=mix(c,vec3(.12,.84,.83),smoothstep(.58,.44,d)*(.55+.45*ba)); c=mix(c,vec3(.06,.06,.36),smoothstep(.38,.31,p)); c=mix(c,vec3(.20,.16,.70),smoothstep(.22,.0,distance(q,vec2(-.09,.11)))*.7);
  return vec4(c*(.86+.28*ba),smoothstep(1.50,1.02,d+(ba-.5)*.25));
}
// una pluma del tubo a su ojo: raquis claro y barbas verdes y doradas en espiga; s = distancia al raquis (m, con signo), l = a lo largo (m), L = largo
vec4 pluma(float s,float l,float L,float w0,float n){
  float u=l/L, x=abs(s), ba=barba((l*1.2-x*1.5)*17.,step(0.,s)*31.), w=w0*(.14+1.05*smoothstep(0.,.95,u))*(.75+.5*ba), m=smoothstep(w,w*.45,x)*smoothstep(.02,.12,u)*smoothstep(1.10,.98,u);
  vec3 c=mix(vec3(.03,.46,.30),vec3(.84,.65,.17),clamp(ba*.8+.5*(n-.3),0.,1.)); c=mix(c,vec3(.04,.58,.70),smoothstep(.42,.08,u)*.75);
  float ra=smoothstep(.034+.014*(1.-u),.0,x); c=mix(c,vec3(.98,.95,.78),ra*.85); return vec4(c*(.74+.45*ba),m*(.34+.50*n+.16*ba)+ra*.4*smoothstep(1.02,.9,u));
}
vec4 tinte(vec2 p,float n){
  vec4 o=vec4(0.); if(uHayO<.5) return o; p-=uO.xy;
  if(uPk.x>.001){
    float an=atan(p.y,p.x)/3.14159265*13., l=length(p/vec2(${COLA.r.toFixed(2)},${COLA.h.toFixed(2)}));
    int i=int(clamp(floor(an),0.,12.)), j=13+int(clamp(floor(an-.5),0.,11.));
    for(int m=0;m<2;m++){ vec4 e=m==0?uPl[j]:uPl[i]; if(e.w<.004) continue; vec2 c=e.xy, u=normalize(c), q=p-c; float s=dot(q,vec2(u.y,-u.x)), y=dot(q,u), L=length(c);
      vec4 f=pluma(s,y+L,L,e.z*.80,n); o.rgb=mix(o.rgb,f.rgb,f.a*e.w); o.a=max(o.a,f.a*e.w*.85);
      vec4 g=ocelo(vec2(s/(e.z*.78),y/e.z),n); g.a*=e.w; o.rgb=mix(o.rgb,g.rgb,g.a); o.a=max(o.a,g.a); }
  }
  for(int m=0;m<3;m++){ vec4 e=uOj[m]; if(e.w<.004) continue; vec2 c=e.xy, u=normalize(c), q=p-c; float s=dot(q,vec2(u.y,-u.x)), y=dot(q,u), L=length(c);
    vec4 f=pluma(s,y+L,L,e.z*.85,n); f.a*=e.w; o.rgb=mix(o.rgb,f.rgb,f.a); o.a=max(o.a,f.a*.9);
    vec4 g=ocelo(vec2(s/(e.z*.78),y/e.z),n); g.a*=e.w; o.rgb=mix(o.rgb,g.rgb,g.a); o.a=max(o.a,g.a); }
  return o;
}
`;

export async function makeAbanico(THREE, R, { scene, E, renderer, S, T, cam, M }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'abanico'; scene.add(G);
  const hd = new Float32Array(NH * 4), hist = new THREE.DataTexture(hd, NH, 1, THREE.RGBAFormat, THREE.FloatType); hist.minFilter = hist.magFilter = THREE.NearestFilter; hist.needsUpdate = true;
  const hilos = texturaHilos(THREE), fondo = { tx: new THREE.FramebufferTexture(4, 4) }, sol = E.dir ? E.dir.clone().normalize() : V(-0.41, 0.74, 0.52).normalize();
  const U = { uH: { value: hist }, uN: { value: hilos }, uB: { value: fondo.tx }, uRes: { value: new THREE.Vector2(1, 1) }, uO: { value: V(0, Y0, 0.012) }, uW: { value: V(...VIENTO) }, uR: { value: 0 }, uF: { value: 1 }, uPx: { value: 0.001 }, uEx: { value: 0.5 }, uK: { value: 1 }, uS: { value: texturaSuelo(THREE) }, uM: { value: 0 }, uT1: { value: -1 },
    uAS: { value: sol.clone().negate() }, uOj: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uPl: { value: Array.from({ length: 25 }, () => new THREE.Vector4()) }, uPk: { value: new THREE.Vector2() }, uHayO: { value: 0 } };
  const mat = (vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...(o.mas || {}) });
  const malla = (ge, m, orden) => { const x = new THREE.Mesh(ge, m); x.frustumCulled = false; x.renderOrder = orden; G.add(x); return x; };

  // ---------------------------------------------------------------- la lámina: hilos que salen de la placa y se rasgan. Malla (ángulo × edad) que vuela como las gotas
  const rejilla = (N, K, ex, x0 = 0, x1 = 1) => { const p = [], id = []; for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) p.push(x0 + (x1 - x0) * i / N, Math.pow(k / K, ex), 0); for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; id.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(id); return ge; };
  const AM = 0.95, CABEZA = `precision highp float; uniform vec3 uO, uAS; uniform sampler2D uN, uB; uniform vec2 uRes; uniform float uR, uF; varying vec3 vP; varying vec4 vQ;
    float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
    ${OJOS}
    // arcoíris de verdad: donde la vista y la dirección contraria al sol forman 40,4–42,6°
    vec3 iris(vec3 p){ float q=(.7615-dot(normalize(p-cameraPosition),uAS))/.0254; return q<-.2||q>1.2?vec3(0.):clamp(vec3(1.-abs(q-.86)*3.4,1.-abs(q-.52)*3.4,1.-abs(q-.18)*3.4),0.,1.); }`;
  const lam1 = malla(rejilla(NP * 8, 34, 1.25, -0.012, 1.012), mat(`${COMUN} uniform float uT1; varying vec3 vP; varying vec4 vQ; varying float vS;
    vec3 sitio(float th0,float s,float a,out float k){ float b=uR-a, j=floor(s), f=fract(s)-.5; vec2 H=hist(a+tarda(th0)); H.y=abertura(H.y,j); k=H.x; float th=1.5707963+(th0-1.5707963)*H.y;
      th+=.018*sin(b*5.3+th0*9.)*smoothstep(.1,.9,a); float ze=.022*sin(th0*11.+b*3.1)+.012*sin(th0*31.-b*5.);
      return vuelo(th,a,sale(th)*${TAU}*fuerza(H.x)*mix(1.,penacho(j,b)*(1.-.10*smoothstep(.12,.5,abs(f))),smoothstep(.1,.5,a)),${TAU},ze); }
    void main(){ float a=position.y*${AM}, th0=position.x*3.14159265, s=position.x*${NP}., k, k2; vec3 p=sitio(th0,s,a,k), n=normalize(p-uO+vec3(0.,1e-4,0.));
      float g=min(dot(sitio(th0,s,a+.03,k2)-p,n)/.03,1.25*dot(sitio(th0,s,a+.13,k2)-p,n)/.13); float vy=(sitio(th0,s,a+.03,k2).y-p.y)/.03; g=smoothstep(.4,5.,g)*mix(1.,smoothstep(-1.,1.8,vy),smoothstep(.25,.7,n.y));
      vec2 H=hist(a+tarda(th0)); vS=max(smoothstep(.98,.80,H.y)*smoothstep(.02,.12,a),smoothstep(.30,.60,a)); vP=p; vQ=vec4(position.x,a,k,g); float nac=uT1-a; vQ.w*=mix(1.,smoothstep(.28,.62,nac),smoothstep(.03,.16,a)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `${CABEZA} varying float vS;
    void main(){ if(vQ.w<.01) discard; float a=vQ.y, b=uR-a, r=length(vP.xy-uO.xy), s=vQ.x*${NP}., j=floor(s), f=fract(s)-.5, hj=h1(j);   // (lleva dentro el fondo deformado: cob es cuánto fondo sustituye, y donde apenas hay agua no borra lo que tiene detrás)
      vec4 n1=texture2D(uN,vec2(vQ.x*1.6+.13,b*.62)), n2=texture2D(uN,vec2(vQ.x*5.+.41,b*1.55+.3));
      float w=mix(.10,.60,smoothstep(.15,2.6,r)), hi=exp(-f*f/(w*w))*(.62+.38*hj);
      float D=.6*n1.g+.4*n2.g, F=.45*n1.r+.55*n2.r, cer=1.-smoothstep(.30,1.0,r), bl=smoothstep(.35,1.0,r)*(1.-smoothstep(1.7,4.4,r));
      float ed=a+.30*abs(f)*smoothstep(.25,.6,a)-.12*hj+.40*(n1.g-.5)+.20*(n2.r-.5), vida=(1.-smoothstep(.24,.78,ed))*(1.-smoothstep(.62,.92,a))*vQ.w;
      float hz=(.14+.44*D*(.45+.55*hi))*vida, fi=smoothstep(.36,.90,.44*F+.36*hi+.22*n2.g)*vida, go=n2.b*vida*smoothstep(.4,1.6,r);
      float al=1.-(1.-hz*mix(.8,1.,bl))*(1.-fi*mix(.42,.90,bl))*(1.-go*.6); al=mix(al,.07+.86*pow(hi,1.7)*(.62+.5*n2.r)+.22*n2.r*n1.r,cer);
      float sp=1.-vS*smoothstep(.27,.41,abs(f)); vida*=sp; al*=sp*smoothstep(.10,.96,vQ.z)*smoothstep(0.,.3,vQ.w)*smoothstep(-.03,.10,vP.y);
      float lu=clamp(.36+.36*fi+.60*go+.28*D+.9*(n1.a-.5)+.4*(n2.a-.5),0.,1.); vec3 c=mix(vec3(.58,.625,.67),vec3(.985,.99,.995),lu);
      c=mix(c,c*vec3(1.08,.84,.64),uF*.34*(1.-lu)*smoothstep(8.,1.,vP.y)); c+=iris(vP)*.13*(1.-cer)*vida;
      vec4 o=tinte(vP.xy,F); if(o.a>.002){ c=mix(c,o.rgb*(.70+.55*lu),o.a*.92); al=mix(al,min(1.,.20+.62*D+.42*F),o.a*.85*smoothstep(.02,.3,vQ.z)); }
      vec2 uv=gl_FragCoord.xy/uRes, of=vec2(n1.a-.5,.6*(n1.a-.5)+.4*(n2.a-.5))*(.007+.008*bl)*smoothstep(.02,.2,vQ.z)*vida; vec3 g=texture2D(uB,uv+of).rgb;
      al=clamp(al,0.,1.); float cob=max(al,min(1.,mix(al*2.4,1.,cer))*smoothstep(0.,.03,al)); if(cob<.004) discard; gl_FragColor=vec4(mix(g,c,al/cob),cob); }`), 26);
  const tam = new THREE.Vector2();
  lam1.onBeforeRender = r => { r.getDrawingBufferSize(tam); if (fondo.tx.image.width !== tam.x || fondo.tx.image.height !== tam.y) { fondo.tx.dispose(); fondo.tx = new THREE.FramebufferTexture(tam.x, tam.y); fondo.tx.minFilter = fondo.tx.magFilter = THREE.LinearFilter; U.uB.value = fondo.tx; U.uRes.value.copy(tam); } r.copyFramebufferToTexture(fondo.tx); };

  // ---------------------------------------------------------------- el velo: agua pulverizada, en coordenadas polares (sin pliegues), con borde deshecho
  const lam2 = malla(rejilla(72, 14, 1, -0.01, 1.01), mat(`${COMUN} varying vec3 vP; varying vec4 vQ;
    void main(){ float th0=position.x*3.14159265, r=.35+position.y*9.6, x0=sale(th0)*${TAU}*1.10, e=min(r/x0,.965), a=-${TAU}*log(1.-e); vec2 H=hist(a+tarda(th0)); H.x=min(H.x,hist(a*1.25+.26).x); float th=1.5707963+(th0-1.5707963)*H.y;
      vec3 p=uO+vec3(cos(th)*r+uW.x*a*.5,sin(th)*r*.98,.16*r*.35+uW.z*a*.5+.10*sin(th0*8.+uR*2.)*e); vP=p; vQ=vec4(position.x,a,H.x,r); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `${CABEZA}
    void main(){ float b=uR-vQ.y, r=vQ.w, s=vQ.x*${NP}., f=abs(fract(s)-.5); vec4 n1=texture2D(uN,vec2(vQ.x*1.3+.57,b*.43+.2)), n2=texture2D(uN,vec2(vQ.x*3.4+.83,b*1.05));
      float D=.62*n1.g+.38*n2.g, pl=1.-.62*smoothstep(.16,.5,f+.25*(n2.g-.5))*smoothstep(2.5,6.5,r), al=(.10+.82*smoothstep(.20,.80,D+.16*n2.r))*pl*smoothstep(.5,2.6,r)*(1.-smoothstep(6.4,9.7,r+1.3*f+3.0*(n1.g-.5)+1.8*(n2.g-.5)));
      al=(al+n2.b*.34*smoothstep(1.4,3.6,r)*(1.-smoothstep(5.5,8.2,r+2.*(n1.g-.5))))*smoothstep(.10,.98,vQ.z)*smoothstep(-.03,.12,vP.y)*.84;
      float lu=clamp(.52+.40*D+.9*(n1.a-.5)+.5*(n2.a-.5)+.5*n2.b,0.,1.); vec3 c=mix(vec3(.62,.665,.71),vec3(.985,.99,.995),lu); c=mix(c,c*vec3(1.08,.85,.66),uF*.30*(1.-lu)*smoothstep(8.,1.,vP.y)); c+=iris(vP)*.12;
      vec4 o=tinte(vP.xy,.45*n1.r+.55*n2.r); if(o.a>.002){ c=mix(c,o.rgb*(.75+.5*lu),o.a*.92); al=mix(al,min(1.,.04+.55*D+.42*n2.r),o.a*.85*smoothstep(.02,.3,vQ.z)); }
      gl_FragColor=vec4(c,clamp(al,0.,1.)); if(gl_FragColor.a<.004) discard; }`), 27);

  // ---------------------------------------------------------------- las gotas: trazos de 1/62 s que recuerdan cuándo nacieron
  const cuadros = (n, llena) => { const ge = new THREE.InstancedBufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); ge.setIndex([0, 1, 2, 0, 2, 3]); const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b] = llena(i); A.set(a, i * 4); B.set(b, i * 4); } ge.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); ge.setAttribute('B', new THREE.InstancedBufferAttribute(B, 4)); ge.instanceCount = n; return ge; };
  const fsG = `varying vec4 vC; varying vec2 vQ; varying float vF; void main(){ float a=vC.a*(1.-vQ.x*vQ.x)*smoothstep(0.,.18,vQ.y)*smoothstep(1.,.75,vQ.y)*(.72+.42*sin(vQ.y*vF+vF*5.)); gl_FragColor=vec4(vC.rgb,a); }`;
  const NG = 60000, geoG = cuadros(NG, i => {
    const c = az(i, 1), hilo = c < 0.56, lluvia = c > 0.86, j = Math.floor(az(i, 2) * NP), g = (az(i, 3) + az(i, 4) + az(i, 5) - 1.5) / 1.5;
    const th = Math.min(3.13, Math.max(0.012, hilo ? (j + 0.5 + g * 0.42) / NP * Math.PI : az(i, 6) * Math.PI)), tau = lluvia ? 0.44 + 0.15 * az(i, 7) : hilo ? 0.34 + 0.13 * az(i, 7) : 0.22 + 0.2 * az(i, 7), rel = (hilo ? 1.0 : 0.94) + 0.18 * (az(i, 8) - 0.5);
    const X = v0(th) * tau * rel; let L = 3; for (let k = 0; k < 24; k++) L = (Y0 + (X * Math.sin(th) + G9 * tau * tau) * (1 - Math.exp(-L / tau))) / (G9 * tau);   // cuándo toca el suelo
    L = Math.min(L * 1.02, lluvia ? 2.6 : hilo ? 1.2 + 0.4 * az(i, 9) : 1.1 + 0.5 * az(i, 9));
    return [[th, az(i, 10), L, tau], [rel, (az(i, 11) + az(i, 12) - 1) * 0.075, (lluvia ? 0.0095 : hilo ? 0.0078 : 0.0060) * (0.6 + 0.9 * az(i, 13) ** 2), i % 997]];
  });
  const gotas = malla(geoG, mat(`${COMUN}${OJOS} uniform float uPx, uF; attribute vec4 A, B; varying vec4 vC; varying vec2 vQ; varying float vF;
    void main(){ float c=uR/A.z+A.y, n=floor(c), a=(c-n)*A.z, j=floor(A.x*${(NP / Math.PI).toFixed(5)}); vec2 H=hist(a+tarda(A.x)*(.5+B.w/997.)); vec4 h=h4(vec2(n+7.,B.w)); gl_Position=vec4(2.,2.,2.,1.); if(H.x<.004) return; H.y=abertura(H.y,j);
      float th=1.5707963+(A.x+(h.x-.5)*.045-1.5707963)*H.y, x0=sale(th)*A.w*B.x*(.93+.14*h.y)*fuerza(H.x)*penacho(j,uR-a), ze=B.y*(.5+h.z);
      vec3 p=vuelo(th,a,x0,A.w,ze), v=veloc(th,a,x0,A.w,ze); if(p.y<.0) return;
      vec3 cd=cameraPosition-p; float D=length(cd); cd/=D; float V=length(v); vec3 d=v/max(V,.01), sd=cross(d,cd); sd/=max(length(sd),.15);
      float ro=length(p.xy-uO.xy), gr=B.z*mix(.30,1.,smoothstep(.1,2.6,ro)), an=max(gr,uPx*D*.60), la=max(V/62.,.035)+B.z; vF=3.+15.*h.w; vec3 q=p+sd*position.x*an-d*position.y*la;
      float u=a/A.z, al=(.30+.62*h.w)*pow(clamp(gr/an,0.,1.),.5)*smoothstep(0.,.05,a)*smoothstep(1.,.86,u)*smoothstep(.0,.25,p.y)*mix(.42,1.,smoothstep(1.5,8.,V))*mix(1.,.55,smoothstep(7.2,9.2,ro));
      vec3 co=mix(vec3(.78,.815,.85),vec3(1.),h.z); co=mix(co,vec3(1.,.76,.50),uF*step(.90,h.y)*smoothstep(7.5,2.,p.y)*smoothstep(1.2,3.6,ro)*.65); co=mix(co,vec3(.52,.545,.57),step(h.y,.08)*.75);
      vec4 o=tinte(p.xy,h.x); co=mix(co,min(o.rgb*1.12+.03,1.),o.a*step(h.w,.80)*.95);
      vC=vec4(co,al); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, fsG), 28);

  // ---------------------------------------------------------------- a ras de suelo: salpicaduras donde llueve, el estallido del primer instante y la neblina
  const salpica = malla(cuadros(2600, i => { const s = az(i, 31) < 0.5 ? -1 : 1, x = 0.6 + 9.2 * Math.pow(az(i, 32), 0.8); return [[s * x, az(i, 33), 0.16 + 0.16 * az(i, 34), az(i, 35)], [az(i, 36), az(i, 37), 0.0045 + 0.005 * az(i, 38) ** 2, az(i, 39)]]; }), mat(`${COMUN} uniform float uPx; attribute vec4 A, B; varying vec4 vC; varying vec2 vQ; varying float vF;
    void main(){ float c=uR/A.z+A.y, n=floor(c), a=(c-n)*A.z, x=abs(A.x), ca=.12+x*.13; vec2 H=hist(a+ca); vec4 h=h4(vec2(n+3.,B.w*911.+A.w*77.)); gl_Position=vec4(2.,2.,2.,1.); float k=H.x*smoothstep(.55,1.,H.y); if(k<.05) return;
      vec3 o=vec3(A.x+(h.x-.5)*.8+uW.x*.4,.012,(h.y+B.x-1.)*(.20+.13*x)+.10+.05*x), v=vec3((h.z-.5)*2.2+sign(A.x)*.7,1.1+2.1*B.y*h.w,(A.w-.5)*2.0); vec3 p=o+v*a-vec3(0.,4.9*a*a,0.); v.y-=9.8*a; if(p.y<0.) return;
      vec3 cd=cameraPosition-p; float D=length(cd); cd/=D; float V=length(v); vec3 d=v/V, sd=cross(d,cd); sd/=max(length(sd),.2); float an=max(B.z,uPx*D*.6);
      vF=5.; vC=vec4(mix(vec3(.80),vec3(1.),h.x),k*(.35+.5*h.y)*pow(clamp(B.z/an,0.,1.),.5)*smoothstep(1.,.6,a/A.z)); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*an-d*position.y*(V/70.+B.z*2.),1.); }`, fsG), 29);
  const estalla = malla(cuadros(1500, i => [[az(i, 41), az(i, 42), az(i, 43), az(i, 44)], [az(i, 45), az(i, 46), 0.003 + 0.007 * az(i, 47) ** 2, az(i, 48)]]), mat(`${COMUN} uniform float uPx, uT1; attribute vec4 A, B; varying vec4 vC; varying vec2 vQ; varying float vF;
    void main(){ float t=uT1-A.x*.16, L=.35+.6*A.y; gl_Position=vec4(2.,2.,2.,1.); if(t<0.||t>L) return; float an=A.z*6.2832, el=.10+1.35*A.w*A.w, sp=(2.5+11.*B.x*B.x)*(1.-.45*A.w), q=.30+.10*A.y;
      vec3 v0=vec3(cos(an)*cos(el),sin(el),sin(an)*cos(el)*.42)*sp; float e=1.-exp(-t/q); vec3 p=uO+v0*q*e+vec3(0.,9.8*q*q*e-9.8*q*t,0.), v=v0*(1.-e)-vec3(0.,9.8*q*e,0.); if(p.y<0.) return;
      vec3 cd=cameraPosition-p; float D=length(cd); cd/=D; float V=length(v); vec3 d=v/max(V,.01), sd=cross(d,cd); sd/=max(length(sd),.2); float w=max(B.z,uPx*D*.6);
      vF=3.+9.*B.w; vC=vec4(mix(vec3(.80,.83,.86),vec3(1.),B.y),(.45+.5*B.w)*smoothstep(1.,.6,t/L)*pow(clamp(B.z/w,0.,1.),.5)); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*w-d*position.y*(V/62.+B.z),1.); }`, fsG), 29);
  const nube = malla(cuadros(30, i => [[az(i, 51), az(i, 52), az(i, 53), az(i, 54)], [az(i, 55), az(i, 56), az(i, 57), az(i, 58)]]), mat(`${COMUN} uniform float uT1; attribute vec4 A, B; varying vec2 vQ; varying float vA, vS, vY;
    void main(){ float t=uT1-A.x*.20, L=.45+.55*A.y; gl_Position=vec4(2.,2.,2.,1.); if(t<0.||t>L) return; float ph=t/L, an=(A.z<.5?0.:3.1416)+(A.w-.5)*2.2, sp=(2.+6.5*B.x), q=.22, e=1.-exp(-t/q);
      vec3 p=uO+vec3(cos(an),.06+.55*B.y*B.y,sin(an)*.45)*sp*q*e+uW*t*.6; float r=(.10+.85*sqrt(ph))*(.55+.6*B.z), c=cos(B.w*6.28), z=sin(B.w*6.28); vec4 m=viewMatrix*vec4(p,1.); vec2 k=vec2(position.x,position.y*2.-1.); vec2 of=mat2(c,z,-z,c)*k*r; m.xy+=of; vY=p.y+(viewMatrix[1][0]*of.x+viewMatrix[1][1]*of.y);
      vQ=k; vS=A.w*7.+B.x*3.; vA=smoothstep(0.,.06,t)*(1.-ph)*(1.-ph)*.62; gl_Position=projectionMatrix*m; }`, `precision highp float; uniform sampler2D uS; varying vec2 vQ; varying float vA, vS, vY;
    void main(){ float d=length(vQ); if(d>1.) discard; vec4 n=texture2D(uS,vQ*.13+vS), m=texture2D(uS,vQ*.31-vS); float a=smoothstep(1.05,.10,d+1.1*(n.r-.5)+.5*(m.g-.5))*(1.-d*d)*smoothstep(-.02,.30,vY+.25*(m.r-.5))*vA*1.35; gl_FragColor=vec4(mix(vec3(.74,.77,.80),vec3(.99),clamp(.2+.7*n.r+.5*m.g+.2*vQ.y,0.,1.)),a); if(a<.004) discard; }`), 29);
  const geoN = (() => { const p = [], id = []; let b = 0; for (const [z, h, s] of [[-0.45, 0.85, 0.3], [0.28, 0.62, 0.7], [0.95, 0.42, 0.1]]) { for (let i = 0; i <= 40; i++) for (let k = 0; k <= 1; k++) p.push(-10 + i / 2, k * h, z + s * 1e3); for (let i = 0; i < 40; i++) { const a = b + i * 2; id.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } b += 82; } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(id); return ge; })();
  const neblina = malla(geoN, mat(`${COMUN} varying vec3 vP; varying vec4 vQ; void main(){ float s=floor(position.z/50.+.5)*.05, z=position.z-s*1000., x=abs(position.x); vec2 H=hist(.05+x*.075); float k=H.x*smoothstep(.55,1.,H.y);
      vec3 p=vec3(position.x+uO.x,position.y*(.55+.45*k),z*(.35+x*.10)); vP=p; vQ=vec4(x,position.y>0.?1.:0.,k,s); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `precision highp float; uniform sampler2D uN, uS; uniform float uR, uF; varying vec3 vP; varying vec4 vQ;
    void main(){ float l=step(0.,vP.x)*.37+vQ.w; vec4 n=texture2D(uN,vec2(vQ.x*.060-uR*.10+l,vP.y*.22-uR*.13+l*3.)), m=texture2D(uN,vec2(vQ.x*.17-uR*.31+l,vP.y*.5-uR*.2));
      float y=vQ.y, h=texture2D(uS,vec2(vP.x*.13-sign(vP.x)*uR*.22+l,vP.y*.35-uR*.10)).r, a=smoothstep(.15,1.,.40*n.g+.25*m.g+.55*h)*(1.-y)*(1.-y)*smoothstep(0.,.75,y+.35*(h-.5))*vQ.z*smoothstep(9.8,5.5,vQ.x+2.4*(n.g-.5))*1.25; vec3 c=mix(vec3(.70,.735,.77),vec3(.98),clamp(.35+.6*n.g+.8*(m.a-.5),0.,1.)); c=mix(c,c*vec3(1.06,.88,.72),uF*.25); gl_FragColor=vec4(c,a); if(a<.004) discard; }`), 29);

  // ---------------------------------------------------------------- el suelo mojado: oscurece (alfa) y suma el reflejo (llamas, pinar, cielo y la propia cola), todo analítico
  const mojado = malla(new THREE.PlaneGeometry(24, 9.4).rotateX(-Math.PI / 2).translate(0, 0.006, -1.3), mat(`varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, `precision highp float; uniform sampler2D uS, uN; uniform vec3 uO; uniform float uR, uF, uM, uK; varying vec3 vP;
    vec3 reflejo(vec3 p,vec3 R){
      float lz=max(-R.z,.02), y=R.y/lz*(p.z+13.), x=p.x+R.x/lz*(p.z+13.); vec4 n=texture2D(uS,vec2(x*.021,y*.012-uR*.16)), m=texture2D(uS,vec2(x*.055+.3,y*.02-uR*.27));
      vec3 c=mix(vec3(.07,.085,.055),vec3(.64,.69,.74),smoothstep(9.,15.,y+4.*(n.r-.5))); float al=5.+6.*(n.r-.4), ll=smoothstep(al+2.2,al-2.2,y)*smoothstep(.30,.72,.55*m.r+.45*texture2D(uS,vec2(x*.13,.4+uR*.03)).r)*.85;
      c=mix(c,mix(vec3(.80,.27,.05),vec3(.95,.58,.20),clamp(.8-y*.15+1.4*(m.r-.5),0.,1.)),ll*uF);
      if(p.z>0.){ float t=p.z/lz; vec2 h=vec2(p.x+R.x*t,R.y*t)-uO.xy; float r=length(h); vec4 q=texture2D(uN,vec2(atan(h.y,h.x)*.9,.2*r-uR*.6)); c=mix(c,vec3(.80,.82,.84),uK*(.16+.50*q.g*q.g)*smoothstep(8.2,5.6,r)); } return c; }
    void main(){ vec2 q=vP.xz; vec4 n=texture2D(uS,q*vec2(.083,.115)+.21), m=texture2D(uS,q*vec2(.21,.26)+.57);
      float g=mix(.03,1.,uM), d=length(vec2(q.x/(10.6*g),(q.y+.45)/((q.y>-.45?2.9:3.8)*mix(.35,1.,g))))+(.55*(n.r-.5)+.22*(m.g-.5))*(1.-.6*smoothstep(5.,10.,abs(q.x))), w=smoothstep(1.03,.90,d)*smoothstep(0.,.03,uM); if(w<.004) discard;
      float ch=smoothstep(.50,.58,.70*n.r+.22*m.r+.30*(1.-d)+.02); vec3 vd=normalize(vP-cameraPosition); vec4 o1=texture2D(uS,q*.31+vec2(uR*.11,-uR*.08)), o2=texture2D(uS,q.yx*.71+vec2(-uR*.23,uR*.19)), as=texture2D(uS,q*2.3);
      vec2 on=(o1.ba-.5)*.10+(o2.ab-.5)*.09, gr=(as.ba-.5)*.34; vec3 N=normalize(vec3(on.x+gr.x*(1.-ch),1.,on.y+gr.y*(1.-ch))), R=reflect(vd,N); R.y=max(R.y,.02);
      float co=clamp(-dot(vd,N),0.,1.), F=.025+.975*pow(1.-co,5.); vec3 c=reflejo(vP,R)*(F*mix(.35+.5*as.g*as.g,1.,ch)*1.45+.05*ch);
      gl_FragColor=vec4(c*w,w*mix(.60,.80,ch)); }`, { mas: { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } }), 3);

  // ---------------------------------------------------------------- interfaz
  const punto = (ang, r) => V(Math.cos(ang) * COLA.r * r, Y0 + Math.sin(ang) * (COLA.h - Y0) * r, 0.03 + 0.25 * r * r), borde = u => punto(Math.PI * (1 - u), 1);
  function set(t, cm) {
    const c = cm || cam, ap = S.aparato(t).p, k0 = S.agua(t); let vivo = 0;
    for (let i = 0; i < NH; i++) { const h = S.historia(t, i / (NH - 1) * EH); hd[i * 4] = h[0]; hd[i * 4 + 1] = Math.min(1.04, h[1]); vivo = Math.max(vivo, h[0]); } hist.needsUpdate = true;
    U.uR.value = S.reloj(t); U.uF.value = S.fuego1(t); U.uEx.value = t > S.TB.abre - 0.2 && t < S.TB.corta ? 0.22 : 0.5; U.uM.value = S.mojado(t); U.uT1.value = t > S.TB.abre - 0.2 ? t - S.TB.abre : 99; U.uK.value = k0; U.uO.value.set(ap[0], Y0 + ap[1], 0.012 + ap[2]);
    renderer.getDrawingBufferSize(tam); U.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.min(1920, tam.y);
    // los ojos: su centro es el mismo punto(ang, r) que usan los rótulos
    let hay = 0; const N3 = S.ojos(t), pl = S.plumas(t);
    N3.forEach((o, i) => { const q = 1 - o.cae, e = U.uOj.value[i]; e.set(Math.cos(o.ang) * COLA.r * o.r * q, Math.sin(o.ang) * COLA.h * o.r * q, 0.78 * (0.12 + 0.88 * q) * (0.6 + 0.4 * o.k), o.k * (1 - Math.max(0, (o.cae - 0.93) / 0.07))); hay = Math.max(hay, o.k); });
    U.uPk.value.set(pl.k, pl.cae);
    for (let i = 0; i < 25; i++) { const fuera = i < 13, an = (fuera ? i + 0.5 : i - 13 + 1) / 13 * Math.PI, r0 = fuera ? 0.83 : 0.545, q = 1 - pl.cae, on = Math.min(1, Math.max(0, pl.k * 1.7 - (fuera ? 0.7 : 0.15)) / 0.9); let k = Math.min(1, on);
      for (const o of N3) if (o.k > 0) k *= 1 - o.k * Math.max(0, 1 - Math.hypot((an - o.ang) * r0 * 8 / 1.5, (r0 - o.r) * 8 / 1.9)) ** 0.5;
      U.uPl.value[i].set(Math.cos(an) * COLA.r * r0 * q, Math.sin(an) * COLA.h * r0 * q, (fuera ? 0.70 : 0.50) * q, k * (1 - Math.max(0, (pl.cae - 0.93) / 0.07))); }
    U.uHayO.value = hay > 0.004 || pl.k > 0.004 ? 1 : 0;
    const v = vivo > 0.004; lam1.visible = lam2.visible = gotas.visible = salpica.visible = neblina.visible = v; mojado.visible = U.uM.value > 0.003; estalla.visible = nube.visible = t > S.TB.abre && t < S.TB.abre + 1.25;
  }
  return { G, set, punto, borde, partes: { lam1, lam2, gotas, salpica, estalla, nube, neblina, mojado } };
}
