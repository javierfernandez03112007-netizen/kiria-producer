// El cuerpo del vídeo de la sentadilla: MakeHuman atlético (CC0, mh_atleta.json de ../bake_atleta.py) con el esqueleto del kit de realismo
// (74 huesos) y una cinemática propia de la sentadilla con barra:
//   · pies fijos en el suelo (puntas un poco hacia fuera), rodillas en la dirección de los pies (IK de dos tramos con bisagra pura),
//   · cadera atrás y abajo, tronco inclinado con la espalda recta y la cabeza neutra,
//   · EQUILIBRIO REAL: el centro de masas del conjunto (cuerpo + barra) siempre encima del medio del pie (se resuelve en cada fotograma),
//   · manos en la barra, la barra apoyada en el trapecio (sigue a la parte alta de la espalda).
// Todo se calcula en el «espacio del cuerpo» (el de la malla: x = su izquierda, y arriba, z hacia donde mira, pies en y = 0).
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const D2R = Math.PI / 180;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const CACHE = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

export async function cargarDatos(nombre = 'atleta') {
  const d = await (await fetch(`${CACHE}mh_${nombre}.json`)).json();
  return { ...d, pos: dec(d.pos, Float32Array), nor: dec(d.nor, Float32Array), uv: dec(d.uv, Float32Array),
    si: dec(d.si, Uint16Array), sw: dec(d.sw, Float32Array), reg: dec(d.reg, Uint8Array), idx: dec(d.idx, Uint32Array) };
}

// cuaternión que lleva el marco (x0, y0, z0) al marco (x1, y1, z1) (columnas ortonormales)
const MB = new THREE.Matrix4();
function qMarco(x, y, z) { MB.makeBasis(x, y, z); return Q().setFromRotationMatrix(MB); }
function qEntre(a0, b0, c0, a1, b1, c1) { return qMarco(a1, b1, c1).multiply(qMarco(a0, b0, c0).invert()); }
const ortho = (v, a) => v.clone().addScaledVector(a, -v.dot(a)).normalize();
// separa q (rotación de reposo → pose) en giro alrededor del eje de reposo a0 (twist, se aplica primero) y balanceo (swing)
function swingTwist(q, a0) {
  const p = q.x * a0.x + q.y * a0.y + q.z * a0.z;
  const tw = new THREE.Quaternion(a0.x * p, a0.y * p, a0.z * p, q.w);
  if (tw.lengthSq() < 1e-12) tw.identity(); else tw.normalize();
  const sw = q.clone().multiply(tw.clone().invert());
  return { sw, tw };
}
// rotación del hueso «de arriba» de un tramo con dos huesos: el balanceo entero y solo una parte del giro (el resto lo hace el de abajo)
function parteGiro(q, a0, f) { const { sw, tw } = swingTwist(q, a0); return sw.multiply(Q().slerp(tw, f)); }

// Masas de los segmentos (De Leva 1996, % del peso) y posición de su centro desde la articulación de arriba
const MASA = 80, BARRA_KG = 60;
const SEG = [
  // [hueso de arriba, hueso de abajo, fracción de masa, posición del centro (0 arriba … 1 abajo)]
  ['upperleg01', 'lowerleg01', 0.1416, 0.41], ['lowerleg01', 'foot', 0.0433, 0.44],
  ['upperarm01', 'lowerarm01', 0.0271, 0.42], ['lowerarm01', 'wrist', 0.0162 + 0.0061, 0.55],
];

