// «El motor de 13 kilos»: EL POLVO DE HIERRO que hace visible el campo magnético (el hilo de todo el vídeo).
// Granos finos: cada uno es una raya de 1–2 px (aditiva, en HDR: las que se cruzan florecen un poco). Hay dos clases:
//   · limaduras: rayitas cortas y tenues repartidas a lo largo de cada línea de campo, casi quietas, que tiemblan (dibujan la línea
//     entera, como las limaduras del colegio)
//   · chispas: cometas que CORREN por la línea con su estela curva (3 tramos), más brillantes (dicen hacia dónde va el campo)
// Familias (todas en coordenadas del motor; las de los platos giran con su plato):
//   A · arcos    entre imanes vecinos sobre la cara de cada plato, de N a S: 4 niveles (los bajos, junto a la junta, brillantes; los
//                altos tenues) × 3 radios por junta; cada línea = un hilo finísimo continuo + limaduras + una chispa. Solo con el motor
//                abierto (cerrado, el hueco es de 1,5 mm).
//   B · ejes     chorros que atraviesan cada bobina encendida de plato a plato, en el sentido del eje (flujo axial), según D.energia.
//   C · remolino por el borde cuando el disco gira deprisa: hilos largos que salen por el canto y se abren en espiral (el disco es un
//                ventilador: el aire entra por el eje y sale por el borde), cada vez más despacio y más tenues.
//   D · motas    que flotan en el aire alrededor (profundidad y escala; con el desenfoque de foco se vuelven bolitas de luz).
// Todo es función del tiempo y del estado del motor (determinista: el mismo fotograma sale igual en cualquier máquina).
//
//   const C = build(S, D, o)    → { G, set, N }    G va en el MISMO grupo que D.G (coordenadas del motor)
//   C.set({ t, arcos, ejes, remolino, motas, w, brillo, ancho, grosor, hilo, chispas, limaduras })
//     t        segundos (los granos fluyen aunque el motor esté quieto)
//     arcos, ejes, remolino, motas   0–1, fuerza de cada familia        w  rad/s de los platos (estelas del remolino)
//     brillo   multiplicador general (1)          ancho  px de media raya a PR 1 (0,75)     grosor  m de media raya de verdad (0,06 mm):
//              manda cuando el grano está tan cerca que es más gordo que `ancho` (planos macro)
//     hilo, chispas, limaduras   multiplicadores del hilo continuo, las chispas y los granos de los arcos (1; el macro los sube: líneas de luz que florecen)
import * as THREE from 'three';
import { DIM } from './disco.js';

const TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = x => x - Math.floor(x);

const VS = /* glsl */`
  attribute vec3 aA; attribute vec3 aB; attribute vec4 aC; attribute vec2 aE;
  uniform vec2 res; uniform float ancho, grosor;
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying vec2 vE;
  void main() {
    vec4 pa = projectionMatrix * modelViewMatrix * vec4(aA, 1.0);
    vec4 pb = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
    // grosor: el mínimo en píxeles (lejos) o el de verdad del grano (≈ 0,1 mm) cuando está tan cerca que ocupa más (macro)
    float w = abs(aC.w) * max(ancho, grosor * res.y * 0.5 * projectionMatrix[1][1] / max(0.5 * (pa.w + pb.w), 1e-4));
    vCol = aC.rgb; vQ = vec2(0.0); vL = 1.0; vW = 1.0; vE = aE;
    if (pa.w < 0.012 || pb.w < 0.012 || w <= 0.0 || dot(aC.rgb, vec3(1.0)) <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 h = res * 0.5;
    vec2 sa = pa.xy / pa.w * h, sb = pb.xy / pb.w * h;
    vec2 d = sb - sa; float L = length(d);
    vec2 dir = L > 1e-3 ? d / L : vec2(1.0, 0.0), nr = vec2(-dir.y, dir.x);
    float x = position.x;
    vec2 s = mix(sa - dir * w, sb + dir * w, x) + nr * w * position.y;
    vec4 p = mix(pa, pb, x);
    gl_Position = vec4(s / h * p.w, p.z, p.w);
    vQ = vec2(mix(-w, L + w, x), position.y); vL = L; vW = w;
    // la misma luz repartida en una estela más larga se ve más tenue (como una foto con desenfoque de movimiento)
    if (aC.w > 0.0) vCol *= clamp(22.0 / (L + 10.0), 0.10, 1.0);
  }`;
