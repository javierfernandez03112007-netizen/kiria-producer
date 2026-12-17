// «El volante sin barra»: LAS PIEZAS de la dirección. Todo en COORDENADAS DEL COCHE: +Z morro, +Y arriba, +X izquierda (el conductor va a la
// izquierda); origen en el suelo, en el centro de la batalla (como coche.js). P.G es el coche entero: las piezas y la carrocería (coche.js)
// cuelgan de él y se mueve en las frases 7–9 (P.G.position / rotation.y).
//
//   const P = build(S)       P.set(st) en cada fotograma (todo sale de st: nada pasa de un fotograma al siguiente)
//   st = {
//     vol        ángulo del volante (rad; + = a la izquierda, contrario a las agujas visto por el conductor)
//     dF, dR     giro de las ruedas de delante y de atrás (rad; + = a la izquierda)        rueda  giro de rodadura (rad)
//     modo       'normal' (barra, piñón y cremallera de siempre) | 'cable' (dirección por cable: sensor, cable, motor)
//     volVis 0–1 · mando 0–1 (cuánto del volante es ya mando: el plano del escáner lo barre de arriba abajo) · mandoInc (rad, el mando se inclina)
//     columna { vis 0–1 (se dibuja del volante hacia abajo), polvo 0–1 (se deshace de abajo arriba; el polvo sale volando: tPolvo = s desde
//               que empieza) }
//     cremallera 0–1 · motor { vis, abre 0–1 (despiece), cobre 0–1 (bobinas encendidas), gira (rad del rotor) }
//     sensor 0–1 (anillo encendido) · discontinua { vis, borra 0–1 } (el contorno de la barra que ya no existe)
//     cable  { vis, nucleo 0–1, pulsos 0–1, act: te → 0–1 (actividad al salir el pulso), corte: { u, t } }   cable2 (el doble, frase 8)
//     ecu { vis, abre, chips } · ecu2 · bateria { vis, luz } · cuchillas [{ vis, baja 0–1 }] · chispas [{ t (s desde el corte) }]
//     frenos [4] (0–1: calor del disco; delante izq., delante der., atrás izq., atrás der.)
//     giroLuz (rad)                                                                                                         }
//   P.ancla.*()  puntos del mundo para los rótulos (barra, cremallera, ordenador, motor, sensor, rueda(i), …)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';
import { lineasLuz, corteMat, corteUniformes, entornoProducto, conEntorno, cristalMat } from './rayosx.js';

const { cl, sm, lerp, eio, rnd } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GR = Math.PI / 180;

// ------------------------------------------------------------------ medidas (m)
export const D = (() => {
  const W0 = V(0.37, 0.84, 0.30);                       // centro del volante
  const dir = V(0, -0.40, 1).normalize();               // eje de la columna: del volante hacia delante y abajo (≈ 22°)
  const Z = dir.clone().negate();                       // eje del volante hacia el conductor
  const Y = V(0, 1, 0).addScaledVector(Z, -Z.y).normalize();   // las 12 del volante
  const X = new THREE.Vector3().crossVectors(Y, Z);    // a la derecha del conductor (−X del coche)
  const U1 = W0.clone().addScaledVector(dir, 0.46);     // junta de arriba
  const yCr = 0.30, zCr = 1.30, rCr = 0.0135, rP = 0.012;
  const PIN = V(0.30, yCr, zCr + rCr + rP);             // piñón: delante de la cremallera (eje vertical)
  const U2 = V(0.30, 0.42, PIN.z);                      // junta de abajo, encima del piñón
  return {
    zF: 1.50, zR: -1.54, rR: 0.370, rLl: 0.272, anchoR: 0.280, via: 0.842, kp: 0.78, brazo: [-0.08, -0.16],
    W0, dir, X, Y, Z, U1, U2, PIN, yCr, zCr, rCr, rP, rVol: 0.185,
    xCaja: 0.40,                                        // media longitud de la caja de la cremallera
    xRot: 0.52,                                         // rótula interior (media longitud de la cremallera)
    MOT: [0.08, 0.36], rMot: 0.060,                     // motor de la dirección por cable (en la cremallera)
    ECU: V(0.15, 0.56, 0.86), ECU2: V(-0.06, 0.56, 0.86), BAT: V(0.045, 0.505, 0.70),
    corteU: 0.70,                                       // dónde corta la cuchilla (fracción del cable)
    // GANCHO (versión 2; Javi: «cuando muestres el volante, pon dos ruedas»): el volante flota delante del coche, a 2,7 m de la cámara del
    // fotograma 0 (el eje, a 7,5 m): grande arriba y, detrás, el eje entero con las DOS ruedas; mira a la cámara girado 15° (se ve el canto)
    WF: V(2.861, 2.003, 5.424),
    ZF: V(0.771, 0.138, 0.622).normalize(),
  };
})();
// base (ejes x, y, z del volante) para una dirección de la cara z, con las 12 hacia arriba
function baseVolante(Z) { const Y = V(0, 1, 0).addScaledVector(Z, -Z.y).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
export const Q_REAL = baseVolante(D.Z), Q_FLOTA = baseVolante(D.ZF);
// pose del volante: k = 0 flotando (gancho), 1 en su sitio (en el coche). Sube por un arco (no atraviesa nada). k llega LINEAL en el tiempo
// y se suaviza aquí una sola vez (smoothstep: como mucho 1,5 veces la velocidad media; antes, eio sobre sm daba 4,5 veces y el vuelo largo
// del gancho de la versión 2 pasaba en un borrón)
export function poseVolante(k) {
  const e = sm(k, 0, 1), p = D.WF.clone().lerp(D.W0, e); p.y += 0.22 * Math.sin(Math.PI * e);
  return { p, q: Q_FLOTA.clone().slerp(Q_REAL, e) };
}
// ángulo de las ruedas (rad) → desplazamiento de la cremallera (m) con la geometría del brazo (Ackermann sin más)
export const desplaza = dF => -Math.hypot(...D.brazo) * Math.sin(dF) * 0.98;
// coche normal: el piñón gira con el volante (rP · ángulo = lo que se mueve la cremallera)
export const dDeVolNormal = vol => Math.asin(cl(D.rP * vol / Math.hypot(...D.brazo), -0.62, 0.62));
// dirección por cable: 170° de tope a tope ↔ ±35° en las ruedas (a poca velocidad)
export const dDeVolCable = vol => cl(vol, -85 * GR, 85 * GR) * (35 / 85);

// ------------------------------------------------------------------ materiales
function materiales() {
  const g = U.blur(U.ruido(256, 256, 3, 4, 7), 256, 256, 1);
  const nCuero = U.normalMap(g, 256, 256, 2.4); nCuero.repeat.set(14, 2);
  const g2 = U.ruido(64, 512, 4, 3, 11);
  const nCepillo = U.normalMap(U.blur(g2, 64, 512, 1, true), 64, 512, 0.8); nCepillo.repeat.set(1, 1);
  const M = {
    cuero: new THREE.MeshPhysicalMaterial({ color: 0x252528, roughness: 0.48, metalness: 0, normalMap: nCuero, normalScale: new THREE.Vector2(0.45, 0.45),
      sheen: 0.5, sheenRoughness: 0.45, sheenColor: new THREE.Color(0.30, 0.30, 0.32) }),
    piano: new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xd2d5d9, metalness: 1, roughness: 0.20, normalMap: nCepillo, normalScale: new THREE.Vector2(0.15, 0.15) }),
    acero: new THREE.MeshStandardMaterial({ color: 0xd8dbdf, metalness: 1, roughness: 0.13 }),
    aceroOsc: new THREE.MeshStandardMaterial({ color: 0x8e9196, metalness: 1, roughness: 0.30 }),
    caja: new THREE.MeshStandardMaterial({ color: 0x44474c, metalness: 0.85, roughness: 0.34 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x1e1f22, metalness: 0.4, roughness: 0.40 }),
    goma: new THREE.MeshStandardMaterial({ color: 0x29292d, metalness: 0, roughness: 0.56 }),
    llanta: new THREE.MeshStandardMaterial({ color: 0x9fa3a9, metalness: 1, roughness: 0.22, side: THREE.DoubleSide }),
    llantaOsc: new THREE.MeshStandardMaterial({ color: 0x121316, metalness: 0.6, roughness: 0.5 }),
    // (2b, «más vistoso») pinzas de freno rojas lacadas (como las de un coche deportivo): el punto de color de las ruedas
    pinza: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.52, 0.030, 0.018), metalness: 0.0, roughness: 0.30, clearcoat: 1, clearcoatRoughness: 0.08 }),
    cobre: new THREE.MeshStandardMaterial({ color: 0xc0703a, metalness: 1, roughness: 0.30, emissive: 0x000000 }),
    hierro: new THREE.MeshStandardMaterial({ color: 0x5a5d62, metalness: 1, roughness: 0.42 }),
    plastico: new THREE.MeshPhysicalMaterial({ color: 0x25262a, roughness: 0.42, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x0b120e, metalness: 0.1, roughness: 0.55 }),
    chip: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.2, roughness: 0.32, emissive: 0x000000 }),
    luz: new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 1, emissive: new THREE.Color(0.85, 0.92, 1.0), emissiveIntensity: 0 }),
    cable: new THREE.MeshStandardMaterial({ color: 0x101012, metalness: 0.2, roughness: 0.38 }),
    hoja: new THREE.MeshStandardMaterial({ color: 0xe2e5e8, metalness: 1, roughness: 0.10 }),
    // volante (versión 2): cromo pulido de los radios dobles, el campo táctil (negro brillante) y el cuero liso del cojín del airbag
    cromo: new THREE.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 1, roughness: 0.07 }),
    tactil: new THREE.MeshPhysicalMaterial({ color: 0x010102, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 }),
  };
  { const nL = U.normalMap(U.blur(U.ruido(256, 256, 3, 3, 9), 256, 256, 1), 256, 256, 1.6); nL.repeat.set(25, 25);
    M.cueroLiso = new THREE.MeshPhysicalMaterial({ color: 0x232326, roughness: 0.5, metalness: 0, normalMap: nL, normalScale: new THREE.Vector2(0.35, 0.35),
      sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.28, 0.28, 0.30) }); }
  M.gomaR = new THREE.MeshPhysicalMaterial({ color: 0x29292d, metalness: 0, roughness: 0.56, specularIntensity: 1 });        // el neumático de las ruedas (aparte: las ruedas pueden quedar en penumbra)
  return M;
}

