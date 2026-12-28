// LA BANQUETA AISLANTE (la estrella del vídeo) y LA ALFOMBRA AISLANTE. Medidas: sitios.js (BANQUETA, ALFOMBRA). Todo es función pura de lo que se le pasa a pon().
//   const K = makeBanqueta(THREE, R, B)  → { G, pon({ suelo: 0–1, botas: [[x, z, yaw°, k]…], luz: [k×4], tablero: k, baja }), patas: [[x,y,z]×4], tablero: { y, bajo, canto, medio }, camino(i, ang°) → [[x,y,z]…], asas: { L, R, F, B }, MAT }
//   const A = makeAlfombra(THREE, R, B)  → { G, pon({ rollo: 0–1, botas, suelo }), encima, bulto(rollo) → { x, r }, enRollo: { r, largo, matriz(p, eje, gira) } }
//     BAJO EL BRAZO: A.pon({ rollo: 1, suelo: 0 }); A.G.matrixAutoUpdate = false; A.G.matrix.copy(A.enRollo.matriz(p, eje))   p: centro del rollo, eje: a lo largo de él (mundo); gira: vuelta sobre su eje (grados). A ras de suelo otra vez: matrixAutoUpdate = true
// luz: la corriente que TANTEA las patas (orden de K.patas), 0–1 = hasta dónde ha llegado el resplandor (0 = apagado). Sube desde el suelo; con baja: true baja desde el tablero. tablero: 0–1, se abre por encima del tablero desde los pies. Es luz pintada en la propia pieza: no alumbra nada más.
// Marco de la banqueta: el origen, en el suelo, en el centro; +Z, el lado de la placa. En el sitio: G.position.set(BANQUETA.x, 0, BANQUETA.z); G.rotation.y = BANQUETA.yaw. La alfombra: origen en el suelo, en su centro.
// botas: dónde hay una suela apoyada (en el MUNDO): x, z del centro de la suela, hacia dónde mira la punta (yaw como en sitios.js) y k 0–1 (0 = en el aire). Solo oscurece el contacto. suelo: 0 si la llevan en la mano (quita su sombra de contacto).
import { BANQUETA as BQ, ALFOMBRA as AL, cl, mx, sm, h1, h2 } from './sitios.js';
import { ruidoT, ruidoTex } from './pertiga_kit.js';

