// RACOR BARCELONA de 45 mm («¿Qué punta va con cuál?», Bomberados). Simétrico: no hay macho ni hembra; cada pieza lleva
// TRES garras a 120° y, entre ellas, tres rampas (uñas). Al enfrentar dos racores iguales y girar, las garras de cada uno se
// meten detrás de las rampas del otro y tiran de las caras (las juntas de goma) una contra otra.
//
// Marco del racor: eje +Z = hacia donde mira la cara (z = 0, la junta), el cuerpo y la espiga (donde se ata la manguera)
// hacia −Z. Garras centradas en 0°, 120° y 240° (ángulo medido desde +X hacia +Y); rampas en 60°, 180° y 300°.
// Para acoplar B a A: B = A girado 180° alrededor de Y (cara contra cara, en z = 0) y luego girado sobre su eje −β:
// con β = 0 están enganchados (las garras de B, sobre las rampas de A); con β = 30° las garras de B pasan entre las de A
// (es la posición para meterlas). Holguras (m): garra (r ≥ 0,0433) sobre rampa (r ≤ 0,042); uña de la garra
// (z 0,0165–0,021, r ≥ 0,039) detrás de la rampa (z 0,008–0,0155 del otro) y sobre su cuerpo (r 0,036).
import * as THREE from 'three';

const TAU = Math.PI * 2;
export const RAC = { rCuerpo: 0.036, rRampa: 0.042, rGarraIn: 0.0433, rGarraOut: 0.049, rUna: 0.039, zUna0: 0.0165, zUna1: 0.021,
  zRampa0: -0.0155, zRampa1: -0.008, anchoGarra: 10, anchoRampa: 15, giro: 30, largo: 0.11, rEspiga: 0.0268 };

// superficie de revolución alrededor de Z con aristas vivas entre tramos del perfil (cada tramo, su normal) y suave al girar.
// perfil: [[r, z], ...] recorrido de modo que el sólido queda a la izquierda (normal = (dz, −dr)).
export function torno(perfil, seg = 72) {
  const pos = [], nor = [], uv = [], idx = [];
  let acum = 0;
  for (let i = 0; i + 1 < perfil.length; i++) {
    const [r0, z0] = perfil[i], [r1, z1] = perfil[i + 1], dr = r1 - r0, dz = z1 - z0, L = Math.hypot(dr, dz);
    if (L < 1e-9) continue;
    const nr = dz / L, nz = -dr / L, b = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a);
      pos.push(r0 * c, r0 * s, z0, r1 * c, r1 * s, z1);
      nor.push(nr * c, nr * s, nz, nr * c, nr * s, nz);
      uv.push(j / seg * 4, acum * 30, j / seg * 4, (acum + L) * 30);
    }
    for (let j = 0; j < seg; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    acum += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// sólido en forma de sector de corona: radios r0..r1, ángulos a0..a1 (rad), alturas z0..z1; cantos con un chaflán pequeño
export function sector(r0, r1, a0, a1, z0, z1, seg = 10, ch = 0.0007) {
  const pos = [], nor = [], idx = [];
  const quad = (P, N) => { const b = pos.length / 3; for (let k = 0; k < 4; k++) { pos.push(...P[k]); nor.push(...N[k]); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const pt = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
  for (let j = 0; j < seg; j++) {
    const aa = a0 + (a1 - a0) * j / seg, ab = a0 + (a1 - a0) * (j + 1) / seg;
    const na = [Math.cos(aa), Math.sin(aa), 0], nb = [Math.cos(ab), Math.sin(ab), 0], ia = na.map(x => -x), ib = nb.map(x => -x);
    quad([pt(r1, aa, z0 + ch), pt(r1, ab, z0 + ch), pt(r1, ab, z1 - ch), pt(r1, aa, z1 - ch)], [na, nb, nb, na]);              // fuera
    quad([pt(r0, ab, z0 + ch), pt(r0, aa, z0 + ch), pt(r0, aa, z1 - ch), pt(r0, ab, z1 - ch)], [ib, ia, ia, ib]);              // dentro
    quad([pt(r0 + ch, aa, z1), pt(r1 - ch, aa, z1), pt(r1 - ch, ab, z1), pt(r0 + ch, ab, z1)], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]]);   // delante
    quad([pt(r1 - ch, aa, z0), pt(r0 + ch, aa, z0), pt(r0 + ch, ab, z0), pt(r1 - ch, ab, z0)], [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]]); // detrás
    // chaflanes de los cuatro cantos largos
    const m = (u, v) => { const l = Math.hypot(...u.map((x, i) => x + v[i])); return u.map((x, i) => (x + v[i]) / l); };
    quad([pt(r1, aa, z1 - ch), pt(r1, ab, z1 - ch), pt(r1 - ch, ab, z1), pt(r1 - ch, aa, z1)], [m(na, [0, 0, 1]), m(nb, [0, 0, 1]), m(nb, [0, 0, 1]), m(na, [0, 0, 1])]);
    quad([pt(r1 - ch, aa, z0), pt(r1 - ch, ab, z0), pt(r1, ab, z0 + ch), pt(r1, aa, z0 + ch)], [m(na, [0, 0, -1]), m(nb, [0, 0, -1]), m(nb, [0, 0, -1]), m(na, [0, 0, -1])]);
    quad([pt(r0 + ch, aa, z1), pt(r0 + ch, ab, z1), pt(r0, ab, z1 - ch), pt(r0, aa, z1 - ch)], [m(ia, [0, 0, 1]), m(ib, [0, 0, 1]), m(ib, [0, 0, 1]), m(ia, [0, 0, 1])]);
    quad([pt(r0, aa, z0 + ch), pt(r0, ab, z0 + ch), pt(r0 + ch, ab, z0), pt(r0 + ch, aa, z0)], [m(ia, [0, 0, -1]), m(ib, [0, 0, -1]), m(ib, [0, 0, -1]), m(ia, [0, 0, -1])]);
  }
  // tapas de los lados (planas)
  for (const [a, s] of [[a0, -1], [a1, 1]]) {
    const n = [-Math.sin(a) * s, Math.cos(a) * s, 0], P = [pt(r0, a, z0), pt(r1, a, z0), pt(r1, a, z1), pt(r0, a, z1)];
    quad(s > 0 ? [P[1], P[0], P[3], P[2]] : P, [n, n, n, n]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}

// textura de mecanizado (rayado fino en círculos) para el aluminio
let _tx = null;
function texAlu() {
  if (_tx) return _tx;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  let sd = 91; const rn = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };   // sin Math.random: igual en todas las máquinas
  x.fillStyle = '#b9bcc0'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const y = rn() * 256, a = 0.04 + rn() * 0.08; x.fillStyle = rn() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,64,70,${a})`; x.fillRect(0, y, 256, 0.6 + rn()); }
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(90,94,100,${0.05 + rn() * 0.1})`; x.beginPath(); x.arc(rn() * 256, rn() * 256, 1 + rn() * 5, 0, 7); x.fill(); }
  _tx = new THREE.CanvasTexture(c); _tx.colorSpace = THREE.SRGBColorSpace; _tx.wrapS = _tx.wrapT = THREE.RepeatWrapping; _tx.anisotropy = 8;
  return _tx;
}