// ------------------------------------------------------------------ geometrías pequeñas
// cilindro entre dos puntos (r0 → r1), sin tapas o con ellas
function cilEntre(a, b, r0, r1 = r0, seg = 24, tapas = true) {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, !tapas);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
}
// eje acanalado (las estrías hacen que se VEA girar una barra pulida): a lo largo de +Y, de 0 a L
function ejeEstriado(L, r, n = 10, prof = 0.0012, seg = 6) {
  const g = new THREE.CylinderGeometry(r, r, L, n * 6, seg, true); g.translate(0, L / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.5 + 0.5 * Math.cos(a * n);
    const rr = r - prof * Math.pow(k, 6);
    p.setX(i, Math.cos(a) * rr); p.setZ(i, Math.sin(a) * rr);
  }
  g.computeVertexNormals();
  return g;
}
// horquilla de junta cardán (a lo largo de +Y: la base en y = 0, las orejas hacia +Y)
function horquilla(r = 0.0165) {
  const G = [];
  G.push(U.torno([[0, 0], [r * 0.95, 0], [r, 0.004], [r, 0.016], [r * 0.82, 0.021], [0, 0.021]].map(([a, b]) => [a, b]), 28).rotateX(-Math.PI / 2));
  for (const s of [-1, 1]) {
    const o = U.ext(U.aShape(U.contorno([[[-0.009, 0], [0.009, 0]], [[0.009, 0], [0.009, 0.026]], [[0.009, 0.026], [-0.009, 0.026]], [[-0.009, 0.026], [-0.009, 0]]], 0.006, 5)), 0.007, 0.0015, 2, 8);
    o.translate(0, 0.016, -0.0035); o.rotateY(Math.PI / 2); o.translate(s * (r * 0.72), 0, 0); G.push(o);
  }
  const plano = g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; };
  return mergeGeometries(G.map(plano));
}
function cruceta() {
  const a = new THREE.CylinderGeometry(0.0045, 0.0045, 0.034, 14); a.rotateZ(Math.PI / 2);
  const b = new THREE.CylinderGeometry(0.0045, 0.0045, 0.034, 14); b.rotateX(Math.PI / 2);
  const c = new THREE.BoxGeometry(0.010, 0.010, 0.010);
  return mergeGeometries([a, b, c].map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
}
// engranaje recto (eje +Y), dientes trapezoidales
function engranaje(rp, n, alto, mod = 0.0026) {
  const s = new THREE.Shape(), ra = rp + mod, rf = rp - 1.2 * mod, pa = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * pa, P = [[rf, a - pa * 0.5], [rf, a - pa * 0.28], [ra, a - pa * 0.14], [ra, a + pa * 0.14], [rf, a + pa * 0.28]];
    for (const [r, b] of P) { const x = Math.cos(b) * r, y = Math.sin(b) * r; (i === 0 && r === rf && b === a - pa * 0.5) ? s.moveTo(x, y) : s.lineTo(x, y); }
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);   // ahora el eje es +Y (de 0 a alto)
  return g;
}

// ------------------------------------------------------------------ VOLANTE (versión 2; Javi, 17-12: «más profesional, más real, que se vea
// el volante perfecto»). Como el del EQS con dirección por cable (2026; FUENTES.md): más plano y compacto que uno redondo, el aro cerrado con
// la parte de abajo plana y la de arriba achatada (tipo «yoke»), agarres más gruesos de cuero perforado, cuero liso arriba y abajo, costura
// por dentro del aro; radios dobles cromados con el mando táctil de piano negro entre los dos y una tecla de aluminio; el centro del airbag
// sin marca (las levas de detrás asomaban por encima de los radios como dos orejas: fuera). Coordenadas propias: el aro en el plano xy, el eje en z, el conductor hacia +z; las 12 en +y.
//   la línea central del aro, cerrada, desde las 12 hacia la izquierda del conductor (contra las agujas visto por él), a paso constante
function lineaAro(N) {
  const R = [[0.060, 0.1185], [0.112, 0.1115], [0.147, 0.0945], [0.166, 0.061], [0.172, 0.012], [0.168, -0.036], [0.155, -0.074], [0.128, -0.1005],
    [0.085, -0.1135], [0.040, -0.116]];
  const pts = [[0, 0.120], ...R.map(([x, y]) => [-x, y]), [0, -0.1165], ...R.slice().reverse()];
  const cur = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), true, 'centripetal'); cur.arcLengthDivisions = 4000;
  return { pts: cur.getSpacedPoints(N).slice(0, N).map(p => [p.x, p.y]), L: cur.getLength() };
}
// punto de la línea central en u (0–1, da la vuelta) y su normal hacia fuera (en el plano)
function enAro(C, u) {
  const N = C.pts.length, q = (v) => { const f = (((v % 1) + 1) % 1) * N, i = Math.floor(f) % N, k = f - Math.floor(f), a = C.pts[i], b = C.pts[(i + 1) % N]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
  const p = q(u), p1 = q(u + 0.5 / N), p0 = q(u - 0.5 / N);
  let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return { x: p[0], y: p[1], nx: ty, ny: -tx };
}
// grosor del aro: más gordo en los agarres (los lados)
const agarre = x => sm(Math.abs(x), 0.118, 0.162);
const seccionAro = (C, u, k = 1) => { const g = agarre(enAro(C, u).x); return { a: (0.0148 + 0.0036 * g) * k, b: (0.0176 + 0.0040 * g) * k }; };
// barrido de la sección elíptica (a en el plano, b en z) por la línea central, de u0 a u1; normales exactas de la elipse (sin costuras)
function barridoAro(C, u0, u1, filas, Ms, sec) {
  const P = [], Nn = [], UV = [], I = [];
  for (let i = 0; i <= filas; i++) {
    const u = lerp(u0, u1, i / filas), e = enAro(C, u), { a, b } = sec(u);
    for (let j = 0; j <= Ms; j++) {
      const f = j / Ms * TAU, c = Math.cos(f), s = Math.sin(f);
      P.push(e.x + e.nx * a * c, e.y + e.ny * a * c, b * s);
      const gx = c / a, gz = s / b, gl = Math.hypot(gx, gz);
      Nn.push(e.nx * gx / gl, e.ny * gx / gl, gz / gl);
      UV.push(u, j / Ms);
    }
  }
  for (let i = 0; i < filas; i++) for (let j = 0; j < Ms; j++) { const a = i * (Ms + 1) + j, b = a + Ms + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  return g;
}
// la piel del aro (una textura para toda la vuelta: u a lo largo, v alrededor de la sección; v = 0,5 es el lado de dentro): grano del cuero,
// perforado en los agarres, costuras de través donde cambia la piel y la costura de dentro (doble pespunte en diagonal, hilo gris)
function pielAro(C) {
  const TW = 4096, TH = 512, h = new Float32Array(TW * TH), al = new Float32Array(TW * TH);
  const grano = U.ruido(TW, TH, 3, 3, 21), lento = U.ruido(512, 64, 16, 2, 5);
  const perf = new Uint8Array(TW);
  for (let x = 0; x < TW; x++) { const e = enAro(C, x / TW); perf[x] = Math.abs(e.x) > 0.134 && e.y > -0.068 && e.y < 0.074 ? 1 : 0; }
  const mm = TW / (C.L * 1000);                       // texeles por mm a lo largo (≈ 3,9); alrededor ≈ 4,5
  const mmV = TH / (TAU * 0.0185 * 1000);
  const pasoU = 2.5 * mm, pasoV = 2.5 * mmV, rH = 0.42;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x;
    let hh = 0.18 * grano[i], a = 0.155 + 0.020 * (grano[i] - 0.5) + 0.012 * (lento[(Math.floor(y / 8) % 64) * 512 + Math.floor(x / 8) % 512] - 0.5);
    const v = y / TH, dIn = Math.abs(v - 0.5) * TH / mmV;              // mm desde la línea de dentro
    // perforado (agarres), en tresbolillo, sin llegar a la costura de dentro
    if (perf[x] && dIn > 3.2) {
      const fila = Math.floor(y / pasoV), cx = (x / pasoU + (fila % 2) * 0.5) % 1 - 0.5, cy = (y / pasoV) % 1 - 0.5;
      const d = Math.hypot(cx * pasoU / mm, cy * pasoV / mmV);         // mm al centro del agujero
      const k = 1 - sm(d, rH - 0.12, rH + 0.06);
      hh -= 0.9 * k; a = lerp(a, 0.035, k);
    }
    // costuras de través donde empieza y acaba el perforado
    const xb = perf[x] !== perf[(x + 1) % TW] || perf[x] !== perf[(x - 1 + TW) % TW];
    if (xb) { hh -= 0.55; a *= 0.6; }
    // la costura de dentro: un surco y un pespunte a cada lado (puntadas de 3 mm en diagonal, hilo gris claro)
    if (dIn < 0.45) { hh -= 0.6 * (1 - dIn / 0.45); a *= 0.7; }
    else if (dIn > 0.9 && dIn < 2.3) {
      const lado = v > 0.5 ? 1 : -1, s = x / mm + lado * (dIn - 0.9) * 0.9, f = ((s / 3.6) % 1 + 1) % 1;
      const k = sm(f, 0.0, 0.12) * (1 - sm(f, 0.68, 0.82)) * (1 - sm(dIn, 2.0, 2.3)) * sm(dIn, 0.9, 1.05);
      hh += 0.45 * k; a = lerp(a, 0.42, 0.85 * k);
    }
    h[i] = hh; al[i] = a;
  }
  const nm = U.normalMap(h, TW, TH, 2.2);
  nm.wrapT = THREE.ClampToEdgeWrapping;
  const map = U.texDe(al, TW, TH, v => v, true); map.wrapT = THREE.ClampToEdgeWrapping;
  return { nm, map };
}
function volante(M) {
  const G = new THREE.Group(), gira = new THREE.Group(); G.add(gira);
  const C = lineaAro(720);
  // aro de cuero
  const piel = pielAro(C);
  const cueroAro = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: piel.map, normalMap: piel.nm, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, metalness: 0,
    sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(0.30, 0.30, 0.32) });
  const aro = new THREE.Mesh(barridoAro(C, 0, 1, 720, 40, u => seccionAro(C, u)), cueroAro); gira.add(aro);
  // marca de las 12: una banda de aluminio satinado en el centro de arriba (se ve cuánto gira)
  gira.add(new THREE.Mesh(barridoAro(C, -0.0075, 0.0075, 12, 40, u => seccionAro(C, u, 1.045)), M.alu));
  // centro: el cojín del airbag (cuero liso, sin marca) con su marco de aluminio pulido; detrás, la carcasa
  const cojin = U.ext(U.aShape(U.contorno([[[-0.064, -0.052], [0.064, -0.052]], [[0.064, -0.052], [0.071, 0.047]], [[0.071, 0.047], [-0.071, 0.047]], [[-0.071, 0.047], [-0.064, -0.052]]], 0.036, 10)), 0.020, 0.011, 5, 24);
  cojin.translate(0, 0, -0.024);
  gira.add(new THREE.Mesh(cojin, M.cueroLiso));
  const marco = U.aShape(U.contorno([[[-0.072, -0.060], [0.072, -0.060]], [[0.072, -0.060], [0.080, 0.055]], [[0.080, 0.055], [-0.080, 0.055]], [[-0.080, 0.055], [-0.072, -0.060]]], 0.041, 10));
  marco.holes.push(new THREE.Path(U.contorno([[[-0.065, -0.053], [0.065, -0.053]], [[0.065, -0.053], [0.072, 0.048]], [[0.072, 0.048], [-0.072, 0.048]], [[-0.072, 0.048], [-0.065, -0.053]]], 0.037, 10).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const gm = U.ext(marco, 0.005, 0.0016, 2, 24); gm.translate(0, 0, -0.022);
  gira.add(new THREE.Mesh(gm, M.cromo));
  const tapa = new THREE.Mesh(U.torno([[0.0, -0.075], [0.040, -0.074], [0.066, -0.062], [0.083, -0.044], [0.090, -0.030], [0.089, -0.024]], 64), M.plastico);
  tapa.scale.set(1.0, 0.80, 1); gira.add(tapa);
  // radios de los lados: dos barras cromadas (arriba y abajo) y entre ellas el mando táctil (piano negro, con su campo brillante y una
  // tecla de aluminio); el radio de abajo: dos barras cromadas con un puente negro
  const cromo = [], negro = [], tactil = [], teclas = [];
  // rectángulo redondeado (x0, x1 del lado derecho; sx = −1: el del lado izquierdo, ya en su sitio: nada de escalas negativas, que dan
  // la vuelta a las caras)
  const placa = (sx, [x0, ya0, ya1], [x1, yb0, yb1], d) => U.aShape(U.contorno([[[x0, ya0], [x1, yb0]], [[x1, yb0], [x1, yb1]], [[x1, yb1], [x0, ya1]], [[x0, ya1], [x0, ya0]]].map(c => c.map(([x, y]) => [sx * x, y])), d, 8));
  for (const sx of [-1, 1]) {
    for (const [y0, y1, z0] of [[0.030, 0.023, -0.010], [-0.033, -0.020, -0.012]]) {
      cromo.push(U.barrido(s => ({ x: sx * lerp(0.066, 0.158, s), y: lerp(y0, y1, s * s), z: lerp(z0, -0.004, s), w: lerp(0.0052, 0.0042, s), h: 0.0052, rc: 0.0034, copa: 0.0008 }), 24, 4));
    }
    const pan = U.ext(placa(sx, [0.074, -0.026, 0.024], [0.150, -0.017, 0.019], 0.009), 0.012, 0.0035, 3, 16); pan.translate(0, 0, -0.026);
    negro.push(pan);
    const tp = U.ext(placa(sx, [0.084, -0.015, 0.017], [0.124, -0.012, 0.014], 0.008), 0.0015, 0.0009, 2, 12); tp.translate(0, 0, -0.0112);
    tactil.push(tp);
    const tc = U.ext(placa(sx, [0.1335, -0.011, 0.012], [0.1415, -0.011, 0.012], 0.0038), 0.004, 0.0016, 2, 10); tc.translate(0, 0, -0.0125);
    teclas.push(tc);
  }
  for (const sx of [-1, 1]) cromo.push(U.barrido(s => ({ x: sx * lerp(0.020, 0.024, s), y: lerp(-0.058, -0.104, s), z: lerp(-0.016, -0.006, s), w: 0.0046, h: 0.0050, rc: 0.0032, copa: 0.0008 }), 16, 4));
  const puente = U.ext(U.aShape(U.contorno([[[-0.020, -0.062], [0.020, -0.062]], [[0.020, -0.062], [0.020, -0.090]], [[0.020, -0.090], [-0.020, -0.090]], [[-0.020, -0.090], [-0.020, -0.062]]], 0.006, 6)), 0.008, 0.0025, 2, 12);
  puente.translate(0, 0, -0.024); negro.push(puente);
  const plano = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k); return n; };
  gira.add(new THREE.Mesh(mergeGeometries(cromo.map(plano)), M.cromo));
  gira.add(new THREE.Mesh(mergeGeometries(negro.map(plano)), M.piano));
  gira.add(new THREE.Mesh(mergeGeometries(tactil.map(plano)), M.tactil));
  gira.add(new THREE.Mesh(mergeGeometries(teclas.map(plano)), M.alu));
  // detrás: la caja de la columna corta de la dirección por cable (el motor que hace notar la carretera) y el ANILLO SENSOR
  const fijo = new THREE.Group(); G.add(fijo);
  const caja = new THREE.Mesh(U.torno([[0, -0.034], [0.034, -0.034], [0.040, -0.042], [0.041, -0.20], [0.036, -0.215], [0, -0.215]], 48), M.negro);
  fijo.add(caja);
  const sensor = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0042, 12, 72), M.luz.clone()); sensor.position.z = -0.068; fijo.add(sensor);
  const sensor2 = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0042, 12, 72), sensor.material); sensor2.position.z = -0.084; fijo.add(sensor2);
  return { G, gira, aro, fijo, caja, sensor: [sensor, sensor2] };
}