export class Atleta {
  constructor(C, material, o = {}) {
    this.C = C;
    const nv = C.nv;
    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(C.idx, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(C.pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(C.nor), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(C.uv), 2));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(C.si), 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(C.sw), 4));
    geo.setAttribute('aRest', new THREE.BufferAttribute(new Float32Array(C.pos), 3));   // posición de reposo: dibujo de las fibras
    // zona como banderas que se pueden interpolar (cabeza, brazo, ojo): con el número de zona interpolado, el borde muslo–tronco pasaba por «brazo»
    const zf = new Float32Array(C.nv * 3);
    for (let i = 0; i < C.nv; i++) { const r = C.reg[i]; zf[i * 3] = r === 0 ? 1 : 0; zf[i * 3 + 1] = r >= 3 && r <= 5 ? 1 : 0; zf[i * 3 + 2] = r === 9 ? 1 : 0; }
    geo.setAttribute('aZona', new THREE.BufferAttribute(zf, 3));
    if (o.atributos) for (const [k, a] of Object.entries(o.atributos)) geo.setAttribute(k, a);
    this.geo = geo;
    const H = C.huesos;
    this.n = H.length; this.par = H.map(b => b.p); this.nom = H.map(b => b.n);
    this.i = {}; H.forEach((b, k) => { this.i[b.n] = k; });
    this.rh = H.map(b => V(...b.h)); this.rt = H.map(b => V(...b.t));
    const bones = H.map(b => { const B = new THREE.Bone(); B.name = b.n; return B; });
    H.forEach((b, k) => { if (b.p < 0) bones[k].position.fromArray(b.h); else { bones[k].position.fromArray(b.h).sub(V(...H[b.p].h)); bones[b.p].add(bones[k]); } });
    // La malla se deforma en la CPU: piel con pesos (LBS) + «delta mush» (alisa la piel deformada y le devuelve el detalle de reposo en su
    // marco local): sin pliegues raros en la cadera, la rodilla ni el hombro en una sentadilla profunda.
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    this.mesh = mesh; this.bones = bones;
    this.G = new THREE.Group(); this.G.add(mesh);
    this.arregloIngle = o.ingle;
    this.prepararMush(o.mush ?? 14);
    // subdivisión de Loop (una vez): siluetas redondas en los primeros planos (la malla de MakeHuman es gruesa en muslos y glúteos)
    if (o.subdiv ?? 1) this.prepararSubdiv();
    // estado de la pose (espacio del cuerpo)
    this.ql = bones.map(() => Q()); this.qw = bones.map(() => Q()); this.pw = this.rh.map(p => p.clone());
    this.raiz = this.rh[0].clone();
    // medidas
    const I = this.i;
    this.l1 = this.rh[I['lowerleg01.L']].distanceTo(this.rh[I['upperleg01.L']]);
    this.l2 = this.rh[I['foot.L']].distanceTo(this.rh[I['lowerleg01.L']]);
    this.a1 = this.rh[I['lowerarm01.L']].distanceTo(this.rh[I['upperarm01.L']]);
    this.a2 = this.rh[I['wrist.L']].distanceTo(this.rh[I['lowerarm01.L']]);
    // la barra en reposo: sobre el trapecio, detrás de la base del cuello (medido en la malla: la piel del trapecio está en z ≈ −0,06)
    this.barraReposo = V(0, 1.482, -0.081);
    this.agarre = o.agarre ?? 0.30;                     // media distancia entre las manos (m)
    this.pose = {};
  }

  // ---------------------------------------------------------------- cinemática directa (espacio del cuerpo)
  fk(desde = 0) {
    for (let k = desde; k < this.n; k++) {
      const p = this.par[k];
      if (p < 0) { this.qw[k].copy(this.ql[k]); this.pw[k].copy(this.raiz); }
      else { this.qw[k].copy(this.qw[p]).multiply(this.ql[k]); this.pw[k].copy(this.rh[k]).sub(this.rh[p]).applyQuaternion(this.qw[p]).add(this.pw[p]); }
    }
  }
  // fija la rotación de un hueso en el espacio del cuerpo (su padre ya calculado)
  ponW(k, qW) {
    const p = this.par[k];
    this.ql[k].copy(p < 0 ? qW : Q().copy(this.qw[p]).invert().multiply(qW));
    this.qw[k].copy(qW);
    if (p >= 0) this.pw[k].copy(this.rh[k]).sub(this.rh[p]).applyQuaternion(this.qw[p]).add(this.pw[p]);
  }
  // un punto de reposo pegado al hueso k → espacio del cuerpo
  punto(k, pr) { return pr.clone().sub(this.rh[k]).applyQuaternion(this.qw[k]).add(this.pw[k]); }
  dir(k, dr) { return dr.clone().applyQuaternion(this.qw[k]); }

  // IK de la pierna s: cadera (ya colocada) → tobillo en T; la rodilla apunta hacia «polo» (bisagra pura)
  pierna(s, T, polo, pieQ) {
    const I = this.i, kh = I[`upperleg01.${s}`], kh2 = I[`upperleg02.${s}`], kk = I[`lowerleg01.${s}`], kk2 = I[`lowerleg02.${s}`], kf = I[`foot.${s}`];
    const Hp = this.pw[kh].clone();
    const d0 = T.clone().sub(Hp), L0 = d0.length(), d = Math.min(L0, (this.l1 + this.l2) * 0.9995), u = d0.normalize();
    const ca = cl((this.l1 * this.l1 + d * d - this.l2 * this.l2) / (2 * this.l1 * d), -1, 1), a = Math.acos(ca);
    const w = ortho(polo.clone(), u);
    const K = Hp.clone().addScaledVector(u, Math.cos(a) * this.l1).addScaledVector(w, Math.sin(a) * this.l1);
    const A = Hp.clone().addScaledVector(u, d);
    const ta = K.clone().sub(Hp).normalize(), sa = A.clone().sub(K).normalize();
    const h = u.clone().cross(w).normalize();                       // eje de la rodilla (bisagra)
    // marco de reposo (rodilla hacia delante)
    const H0 = this.rh[kh], K0 = this.rh[kk], A0 = this.rh[kf];
    const u0 = A0.clone().sub(H0).normalize(), w0 = ortho(V(0, 0, 1), u0), h0 = u0.clone().cross(w0).normalize();
    const ta0 = K0.clone().sub(H0).normalize(), sa0 = A0.clone().sub(K0).normalize();
    const qT = qEntre(h0, ta0, h0.clone().cross(ta0), h, ta, h.clone().cross(ta));
    const qS = qEntre(h0, sa0, h0.clone().cross(sa0), h, sa, h.clone().cross(sa));
    // el giro del muslo se reparte entre sus dos huesos (la cadera no se retuerce); la pierna igual con su giro
    this.ponW(kh, parteGiro(qT, ta0, 0.35)); this.ponW(kh2, qT); this.ponW(kk, parteGiro(qS, sa0, 0.5)); this.ponW(kk2, qS); this.ponW(kf, pieQ);
    // «sobra»: lo que le falta a la pierna estirada para llegar al tobillo (si no es 0, el pie se despega del suelo)
    return { K, A, flex: Math.acos(cl(ta.dot(sa), -1, 1)) / D2R, sobra: L0 - d };
  }
  // IK del brazo s: la muñeca a W, el codo hacia «polo»; la mano con la palma hacia delante agarrando la barra (eje de la barra «ejeB»)
  brazo(s, W, polo, ejeB, adelante, arriba) {
    const I = this.i, k1 = I[`upperarm01.${s}`], k1b = I[`upperarm02.${s}`], k2 = I[`lowerarm01.${s}`], k2b = I[`lowerarm02.${s}`], kw = I[`wrist.${s}`];
    const S = this.pw[k1].clone();
    const d0 = W.clone().sub(S), d = Math.min(d0.length(), (this.a1 + this.a2) * 0.999), u = d0.normalize();
    const ca = cl((this.a1 * this.a1 + d * d - this.a2 * this.a2) / (2 * this.a1 * d), -1, 1), a = Math.acos(ca);
    const w = ortho(polo.clone(), u);
    const E = S.clone().addScaledVector(u, Math.cos(a) * this.a1).addScaledVector(w, Math.sin(a) * this.a1);
    const Wp = S.clone().addScaledVector(u, d);
    const ua = E.clone().sub(S).normalize(), fa = Wp.clone().sub(E).normalize();
    const h = u.clone().cross(w).normalize();
    const S0 = this.rh[k1], E0 = this.rh[k2], W0 = this.rh[kw];
    const u0 = W0.clone().sub(S0).normalize(), w0 = ortho(V(0, 0, -1), u0), h0 = u0.clone().cross(w0).normalize();
    const ua0 = E0.clone().sub(S0).normalize(), fa0 = W0.clone().sub(E0).normalize();
    const qU = qEntre(h0, ua0, h0.clone().cross(ua0), h, ua, h.clone().cross(ua));
    // rotación externa del húmero: el hombro se lleva solo una parte; el resto, el hueso de abajo del brazo
    this.ponW(k1, parteGiro(qU, ua0, this.giroHombro ?? 0.5)); this.ponW(k1b, qU);
    const qF = qEntre(h0, fa0, h0.clone().cross(fa0), h, fa, h.clone().cross(fa));
    this.ponW(k2, qF); this.ponW(k2b, qF.clone());
    // mano: su eje (muñeca → nudillos) hacia arriba (la barra) y la palma hacia delante; la pronación se reparte con el antebrazo
    const kI = I[`finger2-1.${s}`], kP = I[`finger5-1.${s}`];
    const Wr0 = this.rh[kw], I0 = this.rh[kI], P0 = this.rh[kP];
    const hx0 = I0.clone().add(P0).multiplyScalar(0.5).sub(Wr0).normalize();
    let pn0 = I0.clone().sub(Wr0).cross(P0.clone().sub(Wr0)).normalize();
    if (s === 'R') pn0.negate();
    pn0 = ortho(pn0.multiplyScalar(this.signoPalma ?? 1), hx0);
    const hx = arriba.clone().multiplyScalar(0.75).add(fa.clone().multiplyScalar(0.25)).normalize();
    const pn = ortho(adelante.clone(), hx);
    const qW = qEntre(hx0, pn0, hx0.clone().cross(pn0), hx, pn, hx.clone().cross(pn));
    // giro (pronación) de la mano respecto al antebrazo alrededor de su eje → la mitad la hace el antebrazo (hueso 2)
    const rel = Q().copy(qF).invert().multiply(qW);
    const ax = fa0.clone(), pr = V(rel.x, rel.y, rel.z).dot(ax);
    const tw = new THREE.Quaternion(ax.x * pr, ax.y * pr, ax.z * pr, rel.w).normalize();
    const half = Q().slerp(tw, 0.6);
    this.ponW(k2b, qF.clone().multiply(half));
    this.ponW(kw, qW);
    void ejeB;
    return { E, W: Wp };
  }
  // dedos cerrados (agarre): k = 0 abierta … 1 cerrada (como el kit)
  puño(s, k = 1) {
    const sg = s === 'L' ? 1 : -1;
    for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
      const kb = this.i[`finger${f}-${j}.${s}`]; if (kb === undefined) continue;
      const a = (f === 1 ? 0.55 : j === 1 ? 1.15 : 1.4) * k;
      const d = this.rt[kb].clone().sub(this.rh[kb]).normalize();
      const ax = d.clone().cross(V(0, 1, 0)).normalize().multiplyScalar(-sg);
      if (f === 1) ax.copy(d.clone().cross(V(sg, 0, 0)).normalize());
      this.ql[kb].setFromAxisAngle(ax, a);
    }
  }

  // ---------------------------------------------------------------- POSE DE SENTADILLA
  // q: { dy, dz: desplazamiento de la cadera (m), tronco: inclinación (°), pelvis: parte de la inclinación que hace la pelvis (0–1),
  //      puntas: ángulo de las puntas hacia fuera (°), rodillas: ángulo extra de las rodillas hacia fuera (°, negativo = hacia dentro),
  //      cabeza: inclinación de la cabeza (°, + = mira más abajo), lumbar: flexión lumbar (°, + = espalda redondeada) }
  posar(q) {
    const I = this.i;
    for (const x of this.ql) x.identity();
    const tr = (q.tronco ?? 0) * D2R, fp = q.pelvis ?? 0.8, lum = (q.lumbar ?? 0) * D2R;
    this.raiz.copy(this.rh[0]).add(V(0, q.dy ?? 0, q.dz ?? 0));
    this.ql[0].setFromAxisAngle(V(1, 0, 0), tr * fp - lum * 0.6);
    // columna: el resto de la inclinación repartido (espalda recta) + la flexión lumbar si la hay (espalda redondeada)
    const resto = tr * (1 - fp);
    const sp = [['spine05', 0.3 * resto + lum * 0.5], ['spine04', 0.3 * resto + lum * 0.4], ['spine03', 0.25 * resto + lum * 0.2], ['spine02', 0.15 * resto], ['spine01', -0.04 * tr]];
    for (const [n, a] of sp) this.ql[I[n]].setFromAxisAngle(V(1, 0, 0), a);
    // cuello y cabeza: mirada al frente-abajo (compensan parte de la inclinación)
    const cab = (q.cabeza ?? 12) * D2R;
    this.ql[I.neck01].setFromAxisAngle(V(1, 0, 0), -0.35 * tr + 0.3 * cab);
    this.ql[I.neck02].setFromAxisAngle(V(1, 0, 0), -0.15 * tr + 0.3 * cab);
    this.ql[I.head].setFromAxisAngle(V(1, 0, 0), -0.2 * tr + 0.4 * cab);
    // hombros hacia atrás (escápulas juntas: la «repisa» de la barra)
    this.ql[I['clavicle.L']].setFromEuler(new THREE.Euler(0, -0.12, 0.05)); this.ql[I['clavicle.R']].setFromEuler(new THREE.Euler(0, 0.12, -0.05));
    this.fk();
    // piernas: tobillos fijos en su sitio de reposo; pies girados hacia fuera; rodillas en la dirección de los pies (+ extra)
    const pt = (q.puntas ?? 20) * D2R, rx = (q.rodillas ?? 4) * D2R;
    const out = {};
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1;
      const T = this.rh[I[`foot.${s}`]].clone();
      const pieQ = Q().setFromAxisAngle(V(0, 1, 0), sg * pt);
      const polo = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), sg * (pt + rx)).add(V(0, 0.15, 0));
      out[s] = this.pierna(s, T, polo, pieQ);
    }
    this.fk(1);
    // barra: pegada a la parte alta de la espalda (spine01)
    const ks = I.spine01;
    this.barra = this.punto(ks, this.barraReposo);
    this.ejeBarra = this.dir(ks, V(1, 0, 0));
    const adelante = this.dir(ks, V(0, 0, 1));
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1;
      const W = this.barra.clone().addScaledVector(this.ejeBarra, sg * this.agarre).add(this.dir(ks, V(0, q.manoY ?? -0.085, q.manoZ ?? 0.03)));
      const polo = this.dir(ks, V(sg * 0.25, -1, -0.55));
      // el hombro acompaña al brazo (ritmo escapulohumeral): parte del giro lo hacen la clavícula y el hueso del deltoides
      const k1 = I[`upperarm01.${s}`], ksh = I[`shoulder01.${s}`], kc = I[`clavicle.${s}`];
      const dirB = W.clone().sub(this.pw[k1]).normalize(), dir0 = this.rh[I[`wrist.${s}`]].clone().sub(this.rh[k1]).normalize();
      const qSw = Q().setFromUnitVectors(dir0, dirB);
      this.ponW(kc, Q().slerp(qSw, q.clav ?? 0.12).multiply(this.qw[kc]));
      this.fk(kc);
      this.ponW(ksh, Q().slerp(qSw, q.delt ?? 0.6).multiply(this.qw[ksh]));
      this.fk(ksh);
      out['b' + s] = this.brazo(s, W, polo, this.ejeBarra, adelante, this.dir(ks, V(0, 1, 0)));
      this.puño(s, 0.92);
      this.fk(1);
    }
    this.fk(1);
    this.pose = { ...q, flexL: out.L.flex, flexR: out.R.flex, rodillaL: out.L.K, rodillaR: out.R.K, sobra: 0.5 * (out.L.sobra + out.R.sobra) };
    return this.pose;
  }
  aplicar() {
    this.bones[0].position.copy(this.raiz);
    for (let k = 0; k < this.n; k++) this.bones[k].quaternion.copy(this.ql[k]);
    this.deformar();
  }

  // ---------------------------------------------------------------- PIEL: LBS + DELTA MUSH (CPU)
  prepararMush(iter) {
    const C = this.C, nv = C.nv, P = C.pos;
    // vértices soldados (las costuras de UV duplican vértices en el mismo sitio)
    const m = new Map(), id = new Int32Array(nv), rep = []; let n = 0;
    for (let i = 0; i < nv; i++) {
      const k = `${P[i * 3].toFixed(5)},${P[i * 3 + 1].toFixed(5)},${P[i * 3 + 2].toFixed(5)}`;
      let w = m.get(k); if (w === undefined) { w = n++; m.set(k, w); rep.push(i); } id[i] = w;
    }
    const tris = new Int32Array(C.idx.length); for (let t = 0; t < C.idx.length; t++) tris[t] = id[C.idx[t]];
    const S = Array.from({ length: n }, () => new Set());
    for (let t = 0; t < tris.length; t += 3) for (let a = 0; a < 3; a++) { const u = tris[t + a], v = tris[t + (a + 1) % 3]; if (u !== v) { S[u].add(v); S[v].add(u); } }
    const off = new Int32Array(n + 1); for (let w = 0; w < n; w++) off[w + 1] = off[w] + S[w].size;
    const adj = new Int32Array(off[n]); for (let w = 0; w < n; w++) { let j = off[w]; for (const v of S[w]) adj[j++] = v; }
    const P0 = new Float32Array(n * 3); for (let w = 0; w < n; w++) { const i = rep[w]; P0[w * 3] = P[i * 3]; P0[w * 3 + 1] = P[i * 3 + 1]; P0[w * 3 + 2] = P[i * 3 + 2]; }
    // pesos por vértice soldado (del representante)
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let w = 0; w < n; w++) for (let c = 0; c < 4; c++) { si[w * 4 + c] = C.si[rep[w] * 4 + c]; sw[w * 4 + c] = C.sw[rep[w] * 4 + c]; }
    // la entrepierna va con la pelvis: en una sentadilla profunda los muslos tiraban de ella hacia abajo (la piel hacía un pico)
    const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const kPel = { L: this.i['pelvis.L'], R: this.i['pelvis.R'] }, muslo = new Set();
    for (const s of ['L', 'R']) for (const b of ['upperleg01', 'upperleg02']) muslo.add(this.i[`${b}.${s}`]);
    const fuerza = this.arregloIngle ?? 0.85;
    for (let w = 0; w < n; w++) {
      const x = P0[w * 3], y = P0[w * 3 + 1], z = P0[w * 3 + 2];
      const f = fuerza * (1 - ss(0.025, 0.085, Math.abs(x))) * ss(0.74, 0.8, y) * (1 - ss(0.93, 0.98, y)) * ss(-0.13, -0.08, z) * (1 - ss(0.09, 0.14, z));
      if (f <= 0) continue;
      let quitado = 0;
      for (let c = 0; c < 4; c++) if (muslo.has(si[w * 4 + c])) { const q = sw[w * 4 + c] * f; sw[w * 4 + c] -= q; quitado += q; }
      if (quitado <= 0) continue;
      const kp = kPel[x >= 0 ? 'L' : 'R'];
      let c0 = -1; for (let c = 0; c < 4; c++) if (si[w * 4 + c] === kp) c0 = c;
      if (c0 < 0) { let m = 0; for (let c = 1; c < 4; c++) if (sw[w * 4 + c] < sw[w * 4 + m]) m = c; c0 = m; quitado += sw[w * 4 + c0]; sw[w * 4 + c0] = 0; si[w * 4 + c0] = kp; }
      sw[w * 4 + c0] += quitado;
    }
    this.mu = { n, id, rep, tris, off, adj, P0, si, sw, iter, Pk: new Float32Array(n * 3), Sk: new Float32Array(n * 3), T: new Float32Array(n * 3),
      N: new Float32Array(n * 3), R: new Float32Array(n * 3), M: new Float32Array(this.n * 12) };
    // reposo: alisado, marcos y deltas
    const S0 = this.alisar(P0.slice(), this.mu.Sk);
    const N0 = this.normales(S0, new Float32Array(n * 3));
    const D = new Float32Array(n * 3);
    for (let w = 0; w < n; w++) {
      const [t, b, nn] = this.marco(S0, N0, w);
      const dx = P0[w * 3] - S0[w * 3], dy = P0[w * 3 + 1] - S0[w * 3 + 1], dz = P0[w * 3 + 2] - S0[w * 3 + 2];
      D[w * 3] = dx * t[0] + dy * t[1] + dz * t[2]; D[w * 3 + 1] = dx * b[0] + dy * b[1] + dz * b[2]; D[w * 3 + 2] = dx * nn[0] + dy * nn[1] + dz * nn[2];
    }
    this.mu.D = D;
  }
  alisar(X, tmp) {      // Laplaciano uniforme, λ = 0,5
    const { n, off, adj, iter } = this.mu; let a = X, b = tmp;
    for (let it = 0; it < iter; it++) {
      for (let w = 0; w < n; w++) {
        let x = 0, y = 0, z = 0; const o0 = off[w], o1 = off[w + 1], k = o1 - o0;
        for (let j = o0; j < o1; j++) { const v = adj[j] * 3; x += a[v]; y += a[v + 1]; z += a[v + 2]; }
        b[w * 3] = a[w * 3] * 0.5 + x / k * 0.5; b[w * 3 + 1] = a[w * 3 + 1] * 0.5 + y / k * 0.5; b[w * 3 + 2] = a[w * 3 + 2] * 0.5 + z / k * 0.5;
      }
      const c = a; a = b; b = c;
    }
    if (a !== X) X.set(a);
    return X;
  }
  normales(X, N) {
    const t = this.mu.tris; N.fill(0);
    for (let k = 0; k < t.length; k += 3) {
      const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3;
      const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const p of [a, b, c]) { N[p] += nx; N[p + 1] += ny; N[p + 2] += nz; }
    }
    for (let w = 0; w < N.length; w += 3) { const l = Math.hypot(N[w], N[w + 1], N[w + 2]) || 1; N[w] /= l; N[w + 1] /= l; N[w + 2] /= l; }
    return N;
  }
  marco(X, N, w) {      // marco local en el vértice w: tangente (hacia su primer vecino), bitangente, normal
    const v = this.mu.adj[this.mu.off[w]] * 3, i = w * 3;
    const nn = [N[i], N[i + 1], N[i + 2]];
    let tx = X[v] - X[i], ty = X[v + 1] - X[i + 1], tz = X[v + 2] - X[i + 2];
    const d = tx * nn[0] + ty * nn[1] + tz * nn[2]; tx -= d * nn[0]; ty -= d * nn[1]; tz -= d * nn[2];
    const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    const b = [nn[1] * tz - nn[2] * ty, nn[2] * tx - nn[0] * tz, nn[0] * ty - nn[1] * tx];
    return [[tx, ty, tz], b, nn];
  }
  deformar() {
    const U = this.mu, n = U.n, M = U.M, P0 = U.P0, Pk = U.Pk;
    // matrices de piel (espacio del cuerpo): M_j = T(pw_j) · R(qw_j) · T(−rh_j)
    const m4 = new THREE.Matrix4(), t = new THREE.Matrix4();
    for (let j = 0; j < this.n; j++) {
      m4.makeRotationFromQuaternion(this.qw[j]); t.makeTranslation(-this.rh[j].x, -this.rh[j].y, -this.rh[j].z); m4.multiply(t);
      m4.elements[12] += this.pw[j].x; m4.elements[13] += this.pw[j].y; m4.elements[14] += this.pw[j].z;
      const e = m4.elements; M.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]], j * 12);
    }
    if (this.lbs) {
      for (let w = 0; w < n; w++) {
        const x = P0[w * 3], y = P0[w * 3 + 1], z = P0[w * 3 + 2]; let X = 0, Y = 0, Z = 0;
        for (let c = 0; c < 4; c++) {
          const wt = U.sw[w * 4 + c]; if (wt <= 0) continue; const o = U.si[w * 4 + c] * 12;
          X += wt * (M[o] * x + M[o + 3] * y + M[o + 6] * z + M[o + 9]); Y += wt * (M[o + 1] * x + M[o + 4] * y + M[o + 7] * z + M[o + 10]); Z += wt * (M[o + 2] * x + M[o + 5] * y + M[o + 8] * z + M[o + 11]);
        }
        Pk[w * 3] = X; Pk[w * 3 + 1] = Y; Pk[w * 3 + 2] = Z;
      }
    } else {
      // piel con cuaterniones duales (conserva el volumen al doblar: hombro, cadera, rodilla)
      const DQ = U.DQ || (U.DQ = new Float32Array(this.n * 8));
      for (let j = 0; j < this.n; j++) {
        const r = this.qw[j], th = this.rh[j].clone().applyQuaternion(r), tx = this.pw[j].x - th.x, ty = this.pw[j].y - th.y, tz = this.pw[j].z - th.z;
        const o = j * 8; DQ[o] = r.x; DQ[o + 1] = r.y; DQ[o + 2] = r.z; DQ[o + 3] = r.w;
        // dual = 0,5 · (t, 0) · r
        DQ[o + 4] = 0.5 * (tx * r.w + ty * r.z - tz * r.y); DQ[o + 5] = 0.5 * (-tx * r.z + ty * r.w + tz * r.x);
        DQ[o + 6] = 0.5 * (tx * r.y - ty * r.x + tz * r.w); DQ[o + 7] = 0.5 * (-tx * r.x - ty * r.y - tz * r.z);
      }
      for (let w = 0; w < n; w++) {
        let bx = 0, by = 0, bz = 0, bw = 0, dx = 0, dy = 0, dz = 0, dw = 0, o0 = -1;
        for (let c = 0; c < 4; c++) {
          const wt = U.sw[w * 4 + c]; if (wt <= 0) continue; const o = U.si[w * 4 + c] * 8;
          let s = wt; if (o0 < 0) o0 = o; else if (DQ[o] * DQ[o0] + DQ[o + 1] * DQ[o0 + 1] + DQ[o + 2] * DQ[o0 + 2] + DQ[o + 3] * DQ[o0 + 3] < 0) s = -wt;
          bx += s * DQ[o]; by += s * DQ[o + 1]; bz += s * DQ[o + 2]; bw += s * DQ[o + 3]; dx += s * DQ[o + 4]; dy += s * DQ[o + 5]; dz += s * DQ[o + 6]; dw += s * DQ[o + 7];
        }
        const L = Math.hypot(bx, by, bz, bw) || 1; bx /= L; by /= L; bz /= L; bw /= L; dx /= L; dy /= L; dz /= L; dw /= L;
        const x = P0[w * 3], y = P0[w * 3 + 1], z = P0[w * 3 + 2];
        // rotar p con el real (q · p · q*)
        const ix = bw * x + by * z - bz * y, iy = bw * y + bz * x - bx * z, iz = bw * z + bx * y - by * x, iw = -bx * x - by * y - bz * z;
        const rx = ix * bw + iw * -bx + iy * -bz - iz * -by, ry = iy * bw + iw * -by + iz * -bx - ix * -bz, rz = iz * bw + iw * -bz + ix * -by - iy * -bx;
        // traslación t = 2 · (dual · real*)
        const tx = 2 * (-dw * bx + dx * bw - dy * bz + dz * by), ty = 2 * (-dw * by + dy * bw - dz * bx + dx * bz), tz = 2 * (-dw * bz + dz * bw - dx * by + dy * bx);
        Pk[w * 3] = rx + tx; Pk[w * 3 + 1] = ry + ty; Pk[w * 3 + 2] = rz + tz;
      }
    }
    U.T.set(Pk);
    const Sm = this.alisar(U.T, U.Sk);
    const Nn = this.normales(Sm, U.N), Rr = U.R, D = U.D;
    for (let w = 0; w < n; w++) {
      const [tt, b, nn] = this.marco(Sm, Nn, w), d0 = D[w * 3], d1 = D[w * 3 + 1], d2 = D[w * 3 + 2];
      Rr[w * 3] = Sm[w * 3] + d0 * tt[0] + d1 * b[0] + d2 * nn[0];
      Rr[w * 3 + 1] = Sm[w * 3 + 1] + d0 * tt[1] + d1 * b[1] + d2 * nn[1];
      Rr[w * 3 + 2] = Sm[w * 3 + 2] + d0 * tt[2] + d1 * b[2] + d2 * nn[2];
    }
    if (this.sinMush) Rr.set(Pk);
    if (this.sd) {                                   // malla subdividida: posiciones = S · Rr, normales nuevas
      const { rp, col, val, N1, T1, geo } = this.sd, P1 = geo.attributes.position.array;
      for (let r = 0; r < N1; r++) {
        let x = 0, y = 0, z = 0;
        for (let j = rp[r]; j < rp[r + 1]; j++) { const c = col[j] * 3, w = val[j]; x += w * Rr[c]; y += w * Rr[c + 1]; z += w * Rr[c + 2]; }
        P1[r * 3] = x; P1[r * 3 + 1] = y; P1[r * 3 + 2] = z;
      }
      normalesT(P1, T1, geo.attributes.normal.array);
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.computeBoundingSphere();
      return;
    }
    const NR = this.normales(Rr, new Float32Array(n * 3));
    const pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array, id = U.id;
    for (let i = 0; i < id.length; i++) { const w = id[i] * 3; pos[i * 3] = Rr[w]; pos[i * 3 + 1] = Rr[w + 1]; pos[i * 3 + 2] = Rr[w + 2]; nor[i * 3] = NR[w]; nor[i * 3 + 1] = NR[w + 1]; nor[i * 3 + 2] = NR[w + 2]; }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
  prepararSubdiv() {
    const U = this.mu, n = U.n, T0 = U.tris, C = this.C;
    const tris = []; for (let f = 0; f < T0.length; f += 3) { const a = T0[f], b = T0[f + 1], c = T0[f + 2]; if (a !== b && b !== c && c !== a) tris.push(a, b, c); }
    const m = tris.length / 3, emap = new Map(), ea = [], eb = [], eo = [], tE = new Int32Array(m * 3);
    for (let f = 0; f < m; f++) for (let k = 0; k < 3; k++) {
      const a = tris[f * 3 + k], b = tris[f * 3 + (k + 1) % 3], c = tris[f * 3 + (k + 2) % 3];
      const lo = Math.min(a, b), hi = Math.max(a, b), key = lo * n + hi;
      let e = emap.get(key);
      if (e === undefined) { e = ea.length; emap.set(key, e); ea.push(lo); eb.push(hi); eo.push([c]); } else eo[e].push(c);
      tE[f * 3 + k] = e;
    }
    const E = ea.length, N1 = n + E;
    const bnd = new Uint8Array(n), bn = Array.from({ length: n }, () => []);
    for (let e = 0; e < E; e++) if (eo[e].length !== 2) { bnd[ea[e]] = 1; bnd[eb[e]] = 1; bn[ea[e]].push(eb[e]); bn[eb[e]].push(ea[e]); }
    const rows = [];
    for (let v = 0; v < n; v++) {
      if (bnd[v] && bn[v].length === 2) rows.push([[v, 0.75], [bn[v][0], 0.125], [bn[v][1], 0.125]]);
      else if (bnd[v]) rows.push([[v, 1]]);
      else {
        const k = U.off[v + 1] - U.off[v], beta = k > 3 ? 3 / (8 * k) : 3 / 16, r = [[v, 1 - k * beta]];
        for (let j = U.off[v]; j < U.off[v + 1]; j++) r.push([U.adj[j], beta]);
        rows.push(r);
      }
    }
    for (let e = 0; e < E; e++) rows.push(eo[e].length === 2 ? [[ea[e], 0.375], [eb[e], 0.375], [eo[e][0], 0.125], [eo[e][1], 0.125]] : [[ea[e], 0.5], [eb[e], 0.5]]);
    const rp = new Int32Array(N1 + 1); for (let r = 0; r < N1; r++) rp[r + 1] = rp[r] + rows[r].length;
    const col = new Int32Array(rp[N1]), val = new Float32Array(rp[N1]);
    for (let r = 0; r < N1; r++) rows[r].forEach(([c, w], j) => { col[rp[r] + j] = c; val[rp[r] + j] = w; });
    const T1 = new Uint32Array(m * 12);
    for (let f = 0; f < m; f++) {
      const a = tris[f * 3], b = tris[f * 3 + 1], c = tris[f * 3 + 2], ab = n + tE[f * 3], bc = n + tE[f * 3 + 1], ca = n + tE[f * 3 + 2];
      T1.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], f * 12);
    }
    const aplicar = (X, d) => { const Y = new Float32Array(N1 * d); for (let r = 0; r < N1; r++) for (let j = rp[r]; j < rp[r + 1]; j++) for (let q = 0; q < d; q++) Y[r * d + q] += val[j] * X[col[j] * d + q]; return Y; };
    const Z = new Float32Array(n * 3);
    for (let w = 0; w < n; w++) { const r = C.reg[U.rep[w]]; Z[w * 3] = r === 0 ? 1 : 0; Z[w * 3 + 1] = r >= 3 && r <= 5 ? 1 : 0; Z[w * 3 + 2] = r === 9 ? 1 : 0; }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(T1, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(aplicar(U.P0, 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N1 * 3), 3));
    geo.setAttribute('aRest', new THREE.BufferAttribute(aplicar(U.P0, 3), 3));
    geo.setAttribute('aZona', new THREE.BufferAttribute(aplicar(Z, 3), 3));
    normalesT(geo.attributes.position.array, T1, geo.attributes.normal.array);
    this.sd = { rp, col, val, N1, T1, geo };
    this.mesh.geometry = geo;
  }
  // centro de masas (cuerpo + barra), espacio del cuerpo
  cdm(conBarra = true) {
    const I = this.i, c = V(), add = (p, m) => c.addScaledVector(p, m);
    let m = 0;
    for (const s of ['L', 'R']) for (const [a, b, f, t] of SEG) { const pa = this.pw[I[`${a}.${s}`]], pb = this.pw[I[`${b}.${s}`]]; add(pa.clone().lerp(pb, t), f * MASA); m += f * MASA; }
    // pies (fijos), tronco y cabeza
    for (const s of ['L', 'R']) { add(this.punto(I[`foot.${s}`], V(0.19 * (s === 'L' ? 1 : -1), 0.05, 0.09)), 0.0137 * MASA); m += 0.0137 * MASA; }
    const pel = this.pw[I['upperleg01.L']].clone().lerp(this.pw[I['upperleg01.R']], 0.5), c7 = this.pw[I.neck01];
    add(pel.clone().lerp(c7, 0.45), 0.4346 * MASA); m += 0.4346 * MASA;
    add(this.punto(I.head, V(0, 1.72, 0.05)), 0.0694 * MASA); m += 0.0694 * MASA;
    if (conBarra) { add(this.barra, BARRA_KG); m += BARRA_KG; }
    return c.multiplyScalar(1 / m);
  }
  // ---------------------------------------------------------------- RESOLVER: profundidad → pose equilibrada
  // r: { flex: flexión de rodilla buscada (°), tronco (°), …resto de q } → busca dy (altura) y dz (cadera atrás) para que la rodilla
  // llegue a esa flexión y el centro de masas quede sobre el medio del pie. Con «frenada: true» la rodilla no pasa de la punta del pie:
  // se busca además la inclinación del tronco (tres incógnitas).
  resolver(r) {
    const zMid = r.zMid ?? 0.072;                        // el medio del pie (equilibrio), un poco por delante del tobillo
    const q = { ...r }, I = this.i;
    let x = [q.dy ?? -0.2 * (r.flex / 90), q.dz ?? -0.12 * (r.flex / 90), q.tronco ?? 20];
    const nVar = r.frenada ? 3 : 2;
    const zPunta = r.zPunta ?? 0.2;                     // la punta del pie (x≈0,18; z≈0,22 en reposo, girada hacia fuera)
    let flex = r.flex, sobra = 0;
    const res = x => {
      q.dy = x[0]; q.dz = x[1]; if (nVar === 3) q.tronco = x[2];
      const p = this.posar(q), c = this.cdm(r.conBarra !== false);
      // con «sobra» > 0, la cadera más allá de donde llega la pierna cuenta como flexión negativa (≈ 4° por mm, la misma
      // pendiente que la pierna casi estirada): así no hay meseta (pierna bloqueada a 3,6°) donde Newton se quede parado
      const e = [(0.5 * (p.flexL + p.flexR) - sobra * p.sobra - flex) / 40, (c.z - zMid) / 0.05];
      if (nVar === 3) e.push((Math.max(p.rodillaL.z, p.rodillaR.z) - zPunta) / 0.05);
      return e;
    };
    // Newton; con «freno» (paso a la mitad mientras el error no baje) solo en la continuación de abajo
    const newton = (x, its, freno) => {
      for (let it = 0; it < its; it++) {
        const e0 = res(x), n0 = Math.hypot(...e0);
        if (n0 < 1e-4) break;
        const J = [];
        for (let j = 0; j < nVar; j++) { const xh = x.slice(); const h = j === 2 ? 0.2 : 0.002; xh[j] += h; const e1 = res(xh); J.push(e1.map((v, k) => (v - e0[k]) / h)); }
        // resolver J^T·dx = −e (J[j][k] = ∂e_k/∂x_j)
        const A = [], b = [];
        for (let k = 0; k < nVar; k++) { A.push([]); for (let j = 0; j < nVar; j++) A[k].push(J[j][k]); b.push(-e0[k]); }
        const dx = resolverLineal(A, b);
        if (!dx) break;
        const paso = dx.map((d, j) => cl(d, j === 2 ? -15 : -0.12, j === 2 ? 15 : 0.12));
        let k = 1;
        if (freno) while (k > 1 / 64 && Math.hypot(...res(x.map((v, j) => v + k * paso[j]))) >= n0) k /= 2;
        for (let j = 0; j < nVar; j++) x[j] += k * paso[j];
      }
      return Math.hypot(...res(x));
    };
    const err = newton(x, 14, false);
    // Con poca flexión (< ≈ 21°) el arranque de arriba deja la pierna estirada del todo (la rodilla se queda a 3,6° pidas lo que
    // pidas, con el pie despegado ≈ 1 cm del suelo) y al pasar de ≈ 21° la rodilla pega un salto. Si no ha llegado: se resuelve a
    // 30° (ahí sí llega) y se baja la flexión poco a poco hasta la pedida, partiendo cada vez de la anterior y sin meseta (sobra).
    if (err > 1e-3 && r.dy === undefined && r.dz === undefined && r.flex < 30) {
      const y = [-0.2 * (30 / 90), -0.12 * (30 / 90), r.tronco ?? 20];
      sobra = 4000;
      for (flex = 30; ; flex = Math.max(r.flex, flex - 2)) { newton(y, 14, true); if (flex === r.flex) break; }
      if (newton(y, 14, true) < err) x = y;
      flex = r.flex; sobra = 0;
    }
    res(x);
    return this.pose;
  }
}

