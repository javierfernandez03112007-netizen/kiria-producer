// AYUDAS PURAS para colocar y mover las letras de letras.js (sin three.js, sin estado). Vectores [x,y,z]; cuaterniones [x,y,z,w].
//   fila(texto, { c, dir, arriba, alto, … })  → lista para pon()          viaja(a, b, k, arco) → la letra a camino de b
//   columnas(…) / ALFABETO → las 26 palabras en dos columnas               levanta(lista, k, …) → alza escalonada          une(…) → parejas para que un texto se convierta en otro
import { ancho } from './letras/metricas.js';
export { ancho };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sum = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, mez = (a, b, k) => a + (b - a) * k;
export const suave = x => { x = cl(x); return x * x * x * (x * (6 * x - 15) + 10); };
// cuaternión de una letra cuya línea va hacia dir y cuyo «arriba» es arriba (la cara mira a dir × arriba)
export function orienta(dir = [1, 0, 0], arriba = [0, 1, 0]) {
  const x = uni(dir), z = uni(cruz(x, arriba)), y = cruz(z, x), t = x[0] + y[1] + z[2]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qeje = (e, t) => { const s = Math.sin(t / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(t / 2)]; };
export function qmez(a, b, k) { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const g = c < 0 ? -1 : 1; c = Math.min(1, c * g); const t = Math.acos(c), s = Math.sin(t), u = s < 1e-4 ? 1 - k : Math.sin((1 - k) * t) / s, v = (s < 1e-4 ? k : Math.sin(k * t) / s) * g, q = a.map((x, i) => x * u + b[i] * v), l = Math.hypot(...q); return q.map(x => x / l); }

// fila: c = punto de la base donde se apoya la línea (su centro, o su borde con al:'izq'|'der'). max: ancho máximo en metros → si no cabe, estrecha las letras (hasta 0,8) y luego las achica.
// tinta: número o (i, ch) => número. Lo demás (luz, alza, sucio, suelo…) se copia a cada letra. Los huecos (' ' y '_') no salen en la lista; e.i es la posición en el texto.
export function fila(texto, { c = [0, 0, 0], dir = [1, 0, 0], arriba = [0, 1, 0], alto = 4, al = 'centro', max = Infinity, tinta = 0, ...mas } = {}) {
  const d = uni(dir), q = orienta(d, arriba); let sx = 1, W = ancho(texto, alto); if (W.total > max) { sx = Math.max(0.8, max / W.total); W = ancho(texto, alto, sx); if (W.total > max + 1e-6) { alto *= max / W.total; W = ancho(texto, alto, sx); } }
  const o = al === 'izq' ? 0 : al === 'der' ? -W.total : -W.total / 2, L = []; [...texto].forEach((ch, i) => { if (ch === ' ' || ch === '_') return; L.push({ ch, p: sum(c, d, o + W.x[i]), q, alto, sx, tinta: typeof tinta === 'function' ? tinta(i, ch) : tinta, luz: 0, alza: 1, ...mas, i }); }); return L;
}
export const ALFABETO = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL', 'INDIA', 'JULIETT', 'KILO', 'LIMA', 'MIKE', 'NOVEMBER', 'OSCAR', 'PAPA', 'QUEBEC', 'ROMEO', 'SIERRA', 'TANGO', 'UNIFORM', 'VICTOR', 'WHISKEY', 'X-RAY', 'YANKEE', 'ZULU'];
// las palabras en dos columnas ladera arriba (la primera, arriba). z0: fila de abajo · paso: metros en z entre filas · suelo(x, z) → y · arriba: hacia dónde miran las cabezas (inclínalas al dron: [0, 1, −0,35])
// Con cam: [x,y,z, mx,my,mz, fov] (la cámara en la que se tienen que leer todas) cada fila se hace a su distancia: mismas letras y mismos márgenes en pantalla de abajo arriba. «alto» es entonces el de la fila del medio
// y filas = [altura en pantalla (0 arriba, 1 abajo) del pie de la primera, y de la última]; se reparten a distancias iguales EN PANTALLA (z0 y paso no se usan). La cámara tiene que mirar a −Z (sin girar hacia los lados).
// Sin cam: x = borde izquierdo de cada columna y max = ancho de cada una, en metros. margen y calle: fracción del ancho de pantalla.
export function columnas({ palabras = ALFABETO, x = [-25.5, 0.9], max = [25, 25], z0 = 0, paso = 7, alto = 4, suelo = (x, z) => -0.36 * z, inicial = 1, resto = 0, arriba = [0, 1, 0], cam = null, margen = 0.035, calle = 0.045, filas = [0.12, 0.92], aspecto = 9 / 16, ...mas } = {}) {
  const n = Math.ceil(palabras.length / 2), L = [], col = palabras.map((w, j) => Math.floor(j / n)), W = palabras.map(w => ancho(w, 1).total), mx = [0, 1].map(k => Math.max(...W.filter((w, j) => col[j] === k)));
  let F = f => ({ z: z0 - f * paso, x, max, alto });
  if (cam) { const p = cam.slice(0, 3), d = uni(sum(cam.slice(3, 6), p, -1)), dr = uni(cruz(d, [0, 1, 0])), up = cruz(dr, d), tn = Math.tan(cam[6] * Math.PI / 360), rel = z => sum([p[0], suelo(p[0], z), z], p, -1), med = z => esc(rel(z), d) * tn * aspecto, alt = z => 0.5 - 0.5 * esc(rel(z), up) / (esc(rel(z), d) * tn);
    const zDe = y => { let a = p[2] + 60, b = a - 900; while (esc(rel(a), d) < 1 || alt(a) > 1.4) a -= 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (esc(rel(m), d) > 0 && alt(m) > y) a = m; else b = m; } return (a + b) / 2; }, km = med(zDe((filas[0] + filas[1]) / 2));
    F = f => { const z = zDe(filas[1] + (filas[0] - filas[1]) * f / (n - 1)), m = med(z), util = 2 * m * (1 - 2 * margen - calle), c0 = m * (2 * margen - 1) + p[0], r = 0.5 * (mx[0] / (mx[0] + mx[1])) + 0.25, w0 = util * r; return { z, x: [c0, c0 + w0 + 2 * m * calle], max: [w0, util - w0], alto: alto * m / km }; }; }
  palabras.forEach((w, j) => { const k = col[j], q = F(n - 1 - j % n); for (const e of fila(w, { c: [q.x[k], 0, q.z], al: 'izq', max: q.max[k], alto: q.alto, arriba, tinta: i => i ? resto : inicial, ...mas })) { e.p[1] = suelo(e.p[0], e.p[2]); L.push({ ...e, palabra: j }); } }); return L;
}
// alza escalonada: k 0–1 de todo el grupo; cada letra tarda «dura» (fracción) y orden(e, i) ∈ 0–1 dice cuándo le toca
export const levanta = (L, k, { dura = 0.45, orden = (e, i) => i / Math.max(1, L.length - 1) } = {}) => L.map((e, i) => ({ ...e, alza: cl((k - orden(e, i) * (1 - dura)) / dura) }));