// ------------------------------------------------------------------ MANDO DE CONSOLA genérico (sin marca), en las coordenadas del volante
function mando(M) {
  const G = new THREE.Group();
  const D2 = [[0, 0.082], [0.07, 0.086], [0.125, 0.080], [0.162, 0.062], [0.182, 0.030], [0.190, -0.012], [0.190, -0.060], [0.180, -0.104], [0.160, -0.140],
    [0.132, -0.152], [0.108, -0.140], [0.092, -0.108], [0.072, -0.074], [0.035, -0.060], [0, -0.058]];
  const P = [...D2, ...D2.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const cur = new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y, 0)), true, 'centripetal');
  const pts = cur.getPoints(160).map(p => [p.x, p.y]);
  const cuerpo = U.ext(U.aShape(pts), 0.030, 0.016, 5, 8, 0.7); cuerpo.translate(0, 0, -0.031);
  G.add(new THREE.Mesh(cuerpo, M.plastico));
  // palancas (dos, abajo), cruceta (izquierda), cuatro botones (derecha), botón central y gatillos
  for (const s of [-1, 1]) {
    const pal = new THREE.Group(); pal.position.set(s * 0.058, -0.030, 0.012);
    pal.add(new THREE.Mesh(U.torno([[0.024, 0.0], [0.024, 0.004], [0.020, 0.007], [0.012, 0.008], [0, 0.008]], 40).rotateX(0), M.negro));
    pal.add(new THREE.Mesh(U.torno([[0.0065, 0.004], [0.0065, 0.016], [0.018, 0.018], [0.019, 0.024], [0.016, 0.027], [0.008, 0.0255], [0, 0.0262]], 40), M.goma));
    G.add(pal);
  }
  const cruz = [new THREE.BoxGeometry(0.046, 0.015, 0.008), new THREE.BoxGeometry(0.015, 0.046, 0.008)].map(g => { g.translate(-0.112, 0.022, 0.017); return g.toNonIndexed(); });
  G.add(new THREE.Mesh(mergeGeometries(cruz), M.negro));
  for (const [dx, dy] of [[0, 0.021], [0, -0.021], [0.021, 0], [-0.021, 0]]) {
    const b = new THREE.Mesh(U.torno([[0.0095, 0.012], [0.0095, 0.018], [0.0075, 0.0205], [0, 0.0212]], 28), M.piano);
    b.position.set(0.112 + dx, 0.022 + dy, 0); G.add(b);
  }
  const home = new THREE.Mesh(U.torno([[0.010, 0.013], [0.010, 0.017], [0.008, 0.019], [0, 0.0195]], 28), M.alu); home.position.set(0, 0.040, 0); G.add(home);
  for (const s of [-1, 1]) {
    const gat = U.ext(U.aShape(U.contorno([[[-0.035, 0], [0.035, 0]], [[0.035, 0], [0.030, 0.016]], [[0.030, 0.016], [-0.030, 0.016]], [[-0.030, 0.016], [-0.035, 0]]], 0.006, 5)), 0.026, 0.004, 2, 8);
    gat.translate(s * 0.122, 0.070, -0.026); G.add(new THREE.Mesh(gat, M.negro));
  }
  return { G };
}

// ------------------------------------------------------------------ RUEDA (de coche.js de «El motor de 13 kilos»; eje local = z, cara de
// fuera hacia +z) con su disco de freno, que se pone al rojo (material propio por rueda)
function rueda(M, q) {
  const r = D.rR, a = D.anchoR / 2, rLl = D.rLl;
  const G = new THREE.Group(), gira = new THREE.Group(); G.add(gira);
  const nr = Math.round(96 * q) + 24;
  const banda = [], hom = [], fl = [];
  for (let i = 0; i <= 12; i++) { const z = lerp(-a + 0.03, a - 0.03, i / 12); banda.push([r - 0.002 * (2 * z / D.anchoR) ** 2, z]); }
  for (let i = 0; i <= 6; i++) { const f = i / 6 * Math.PI / 2; hom.push([r - 0.03 + 0.03 * Math.cos(f), a - 0.03 + 0.03 * Math.sin(f)]); }
  for (let i = 0; i <= 8; i++) { const u = i / 8; fl.push([lerp(r - 0.03, rLl + 0.012, u), a + 0.004 * Math.sin(u * Math.PI) - 0.012 * u]); }
  const perfilN = [...fl.map(([x, z]) => [x, -z]).reverse(), ...hom.map(([x, z]) => [x, -z]).reverse(), ...banda, ...hom, ...fl];
  // dibujo de la banda (surcos): se ve rodar
  const gN = U.torno(perfilN, nr * 2);
  gira.add(new THREE.Mesh(gN, M.gomaR));
  const aro = [[rLl + 0.012, -a + 0.012], [rLl, -a + 0.02], [rLl - 0.01, -a + 0.04], [rLl - 0.012, a - 0.05], [rLl - 0.004, a - 0.02], [rLl + 0.01, a - 0.006], [rLl + 0.014, a - 0.016]];
  gira.add(new THREE.Mesh(U.torno(aro, nr), M.llanta));
  const rad = [], zR = rr => a - 0.022 - 0.045 * (1 - rr / rLl) ** 1.5;
  for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) {
    const a0 = k / 5 * TAU + sg * 0.085;
    rad.push(U.barrido(s => { const rr = lerp(0.07, rLl - 0.006, s), ang = a0 + sg * 0.05 * s; return { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zR(rr), w: lerp(0.016, 0.011, s), h: 0.012, rc: 0.004, copa: 0.002 }; }, 10, 3));
  }
  gira.add(new THREE.Mesh(mergeGeometries(rad), M.llanta));
  gira.add(new THREE.Mesh(U.torno([[0.075, a - 0.09], [0.075, a - 0.06], [0.065, a - 0.03], [0.04, a - 0.014], [0.0, a - 0.012]], 40), M.llanta));
  gira.add(new THREE.Mesh(new THREE.CircleGeometry(rLl - 0.01, 48).translate(0, 0, -0.03), M.llantaOsc));
  // disco de freno (con sus taladros: se ve girar) y pinza (fija)
  const discoMat = new THREE.MeshStandardMaterial({ color: 0x8b8e93, metalness: 1, roughness: 0.36, emissive: 0x000000, emissiveIntensity: 1 });
  const rd = rLl - 0.045;
  const disco = new THREE.Mesh(U.torno([[rd, a - 0.11], [rd, a - 0.075], [0.09, a - 0.075], [0.09, a - 0.11]], nr), discoMat);
  gira.add(disco);
  const tal = [];
  for (let k = 0; k < 18; k++) { const ang = k / 18 * TAU, rr = lerp(0.12, rd - 0.02, (k % 3) / 2); const c = new THREE.CylinderGeometry(0.0055, 0.0055, 0.002, 10); c.rotateX(Math.PI / 2); c.translate(Math.cos(ang) * rr, Math.sin(ang) * rr, a - 0.0745); tal.push(c.toNonIndexed()); }
  gira.add(new THREE.Mesh(mergeGeometries(tal), M.llantaOsc));
  const pz = new THREE.Mesh(U.ext(U.aShape(U.contorno([[[rd - 0.06, -0.12], [rd + 0.03, -0.12]], [[rd + 0.03, -0.12], [rd + 0.03, 0.12]], [[rd + 0.03, 0.12], [rd - 0.06, 0.12]], [[rd - 0.06, 0.12], [rd - 0.06, -0.12]]], 0.03)), 0.07, 0.006, 2, 12), M.pinza);
  pz.position.z = a - 0.13; pz.rotation.z = Math.PI * 0.62; G.add(pz);
  return { G, gira, discoMat };
}

