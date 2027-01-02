// EL MAPA de «La rotonda» (metros; Y arriba; la calzada es y = 0). Una rotonda de un carril con cuatro salidas (A, B, C y D, en el orden en que se pasan) y, enfrente mismo de la C, la casa que arde.
// X, al este; +Z, al sur; −Z, al norte (hacia la casa). Centro de la rotonda, (0, 0). Ángulos como en matemáticas (0 = +X, 90 = −Z): se circula al revés que el reloj. El sol, bajo, entra por −X y −Z (E.dir). NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), f), mx(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fb = (x, y) => 0.53 * n2(x, y) + 0.27 * n2(x * 2.03 + 11, y * 2.03 + 5) + 0.13 * n2(x * 4.1 + 3, y * 4.1 + 17) + 0.07 * n2(x * 8.3 + 1, y * 8.3 + 9);
export const GR = Math.PI / 180;

// ------------------------------------------------------------------ LA ROTONDA: rodera del eje trasero, isleta, orla adoquinada y borde de fuera
export const RO = { r: 7.0, isla: 4.5, orla: 5.2, fuera: 10.8 };
export const ACERA = 0.15;                                                                           // lo que sube la acera
// LAS SALIDAS: a, ángulo (grados); m, medio ancho; w, a cuánto del eje va el carril de salir (a la derecha del que sale)
export const SAL = { A: { a: -40, m: 3.5 }, B: { a: 42, m: 3.5 }, C: { a: 90, m: 3.7 }, D: { a: 180, m: 3.5 } }, CARRIL = 1.75;
export const enSalida = (s, u, w = 0) => { const a = (SAL[s] ? SAL[s].a : s) * GR, c = Math.cos(a), e = Math.sin(a); return [u * c + w * e, -u * e + w * c]; };      // u, hacia fuera; w, a la derecha del que sale → [x, z]
export const VALLA = { u: 15.4 };                                                                    // la B está cortada: la valla, a esta distancia del centro
export const FONDO_C = -21.6;                                                                       // la C acaba delante de la casa: hasta aquí, calzada

// ------------------------------------------------------------------ LA CASA QUE ARDE: fachada en z1, mirando a +Z (a la rotonda). Bajo y dos plantas; azotea transitable, con barandilla de barrotes por delante
export const CASA = { x0: -5.5, x1: 5.5, z0: -33, z1: -24, bajo: 3.6, planta: 2.9, alto: 9.4, baran: 1.02 };
export const VEN = [{ x: -1.85, y: 7.95, w: 2.1, h: 1.7 }, { x: 1.85, y: 7.95, w: 2.1, h: 1.7 }];         // las dos ventanas por las que sale el fuego (centro). La primera, SIEMPRE la de menos x: fuego.js junta los dos humos contando con eso
// la vecina alta: su medianera (plano x = x0) mira a −X, al sol; encima de la casa, lisa: ahí cae la lona de la oferta
export const VECINA = { x0: 5.5, x1: 16.0, z0: -39, z1: -24, alto: 25.2 };
export const LONA = { s: -31.2, d0: 1.15, ancho: 9.4, e: 0.16, r: 0.22 }; LONA.d1 = LONA.d0 + 25.6 * LONA.ancho / 20.6;
export const enPared = (s, d, e = 0) => [s, -d, e];
export const mundoLona = (s, d, e = 0) => [VECINA.x0 - e, VECINA.alto - d, s];

