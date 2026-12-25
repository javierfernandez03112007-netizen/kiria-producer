// LA MANGUERA de 45: del racor del aparato a la boca del camión, por sitios.MANGUERA. Vacía es una cinta plana (74 × 8 mm) con pliegues y una vuelta;
// el agua llega DESDE EL CAMIÓN: un frente la hincha (Ø 52 mm, tersa), con un latigazo al pasar. Función pura: set({ lleno, alza, p0, d0, p1, t, moj }).
//   const H = makeManguera({ MANGUERA, boca, d, hT })   → { G, set(e), L (largo), frente }      s = metros desde el racor del aparato
import * as THREE from 'three';
import { GL_RUIDO } from './aparato.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const gau = (x, w) => Math.exp(-(x / w) * (x / w));
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ el tejido: trama cruzada (color y relieve) con el hilo azul de identificación y el roce
function tejido() {
  const W = 256, H = 1024, c = document.createElement('canvas'), a = document.createElement('canvas'); c.width = a.width = W; c.height = a.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), hh = new Float32Array(W * H);
  // W = 64 mm a lo largo · H = la vuelta entera, 163 mm
  const NX = 36, NY = 96;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W * NX, v = j / H * NY, iu = Math.floor(u), iv = Math.floor(v), arriba = (iu + iv * 2) % 4 < 2, fu = Math.abs(Math.sin(Math.PI * u)), fv = Math.abs(Math.sin(Math.PI * v));       // sarga 2/2
    const h = arriba ? 0.55 + 0.45 * Math.pow(fv, 0.6) : 0.25 + 0.4 * Math.pow(fu, 0.6) * fv, k = (0.84 + 0.17 * h) * (0.982 + 0.036 * rnd(iv * 3.1 + 5)); hh[j * W + i] = h;
    const o = (j * W + i) * 4, d = Math.min(Math.abs(v % 48 - 20.5), Math.abs(v % 48 - 24.5)), az = d < 1 && arriba ? 0.8 : 0; let r = 214 * k, g = 205 * k, b = 184 * k; r = mx(r, 52 * k, az); g = mx(g, 84 * k, az); b = mx(b, 132 * k, az);
    im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const y = a.getContext('2d'), n = y.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const dx = hh[j * W + (i + W - 1) % W] - hh[j * W + (i + 1) % W], dy = hh[((j + H - 1) % H) * W + i] - hh[((j + 1) % H) * W + i], k = 0.95, l = 127.5 / Math.hypot(dx * k, dy * k, 1), o = (j * W + i) * 4; n.data[o] = 127.5 + dx * k * l; n.data[o + 1] = 127.5 - dy * k * l; n.data[o + 2] = 127.5 + l; n.data[o + 3] = 255; }
  y.putImageData(n, 0, 0);
  const T = (q, s) => { const t = new THREE.CanvasTexture(q); if (s) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return [T(c, true), T(a, false)];
}

