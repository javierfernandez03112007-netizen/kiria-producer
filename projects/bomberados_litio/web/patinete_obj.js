// Patinete eléctrico urbano genérico (sin marcas ni textos) y su batería por dentro, para «¿Por qué vuelve a arder?».
// Marco local de G: suelo y = 0, delante (rueda delantera) = +X, arriba = +Y, derecha = +Z (izquierda = −Z). Está apoyado
// en la pata de cabra (lado izquierdo, −Z), inclinado ≈ 5° hacia ella; las dos ruedas tocan el suelo.
// Medidas: ruedas de 8,5″ (Ø 0,216 m), batalla 0,82 m, plataforma 0,55 × 0,15 × 0,06 m (arriba a 0,135 m), manillar a
// ≈ 1,12 m de alto y 0,46 m de ancho. La batería (10S4P, 40 celdas 18650) va dentro de la plataforma.
//   makePatinete(R, { inclinacion }) → { G, puntos, set(t, { quemado, tapaSaltada }) }
//   makeBateria() → { G, n, celda(i), set(t, calor[]) }   (las celdas i e i+1 son vecinas: la cadena va en zigzag)
// Todo es función de los argumentos (sin estado entre fotogramas ni Math.random).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };

export function makePatinete(R, o = {}) {
  const G = new THREE.Group(), C = new THREE.Group(); G.add(C);
  const incl = o.inclinacion ?? 0.09;
  C.rotation.x = -incl;                                    // la parte de arriba cae hacia −Z (la pata)
  // materiales
  const alu = new THREE.MeshStandardMaterial({ color: 0x2f3237, metalness: 0.75, roughness: 0.38 });
  const aluClaro = new THREE.MeshStandardMaterial({ color: 0x6c7076, metalness: 0.85, roughness: 0.3 });
  const plastico = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.55 });
  const tapaBaja = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6 });   // tapa de abajo (la batería)
  const goma = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
  const grip = R.pbr('asfalto', { color: 0x3a3a3a, rep: [0.12, 0.12], rough: 1, normal: 0.6 });
  const guardaB = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.45 });   // guardabarros de atrás
  const rojoLuz = new THREE.MeshStandardMaterial({ color: 0x7a0a0a, emissive: 0x3a0000, roughness: 0.25 });
  const blancoLuz = new THREE.MeshStandardMaterial({ color: 0xd8dde2, emissive: 0x15171a, roughness: 0.15, metalness: 0.2 });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xcfd2d5, metalness: 1, roughness: 0.22 });
  const pantalla = new THREE.MeshPhysicalMaterial({ color: 0x07090b, roughness: 0.08, clearcoat: 1 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.castShadow = true; k.receiveShadow = true; C.add(k); return k; };
  const tubo = (a, b, r, m, seg = 16) => { const d = b.clone().sub(a), L = d.length(); const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), m); k.position.copy(a).addScaledVector(d, 0.5); k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); k.castShadow = true; k.receiveShadow = true; C.add(k); return k; };

  // --- ruedas (eje a lo largo de Z): cubierta con dibujo, llanta de aleación con radios, buje; disco de freno atrás
  const RR = 0.108, xT = -0.42, xD = 0.40;
  const rueda = (x, motor) => {
    add(new THREE.TorusGeometry(RR - 0.025, 0.025, 18, 56), goma, x, RR, 0);
    add(new THREE.TorusGeometry(RR - 0.0245, 0.0215, 10, 56), new THREE.MeshStandardMaterial({ color: 0x151516, roughness: 0.75 }), x, RR, 0.0105);   // flanco
    add(new THREE.TorusGeometry(RR - 0.0245, 0.0215, 10, 56), new THREE.MeshStandardMaterial({ color: 0x151516, roughness: 0.75 }), x, RR, -0.0105);
    add(new THREE.CylinderGeometry(0.063, 0.063, 0.034, 40).rotateX(Math.PI / 2), aluClaro, x, RR, 0);
    add(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 40).rotateX(Math.PI / 2), alu, x, RR, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; add(new THREE.BoxGeometry(0.05, 0.012, 0.04), aluClaro, x + Math.cos(a) * 0.03, RR + Math.sin(a) * 0.03, 0, 0, 0, a); }
    add(new THREE.CylinderGeometry(motor ? 0.045 : 0.022, motor ? 0.045 : 0.022, 0.05, 32).rotateX(Math.PI / 2), motor ? plastico : cromo, x, RR, 0);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 12).rotateX(Math.PI / 2), cromo, x, RR, 0);                       // eje
  };
  rueda(xT, false); rueda(xD, true);
  add(new THREE.CylinderGeometry(0.056, 0.056, 0.003, 40).rotateX(Math.PI / 2), cromo, xT, RR, -0.03);                   // disco de freno
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10).rotateX(Math.PI / 2), plastico, xT + Math.cos(a) * 0.04, RR + Math.sin(a) * 0.04, -0.0305); }
  add(new THREE.BoxGeometry(0.035, 0.04, 0.02), alu, xT + 0.045, RR + 0.04, -0.04);                                        // pinza del freno

  // --- plataforma: cuerpo de aluminio con cantos redondeados, alfombrilla de goma arriba, tapa de plástico abajo
  const x0 = -0.30, x1 = 0.25, xc = (x0 + x1) / 2, L = x1 - x0;
  const cuerpo = add(new RoundedBoxGeometry(L, 0.045, 0.15, 4, 0.012), alu, xc, 0.112, 0);
  const tapa = add(new RoundedBoxGeometry(L - 0.03, 0.022, 0.13, 3, 0.008), tapaBaja, xc, 0.084, 0);
  const alf = add(new THREE.PlaneGeometry(L - 0.05, 0.12).rotateX(-Math.PI / 2), grip, xc - 0.005, 0.1352, 0);
  // reborde de goma alrededor de la alfombrilla
  add(new THREE.BoxGeometry(L - 0.04, 0.004, 0.008), goma, xc, 0.1355, 0.064); add(new THREE.BoxGeometry(L - 0.04, 0.004, 0.008), goma, xc, 0.1355, -0.064);
  // tornillos de la tapa de abajo
  for (const xs of [-0.27, -0.12, 0.03, 0.2]) for (const zs of [-0.055, 0.055]) add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), cromo, xs, 0.0725, zs);
  // pieza de atrás (de la plataforma a la rueda trasera) y horquilla trasera a los dos lados
  add(new RoundedBoxGeometry(0.08, 0.04, 0.12, 3, 0.01), alu, x0 - 0.02, 0.118, 0);
  for (const s of [-1, 1]) tubo(V(x0 - 0.04, 0.115, s * 0.045), V(xT, RR, s * 0.045), 0.009, alu);
  // guardabarros de atrás (es también el freno de pie) con la luz roja
  const gT = new THREE.Group(); gT.position.set(xT, RR, 0); C.add(gT);
  const arcoT = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.07, 28, 1, true, Math.PI * 0.62, Math.PI * 0.62).rotateX(Math.PI / 2), guardaB); arcoT.rotation.z = Math.PI / 2 - 0.25; arcoT.castShadow = true; gT.add(arcoT);
  const luzT = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.022, 0.05, 2, 0.006), rojoLuz); luzT.position.set(-0.122, 0.035, 0); luzT.rotation.z = -0.5; gT.add(luzT);
  // cuello de dirección, bisagra de plegado con su palanca, horquilla delantera y guardabarros delantero
  add(new RoundedBoxGeometry(0.1, 0.07, 0.11, 3, 0.012), alu, x1 + 0.03, 0.125, 0);
  const pB = V(0.355, 0.235, 0), pM = V(0.215, 1.085, 0), eje = pM.clone().sub(pB).normalize();
  add(new RoundedBoxGeometry(0.075, 0.1, 0.07, 3, 0.012), alu, pB.x - 0.01, pB.y - 0.03, 0);                               // bisagra
  add(new RoundedBoxGeometry(0.06, 0.016, 0.02, 2, 0.005), plastico, pB.x + 0.02, pB.y - 0.025, 0.045, 0, 0, -0.35);       // palanca del cierre
  tubo(pB.clone().add(V(0.0, -0.08, 0)), V(x1 + 0.06, 0.13, 0), 0.02, alu);
  const pieH = pB.clone().addScaledVector(eje, -0.16);
  for (const s of [-1, 1]) tubo(pieH.clone().add(V(0, 0, s * 0.04)), V(xD, RR, s * 0.04), 0.011, alu);
  tubo(pieH.clone().add(V(0, 0, -0.045)), pieH.clone().add(V(0, 0, 0.045)), 0.013, alu);
  const arcoD = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.126, 0.06, 28, 1, true, Math.PI * 0.7, Math.PI * 0.55).rotateX(Math.PI / 2), plastico); arcoD.position.set(xD, RR, 0); arcoD.rotation.z = Math.PI / 2 + 0.25; arcoD.castShadow = true; C.add(arcoD);
  // la barra (con la luz delantera) y el manillar en T
  tubo(pB, pM, 0.018, alu, 24);
  tubo(pB.clone().addScaledVector(eje, 0.05), pB.clone().addScaledVector(eje, 0.12), 0.021, plastico, 24);                 // collarín
  const luzD = add(new RoundedBoxGeometry(0.03, 0.045, 0.05, 2, 0.008), plastico, pM.x + 0.02, pM.y - 0.17, 0);
  add(new THREE.CircleGeometry(0.016, 20).rotateY(Math.PI / 2), blancoLuz, pM.x + 0.0352, pM.y - 0.17, 0); void luzD;
  const yM = pM.y + 0.02;
  add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.46, 20).rotateX(Math.PI / 2), alu, pM.x, yM, 0);
  add(new RoundedBoxGeometry(0.075, 0.03, 0.085, 3, 0.01), plastico, pM.x - 0.005, yM + 0.01, 0);                          // caja del cuadro
  add(new THREE.PlaneGeometry(0.045, 0.03).rotateX(-Math.PI / 2).rotateZ(0.0), pantalla, pM.x - 0.008, yM + 0.0255, 0);   // pantallita
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.11, 20).rotateX(Math.PI / 2), goma, pM.x, yM, s * 0.18);              // puños
    add(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 20).rotateX(Math.PI / 2), goma, pM.x, yM, s * 0.236);
    add(new RoundedBoxGeometry(0.012, 0.01, 0.1, 2, 0.004), plastico, pM.x + 0.045, yM + 0.004, s * 0.15, 0, s * 0.12, 0);  // maneta / acelerador
    add(new RoundedBoxGeometry(0.03, 0.025, 0.025, 2, 0.006), plastico, pM.x + 0.008, yM + 0.004, s * 0.105);
  }
  add(new THREE.SphereGeometry(0.014, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), cromo, pM.x + 0.005, yM + 0.012, -0.075);  // timbre
  // la pata de cabra (izquierda, −Z): del bajo de la plataforma al suelo
  const pieP = V(0.03, 0.0126 + 0.006, -0.145);
  tubo(V(0.06, 0.08, -0.06), pieP, 0.006, aluClaro);
  add(new THREE.SphereGeometry(0.008, 10, 8), goma, pieP.x, pieP.y - 0.002, pieP.z);
  // la tapa del cargador (derecha, +Z), con bisagra arriba: salta cuando revienta la batería
  const bis = new THREE.Group(); bis.position.set(0.17, 0.122, 0.0755); C.add(bis);
  const tapaC = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.022, 0.005, 2, 0.002), goma); tapaC.position.set(0, -0.011, 0.0025); tapaC.castShadow = true; bis.add(tapaC);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16).rotateX(Math.PI / 2), plastico, 0.17, 0.11, 0.0745);              // la clavija

  // los puntos (en el marco de G: se les aplica la inclinación)
  C.updateMatrix();
  const P = v => v.clone().applyMatrix4(C.matrix), D = v => v.clone().normalize().applyEuler(C.rotation).normalize();
  const puntos = {
    cubierta: P(V(xc, 0.136, 0)), bateria: P(V(xc, 0.105, 0)),
    rejillas: [
      { p: P(V(0.17, 0.11, 0.08)), d: D(V(0.25, 0.3, 1)) },          // la tapa del cargador (derecha)
      { p: P(V(x0 - 0.06, 0.1, 0.0)), d: D(V(-1, 0.25, 0.12)) },     // atrás, bajo el guardabarros
      { p: P(V(-0.08, 0.08, 0.072)), d: D(V(0.1, 0.05, 1)) },        // junta de la tapa de abajo, derecha
      { p: P(V(x1 + 0.05, 0.1, 0.0)), d: D(V(1, 0.35, 0.05)) },      // delante, bajo el cuello
      { p: P(V(-0.12, 0.08, -0.072)), d: D(V(0.05, 0.1, -1)) },      // junta de la tapa de abajo, izquierda
    ],
    manillar: P(V(pM.x, yM, 0)), ruedaDel: P(V(xD, RR, 0)), ruedaTras: P(V(xT, RR, 0)), suelo: V(xc, 0, 0),
  };
  // quemado: el aluminio de la plataforma, la tapa de abajo, la alfombrilla y el guardabarros se ennegrecen
  const quem = [[alu, 0x2f3237, 0.38, 0.75], [tapaBaja, 0x18191b, 0.6, 0], [grip, 0x3a3a3a, 1, 0], [guardaB, 0x151617, 0.45, 0]].map(([m, c0, r0, me]) => ({ m, c0: new THREE.Color(c0), r0, me }));
  const negro = new THREE.Color(0x0a0908), marron = new THREE.Color(0x2a1c12);
  void cuerpo; void tapa; void alf;
  return {
    G, puntos,
    set(t, e = {}) {
      const q = cl(e.quemado ?? 0);
      for (const z of quem) { z.m.color.copy(z.c0).lerp(marron, 0.35 * sm(0, 0.5, q)).lerp(negro, sm(0.25, 1, q)); z.m.roughness = z.r0 + (1 - z.r0) * q; z.m.metalness = z.me * (1 - 0.8 * q); }
      gT.rotation.z = -0.07 * sm(0.5, 1, q);                       // el guardabarros de plástico cede con el calor
      bis.rotation.x = 0; bis.rotation.z = 0; bis.rotation.y = 0;
      const k = cl(e.tapaSaltada ?? 0); bis.rotation.x = -1.9 * k;  // se abre hacia fuera (+Z) girando en su bisagra de arriba
    },
  };
}