// ------------------------------------------------------------------ texto en 3D (plano con lienzo, aditivo: florece con el bloom)
function texto3D(o = {}) {
  const c = document.createElement('canvas'); c.width = o.w || 1024; c.height = o.h || 256;
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(1, 1, 1), side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho || 0.4, (o.ancho || 0.4) * c.height / c.width), mat);
  m.renderOrder = 20; m.frustumCulled = false;
  let clave = '';
  m.userData.pon = (txt, e = {}) => {
    const k = txt + '|' + (e.peso || 700) + '|' + (e.alin || 'c');
    if (k === clave) return; clave = k;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    const fam = window.FUENTE_OK ? 'InterK' : 'Arial';
    let fs = e.tam || Math.round(c.height * 0.72);
    g.font = `${e.peso || 700} ${fs}px ${fam}`;
    const an = g.measureText(txt).width; if (an > c.width - 20) { fs = Math.floor(fs * (c.width - 20) / an); g.font = `${e.peso || 700} ${fs}px ${fam}`; }
    g.textAlign = e.alin === 'i' ? 'left' : e.alin === 'd' ? 'right' : 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.fillText(txt, e.alin === 'i' ? 10 : e.alin === 'd' ? c.width - 10 : c.width / 2, c.height * 0.53);
    tex.needsUpdate = true;
  };
  return m;
}