const TAU = Math.PI * 2, GR = Math.PI / 180;
const RUIDO = ruidoT('qNb') + ' float qN(vec3 x){ return qNb(mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*x); }';
// el contacto de las suelas: 1 = libre, 0 = debajo de la bota. La suela que APOYA de verdad: 0,22 × 0,10 m (tacón de 0,084 y cintura más estrecha), con un borde de 7 mm. x, z: el centro de la suela, 0,068 m por delante del punto de C.pie
const BOTAS = `
uniform vec4 uBot[2];
float suelas(vec2 w){ float k=1.; for(int i=0;i<2;i++){ vec4 b=uBot[i]; if(b.w<=0.) continue; vec2 d=w-b.xy; float s=sin(b.z), c=cos(b.z); vec2 q=vec2(d.x*c-d.y*s, d.x*s+d.y*c-SUELA_Z); float an=mix(.042,.050,smoothstep(-.03,.03,q.y))-.006*exp(-pow((q.y+.018)/.022,2.)); vec2 e=abs(q)-vec2(an-.034,.110-.034); float l=length(max(e,0.))+min(max(e.x,e.y),0.)-.034; k*=1.-b.w*(1.-smoothstep(-.001,.0065,l)); } return k; }`.replace('SUELA_Z', '.0');
const uBotas = THREE => ({ value: [new THREE.Vector4(), new THREE.Vector4()] }), ponBotas = (u, L = []) => { for (let i = 0; i < 2; i++) { const b = L && L[i]; b ? u.value[i].set(b[0], b[1], (b[2] || 0) * GR, cl(b[3] ?? 1)) : u.value[i].set(0, 0, 0, 0); } };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ====================================================================== LA BANQUETA
const ALTO = BQ.alto, MED = BQ.lado / 2, BAJO = ALTO - 0.033, PATA = 0.180, RC = 0.0265, FMAX = 0.0520, FMIN = 0.0405, Y0 = 0.0470, PASO = 0.0226, NF = 9;    // BAJO: 237 mm libres bajo la plataforma (la de catálogo de 45 kV). Nueve faldones, uno grande y uno chico
const FALDON = Array.from({ length: NF }, (_, i) => ({ y: Y0 + i * PASO, r: i % 2 ? FMIN : FMAX }));
// perfil de una pata [r, y, taco 0/1], de abajo a arriba
function perfil() {
  const P = [[0.0005, 0.0000, 1], [0.0325, 0.0000, 1], [0.0350, 0.0022, 1], [0.0352, 0.0095, 1], [0.0336, 0.0108, 1], [0.0336, 0.0128, 1], [0.0349, 0.0141, 1], [0.0345, 0.0212, 1], [0.0330, 0.0240, 1], [0.0300, 0.0252, 1], [0.0300, 0.0252, 0], [0.0330, 0.0258, 0], [0.0336, 0.0282, 0], [0.0326, 0.0308, 0], [0.0278, 0.0335, 0], [RC, 0.0360, 0]];
  for (const f of FALDON) { const { y, r } = f; P.push([RC, y - 0.0082, 0], [RC + 0.0042, y - 0.0052, 0], [r - 0.0062, y - 0.0040, 0], [r - 0.0002, y - 0.0028, 0], [r, y - 0.0006, 0], [r - 0.0018, y + 0.0010, 0], [mx(RC, r, 0.40), y + 0.0010 + (r - RC) * 0.6 * 0.30, 0], [RC + 0.0022, y + 0.0074 + (r - 0.04) * 0.1, 0], [RC, y + 0.0112, 0]); }
  P.push([RC, BAJO - 0.0012, 0], [RC + 0.004, BAJO + 0.0005, 0], [0.0345, BAJO + 0.0010, 0]); return P;
}
const PERFIL = perfil();
class Malla {      // una sola geometría para todo: posición, normal, color y aK = (luz del cielo que le llega, canto gastado, qué es: 0 plástico naranja · 1 pata · 2 goma, 0,5 = echa sombra · 0,1 taco · 0 nervio)
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  v(p, n, c, k) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.k.push(...k); return this.p.length / 3 - 1; }
  cuadro(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo(THREE) { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aK', f(this.k, 4)); g.setIndex(this.i); return g; }
}
// contorno cuadrado de esquinas redondas, metido «q» hacia dentro: [x, z, nx, nz]
function contorno(q, nEsq = 9, R0 = 0.046) { const L = [], r = Math.max(0.004, R0 - q), c = MED - R0 + (R0 - q - r); for (let e = 0; e < 4; e++) { const [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][e]; for (let j = 0; j <= nEsq; j++) { const a = (e + j / nEsq) * Math.PI / 2; L.push([sx * c + r * Math.cos(a), sz * c + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } } return L; }

// la huella de una bota: el taco de la suela, a medias. 240 × 640 px = 0,12 × 0,32 m, la punta hacia abajo del lienzo (+Z)
function sello(sem, col) { const [d, y] = lienzo(240, 640), M = 2; y.translate(120, 320); y.fillStyle = '#fff'; const ancho = v => (v < -0.02 ? 0.036 : v < 0.05 ? mx(0.034, 0.048, (v + 0.02) / 0.07) : 0.048) * Math.sqrt(1 - Math.pow(Math.abs(v) / 0.153, 6)) * 1000 * M;
    for (let k = -14; k <= 14; k++) { if (k === -4 || k === -3 || k === -5) continue; const v = k * 0.0103, w = ancho(v); if (!(w > 8)) continue; y.save(); y.beginPath(); y.rect(-w, v * 1000 * M - 6.4, 2 * w, 12.8); y.clip(); for (let q = -4; q <= 4; q++) { y.beginPath(); const X = q * 27 + (k & 1 ? 13 : 0); y.moveTo(X - 10, v * 2000 - 6); y.lineTo(X + 7, v * 2000 - 6); y.lineTo(X + 11, v * 2000 + 6); y.lineTo(X - 6, v * 2000 + 6); y.fill(); } y.restore(); }
    y.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 150; q++) { y.fillStyle = `rgba(0,0,0,${0.25 + 0.7 * h1(q + sem)})`; y.beginPath(); y.ellipse(240 * h1(q * 1.3 + sem) - 120, 640 * h1(q * 2.1 + sem) - 320, 6 + 30 * h1(q + sem + 0.5), 4 + 14 * h1(q + sem + 0.7), 3 * h1(q), 0, TAU); y.fill(); }
    y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(-120, -320, 240, 640); return d; }
function pintaSuciedad(HUELLA) {      // R: tierra y polvo · G: plástico blanqueado por el roce · B: rozaduras negras de goma. 1024 px = 0,50 m
  const N = 1024, [c, x] = lienzo(N, N), px = v => (v / BQ.lado + 0.5) * N, m = N / BQ.lado; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter';
  const borron = (a, b, r, col, s = 1, g = 0) => { x.save(); x.translate(px(a), px(b)); x.rotate(g); x.scale(1, s); const d = x.createRadialGradient(0, 0, 0, 0, 0, r * m); d.addColorStop(0, col); d.addColorStop(0.55, col.replace(/[\d.]+\)$/, q => parseFloat(q) * 0.55 + ')')); d.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = d; x.fillRect(-r * m, -r * m, 2 * r * m, 2 * r * m); x.restore(); };
  for (const h of HUELLA) { const a = -h[2] * GR; borron(h[0], h[1], 0.165, 'rgba(80,120,0,0.75)', 0.46, a + Math.PI / 2); borron(h[0], h[1], 0.12, 'rgba(0,110,0,0.6)', 0.42, a + Math.PI / 2); }
  for (let i = 0; i < 26; i++) borron(mx(-0.24, 0.24, h1(i + 3)), mx(-0.24, 0.24, h1(i * 1.7 + 11)), 0.02 + 0.06 * h1(i + 40), `rgba(${40 + 70 * h1(i + 9) | 0},0,0,0.5)`, 0.4 + 0.5 * h1(i + 70), 3 * h1(i + 5));
  // la tierra se junta contra el reborde
  x.strokeStyle = 'rgba(120,0,0,0.28)'; for (const w of [34, 20, 9]) { x.lineWidth = w; x.strokeRect(px(-0.226), px(-0.226), 0.452 * m, 0.452 * m); }
  // huellas de verdad: el taco de la suela, a medias, con las veces que se ha subido alguien
  const huella = (hx, hz, yaw, f, sem) => { x.save(); x.globalAlpha = f; x.translate(px(hx), px(hz)); x.rotate(-yaw * GR); x.scale(m / 2000, m / 2000); x.drawImage(sello(sem, 'rgb(150,20,0)'), -120, -320); x.restore(); };
  HUELLA.forEach((h, i) => { huella(h[0] + 0.012, h[1] + 0.006, h[2] + 5, 0.95, 7 + i * 31); huella(h[0] - 0.03, h[1] - 0.02 + 0.03 * i, h[2] - 14 + 20 * i, 0.5, 90 + i * 17); }); huella(0.02, 0.10, -8, 0.42, 300); huella(-0.10, 0.09, 12, 0.34, 330);
  // rozaduras negras de la suela y arañazos blancos
  for (let i = 0; i < 24; i++) { const a = mx(-0.2, 0.2, h1(i * 3.1)), b = mx(-0.2, 0.2, h1(i * 5.3 + 2)), g = -100 * GR + 1.4 * (h1(i + 8) - 0.5), l = 0.012 + 0.045 * h1(i + 21); x.strokeStyle = `rgba(0,0,${120 + 130 * h1(i) | 0},${0.35 + 0.4 * h1(i + 2)})`; x.lineWidth = 2 + 7 * h1(i + 5) ** 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px(a), px(b)); x.quadraticCurveTo(px(a + l * 0.5 * Math.cos(g) + 0.004), px(b + l * 0.5 * Math.sin(g) + 0.004), px(a + l * Math.cos(g)), px(b + l * Math.sin(g))); x.stroke(); }
  for (let i = 0; i < 90; i++) { const a = mx(-0.24, 0.24, h1(i * 2.7 + 50)), b = mx(-0.24, 0.24, h1(i * 4.9 + 51)), g = 6 * h1(i + 52), l = 0.01 + 0.07 * h1(i + 53) ** 2; x.strokeStyle = `rgba(0,${110 + 120 * h1(i + 54) | 0},0,0.6)`; x.lineWidth = 0.7 + 1.1 * h1(i + 55); x.beginPath(); x.moveTo(px(a), px(b)); x.lineTo(px(a + l * Math.cos(g)), px(b + l * Math.sin(g))); x.stroke(); }
  return c;
}
function pintaPlaca() {      // arriba, la placa (0,300 × 0,050 m); abajo, la marca impresa del canto
  const [c, x] = lienzo(1024, 256), W = 1536, H = 256; x.scale(1024 / 1536, 256 / 384); x.textBaseline = 'alphabetic';
  const caja = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  caja(2, 2, W - 4, H - 4, 22); x.fillStyle = '#98958b'; x.fill(); x.save(); x.clip();
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${h1(i) > 0.5 ? '255,255,255' : '70,66,58'},0.035)`; x.fillRect(0, H * h1(i + 7), W, 1 + 2 * h1(i + 9)); }
  caja(14, 14, W - 28, H - 28, 14); x.strokeStyle = '#1b1b1c'; x.lineWidth = 5; x.stroke();
  caja(1146, 34, 330, 188, 12); x.fillStyle = '#1b1b1c'; x.fill(); x.fillStyle = '#b9b5a8'; { let q = 120; x.font = `800 ${q}px Inter`; q *= 268 / x.measureText('45 kV').width; x.font = `800 ${q}px Inter`; x.textAlign = 'center'; x.fillText('45 kV', 1311, 128 + q * 0.36); }
  const cabe = (t, f, w0, X, Y) => { let s = 200; x.font = `${f} ${s}px Inter`; s *= w0 / x.measureText(t).width; x.font = `${f} ${s}px Inter`; x.textAlign = 'left'; x.fillText(t, X, Y); };
  x.fillStyle = '#161617'; cabe('BANQUETA AISLANTE', '800', 1030, 72, 122); cabe('UNE 204001:1999', '700', 760, 72, 208);
  // roces, tierra en los bordes y arañazos
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${h1(i + 3) > 0.45 ? '222,218,206' : '60,54,46'},${0.10 + 0.35 * h1(i + 1)})`; x.lineWidth = 0.8 + 1.6 * h1(i + 2); const a = W * h1(i * 1.9), b = H * h1(i * 2.7), g = 0.5 - h1(i + 4), l = 20 + 190 * h1(i + 5) ** 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b + l * g); x.stroke(); }
  for (let i = 0; i < 46; i++) { const a = W * h1(i * 3.3 + 1), b = h1(i) > 0.5 ? H - 6 : 6, r = 18 + 60 * h1(i + 6), d = x.createRadialGradient(a, b, 0, a, b, r); d.addColorStop(0, 'rgba(86,72,54,0.42)'); d.addColorStop(1, 'rgba(86,72,54,0)'); x.fillStyle = d; x.fillRect(a - r, b - r, 2 * r, 2 * r); } x.restore();
  for (const [a, b] of [[36, 128], [W - 34, 128]]) { x.fillStyle = 'rgba(30,26,20,0.6)'; x.beginPath(); x.arc(a, b + 2, 15, 0, TAU); x.fill(); const d = x.createRadialGradient(a - 4, b - 5, 1, a, b, 13); d.addColorStop(0, '#e2e2de'); d.addColorStop(1, '#6e6e6c'); x.fillStyle = d; x.beginPath(); x.arc(a, b, 12.5, 0, TAU); x.fill(); }
  // la marca del canto, en tinta negra medio comida
  x.fillStyle = 'rgba(24,16,12,0.90)'; x.font = '800 76px Inter'; x.textAlign = 'center'; x.letterSpacing = '6px'; x.fillText('BANQUETA AISLANTE   45 kV', W / 2, 348); x.letterSpacing = '0px'; x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * h1(i + 0.3)})`; x.beginPath(); x.ellipse(W * h1(i * 1.7), 280 + 90 * h1(i * 2.3), 1 + 6 * h1(i + 0.2) ** 3, 0.8 + 2.6 * h1(i + 0.4) ** 2, 3 * h1(i), 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; return c;
}
// (OJO: no puede haber sombra DEBAJO de una goma de 6 mm: con el desfase de profundidad, de lejos se pintaba encima y la volvía granate)
// sombra de contacto en el suelo (lo que el sol no da): f = GLSL que calcula a (0–1) con q = (x, z) en metros
const contacto = (THREE, w, d, f, U) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: U, vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vP; uniform float uA; ${Object.keys(U).filter(k => k !== 'uA').map(k => `uniform float ${k};`).join('')} void main(){ vec2 q=vP; float a=0.; ${f} gl_FragColor=vec4(.012,.012,.016,clamp(a,0.,1.)*uA); }` }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.0015, 0), m); o.renderOrder = 1; return o; };