// un racor (sin manguera). o.brillo: material de las garras propio (para iluminarlas); o.escala.
export function makeRacor(o = {}) {
  const G = new THREE.Group(); G.name = o.nombre || 'racor';
  const alu = o.alu || new THREE.MeshStandardMaterial({ color: 0xd2d5d9, map: texAlu(), metalness: 0.88, roughness: 0.3 });
  const garraM = o.brillo ? alu.clone() : alu;
  if (o.brillo) { garraM.emissive = new THREE.Color(0xffb020); garraM.emissiveIntensity = 0; }
  const goma = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.62 });
  const add = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; G.add(k); return k; };
  // cuerpo: espiga con dientes (donde entra la manguera), collar, cuerpo con una ranura, cara con la junta y el paso
  const P = [[0.0205, -0.110], [0.0245, -0.110], [0.0245, -0.104]];
  for (let k = 0; k < 4; k++) { const z = -0.100 + k * 0.011; P.push([0.0268, z], [0.0245, z + 0.0068]); }
  P.push([0.0245, -0.051], [0.0300, -0.0485], [0.0332, -0.0465], [0.0352, -0.0425], [0.0360, -0.0405], [0.0360, -0.0300], [0.0352, -0.0292], [0.0352, -0.0258],
    [0.0360, -0.0250], [0.0360, -0.0016], [0.0350, 0.0], [0.0323, 0.0], [0.0323, -0.0030], [0.0239, -0.0030], [0.0239, 0.0], [0.0216, 0.0], [0.0205, -0.0012], [0.0205, -0.110]);
  add(torno(P, 80), alu);
  // junta de goma (en la ranura de la cara; queda 0,4 mm por debajo de la cara)
  add(torno([[0.0242, -0.0029], [0.0320, -0.0029], [0.0320, -0.0012], [0.0312, -0.0004], [0.0250, -0.0004], [0.0242, -0.0012], [0.0242, -0.0029]], 72), goma);
  // garras (raíz, brazo y uña) y rampas
  const d2r = Math.PI / 180, wg = RAC.anchoGarra * d2r, wr = RAC.anchoRampa * d2r;
  const garras = [];
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3;
    const gg = new THREE.Group(); gg.name = 'garra' + i; G.add(gg);
    for (const geo of [sector(0.0355, RAC.rGarraOut, a - wg * 1.1, a + wg * 1.1, -0.012, -0.004), sector(RAC.rGarraIn, RAC.rGarraOut, a - wg, a + wg, -0.0042, RAC.zUna0 + 0.0002),
      sector(RAC.rUna, RAC.rGarraOut, a - wg, a + wg, RAC.zUna0, RAC.zUna1)]) { const k = new THREE.Mesh(geo, garraM); k.castShadow = k.receiveShadow = true; gg.add(k); }
    garras.push(gg);
    const b = a + TAU / 6;
    add(sector(0.0355, RAC.rRampa, b - wr, b + wr, RAC.zRampa0, RAC.zRampa1), alu);
  }
  G.userData = { garras, garraM, alu };
  if (o.escala) G.scale.setScalar(o.escala);
  return G;
}

// el atado de la manguera a la espiga (dos vueltas de alambre) en el marco del racor
export function makeAtado(mat) {
  const G = new THREE.Group();
  const m = mat || new THREE.MeshStandardMaterial({ color: 0x9a9da1, metalness: 0.85, roughness: 0.35 });
  for (const z of [-0.064, -0.088]) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.0300, 0.0014, 8, 48), m); k.position.z = z; k.castShadow = true; G.add(k); }
  return G;
}