// viaja: la letra a vuela al sitio de b. a, b: elementos de pon(). arco: { sale: [x,y,z] hacia dónde se despega (por defecto, la cara de la letra y arriba), alto: m que se aparta (por defecto 2,2 alturas),
//   carril: 0,1,2… (cada letra que viaja a la vez, el suyo: se aparta 1,3 alturas más y no se cruzan), vueltas: 1, eje: 'y' | 'x' }
// Primero se despega del letrero de frente, luego cruza por delante de las demás y al final entra de frente: el 22 % primero y el último solo se mueve en la dirección de «sale».
export function viaja(a, b, k, arco = {}) {
  k = cl(k); if (k <= 0) return { ...a }; if (k >= 1) return { ...b, ch: b.ch ?? a.ch }; const A = Math.max(a.alto, b.alto), qa = a.q || [0, 0, 0, 1], qb = b.q || [0, 0, 0, 1], z = q => [2 * (q[0] * q[2] + q[1] * q[3]), 2 * (q[1] * q[2] - q[0] * q[3]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])];
  const s = arco.sale ? uni(arco.sale) : null, sa = s || uni(sum(z(qa), [0, 0.55, 0])), sb = s || uni(sum(z(qb), [0, 0.55, 0])), h = (arco.alto ?? 2.2 * A) + (arco.carril || 0) * 1.3 * A, va = arco.vueltas ?? 1, eje = arco.eje === 'x' ? [1, 0, 0] : [0, 1, 0];
  const e = suave(k), cr = suave((k - 0.16) / 0.68), f = suave(k / 0.42) * (1 - suave((k - 0.58) / 0.42)), al = mez(a.alto, b.alto, cr), g = suave((k - 0.12) / 0.76);
  let q = qmez(qa, qb, cr); const ca = [0, al / 2, 0];     // gira por su centro, no por el pie
  const rt = (v, q) => { const u = [q[0], q[1], q[2]], t = cruz(u, v).map(x => 2 * x), c = cruz(u, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; }, c0 = sum(a.p, rt([0, a.alto / 2, 0], qa)), c1 = sum(b.p, rt([0, b.alto / 2, 0], qb));
  const m = [0, 1, 2].map(i => mez(c0[i], c1[i], cr) + (sa[i] * (1 - cr) + sb[i] * cr) * h * f); q = qmul(q, qmul(qeje(eje, g * va * 2 * Math.PI), qeje([1, 0, 0], 0.28 * Math.sin(Math.PI * g)))); const p = sum(m, rt(ca, q), -1);
  const ta = a.tinta || 0, tb = b.tinta || 0, ti = Array.isArray(ta) || Array.isArray(tb) ? (cr < 0.5 ? ta : tb) : ta === tb ? ta : cr < 0.5 ? ta : tb;
  return { ...a, ...b, ch: cr < 0.5 ? a.ch : b.ch ?? a.ch, p, q, alto: al, sx: mez(a.sx ?? 1, b.sx ?? 1, cr), tinta: ti, luz: mez(a.luz || 0, b.luz || 0, cr), sucio: mez(a.sucio ?? 0.18, b.sucio ?? 0.18, cr), alza: 1, semilla: a.semilla, pie: sum(a.p, sum(b.p, a.p, -1), cr) };
}
// une: para que un texto se convierta en otro. Devuelve [{ a, b }] casando primero las letras iguales y más cercanas; las que sobran llevan b: null y las que faltan a: null
export function une(A, B) {
  const li = [...A], out = []; for (const b of B) { let m = -1, d = 1e9; li.forEach((a, i) => { if (a.ch !== b.ch) return; const e = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); if (e < d) { d = e; m = i; } }); out.push({ a: m < 0 ? null : li.splice(m, 1)[0], b }); } for (const a of li) out.push({ a, b: null }); return out;
}