export function makeBanqueta(THREE, R, B = {}) {
  const G = new THREE.Group(); G.name = 'banqueta'; const Q = new Malla(), lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, NAR = lin(0xb13c08), GRIS = lin(0x676b6e), GOMA = lin(0x141415);
  // ---- el tablero: cáscara de una pieza. Anillos [metido, y, nx (hacia fuera), ny, luz, canto]
  const S = 0.0018, YB = ALTO - S, AN = [[0.0245, YB, 0, 1, 0.80, 0], [0.0238, YB, -0.6, 0.8, 0.62, 0], [0.0212, ALTO - 0.0002, -0.5, 0.86, 1, 0.3], [0.0195, ALTO, 0, 1, 1, 0.4], [0.0095, ALTO, 0, 1, 1, 0.7], [0.0062, ALTO - 0.0008, 0.42, 0.91, 1, 1], [0.0033, ALTO - 0.0034, 0.76, 0.65, 1, 1], [0.0021, ALTO - 0.0072, 0.97, 0.24, 1, 0.7], [0.0018, ALTO - 0.0100, 1, 0.06, 1, 0.1], [0.0003, BAJO + 0.0040, 1, 0.06, 0.92, 0.2], [0.0002, BAJO + 0.0016, 0.94, -0.34, 0.86, 1], [0.0014, BAJO, 0.3, -0.95, 0.66, 1], [0.0036, BAJO, -0.3, -0.95, 0.56, 0.6], [0.0050, BAJO + 0.0016, -0.94, -0.3, 0.44, 0.2], [0.0062, BAJO + 0.0250, -1, -0.05, 0.22, 0], [0.0064, BAJO + 0.0268, 0, -1, 0.22, 0]];
  let ant = null; const nC = contorno(0).length, anillos = AN.map(([q, y, a, b, luz, can]) => contorno(q).map(([x, z, nx, nz]) => Q.v([x, y, z], [nx * a, b, nz * a], NAR, [luz, can, 0, 0.5])));
  for (const L of anillos) { if (ant) for (let j = 0; j < nC; j++) { const k = (j + 1) % nC; Q.cuadro(ant[j], ant[k], L[k], L[j]); } ant = L; }
  { const c = Q.v([0, YB, 0], [0, 1, 0], NAR, [0.8, 0, 0, 0.5]); anillos[0].forEach((a, j) => Q.i.push(c, anillos[0][(j + 1) % nC], a)); const d = Q.v([0, BAJO + 0.0268, 0], [0, -1, 0], NAR, [0.14, 0, 0, 0.5]); ant.forEach((a, j) => Q.i.push(d, a, ant[(j + 1) % nC])); }
  // ---- nervios de debajo (parrilla) y casquillos donde entra cada pata
  const barra = (x0, x1, y0, y1, z0, z1) => { const L = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]; for (const n of L) { const ej = n[0] ? 0 : n[1] ? 1 : 2, P = [[x0, x1], [y0, y1], [z0, z1]], a = (ej + 1) % 3, b = (ej + 2) % 3, v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => { const p = [0, 0, 0]; p[ej] = P[ej][n[ej] > 0 ? 1 : 0]; p[a] = P[a][s]; p[b] = P[b][t]; return Q.v(p, n, NAR, [mx(0.52, 0.16, (p[1] - y0) / (y1 - y0)), ej === 1 ? 0.5 : 0, 0, 0]); }); n[ej] > 0 ? Q.cuadro(...v) : Q.cuadro(v[3], v[2], v[1], v[0]); } };
  for (let i = -3; i <= 3; i++) { const p = i * 0.0615, l = MED - 0.0055; barra(p - 0.0016, p + 0.0016, BAJO + 0.0035, BAJO + 0.0268, -l, l); barra(-l, l, BAJO + 0.0035, BAJO + 0.0268, p - 0.0016, p + 0.0016); }
  // cuerpos de revolución [r, y, color, tipo, luz, canto]
  const torno = (cx, cz, P, seg, giro = 0) => { const n = P.length, D = []; for (let i = 0; i + 1 < n; i++) { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy); D.push(l < 1e-7 ? null : [dy / l, -dr / l, Math.min(l, 0.006)]); } let prev = null;
    P.forEach((q, i) => { let a = D[i - 1] || D[i], b = D[i] || D[i - 1]; if (D[i] === null) b = a; if (i && D[i - 1] === null) a = b; const X = a[0] * a[2] + b[0] * b[2], Y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(X, Y) || 1, F = []; for (let j = 0; j < seg; j++) { const f = j / seg * TAU + giro; F.push(Q.v([cx + q[0] * Math.cos(f), q[1], cz + q[0] * Math.sin(f)], [X / l * Math.cos(f), Y / l, X / l * Math.sin(f)], q[2], [q[4], q[5], q[3], 0.5])); } if (prev && D[i - 1]) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; Q.cuadro(prev[j], F[j], F[k], prev[k]); } prev = F; }); };
  // la luz que entra entre faldones: poca en el fondo, toda en el borde
  const luzP = (r, y) => { let tapa = 0; for (const f of FALDON) { const d = Math.abs(y - f.y); if (r < f.r - 0.001) tapa += (f.r - r) / Math.max(0.010, Math.hypot(d, 0.006)) * Math.exp(-d / 0.022); } const deb = cl((y - 0.13) / 0.11); return cl(1 / (1 + 0.42 * tapa) * (1 - 0.34 * deb * deb) * mx(0.72, 1, sm(0, 0.05, y))); };
  const patas = [[-PATA, BAJO, PATA], [PATA, BAJO, PATA], [PATA, BAJO, -PATA], [-PATA, BAJO, -PATA]];
  patas.forEach(([x, , z], i) => { torno(x, z, PERFIL.map(([r, y, g], j) => { const borde = !g && FALDON.some(f => Math.abs(r - f.r) < 0.0024 && Math.abs(y - f.y) < 0.0045); return [r, y, g ? GOMA : GRIS, g ? 2 : 1, g ? mx(0.45, 0.9, sm(0, 0.02, y)) : luzP(r, y), borde ? 1 : 0]; }), 28, i * 0.6);
    torno(x, z, [[0.0350, BAJO + 0.0268], [0.0358, BAJO + 0.0030], [0.0350, BAJO + 0.0012], [0.0330, BAJO + 0.0010], [0.0260, BAJO + 0.0016]].reverse().map(([r, y], j) => [r, y, NAR, 0, 0.42, j === 2 || j === 3 ? 0.8 : 0]), 24);
    // arriba: el tapón del tornillo de nailon, avellanado
    torno(x, z, [[0.0165, YB + 0.0002], [0.0160, YB + 0.0012], [0.0142, YB + 0.0014], [0.0130, YB + 0.0002], [0.0118, YB - 0.0001], [0.0112, YB + 0.0009], [0.0090, YB + 0.0013], [0.0004, YB + 0.0013]].map(([r, y], j) => [r, y, j > 3 ? GRIS : NAR, j > 3 ? 1.0001 : 0, j === 3 || j === 4 ? 0.35 : 0.9, 0.3]), 22); });
  // ---- el dibujo antideslizante: tacos de 15 × 6 mm, cruzados, de 1,8 mm de alto (moldeados con el tablero)
  { const nx = 21, p = 0.0205, PL = [0.160, 0.169, 0.227]; for (let i = 0; i < nx; i++) for (let j = 0; j < nx; j++) { const x = (i - (nx - 1) / 2) * p, z = (j - (nx - 1) / 2) * p; if (Math.abs(x) < PL[0] && z > PL[1] - 0.008) continue; if (Math.hypot(Math.abs(x) - PATA, Math.abs(z) - PATA) < 0.0245) continue; if (Math.hypot(Math.max(0, Math.abs(x) - 0.18), Math.max(0, Math.abs(z) - 0.18)) > 0.036) continue;
      const g = ((i + j) & 1 ? 1 : -1) * Math.PI / 4, cg = Math.cos(g), sg = Math.sin(g), F = [[1, 0, 0.45], [0.80, S * 0.82, 1], [0.58, S, 1]].map(([k, y, l], a) => Array.from({ length: 8 }, (_, q) => { const f = (q + 0.5) / 8 * TAU, c = Math.cos(f), s = Math.sin(f), u = c * 0.0078 - (1 - k) * 0.0032 * Math.sign(c), w = s * 0.0034 * k, n = [[0.86, 0.5], [0.55, 0.83], [0.14, 0.99]][a], nx2 = c * 0.5, nz2 = s, nl = Math.hypot(nx2, nz2); return Q.v([x + u * cg - w * sg, YB + y, z + u * sg + w * cg], [(nx2 * cg - nz2 * sg) / nl * n[0], n[1], (nx2 * sg + nz2 * cg) / nl * n[0]], NAR, [l, a ? 0.8 : 0, 0, 0.1]); }));
      for (let a = 0; a < 2; a++) for (let q = 0; q < 8; q++) { const k = (q + 1) % 8; Q.cuadro(F[a][q], F[a + 1][q], F[a + 1][k], F[a][k]); } for (let q = 1; q < 7; q++) Q.i.push(F[2][0], F[2][q + 1], F[2][q]); } }
  const g = Q.geo(THREE), HUELLA = [[-0.030, 0.098, -100], [-0.012, -0.098, -100]], uS = { value: new THREE.CanvasTexture(pintaSuciedad(HUELLA)) }, uBot = uBotas(THREE), uSol = { value: (B.E?.dir ? B.E.dir.clone() : new THREE.Vector3(-0.496, 0.327, 0.804)).normalize() }; uS.value.flipY = false; uS.value.anisotropy = 8;
  const uLuz = { value: new THREE.Vector4() }, uTab = { value: 0 }, uBaja = { value: 0 }, MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  MAT.onBeforeCompile = s => { Object.assign(s.uniforms, { uS, uBot, uSol, uLuz, uTab, uBaja, uNz: { value: ruidoTex() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vQ, vN0, vSo, vW, vCa; uniform vec3 uSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK; vQ=position; vN0=normal; mat3 mm=mat3(modelMatrix); vSo=normalize(transpose(mm)*uSol); vW=(modelMatrix*vec4(position,1.)).xyz; vCa=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vK; varying vec3 vQ, vN0, vSo, vW, vCa; uniform sampler2D uS; uniform vec4 uLuz; uniform float uTab, uBaja; float gRug, gVis, gAo, gEsp; ${RUIDO}${BOTAS}
      // ¿tapa el sol algún faldón de más arriba (o el tablero)? El mapa de sombras no llega a este detalle
      float solPata(vec3 q, vec3 s){ if(s.y<.02) return 1.; float v=1.; vec2 e=q.xz-sign(q.xz)*${PATA.toFixed(4)}, h=s.xz/s.y; float n=(q.y-${Y0.toFixed(4)})/${PASO.toFixed(4)}, i0=max(0.,ceil(n+.02));
        for(int k=0;k<4;k++){ float i=i0+float(k); if(i>${(NF - 1).toFixed(1)}) break; float r=mod(i,2.)<.5?${FMAX.toFixed(4)}:${FMIN.toFixed(4)}, dy=${Y0.toFixed(4)}+i*${PASO.toFixed(4)}-.003-q.y; if(dy<.0012) continue; float d=length(e+h*dy)-r; v*=smoothstep(-.0006-.02*dy,.0006+.02*dy,d); }
        return v; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // un nervio visto casi de canto se sale por delante de la cáscara (profundidad extrapolada): solo se pinta si el rayo entra por la boca de abajo
        if(vK.w<.05){ if(vCa.y>=${BAJO.toFixed(4)}) discard; vec2 b=mix(vCa.xz,vQ.xz,(${BAJO.toFixed(4)}-vCa.y)/max(1e-4,vQ.y-vCa.y)); if(max(abs(b.x),abs(b.y))>${(MED - 0.004).toFixed(4)}) discard; }
        vec3 N0=normalize(vN0), Q0=vQ; float tip=vK.z, n1=qN(Q0*vec3(9.,7.,9.)), n2=qN(Q0*46.+3.), n3=qN(Q0*230.), n4=qN(Q0*vec3(700.,700.,700.)); gAo=vK.x; gVis=1.; gEsp=tip>1.5?.3:tip<.5?.6:1.; float arr=smoothstep(.35,.95,N0.y), sucio=0.; vec3 POLVO=tip<.5?vec3(.128,.084,.054):vec3(.092,.071,.050);
        if(tip<.5){
          // plástico naranja, comido por el sol en lo que mira al cielo y en los cantos
          float cielo=smoothstep(-.1,1.,N0.y)*.55+.25; diffuseColor.rgb*=.88+.10*n1+.10*n2+.10*n3; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.125,.030),cielo*(.16+.22*n1));
          float techo=step(${(ALTO - 0.0045).toFixed(4)},Q0.y)*step(.5,N0.y+.45); vec3 d=texture2D(uS,Q0.xz/${BQ.lado.toFixed(3)}+.5).rgb*techo; float alto=smoothstep(${(ALTO - 0.0010).toFixed(4)},${(ALTO - 0.0002).toFixed(4)},Q0.y);
          float bl=d.g*(.25+.75*alto)*(.45+.75*n2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.19,.085),clamp(bl*.95,0.,.60)*(.6+.6*n3));                       // blanqueado donde pisan
          sucio=clamp(d.r*(1.35-.75*alto)*(.45+.85*n2)+techo*(1.-alto)*(.10+.30*n1*n1)*(1.5-gAo),0.,.86);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.036,.032),clamp(d.b*(.35+.75*alto)*smoothstep(.25,.6,n3*.6+n2*.4)*1.1,0.,.8));
          float ca=vK.y*smoothstep(.50,.74,n2*.38+qN(Q0*620.)*.52+n1*.10); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.24,.12),ca*.34);                       // cantos rozados
          float lado=(1.-abs(N0.y))*step(${(BAJO - 0.001).toFixed(4)},Q0.y)*step(.0425,length(max(abs(Q0.xz)-${(MED - 0.046).toFixed(4)},0.))); float ray=qN(vec3((Q0.x+Q0.z)*26.,Q0.y*900.,3.)), gol=smoothstep(.80,.88,qN(vec3((Q0.x-Q0.z)*85.,Q0.y*120.,9.)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.29,.24),lado); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.080,.038),lado*smoothstep(.80,.90,ray)*smoothstep(.45,.62,n1)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.05,.03),lado*gol*.55); sucio=max(sucio,lado*(.05+.36*smoothstep(${(BAJO + 0.018).toFixed(4)},${BAJO.toFixed(4)},Q0.y+.012*(n1-.5))*(.4+.8*n2)));
          sucio=max(sucio,step(N0.y,-.5)*.35*n1); gRug=mix(.66,.52,bl)+.12*(n2-.5);
          // piel de naranja del molde
          gRug+=.05*n3;
        } else if(tip<1.5){
          vec2 e=Q0.xz-sign(Q0.xz)*${PATA.toFixed(4)}; float r=length(e), f=atan(e.y,e.x), id=dot(sign(Q0.xz),vec2(3.1,7.7)), abajo=smoothstep(.17,.02,Q0.y), hondo=smoothstep(.040,.027,r)*step(tip,1.00005);
          diffuseColor.rgb*=.92+.12*n1; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,1.,.90),.7*n1);
          // regueros que escurren por la pata, polvo en lo alto de cada faldón, tierra en el fondo, salpicaduras abajo
          float reg=smoothstep(.52,.80,qN(vec3(cos(f)*7.+id,Q0.y*5.,sin(f)*7.)))*(.45+.55*qN(vec3(f*30.,Q0.y*30.,id)));
          float salp=smoothstep(.70-.14*abajo,.86-.14*abajo,qN(Q0*vec3(430.,360.,430.))*.75+.25*n2)*abajo;
          if(tip<1.00005){ sucio=clamp(arr*(.10+.40*n1*n1+.30*n2*n2)*(1.25-.65*gAo)+reg*.52*(1.-.4*arr)+hondo*(.16+.30*n2)+abajo*(.26+.75*n1*n2+.42*arr*(.4+.8*n2))+.85*salp,0.,.90);
            float ca=vK.y*smoothstep(.55-.16*abajo,.80-.16*abajo,n2*.6+n3*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.14),ca*.50); float goz=abajo*smoothstep(.030,.044,r)*smoothstep(.62,.74,qN(vec3(f*9.+id,Q0.y*24.,id)))*smoothstep(.35,.6,n3*.5+n2*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.028,.027),goz*.75);                                 // roces en el filo del faldón
            float jun=smoothstep(.0011,.0003,abs(e.y*.8+e.x*.6))*step(.024,r); diffuseColor.rgb*=1.-.20*jun; gVis=solPata(Q0,normalize(vSo)); }
          else { sucio=.30+.3*n1; float ran=step(abs(e.x*.6+e.y*.8),.0011)*step(r,.0085); diffuseColor.rgb*=1.-.75*ran; }
          gRug=.47+.14*(n2-.5);
        } else { diffuseColor.rgb*=.85+.4*n2; POLVO*=.50; sucio=.6*clamp((.01+.16*n1*n1+.12*n2*n2)+.45*smoothstep(.009,.0,Q0.y+.006*(n2-.5))*(.4+.6*n2),0.,.55); gRug=.86; }
        sucio*=.86+.4*(n4-.5); diffuseColor.rgb=mix(diffuseColor.rgb,POLVO*(.72+.5*n2),sucio); gRug=mix(gRug,.93,min(1.,sucio*1.5));
        // la corriente que tantea: una luz cálida corta, pegada a la pieza
        vec3 luzC=vec3(0.); if(uTab>.001||uLuz.x+uLuz.y+uLuz.z+uLuz.w>.001){ vec2 pa=sign(Q0.xz); float kp=pa.y>0.?(pa.x<0.?uLuz.x:uLuz.y):(pa.x>0.?uLuz.z:uLuz.w); float hp=Q0.y/${BAJO.toFixed(4)}, dP=length(Q0.xz-pa*${PATA.toFixed(4)});
          float h=mix(hp,1.-hp,uBaja), fre=kp*1.06, enP=smoothstep(0.,.10,kp)*(exp(-max(h-fre,0.)/.022)*(.05+.95*exp(-max(fre-h,0.)/.085)))*step(-.02,h); if(tip<.5) enP*=.55*smoothstep(.13,.035,dP)*step(Q0.y,${(BAJO + 0.030).toFixed(4)}); else enP*=mix(.55,1.25,smoothstep(.028,.050,dP));
          float rT=length((Q0.xz-vec2(-.02,0.))*vec2(1.,.92)), fT=uTab*.37, enT=tip<.5||tip<1.1&&Q0.y>${(ALTO - 0.006).toFixed(4)}?smoothstep(0.,.10,uTab)*exp(-max(rT-fT,0.)/.012)*(.04+.96*exp(-max(fT-rT,0.)/.035))*step(${(BAJO - 0.002).toFixed(4)},Q0.y)*mix(.35,1.,smoothstep(.2,.7,N0.y)):0.;
          float lz=max(enP,0.)+enT; luzC=(vec3(1.,.42,.05)*sqrt(lz)*(tip<.5?.22:.42)+(tip<.5?vec3(1.,.74,.26):vec3(1.,.60,.14))*lz*lz*2.4)*(diffuseColor.rgb*3.+vec3(.16))*(tip<.5?1.:1.7); }
        // el tablero tapa el sol a lo que queda debajo
        if(Q0.y<${(BAJO + 0.026).toFixed(4)}&&vSo.y>.02&&length(max(abs(Q0.xz)-${(MED - 0.046).toFixed(4)},0.))<.0415){ vec2 h=abs(Q0.xz+vSo.xz/vSo.y*max(0.,${BAJO.toFixed(4)}-Q0.y))-${(MED - 0.002).toFixed(4)}; gVis*=smoothstep(-.0015,.0015,max(h.x,h.y)); }
        if(Q0.y>${(ALTO - 0.004).toFixed(4)}&&N0.y>-.1){ float su=suelas(vW.xz); gAo*=mix(.22,1.,su); gVis*=mix(.12,1.,smoothstep(.0,.6,su)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRug,.2,1.);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=luzC;')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse*=gVis; reflectedLight.directSpecular*=gVis*gEsp; reflectedLight.indirectDiffuse*=gAo; reflectedLight.indirectSpecular*=mix(gAo*gAo,gAo,.4)*mix(gEsp,1.,.4);'); };
  MAT.customProgramCacheKey = () => 'banqueta'; MAT.shadowSide = THREE.DoubleSide; const cuerpo = new THREE.Mesh(g, MAT); cuerpo.name = 'banqueta_cuerpo'; cuerpo.castShadow = cuerpo.receiveShadow = true; G.add(cuerpo);
  // los nervios y los tacos no echan sombra en el mapa: con el sesgo de 2 cm que lleva el sol, asomarían como rayas por fuera
  const DM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); DM.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(aK.w<.25) transformed=vec3(0.,.255,0.);'); }; DM.customProgramCacheKey = () => 'banquetaD'; cuerpo.customDepthMaterial = DM;
  // ---- la placa y la marca del canto (una sola malla)
  const tp = new THREE.CanvasTexture(pintaPlaca()); tp.colorSpace = THREE.SRGBColorSpace; tp.anisotropy = 16; const pg = new THREE.BufferGeometry(), zc = 0.198, yP = YB + 0.0007, za = MED - 0.0018 + 0.00035, zb = MED - 0.0004 + 0.00035, yA = ALTO - 0.0092, yB = yA - 0.0166, k = 0.0166 / 128 * 768;
  pg.setAttribute('position', new THREE.Float32BufferAttribute([-0.150, yP, zc - 0.025, 0.150, yP, zc - 0.025, 0.150, yP, zc + 0.025, -0.150, yP, zc + 0.025, -k, yA, za, k, yA, za, k, yB, zb, -k, yB, zb], 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0.06, 1, 0, 0.06, 1, 0, 0.06, 1, 0, 0.06, 1], 3)); const v0 = 1 / 3; pg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, v0, 0, v0, 0, v0, 1, v0, 1, 0, 0, 0], 2)); pg.setIndex([0, 3, 2, 0, 2, 1, 4, 7, 6, 4, 6, 5]);
  const placa = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tp, roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); placa.name = 'banqueta_placa'; placa.receiveShadow = true; placa.renderOrder = 2; G.add(placa);
  // ---- contacto con el suelo
  const uA = { value: 1 }, som = contacto(THREE, 0.86, 0.86, `for(int i=0;i<4;i++){ vec2 c=vec2(i<2?-1.:1., i==0||i==3?1.:-1.)*${PATA.toFixed(4)}; float d=length(q-c)-.034; a=1.-(1.-a)*(1.-.80*exp(-max(d,0.)/.013)-.0*d); a=1.-(1.-a)*(1.-.30*exp(-max(d,0.)/.05)); } vec2 e=max(abs(q)-.16,0.); a=1.-(1.-a)*(1.-.34*exp(-dot(e,e)/.0105)); a*=smoothstep(.43,.33,max(abs(q.x),abs(q.y)));`, { uA }); som.name = 'banqueta_contacto'; G.add(som);
  const pon = (e = {}) => { uA.value = cl(e.suelo ?? 1); som.visible = uA.value > 0.003; ponBotas(uBot, e.botas); const L = e.luz || []; uLuz.value.set(cl(L[0] || 0), cl(L[1] || 0), cl(L[2] || 0), cl(L[3] || 0)); uTab.value = cl(e.tablero || 0); uBaja.value = e.baja ? 1 : 0; }; pon({});
  // la piel de una pata, de arriba (el tablero) al suelo: el camino que TENDRÍA que recorrer la corriente, faldón a faldón. 0,8 mm por fuera, para que no se clave
  const camino = (i, ang = 90) => { const [x, , z] = patas[i], a = ang * GR; return PERFIL.filter(q => q[0] > 0.01).reverse().map(([r, y]) => [x + (r + 0.0008) * Math.cos(a), y, z + (r + 0.0008) * Math.sin(a)]); };
  const asa = MED + 0.0005, yM = (ALTO + BAJO) / 2;
  return { G, pon, patas, tablero: { y: ALTO, bajo: BAJO, medio: MED, canto: 0.033, util: 0.218 }, pata: { r: RC, faldon: FMAX, taco: 0.0252, faldones: FALDON.map(f => ({ ...f })) }, camino, asas: { L: [-asa, yM, 0], R: [asa, yM, 0], F: [0, yM, asa], B: [0, yM, -asa] }, HUELLA, MAT, cuerpo, placa, contacto: som };
}