// ------------------------------------------------------------------ la batería: 10S4P = 40 celdas 18650 en una capa de
// 20 × 2 (tumbadas, eje a lo largo de Z: 65 mm; dos filas cubren el ancho de la plataforma), con los soportes de plástico,
// las tiras de níquel soldadas, la placa del BMS con cables y conector, y el termorretráctil azul cortado (para verlas).
// Marco: centro del paquete en el origen; largo a lo largo de X (0,37 m), ancho Z (0,135 m), alto Y (≈ 0,02 m).
export function makeBateria(o = {}) {
  const G = new THREE.Group(), n = 40, NC = 20, P = 0.0185, Lc = 0.065, rc = 0.009;
  const pos = [], cel = [];
  const base = new THREE.Color(o.color ?? 0x1e7f8a);
  const tapaM = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.3 });
  const negroP = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.55 });
  const niquel = new THREE.MeshStandardMaterial({ color: 0xbfc3c6, metalness: 0.95, roughness: 0.35 });
  const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); G.add(k); return k; };
  for (let i = 0; i < n; i++) {
    const c = Math.floor(i / 2), r = (c % 2 === 0) ? i % 2 : 1 - (i % 2);       // zigzag: (0,0) (0,1) (1,1) (1,0) (2,0)…
    const x = (c - (NC - 1) / 2) * P, z = (r - 0.5) * (Lc + 0.004), pol = (c % 2) ? 1 : -1;
    const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
    const m = new THREE.MeshStandardMaterial({ color: base.clone(), roughness: 0.35, metalness: 0.05 });
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(rc, rc, Lc - 0.002, 28).rotateX(Math.PI / 2), m); g.add(cuerpo);
    const capM = tapaM.clone();
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0025, 20).rotateX(Math.PI / 2), capM); cap.position.z = pol * (Lc / 2 - 0.0002); g.add(cap);
    const ani = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0009, 6, 24), m); ani.position.z = pol * (Lc / 2 - 0.0012); g.add(ani);
    const neg = new THREE.Mesh(new THREE.CircleGeometry(rc - 0.0008, 24), tapaM); neg.position.z = -pol * (Lc / 2 - 0.0009); if (pol > 0) neg.rotation.y = Math.PI; g.add(neg);
    pos.push(V(x, 0, z)); cel.push({ g, m, cuerpo, cap, capM, pol });
  }
  // soportes de plástico (los dos extremos de cada fila) y tiras de níquel por encima de los polos
  for (const r of [0, 1]) for (const s of [-1, 1]) {
    const z = (r - 0.5) * (Lc + 0.004) + s * (Lc / 2 - 0.006);
    add(new THREE.BoxGeometry(NC * P + 0.008, 0.021, 0.012), negroP, 0, 0, z);
    for (let c = 0; c < NC; c += 2) { const t2 = add(new THREE.BoxGeometry(2 * P - 0.003, 0.0006, 0.009), niquel, (c + 0.5 - (NC - 1) / 2) * P, 0.0108, z); void t2;
      for (const dx of [-0.006, 0.006]) add(new THREE.CircleGeometry(0.0011, 8).rotateX(-Math.PI / 2), negroP, (c + 0.5 - (NC - 1) / 2) * P + dx, 0.0112, z); }
  }
  // la placa del BMS al final (+X), con chips, componentes, cables rojo y negro y el conector
  const xb = (NC / 2) * P + 0.03;
  add(new THREE.BoxGeometry(0.045, 0.0016, 0.11), new THREE.MeshStandardMaterial({ color: 0x1d5c2c, roughness: 0.5 }), xb, 0.002, 0);
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.006 + (i % 3) * 0.003, 0.0018, 0.005 + (i % 2) * 0.004), i % 4 ? negroP : niquel, xb - 0.013 + (i % 3) * 0.013, 0.0035, -0.04 + Math.floor(i / 3) * 0.035);
  const cable = (pts, col) => { const k = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0022, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); G.add(k); };
  cable([V(xb, 0.004, 0.03), V(xb + 0.02, 0.008, 0.035), V(xb + 0.04, 0.006, 0.02), V(xb + 0.055, 0.004, 0.012)], 0xb3201c);
  cable([V(xb, 0.004, -0.03), V(xb + 0.02, 0.008, -0.03), V(xb + 0.04, 0.006, -0.01), V(xb + 0.055, 0.004, -0.004)], 0x141414);
  add(new THREE.BoxGeometry(0.016, 0.01, 0.024), new THREE.MeshStandardMaterial({ color: 0xd9b23a, roughness: 0.45 }), xb + 0.064, 0.004, 0.004);
  // el termorretráctil azul, cortado: solo queda en el último tramo (+X, junto al BMS); la cadena empieza al otro lado, a la vista
  const pvc = new THREE.MeshPhysicalMaterial({ color: 0x1f4fb4, roughness: 0.32, clearcoat: 0.6, side: THREE.DoubleSide });
  const xw1 = (NC / 2) * P + 0.004, xw0 = xw1 - 0.112, zw = Lc + 0.004 + 0.01;
  add(new THREE.BoxGeometry(xw1 - xw0, 0.0008, 2 * zw / 2 + 0.07), pvc, (xw0 + xw1) / 2, 0.0115, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(xw1 - xw0, 0.024, 0.0008), pvc, (xw0 + xw1) / 2, 0, s * (zw / 2 + 0.035 + 0.001));
  add(new THREE.BoxGeometry(0.0008, 0.024, zw + 0.07), pvc, xw1, 0, 0);
  // fondo: la bandeja de la plataforma (aluminio oscuro)
  add(new THREE.BoxGeometry(NC * P + 0.12, 0.002, Lc * 2 + 0.05), new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.7, roughness: 0.45 }), 0.02, -0.0105, 0);
  const tib = new THREE.Color(0.95, 0.45, 0.18), quem = new THREE.Color(0x120c08);
  return {
    G, n, celda: i => pos[i].clone(),
    set(t, calor) {
      for (let i = 0; i < n; i++) {
        const k = cl(calor ? calor[i] || 0 : 0), c = cel[i];
        c.m.color.copy(base).lerp(tib, 0.45 * sm(0.12, 0.5, k) * (1 - sm(0.75, 1, k))).lerp(quem, sm(0.6, 1, k));
        const gl = 3.2 * sm(0.4, 0.8, k) * (1 - 0.4 * sm(0.95, 1, k));
        c.m.emissive.setRGB(1.0 * gl, 0.28 * gl, 0.05 * gl);
        c.m.roughness = 0.35 + 0.6 * sm(0.6, 1, k);
        const hot = sm(0.9, 1, k) * (0.85 + 0.15 * Math.sin(t * 37 + i * 1.7) * Math.sin(t * 23 + i));
        c.capM.emissive.setRGB(6 * hot, 4.2 * hot, 1.6 * hot);
        const sw = 1 + 0.07 * sm(0.85, 1, k); c.cuerpo.scale.set(sw, sw, 1);
        c.cap.position.z = c.pol * (Lc / 2 - 0.0002 + 0.006 * sm(0.92, 1, k)); c.cap.rotation.x = 0.6 * sm(0.92, 1, k);   // el tapón de la válvula sale
      }
    },
  };
}
