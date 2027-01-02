// CHORRO de la lanza, GOTEO de la lanza seca y VAPOR donde cae («¡Ni una gota!», Bomberados). three.js r170, todo en la GPU
// (cintas y cuadros que miran a la cámara), sin texturas ni estado: función pura de t. En coordenadas de MUNDO.
//
//   import { makeChorro } from './chorro.js';
//   const CH = makeChorro(THREE, { origen: V(3.4, 1.25, -9.9), destino: V(0, 5.5, -20) }); scene.add(CH.G);
//   CH.update(t, cam, { k, gotas, vapor });     // con la cámara ya puesta y antes de renderer.render
//     k      0–1  la fuerza: con poca presión el chorro cae cerca de la lanza y se queda corto; a 1 llega al destino. Para soltarlo o
//                 cortarlo basta con pasar de 0 a 1 (≈ 0,35 s) o de 1 a 0 (≈ 0,6 s).
//     gotas  0–1  la lanza seca: gotas sueltas que caen de la punta (nGoteo = 2 por ciclo de tc + 0,75 s, tc = √(2h/9,8); la gota i
//                 toca el suelo en t = ciclo · (n + (tc + 0,45)/ciclo − i/nGoteo): sfx_track.py pone ahí cada «plic»).
//     vapor  0–1  vapor blanco que sube del sitio donde cae.
//   CH.dir → dirección (unitaria) con la que sale el agua: hacia ahí tiene que apuntar la lanza. CH.punto(u) → punto del chorro a
//   u ∈ [0; 1] (0 lanza, 1 destino) con toda la fuerza (para la etiqueta «chorro»). CH.mover(origen, destino) si cambian.
// Opciones: viento (Vector3 m/s, para el vapor), grosor (1,7: chorro ENORME; 1 = más real), suelo (y del suelo, 0), brillo (1), calor (0,3: tinte del fuego).
// ORDEN DE PINTADO: vapor 25, chorro 26–28 (después de las llamas y el humo de fuego_casa.js: 21–24). No escriben profundidad.
const GR = 9.8;
const RUIDO = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .55*vn(p)+.29*vn(p*2.13+7.1)+.16*vn(p*4.37-3.3); }
`;
const VUELO = `
uniform vec3 uO, uV; uniform float uTf, uT, uA, uGr, uPx;
vec3 enVuelo(float s){ return uO+uV*s-vec3(0.,4.9*s*s,0.); }
vec3 vel(float s){ return uV-vec3(0.,9.8*s,0.); }
`;

export function makeChorro(THREE, o = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const viento = o.viento || V(0.7, 0, -0.5), grosor = o.grosor ?? 1.7, NG = o.nGoteo ?? 2, suelo = o.suelo ?? 0, brillo = o.brillo ?? 1, calor = o.calor ?? 0.3;
  const G = new THREE.Group(); G.name = 'chorro';
  const U = { uO: { value: V(0, 0, 0) }, uV: { value: V(0, 0, 0) }, uTf: { value: 1 }, uT: { value: 0 }, uA: { value: 0 }, uGr: { value: grosor }, uPx: { value: 0.0125 }, uB: { value: brillo }, uC: { value: calor },
    uD: { value: V(0, 0, 0) }, uW: { value: viento }, uK: { value: 0 }, uVa: { value: 0 }, uG0: { value: 0 }, uSu: { value: suelo }, uAt: { value: V(0, 0, 1) } };
  const mat = (vs, fs) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const malla = (geo, m, orden) => { const x = new THREE.Mesh(geo, m); x.frustumCulled = false; x.renderOrder = orden; x.castShadow = x.receiveShadow = false; G.add(x); return x; };

  // ---------------------------------------------------------------- las cintas (núcleo blanco y bruma), de la lanza al destino
  function cinta(N, M) {
    const p = [], id = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) p.push(i / N, j / M * 2 - 1, 0);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; id.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(id); return ge;
  }
  const vsCinta = (w0, w1) => `${VUELO}${RUIDO}
    varying vec2 vP; varying float vL;
    void main(){ float u=position.x, s=u*uTf; vec3 p=enVuelo(s), v=vel(s), tg=normalize(v), cd=normalize(cameraPosition-p), sd=cross(tg,cd);
      sd/=max(length(sd),.25); float w=uGr*mix(${w0},${w1},pow(u,1.2))*mix(.42,1.,smoothstep(0.,.10,u));
      p+=sd*(position.y*w+ w*.35*u*sin(uT*7.3-u*9.)*.35); p.y+=w*.12*u*sin(uT*11.1-u*13.);
      vP=position.xy; vL=s*length(uV); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  const nucleo = malla(cinta(72, 4), mat(vsCinta('.075', '.62'), `${RUIDO}
    uniform float uT, uA, uB, uC; uniform vec3 uV; varying vec2 vP; varying float vL;
    void main(){ float sp=length(uV), x=vL-uT*sp*1.15, u=vP.x, e=abs(vP.y);
      float n=fb(vec2(x*.85, vP.y*1.7+3.)), hi=vn(vec2(x*.42, vP.y*8.+11.)), fi=vn(vec2(x*1.9, vP.y*17.));
      float fr=mix(.10,.98,pow(u,.75)), bo=1.03-fr*n;
      float a=smoothstep(bo+.03, bo-mix(.12,.34,u), e);
      a*=mix(1., .42+.85*hi*mix(1.,fi+.35,.6), smoothstep(.12,.95,u));
      a*=smoothstep(1.0,.93,u*(.93+.07*n));
      vec3 c=mix(vec3(.62,.77,.90), vec3(1.), clamp(hi*.9+fi*.35+(1.-e)*.28,0.,1.));
      c=mix(c, c*vec3(1.1,.86,.66), uC*smoothstep(.45,1.,u)*(.4+.6*n));
      gl_FragColor=vec4(c*uB, clamp(a,0.,1.)*uA); if(gl_FragColor.a<.004) discard; }`), 27);
  const bruma = malla(cinta(48, 2), mat(vsCinta('.10', '1.55'), `${RUIDO}
    uniform float uT, uA, uB, uC; uniform vec3 uV; varying vec2 vP; varying float vL;
    void main(){ float sp=length(uV), x=vL-uT*sp*.8, u=vP.x, e=abs(vP.y); float n=fb(vec2(x*.55, vP.y*1.2-5.));
      float a=(1.-e*e)*smoothstep(.22,.85,n+.25*(1.-e))*smoothstep(.0,.35,u)*(1.-smoothstep(.93,1.,u))*.5;
      vec3 c=mix(vec3(.80,.89,.96), vec3(1.,.86,.70), uC*u);
      gl_FragColor=vec4(c*uB, a*uA); if(gl_FragColor.a<.004) discard; }`), 26);

  // ---------------------------------------------------------------- cuadros sueltos con semillas (todo se calcula en el vértice)
  function cuadros(N, semilla) {
    const ge = new THREE.InstancedBufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); ge.setIndex([0, 1, 2, 0, 2, 3]);
    const f = i => { const s = Math.sin(i * 127.1 + semilla * 311.7) * 43758.5453; return s - Math.floor(s); }, a = new Float32Array(N * 4), b = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) { a[i] = f(i + 0.37); b[i] = f(i * 1.7 + 91.3); }
    ge.setAttribute('sa', new THREE.InstancedBufferAttribute(a, 4)); ge.setAttribute('sb', new THREE.InstancedBufferAttribute(b, 4)); ge.instanceCount = N; return ge;
  }
  // un cuadro alargado en la dirección de la velocidad, mirando a la cámara
  const ALARGA = `vec3 cuadro(vec3 p, vec3 v, float an, float la){ vec3 cd=normalize(cameraPosition-p), d=normalize(v), sd=cross(d,cd); sd/=max(length(sd),.2); vec3 up=normalize(cross(cd,sd)); return p+sd*position.x*an+up*position.y*la; }`;
  // gotas que se sueltan del chorro
  const sueltas = malla(cuadros(o.nGotas ?? 2200, 1), mat(`${VUELO}${ALARGA} attribute vec4 sa, sb; varying vec2 vQ; varying float vA;
    void main(){ float cic=uTf*1.12, ph=fract(sa.x+uT/cic), s=ph*cic, u=s/uTf; vec3 p=enVuelo(s), v=vel(s), ax=normalize(uV);
      vec3 l1=normalize(cross(ax,vec3(0.,1.,0.))), l2=cross(l1,ax); float an=sa.y*6.2832, r=(.03+.62*pow(u,1.35))*uGr*(.2+1.15*sa.z*sa.z);
      p+=(l1*cos(an)+l2*sin(an))*r; p.y-=sb.x*sb.x*1.5*u*u; v.y-=sb.x*3.*u;
      float tam=max((.005+.015*sb.y*sb.y*sb.y*sb.y)*(.7+u)*uGr, uPx*.55); vQ=position.xy;
      vA=uA*smoothstep(0.,.05,u)*smoothstep(1.12,.95,u)*(.35+.6*sb.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(cuadro(p, v, tam, tam*(3.+6.*sb.w)),1.); if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    `uniform float uB, uC; varying vec2 vQ; varying float vA; void main(){ float d=dot(vQ,vQ); if(d>1.) discard; gl_FragColor=vec4(mix(vec3(.86,.94,1.),vec3(1.),1.-d)*uB, vA*smoothstep(1.,.35,d)); }`), 28);
  // salpicadura en el destino
  const salpica = malla(cuadros(o.nSalpica ?? 700, 2), mat(`${VUELO}${ALARGA} uniform vec3 uD, uAt; uniform float uK; attribute vec4 sa, sb; varying vec2 vQ; varying float vA;
    void main(){ float vi=.55+.35*sa.w, ph=fract(sa.x+uT/vi), s=ph*vi; vec3 l1=normalize(cross(uAt,vec3(0.,1.,0.))); float an=sa.y*6.2832, el=sa.z;
      vec3 v=(uAt*(.5+1.7*el)+l1*cos(an)*(1.-el*.4)*3.1+vec3(0.,1.,0.)*(sin(an)*2.6+1.2))*(.55+.9*sb.x);
      vec3 p=uD+uAt*.12+l1*(sb.y-.5)*.8+vec3(0.,(sb.z-.5)*.7,0.)+v*s-vec3(0.,4.9*s*s,0.); v.y-=9.8*s;
      float tam=max((.006+.018*sb.w*sb.w*sb.w*sb.w)*uGr, uPx*.55); vQ=position.xy; vA=uK*(1.-ph)*smoothstep(0.,.06,ph)*.95;
      gl_Position=projectionMatrix*viewMatrix*vec4(cuadro(p, v, tam, tam*(2.5+4.*sb.z)),1.); if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    `uniform float uB; varying vec2 vQ; varying float vA; void main(){ float d=dot(vQ,vQ); if(d>1.) discard; gl_FragColor=vec4(vec3(.95,.98,1.)*uB, vA*smoothstep(1.,.3,d)); }`), 28);
  // agua pulverizada donde rompe: nubes blancas cortas que se abren
  const nube = malla(cuadros(o.nNube ?? 26, 5), mat(`${VUELO} uniform vec3 uD, uAt; uniform float uK; attribute vec4 sa, sb; varying vec2 vQ; varying float vA, vS;
    void main(){ float vi=.45+.35*sa.w, ph=fract(sa.x+uT/vi), s=ph*vi; vec3 l1=normalize(cross(uAt,vec3(0.,1.,0.))); float an=sa.y*6.2832;
      vec3 p=uD+uAt*.15+(uAt*(.4+1.4*sa.z)+l1*cos(an)*2.4+vec3(0.,1.,0.)*(sin(an)*1.9+.5))*s*(.6+.8*sb.x);
      float r=mix(.28,1.05,sqrt(ph))*(.7+.6*sb.y)*mix(1.,uGr,.6), c=cos(an*3.), z=sin(an*3.); vec4 q=viewMatrix*vec4(p,1.); q.xy+=mat2(c,z,-z,c)*position.xy*r;
      vQ=position.xy; vS=sa.y*41.; vA=uK*smoothstep(0.,.1,ph)*(1.-ph)*.75; gl_Position=projectionMatrix*q; if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    `${RUIDO} uniform float uB; varying vec2 vQ; varying float vA, vS; void main(){ float d=length(vQ); if(d>1.) discard; float n=fb(vQ*2.6+vS), a=smoothstep(1.,.1,d+.8*(n-.5)); gl_FragColor=vec4(mix(vec3(.84,.92,.98),vec3(1.),n)*uB, a*vA); if(gl_FragColor.a<.003) discard; }`), 27);
  // vapor: puffs blancos que suben, crecen y se van con el viento
  const vaho = malla(cuadros(o.nVapor ?? 72, 3), mat(`${VUELO} uniform vec3 uD, uAt, uW; uniform float uVa; attribute vec4 sa, sb; varying vec2 vQ; varying float vA, vS, vY;
    void main(){ float vi=2.3+1.3*sa.w, ph=fract(sa.x+uT/vi), s=ph*vi; vec3 l1=normalize(cross(uAt,vec3(0.,1.,0.)));
      vec3 p=uD+uAt*(.45+.8*sb.x)+l1*(sa.y-.5)*3.2+vec3(0.,(sa.z-.6)*1.1,0.);
      p+=vec3(0.,1.,0.)*(2.7*s-.28*s*s)*(.7+.6*sb.y)+uW*s*(.6+.7*sb.z)+l1*sin(uT*1.3+sa.y*20.)*.22*s;
      float r=mix(.45,2.35,pow(ph,.7))*(.75+.5*sb.w), an=sa.z*6.28+uT*(sb.x-.5)*.7, c=cos(an), z=sin(an);
      vec4 q=viewMatrix*vec4(p,1.); q.xy+=mat2(c,z,-z,c)*position.xy*r; vQ=position.xy; vS=sa.x*37.+sb.y*11.; vY=ph;
      vA=uVa*smoothstep(0.,.14,ph)*pow(1.-ph,1.15)*.62; gl_Position=projectionMatrix*q; if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    `${RUIDO} uniform float uB, uC, uT; varying vec2 vQ; varying float vA, vS, vY; void main(){ float d=length(vQ); if(d>1.) discard; float n=fb(vQ*2.1+vS+vec2(0.,-uT*.35)), n2=fb(vQ*4.3-vS);
      float a=smoothstep(1.,.15,d+.55*(n-.5))*(.45+.75*n2); vec3 c=mix(vec3(.80,.84,.90),vec3(1.),clamp(.35+.9*n2+.25*vQ.y,0.,1.)); c=mix(c,c*vec3(1.08,.84,.62),uC*.8*(1.-vY)*(1.-vY));
      gl_FragColor=vec4(c*uB, clamp(a,0.,1.)*vA); if(gl_FragColor.a<.003) discard; }`), 25);
  // goteo de la lanza seca: cada gota engorda en la punta, se suelta y revienta en el suelo
  const goteo = malla(cuadros(NG, 4), mat(`${VUELO} uniform float uG0, uSu; attribute vec4 sa, sb; varying vec2 vQ; varying float vA, vE;
    void main(){ float i=float(gl_InstanceID), h=uO.y-uSu, tc=sqrt(2.*h/9.8), per=tc+.75, ph=fract(i/${NG}.+uT/per)*per; float s=max(0.,ph-.45), en=min(1.,ph/.45);
      vec3 p=uO+vec3(0.,-.03,0.); p.y-=4.9*s*s; float cae=step(.001,s), fin=smoothstep(tc,tc+.02,s), esp=clamp((s-tc)/.28,0.,1.);
      float r=max(.026, uPx*3.4)*mix(.35,1.,en); vec2 q=position.xy*r*mix(vec2(1.,1.25),vec2(.82,1.75),cae);
      if(fin>.5){ p.y=uSu+.03; q=position.xy*vec2(r*(1.+4.*esp), r*.6); }
      vec4 m=viewMatrix*vec4(p,1.); m.xy+=q; vQ=position.xy; vE=fin; vA=uG0*mix(1.,(1.-esp)*.7,fin)*smoothstep(0.,.1,ph); gl_Position=projectionMatrix*m; if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    `uniform float uB; varying vec2 vQ; varying float vA, vE; void main(){ vec2 q=vQ; q.x*=1.+.55*max(0.,q.y)*(1.-vE); float d=dot(q,q); if(d>1.) discard; float br=smoothstep(.5,.0,distance(q,vec2(-.3,.25)));
      vec3 c=mix(vec3(.45,.72,.90),vec3(.86,.96,1.),1.-d); c=mix(c,vec3(1.),br); gl_FragColor=vec4(c*uB, vA*smoothstep(1.,.72,d)); }`), 28);

  // ---------------------------------------------------------------- la parábola: sale con ≈ 40° y pasa por el destino
  const O = V(0, 0, 0), D = V(0, 0, 0), V1 = V(0, 0, 0), dir = V(0, 0, 0); let dh = 1, tf1 = 1;
  function mover(a, b) {
    O.copy(a); D.copy(b); const x = b.x - a.x, z = b.z - a.z, alt = b.y - a.y; dh = Math.max(0.5, Math.hypot(x, z));
    const tn = Math.max(o.tan ?? 0.82, alt / dh + (o.arco ?? 0.32)), v2 = GR * dh * dh * (1 + tn * tn) / (2 * (dh * tn - alt)), vh = Math.sqrt(v2 / (1 + tn * tn));
    V1.set(x / dh * vh, vh * tn, z / dh * vh); tf1 = dh / vh; dir.copy(V1).normalize(); U.uAt.value.set(-x / dh, 0, -z / dh); U.uD.value.copy(D); U.uO.value.copy(O);
  }
  mover(o.origen || V(0, 1.2, 0), o.destino || V(0, 5, -11));
  const punto = u => { const s = u * tf1; return V(O.x + V1.x * s, O.y + V1.y * s - GR / 2 * s * s, O.z + V1.z * s); };

  function update(t, cam, S = {}) {
    const k = cl(S.k ?? 0), gotas = cl(S.gotas ?? 0), vapor = cl(S.vapor ?? 0), f = Math.sqrt(0.05 + 0.95 * k);
    U.uT.value = t; U.uV.value.copy(V1).multiplyScalar(f);
    const vy = V1.y * f, h = O.y - suelo - 0.05, tSuelo = (vy + Math.sqrt(vy * vy + 2 * GR * Math.max(0, h))) / GR; U.uTf.value = Math.min(tf1 / f, tSuelo);
    U.uA.value = cl(k / 0.12); U.uK.value = cl((k - 0.86) / 0.12); U.uVa.value = vapor; U.uG0.value = gotas;
    if (cam) U.uPx.value = 2 * Math.tan((cam.fov || 45) * Math.PI / 360) * Math.max(0.5, cam.position.distanceTo(O)) / 1920;
    nucleo.visible = bruma.visible = sueltas.visible = k > 0.004; salpica.visible = nube.visible = U.uK.value > 0.004; vaho.visible = vapor > 0.004; goteo.visible = gotas > 0.004;
  }
  return { G, update, dir, punto, mover, partes: { nucleo, bruma, sueltas, salpica, nube, vaho, goteo } };
}