// ------------------------------------------------------------------ EL CAMIÓN: en su marco, +X el morro, +Z su derecha; el origen va 1 m por delante del eje trasero. Batalla y lo que vuela
export const CAM = { batalla: 3.85, trasero: -1.0, delantero: 2.85, morro: 4.30, cola: -4.30, ancho: 2.5, canon: [0.42, 3.23, 0.10] };
// EL RECORRIDO del eje trasero: tablas de puntos cada DS metros { x, z, a (rumbo: avanza hacia (cos a, −sin a)), k (curvatura: + a la izquierda) }
const DS = 0.04;
function anda(p0, perfil, L) { const o = []; let { x, z, a } = p0; for (let i = 0; i * DS <= L + 1e-9; i++) { const s = i * DS, k = perfil(s); o.push({ x, z, a, k }); const km = perfil(s + DS / 2), am = a + km * DS / 2; x += Math.cos(am) * DS; z -= Math.sin(am) * DS; a += km * DS; } return o; }
const enRing = th => ({ x: RO.r * Math.cos(th), z: -RO.r * Math.sin(th), a: th + Math.PI / 2 });
const bisec = (f, a, b) => { let fa = f(a); for (let i = 0; i < 48; i++) { const m = (a + b) / 2, v = f(m); if (v === 0) return m; if (fa * v < 0) b = m; else { a = m; fa = v; } } return (a + b) / 2; };
const peldano = (s, P) => { for (let i = 0; i < P.length; i++) { const [l, k0, k1] = P[i]; if (s <= l || i === P.length - 1) return mx(k0, k1, cl(s / l) ** 2 * (3 - 2 * cl(s / l))); s -= l; } return 0; };      // tramos [largo, curvatura al entrar, al salir]
// salir de la rotonda por la salida s: dónde hay que dejar el anillo (th0) y la curva entera
export function curvaSalida(s, rho = 8) {
  const al = SAL[s].a * GR, K0 = 1 / RO.r, k = -1 / rho, L1 = 2.0, L3 = 2.2, hace = th0 => { const giro = al - (th0 + Math.PI / 2), L2 = Math.max(0.01, (giro - L1 * (K0 + k) / 2 - L3 * k / 2) / k), P = [[L1, K0, k], [L2, k, k], [L3, k, 0]]; return { P, L: L1 + L2 + L3 }; };
  const fin = th0 => { const { P, L } = hace(th0), t = anda(enRing(th0), q => peldano(q, P), L), u = t[t.length - 1]; return u.x * Math.sin(al) + u.z * Math.cos(al) - CARRIL; };
  const th0 = bisec(fin, al - 70 * GR, al - 8 * GR), { P, L } = hace(th0); return { th0, L, T: anda(enRing(th0), q => peldano(q, P), L) };
}
// de donde se queda al dar marcha atrás, a la C (recto al final): una ese, izquierda y derecha
export function curvaCasa(p0, zFin) {
  const al = SAL.C.a * GR, xF = 1.35, k = 1 / 6.6, L0 = 1.0, Lm = 2.0, Lf = 1.6, a0 = p0.a, perf = La => { const Lb = Math.max(0.01, (a0 + p0.k * L0 / 2 + k * (L0 / 2 + La) - k * Lf / 2 - al) / k); return { P: [[L0, p0.k, k], [La, k, k], [Lm, k, -k], [Lb, -k, -k], [Lf, -k, 0]], L: L0 + La + Lm + Lb + Lf }; };
  const fin = La => { const { P, L } = perf(La), t = anda(p0, q => peldano(q, P), L), u = t[t.length - 1]; return u.x - xF; }, La = bisec(fin, 0.01, 9), { P, L } = perf(La), T = anda(p0, q => peldano(q, P), L), u = T[T.length - 1], ex = Math.max(0, u.z - zFin);
  return { L: L + ex, La, T: T.concat(anda({ x: u.x, z: u.z, a: al }, () => 0, ex).slice(1)), libre: u.z };
}
export const enTabla = (T, s) => { const u = cl(s / DS, 0, T.length - 1.001), i = Math.floor(u), f = u - i, a = T[i], b = T[i + 1]; return { x: mx(a.x, b.x, f), z: mx(a.z, b.z, f), a: mx(a.a, b.a, f), k: mx(a.k, b.k, f) }; };
export const enAnillo = th => ({ ...enRing(th), k: 1 / RO.r });
// del eje trasero al origen del camión, y del marco del camión al mundo
export const origen = p => [p.x - CAM.trasero * Math.cos(p.a), p.z + CAM.trasero * Math.sin(p.a)];
export const alMundo = (p, [x, y, z]) => { const [ox, oz] = origen(p), c = Math.cos(p.a), e = Math.sin(p.a); return [ox + x * c + z * e, y, oz - x * e + z * c]; };

// ------------------------------------------------------------------ LA TERRAZA del bar: la opositora, sentada de cara a la rotonda (rumbo 30°: +X 0,5, −Z 0,87). yaw como en el kit (0 mira a +Z)
export const ELLA = { x: -7.9, z: 13.7, yaw: 150, asiento: 0.465 };
export const MESA = { d: 0.66, lado: 0.84, alto: 0.74 };                                              // d: del cuerpo de ella al centro de la mesa
const fY = ELLA.yaw * GR, FR = [Math.sin(fY), Math.cos(fY)], IZ = [Math.cos(fY), -Math.sin(fY)];      // hacia donde mira y hacia su izquierda
export const enMesa = (adelante, izq, y = MESA.alto + ACERA) => [ELLA.x + FR[0] * adelante + IZ[0] * izq, y, ELLA.z + FR[1] * adelante + IZ[1] * izq];   // metros desde su cuerpo
export const LIBRO = { ad: 0.50, iz: 0.02 }, LIBRO2 = { ad: 0.66, iz: 0.36 }, TEL = { ad: 0.63, iz: -0.04, pie: 0.010, inclina: 20 };                       // el libro, delante; y luego, apartado. El móvil, apoyado en el servilletero
export const BAR = { x0: -17, x1: -4, zf: 20.5 };
// ------------------------------------------------------------------ la persona de la azotea
export const AZO = { x: -0.25, z: -24.72, yaw: 180 };
