// EL CIRCUITO DEL AGUA de «¡Ni una gota!» (módulo B de PLAN_ESCENA.md): mangote del río al ojo, bomba centrífuga cortada por
// delante, bomba de cebado de pistón (transparente) y tubo de salida hasta el techo del camión. Coordenadas de MUNDO (G en el
// origen). Todo es función pura de t y de S. Sin bloom: el agua lleva su color propio (sin mapa de tonos).
//   const B = makeBombas(THREE, R); scene.add(B.G);  B.update(t, S);  B.ancla('ojo') → Vector3 (mundo, según la última S)
// S (0–1 salvo los giros, en rad): abre, ceb, giroCeb, sube, nivel, giro, flujo, axial, centri, tang, radial, dif.
// Opcionales: fan (0–1: el mangote se aclara junto a la bomba para que se vea el rodete; si no, sale solo), mang (transparencia del mangote; si no, sale sola con ceb / sube / flujo), techo (hasta dónde llega el agua por el
// tubo del techo; si no, = flujo).
import { envHueco, normalDe, grano, sinFuego } from './camion.js';

export function makeBombas(THREE, R) {
  const TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ss = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mx = (a, b, k) => a + (b - a) * k;
  const fr = x => x - Math.floor(x);
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------------------------------------------------------------- medidas (marco de la bomba: eje Z hacia el río, centro CB)
  const CB = V(-0.22, 1.86, -0.45);
  const R1 = 0.135, R2 = 0.46, NV = 6, WRAP = 1.12, BK = WRAP / Math.log(R2 / R1);        // rodete
  const RT0 = 0.563, RT1 = 0.83, RD = 0.74, HW = 0.14, XD0 = 0.69, YT = 0.86, EP = 0.036;  // voluta, difusor, boca, espesor
  const ZB = -0.10, ZF = 0.19, ZA = 0.07, ZN = 0.50;                                        // fondo, corte, lámina de agua, boca del cuello
  const YRIO = -0.75;
  const xdDe = d => XD0 * (1 - d);
  const angDe = d => { const x = xdDe(d); return [Math.acos(cl((x - HW) / mx(RT0, RD, d), -1, 1)), TAU + Math.acos(cl((x + HW) / mx(RT1, RD, d), -1, 1))]; };
  const paredDe = (f, d) => mx(mx(RT0, RT1, f), RD, d);
  const thetaC = r => -BK * Math.log(r / R1);
  const GL = `
    #define TAU 6.2831853
    uniform vec3 uC; uniform vec2 uAn; uniform float uD; uniform sampler2D uR;                 // uC: x de la boca, radio al empezar y al acabar; uAn: ángulo al empezar y barrido
    float paredG(float th){ float f=mod(th-uAn.x,TAU)/uAn.y; return f>1.? uC.y : mix(uC.y,uC.z,f); }
    bool dentroG(vec2 p, float m){ return length(p)<paredG(atan(p.y,p.x))-m || (abs(p.x-uC.x)<${HW}-m && p.y>0. && p.y<${YT}); }
    float fG(vec2 p){ return texture2D(uR,p*.0625).r; }`;                                       // se repite cada 16 casillas
  const texR = (() => { const N = 256, D = new Uint8Array(N * N), oct = (x, y, c, s) => { const u = x * c / N, v = y * c / N, i = Math.floor(u), j = Math.floor(v), h = (a, b) => rnd((a % c) * 57.3 + (b % c) * 131.7 + s); let fx = u - i, fy = v - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return mx(mx(h(i, j), h(i + 1, j), fx), mx(h(i, j + 1), h(i + 1, j + 1), fx), fy); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) D[y * N + x] = 255 * (0.62 * oct(x, y, 16, 0.1) + 0.38 * oct(x, y, 32, 7.7));
    const q = new THREE.DataTexture(D, N, N, THREE.RedFormat); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; })();
  const UF = { uC: { value: V(XD0, RT0, RT1) }, uAn: { value: new THREE.Vector2(0, TAU) }, uD: { value: 0 }, uR: { value: texR } };

  // ---------------------------------------------------------------- materiales
  const ruido = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 95 + rnd(i) * 70 | 0; x.fillStyle = `rgba(${v},${v},${v},0.35)`; x.beginPath(); x.arc(rnd(i + 0.3) * 256, rnd(i + 0.6) * 256, 0.6 + rnd(i + 0.9) * 2.2, 0, TAU); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })();
  const MS = o => new THREE.MeshStandardMaterial(o), ENV = envHueco();
  const lz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }, tex = (c, col = true) => { const q = new THREE.CanvasTexture(c); if (col) q.colorSpace = THREE.SRGBColorSpace; q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; return q; };
  const nFun = normalDe(grano(256, 1), 5, [5, 5]), nFin = normalDe(grano(256, 0.8), 1.6, [3, 3]);                       // grano de fundición, basto y fino
  const hierro = MS({ color: 0xa3150f, metalness: 0.1, roughness: 0.36, normalMap: nFun, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide, envMap: ENV, envMapIntensity: 0.55 });      // carcasa: fundición pintada en rojo
  const hierroN = MS({ color: 0x343b43, metalness: 0.25, roughness: 0.46, normalMap: nFun, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide, envMap: ENV, envMapIntensity: 0.6 });       // bancada: hierro pintado oscuro
  // el canto cortado: filo de pintura roja y acero recién mecanizado (uv.y 0 = fuera)
  const cantoC = tex(lz(256, 64, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#c2180f'); g.addColorStop(0.27, '#d4210f'); g.addColorStop(0.28, '#5b6066'); g.addColorStop(0.33, '#e9edf1'); g.addColorStop(0.93, '#d3d8dd'); g.addColorStop(1, '#80868c'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 128; i++) { x.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,255,255' : '40,46,52'},${0.05 + 0.12 * rnd(i + 0.4)})`; x.fillRect(i * 2, 0, 1, h * 0.72); } }));
  const cantoR = tex(lz(4, 64, (x, w, h) => { x.fillStyle = 'rgb(0,84,255)'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgb(0,92,0)'; x.fillRect(0, h * 0.72, w, h); }), false); cantoC.repeat.set(5, 1);
  const corte = MS({ color: 0xffffff, map: cantoC, metalness: 1, roughness: 1, metalnessMap: cantoR, roughnessMap: cantoR, envMap: ENV, envMapIntensity: 0.95 });
  const esmalte = MS({ color: 0xc01a12, metalness: 0.05, roughness: 0.3, envMap: ENV, envMapIntensity: 0.5 });
  const torneado = tex(lz(512, 512, (x, w) => { x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, w); for (let i = 0; i < 230; i++) { x.strokeStyle = `rgba(${rnd(i) > 0.5 ? '255,255,255' : '150,130,110'},${0.06 + 0.16 * rnd(i + 0.6)})`; x.lineWidth = 0.7 + 0.5 * rnd(i + 0.2); x.beginPath(); x.arc(w / 2, w / 2, 2 + i * 1.1, 0, TAU); x.stroke(); } }));
  const bronce = MS({ color: 0xe09a4a, metalness: 1, roughness: 0.3, normalMap: nFin, normalScale: new THREE.Vector2(0.4, 0.4), envMap: ENV, envMapIntensity: 1.05, emissive: 0x2a1404, side: THREE.DoubleSide });
  const bronceD = MS({ color: 0xd48b3c, map: torneado, metalness: 1, roughness: 0.34, envMap: ENV, envMapIntensity: 0.95, emissive: 0x1e0e02 });
  bronceD.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTo;').replace('#include <project_vertex>', '#include <project_vertex>\nvTo=mvPosition.xyz-modelViewMatrix[3].xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTo;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec2 d=normalize(vTo.xy+vec2(1e-5)); float a=pow(abs(dot(d,vec2(.42,.907))),22.)*1.15+pow(abs(dot(d,vec2(-.80,.60))),40.)*.55+pow(abs(dot(d,vec2(.985,.17))),60.)*.35; reflectedLight.indirectSpecular+=vec3(1.,.74,.42)*a*smoothstep(.02,.16,length(vTo.xy)); }`); };

  const bronceT = MS({ color: 0xffd694, metalness: 0.9, roughness: 0.24, envMap: ENV, envMapIntensity: 1.25, emissive: 0x5a3408 });
  const acero = MS({ color: 0xd2d6da, metalness: 1, roughness: 0.24, side: THREE.DoubleSide, envMap: ENV, envMapIntensity: 1.0 });
  const amarillo = MS({ color: 0xdca63a, metalness: 1, roughness: 0.27, emissive: 0x1a0f01, envMap: ENV, envMapIntensity: 1.15 });      // latón de la bomba de cebado
  const negro = MS({ color: 0x17191c, metalness: 0.1, roughness: 0.6 }), tornM = MS({ color: 0x8b9197, metalness: 1, roughness: 0.34, envMap: ENV, envMapIntensity: 0.8 });
  for (const m of [hierro, hierroN, corte, esmalte, bronce, bronceT, acero, amarillo, tornM]) sinFuego(m); sinFuego(bronceD, 'torneado');
  // cristal ligero: bordes que se ven, brillo del cielo y casi nada en el centro (una pasada, sin luces)
  const vidrio = (op = 0.14, borde = [0.80, 0.92, 1.0], cen = 0.35) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uO: { value: op }, uB: { value: V(...borde) }, uCe: { value: cen } },
    vertexShader: 'varying vec3 vN,vE; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vE=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float uO,uCe; uniform vec3 uB; varying vec3 vN,vE; void main(){ vec3 n=normalize(vN), e=normalize(vE); float q=clamp(dot(n,e),0.,1.), h=pow(max(dot(n,normalize(e+vec3(-.45,.75,.35))),0.),70.); gl_FragColor=vec4(mix(uB,vec3(1.),h),clamp(uO*(uCe+2.4*(1.-q)*(1.-q))+.75*h,0.,1.)); }' });

  const G = new THREE.Group(); G.name = 'bombas';
  const GB = new THREE.Group(); GB.position.copy(CB); G.add(GB);
  const pon = (geo, m, par = G, sombra = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = sombra; par.add(o); return o; };
  const cilZ = (r0, r1, h, z, seg = 48, abierto = false) => new THREE.CylinderGeometry(r1, r0, h, seg, 1, abierto).rotateX(Math.PI / 2).translate(0, 0, z);   // r0 atrás, r1 delante

  // ---------------------------------------------------------------- un muro que sigue un camino en el plano XY (álabes, difusor, carcasa)
  // pts [[x, y, nx, ny]…], a / b: distancia de cada cara al camino a lo largo de la normal; z0 / z1 por punto. Grupos: 0 caras, 1 canto
  function geoMuro(n) {
    const g = new THREE.BufferGeometry(), nv = n * 6 + 8;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
    const lados = [], canto = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2, b = a + 2, c = n * 2 + a, d = c + 2, e = n * 4 + a, f = e + 2;
      lados.push(a, b, b + 1, a, b + 1, a + 1, c, d + 1, d, c, c + 1, d + 1); canto.push(e, f, f + 1, e, f + 1, e + 1);
    }
    const k = n * 6; lados.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 4, k + 7, k + 5, k + 4, k + 6, k + 7);
    g.setIndex([...lados, ...canto]); g.addGroup(0, lados.length, 0); g.addGroup(lados.length, canto.length, 1);
    return g;
  }
  function ponMuro(g, pts, a, b, z0, z1) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = pts.length; let L = 0;
    const F = (x, i) => (typeof x === 'function' ? x(i) : x);
    pts.forEach((p, i) => {
      if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const A = F(a, i), B = F(b, i), Z0 = F(z0, i), Z1 = F(z1, i), xa = p[0] + p[2] * A, ya = p[1] + p[3] * A, xb = p[0] + p[2] * B, yb = p[1] + p[3] * B;
      let q = i * 2; P.setXYZ(q, xa, ya, Z0); P.setXYZ(q + 1, xa, ya, Z1); N.setXYZ(q, p[2], p[3], 0); N.setXYZ(q + 1, p[2], p[3], 0); U.setXY(q, L, Z0); U.setXY(q + 1, L, Z1);
      q += n * 2; P.setXYZ(q, xb, yb, Z0); P.setXYZ(q + 1, xb, yb, Z1); N.setXYZ(q, -p[2], -p[3], 0); N.setXYZ(q + 1, -p[2], -p[3], 0); U.setXY(q, L, Z0); U.setXY(q + 1, L, Z1);
      q += n * 2; P.setXYZ(q, xa, ya, Z1); P.setXYZ(q + 1, xb, yb, Z1); N.setXYZ(q, 0, 0, 1); N.setXYZ(q + 1, 0, 0, 1); U.setXY(q, L, 0); U.setXY(q + 1, L, 1);
      for (const [e, s] of [[0, -1], [n - 1, 1]]) if (i === e) { const k = n * 6 + (s > 0 ? 4 : 0), tx = -p[3] * s, ty = p[2] * s;
        P.setXYZ(k, xa, ya, Z0); P.setXYZ(k + 1, xa, ya, Z1); P.setXYZ(k + 2, xb, yb, Z0); P.setXYZ(k + 3, xb, yb, Z1); for (let j = 0; j < 4; j++) { N.setXYZ(k + j, tx, ty, 0); U.setXY(k + j, 0, 0); } }
    });
    P.needsUpdate = N.needsUpdate = U.needsUpdate = true; g.computeBoundingSphere(); return g;
  }
  const camino = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

  // ---------------------------------------------------------------- la carcasa: camino de la pared (boca izquierda ↓, vuelta entera, boca derecha ↑)
  const NA = 150, ND = 6;
  function caminoCarcasa(d) {
    const x = xdDe(d), [a0, a1] = angDe(d), r0 = paredDe(0, d), r1 = paredDe(1, d), y0 = r0 * Math.sin(a0), y1 = r1 * Math.sin(a1), L = [];
    for (let i = 0; i < ND; i++) L.push([x - HW, mx(YT, y0, i / (ND - 1)), -1, 0]);
    for (let i = 0; i <= NA; i++) { const f = i / NA, th = mx(a0, a1, f), r = paredDe(f, d), c = Math.cos(th), s = Math.sin(th); L.push([r * c, r * s, c, s]); }
    for (let i = 0; i < ND; i++) L.push([x + HW, mx(y1, YT, i / (ND - 1)), 1, 0]);
    return L;
  }
  const gCar = geoMuro(NA + 1 + ND * 2);
  const CARC = pon(gCar, [hierro, corte], GB);
  const conD = (m, cuerpo) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, UF, m.userData.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;\n' + GL + (m.userData.dec || '')).replace('#include <clipping_planes_fragment>', cuerpo + '\n#include <clipping_planes_fragment>'); }; m.customProgramCacheKey = () => cuerpo + (m.userData.dec || ''); return m; };
  // el fondo de la carcasa (recortado con la misma forma) y el cristal de delante
  const plano = (frag, o = {}) => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...UF }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vP; ' + GL + ' void main(){ ' + frag + ' }', ...o });
  pon(new THREE.PlaneGeometry(1.8, 1.8).translate(0, 0, ZB), plano(`if(!dentroG(vP,-${EP})) discard; float r=length(vP), w=max(paredG(atan(vP.y,vP.x))-r,min(${HW}-abs(vP.x-uC.x),vP.y+.3)), g=fG(vP*95.)-.5, g2=fG(vP*31.+4.)-.5; vec3 c=mix(vec3(.205,.225,.25),vec3(.075,.088,.105),smoothstep(-.75,.75,vP.y)); c*=(.42+.58*smoothstep(-.01,.17,w))*(.80+.20*smoothstep(.40,.60,r)); c*=1.+.42*g+.30*g2; c+=vec3(.05,.055,.06)*smoothstep(.012,.0,abs(r-.505)); gl_FragColor=vec4(c,1.);`), GB, false);
  const CRISTAL = pon(new THREE.PlaneGeometry(1.8, 1.8).translate(0, 0, ZF - 0.012), plano(`float b=vP.x*.80-vP.y*.60, a=smoothstep(.05,.035,abs(b+.36))+.7*smoothstep(.018,.008,abs(b+.27)); if(a<.01||length(vP)<.17||!dentroG(vP,.004)) discard; gl_FragColor=vec4(vec3(.92,.97,1.),a*.085);`, { transparent: true, depthWrite: false }), GB, false); CRISTAL.renderOrder = 30;
  // la tapa de hierro (cerrada): se abre como un diafragma desde el cuello
  const uIris = { value: 0.15 };
  const tapaM = MS({ color: 0x9c1711, metalness: 0.12, roughness: 0.36, normalMap: nFun, normalScale: new THREE.Vector2(0.8, 0.8), side: THREE.DoubleSide, envMap: ENV, envMapIntensity: 0.6 }); tapaM.userData = { u: { uIris }, dec: 'uniform float uIris;' };
  conD(tapaM, `if(length(vQ.xy)<uIris) discard;`); sinFuego(tapaM, 'tapa');
  { const x = xdDe(0), [a0, a1] = angDe(0), xi = x - HW - EP, sh = new THREE.Shape(), C = caminoCarcasa(0);
    // una sola plancha con la silueta de la carcasa (la boca incluida) y un cubo torneado encima
    C.map(p => [p[0] + p[2] * EP, p[1] + p[3] * EP]).filter(([u, v], i) => i < ND ? Math.hypot(u, v) > RT0 + EP : i > ND + 30 || u < xi - 1e-4).forEach(([u, v], i) => i ? sh.lineTo(u, v) : sh.moveTo(u, v)); sh.closePath();
    { const h = new THREE.Path(); h.absarc(0, 0, 0.15, 0, TAU, true); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelOffset: -0.007, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, ZF + 0.009);
    var TAPA = new THREE.Group(); GB.add(TAPA); pon(g, tapaM, TAPA); const z0 = ZF + 0.032;
    const perfil = [[0.15, 0.088], [0.196, 0.088], [0.204, 0.082], [0.21, 0.066], [0.24, 0.056], [0.30, 0.044], [0.37, 0.031], [0.43, 0.017], [0.475, 0.006], [0.505, -0.002]].map(([r, z]) => new THREE.Vector2(r, z)), cu = new THREE.LatheGeometry(new THREE.SplineCurve(perfil).getPoints(46), 120).rotateX(Math.PI / 2); { const q = cu.attributes.position, u = cu.attributes.uv; for (let i = 0; i < q.count; i++) { q.setZ(i, z0 + q.getZ(i)); u.setXY(i, q.getX(i), q.getY(i)); } cu.computeVertexNormals(); }
    pon(cu, tapaM, TAPA);
    for (let k = 0; k < 9; k++) { const c = new THREE.BoxGeometry(0.30, 0.014, 0.05).translate(0.375, 0, z0 + 0.0).rotateZ(k * TAU / 9 + 0.35); pon(c, tapaM, TAPA); }                       // nervios
    const tM = MS({ color: 0xccd1d6, metalness: 1, roughness: 0.26, envMap: ENV }); tM.userData = { u: { uIris }, dec: 'uniform float uIris;' }; conD(tM, 'if(uIris>length(vQ.xy)&&vQ.z>.1) discard;'); sinFuego(tM, 'cubo');
    pon(new THREE.RingGeometry(0.152, 0.198, 72, 1).translate(0, 0, z0 + 0.0895), tM, TAPA); pon(new THREE.TorusGeometry(0.545, 0.0045, 8, 120, TAU).translate(0, 0, ZF + 0.032), tM, TAPA);
    const gT = new THREE.CylinderGeometry(0.0155, 0.0155, 0.02, 6).rotateX(Math.PI / 2), gA = new THREE.CylinderGeometry(0.023, 0.023, 0.005, 20).rotateX(Math.PI / 2).translate(0, 0, -0.011), tP = tornM;
    var TORN = []; const per = (X, Y) => { const o = pon(gT, tP, TAPA), a = pon(gA, tP, o); a.castShadow = false; o.position.set(X, Y, ZF + 0.0445); o.rotation.z = X * 9 + Y * 5; TORN.push([o, Math.hypot(X, Y)]); };
    for (let k = 0; k < 20; k++) { const th = mx(a0 + 0.16, a1 - 0.03, k / 19), r = paredDe((th - a0) / (a1 - a0), 0) + EP * 0.35; per(r * Math.cos(th), r * Math.sin(th)); }
    for (const y of [0.24, 0.5, 0.76]) per(x + HW + EP * 0.35, y); for (const y of [0.52, 0.77]) per(x - HW - EP * 0.35, y);
  }
  // patas y eje de detrás
  for (const s of [-1, 1]) { pon(new THREE.BoxGeometry(0.036, 0.52, 0.2).translate(s * 0.34, -0.97, -0.02), hierroN, GB); pon(new THREE.BoxGeometry(0.12, 0.52, 0.03).translate(s * 0.34, -0.97, -0.1), hierroN, GB); pon(new THREE.BoxGeometry(0.2, 0.022, 0.28).translate(s * 0.34, -1.228, -0.02), hierroN, GB);      // patas en T con su pletina
    for (const e of [-1, 1]) pon(new THREE.CylinderGeometry(0.017, 0.017, 0.018, 6).translate(s * 0.34 + e * 0.07, -1.209, 0.075), acero, GB); }
  pon(cilZ(0.13, 0.17, 0.3, ZB - 0.16), hierroN, GB); pon(cilZ(0.055, 0.055, 0.5, ZB - 0.5), acero, GB);

  // ---------------------------------------------------------------- el rodete (bronce, abierto por delante)
  const ROD = new THREE.Group(); GB.add(ROD);
  pon(cilZ(R2, R2, 0.022, ZB + 0.032, 96), [bronce, bronceD, bronceD], ROD);
  pon(cilZ(R1 * 0.75, R1 * 0.5, 0.11, ZB + 0.095, 40), bronce, ROD);
  pon(cilZ(0.045, 0.045, 0.03, ZB + 0.165, 6), acero, ROD); pon(new THREE.SphereGeometry(0.028, 20, 10).translate(0, 0, ZB + 0.185), acero, ROD);
  for (let j = 0; j < NV; j++) {
    const n = 34, pts = camino(n, u => { const r = R1 + (R2 - 0.004 - R1) * u, th = j * TAU / NV + thetaC(r), c = Math.cos(th), s = Math.sin(th), tx = c + BK * s, ty = s - BK * c, l = Math.hypot(tx, ty); return [r * c, r * s, ty / l, -tx / l]; });
    const e = i => { const u = i / (n - 1); return 0.019 * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12))); };
    pon(ponMuro(geoMuro(n), pts, e, i => -e(i), ZB + 0.04, i => mx(0.135, 0.1, i / (n - 1))), [bronce, bronceT], ROD);
  }

  // ---------------------------------------------------------------- el difusor: corona de álabes fijos (crece desde el fondo)
  const NVD = 11, DIF = new THREE.Group(); GB.add(DIF); DIF.position.z = ZB;
  const difM = MS({ color: 0xb01a11, metalness: 0.1, roughness: 0.34, envMap: ENV, envMapIntensity: 0.6, side: THREE.DoubleSide }), difT = MS({ color: 0xffc9b8, metalness: 0.75, roughness: 0.26, envMap: ENV, envMapIntensity: 1.1, emissive: 0x7a1c10 }); sinFuego(difM); sinFuego(difT);
  for (let j = 0; j < NVD; j++) {
    const n = 16, r0 = 0.485, r1 = 0.63, bk = 1.35, pts = camino(n, u => { const r = mx(r0, r1, u), th = j * TAU / NVD + bk * Math.log(r / r0), c = Math.cos(th), s = Math.sin(th), tx = c - bk * s, ty = s + bk * c, l = Math.hypot(tx, ty); return [r * c, r * s, ty / l, -tx / l]; });
    const e = i => 0.007 + 0.017 * Math.sin(Math.PI * (0.06 + 0.9 * i / (n - 1)));
    pon(ponMuro(geoMuro(n), pts, e, i => -e(i), 0, 0.2), [difM, difT], DIF);
  }

  // ---------------------------------------------------------------- el cuello de entrada (hierro → cristal) y sus bridas
  const cuelloH = MS({ color: 0x9c1711, metalness: 0.12, roughness: 0.36, normalMap: nFun, envMap: ENV, envMapIntensity: 0.6, transparent: true }); sinFuego(cuelloH);
  const CUH = pon(cilZ(0.15, 0.15, ZN - ZF - 0.02, (ZN + ZF) / 2 + 0.02, 48, true), cuelloH, GB);
  const CUV = pon(cilZ(0.145, 0.145, ZN - 0.13, (ZN + 0.13) / 2, 48, true), vidrio(0.16), GB, false); CUV.renderOrder = 31;
  pon(new THREE.TorusGeometry(0.152, 0.012, 12, 56).translate(0, 0, 0.14), acero, GB);
  const racor = new THREE.Group(); GB.add(racor); racor.position.z = ZN;
  const aro = (ri, re, h, z) => new THREE.LatheGeometry([[ri, -h / 2], [re, -h / 2], [re, h / 2], [ri, h / 2], [ri, -h / 2]].map(a => new THREE.Vector2(...a)), 48).rotateX(Math.PI / 2).translate(0, 0, z);
  pon(aro(0.142, 0.168, 0.045, -0.02), acero, racor); pon(aro(0.114, 0.16, 0.05, 0.035), acero, racor); pon(new THREE.TorusGeometry(0.166, 0.012, 10, 48), negro, racor);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; const o = pon(new THREE.BoxGeometry(0.05, 0.04, 0.08), acero, racor); o.position.set(0.18 * Math.cos(a), 0.18 * Math.sin(a), 0.01); o.rotation.z = a; }

  // ---------------------------------------------------------------- tubos: geometría sobre una curva con el radio que se quiera
  function tubo(curva, nS, nR, radio) { const g = new THREE.TubeGeometry(curva, nS, 1, nR, false), p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i <= nS; i++) { const c = curva.getPointAt(i / nS), r = radio(i / nS); for (let j = 0; j <= nR; j++) { const q = i * (nR + 1) + j; p.setXYZ(q, c.x + nn.getX(q) * r, c.y + nn.getY(q) * r, c.z + nn.getZ(q) * r); } }
    return g; }
  // agua dentro de un tubo: de 0 a uF metros; vetas que corren; espuma en la punta
  const aguaTubo = L => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false,
    uniforms: { uL: { value: L }, uF: { value: 0 }, uT: { value: 0 }, uV: { value: 1 }, uA: { value: 1 }, uK: { value: 0 }, uFan: { value: 0 }, ...UF },
    vertexShader: 'varying float vS,vW; varying vec3 vN,vE; void main(){ vS=uv.x; vW=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uL,uF,uT,uV,uA,uK,uFan; varying float vS,vW; varying vec3 vN,vE; ${GL}
      void main(){ float s=vS*uL, w=.03*sin(vW*TAU*2.+uT*9.)+.02*sin(vW*TAU*3.-uT*13.); if(s>uF+w*step(uF,uL-.01)) discard;
        vec3 nn=normalize(vN), ee=normalize(vE); float q=abs(dot(nn,ee)), m=abs(vW*2.-1.), z=s-uV*uT;
        float n=fG(vec2(m*4.+.4*fG(vec2(m*3.,z*2.)),z*2.6)), n2=fG(vec2(m*3.+5.,z*1.1)), hi=fG(vec2(m*13.+3.,z*1.25+7.)), hj=fG(vec2(m*22.+9.,z*1.9)), g=fG(vec2(m*26.,z*13.));
        vec3 c=mix(vec3(.010,.13,.36),vec3(.05,.42,.80),.12+.60*q+.42*(n2-.5)); c=mix(c,vec3(.20,.68,.95),smoothstep(.50,.78,n)*.42);           // hondo en los bordes, claro en el centro
        c=mix(c,vec3(.86,.975,1.),(smoothstep(.62,.78,hi)*.75+smoothstep(.66,.80,hj)*.45)*(.30+.70*uK));                                        // hilos de corriente
        c=mix(c,vec3(.90,.98,1.),smoothstep(.60,.80,n)*smoothstep(.52,.74,g)*(.25+.55*uK));                                                     // espuma menuda
        c+=vec3(.75,.88,.95)*pow(max(dot(nn,normalize(ee+vec3(-.35,.85,.25))),0.),60.)*.8; c+=vec3(.05,.16,.22)*pow(1.-q,3.);
        float e=smoothstep(.26,.0,uF-s)*step(uF,uL-.01); c=mix(c,vec3(.93,.99,1.),e*(.45+.5*smoothstep(.4,.62,g)));
        gl_FragColor=vec4(c,uA*mix(.94,.84,q)*(1.-uFan*smoothstep(.50,.72,vS))); }` });

  // ---------------------------------------------------------------- el mangote: alcachofa en el río → ribera → sube → recto al ojo
  const PM = [V(0.35, -1.27, 5.12), V(0.34, -1.18, 4.9), V(0.31, -0.93, 4.4), V(0.27, -0.64, 3.8), V(0.22, -0.27, 3.1), V(0.15, 0.06, 2.45), V(0.06, 0.3, 2.0), V(-0.06, 0.82, 1.64), V(-0.17, 1.42, 1.32), V(-0.215, 1.77, 0.98), V(CB.x, CB.y, 0.66), V(CB.x, CB.y, 0.4), V(CB.x, CB.y, 0.09)];
  const cM = new THREE.CatmullRomCurve3(PM, false, 'centripetal'), LM = cM.getLength();
  const NSM = 640, gM = tubo(cM, NSM, 24, u => { const s = u * LM / 0.05; return 0.1 + 0.011 * Math.pow(0.5 + 0.5 * Math.cos(s * TAU), 3); }); gM.computeVertexNormals();
  const mangO = MS({ color: 0x16181a, roughness: 0.48, metalness: 0.05 }), mangT = mangO.clone(), mangX = vidrio(0.4, [0.62, 0.76, 0.86], 0.22); mangT.transparent = true; mangT.depthWrite = false;
  sinFuego(mangO); sinFuego(mangT); const MANG = pon(gM, mangO), MANX = pon(gM, mangX, G, false); MANG.renderOrder = 11; MANX.renderOrder = 12;
  // el agua del mangote: la misma curva y sigue por el cuello hasta el rodete
  const cA = new THREE.CatmullRomCurve3([...PM.slice(0, -1), V(CB.x, CB.y, 0.1), V(CB.x, CB.y, -0.12), V(CB.x, CB.y, CB.z + 0.1)], false, 'centripetal'), LA = cA.getLength();
  let SR = 0; for (let i = 0; i <= 400; i++) if (cA.getPointAt(i / 400).y < YRIO) SR = i / 400 * LA; else break;       // hasta aquí ya hay río
  const aguaM = aguaTubo(LA), AGM = pon(tubo(cA, 260, 20, u => mx(0.088, 0.128, ss(1 - 0.44 / LA, 1 - 0.36 / LA, u))), aguaM, G, false); AGM.renderOrder = 10;
  { // alcachofa
    const a = new THREE.Group(), p = cM.getPointAt(0), d = cM.getTangentAt(0).negate(); a.position.copy(p); a.quaternion.setFromUnitVectors(V(0, 1, 0), d); G.add(a);
    pon(new THREE.CylinderGeometry(0.15, 0.13, 0.3, 28).translate(0, 0.15, 0), acero, a); for (let k = 0; k < 5; k++) pon(new THREE.TorusGeometry(0.152, 0.008, 8, 32).rotateX(Math.PI / 2).translate(0, 0.05 + k * 0.05, 0), negro, a); }

  // ---------------------------------------------------------------- el tubo de salida (cristal con bridas): boca → techo → delante
  const ZS = CB.z + (ZB + ZF) / 2, RTB = 0.115, NSO = 150, NRO = 16, YTC = 3.25;
  const cSal = d => { const x = CB.x + xdDe(d); return new THREE.CatmullRomCurve3([V(x, CB.y + YT - 0.02, ZS), V(x, 2.9, ZS), V(x, 3.08, ZS - 0.02), V(mx(x, 0.6, 0.04), 3.21, ZS - 0.12), V(mx(x, 0.6, 0.2), YTC, ZS - 0.36), V(mx(x, 0.6, 0.8), YTC, ZS - 1.0), V(0.6, YTC, ZS - 1.5), V(0.6, YTC, -4), V(0.6, YTC, -6.5), V(0.6, YTC, -8.6)], false, 'centripetal'); };
  let CS = cSal(0), LS = CS.getLength();
  const vS = vidrio(0.2), TS = pon(tubo(CS, NSO, NRO, () => RTB), vS, G, false); TS.renderOrder = 14;
  const aguaS = aguaTubo(LS), AGS = pon(tubo(CS, NSO, NRO, () => RTB * 0.86), aguaS, G, false); AGS.renderOrder = 13;
  const BR = [0.004, 0.03]; for (let z = -2.4; z > -8.7; z -= 2.05) BR.push(z);
  const BRID = BR.map(() => { const o = new THREE.Group(); G.add(o); pon(new THREE.CylinderGeometry(RTB + 0.035, RTB + 0.035, 0.03, 36), acero, o); return o; });

  // ---------------------------------------------------------------- la bomba de cebado (pistón, cilindro de cristal, volante y biela)
  const PC = V(0.86, 1.25, -0.4), GC = new THREE.Group(); GC.position.set(PC.x, 0, PC.z); G.add(GC);
  const YC = 0.955, RCg = 0.095, LB = 0.29, YCIL0 = 1.17, YCIL1 = 1.5, RCI = 0.135;
  pon(new THREE.BoxGeometry(0.42, 0.045, 0.36).translate(0, 0.8, 0), hierroN, GC);
  for (const s of [-1, 1]) { pon(new THREE.BoxGeometry(0.03, 0.42, 0.09).translate(s * 0.18, 1.0, -0.06), hierroN, GC); pon(new THREE.BoxGeometry(0.05, 0.16, 0.3).translate(s * 0.17, 0.70, 0), hierroN, GC);
    pon(cilZ(0.03, 0.03, 0.05, 0.0, 20).translate(s * 0.18, YC, -0.02).rotateY(0), amarillo, GC); for (const e of [-1, 1]) pon(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6).translate(s * 0.17, 0.829, e * 0.13), acero, GC); }
  pon(new THREE.CylinderGeometry(RCI + 0.045, RCI + 0.045, 0.035, 40).translate(0, YCIL0 - 0.012, 0), amarillo, GC);
  pon(new THREE.CylinderGeometry(RCI + 0.045, RCI + 0.045, 0.055, 40).translate(0, YCIL1 + 0.025, 0), amarillo, GC);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; const X = (RCI + 0.03) * Math.cos(a), Z = (RCI + 0.03) * Math.sin(a); pon(new THREE.CylinderGeometry(0.009, 0.009, YCIL1 - YCIL0 + 0.03, 12).translate(X, (YCIL0 + YCIL1) / 2, Z), acero, GC); pon(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10).translate(X, YCIL1 + 0.072, Z), acero, GC); pon(new THREE.CylinderGeometry(0.017, 0.017, 0.02, 6).translate(X, YCIL1 + 0.063, Z), acero, GC); }
  const CIL = pon(new THREE.CylinderGeometry(RCI, RCI, YCIL1 - YCIL0, 40, 1, true).translate(0, (YCIL0 + YCIL1) / 2, 0), vidrio(0.2), GC, false); CIL.renderOrder = 33;
  const VOL = new THREE.Group(); VOL.position.set(0, YC, 0.1); GC.add(VOL);
  pon(new THREE.TorusGeometry(0.125, 0.017, 16, 60), esmalte, VOL); pon(aro(0.139, 0.1445, 0.022, 0), acero, VOL); for (let k = 0; k < 3; k++) { const o = pon(new THREE.BoxGeometry(0.22, 0.02, 0.014), esmalte, VOL); o.rotation.z = k * TAU / 6; }
  pon(cilZ(0.03, 0.03, 0.12, -0.02, 20), acero, VOL); pon(cilZ(0.018, 0.018, 0.06, 0.03, 16).translate(0, RCg, 0), amarillo, VOL);
  const BIELA = pon(new THREE.BoxGeometry(0.034, LB, 0.02).translate(0, LB / 2, 0), acero, GC); BIELA.position.z = 0.125;
  const PIS = new THREE.Group(); GC.add(PIS);
  pon(new THREE.CylinderGeometry(RCI - 0.006, RCI - 0.006, 0.07, 40), acero, PIS); for (const y of [-0.018, 0.016]) pon(new THREE.TorusGeometry(RCI - 0.008, 0.0065, 10, 48).rotateX(Math.PI / 2).translate(0, y, 0), negro, PIS);
  const VAST = pon(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 14), acero, PIS); VAST.position.y = -0.07;
  const lampM = MS({ color: 0x223322, emissive: 0x3ddc84, emissiveIntensity: 0, roughness: 0.4 }); pon(new THREE.SphereGeometry(0.022, 16, 10).translate(0.15, 0.84, 0.18), lampM, GC, false);
  // el tubo fino: de lo alto de la centrífuga a la culata; y el escape
  const aP = 125 * Math.PI / 180, pB = r => V(CB.x + r * Math.cos(aP), CB.y + r * Math.sin(aP), CB.z + 0.05);
  const TOMA = pon(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 24), acero, G); TOMA.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(aP), Math.sin(aP), 0));
  const cFde = d => new THREE.CatmullRomCurve3([pB(0.68 + 0.09 * d), pB(0.83 + 0.09 * d), V(-0.68, 2.78, -0.3), V(-0.42, 2.86, -0.17), V(0.1, 2.87, -0.12), V(0.5, 2.8, -0.13), V(0.76, 2.5, -0.2), V(0.8, 2.1, -0.32), V(0.8, 1.75, PC.z), V(0.8, YCIL1 + 0.04, PC.z)], false, 'centripetal');
  let cF = cFde(0); const TF = pon(tubo(cF, 120, 14, () => 0.03), vidrio(0.5, [0.80, 0.92, 1.0], 0.5), G, false); TF.renderOrder = 34;
  pon(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 20).translate(-0.06, YCIL1 + 0.075, 0), acero, GC);
  const cE = new THREE.CatmullRomCurve3([V(0.93, YCIL1 + 0.04, PC.z), V(0.93, 1.66, PC.z + 0.01), V(0.95, 1.75, PC.z + 0.1), V(0.97, 1.79, PC.z + 0.26)], false, 'centripetal');
  pon(tubo(cE, 30, 14, u => 0.03 + 0.014 * ss(0.8, 1, u)), acero, G);

  // ---------------------------------------------------------------- la lámina de agua de la centrífuga (nivel, vetas del centro hacia fuera y vuelta a la voluta)
  const aguaC = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { ...UF, uN: { value: 0 }, uG: { value: 0 }, uF: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uN,uG,uF,uT; varying vec2 vP; ${GL}
      float HI(vec2 q){ return smoothstep(.60,.80,fG(q+vec2(3.1,5.7)))*.50+smoothstep(.64,.82,fG(q*vec2(1.7,1.55)+vec2(9.3,1.2)))*.32; }
      void main(){ vec2 p=vP; float q=1.-smoothstep(.96,1.,uN), yN=mix(-.86,.90,uN)+q*(.014*sin(p.x*11.+uT*5.)+.008*sin(p.x*23.-uT*7.)); if(p.y>yN||!dentroG(p,.002)) discard;
        float r=length(p), th=atan(p.y,p.x), b=th-uG+${BK.toFixed(4)}*log(max(r,${R1})/${R1}), kr=smoothstep(${R2 - 0.015},${R2 + 0.03},r), kD=smoothstep(.35,.7,uD);
        float kd=smoothstep(.02,.16,p.y)*step(abs(p.x-uC.x),${HW})*smoothstep(uC.y-.03,uC.y+.05,r);
        float n=mix(fG(vec2(b/TAU*16.,r*9.-uT*6.)), mix(fG(vec2(th/TAU*16.-uT*2.6,r*24.)), fG(vec2((th-1.35*log(max(r,.2)/.485))/TAU*32.,r*9.-uT*6.)), kD), kr); n=mix(n,fG(vec2(p.x*26.,p.y*6.-uT*9.)),kd);
        float wA=paredG(th)-r, wB=min(${HW}-abs(p.x-uC.x),p.y+.3), w=max(wA,wB);                                                    // distancia a la pared
        float hC=0., hV=0.; if(kr<1.) hC=HI(vec2(b/TAU*48.,r*4.2-uT*3.6)); if(kr>0.&&kd<1.){ hV=HI(vec2(th/TAU*32.-uT*4.8+.4*n,r*30.)); if(kD>0.) hV=mix(hV,HI(vec2((th-1.35*log(max(r,.2)/.485))/TAU*80.,r*5.-uT*4.)),kD*smoothstep(.68,.60,r)); } if(kd>0.) hV=mix(hV,HI(vec2(p.x*44.,p.y*3.2-uT*5.6)),kd);
        float h=mix(hC,hV,kr), g=fG(p*34.+vec2(uT*1.1,-uT*.7)), ca=1.-abs(2.*fG(p*9.+vec2(.5*n,uT*.5))-1.);
        vec3 c=mix(vec3(.010,.13,.37),vec3(.035,.40,.80),clamp(.10+.75*n+.16*p.y,0.,1.)); c=mix(vec3(.010,.10,.27),c,mix(.55,1.,kr));
        c*=.62+.38*smoothstep(0.,.10,w);                                                                                              // más hondo junto a la pared
        c+=vec3(.05,.17,.22)*pow(ca,5.)*(.5+.5*kr);                                                                                   // cáusticas
        c=mix(c,vec3(.42,.82,1.),smoothstep(.50,.74,n)*uF*.42); c=mix(c,vec3(.86,.975,1.),h*uF);      // corriente en hilos
        c=mix(c,vec3(.92,.985,1.),smoothstep(.58,.80,n)*smoothstep(.50,.72,g)*uF*.70);                                              // espuma
        c=mix(c,vec3(.70,.93,1.),smoothstep(.17,.09,r)*uF*.45);
        float su=smoothstep(.030,.0,yN-p.y)*q; c=mix(c,vec3(.80,.95,1.),su); c+=vec3(.10,.22,.28)*smoothstep(.16,.0,yN-p.y)*q*smoothstep(.45,.7,g);
        gl_FragColor=vec4(c,mix(.68,.90,kr)); }` });
  const LAM = pon(new THREE.PlaneGeometry(1.8, 1.8).translate(0, 0, ZA), aguaC, GB, false); LAM.renderOrder = 8;

  // ---------------------------------------------------------------- chorros (gotas alargadas) y burbujas de aire
  // estelas: cintas finas que miran a la cámara, de borde suave y afinadas por los dos extremos; la cabeza, más viva que la cola
  const NG = 420, cartel = (n, frag, o = {}) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vC; varying float vK; void main(){ vC=position.xy; mat4 M=modelViewMatrix*instanceMatrix; vec3 P=M[3].xyz, D=M[2].xyz; vK=fract(sin(dot(instanceMatrix[3].xy,vec2(12.9,78.2)))*43758.5);
      ${o.punto ? 'vec3 S=vec3(1.,0.,0.)*length(M[0].xyz), T=vec3(0.,1.,0.)*length(M[0].xyz);' : 'vec3 S=normalize(cross(D,P))*length(M[0].xyz), T=D;'} gl_Position=projectionMatrix*vec4(P+S*position.x+T*position.y,1.); }`,
    fragmentShader: 'varying vec2 vC; varying float vK; void main(){ ' + frag + ' }' }), n); m.frustumCulled = false; m.castShadow = false; m.renderOrder = o.orden; G.add(m); return m; };
  const GOT = cartel(NG, 'float v=vC.y, w=pow(max(1.-v*v,0.),.75)*mix(.45,1.,smoothstep(-1.,.5,v)), u=abs(vC.x)/max(w,.001), a=pow(max(1.-u*u,0.),1.5)*mix(.20,1.,smoothstep(-1.,.45,v))*(.62+.38*vK); if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.45,.84,1.),vec3(.95,.99,1.),a),a);', { orden: 9 });
  // burbujas: solo el borde y dos brillos; el vaho del escape, suave
  const NU = 150, BUR = cartel(NU, 'float r=length(vC); if(r>1.) discard; float z=sqrt(1.-r*r), b=smoothstep(.55,.95,r)*(1.-smoothstep(.95,1.,r)*.5), h=smoothstep(.30,.12,length(vC-vec2(-.38,.42))), k=smoothstep(.34,.0,length((vC-vec2(.30,-.46))*vec2(1.,1.7)))*.6; gl_FragColor=vec4(mix(vec3(.72,.90,1.),vec3(1.),max(h,b*.6)),clamp(.16+.72*b*(.7+.3*vC.y)+h+k,0.,1.));', { punto: true, orden: 35 });
  const PUF = cartel(48, 'float r=length(vC), a=pow(max(1.-r*r,0.),1.6); if(a<.01) discard; float n=.5+.5*sin(vC.x*5.+vK*40.)*sin(vC.y*4.3-vK*31.); gl_FragColor=vec4(vec3(.84,.90,.96),a*(.24+.26*n));', { punto: true, orden: 36 });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _z = V(0, 0, 1), _p = V(0, 0, 0), _d = V(0, 0, 0);
  // carriles (líneas de corriente, no se cruzan). A · voluta: del rodete a la pared y todas giran con él hasta la boca.
  // B · difusor: salen entre los álabes fijos y suben por los dos lados a la boca del centro.
  const NCA = 9, NCB = NVD, REF = [[], []]; let CARR = [];
  const curvaH = (L, P0, T0, P1, T1, n) => { for (let k = 1; k <= n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, e = u3 - u2; L.push([a * P0[0] + b * T0[0] + c * P1[0] + e * T1[0], a * P0[1] + b * T0[1] + c * P1[1] + e * T1[1]]); } };
  function carrilA(i, d) {
    const [a0, a1] = angDe(d), x = xdDe(d), fi = mx(0.02, 0.88, (i + 0.5) / NCA), L = [], n = 60, th0 = mx(a0, a1, fi), th1 = Math.max(th0 + 0.05, a1 - 0.5);
    for (let k = 0; k <= n; k++) { const th = mx(th0, th1, k / n), f = (th - a0) / (a1 - a0), Rw = paredDe(f, d) - 0.035, ri = R2 + 0.02, r = Rw - (Rw - ri) * cl(fi / f); L.push([r * Math.cos(th), r * Math.sin(th)]); }
    const e = L[n], r = Math.hypot(e[0], e[1]), xF = x + HW - 0.04 - 0.2 * fi, yb = Math.min(YT - 0.1, paredDe(1, d) * Math.sin(a1) + 0.08), l = Math.hypot(xF - e[0], yb - e[1]);
    curvaH(L, e, [-e[1] / r * l, e[0] / r * l], [xF, yb], [0, l], 14); L.push([xF, YT + 0.02]); return L;
  }
  function carrilB(i, d) {
    const [a0, a1] = angDe(d), x = xdDe(d), bajo = Math.PI * 1.5, L = [], ang = q => (i + 0.5) * TAU / NVD + 1.35 * Math.log(q / 0.485);
    const vu = a => { a = (a - a0) % TAU; return a0 + (a < 0 ? a + TAU : a); }, pared = th => paredDe(cl((th - a0) / (a1 - a0)), d);
    const th0 = vu(ang(0.64)), re = Math.min(0.645, pared(th0) - 0.05), izq = th0 < bajo;
    for (let k = 0; k <= 18; k++) { const q = mx(R2 + 0.01, re, k / 18), a = ang(q); L.push([q * Math.cos(a), q * Math.sin(a)]); }
    const lado = izq ? -1 : 1, tope = izq ? a0 : a1, gi = cl((th0 - bajo) / (tope - bajo), 0.001, 1), xF = x + lado * (0.108 - 0.09 * gi);
    if (th0 < a1 - 0.02 && gi < 0.93) {
      const rT = pared(tope) - 0.022 - 0.045 * gi, thE = (izq ? Math.acos(cl(xF / rT, -1, 1)) : TAU + Math.acos(cl(xF / rT, -1, 1))) - lado * 0.09, n = 40;
      for (let k = 1; k <= n; k++) { const th = mx(th0, thE, k / n), g = Math.max(gi, (th - bajo) / (tope - bajo)), rr = pared(th) - 0.022, r = rr - (rr - Math.min(re, rr)) * cl(gi / g) * 0.9; L.push([r * Math.cos(th), r * Math.sin(th)]); }
      const e = L[L.length - 1], r = Math.hypot(e[0], e[1]), y1 = e[1] + 0.1; curvaH(L, e, [-e[1] / r * lado * 0.08, e[0] / r * lado * 0.08], [xF, y1], [0, 0.12], 8); L.push([xF, YT + 0.02]);
    } else { const e = L[L.length - 1], xx = cl(e[0], x - 0.1, x + 0.1); curvaH(L, e, [0, 0.08], [xx, Math.min(YT - 0.04, e[1] + 0.12)], [0, 0.08], 6); L.push([xx, YT + 0.02]); }
    return L;
  }
  const largos = L => { const S = [0]; for (let k = 1; k < L.length; k++) S.push(S[k - 1] + Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1])); return S; };
  for (let i = 0; i < NCA; i++) { const T = largos(carrilA(i, 0)).pop(); REF[0].push([T, Math.max(3, Math.round(T / 0.21))]); }
  for (let i = 0; i < NCB; i++) { const T = largos(carrilB(i, 1)).pop(); REF[1].push([T, Math.max(3, Math.round(T / 0.21))]); }
  function haceCarriles(d) {
    CARR = []; const kA = 1 - ss(0.22, 0.46, d), kB = ss(0.5, 0.76, d);
    for (const [q, nC, w, fn] of [[0, NCA, kA, carrilA], [1, NCB, kB, carrilB]]) if (w > 0.01) for (let i = 0; i < nC; i++) { const L = fn(i, d), S = largos(L); CARR.push({ L, S, T: S[S.length - 1], T0: REF[q][i][0], n: REF[q][i][1], w, i, q, z: rnd(i * 7.7 + 0.2) }); }
  }
  const enCarril = (C, s) => { let a = 0, b = C.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (C.S[m] <= s) a = m; else b = m; } const k = (s - C.S[a]) / (C.S[b] - C.S[a] || 1), p = C.L[a], q = C.L[b]; _p.set(mx(p[0], q[0], k), mx(p[1], q[1], k), C.z); _d.set(q[0] - p[0], q[1] - p[1], 0).normalize(); };

  // ---------------------------------------------------------------- flechas: cintas planas (plano de la bomba) con borde blanco; la axial, en 3D
  function cinta(col, w, orden) {
    const N = 40, mk = (c, extra, ro) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(((N + 1) * 2 + 3) * 3), 3)); const I = []; for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const h = (N + 1) * 2; I.push(h, h + 1, h + 2); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); m.renderOrder = ro; m.frustumCulled = false; GB.add(m); return { m, g, extra }; };
    const capas = [mk(0xffffff, 0.013, orden), mk(col, 0, orden + 1)];
    return { pinta(f, k, a, z = ZF + 0.03) {        // f(u 0–1) → [x, y]; k: hasta dónde llega; a: opacidad
      const on = a > 0.004 && k > 0.02; capas.forEach(c => { c.m.visible = on; c.m.material.opacity = a; }); if (!on) return;
      const M = 80, P = []; for (let i = 0; i <= M; i++) P.push(f(k * i / M)); const S = [0]; for (let i = 1; i <= M; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const T = S[M], hl = Math.min(w * 2.1, T * 0.75), en = s => { let i = 0; while (i < M - 1 && S[i + 1] < s) i++; const u = (s - S[i]) / (S[i + 1] - S[i] || 1); const x = mx(P[i][0], P[i + 1][0], u), y = mx(P[i][1], P[i + 1][1], u); let tx = P[i + 1][0] - P[i][0], ty = P[i + 1][1] - P[i][1]; const l = Math.hypot(tx, ty) || 1; return [x, y, tx / l, ty / l]; };
      for (const c of capas) { const p = c.g.attributes.position, e = c.extra, sF = T - hl;
        for (let i = 0; i <= N; i++) { const [x, y, tx, ty] = en(i === 0 ? 0 : sF * i / N), h = w / 2 + e, x0 = i === 0 ? x - tx * e : x, y0 = i === 0 ? y - ty * e : y; p.setXYZ(i * 2, x0 - ty * h, y0 + tx * h, z); p.setXYZ(i * 2 + 1, x0 + ty * h, y0 - tx * h, z); }
        const [bx, by] = en(sF), [px, py] = en(T); let tx = px - bx, ty = py - by; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const h = w * 1.15 + e * 1.7, q = (N + 1) * 2;
        p.setXYZ(q, bx - tx * e - ty * h, by - ty * e + tx * h, z); p.setXYZ(q + 1, bx - tx * e + ty * h, by - ty * e - tx * h, z); p.setXYZ(q + 2, px + tx * e * 2.2, py + ty * e * 2.2, z); p.needsUpdate = true; }
    } };
  }
  const AXI = new THREE.Group(); GB.add(AXI);
  const mAx = (c, ro) => new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false });
  const axC = mAx(0x2f8dff), axB = mAx(0xffffff);
  { const LG = 0.78, hl = 0.26, f = (rr, rh, e, m, ro) => { const s = new THREE.Shape(); s.moveTo(-rr, LG + e); s.lineTo(rr, LG + e); s.lineTo(rr, hl + 0); s.lineTo(rh, hl + (e ? e * 0.6 : 0)); s.lineTo(0, -e * 2); s.lineTo(-rh, hl + (e ? e * 0.6 : 0)); s.lineTo(-rr, hl); s.closePath(); return s; };
    // dos planos cruzados (se ve ancha desde cualquier lado) + punta
    for (const g of [0, 1]) { for (const [e, m, ro] of [[0.016, axB, 58], [0, axC, 59]]) { const o = new THREE.Mesh(new THREE.ShapeGeometry(f(0.062 + e, 0.165 + e * 1.6, e)).rotateX(Math.PI / 2).rotateZ(g * Math.PI / 2), m); o.renderOrder = ro + 0; AXI.add(o); } } }
  const FC = Array.from({ length: 6 }, () => cinta(0xff8a1f, 0.062, 52)), FT = cinta(0x22d3ff, 0.085, 54), FR = cinta(0xff3b30, 0.085, 56);

  // ---------------------------------------------------------------- fotograma
  let dPrev = -1; const EST = { d: 0 };
  function geoDe(d) {
    if (Math.abs(d - dPrev) < 1e-5) return; dPrev = d; { const [a0, a1] = angDe(d); UF.uD.value = d; UF.uC.value.set(xdDe(d), mx(RT0, RD, d), mx(RT1, RD, d)); UF.uAn.value.set(a0, a1 - a0); }
    ponMuro(gCar, caminoCarcasa(d), EP, 0, ZB - 0.03, i => (i < ND ? ZF - 0.004 : ZF));   // en la lengüeta se cruzan dos muros: uno, 4 mm más atrás (en el mismo plano parpadeaban)
    haceCarriles(d);
    TOMA.position.copy(pB(0.735 + 0.09 * d)); cF = cFde(d); TF.geometry.dispose(); TF.geometry = tubo(cF, 120, 14, () => 0.03);
    CS = cSal(d); LS = CS.getLength();
    for (const [o, r] of [[TS, RTB], [AGS, RTB * 0.86]]) { o.geometry.dispose(); o.geometry = tubo(CS, NSO, NRO, () => r); }
    aguaS.uniforms.uL.value = LS;
    BR.forEach((b, i) => { let u; if (b > 0) u = b; else { u = 0; for (let k = 0; k <= 200; k++) if (CS.getPointAt(k / 200).z <= b) { u = k / 200; break; } } const p = CS.getPointAt(cl(u)), t = CS.getTangentAt(cl(u)); BRID[i].position.copy(p); BRID[i].quaternion.setFromUnitVectors(V(0, 1, 0), t); });
    DIF.visible = d > 0.6; DIF.scale.z = Math.max(0.001, ss(0.6, 0.97, d));
  }
  const pon1 = (im, i, x, y, z, dx, dy, dz, w, l) => { _d.set(dx, dy, dz); if (_d.lengthSq() < 1e-9) _d.set(0, 0, 1); _q.setFromUnitVectors(_z, _d.normalize()); _s.set(w, w, l); _p.set(x, y, z); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); };

  function update(t, S = {}) {
    const s = { abre: 0, ceb: 0, giroCeb: 0, sube: 0, nivel: 0, giro: 0, flujo: 0, axial: 0, centri: 0, tang: 0, radial: 0, dif: 0, ...S };
    const d = cl(s.dif); EST.d = d; geoDe(d);
    // la tapa: se abre desde el cuello hacia fuera
    const ab = ss(0, 1, s.abre); uIris.value = mx(0.15, 1.32, ab); TAPA.visible = s.abre < 0.999; TORN.forEach(([o, r]) => { o.visible = r > uIris.value; });
    cuelloH.opacity = 1 - ss(0.0, 0.5, s.abre); cuelloH.depthWrite = cuelloH.opacity > 0.99; CUH.visible = cuelloH.opacity > 0.01; CUV.visible = s.abre > 0.02; CRISTAL.visible = s.abre > 0.3;
    ROD.rotation.z = s.giro;
    // el mangote
    const xr = cl(s.mang ?? Math.max(ss(0, 0.35, s.ceb), ss(0, 0.02, s.sube), ss(0, 0.1, s.flujo)));
    MANG.material = xr > 0.004 ? mangT : mangO; MANG.visible = xr < 0.996; mangT.opacity = 1 - xr; MANX.visible = xr > 0.004;
    const fan = cl(s.fan ?? Math.max(s.centri, s.tang, s.radial, ss(0, 0.3, d) * s.flujo)); mangX.uniforms.uO.value = xr * mx(0.4, 0.2, fan); aguaM.uniforms.uFan.value = 0.62 * fan;
    AGM.visible = xr > 0.004; const uM = aguaM.uniforms; uM.uF.value = s.sube >= 0.999 ? LA + 1 : mx(SR, LA, cl(s.sube)); uM.uT.value = t; uM.uA.value = xr; uM.uV.value = 1.1 + 1.5 * s.flujo; uM.uK.value = Math.max(0.35 * ss(0, 0.05, s.sube), s.flujo);
    // la salida
    const te = cl(s.techo ?? s.flujo); AGS.visible = te > 0.004; const uS = aguaS.uniforms; uS.uF.value = te >= 0.999 ? LS + 1 : te * LS; uS.uT.value = t; uS.uV.value = 3.4; uS.uK.value = 1; uS.uA.value = 1;
    // el agua de la centrífuga
    LAM.visible = s.nivel > 0.004; const uC = aguaC.uniforms; uC.uN.value = cl(s.nivel); uC.uG.value = s.giro; uC.uF.value = cl(s.flujo); uC.uT.value = t;
    // el cebado
    const th = s.giroCeb, py = YC + RCg * Math.cos(th), pxx = -RCg * Math.sin(th), yP = py + Math.sqrt(LB * LB - pxx * pxx);
    VOL.rotation.z = th; BIELA.position.x = pxx; BIELA.position.y = py; BIELA.rotation.z = Math.atan2(pxx, yP - py); PIS.position.y = yP + 0.05; lampM.emissiveIntensity = 2.2 * s.ceb; amarillo.emissiveIntensity = 1 + 3 * s.ceb;
    // chorros
    let i = 0; const f = cl(s.flujo);
    if (f > 0.01) {
      for (let k = 0; k < 26 && i < NG; k++) { const u = fr(t * 1.5 + rnd(k)), a = rnd(k + 0.5) * TAU, r = 0.09 * Math.sqrt(rnd(k + 0.7)); pon1(GOT, i++, CB.x + r * Math.cos(a), CB.y + r * Math.sin(a), mx(0.62, CB.z + 0.12, u), 0, 0, -1, 0.0085 * f, 0.075 * f); }        // por el cuello
      for (let c = 0; c < NV; c++) for (let l = 0; l < 3; l++) for (let k = 0; k < 5 && i < NG; k++) {         // entre los álabes, en tres filas, del centro hacia fuera
        const u = fr(t * 1.25 + (k + l / 3 + 0.12 * rnd(c * 13 + k * 3 + l)) / 5), r = mx(0.10, R2 + 0.005, Math.pow(u, 1.2)), a = s.giro + (c + 0.25 + 0.25 * l) * TAU / NV + thetaC(Math.max(r, R1)), da = r > R1 ? -BK : 0;
        const cc = Math.cos(a), sn = Math.sin(a), e = f * ss(0, 0.12, u) * (1 - ss(0.93, 1, u)); if (e > 0.02) pon1(GOT, i++, CB.x + r * cc, CB.y + r * sn, CB.z + 0.085, cc - sn * da, sn + cc * da, 0, 0.0112 * e * (0.7 + 0.5 * u), (0.044 + 0.062 * u) * e); }
      for (const C of CARR) for (let k = 0; k < C.n && i < NG; k++) { const u = fr(t * 1.9 / C.T0 + (k + 0.3 * rnd(k + C.i * 9.1)) / C.n + C.z); enCarril(C, u * C.T); const x = _p.x, y = _p.y, dx = _d.x, dy = _d.y, e = f * C.w * ss(0, 0.05, u); if (e > 0.02) pon1(GOT, i++, CB.x + x, CB.y + y, CB.z + 0.078 + C.z * 0.012, dx, dy, 0, (C.q ? 0.0092 : 0.0108) * e, (C.q ? 0.084 : 0.112) * e); }
    }
    GOT.count = i; GOT.instanceMatrix.needsUpdate = true; GOT.visible = i > 0;
    // el aire: dentro de la centrífuga hacia el tubo fino, por el tubo, en la cámara del pistón y por el escape
    let j = 0, jp = 0; const c = cl(s.ceb), fa = th / TAU, yN = mx(-0.86, 0.9, cl(s.nivel));
    if (c > 0.01) {
      const aire = c * (1 - ss(0.86, 0.99, s.nivel));
      if (aire > 0.01) for (let k = 0; k < 44; k++) { const a = rnd(k + 9.1) * TAU, r0 = 0.12 + 0.4 * Math.sqrt(rnd(k + 9.4)), hx = r0 * Math.cos(a), hy = r0 * Math.sin(a), q = fr(fa * 0.42 + rnd(k + 9.7)), e = q * q; const tx = 0.62 * Math.cos(aP), ty = 0.62 * Math.sin(aP), x = mx(hx, tx, e), y = mx(hy, ty, e); if (y < yN + 0.02) continue;
        const w = (0.012 + 0.017 * rnd(k + 9.9)) * aire * ss(0, 0.12, q) * (1 - 0.35 * e); pon1(BUR, j++, CB.x + x, CB.y + y, CB.z + 0.12, 0, 0, 1, w, w); }
      if (aire > 0.01) for (let k = 0; k < 26; k++) { const q = fr(fa * 0.5 + k / 26), p = cF.getPointAt(q), w = (0.013 + 0.006 * rnd(k + 20.2)) * aire; pon1(BUR, j++, p.x, p.y, p.z, 0, 0, 1, w, w); }
      const y0 = yP + 0.1, hC = Math.max(0.02, YCIL1 - 0.01 - y0);
      if (aire > 0.01) for (let k = 0; k < 22; k++) { const a = rnd(k + 30.1) * TAU, r = (RCI - 0.035) * Math.sqrt(rnd(k + 30.4)), w = (0.011 + 0.012 * rnd(k + 30.8)) * aire * ss(0.0, 0.06, hC); pon1(BUR, j++, PC.x + r * Math.cos(a), y0 + hC * rnd(k + 30.6), PC.z + r * Math.sin(a), 0, 0, 1, w, w); }
      if (aire > 0.01) { const pe = cE.getPointAt(1); for (let k = 0; k < 40; k++) { const g = k % 2, q = fr(fa - 0.25 - 0.3 * rnd(k + 40.2)) + g, v = q / 2; if (fa < g) continue; const w = (0.014 + 0.02 * rnd(k + 40.5)) * aire * ss(0, 0.06, v) * (1 - ss(0.6, 1, v)); pon1(PUF, jp++, pe.x + (rnd(k + 40.7) - 0.5) * 0.26 * v + 0.05 * v, pe.y + 0.02 + 0.62 * v, pe.z + 0.05 + 0.42 * Math.sqrt(v) * (0.6 + 0.6 * rnd(k + 40.9)), 0, 0, 1, w * (1.6 + 3.4 * v), 1); } }
    }
    BUR.count = j; BUR.instanceMatrix.needsUpdate = true; BUR.visible = j > 0; PUF.count = jp; PUF.instanceMatrix.needsUpdate = true; PUF.visible = jp > 0;
    // flechas
    const ka = cl(s.axial); AXI.visible = ka > 0.004; axC.opacity = axB.opacity = ss(0, 0.5, ka); AXI.position.z = 0.13 + 0.32 * (1 - ss(0, 1, ka)) + 0.035 * (0.5 + 0.5 * Math.sin(t * 5.2));
    for (let k = 0; k < 6; k++) { const a0 = (k + 0.5) * TAU / 6 + 0.1, dz = 0.022 * (0.5 + 0.5 * Math.sin(t * 6 - 0.0)); FC[k].pinta(u => { const r = mx(0.185, 0.6, u) + dz, a = a0 + 0.42 * u; return [r * Math.cos(a), r * Math.sin(a)]; }, ss(0, 1, s.centri), ss(0, 0.35, s.centri), ZF + 0.03); }
    { const kt = cl(s.tang) * (1 - ss(0.05, 0.4, d)), rr = 0.69, L1 = 1.35 * rr, L2 = 0.98, LT = L1 + L2; FT.pinta(u => { const q = u * LT; if (q < L1) { const a = -1.35 + q / rr; return [rr * Math.cos(a), rr * Math.sin(a)]; } return [rr, q - L1]; }, ss(0, 1, kt), ss(0, 0.3, kt)); }
    { const kr = cl(s.radial) * ss(0.6, 0.95, d); FR.pinta(u => [0, mx(0.17, 1.0, u)], ss(0, 1, kr), ss(0, 0.3, kr)); }
  }
  function ancla(n) {
    const d = EST.d, x = CB.x + xdDe(d);
    switch (n) {
      case 'rio': return cM.getPointAt(cl(SR / LM));
      case 'mangote': return cM.getPointAt(0.52);
      case 'ojo': return V(CB.x, CB.y, 0.05);
      case 'rodete': return V(CB.x + 0.3 * Math.cos(2.5), CB.y + 0.3 * Math.sin(2.5), CB.z + 0.12);
      case 'cebado': return V(PC.x, YCIL1 + 0.05, PC.z + 0.18);
      case 'piston': return V(PC.x, 1.34, PC.z + 0.14);
      case 'boca': return V(x, CB.y + YT, CB.z + ZF);
      case 'difusor': return V(CB.x + 0.58 * Math.cos(3.6), CB.y + 0.58 * Math.sin(3.6), CB.z + ZF);
      case 'techo': return V(0.6, YTC, -4.0);
      default: return CB.clone();
    }
  }
  update(0, {});
  return { G, update, ancla, CB: CB.clone(), curvaMangote: cM, get curvaSalida() { return CS; }, get largoSalida() { return LS; } };
}