// ------------------------------------------------------------------ CABLE con PULSOS DE LUZ: el núcleo (goma negra) y, encima, un tubo un
// poco más gordo aditivo donde corren los pulsos. Cada pulso sale del volante en te = n · per y va a vel m/s: en el punto s (m) del cable
// está el que salió en te = t − s / vel; su brillo es el de la actividad en te (32 muestras que el director calcula para cada fotograma).
// El corte: los pulsos que llegan al punto uc después de tc ya no pasan.
const VS_P = /* glsl */`
  varying float vU; varying vec3 vN; varying vec3 vV;
  void main() { vU = uv.x; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const FS_P = /* glsl */`
  uniform float t, vel, per, largo, base, intens, uc, tc, hueco, ancho, uA, uB, uMax;
  uniform float act[32]; uniform vec3 col;
  varying float vU; varying vec3 vN; varying vec3 vV;
  float actEn(float u) { float x = clamp(u, 0.0, 1.0) * 31.0; int i = int(min(floor(x), 30.0)); return mix(act[i], act[i + 1], x - float(i)); }
  void main() {
    float s = vU * largo, te = t - s / vel;
    if (abs(vU - uc) < hueco || (vU > uA && vU < uB) || vU > uMax) discard;
    float k = 1.0;
    if (vU > uc && te > tc - uc * largo / vel) k = 0.0;
    float f = fract(te / per);
    float p = exp(-pow((f - 0.5) / ancho, 2.0));
    float a = actEn(vU) * k;
    float fr = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
    vec3 c = col * (p * a * 7.0 + base * (0.25 + 0.75 * a)) * fr * intens;
    gl_FragColor = vec4(c, 1.0);
  }`;
function cable(M, puntos, o = {}) {
  const cur = new THREE.CatmullRomCurve3(puntos, false, 'centripetal', 0.5);
  const largo = cur.getLength();
  const G = new THREE.Group();
  const nucleoMat = M.cable.clone();
  const UCo = { hueco: { value: 0 }, uc: { value: 2 }, uA: { value: 2 }, uB: { value: 2 }, uMax: { value: 1 } };
  nucleoMat.onBeforeCompile = s => {
    s.uniforms.uHueco = UCo.hueco; s.uniforms.uUc = UCo.uc; s.uniforms.uA = UCo.uA; s.uniforms.uB = UCo.uB; s.uniforms.uMax = UCo.uMax;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUc = uv.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUc; uniform float uHueco, uUc, uA, uB, uMax;')
      .replace('void main() {', 'void main() {\n if (abs(vUc - uUc) < uHueco || (vUc > uA && vUc < uB) || vUc > uMax) discard;');
  };
  nucleoMat.customProgramCacheKey = () => 'cableNucleo';
  const nucleo = new THREE.Mesh(new THREE.TubeGeometry(cur, 240, o.r || 0.0042, 10, false), nucleoMat);
  G.add(nucleo);
  const uP = {
    t: { value: 0 }, vel: { value: o.vel || 2.4 }, per: { value: o.per || 0.06 }, largo: { value: largo }, base: { value: 0.35 }, intens: { value: 1 },
    uc: { value: 2 }, tc: { value: 1e9 }, hueco: { value: 0 }, ancho: { value: 0.11 }, uA: UCo.uA, uB: UCo.uB, uMax: UCo.uMax, act: { value: new Array(32).fill(0) }, col: { value: new THREE.Color(0.30, 0.80, 1.0).multiplyScalar(1.35) },   // (2b) la señal, cian eléctrico
  };
  const pulsos = new THREE.Mesh(new THREE.TubeGeometry(cur, 400, (o.r || 0.0042) * 1.55, 10, false), new THREE.ShaderMaterial({
    uniforms: uP, vertexShader: VS_P, fragmentShader: FS_P, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false,
  }));
  pulsos.renderOrder = 12; G.add(pulsos);
  // fracción del cable más cercana a un punto (para esconder el tramo que va dentro de la caja del ordenador)
  const uDe = p => { let mejor = 0, d = 1e9; for (let i = 0; i <= 600; i++) { const q = cur.getPointAt(i / 600).distanceTo(p); if (q < d) { d = q; mejor = i / 600; } } return mejor; };
  return {
    uDe,
    G, cur, largo, nucleo, pulsos, uP, UCo,
    // e = { vis, nucleo (0 = sin el cable de goma: solo los pulsos), revela 0–1 (el cable se dibuja desde el volante), pulsos, act(te),
    //       corte: { u, t }, hueco (fracción), esconde: [uA, uB] (tramo dentro de una caja) }
    set(e, t) {
      G.visible = (e.vis ?? 0) > 0.002;
      if (!G.visible) return;
      nucleo.visible = (e.nucleo ?? 1) > 0.002;
      pulsos.visible = (e.pulsos ?? 1) > 0.002;
      uP.t.value = t; uP.intens.value = (e.pulsos ?? 1) * (e.vis ?? 1);
      const vel = uP.vel.value, A = uP.act.value, f = e.act || (() => 1);
      for (let k = 0; k < 32; k++) A[k] = cl(f(t - (k / 31) * largo / vel));
      uP.uc.value = e.corte ? e.corte.u : 2; uP.tc.value = e.corte ? e.corte.t : 1e9;
      uP.hueco.value = UCo.hueco.value = e.hueco || 0; UCo.uc.value = e.corte ? e.corte.u : 2;
      uP.base.value = e.base ?? 0.35;
      UCo.uMax.value = (e.revela ?? 1) * 1.001;
      if (e.esconde) { UCo.uA.value = e.esconde[0]; UCo.uB.value = e.esconde[1]; } else { UCo.uA.value = UCo.uB.value = 2; }
    },
  };
}

// ------------------------------------------------------------------ PARTÍCULAS (polvo de acero y chispas): todo sale de t
const VS_POLVO = /* glsl */`
  attribute vec3 aV; attribute vec4 aK;   // aK: te (s), vida (s), tamaño (px), semilla
  uniform float t, px, viento; uniform vec3 vientoDir;
  varying float vA; varying float vS;
  void main() {
    float tau = t - aK.x;
    if (tau < 0.0 || tau > aK.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    float s = aK.w;
    vec3 p = position + aV * tau + vientoDir * viento * tau * tau * (0.6 + 0.8 * fract(s * 7.13));
    p += vec3(sin(tau * 5.0 + s * 40.0), sin(tau * 4.3 + s * 23.0) * 0.6, cos(tau * 4.7 + s * 31.0)) * 0.012 * tau;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float u = tau / aK.y;
    vA = (1.0 - smoothstep(0.55, 1.0, u)) * smoothstep(0.0, 0.04, tau) * (0.55 + 0.45 * sin(tau * 26.0 + s * 91.0));
    vS = s;
    gl_PointSize = aK.z * px / max(0.15, -mv.z) * 0.6;
  }`;
const FS_POLVO = /* glsl */`
  uniform vec3 col; uniform float intens;
  varying float vA; varying float vS;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
    float a = exp(-d * 3.0) * vA * intens;
    gl_FragColor = vec4(col * a * (0.6 + 0.8 * fract(vS * 13.7)), 1.0);
  }`;
function particulas(n, o = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aV', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4));
  const PR = window.PR || 1;
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, px: { value: (o.px || 3) * PR * 1920 / 1000 }, viento: { value: o.viento ?? 0 }, vientoDir: { value: o.vientoDir || V(0, 0, 0) },
      col: { value: o.col || new THREE.Color(1, 1, 1) }, intens: { value: 1 } },
    vertexShader: VS_POLVO, fragmentShader: FS_POLVO, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false,
  });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 16;
  return { m, g, mat };
}

// ------------------------------------------------------------------ CAJA DEL ORDENADOR (despiece: la tapa con aletas sube y se ven la placa y
// los chips, que se encienden) y BATERÍA DE RESERVA
function ordenador(M) {
  const G = new THREE.Group();
  const base = U.ext(U.aShape(U.contorno([[[-0.075, -0.055], [0.075, -0.055]], [[0.075, -0.055], [0.075, 0.055]], [[0.075, 0.055], [-0.075, 0.055]], [[-0.075, 0.055], [-0.075, -0.055]]], 0.008, 4)), 0.016, 0.002, 2, 6);
  base.rotateX(Math.PI / 2); base.translate(0, 0.0, 0);   // de y = −0,016 a 0
  G.add(new THREE.Mesh(base, M.negro));
  const placa = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.002, 0.096), M.pcb); placa.position.y = 0.002; G.add(placa);
  const chips = [], chipsLuz = [];
  for (const [x, z, w, d] of [[0.0, 0.0, 0.034, 0.034], [-0.045, -0.024, 0.016, 0.012], [-0.045, 0.022, 0.016, 0.012], [0.046, -0.026, 0.020, 0.014], [0.046, 0.024, 0.020, 0.014], [-0.012, 0.036, 0.024, 0.008]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, d), M.chip); c.position.set(x, 0.005, z); G.add(c); chips.push(c);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, d * 0.55).rotateX(-Math.PI / 2), M.luz.clone()); l.position.set(x, 0.0072, z); G.add(l); chipsLuz.push(l);
  }
  // pistas de la placa (líneas de luz que se encienden)
  const pistas = lineasLuz({ px: 0.9, profundidad: true, orden: 13, nombre: 'pistas', anchoPunta: 0.12, decae: 0.5 });
  for (let i = 0; i < 14; i++) {
    const z0 = lerp(-0.04, 0.04, i / 13), x0 = -0.066, xm = lerp(-0.03, -0.018, rnd(i)), zm = lerp(-0.012, 0.012, rnd(i + 3));
    pistas.trazo([V(x0, 0.0035, z0), V(xm, 0.0035, z0), V(xm + 0.006, 0.0035, zm), V(-0.017, 0.0035, zm)], { t0: i * 0.02, t1: i * 0.02 + 0.25, k: 0.7 });
    pistas.trazo([V(0.017, 0.0035, zm), V(-xm - 0.006, 0.0035, zm), V(-xm, 0.0035, z0), V(0.066, 0.0035, z0)], { t0: 0.3 + i * 0.02, t1: 0.55 + i * 0.02, k: 0.7 });
  }
  pistas.fin(); G.add(pistas.m);
  // tapa con aletas
  const tapa = new THREE.Group(); G.add(tapa);
  const tg = U.ext(U.aShape(U.contorno([[[-0.075, -0.055], [0.075, -0.055]], [[0.075, -0.055], [0.075, 0.055]], [[0.075, 0.055], [-0.075, 0.055]], [[-0.075, 0.055], [-0.075, -0.055]]], 0.008, 4)), 0.010, 0.002, 2, 6);
  tg.rotateX(Math.PI / 2); tg.translate(0, 0.020, 0);
  const aletas = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(0.0035, 0.012, 0.098); b.translate(lerp(-0.060, 0.060, i / 8), 0.026, 0); aletas.push(b.toNonIndexed()); }
  tapa.add(new THREE.Mesh(tg, M.negro), new THREE.Mesh(mergeGeometries(aletas), M.caja));
  // conectores (por donde entra y sale el cable)
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.012), M.caja); c.position.set(0, 0.002, s * 0.060); G.add(c); }
  return { G, tapa, chips, chipsLuz, pistas };
}
function bateria(M) {
  const G = new THREE.Group();
  const cuerpo = U.ext(U.aShape(U.contorno([[[-0.06, -0.035], [0.06, -0.035]], [[0.06, -0.035], [0.06, 0.035]], [[0.06, 0.035], [-0.06, 0.035]], [[-0.06, 0.035], [-0.06, -0.035]]], 0.006, 4)), 0.06, 0.003, 2, 6);
  cuerpo.rotateX(Math.PI / 2); cuerpo.translate(0, 0.03, 0);
  G.add(new THREE.Mesh(cuerpo, M.negro));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(U.torno([[0.007, 0.0], [0.007, 0.010], [0.005, 0.012], [0, 0.012]], 20).rotateX(-Math.PI / 2), M.alu); b.position.set(s * 0.032, 0.034, 0); G.add(b); }
  const luz = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.006, 0.002), M.luz.clone()); luz.position.set(0, 0.0, 0.0365); G.add(luz);
  return { G, luz };
}

// ------------------------------------------------------------------ CONSTRUCCIÓN
export function build(S, o = {}) {
  const q = o.calidad ?? 1, M = materiales();
  const G = new THREE.Group(); G.name = 'COCHE';
  const piezas = new THREE.Group(); piezas.name = 'piezas'; G.add(piezas);

  // ---- volante (orientado con su base) y mando
  const VOL = volante(M);
  const base = new THREE.Group(); base.position.copy(D.W0);
  base.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(D.X, D.Y, D.Z));
  base.add(VOL.G); piezas.add(base);
  const MAN = mando(M); base.add(MAN.G);

  // ---- columna de siempre: tres tramos (arriba, intermedio, al piñón) con sus juntas
  const colMats = new Map();
  const matCol = m => { if (!colMats.has(m)) colMats.set(m, m.clone()); return colMats.get(m); };
  const columna = new THREE.Group(); columna.name = 'columna'; piezas.add(columna);
  const A0 = D.W0.clone().addScaledVector(D.dir, 0.034), PINtop = V(D.PIN.x, D.yCr + 0.014, D.PIN.z);
  const tramos = [[A0, D.U1], [D.U1, D.U2], [D.U2, PINtop]].map(([a, b], i) => {
    const g = new THREE.Group(); g.position.copy(a);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    const gira = new THREE.Group(); g.add(gira);
    const L = a.distanceTo(b);
    gira.add(new THREE.Mesh(ejeEstriado(L, i === 0 ? 0.0125 : 0.0105, 10, 0.0011, 8), matCol(M.acero)));
    // un collar a cada punta (se ve girar) y horquillas en las juntas
    for (const yy of [0.012, L - 0.012]) { const c = new THREE.Mesh(U.torno([[i === 0 ? 0.0135 : 0.0115, -0.006], [i === 0 ? 0.017 : 0.015, -0.004], [i === 0 ? 0.017 : 0.015, 0.004], [i === 0 ? 0.0135 : 0.0115, 0.006]], 32).rotateX(-Math.PI / 2), matCol(M.aceroOsc)); c.position.y = yy; gira.add(c); }
    if (i > 0) { const h = new THREE.Mesh(horquilla(), matCol(M.aceroOsc)); h.rotation.x = Math.PI; gira.add(h); }
    if (i < 2) { const h = new THREE.Mesh(horquilla(), matCol(M.aceroOsc)); h.position.y = L; gira.add(h); const c = new THREE.Mesh(cruceta(), matCol(M.acero)); c.position.y = L + 0.024; gira.add(c); }
    columna.add(g);
    return { g, gira, L };
  });
  const crucetas = [];
  // un solo corte para la barra (un material no admite dos): primero se REVELA (el plano baja desde el volante: se ve lo de encima) y luego
  // se DESHACE (el plano sube desde el piñón: se ve lo de encima)
  const URev = corteUniformes(); URev.uBanda.value = 0.02; URev.uBrilloCol.value.setRGB(0.9, 0.95, 1.0);
  for (const m of colMats.values()) corteMat(m, URev, +1);
  // contorno discontinuo de la barra (lo que ya no está): trazos de luz
  const disc = lineasLuz({ px: 1.25, profundidad: true, orden: 14, nombre: 'discontinua', anchoPunta: 0.08, decae: 0.3 });
  {
    const camino = [A0, D.U1, D.U2, PINtop];
    let acc = 0;
    for (let i = 0; i < camino.length - 1; i++) {
      const a = camino[i], b = camino[i + 1], L = a.distanceTo(b);
      for (let s = 0.0; s < L - 0.012; s += 0.05) {
        const p0 = a.clone().lerp(b, s / L), p1 = a.clone().lerp(b, Math.min(L, s + 0.028) / L);
        disc.trazo([p0, p1], { t0: (acc + s) / 1.2, t1: (acc + s + 0.028) / 1.2, k: 1 });
      }
      acc += L;
    }
  }
  disc.fin(); piezas.add(disc.m);
  // gancho: el contorno de la barra entre el volante flotante y el piñón (recto)
  const discF = lineasLuz({ px: 1.35, profundidad: true, orden: 14, nombre: 'discontinuaF', anchoPunta: 0.08, decae: 0.3 });
  {
    const a = D.WF.clone().addScaledVector(D.ZF, -0.20), b = V(D.PIN.x, D.yCr + 0.03, D.PIN.z), L = a.distanceTo(b);
    for (let s = 0.0; s < L - 0.01; s += 0.055) discF.trazo([a.clone().lerp(b, s / L), a.clone().lerp(b, Math.min(L, s + 0.030) / L)], { t0: 0, t1: 0.01, k: 1 });
  }
  discF.fin(); piezas.add(discF.m);

  // ---- cremallera: caja (abierta junto al piñón), barra con dientes, piñón, fuelles, bieletas
  const cr = new THREE.Group(); cr.name = 'cremallera'; piezas.add(cr);
  const crMats = new Map(); const matCr = m => { if (!crMats.has(m)) crMats.set(m, m.clone()); return crMats.get(m); };
  {
    const rc = 0.028, x0 = -D.xCaja, x1 = D.xCaja;
    const tubo = (a, b, r, a0, a1) => { const g = U.torno([[r * 0.9, a], [r, a + 0.004], [r, b - 0.004], [r * 0.9, b]], 40, a0 !== undefined ? { a0, a1 } : {}); g.rotateY(Math.PI / 2); g.translate(0, D.yCr, D.zCr); return g; };
    // a lo largo de x: torno gira alrededor de z → rotateY(π/2) lleva z a x
    cr.add(new THREE.Mesh(tubo(x0, 0.17, rc), matCr(M.caja)));
    cr.add(new THREE.Mesh(tubo(0.17, 0.43, rc + 0.004, Math.PI + 0.55, Math.PI / 2 - 0.35 + TAU), matCr(M.caja)));   // ventana delante y arriba (se ven los dientes)
    cr.add(new THREE.Mesh(tubo(0.43, x1 + 0.03, rc), matCr(M.caja)));
    for (const xc of [x0 + 0.02, 0.15, 0.45]) { const c = new THREE.Mesh(tubo(xc - 0.012, xc + 0.012, rc + 0.007), matCr(M.aceroOsc)); cr.add(c); }
    // soportes al «chasis» (dos orejas)
    for (const xc of [-0.30, 0.10]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.02), matCr(M.caja)); b.position.set(xc, D.yCr + 0.035, D.zCr - 0.02); cr.add(b); }
    // fuelles
    for (const s of [-1, 1]) {
      const P = []; for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([lerp(0.026, 0.012, u) + 0.006 * (0.5 + 0.5 * Math.cos(u * TAU * 5)), lerp(0, 0.10, u)]); }
      const f = U.torno(P, 32); f.rotateY(s * Math.PI / 2); f.translate(s * (x1 + 0.02), D.yCr, D.zCr);
      cr.add(new THREE.Mesh(f, matCr(M.goma)));
    }
  }
  // barra de la cremallera (se desliza) con sus dientes delante (+z)
  const barra = new THREE.Group(); cr.add(barra);
  {
    const b = new THREE.CylinderGeometry(D.rCr, D.rCr, 2 * D.xRot, 32); b.rotateZ(Math.PI / 2); b.translate(0, D.yCr, D.zCr);
    barra.add(new THREE.Mesh(b, matCr(M.acero)));
    const dientes = [], paso = TAU * D.rP / 10;
    for (let x = 0.06; x < 0.52; x += paso) { const d = new THREE.BoxGeometry(paso * 0.48, 0.022, 0.0052); d.translate(x, D.yCr, D.zCr + D.rCr - 0.0012); dientes.push(d.toNonIndexed()); }
    const fl = new THREE.BoxGeometry(0.47, 0.024, 0.004); fl.translate(0.29, D.yCr, D.zCr + D.rCr - 0.004);
    barra.add(new THREE.Mesh(mergeGeometries([...dientes, fl.toNonIndexed()]), matCr(M.acero)));
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.016, 20, 14), matCr(M.aceroOsc)); r.position.set(s * D.xRot, D.yCr, D.zCr); barra.add(r); }
  }
  const pinon = new THREE.Group(); pinon.position.set(D.PIN.x, D.yCr - 0.012, D.PIN.z); cr.add(pinon);
  pinon.add(new THREE.Mesh(engranaje(D.rP, 10, 0.024), matCr(M.acero)));
  // bieletas (de la rótula interior al brazo de la mangueta): se recolocan en cada fotograma
  const bieletas = [1, -1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 1, 16), matCr(M.aceroOsc)); cr.add(m); return m; });
  const URevCr = corteUniformes(); URevCr.uBanda.value = 0.03;
  for (const m of crMats.values()) corteMat(m, URevCr, +1);

  // ---- motor de la dirección por cable (en la cremallera, donde estaba el piñón): carcasa que se abre en dos, estátor de cobre, rotor
  const mot = new THREE.Group(); mot.name = 'motor'; piezas.add(mot);
  const CMOT = V((D.MOT[0] + D.MOT[1]) / 2, D.yCr, D.zCr);       // el motor aparece y se recoge escalando desde aquí
  const motTapa = [], motCobre = [];
  {
    const [xa, xb] = D.MOT, R = D.rMot, xm = (xa + xb) / 2, L = xb - xa;
    const enX = g => { g.rotateY(Math.PI / 2); g.translate(xm, D.yCr, D.zCr); return g; };
    for (const [a0, a1] of [[0, Math.PI], [Math.PI, TAU]]) {
      const half = new THREE.Group(); mot.add(half); motTapa.push(half);
      const cas = U.ext(U.sector(R - 0.0055, R, a0, a1, 40), L - 0.004, 0.0012, 1, 40); cas.translate(0, 0, -(L - 0.004) / 2);
      half.add(new THREE.Mesh(enX(cas), M.caja));
      // aletas (refrigeración)
      const al = [];
      for (let k = 0; k < 7; k++) { const g = U.torno([[R, 0], [R + 0.008, 0.001], [R + 0.008, 0.004], [R, 0.005]], 36, { a0, a1 }); g.translate(0, 0, lerp(-L / 2 + 0.03, L / 2 - 0.035, k / 6)); al.push(enX(g)); }
      half.add(new THREE.Mesh(mergeGeometries(al), M.caja));
    }
    for (const s of [-1, 1]) { const tapa = new THREE.Mesh(enX(U.torno([[0.018, s * L / 2], [R + 0.004, s * L / 2], [R + 0.004, s * (L / 2 + 0.010)], [0.020, s * (L / 2 + 0.016)]], 48)), M.caja); mot.add(tapa); }
    // estátor: anillo de hierro y 12 bobinas de cobre
    const hierro = U.torno([[0.045, -L / 2 + 0.03], [0.053, -L / 2 + 0.03], [0.053, L / 2 - 0.03], [0.045, L / 2 - 0.03]], 48);
    mot.add(new THREE.Mesh(enX(hierro), M.hierro));
    const bob = [];
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, g = new THREE.TorusGeometry(0.0085, 0.0040, 8, 24);
      g.rotateX(Math.PI / 2); g.scale(1, 1, (L - 0.07) / 0.017);
      const bb = new THREE.BoxGeometry(0.0055, 0.012, L - 0.07);
      const gg = mergeGeometries([g.toNonIndexed(), bb.toNonIndexed()].map(x => { if (x.attributes.uv) x.deleteAttribute('uv'); return x; }));
      gg.translate(0, 0.033, 0); gg.rotateZ(a); bob.push(gg);
    }
    const cobre = new THREE.Mesh(enX(mergeGeometries(bob)), M.cobre); mot.add(cobre); motCobre.push(cobre);
    // rotor (gira alrededor de la cremallera): ranurado
    const rot = new THREE.Group(); rot.position.set(xm, D.yCr, D.zCr); mot.add(rot);
    const rg = ejeEstriado(L - 0.05, 0.0165, 8, 0.0015, 4); rg.translate(0, -(L - 0.05) / 2, 0); rg.rotateZ(-Math.PI / 2);
    rot.add(new THREE.Mesh(rg, M.aceroOsc));
    mot.userData.rot = rot;
  }

  // ---- ruedas (delante: pivotan en la mangueta, con su brazo)
  const ruedas = [];
  for (const [zc, lado, del] of [[D.zF, 1, true], [D.zF, -1, true], [D.zR, 1, false], [D.zR, -1, false]]) {
    const piv = new THREE.Group(); piv.position.set(lado * D.kp, D.rR, zc); piezas.add(piv);
    const w = rueda(M, q); w.G.position.set(lado * (D.via - D.kp), 0, 0); w.G.rotation.y = lado * Math.PI / 2; piv.add(w.G);
    // mangueta y brazo de dirección (delante): del pivote hacia atrás
    if (del) {
      const br = new THREE.Mesh(cilEntre(V(0, -0.06, 0), V(lado * D.brazo[0], -0.06, D.brazo[1]), 0.010, 0.008, 14), M.aceroOsc); piv.add(br);
      const mg = new THREE.Mesh(U.torno([[0.0, -0.09], [0.045, -0.09], [0.05, -0.05], [0.05, 0.05], [0.045, 0.09], [0, 0.09]], 24).rotateX(-Math.PI / 2), M.caja); mg.position.x = lado * 0.01; piv.add(mg);
    }
    // el freno al rojo alumbra la llanta y el neumático por dentro (se ve también desde el lado de fuera del coche)
    const luzFreno = new THREE.PointLight(0xff5a1a, 0, 1.4, 2); luzFreno.position.set(lado * (D.via - D.kp + 0.06), 0, 0); piv.add(luzFreno);
    ruedas.push({ ...w, piv, lado, del, luzFreno });
  }
  // materiales de las ruedas con su color de siempre: P.set({ ruedasLuz }) las deja en penumbra (fuera del foco del estudio)
  const matsRueda = [M.llanta, M.llantaOsc, M.gomaR, M.pinza, ...ruedas.map(r => r.discoMat)].map(m => [m, m.color.clone()]);

  // ---- cable(s), ordenadores, batería, cuchillas, chispas
  const S0 = D.W0.clone().addScaledVector(D.dir, 0.076).addScaledVector(D.Y, -0.047);
  const pA = [S0, V(0.33, 0.66, 0.62), V(D.ECU.x, D.ECU.y + 0.004, D.ECU.z - 0.075), V(D.ECU.x, D.ECU.y + 0.004, D.ECU.z + 0.075), V(0.18, 0.45, 1.12), V(0.22, D.yCr + D.rMot + 0.002, D.zCr - 0.012)];
  const cabA = cable(M, pA);
  const pB = [S0.clone().add(V(-0.012, 0.0, 0.004)), V(0.24, 0.655, 0.62), V(D.ECU2.x, D.ECU2.y + 0.004, D.ECU2.z - 0.075), V(D.ECU2.x, D.ECU2.y + 0.004, D.ECU2.z + 0.075), V(0.06, 0.45, 1.12), V(0.18, D.yCr + D.rMot + 0.002, D.zCr - 0.020)];
  const cabB = cable(M, pB);
  const ZF = D.ZF, QF = Q_FLOTA, YF = V(0, 1, 0).applyQuaternion(QF);
  const SF = D.WF.clone().addScaledVector(ZF, -0.076).addScaledVector(YF, -0.047);
  // el cable de luz del gancho: sale de detrás del volante y baja en una curva larga hasta el motor de la cremallera (≈ 4,5 m: los pulsos
  // van a 4,5 m/s para que lleguen a las ruedas casi a la vez que gira el volante)
  const MT = V(0.22, D.yCr + D.rMot + 0.002, D.zCr - 0.004);
  const pF = [SF, SF.clone().addScaledVector(ZF, -0.28).add(V(0, -0.14, 0)), V(1.55, 1.42, 3.45), V(0.52, 0.86, 1.80), V(0.25, 0.56, 1.36), MT];
  const cabF = cable(M, pF, { vel: 4.5 });
  piezas.add(cabA.G, cabB.G, cabF.G);
  const ecuA = ordenador(M); ecuA.G.position.copy(D.ECU); piezas.add(ecuA.G);
  const ecuB = ordenador(M); ecuB.G.position.copy(D.ECU2); piezas.add(ecuB.G);
  const bat = bateria(M); bat.G.position.copy(D.BAT); piezas.add(bat.G);
  const cuchillas = [cabA, cabB].map(c => {
    const p = c.cur.getPointAt(D.corteU), tg = c.cur.getTangentAt(D.corteU);
    const g = new THREE.Group(); g.position.copy(p); piezas.add(g);
    const hoja = new THREE.Group(); g.add(hoja);
    const sh = U.aShape([[-0.05, 0.0], [0.05, 0.0], [0.05, 0.09], [-0.05, 0.11]]);
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 1 });
    hg.translate(0, 0, -0.001);
    const hm = new THREE.Mesh(hg, M.hoja); hoja.add(hm);
    // la hoja corta perpendicular al cable y baja desde arriba
    const Zc = tg.clone().normalize(), Xc = V(0, 1, 0).cross(Zc).normalize(), Yc = V(0, 0, 0).crossVectors(Zc, Xc);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xc, Yc, Zc));
    return { g, hoja };
  });
  const chispas = [cabA, cabB].map((c, ic) => {
    const n = 260, pa = particulas(n, { px: 3.2, viento: 0, col: new THREE.Color(1.0, 0.72, 0.42) });
    const p = c.cur.getPointAt(D.corteU), P = pa.g.attributes.position, Vv = pa.g.attributes.aV, Kk = pa.g.attributes.aK;
    for (let i = 0; i < n; i++) {
      const s = rnd(i * 3.1 + ic * 17), a = rnd(i * 1.7 + 5 + ic) * TAU, e = lerp(-0.2, 1.2, rnd(i * 2.3 + 9 + ic)), v = lerp(0.3, 1.6, rnd(i * 4.1 + 2 + ic) ** 2);
      P.setXYZ(i, p.x, p.y, p.z);
      Vv.setXYZ(i, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 0.25, Math.sin(a) * Math.cos(e) * v);
      Kk.setXYZ(i, rnd(i * 5.3 + ic) * 0.05, lerp(0.18, 0.55, rnd(i * 6.7 + ic)), lerp(2.0, 5.0, rnd(i * 7.9 + ic)));
      Kk.setW(i, s);
    }
    pa.mat.uniforms.vientoDir.value.set(0, -1, 0); pa.mat.uniforms.viento.value = 2.2;   // caen
    piezas.add(pa.m);
    return pa;
  });

  // ---- polvo de acero de la barra (sale de la superficie de la barra cuando el plano que sube pasa por ella)
  const NP = Math.round(5200 * q);
  const polvo = particulas(NP, { px: 2.4, viento: 0.9, vientoDir: V(-0.55, 0.35, 0.25).normalize(), col: new THREE.Color(0.80, 0.84, 0.90) });
  {
    const P = polvo.g.attributes.position, Vv = polvo.g.attributes.aV, Kk = polvo.g.attributes.aK;
    const segs = [[A0, D.U1, 0.0135], [D.U1, D.U2, 0.012], [D.U2, PINtop, 0.012]], Ls = segs.map(([a, b]) => a.distanceTo(b)), tot = Ls.reduce((x, y) => x + y, 0);
    const tmp = V(0, 0, 0), ax = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0);
    for (let i = 0; i < NP; i++) {
      let u = rnd(i * 1.31 + 0.7) * tot, k = 0; while (k < 2 && u > Ls[k]) { u -= Ls[k]; k++; }
      const [a, b, r] = segs[k]; ax.copy(b).sub(a).normalize();
      e1.set(1, 0, 0).cross(ax); if (e1.lengthSq() < 1e-4) e1.set(0, 0, 1).cross(ax); e1.normalize(); e2.crossVectors(ax, e1);
      const ang = rnd(i * 2.77 + 1.3) * TAU, rr = r * (0.9 + 0.3 * rnd(i * 4.4));
      tmp.copy(a).addScaledVector(ax, u).addScaledVector(e1, Math.cos(ang) * rr).addScaledVector(e2, Math.sin(ang) * rr);
      P.setXYZ(i, tmp.x, tmp.y, tmp.z);
      const out = V(0, 0, 0).addScaledVector(e1, Math.cos(ang)).addScaledVector(e2, Math.sin(ang)), v = lerp(0.04, 0.22, rnd(i * 3.9 + 2));
      Vv.setXYZ(i, out.x * v, out.y * v + 0.02, out.z * v);
      Kk.setXYZ(i, tmp.y, lerp(0.9, 1.9, rnd(i * 5.1 + 3)), lerp(1.2, 3.2, rnd(i * 6.3 + 4) ** 1.5)); Kk.setW(i, rnd(i * 7.7 + 5));
    }
    polvo.alturas = [];   // aK.x guarda de momento la ALTURA del grano: el director la pasa a tiempo (te) con polvoTiempos()
    for (let i = 0; i < NP; i++) polvo.alturas.push(Kk.getX(i));
    piezas.add(polvo.m);
  }

  // ---- textos 3D: lectura del sensor, cotas, «10°»
  const txt = { lectura: texto3D({ ancho: 0.20 }), cota: texto3D({ ancho: 0.26 }), media1: texto3D({ ancho: 0.34, h: 192 }), media2: texto3D({ ancho: 0.24, h: 192 }), trasera: texto3D({ ancho: 0.34 }) };
  for (const m of Object.values(txt)) { m.visible = false; G.add(m); }

  // ---- arco de cota (los 170°) y marcas de media vuelta: líneas de luz alrededor del volante (en su plano)
  const cotas = new THREE.Group(); base.add(cotas);
  const arco = lineasLuz({ px: 2.4, profundidad: false, orden: 18, nombre: 'arco', anchoPunta: 0.06, decae: 0.4 });
  { const R = D.rVol + 0.075, P = []; for (let i = 0; i <= 170; i++) { const a = Math.PI / 2 + (85 - i) * GR; P.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.01)); } arco.trazo(P, { t0: 0, t1: 1, k: 1.4 }); }
  arco.fin(); cotas.add(arco.m);
  const marcas = lineasLuz({ px: 1.6, profundidad: false, orden: 18, nombre: 'marcas', anchoPunta: 0.05, decae: 0.4 });
  for (const s of [-1, 1]) {
    const a = Math.PI / 2 + s * Math.PI / 2, R0 = D.rVol + 0.045, R1 = D.rVol + 0.115;
    for (let k = 0; k < 5; k++) { const r0 = lerp(R0, R1, k / 5), r1 = lerp(R0, R1, (k + 0.55) / 5); marcas.trazo([V(Math.cos(a) * r0, Math.sin(a) * r0, 0.01), V(Math.cos(a) * r1, Math.sin(a) * r1, 0.01)], { t0: 0, t1: 0.2, k: 1 }); }
  }
  marcas.fin(); cotas.add(marcas.m);
  // la punta del arco: una aguja de luz (la marca de las 12 del volante, vista desde fuera)
  const fantasma = new THREE.Group(); base.add(fantasma);
  {
    const vid = cristalMat({ cara: 0.02, borde: 0.5, rim: 1.2, refl: 0.6, potRim: 2.2 });
    const PS = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; PS.push([D.rVol + 0.0165 * Math.cos(a), 0.0205 * Math.sin(a)]); }
    fantasma.add(new THREE.Mesh(U.torno(PS, 120), vid));
    const rad = [];
    for (const a of [0.10, Math.PI - 0.10, -Math.PI / 2]) rad.push(U.barrido(s => { const r = lerp(0.055, D.rVol - 0.006, s); return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: lerp(-0.022, -0.004, s), w: 0.02, h: 0.0085, rc: 0.005 }; }, 10, 3));
    fantasma.add(new THREE.Mesh(mergeGeometries(rad), vid));
    const cen = U.ext(U.aShape(U.contorno([[[-0.072, -0.058], [0.072, -0.058]], [[0.072, -0.058], [0.078, 0.052]], [[0.078, 0.052], [-0.078, 0.052]], [[-0.078, 0.052], [-0.072, -0.058]]], 0.034, 6)), 0.026, 0.010, 3, 12);
    cen.translate(0, 0, -0.030); fantasma.add(new THREE.Mesh(cen, vid));
    // marca de las 12 (luz) para ver las vueltas
    const mk = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.03), M.luz.clone()); mk.position.set(0, D.rVol, 0); fantasma.add(mk);
    fantasma.userData.vid = vid; fantasma.userData.mk = mk;
  }

  // el escáner del mando: corte complementario en el volante (lado −1: se ve debajo del plano) y en el mando (+1)
  {
    const UMan = corteUniformes(); UMan.uBanda.value = 0.010; UMan.uBrilloCol.value.setRGB(0.85, 0.92, 1.0);
    const hechos = new Map();
    const corta = (obj, lado) => obj.traverse(m => {
      if (!m.isMesh) return;
      const k = m.material.uuid + lado;
      if (!hechos.has(k)) hechos.set(k, corteMat(m.material.clone(), UMan, lado));
      m.material = hechos.get(k);
    });
    corta(VOL.gira, -1); corta(MAN.G, +1);
    UMan.uPlano.value.set(0, 1, 0, -1e3);
    var UManG = UMan;
  }

  // ---- luz de producto propia (rayosx.js) para todo lo macizo
  const giraLuz = conEntorno(piezas, entornoProducto(S.renderer));

  const P = {
    UMan: UManG, G, piezas, base, VOL, MAN, columna, tramos, crucetas, disc, discF, cr, cabF, barra, pinon, bieletas, mot, motTapa, motCobre, ruedas, cabA, cabB, ecuA, ecuB, bat,
    cuchillas, chispas, polvo, txt, cotas, arco, marcas, fantasma, M, URev, URevCr,
  };

  // ---- los tiempos del polvo: el plano sube de yA (abajo, el piñón) a yB (el volante) entre t0 y t1 (el director los fija una vez)
  P.polvoTiempos = (t0, t1, yA = D.yCr - 0.01, yB = D.W0.y + 0.03) => {
    const Kk = polvo.g.attributes.aK;
    for (let i = 0; i < NP; i++) Kk.setX(i, t0 + (t1 - t0) * cl((polvo.alturas[i] - yA) / (yB - yA)));
    Kk.needsUpdate = true;
    P._polvo = { t0, t1, yA, yB };
  };

  // ------------------------------------------------------------------ SET
  const _q = new THREE.Quaternion(), _a = V(0, 0, 0), _b = V(0, 0, 0), _d = V(0, 0, 0);
  P.set = (st = {}) => {
    const t = st.t ?? 0;
    const normal = st.modo === 'normal';
    G.updateMatrixWorld(true);
    // pose del volante (0 = flotando en el gancho, 1 = en su sitio)
    const pv = poseVolante(st.volPose ?? 1);
    base.position.copy(pv.p); base.quaternion.copy(pv.q);
    // volante / mando
    const vol = st.vol ?? 0;
    VOL.gira.rotation.z = vol;
    const volVis = st.volVis ?? 1;
    VOL.G.visible = volVis > 0.002;
    const kM = st.mando ?? 0;
    MAN.G.visible = kM > 0.001;
    MAN.G.rotation.z = st.mandoInc ?? 0;
    // el escáner del mando: un plano que baja por el volante (en el mundo); arriba ya es mando
    if (kM > 0.001 && kM < 0.999) {
      const n = V(0, 1, 0).applyQuaternion(base.getWorldQuaternion(_q)), c = base.getWorldPosition(V(0, 0, 0));
      const off = lerp(-0.24, 0.24, kM);       // el frente baja desde las 12 (arriba ya es mando)
      const pp = c.clone().addScaledVector(n, -off);
      setPlano(P.UMan, n, pp);
    }
    if (P.UMan) {
      if (kM <= 0.001) P.UMan.uPlano.value.set(0, 1, 0, -1e3);    // todo volante
      if (kM >= 0.999) P.UMan.uPlano.value.set(0, 1, 0, 1e3);     // todo mando
      P.UMan.uBrillo.value = kM > 0.001 && kM < 0.999 ? 0.35 : 0;    // una raya fina de luz, no un fogonazo
      P.UMan.uSemilla.value = (t * 60) % 97;
    }
    // la caja corta de detrás (dirección por cable): en el coche normal no está; st.fijo 0–1 la recoge hacia el volante (sin desaparecer de golpe)
    const kFijo = st.fijo ?? (normal ? 0 : 1);
    VOL.fijo.visible = kFijo > 0.002 && volVis > 0.002; VOL.fijo.scale.z = Math.max(0.002, kFijo);
    const sen = st.sensor ?? 0;
    for (const s of VOL.sensor) s.material.emissiveIntensity = 0.04 + 9 * sen;
    // columna de siempre
    const colV = st.columna || {};
    columna.visible = normal && (colV.vis ?? 0) > 0.001;
    if (columna.visible) {
      const ang = -vol;        // la barra gira como el volante (alrededor de su eje, hacia delante)
      for (const tr of tramos) tr.gira.rotation.y = ang;
      URev.uSemilla.value = (t * 60) % 97;
      const pz = P._polvo;
      if (pz && t > pz.t0) {          // se deshace: plano que sube; se ve lo de encima
        const yP = lerp(pz.yA, pz.yB, cl((t - pz.t0) / (pz.t1 - pz.t0)));
        URev.uPlano.value.set(0, 1, 0, -yP); URev.uBanda.value = 0.012; URev.uBrillo.value = t < pz.t1 ? 1.4 : 0; URev.uBrilloCol.value.setRGB(1.0, 0.95, 0.9);
        if (t >= pz.t1) columna.visible = false;
      } else if ((colV.vis ?? 0) < 0.999) {   // se revela: plano que baja desde el volante
        const yR = lerp(D.W0.y + D.rVol, D.yCr - 0.03, eio(colV.vis ?? 0));
        URev.uPlano.value.set(0, 1, 0, -yR); URev.uBanda.value = 0.02; URev.uBrillo.value = 2.2; URev.uBrilloCol.value.setRGB(0.9, 0.95, 1.0);
      } else { URev.uPlano.value.set(0, 1, 0, 1e3); URev.uBrillo.value = 0; }
    }
    polvo.m.visible = !!P._polvo && t > P._polvo.t0 - 0.01 && t < P._polvo.t1 + 2.2;
    polvo.mat.uniforms.t.value = t; polvo.mat.uniforms.intens.value = st.polvoInt ?? 1;
    // contorno discontinuo
    const dv = st.discontinua || {};
    disc.set({ reloj: 10, int: 1.6 * (dv.vis ?? 0), punta: 0, reposo: 1, apaga: 1 - (dv.borra ?? 0) });
    const dvF = st.discontinuaF || {};
    discF.set({ reloj: 10, int: 1.8 * (dvF.vis ?? 0), punta: 0, reposo: 1, apaga: 1 - (dvF.borra ?? 0) });
    // cremallera
    const dF = st.dF ?? 0, dR = st.dR ?? 0;
    const s = desplaza(dF);
    const crV = st.cremallera ?? 1;
    cr.visible = crV > 0.001;
    barra.position.x = s;
    pinon.visible = normal && !(P._polvo && t > P._polvo.t0 + 0.05);
    pinon.rotation.y = -s / D.rP;
    URevCr.uPlano.value.set(0, 1, 0, crV >= 0.999 ? 1e3 : -lerp(0.6, 0.2, crV));
    // luz de las ruedas (1 = normal; menos = en penumbra: en los planos del volante quedan en el borde y no deben llamar la atención)
    const kr = st.ruedasLuz ?? 1;
    if (kr !== P._kr) {                  // penumbra de las ruedas: color, reflejos del entorno y (en la goma) también el brillo de las luces
      P._kr = kr;
      for (const [m, c] of matsRueda) { m.color.copy(c).multiplyScalar(kr); m.envMapIntensity = kr; if (m.isMeshPhysicalMaterial) m.specularIntensity = kr; }
    }
    // la rueda delantera del otro lado (st.lejana) y las de atrás (st.traseras): crecen y se encogen desde su pivote. Versión 2: en el
    // gancho están las DOS de delante y ninguna de atrás (asomaba una detrás de la rueda cercana: parecían tres)
    const kl = st.lejana ?? 1, kt = st.traseras ?? 1;
    ruedas[1].piv.visible = kl > 0.002; ruedas[1].piv.scale.setScalar(Math.max(0.002, kl));
    for (const i of [2, 3]) { ruedas[i].piv.visible = kt > 0.002; ruedas[i].piv.scale.setScalar(Math.max(0.002, kt)); }
    // ruedas: giro y rodadura; las bieletas de la rótula interior al brazo
    ruedas.forEach((r, i) => {
      r.piv.rotation.y = r.del ? dF : dR;
      r.gira.rotation.z = r.lado * (st.rueda ?? 0);
      const h = (st.frenos || [])[i] || 0;
      r.discoMat.emissive.setRGB(1.0 * sm(h, 0.0, 0.5), 0.16 * sm(h, 0.3, 1.0) + 0.02 * h, 0.03 * sm(h, 0.6, 1.0));
      r.discoMat.emissiveIntensity = 7 * h * h;
      r.luzFreno.intensity = 2.5 * h * h;
    });
    G.updateMatrixWorld(true);
    ruedas.slice(0, 2).forEach((r, i) => {
      const lado = r.lado;
      _a.set(lado * D.xRot + s, D.yCr, D.zCr);
      _b.set(lado * D.brazo[0], -0.06, D.brazo[1]).applyAxisAngle(V(0, 1, 0), dF).add(r.piv.position);
      const m = bieletas[i]; _d.copy(_b).sub(_a); const L = _d.length();
      const kb = i === 1 ? Math.max(0.002, kl) : 1;
      m.position.copy(_a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), _d.normalize()); m.scale.set(kb, L, kb);
    });
    // motor de la dirección por cable
    const mv = st.motor || {};
    mot.visible = !normal && (mv.vis ?? 1) > 0.002;
    if (mot.visible) {
      const kv = eio(cl(mv.vis ?? 1)); mot.scale.setScalar(Math.max(1e-3, kv)); mot.position.copy(CMOT).multiplyScalar(1 - kv);
      const ab = eio(mv.abre ?? 0);
      motTapa[0].position.y = 0.075 * ab; motTapa[1].position.y = -0.060 * ab;
      motTapa[0].position.z = 0.02 * ab; motTapa[1].position.z = 0.02 * ab;
      const cb = mv.cobre ?? 0;
      M.cobre.emissive.setRGB(1.0, 0.36, 0.08); M.cobre.emissiveIntensity = 3.2 * cb;
      mot.userData.rot.rotation.x = mv.gira ?? 0;
    }
    // cables, ordenadores, batería
    cabA.set(st.cable || {}, t); cabB.set(st.cable2 || {}, t); cabF.set(st.cableF || {}, t);
    for (const [E, e] of [[ecuA, st.ecu], [ecuB, st.ecu2]]) {
      const v = e || {};
      E.G.visible = (v.vis ?? 0) > 0.002;
      if (!E.G.visible) continue;
      E.G.scale.setScalar(Math.max(1e-3, eio(v.vis ?? 0)));
      E.tapa.position.y = 0.055 * eio(v.abre ?? 0);
      const ch = v.chips ?? 0;
      for (const l of E.chipsLuz) l.material.emissiveIntensity = 6 * ch;
      E.pistas.set({ reloj: (v.reloj ?? 0), int: 1.4 * ch, punta: 4, reposo: 0.6, apaga: 1 });
    }
    {
      const v = st.bateria || {};
      bat.G.visible = (v.vis ?? 0) > 0.002;
      bat.G.scale.setScalar(Math.max(1e-3, eio(v.vis ?? 0)));
      bat.luz.material.emissiveIntensity = 7 * (v.luz ?? 0);
    }
    cuchillas.forEach((c, i) => {
      const v = (st.cuchillas || [])[i] || {};
      c.g.visible = (v.vis ?? 0) > 0.002;
      c.hoja.position.y = lerp(0.16, -0.025, eio(v.baja ?? 0));
      c.hoja.scale.setScalar(lerp(0.7, 1, v.vis ?? 0));
    });
    chispas.forEach((c, i) => {
      const v = (st.chispas || [])[i];
      c.m.visible = !!v && v.t > -0.01 && v.t < 0.7;
      c.mat.uniforms.t.value = v ? v.t : 0; c.mat.uniforms.intens.value = 1.6;
    });
    // fantasma y cotas (frase 7)
    const fv = st.fantasma || {};
    fantasma.visible = (fv.vis ?? 0) > 0.002;
    fantasma.rotation.z = fv.ang ?? 0;
    fantasma.userData.vid.userData.u.op.value = fv.vis ?? 0;
    fantasma.userData.mk.material.emissiveIntensity = 6 * (fv.vis ?? 0);
    const cv = st.cotas || {};
    arco.set({ reloj: cv.arco ?? -1, int: 2.0 * (cv.vis ?? 0), punta: 5, reposo: 0.8, apaga: 1 });
    marcas.set({ reloj: cv.marcas ?? -1, int: 1.6 * (cv.vis ?? 0), punta: 4, reposo: 0.8, apaga: 1 });
    giraLuz(st.giroLuz ?? 0);
  };
  function setPlano(Uu, n, p) { Uu.uPlano.value.set(n.x, n.y, n.z, -n.dot(p)); }

  // ---- anclas (mundo)
  const enMundo = p => p.clone().applyMatrix4(G.matrixWorld);
  P.ancla = {
    barra: () => enMundo(D.W0.clone().lerp(D.U1, 0.55)),
    barraBaja: () => enMundo(D.U1.clone().lerp(D.U2, 0.5)),
    cremallera: () => enMundo(V(-0.12 + desplaza(0), D.yCr + 0.03, D.zCr)),
    pinon: () => enMundo(V(D.PIN.x, D.yCr + 0.01, D.PIN.z)),
    motor: () => enMundo(V((D.MOT[0] + D.MOT[1]) / 2, D.yCr + D.rMot, D.zCr)),
    ordenador: () => enMundo(D.ECU.clone().add(V(0, 0.03, 0))),
    ordenador2: () => enMundo(D.ECU2.clone().add(V(0, 0.03, 0))),
    bateria: () => enMundo(D.BAT.clone().add(V(0, 0.06, 0))),
    sensor: () => enMundo(D.W0.clone().addScaledVector(D.dir, 0.076).addScaledVector(D.Y, 0.05)),
    volante: () => base.getWorldPosition(V(0, 0, 0)),
    rueda: i => enMundo(ruedas[i].piv.position.clone().add(V(ruedas[i].lado * 0.08, 0, 0))),
    corte: i => enMundo([cabA, cabB][i].cur.getPointAt(D.corteU)),
  };
  P.D = D;
  P.set({});
  return P;
}