const FS = /* glsl */`
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying vec2 vE;
  void main() {
    float a = exp(-2.6 * vQ.y * vQ.y);
    float t = clamp(vQ.x / max(vL, 1.0), 0.0, 1.0);
    a *= mix(vE.x, vE.y, t);
    if (vQ.x < 0.0) { float k = vQ.x / vW; a *= exp(-2.6 * k * k); }
    if (vQ.x > vL) { float k = (vQ.x - vL) / vW; a *= exp(-2.6 * k * k); }
    gl_FragColor = vec4(vCol * a, 1.0);
  }`;

export function build(S, D, o = {}) {
  const PR = window.PR || 1;
  const nNiv = o.nNiv ?? 4, nRad = o.nRad ?? 3, nLim = o.nLim ?? 22, nCom = o.nCom ?? 1, segA = 5, segH = o.segH ?? 26;
  const nB = o.nB ?? 150, nC = o.nC ?? 340, nD = o.nD ?? 520, segC = 6;
  const lineas = 2 * DIM.nIm * nNiv * nRad;
  const NA = lineas * (segH + nLim + nCom * segA), NB = DIM.nBob * nB, NC = nC * segC, ND = nD, N = NA + NB + NC + ND;

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), Cc = new Float32Array(N * 4), Ee = new Float32Array(N * 2);
  const aA = new THREE.InstancedBufferAttribute(A, 3), aB = new THREE.InstancedBufferAttribute(B, 3), aC = new THREE.InstancedBufferAttribute(Cc, 4), aE = new THREE.InstancedBufferAttribute(Ee, 2);
  for (const at of [aA, aB, aC, aE]) at.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.setAttribute('aC', aC); g.setAttribute('aE', aE);
  g.instanceCount = N;
  const mat = new THREE.ShaderMaterial({
    uniforms: { res: { value: new THREE.Vector2(1080 * PR, 1920 * PR) }, ancho: { value: 0.75 * PR }, grosor: { value: 0.00006 } },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6;
  const G = new THREE.Group(); G.name = 'CAMPO'; G.add(mesh);

  // ---- líneas de campo de los arcos (fijas en su plato) y sus granos
  const pIm = TAU / DIM.nIm, pB = TAU / DIM.nBob;
  const LA = [];
  for (let p = 0; p < 2; p++) for (let k = 0; k < DIM.nIm; k++) for (let j = 0; j < nNiv; j++) for (let m = 0; m < nRad; m++) {
    const s = (p * 7919 + k * 613 + j * 97 + m * 13) * 1.618;
    const q = (j + 0.25 + 0.5 * rnd(s + 1)) / nNiv;
    const rho = DIM.rIm0 + 0.005 + (DIM.rIm1 - DIM.rIm0 - 0.010) * (m + 0.5 + 0.6 * (rnd(s + 2) - 0.5)) / nRad;
    LA.push({ p, k, q, rho, v: 0.10 + 0.07 * rnd(s + 3), b: 1.25 - 0.9 * q, s });
  }
  const PB = [];
  for (let i = 0; i < DIM.nBob; i++) for (let j = 0; j < nB; j++) {
    const s = (5000 + i * 200 + j) * 1.618, chispa = rnd(s + 9) < 0.25;
    PB.push({ i, rho: DIM.rN0 + 0.003 + (DIM.rN1 - DIM.rN0 - 0.006) * rnd(s + 1), tau: (rnd(s + 2) * 2 - 1) * 0.85, fase: rnd(s + 3),
      v: chispa ? 0.9 + 0.5 * rnd(s + 4) : 0.12 + 0.18 * rnd(s + 4), l: chispa ? 0.14 + 0.08 * rnd(s + 5) : 0.02 + 0.025 * rnd(s + 5), b: (chispa ? 0.75 : 1.1) * (0.55 + 0.45 * rnd(s + 6)), chispa });
  }
  // remolino: el disco que gira es un ventilador (el aire entra por el eje y sale por el borde): el polvo sale por el canto en hilos
  // largos que giran con el disco y se abren en espiral hacia fuera, cada vez más despacio (torbellino libre: ω ∝ 1/r²) y más tenues.
  // Cada hilo vive T s; al morir nace otro en otro punto del canto (nunca se ve el mismo dibujo dos veces).
  const PC = [];
  for (let j = 0; j < nC; j++) {
    const s = (9000 + j) * 1.618;
    PC.push({ s, fase: rnd(s + 1), T: 0.75 + 0.55 * rnd(s + 2), kap: 0.42 + 0.22 * rnd(s + 3), dy: rnd(s + 5) - 0.5,
      alc: 0.07 + 0.12 * rnd(s + 8), b: (0.45 + 0.55 * rnd(s + 6)) * (rnd(s + 7) < 0.14 ? 2.3 : 1.0) });
  }
  const PD = [];
  for (let j = 0; j < nD; j++) {
    const s = (13000 + j) * 1.618;
    PD.push({ x: (rnd(s + 1) * 2 - 1) * 0.75, y: -0.22 + 0.80 * rnd(s + 2), z: (rnd(s + 3) * 2 - 1) * 0.75, f: rnd(s + 4) * TAU, w: 0.2 + 0.5 * rnd(s + 5),
      a: 0.006 + 0.02 * rnd(s + 6), b: 0.05 + 0.22 * Math.pow(rnd(s + 7), 3), tw: rnd(s + 8) * TAU, sube: 0.004 + 0.01 * rnd(s + 9) });
  }

  // ---- escritura
  let n = 0;
  const put = (a, b, r, gg, bl, w = 1, e0 = 0.12, e1 = 1) => {
    A[n * 3] = a[0]; A[n * 3 + 1] = a[1]; A[n * 3 + 2] = a[2]; B[n * 3] = b[0]; B[n * 3 + 1] = b[1]; B[n * 3 + 2] = b[2];
    Cc[n * 4] = r; Cc[n * 4 + 1] = gg; Cc[n * 4 + 2] = bl; Cc[n * 4 + 3] = w; Ee[n * 2] = e0; Ee[n * 2 + 1] = e1; n++;
  };
  const nada = (k = 1) => { for (let i = 0; i < k; i++) { Cc[n * 4] = Cc[n * 4 + 1] = Cc[n * 4 + 2] = Cc[n * 4 + 3] = 0; n++; } };
  const PLATA = [0.82, 0.88, 1.0], NAR = [1.0, 0.55, 0.22];

  const C = { G, N, mesh };
  C.set = (e = {}) => {
    const st = D.estado || {};
    const t = e.t ?? 0, brillo = e.brillo ?? 1, ang = st.ang || 0, ex = st.exp || 0, sep = st.sep || DIM.sep;
    mat.uniforms.ancho.value = (e.ancho ?? 0.75) * PR; mat.uniforms.grosor.value = e.grosor ?? 0.00006;
    const yI = -DIM.cara - ex * sep, yS = DIM.cara + ex * sep;
    n = 0;

    // A · arcos sobre la cara de cada plato: limaduras (tenues, casi quietas) + chispas (cometas con estela curva)
    const kA = (e.arcos ?? 0) * sm(ex, 0.03, 0.25) * brillo;
    for (const L of LA) {
      if (kA <= 0.002) { nada(segH + nLim + nCom * segA); continue; }
      const sgn = L.p === 0 ? 1 : -1, yf = L.p === 0 ? yI : yS;
      const tb = (L.k + 0.5) * pIm, dir = (L.k % 2 ? -1 : 1) * sgn;
      const a = (0.10 + 0.88 * L.q) * pIm * 0.5, H = 0.95 * a * L.rho;
      const pt = u => { const th = tb + dir * a * -Math.cos(Math.PI * u) + ang, h = H * Math.sin(Math.PI * u); return [L.rho * Math.cos(th), yf + sgn * h, -L.rho * Math.sin(th)]; };
      // hilo: la línea entera, finísima y tenue (la forma del campo se lee de un vistazo, como en un dibujo técnico)
      const kh = kA * L.b * 0.05 * (e.hilo ?? 1);
      let qa = pt(0.015);
      for (let i = 1; i <= segH; i++) { const qb = pt(0.015 + 0.97 * i / segH); put(qa, qb, PLATA[0] * kh, PLATA[1] * kh, PLATA[2] * kh, -0.55, 1, 1); qa = qb; }
      // limaduras: granos cortos alineados con el campo, repartidos por la línea; derivan muy despacio y tiemblan; 1 de cada 6 es un
      // brillo que titila (con el desenfoque de foco, los de cerca y los de lejos se vuelven bolitas de luz)
      for (let i = 0; i < nLim; i++) {
        const ri = rnd(L.s + i * 3.1), u = fr((i + 0.5 + 0.6 * (ri - 0.5)) / nLim + 0.025 * t * L.v * 4 + 0.003 * Math.sin(t * 9 + i * 2.3 + L.s));
        const ul = (0.016 + 0.014 * rnd(L.s + i * 1.7)) / (0.5 + L.q);
        const u0 = cl(u - ul * 0.5), u1 = cl(u + ul * 0.5), gl = rnd(L.s + i * 5.9) < 0.17;
        const tw = gl ? 1.6 + 2.2 * Math.pow(Math.max(0, Math.sin(t * (3 + 4 * ri) + i * 1.9 + L.s)), 4) : 1;
        const k = kA * L.b * 0.26 * (e.limaduras ?? 1) * (0.45 + 0.55 * rnd(L.s + i * 7.7)) * tw;
        put(pt(u0), pt(u1), PLATA[0] * k, PLATA[1] * k, PLATA[2] * k, gl ? 1.1 : 0.8, 0.85, 1.0);
      }
      // chispas: corren de N a S con una estela curva de 3 tramos
      for (let c = 0; c < nCom; c++) {
        const u1 = fr(c / nCom + 0.37 * rnd(L.s + c * 5.3) + L.v * t * 1.6), l = 0.24 + 0.1 * rnd(L.s + c), u0 = u1 - l;
        const fade = sm(u1, 0, 0.06) * (1 - sm(u1, 0.94, 1)), k = kA * L.b * 1.5 * (e.chispas ?? 1) * fade;
        let ua = Math.max(0, u0);
        for (let s = 1; s <= segA; s++) {
          const ub = Math.max(0, u0 + l * s / segA);
          const e0 = (s - 1) / segA, e1 = s / segA;
          if (ub > ua) put(pt(ua), pt(ub), PLATA[0] * k, PLATA[1] * k, PLATA[2] * k, 0.95, e0 * e0, e1 * e1); else nada();
          ua = ub;
        }
      }
    }

    // B · chorros axiales por las bobinas encendidas (marco del estátor: no giran)
    const kB = (e.ejes ?? 0) * sm(ex, 0.05, 0.4) * brillo, alto = yS - yI;
    for (const P of PB) {
      const E0 = D.energia ? D.energia[P.i] : 0, E = E0 * E0;    // solo las bobinas muy encendidas (la cola de la ola, apenas)
      if (kB * E <= 0.004) { nada(); continue; }
      const th0 = (P.i + 0.5) * pB, w0 = P.rho * Math.tan(DIM.aN);
      const u1 = fr(P.fase + P.v * t * 0.85), u0 = Math.max(0, u1 - P.l);
      const pt = u => {
        const y = yI + alto * u, fuera = Math.max(0, Math.abs(y) - DIM.hZ) / Math.max(1e-3, alto / 2 - DIM.hZ);
        const ab = 1 + 0.55 * fuera * fuera, rr = P.rho + (P.rho - 0.1215) * (ab - 1);
        const th = th0 + Math.atan2(P.tau * w0 * ab, rr);
        return [rr * Math.cos(th), y, -rr * Math.sin(th)];
      };
      const p0 = pt(u0), p1 = pt(u1), cerca = Math.exp(-Math.max(0, Math.abs(p1[1]) - DIM.hZ) / 0.025);
      const fade = sm(u1, 0, 0.06) * (1 - sm(u1, 0.94, 1)), k = kB * E * P.b * fade;
      // las chispas son líneas de flujo (no estelas de movimiento): no se apagan por largas
      put(p0, p1, (PLATA[0] + (NAR[0] - PLATA[0]) * cerca) * k, (PLATA[1] + (NAR[1] - PLATA[1]) * cerca) * k, (PLATA[2] + (NAR[2] - PLATA[2]) * cerca) * k,
        P.chispa ? -0.85 : 0.95, P.chispa ? 0.06 : 0.7, 1.0);
    }

    // C · remolino: hilos que salen por el canto y se abren en espiral (estela de 6 tramos, la cabeza brilla y la cola se apaga)
    const kC = (e.remolino ?? 0) * brillo, w = e.w ?? 0, R = DIM.R, banda = 0.026 + ex * sep, Ltr = 0.055;
    for (const P of PC) {
      if (kC <= 0.002 || w < 0.2) { nada(segC); continue; }
      const cyc = P.fase + t / P.T, a = fr(cyc), ci = Math.floor(cyc);
      const phi0 = rnd(P.s + ci * 17.31) * TAU, y0 = (rnd(P.s + ci * 5.13) - 0.5) * 2 * banda, K = P.kap * w * P.T * R;
      const pos = aa => {
        aa = Math.max(0, aa);
        const r = R + 0.002 + P.alc * aa, ph = phi0 + K * aa / (R + P.alc * aa), y = y0 * (1 - 0.3 * aa) + P.dy * 0.05 * aa * aa;
        return [r * Math.cos(ph), y, -r * Math.sin(ph)];
      };
      const k = kC * P.b * sm(a, 0, 0.05) * Math.exp(-2.6 * a) * (1 - sm(a, 0.8, 1)) * 0.9;
      let q0 = pos(a);
      for (let sg = 1; sg <= segC; sg++) { const q1 = pos(a - Ltr * sg / segC / P.T); put(q1, q0, PLATA[0] * k, PLATA[1] * k, PLATA[2] * k, -0.7, 1 - sg / segC, 1 - (sg - 1) / segC); q0 = q1; }
    }

    // D · motas en el aire
    const kD = (e.motas ?? 0) * brillo;
    for (const P of PD) {
      if (kD <= 0.002) { nada(); continue; }
      const x = P.x + P.a * Math.sin(P.f + t * P.w), y = P.y + P.a * Math.cos(P.f * 1.3 + t * P.w * 0.8) + P.sube * t, z = P.z + P.a * Math.sin(P.f * 0.7 + t * P.w * 1.1);
      const yy = -0.22 + ((y + 0.22) % 0.80 + 0.80) % 0.80;
      const tw = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(P.tw + t * 0.9)), 6), k = kD * P.b * tw;
      put([x, yy, z], [x + 0.0004, yy + 0.0006, z], k, k, k * 1.03, 1.3, 1, 1);
    }
    aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = aE.needsUpdate = true;
  };
  return C;
}