// ====================================================================== LA ALFOMBRA
const T = AL.grosor, LAR = AL.ancho, FO = AL.fondo, HUECO = 0.00055, PAS = T + HUECO, R0 = 0.0135, radio = resto => Math.sqrt(R0 * R0 + Math.max(0, resto) * PAS / Math.PI);      // el rollo: espiral de paso «grosor + aire»; radio de fuera según lo que quede enrollado
function pintaRotulo() { const [c, x] = lienzo(1024, 176); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 176); x.fillStyle = '#fff'; const cabe = (t, f, w0, X, Y) => { let s = 100; x.font = `${f} ${s}px Inter`; s *= w0 / x.measureText(t).width; x.font = `${f} ${s}px Inter`; x.fillText(t, X, Y); };
  // el doble triángulo de «apto para trabajos en tensión», símbolo normalizado de este material
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; for (const [a, b, s] of [[84, 104, 1], [84, 62, 1]]) { x.beginPath(); x.moveTo(a, b - 48); x.lineTo(a + 52, b + 40); x.lineTo(a - 52, b + 40); x.closePath(); x.stroke(); }
  cabe('ALFOMBRA AISLANTE', '800', 820, 176, 82); cabe('UNE-EN 61111', '700', 520, 176, 152); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${0.3 + 0.5 * h1(i + 0.3)})`; x.beginPath(); x.ellipse(1024 * h1(i * 1.7), 176 * h1(i * 2.3), 1 + 6 * h1(i + 0.2) ** 3, 0.8 + 3 * h1(i + 0.4) ** 2, 3 * h1(i), 0, TAU); x.fill(); }
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 176); return c; }
// EL ACANALADO, horneado con mipmaps: canales redondos de 9 mm de paso, a lo largo de X. R: luz del sol sobre el perfil (con su sombra), G: luz del cielo, B: polvo en el fondo, A: grano. R y G están divididos por su media: de lejos, los mipmaps
// los llevan a 1 y la goma se queda con el color y la luz de la goma plana (no cambia de tono con la distancia ni hace muaré)
const PASO_C = 0.009, NPC = 4, LCAN = 0.30;
function hornea(THREE, dir) {
  const N = 256, por = N / NPC, d = new Uint8Array(N * N * 4), D = 0.0015, h = x => { const u = Math.abs(((x % 1) + 1) % 1 - 0.5); return -D * (1 - sm(0.105, 0.250, u)); }, sy = dir.y, sz = dir.z, tg = sy / Math.max(1e-3, Math.abs(sz)), sg = Math.sign(sz) || 1, L = [], C = [], F = []; let ml = 0, mc = 0;
  for (let i = 0; i < por; i++) { const x = (i + 0.5) / por, e = 0.5 / por, hp = (h(x + e) - h(x - e)) / (2 * e * PASO_C), nl = Math.hypot(1, hp), y0 = h(x); let v = 1; for (let k = 1; k < por; k++) { const dz = k / por * PASO_C; v = Math.min(v, cl((y0 + tg * dz - h(x + sg * k / por)) / 0.00022 + 0.6)); } const l = 0.20 * sy + v * Math.max(0, (sy - hp * sz) / nl), c = mx(0.50, 1, sm(-D, -D * 0.1, y0)) / nl * 0.8 + 0.2; L.push(l); C.push(c); F.push(sm(-D * 0.35, -D * 0.95, y0)); ml += l / por; mc += c / por; }
  const az = (x, y, s, n) => { const f = (a, b) => h2(((a % n) + n) % n + s * 17.3, ((b % n) + n) % n + s * 5.7), i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j); return mx(mx(f(i, j), f(i + 1, j), u), mx(f(i, j + 1), f(i + 1, j + 1), u), v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, k = i % por, c = Math.floor(i / por), g = 0.5 * az(i / 2, j / 2, 1, 128) + 0.5 * az(i / 6.4, j / 6.4, 2, 40), li = 0.45 + 0.75 * az(j / 12.8, c * 5, 3 + c, 20) * (0.55 + 0.45 * az(j / 3.2, c * 7, 9 + c, 80)); d[o] = cl(L[k] / ml / 4) * 255; d[o + 1] = cl(C[k] / mc / 2) * 255; d[o + 2] = cl(F[k] * li + 0.10 * (1 - F[k]) * g) * 255; d[o + 3] = 255 * g; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; { let b = 0; for (let i = 2; i < d.length; i += 4) b += d[i]; t.userData = { mb: b / (N * N) / 255 }; } return t;
}
// lo que le ha pasado a la goma. R: polvo de las suelas (huellas y arrastres) · G: roces claros · B: marcas negras de goma. 1024 px = 1,20 m
function pintaAlfombra() {
  const W = 1024, H = Math.round(1024 * FO / LAR), m = W / LAR, [c, x] = lienzo(W, H), X = v => v * m, Zz = v => (v + FO / 2) * m; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  const h = (a, b, yaw, f, sem) => { x.save(); x.globalAlpha = f; x.translate(X(a), Zz(b)); x.rotate(-yaw * GR); x.scale(m / 2000, m / 2000); x.drawImage(sello(sem, 'rgb(235,0,0)'), -120, -320); x.restore(); };
  for (const [a, b, y, f, q] of [[0.17, -0.12, 196, 0.62, 11], [0.36, -0.05, 188, 0.80, 42], [0.52, 0.16, 172, 0.55, 73], [0.66, -0.17, 200, 0.75, 104], [0.83, -0.04, 185, 0.62, 135], [0.98, 0.08, 150, 0.40, 166], [0.42, 0.22, 95, 0.42, 197], [0.19, 0.19, 80, 0.46, 228], [0.70, 0.17, 20, 0.34, 259]]) h(a, b, y, f, q);
  x.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = LAR * h1(i * 1.9 + 3), b = FO * (h1(i * 3.7 + 4) - 0.5), l = 0.03 + 0.16 * h1(i + 5) ** 2, g = (h1(i + 6) - 0.5) * 0.7 + (h1(i) > 0.7 ? 1.4 : 0); x.strokeStyle = `rgba(150,0,0,${0.04 + 0.12 * h1(i + 7)})`; x.lineWidth = 2 + 9 * h1(i + 8); x.beginPath(); x.moveTo(X(a), Zz(b)); x.lineTo(X(a + l * Math.cos(g)), Zz(b + l * Math.sin(g))); x.stroke(); }      // arrastres
  for (const [w, al] of [[26, 0.10], [13, 0.16], [6, 0.30]]) { x.strokeStyle = `rgba(210,0,0,${al})`; x.lineWidth = w; x.strokeRect(0, 0, W, H); }
  for (let i = 0; i < 46; i++) { const a = LAR * h1(i * 2.3 + 60), b = FO * (h1(i * 4.1 + 61) - 0.5), l = 0.02 + 0.10 * h1(i + 62) ** 2, g = 6.28 * h1(i + 63); x.strokeStyle = `rgba(0,${120 + 120 * h1(i + 64) | 0},0,0.6)`; x.lineWidth = 0.8 + 1.4 * h1(i + 65); x.beginPath(); x.moveTo(X(a), Zz(b)); x.lineTo(X(a + l * Math.cos(g)), Zz(b + l * Math.sin(g))); x.stroke(); }
  for (let i = 0; i < 20; i++) { const a = LAR * h1(i * 5.3 + 80), b = FO * (h1(i * 2.9 + 81) - 0.5) * 0.9, l = 0.02 + 0.05 * h1(i + 82), g = 1.57 + 1.6 * (h1(i + 83) - 0.5); x.strokeStyle = `rgba(0,0,${130 + 110 * h1(i + 84) | 0},0.55)`; x.lineWidth = 2 + 6 * h1(i + 85) ** 2; x.beginPath(); x.moveTo(X(a), Zz(b)); x.quadraticCurveTo(X(a + l * 0.5 * Math.cos(g) + 0.006), Zz(b + l * 0.5 * Math.sin(g)), X(a + l * Math.cos(g)), Zz(b + l * Math.sin(g))); x.stroke(); }
  return c;
}
export function makeAlfombra(THREE, R, B = {}) {
  const G = new THREE.Group(); G.name = 'alfombra'; const NS = 200, b = 0.0011, z1 = FO / 2;
  // sección [z, w (0 abajo – T arriba), nz, nw]; position = (s, w, z): el sombreador la enrolla
  const r2 = Math.SQRT1_2, SEC = [[-z1 + b, T, 0, 1], [z1 - b, T, 0, 1], [z1 - b, T, r2, r2], [z1, T - b, r2, r2], [z1, T - b, 1, 0], [z1, b, 1, 0], [z1, b, r2, -r2], [z1 - b, 0, r2, -r2], [z1 - b, 0, 0, -1], [-z1 + b, 0, 0, -1], [-z1 + b, 0, -r2, -r2], [-z1, b, -r2, -r2], [-z1, b, -1, 0], [-z1, T - b, -1, 0], [-z1, T - b, -r2, r2], [-z1 + b, T, -r2, r2]], p = [], n = [], ix = [], m = SEC.length;
  for (let i = 0; i <= NS; i++) for (const [z, w, nz, nw] of SEC) { p.push(i / NS * LAR, w, z); n.push(0, nw, nz); } for (let i = 0; i < NS; i++) for (let j = 0; j < m; j += 2) { const a = i * m + j, c = a + m; ix.push(a, a + 1, c + 1, a, c + 1, c); }
  for (const [s, d] of [[0, -1], [LAR, 1]]) { const a = p.length / 3; for (const [z, w] of [[-z1 + b, 0], [z1 - b, 0], [z1, b], [z1, T - b], [z1 - b, T], [-z1 + b, T], [-z1, T - b], [-z1, b]]) { p.push(s, w, z); n.push(d, 0, 0); } for (let j = 1; j < 7; j++) d > 0 ? ix.push(a, a + j + 1, a + j) : ix.push(a, a + j, a + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.05, 0), 0.85); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.6, 0, -0.43), new THREE.Vector3(0.62, 0.12, 0.43));
  const uE = { value: 0 }, uBot = uBotas(THREE), uRo = { value: new THREE.CanvasTexture(pintaRotulo()) }; uRo.value.anisotropy = 16; const uCa = { value: hornea(THREE, (B.E?.dir ? B.E.dir.clone() : new THREE.Vector3(-0.496, 0.327, 0.804)).normalize()) }, uMa = { value: new THREE.CanvasTexture(pintaAlfombra()) }, uSu = { value: 1 }; uMa.value.flipY = false; uMa.value.anisotropy = 8;      // uE: metros ya extendidos
  const DOBLA = `uniform float uE;
    // s: por dónde va a lo largo · w: altura dentro de la goma. Lo extendido, plano; lo demás, en espiral hacia arriba y hacia atrás, sin resbalar
    void dobla(inout vec3 q, inout vec3 nn, out float vu){ float s=q.x, w=q.y, r=0.; vu=-1.; if(s<=uE){ q=vec3(s-${(LAR / 2).toFixed(4)},w,q.z); return; }
      float R1=sqrt(${(R0 * R0).toExponential(6)}+(${LAR.toFixed(4)}-uE)*${(PAS / Math.PI).toExponential(6)}); r=sqrt(${(R0 * R0).toExponential(6)}+(${LAR.toFixed(4)}-s)*${(PAS / Math.PI).toExponential(6)}); float f=6.2831853/${PAS.toExponential(6)}*(R1-r), S=sin(f), C=cos(f);
      vu=f/6.2831853; q=vec3(uE-${(LAR / 2).toFixed(4)}+(r-w)*S, R1-(r-w)*C, q.z); nn=vec3(nn.x*C-nn.y*S, nn.x*S+nn.y*C, nn.z); }`;
  const MAT = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  MAT.onBeforeCompile = s => { Object.assign(s.uniforms, { uE, uBot, uRo, uCa, uMa, uSu });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vA; varying vec3 vN0, vW; ${DOBLA}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal, qD=position; float vuD; dobla(qD,objectNormal,vuD);').replace('#include <begin_vertex>', 'vec3 transformed=qD; vA=vec4(position,vuD); vN0=normal; vW=(modelMatrix*vec4(qD,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vA; varying vec3 vN0, vW; uniform sampler2D uRo, uCa, uMa; uniform float uE, uSu; float gRug, gVis, gAo; ${BOTAS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 Q0=vA.xyz; float arr=step(.5,vN0.y), aba=step(vN0.y,-.5); gVis=1.; gAo=1.;
        float fw=fwidth(Q0.z)/${PASO_C.toFixed(4)}, lej=smoothstep(.27,.50,fw); vec4 ca=mix(texture2D(uCa,vec2(Q0.z/${(PASO_C * NPC).toFixed(4)},Q0.x/${LCAN.toFixed(3)}),.3),vec4(.25,.5,${uCa.value.userData.mb.toFixed(4)},.5),lej), ma=texture2D(uMa,vec2(Q0.x/${LAR.toFixed(4)},Q0.z/${FO.toFixed(4)}+.5)); float gr=ca.a;
        // el rótulo, en una pastilla lisa de la esquina de la derecha, de cara al dron
        vec2 u=vec2((Q0.x-${(LAR - 0.385).toFixed(4)})/.345,(Q0.z-${(z1 - 0.088).toFixed(4)})/.0593); vec2 e=abs(u-.5)-.5; float pas=arr*smoothstep(.004,-.004,max(e.x*.345,(e.y)*.0593)-.006), tin=0.; if(pas>0.&&max(e.x,e.y)<0.) tin=texture2D(uRo,vec2(u.x,1.-u.y)).r;
        // liso en el rótulo, en los cantos y por debajo; fuera de ahí, el acanalado (que de lejos vale 1: la goma plana)
        float aca=arr*(1.-pas); vec3 c=vec3(.330,.056,.012)*(.86+.28*gr)*(1.-.17*lej*aca);      // el ojo ve las rayas algo más oscuras que su media
        if(vA.w<0.) gVis=mix(1.,ca.r*4.,aca); gAo=mix(1.,ca.g*2.,aca); float hon=ca.b*aca;
        c=mix(c,vec3(.44,.15,.065),arr*ma.g*.45*(1.-hon)); c=mix(c,vec3(.050,.036,.030),arr*ma.b*.60*(1.-hon));
        c=mix(c,vec3(.012,.010,.009),tin*.96*smoothstep(.20,.42,gr));
        float suc=arr*(.40*hon+.95*ma.r*(1.-.65*hon)*(.45+1.1*gr)+.05*gr)+aba*(.10+.14*gr)+(1.-arr)*(1.-aba)*.16; c=mix(c,vec3(.190,.142,.100)*(.80+.4*gr),clamp(suc,0.,.76)*(1.-.35*tin)); if(aba>.5) c*=.86+.10*sin(Q0.x*2600.)*sin(Q0.z*2600.)*(1.-smoothstep(.2,.6,fwidth(Q0.x*413.)));
        diffuseColor.rgb=c; gRug=mix(.74,.94,clamp(suc*1.6,0.,1.))-.06*pas;
        // dentro del rollo casi no entra luz
        if(vA.w>=0.){ float dentro=arr*smoothstep(.0,.35,vA.w)+aba*smoothstep(.98,1.04,vA.w); gAo*=mix(1.,.16,min(1.,dentro)); gVis*=mix(1.,.25,min(1.,dentro)); if(abs(vN0.y)<.5){ gAo*=.72; diffuseColor.rgb*=.70; } if(aba>.5) gAo*=mix(1.,mix(.25,1.,smoothstep(.0,.16,vA.w)),uSu); if(arr>.5) gAo*=mix(1.,.55,smoothstep(0.,.12,vA.w)); }
        else { float R1=sqrt(${(R0 * R0).toExponential(6)}+max(0.,${LAR.toFixed(4)}-uE)*${(PAS / Math.PI).toExponential(6)}), d=uE-Q0.x; if(uE<${(LAR - 0.002).toFixed(4)}) gAo*=mix(.35,1.,smoothstep(0.,R1*1.1,d)); if(aba>.5) gAo*=.1; }
        if(arr>.5){ float su=suelas(vW.xz); gAo*=mix(.22,1.,su); gVis*=mix(.12,1.,smoothstep(.0,.6,su)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRug;')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse*=gVis; reflectedLight.directSpecular*=gVis; reflectedLight.indirectDiffuse*=gAo; reflectedLight.indirectSpecular*=gAo*gAo;'); };
  MAT.customProgramCacheKey = () => 'alfombra'; const M = new THREE.Mesh(g, MAT); M.name = 'alfombra_goma'; M.castShadow = M.receiveShadow = true;
  const DM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); DM.onBeforeCompile = s => { s.uniforms.uE = uE; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DOBLA}`).replace('#include <begin_vertex>', 'vec3 transformed=position, nD=normal; float vuD; dobla(transformed,nD,vuD);'); }; DM.customProgramCacheKey = () => 'alfombraD'; M.customDepthMaterial = DM; G.add(M);
  const uA = { value: 1 }, uX = { value: 0 }, uR = { value: 0.05 }, som = contacto(THREE, LAR + 0.36, FO + 0.24, `float x0=${(-LAR / 2).toFixed(4)}, z=max(abs(q.y)-${z1.toFixed(4)},0.), dx=max(max(x0-q.x,q.x-uX),0.), d=length(vec2(dx,z)); if(uX>x0+.004) a=d<.0002?0.:.55*exp(-d/.006); bool deb=q.x>x0+.003&&q.x<uX-.003&&abs(q.y)<${(z1 - 0.003).toFixed(4)}; float c=uX+uR*.1, w=max(abs(q.x-c)-uR*.35,0.), l=length(vec2(w,z)); a=1.-(1.-a)*(1.-.75*step(.0005,uR)*exp(-l/max(.001,uR*.42))); if(deb) a=0.;`, { uA, uX, uR }); som.name = 'alfombra_contacto'; G.add(som);
  const bulto = rollo => { const s = (1 - cl(rollo)) * LAR; return { x: s - LAR / 2, r: s >= LAR - 1e-4 ? 0 : radio(LAR - s) }; };      // dónde está el rollo (en el marco de la alfombra) y su radio: ahí van las manos o el pie que lo empuja
  // el rollo entero, en la mano: Matrix4 para A.G (el centro del rollo en p, a lo largo de «eje»)
  const enRollo = { r: radio(LAR), largo: FO, matriz: (p, eje, gira = 0) => { const v = q => (q.isVector3 ? q.clone() : new THREE.Vector3(...q)), Zz = v(eje).normalize(), Y = Math.abs(Zz.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); Y.addScaledVector(Zz, -Y.dot(Zz)).normalize().applyAxisAngle(Zz, gira * GR); const X = new THREE.Vector3().crossVectors(Y, Zz); return new THREE.Matrix4().makeBasis(X, Y, Zz).setPosition(v(p)).multiply(new THREE.Matrix4().makeTranslation(LAR / 2, -radio(LAR), 0)); } };
  const pon = (e = {}) => { const k = cl(e.rollo ?? 0), q = bulto(k); uSu.value = uA.value = cl(e.suelo ?? 1); som.visible = uA.value > 0.003; uE.value = k <= 0 ? LAR + 1 : (1 - k) * LAR; uX.value = q.x; uR.value = q.r; ponBotas(uBot, e.botas); }; pon({ rollo: 0 });
  return { G, pon, encima: T, bulto, enRollo, malla: M, contacto: som, MAT };
}