function normalesT(X, t, N) {
  N.fill(0);
  for (let k = 0; k < t.length; k += 3) {
    const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3;
    const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  for (let w = 0; w < N.length; w += 3) { const l = Math.hypot(N[w], N[w + 1], N[w + 2]) || 1; N[w] /= l; N[w + 1] /= l; N[w + 2] /= l; }
  return N;
}
function resolverLineal(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}

// ---------------------------------------------------------------- BARRA OLÍMPICA (20 kg) con dos discos de 20 kg (bumper negros)
// Medidas reglamentarias: 2,20 m, 28 mm de diámetro en el centro, mangas de 50 mm, collarines; discos de 450 mm.
export function crearBarra(o = {}) {
  const G = new THREE.Group();
  const acero = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.32 });
  const moleteado = new THREE.MeshStandardMaterial({ color: 0x9fa3a8, metalness: 1, roughness: 0.55, map: texMoleteado(), bumpMap: texMoleteado(true), bumpScale: 1.2 });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xdfe2e6, metalness: 1, roughness: 0.18 });
  const cyl = (r, l, m, x) => { const g = new THREE.CylinderGeometry(r, r, l, 40, 1); g.rotateZ(Math.PI / 2); const mm = new THREE.Mesh(g, m); mm.position.x = x; mm.castShadow = true; mm.receiveShadow = true; G.add(mm); return mm; };
  cyl(0.014, 1.31, moleteado, 0);
  for (const s of [-1, 1]) {
    cyl(0.025, 0.03, cromo, s * 0.67);                  // collar interior
    cyl(0.025, 0.415, cromo, s * (0.685 + 0.2075));     // manga
    // discos
    const disco = discoBumper(o.colorDisco);
    disco.position.x = s * (0.685 + 0.035); disco.rotation.y = s > 0 ? 0 : Math.PI; G.add(disco);
    const cierre = cyl(0.04, 0.03, acero, s * (0.685 + 0.07 + 0.015));
    void cierre;
  }
  return G;
}
export function discoBumper(color) {
  const G = new THREE.Group();
  const goma = new THREE.MeshStandardMaterial({ color: color ?? 0x1b1c1e, roughness: 0.78, metalness: 0 });
  const cara = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, map: texDisco() });
  const prof = 0.066, R = 0.225;
  const lado = new THREE.Mesh(new THREE.CylinderGeometry(R, R, prof, 96, 1, true), goma); lado.rotation.z = Math.PI / 2;
  const tapa = (s) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.026, R, 96, 1), cara); m.rotation.y = s * Math.PI / 2; m.position.x = s * prof / 2; return m; };
  for (const m of [lado, tapa(1), tapa(-1)]) { m.castShadow = true; m.receiveShadow = true; G.add(m); }
  const buje = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, prof + 0.004, 48), new THREE.MeshStandardMaterial({ color: 0xc8cbcf, metalness: 1, roughness: 0.25 }));
  buje.rotation.z = Math.PI / 2; G.add(buje);
  return G;
}
let TXD = null;
function texDisco() {
  if (TXD) return TXD;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#1d1e20'; g.fillRect(0, 0, 1024, 1024);
  // anillo de la marca y relieve (la cara de un disco de goma)
  g.strokeStyle = '#2a2b2e'; g.lineWidth = 16; g.beginPath(); g.arc(512, 512, 470, 0, 7); g.stroke();
  g.strokeStyle = '#26272a'; g.lineWidth = 6; g.beginPath(); g.arc(512, 512, 200, 0, 7); g.stroke();
  g.fillStyle = '#e9e9e6'; g.font = '900 120px InterK, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(512, 512); g.fillText('20 KG', 0, -330); g.rotate(Math.PI); g.fillText('20 KG', 0, -330); g.restore();
  TXD = new THREE.CanvasTexture(c); TXD.colorSpace = THREE.SRGBColorSpace; TXD.anisotropy = 8;
  // el anillo usa coordenadas UV radiales de RingGeometry: se pinta en polar
  TXD.center.set(0.5, 0.5);
  return TXD;
}
const TXM = {};
function texMoleteado(bump) {
  const k = bump ? 'b' : 'c'; if (TXM[k]) return TXM[k];
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = bump ? '#808080' : '#a4a8ad'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = bump ? '#202020' : '#7d8186'; g.lineWidth = 3;
  for (let i = -64; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 1); if (!bump) t.colorSpace = THREE.SRGBColorSpace;
  return (TXM[k] = t);
}