export const R_H = 0.026, R_CUELLO = 0.0272;
export function makeManguera({ MANGUERA, boca, d, hT }) {
  const G = new THREE.Group(); G.name = 'manguera';
  const NR = 22, S0 = 3.2, N0 = 210, N1 = 150, NS = N0 + N1, ALZ = 0.0026;                       // fina los 3,2 primeros metros (los que se ven de cerca)
  const [map, normalMap] = tejido(), U = { uMoj: { value: 0 }, uFue: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.88, metalness: 0 });
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aH; varying vec4 vH; varying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvH=aH; vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vH; varying vec3 vW; uniform float uMoj;\n' + GL_RUIDO)
      // vH: x = metros, y = vuelta (0–1), z = cuánto llena, w = luz que llega. Suciedad de rodar por el asfalto, roces oscuros y el canto doblado más gastado
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mj; { vec3 q=vec3(vH.x*9.,sin(vH.y*6.2832)*1.6,cos(vH.y*6.2832)*1.6); float a=qF(q), b=qF(q*4.7+3.), c=qN(vec3(vH.x*46.,vH.y*70.,2.)); float su=smoothstep(.46,.78,a)*.42+smoothstep(.60,.76,b)*.30+smoothstep(.70,.86,c)*.16;
          float cn=pow(abs(cos(vH.y*6.2832)),10.)*(1.-vH.z); su=clamp(su+.22*cn,0.,.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.185,.165)*(.7+.6*b),su*.72); diffuseColor.rgb*=mix(.94,1.03,a);
          mj=uMoj*smoothstep(3.4,.2,vH.x+1.2*(b-.5)); diffuseColor.rgb*=mix(1.,.62,mj); diffuseColor.rgb*=mix(1.,vH.w,.55); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,mj);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vH.w; reflectedLight.indirectSpecular*=vH.w*vH.w;');
  }; mat.customProgramCacheKey = () => 'manguera45';
  const nv = NS * (NR + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), aH = new Float32Array(nv * 4), idx = [];
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(), at = (n, a, k) => { const q = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; };
  const Q = [at('position', pos, 3), at('normal', nor, 3), at('uv', uv, 2), at('aH', aH, 4)]; g.setIndex(idx);
  const tubo = new THREE.Mesh(g, mat); tubo.castShadow = tubo.receiveShadow = true; tubo.frustumCulled = false; tubo.name = 'manguera45'; G.add(tubo);
  // sombra de contacto: una cinta oscura bajo ella (el mapa de sombras no pinta nada de menos de 2 cm de alto)
  const hp = new Float32Array(NS * 4 * 3), hc = new Float32Array(NS * 4 * 4), hi = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; hi.push(a, a + 1, b, a + 1, b + 1, b); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3).setUsage(THREE.DynamicDrawUsage)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 4).setUsage(THREE.DynamicDrawUsage)); hg.setIndex(hi);
  const som = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x08090b, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })); som.frustumCulled = false; som.renderOrder = 3; som.name = 'sombra_manguera'; G.add(som);

  // el trazado del suelo: curva suave por los puntos del mapa (sin el primero, que lo pone el racor)
  const suelo = new THREE.CatmullRomCurve3(MANGUERA.slice(1).map(([x, z]) => V(x, 0, z)), false, 'centripetal'), zI = MANGUERA[1][1], B = V(...boca), DB = V(...d).normalize();
  const _b = [V(), V(), V(), V()], bez = (P, u, o) => { const w = 1 - u; return o.set(0, 0, 0).addScaledVector(P[0], w * w * w).addScaledVector(P[1], 3 * w * w * u).addScaledVector(P[2], 3 * w * u * u).addScaledVector(P[3], u * u * u); };
  const ND = 620, D = Array.from({ length: ND }, () => V()), D2 = Array.from({ length: ND }, () => V()), acc = new Float32Array(ND), C = Array.from({ length: NS }, () => V()), T = Array.from({ length: NS }, () => V()), f_ = new Float32Array(NS), s_ = new Float32Array(NS), sd = V(), up = V(), pv = V(), a_ = V(), b_ = V(), c_ = V();
  const out = { G, L: 17, mat, U, frente: 0 };

  // e: { lleno 0–1, alza 0–1, p0 (cola del racor), d0 (hacia dónde sale), p1 (fin de la espiga), t, moj, reposo (s desde que se llenó del todo) }
  out.set = e => {
    const { lleno, alza: al, p0, d0, p1 } = e, fin = B.clone().addScaledVector(DB, 0.045);
    // 1 · el camino: espiga (rígida) → bajada al suelo → el mapa → subida a la boca del camión
    const z3 = p1.z + mx(0.30, 0.56, sm(0.5, 1, lleno)) + 0.76 * al, n1 = 90, n3 = 90, n2 = ND - n1 - n3; let k = 0;
    { const u3 = suelo.getPoint(0), x3 = u3.x + 0.02; _b[0].copy(p1); const caida = p1.y, dl = z3 - p1.z; _b[1].copy(p1).addScaledVector(d0, dl * mx(mx(0.30, 0.44, sm(0.5, 1, lleno)), 0.5, al)); _b[3].set(x3, 0, z3); _b[2].set(x3 - 0.05 * al, 0, z3 - dl * mx(0.52, 0.42, al)); if (_b[1].y < 0) _b[1].y = 0; if (al < 0.02 && _b[1].y > caida) _b[1].y = caida;
      for (let i = 0; i < n1; i++) { const u = i / (n1 - 1); if (u < 0.12) D[k++].copy(p0).lerp(p1, u / 0.12); else bez(_b, (u - 0.12) / 0.88, D[k++]); } }
    { const zf = z3, tot = n2; for (let i = 1; i <= tot; i++) { const u = i / (tot + 1); if (zf < zI) { const r = 0.06; if (u < r) { const q = suelo.getPoint(0); D[k].set(mx(q.x + 0.02, q.x, u / r), 0, mx(zf, zI, u / r)); } else suelo.getPoint((u - r) / (1 - r), D[k]); } else { const u0 = Math.min(0.5, (zf - zI) / 4.2 / 2.2); suelo.getPoint(mx(u0, 1, u), D[k]); if (u < 0.1) D[k].x = mx(_b[3].x, D[k].x, sm(0, 0.1, u)); } k++; } }
    { const q = suelo.getPoint(1), tq = suelo.getTangent(1); _b[0].copy(q); _b[1].copy(q).addScaledVector(tq, 0.36); _b[2].copy(fin).addScaledVector(DB, 0.44); _b[2].y += 0.03; _b[3].copy(fin); for (let i = 0; i < n3; i++) bez(_b, (i + 1) / n3, D[k++]); }
    for (let r = 0; r < 5; r++) { for (let i = 1; i < ND - 1; i++) D2[i].copy(D[i - 1]).add(D[i + 1]).multiplyScalar(0.25).addScaledVector(D[i], 0.5); for (let i = 12; i < ND - 6; i++) D[i].copy(D2[i]); }
    acc[0] = 0; for (let i = 1; i < ND; i++) acc[i] = acc[i - 1] + D[i].distanceTo(D[i - 1]); const L = acc[ND - 1]; out.L = L;
    // 2 · el frente del agua (m desde el racor): cruza lo que no se ve en un quinto del tiempo y los últimos 1,15 m (los del plano cercano) despacio
    const VIS = 1.15, U0 = 0.20, u = lleno, F = u < U0 ? mx(L + 0.5, VIS, u / U0) : mx(VIS, -0.42, Math.pow(cl((u - U0) / (1 - U0)), 0.94)); out.frente = F;
    const quieto = e.reposo ?? 0;                                                    // el latigazo se apaga al llegar
    let q = 0; for (let i = 0; i < NS; i++) {
      const s = i < N0 ? S0 * i / (N0 - 1) : S0 + (L - S0) * (i - N0 + 1) / N1; while (q < ND - 2 && acc[q + 1] < s) q++; C[i].copy(D[q]).lerp(D[q + 1], cl((s - acc[q]) / Math.max(1e-6, acc[q + 1] - acc[q]))); s_[i] = s;
      f_[i] = sm(-0.06, 0.34, s - F);
    }
    for (let i = 0; i < NS; i++) { T[i].copy(C[Math.min(NS - 1, i + 1)]).sub(C[Math.max(0, i - 1)]).normalize(); }
    // 3 · las ondas del suelo: vacía serpentea y hace una panza; llena se tensa. Al pasar el frente, un latigazo de lado y un brinco
    const sL = L; pv.set(1, 0, 0);
    for (let i = 0; i < NS; i++) {
      const s = s_[i], f = f_[i], dl = s - F, ent = sm(0.26, 0.8, s) * sm(0, 1.2, sL - s), c = C[i]; sd.crossVectors(T[i], UP); if (sd.lengthSq() < 0.05) sd.copy(pv); sd.normalize(); pv.copy(sd);
      const va = 0.034 * Math.sin(s * 4.35 + 0.4) + 0.019 * Math.sin(s * 9.7 + 2.1) + 0.10 * al * gau(s - 1.45, 0.55), ll = 0.012 * Math.sin(s * 2.1 + 1.1) + 0.007 * Math.sin(s * 5.3);
      const lat = 0.072 * Math.sin(dl * 7.2 - 0.5) * gau(dl - 0.18, 0.44) * sm(0, 0.04, u) * (1 - sm(0.80, 1, u)) + (u >= 1 ? 0.030 * Math.sin(s * 5.2 - quieto * 26) * gau(s - 0.9, 0.7) * sm(0, 0.07, quieto) * Math.exp(-quieto * 7) : 0);
      c.addScaledVector(sd, ent * (mx(va, ll, f) + lat)); c.y += ent * (0.022 * gau(dl - 0.02, 0.13) * sm(0, 0.04, u) * (1 - sm(0.92, 1, u)) + (1 - f) * 0.011 * Math.pow(Math.max(0, Math.sin(s * 6.1 + 1.9)), 3) * (1 - al * 0.5));
    }
    for (let i = 0; i < NS; i++) T[i].copy(C[Math.min(NS - 1, i + 1)]).sub(C[Math.max(0, i - 1)]).normalize();
    // 4 · la sección: superelipse de perímetro constante (cinta ↔ tubo), girada sobre su eje; la cinta da una vuelta entera de canto a 1,02 m
    pv.set(1, 0, 0);
    for (let i = 0; i < NS; i++) {
      const s = s_[i], f = f_[i], dl = s - F, c = C[i], tg = T[i], cuello = sm(0.17, 0.052, s), cuC = sm(0.24, 0.05, sL - s), cu = Math.max(cuello, cuC), hin = f * (1 + 0.10 * gau(dl - 0.30, 0.16) * sm(0, 0.04, u) * (1 - sm(0.92, 1, u)));
      let b = mx(0.0041 + 0.0012 * Math.sin(s * 11.3) * Math.sin(s * 4.1), R_H, hin); let a = Math.sqrt(Math.max(b * b * 0.6, 2 * R_H * R_H - b * b)); if (f > 0.98) a = b; const n = mx(3.4, 2, sm(0, 0.8, f)); b = mx(b, R_CUELLO, cu); a = mx(a, R_CUELLO, cu); const ex = 2 / mx(n, 2, cu);
      const vu = (1 - f) * (1 - cu) * (Math.PI * sm(0.80, 1.24, s) + 0.10 * Math.sin(s * 5.1 + 0.7) + 0.55 * gau(s - 2.05, 0.16) * Math.sin(s * 9)), cf = Math.cos(vu), sf = Math.sin(vu);
      sd.crossVectors(tg, UP); if (sd.lengthSq() < 0.03) sd.copy(pv); sd.normalize(); if (sd.dot(pv) < 0 && i) sd.negate(); pv.copy(sd); up.crossVectors(sd, tg).normalize();
      const ext = Math.hypot(a * sf, b * cf), g0 = hT(c.x, c.z), y = Math.max(c.y, g0 + ext + ALZ); c.y = y;
      const libre = sm(0.0, 0.05, y - ext - g0);                                                       // 0 = apoyada
      for (let j = 0; j <= NR; j++) {
        const th = j / NR * TAU, co = Math.cos(th), si = Math.sin(th), px = a * Math.sign(co) * Math.pow(Math.abs(co), ex), pl = (1 - f) * (1 - cu), py = b * Math.sign(si) * Math.pow(Math.abs(si), ex) * (1 + pl * (-0.42 + 1.05 * sm(0.45, 0.9, Math.abs(co)))) + pl * 0.0011 * Math.sin(s * 47 + co * 3.1 + 2 * Math.sin(s * 13)) * (1 - Math.abs(co)), X = px * cf - py * sf, Y = px * sf + py * cf, o = i * (NR + 1) + j;
        const yy = Math.max(c.y + sd.y * X + up.y * Y, g0 + ALZ);                    // por debajo se aplasta contra el suelo, no lo atraviesa
        pos[o * 3] = c.x + sd.x * X + up.x * Y; pos[o * 3 + 1] = yy; pos[o * 3 + 2] = c.z + sd.z * X + up.z * Y; uv[o * 2] = s / 0.064; uv[o * 2 + 1] = j / NR;
        aH[o * 4] = s; aH[o * 4 + 1] = j / NR; aH[o * 4 + 2] = f; aH[o * 4 + 3] = mx(mx(0.30, 1, sm(-0.02, 0.055, yy - g0 + 0.5 * Math.max(0, Y))), 1, libre * 0.6);
      }
      // la sombra: del ancho de la manguera, corrida hacia donde cae (sol a la izquierda y detrás)
      const an = Math.hypot(a * cf, b * sf), fz = (1 - sm(0.0, 0.10, y - ext - g0)) * sm(0.02, 0.16, s), dx = 0.006 + 0.25 * ext, dz = -0.007 - 0.32 * ext; [-1, -0.45, 0.45, 1].forEach((w, m) => { const e2 = Math.abs(w) < 0.6, an2 = e2 ? an * 0.92 : an + 0.026 + 0.3 * ext, o = i * 4 + m, sg = Math.sign(w); hp[o * 3] = c.x + sd.x * an2 * sg + dx * (e2 ? 0.5 : 1); hp[o * 3 + 2] = c.z + sd.z * an2 * sg + dz * (e2 ? 0.5 : 1); hp[o * 3 + 1] = hT(hp[o * 3], hp[o * 3 + 2]) + 0.0022; hc[o * 4 + 3] = e2 ? 0.62 * fz : 0; });
    }
    // 5 · normales por diferencias (la forma cambia en cada fotograma)
    const R1 = NR + 1; for (let i = 0; i < NS; i++) for (let j = 0; j <= NR; j++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(NS - 1, i + 1), j0 = j === 0 ? NR - 1 : j - 1, j1 = j === NR ? 1 : j + 1, A = (i1 * R1 + j) * 3, Bq = (i0 * R1 + j) * 3, Cq = (i * R1 + j1) * 3, Dq = (i * R1 + j0) * 3, o = (i * R1 + j) * 3;
      a_.set(pos[A] - pos[Bq], pos[A + 1] - pos[Bq + 1], pos[A + 2] - pos[Bq + 2]); b_.set(pos[Cq] - pos[Dq], pos[Cq + 1] - pos[Dq + 1], pos[Cq + 2] - pos[Dq + 2]); c_.crossVectors(a_, b_); const l = c_.length(); if (l < 1e-12) c_.set(0, 1, 0); else c_.multiplyScalar(1 / l); nor[o] = c_.x; nor[o + 1] = c_.y; nor[o + 2] = c_.z;
    }
    for (const w of Q) w.needsUpdate = true; hg.attributes.position.needsUpdate = hg.attributes.color.needsUpdate = true; U.uMoj.value = e.moj ?? 0;
    return out;
  };
  return out;
}
