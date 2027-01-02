// LA MANGUERA: dos compañeros esperan agachados a la izquierda de la puerta con la manguera cargada; cuando el vecino ya ha salido, corren a la puerta y echan agua adentro. Su cuerpo lo dibuja la multitud (cola.js los pide con gente(t)); aquí van la lanza, la manguera y el chorro.
//   const W = makeManguera(THREE, R, ctx) → { G, set(t, cam), gente(t), ancla('lanza', t) }      TODO es función pura de t
import { cl, mx, sm } from './estado.js';
import { Tubo, denso } from './tubo.js';
import { torno } from './pertiga_kit.js';
import { makeChorro } from './chorro.js';
const TAU = Math.PI * 2;
export async function makeManguera(THREE, R, ctx) {
  const { S, SIT } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), AY = SIT.ACERA.y, X = ctx.M.cola.X, CL = X.CL, EJE = X.EJE; G.name = 'manguera';
  const sale = (i, t) => { const q = S.mangueraEn(i, t), c = S.cuento(t), ta = q.t0, es = ['mEspera', c / CL.mEspera.T + 0.37 * i], co = ['mCorre', q.s / CL.mCorre.d + 0.3 * i], ag = ['mAgua', t / CL.mAgua.T + 0.4 * i], k1 = sm(ta - 0.10, ta + 0.16, t), k2 = sm(ta + 0.50, ta + 0.78, t); const o = { x: q.x, z: q.z, y: AY, yaw: q.yaw, sem: 0.3 + 0.4 * i }; return t > TB.cambio || k1 <= 0 ? { ...o, a: es, k: 0 } : k1 < 1 ? { ...o, a: es, b: co, k: k1 } : { ...o, a: co, b: ag, k: k2 }; };
  const gente = t => [sale(0, t), sale(1, t)];
  // las dos manos de cada uno, en el mundo
  const manos = q => { const A = [0, 1].map(j => { const a = EJE[q.a[0]][j].clone(); return q.b ? a.lerp(EJE[q.b[0]][j], q.k) : a; }), c = Math.cos(q.yaw), s = Math.sin(q.yaw); return A.map(p => V(q.x + p.x * c + p.z * s, q.y + p.y, q.z - p.x * s + p.z * c)); };
  // ------------------------------------------------------------------ la lanza y la manguera
  const neg = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55 }), rojo = new THREE.MeshStandardMaterial({ color: 0xb3150e, roughness: 0.38, metalness: 0.1 }), met = new THREE.MeshStandardMaterial({ color: 0xc9cccf, roughness: 0.28, metalness: 0.95 }), LZ = new THREE.Group(); G.add(LZ);
  for (const [p, m] of [[[[0.0, -0.10], [0.034, -0.10], [0.036, -0.02], [0.030, 0.0], [0.028, 0.12], [0.036, 0.14], [0.036, 0.16]], met], [[[0.036, 0.16], [0.046, 0.17], [0.046, 0.27], [0.041, 0.285]], rojo], [[[0.041, 0.285], [0.050, 0.295], [0.052, 0.345], [0.040, 0.350], [0.032, 0.325], [0.0, 0.320]], neg]]) { const o = new THREE.Mesh(torno(p, 24), m); o.castShadow = o.receiveShadow = true; LZ.add(o); }
  const lona = R.lienzo ? null : null; void lona; const tex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c8a92c'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 4) for (let i = 0; i < 64; i += 4) { const h = Math.sin(i * 12.9 + y * 78.2) * 43758.5; x.fillStyle = `rgba(${(h - Math.floor(h)) > 0.5 ? '255,236,150' : '70,52,8'},${0.10 + 0.12 * ((i + y) / 4 % 2)})`; x.fillRect(i, y, 4, 4); } x.fillStyle = '#1d1c1a'; x.fillRect(13, 0, 5, 128); x.fillRect(45, 0, 5, 128); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 12); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const MG = new Tubo(THREE, { n: 190, nr: 12, r: 0.030, mat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 }) }); G.add(MG.o);
  let clave = '', A0 = V(0, 0, 0), D0 = V(0, 0, 1), BOCA = V(0, 0, 0); const q4 = new THREE.Quaternion(), Z = V(0, 0, 1), R0 = 0.032;
  function coloca(t) {
    const [q1, q2] = gente(t), [a1, b1] = manos(q1), [a2, b2] = manos(q2), d1 = a1.clone().sub(b1).normalize(), d2 = a2.clone().sub(b2).normalize(), su = p => p.setY(Math.max(p.y, AY + R0)), at = (p, d, m, y) => { const o = p.clone().addScaledVector(d, -m); o.y = y; return su(o); }, tie = () => AY + R0;
    const h1 = Math.max(AY + 0.30, b1.y - 0.34), L = [a1.clone().addScaledVector(d1, 0.02), b1.clone(), at(b1, d1, 0.30, b1.y - 0.16), a2.clone().add(b1).multiplyScalar(0.5).setY(Math.min(h1, a2.y - 0.20)).addScaledVector(V(-d1.z, 0, d1.x), 0.05), a2.clone().addScaledVector(d2, 0.20).setY(a2.y - 0.02), a2.clone(), b2.clone(), at(b2, d2, 0.30, b2.y - 0.20), at(b2, d2, 0.72, mx(AY + 0.26, AY + 0.20, q1.k || 0)), at(b2, d2, 1.15, tie()).add(V(0, 0, -0.06)), V(b2.x - 2.1, tie(), 1.35), V(-6.0, tie(), 1.02), V(-7.6, tie(), 1.16), V(-9.6, tie(), 0.98), V(-13.0, tie(), 1.10)];
    MG.pon(denso(THREE, L, 220), { v0: 0 }); A0 = a1; D0 = d1; LZ.position.copy(a1); LZ.quaternion.copy(q4.setFromUnitVectors(Z, d1)); BOCA.copy(a1).addScaledVector(d1, 0.35);
  }
  // ------------------------------------------------------------------ el chorro: entra por la puerta y rompe en el fuego
  const FU = SIT.FUEGO_PORTAL, CH = makeChorro(THREE, { origen: V(0, 1.2, 1.4), destino: V(1.42, FU.y + 0.75, FU.z + 0.25), grosor: 0.95, suelo: AY, calor: 0.25, arco: 0.05, tan: 0.0, nGotas: 1500, nSalpica: 420, nNube: 20, nVapor: 40, viento: V(0.3, 0.1, 0.9) }); G.add(CH.G);
  function set(t, cam) {
    const mue = t > TB.avanza - 0.2 && t < TB.agua + 0.4, k = mue ? 'm' + t.toFixed(4) : t > TB.cambio || t < TB.avanza ? 'a' : 'b'; if (k !== clave) { coloca(t); clave = k; }
    const a = S.agua(t), xb = 0.22 * Math.sin((t - TB.agua) * 2.1); CH.mover(BOCA, V(1.42 + xb, FU.y + 0.70 + 0.2 * Math.sin((t - TB.agua) * 1.4), FU.z + 0.25)); CH.update(t, cam, { k: a, vapor: a * S.fuego(t) * 0.5 });
  }
  const ancla = (n, t) => (n === 'lanza' ? (coloca(t), clave = '', [BOCA.x, BOCA.y, BOCA.z]) : null);
  return { G, set, gente, ancla, CH, coloca };
}
