// «El niño del molino»: LA MÁQUINA. Una bici rota y oxidada (cuadro sin rueda delantera, rueda de atrás, cadena, bielas y pedales),
// el buje del ventilador de tractor con cuatro aspas de tubo de plástico cortado a lo largo y una dinamo de botella apoyada en el
// neumático (con su interior: el imán que gira dentro de la bobina de cobre). Como en las fotos del molino de 2002: las aspas van en el
// eje de los pedales; la cadena mueve la rueda y la rueda, la dinamo.
// Sistema de la bici: el eje de los pedales en el origen, la bici en el plano XY (delante = +X, arriba = +Y) y +Z = el lado de la
// cadena, que es el que mira al viento (las aspas van delante de todo).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, rnd } = U;

export const D = {
  eje: V(-0.42, 0.035, 0),          // eje de la rueda de atrás
  rNeum: 0.312, gNeum: 0.022,       // neumático: radio al centro del tubo, radio del tubo (26")
  rLlanta: 0.29,
  zCad: 0.046,                      // plano de la cadena (plato y piñón)
  rPlato: 0.092, nPlato: 44, rPinon: 0.036, nPinon: 18,
  biela: 0.17, zBiela: 0.068,
  zBuje: 0.19,                      // buje de las aspas
  rAspa0: 0.10, rAspa1: 0.95, rTubo: 0.055,
  angDinamo: THREE.MathUtils.degToRad(118),   // dónde toca la dinamo el neumático (ángulo en la rueda)
};
D.rel = D.nPlato / D.nPinon;        // vueltas de la rueda por cada vuelta de los pedales

// ------------------------------------------------------------------ materiales
// óxido: la textura de Poly Haven (pintura blanca con óxido) → pintura del color que se pida donde no hay óxido
export function oxido(pintura = 0x15171a, rep = [1, 1], o = {}) {
  const m = R.pbr('rusty_metal_02', { rep, metal: 0.55, rough: 1, normal: o.normal ?? 0.8 });
  const P = new THREE.Color(pintura);
  m.onBeforeCompile = s => {
    s.uniforms.uPint = { value: P }; s.uniforms.uOx = { value: o.oxido ?? 1 };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPint; uniform float uOx; float gOx;')
      .replace('#include <map_fragment>', `
        vec4 tx = texture2D( map, vMapUv );
        float sat = max(tx.r, max(tx.g, tx.b)) - min(tx.r, min(tx.g, tx.b));
        gOx = smoothstep(0.12, 0.32, sat) * uOx;
        vec3 pint = uPint * (0.55 + 0.45 * tx.g);
        diffuseColor.rgb *= mix(pint, tx.rgb * vec3(0.55, 0.36, 0.25), gOx);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.42, 0.95, max(gOx, 0.25 * texture2D(roughnessMap, vRoughnessMapUv).g));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(0.15, 0.35, gOx);');
  };
  m.customProgramCacheKey = () => 'oxido' + (o.oxido ?? 1);
  return m;
}
export const MAT = {};
function mats() {
  if (MAT.cuadro) return MAT;
  MAT.cuadro = oxido(0x14171c, [3, 3]);
  MAT.buje = oxido(0x1d2321, [1.5, 1.5], { oxido: 0.7 });
  MAT.llanta = oxido(0x8d9094, [4, 1]);
  MAT.cromo = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.34 });
  MAT.acero = new THREE.MeshStandardMaterial({ color: 0x55575a, metalness: 1, roughness: 0.5 });
  MAT.cadena = new THREE.MeshStandardMaterial({ color: 0x3b2f27, metalness: 0.85, roughness: 0.62 });
  MAT.goma = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.93, metalness: 0 });
  MAT.pedal = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.85 });
  // tubo de PVC gris azulado, sucio y mate (las aspas)
  MAT.pvc = new THREE.MeshStandardMaterial({ color: 0x8e979b, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  MAT.pvc.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPo;
      float hsh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(hsh(i), hsh(i+vec3(1,0,0)), f.x), mix(hsh(i+vec3(0,1,0)), hsh(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(hsh(i+vec3(0,0,1)), hsh(i+vec3(1,0,1)), f.x), mix(hsh(i+vec3(0,1,1)), hsh(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float su = vn(vPo * 9.0) * 0.6 + vn(vPo * 31.0) * 0.4;
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.47, 0.38), smoothstep(0.45, 0.8, su) * 0.8);`);
  };
  MAT.cobre = new THREE.MeshStandardMaterial({ color: 0xd9783f, metalness: 1, roughness: 0.3 });
  MAT.imanN = new THREE.MeshStandardMaterial({ color: 0xc7342b, metalness: 0.3, roughness: 0.45 });
  MAT.imanS = new THREE.MeshStandardMaterial({ color: 0x2f5fb8, metalness: 0.3, roughness: 0.45 });
  MAT.carcasa = new THREE.MeshStandardMaterial({ color: 0xa8abb0, metalness: 1, roughness: 0.38, transparent: true, opacity: 1, side: THREE.DoubleSide });
  MAT.cable = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.55 });
  return MAT;
}

// ------------------------------------------------------------------ geometrías
const tuboEntre = (a, b, r, mat, seg = 12) => {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1), mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  m.castShadow = m.receiveShadow = true; return m;
};
// rueda dentada (plato o piñón) en el plano XY, centrada, de grueso g
function engranaje(r, n, g, agujero = 0) {
  const s = new THREE.Shape(), pts = [], dt = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) {
    const a = i * dt;
    for (const [k, rr] of [[0.0, r - 0.0045], [0.18, r - 0.0045], [0.32, r + 0.0035], [0.5, r + 0.0042], [0.68, r + 0.0035], [0.82, r - 0.0045]])
      pts.push([Math.cos(a + k * dt) * rr, Math.sin(a + k * dt) * rr]);
  }
  s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
  if (agujero > 0) { const h = new THREE.Path(); h.absarc(0, 0, agujero, 0, Math.PI * 2, true); s.holes.push(h); }
  const g2 = new THREE.ExtrudeGeometry(s, { depth: g, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 4 });
  g2.translate(0, 0, -g / 2); return g2;
}
// aspa: medio tubo de PVC (cortado a lo largo) de rAspa0 a rAspa1 a lo largo de +Y, con grueso; la cara cóncava mira a +Z
function aspaGeo() {
  const nU = 14, nV = 24, rp = D.rTubo, e = 0.0045, P = [], I = [], uv = [];
  const ancho = v => lerp(1.0, 0.78, v), giro = v => lerp(0.0, 0.32, v);   // se estrecha y se tuerce hacia la punta
  const punto = (u, v, capa) => {      // u ∈ [-1, 1] a lo ancho, v ∈ [0, 1] a lo largo, capa 0 = fuera, 1 = dentro
    const phi = u * Math.PI / 2 * 0.92 * ancho(v), r = rp - capa * e, y = lerp(D.rAspa0, D.rAspa1, v);
    let x = Math.sin(phi) * r, z = -Math.cos(phi) * r + rp;      // concavidad hacia +Z
    const g = giro(v), c = Math.cos(g), s = Math.sin(g); [x, z] = [x * c - z * s, x * s + z * c];
    return [x, y, z];
  };
  const idx = (capa, i, j) => capa * (nU + 1) * (nV + 1) + j * (nU + 1) + i;
  for (let capa = 0; capa < 2; capa++) for (let j = 0; j <= nV; j++) for (let i = 0; i <= nU; i++) {
    P.push(...punto(-1 + 2 * i / nU, j / nV, capa)); uv.push(i / nU, j / nV);
  }
  for (let capa = 0; capa < 2; capa++) for (let j = 0; j < nV; j++) for (let i = 0; i < nU; i++) {
    const a = idx(capa, i, j), b = idx(capa, i + 1, j), c = idx(capa, i, j + 1), d = idx(capa, i + 1, j + 1);
    if (capa === 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c);
  }
  // cantos (los cuatro bordes entre las dos capas)
  const borde = (pares) => { for (let k = 0; k < pares.length - 1; k++) { const [a0, a1] = pares[k], [b0, b1] = pares[k + 1]; I.push(idx(0, ...a0), idx(1, ...a1), idx(0, ...b0), idx(0, ...b0), idx(1, ...a1), idx(1, ...b1)); } };
  const L = []; for (let j = 0; j <= nV; j++) L.push([[0, j], [0, j]]); borde(L);
  const Rr = []; for (let j = nV; j >= 0; j--) Rr.push([[nU, j], [nU, j]]); borde(Rr);
  const B = []; for (let i = nU; i >= 0; i--) B.push([[i, 0], [i, 0]]); borde(B);
  const T = []; for (let i = 0; i <= nU; i++) T.push([[i, nV], [i, nV]]); borde(T);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
// camino de la cadena: tangentes exteriores entre el plato (C1, R1) y el piñón (C2, R2), en el sentido de la marcha (el de las agujas
// del reloj visto desde +Z: arriba hacia delante). Devuelve { L, en(s) → { p, t } } (s en metros a lo largo de la cadena)
function caminoCadena(C1, R1, C2, R2) {
  const d = C2.clone().sub(C1), dist = d.length(), base = Math.atan2(d.y, d.x), b = Math.acos((R1 - R2) / dist);
  // puntos de tangencia de arriba (ángulo base + b) y de abajo (base − b) en cada círculo
  const a1 = base + b, a2 = base - b, aT = Math.sin(a1) > Math.sin(a2) ? a1 : a2, aB = aT === a1 ? a2 : a1;   // arriba / abajo
  const P1T = V(C1.x + R1 * Math.cos(aT), C1.y + R1 * Math.sin(aT), 0), P2T = V(C2.x + R2 * Math.cos(aT), C2.y + R2 * Math.sin(aT), 0);
  const P1B = V(C1.x + R1 * Math.cos(aB), C1.y + R1 * Math.sin(aB), 0), P2B = V(C2.x + R2 * Math.cos(aB), C2.y + R2 * Math.sin(aB), 0);
  // tramos: recta de arriba (del piñón al plato: va hacia delante), arco del plato (de aT a aB, en sentido horario: por delante),
  // recta de abajo (del plato al piñón), arco del piñón (de aB a aT + 2π… en horario: por detrás)
  const arc1 = ((aT - aB) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);        // horario de aT a aB por delante
  const arc2 = 2 * Math.PI - arc1;
  const Ls = [P1T.distanceTo(P2T), R1 * arc1, P1B.distanceTo(P2B), R2 * arc2], L = Ls.reduce((a, x) => a + x, 0);
  const en = s => {
    s = ((s % L) + L) % L;
    if (s < Ls[0]) { const k = s / Ls[0]; return { p: P2T.clone().lerp(P1T, k), t: P1T.clone().sub(P2T).normalize() }; }
    s -= Ls[0];
    if (s < Ls[1]) { const a = aT - s / R1; return { p: V(C1.x + R1 * Math.cos(a), C1.y + R1 * Math.sin(a), 0), t: V(Math.sin(a), -Math.cos(a), 0) }; }
    s -= Ls[1];
    if (s < Ls[2]) { const k = s / Ls[2]; return { p: P1B.clone().lerp(P2B, k), t: P2B.clone().sub(P1B).normalize() }; }
    s -= Ls[2];
    const a = aB - s / R2; return { p: V(C2.x + R2 * Math.cos(a), C2.y + R2 * Math.sin(a), 0), t: V(Math.sin(a), -Math.cos(a), 0) };
  };
  return { L, en };
}

// ------------------------------------------------------------------ la máquina
export function buildMolino(S) {
  const M = mats(), G = new THREE.Group(); G.name = 'molino';
  const add = (o, p = G) => { o.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); p.add(o); return o; };
  // --- cuadro (tubos dobles en las vainas), sin rueda delantera ni manillar: está rota
  const BB = V(0, 0, 0), ST = V(-0.152, 0.497, 0), HT = V(0.392, 0.525, 0), HB = V(0.437, 0.395, 0), EJ = D.eje;
  const cuadro = new THREE.Group(); G.add(cuadro);
  add(tuboEntre(BB, ST.clone().multiplyScalar(1.1), 0.0143, M.cuadro), cuadro);            // tubo del sillín (+ tija cortada)
  add(tuboEntre(ST.clone().lerp(BB, 0.04), HT, 0.0127, M.cuadro), cuadro);                  // tubo de arriba
  add(tuboEntre(BB, HB, 0.0152, M.cuadro), cuadro);                                          // tubo de abajo
  add(tuboEntre(HB.clone().addScaledVector(HT.clone().sub(HB), -0.12), HT.clone().addScaledVector(HT.clone().sub(HB), 0.18), 0.018, M.cuadro), cuadro);   // pipa
  for (const s of [1, -1]) {
    add(tuboEntre(V(-0.02, 0.0, 0.022 * s), V(EJ.x + 0.012, EJ.y, 0.062 * s), 0.0085, M.cuadro), cuadro);               // vainas
    add(tuboEntre(ST.clone().lerp(BB, 0.08).setZ(0.018 * s), V(EJ.x + 0.01, EJ.y + 0.012, 0.064 * s), 0.0075, M.cuadro), cuadro);   // tirantes
    // horquilla sin rueda, un poco torcida (golpe)
    const fA = HB.clone().setZ(0.03 * s), fB = V(HB.x + 0.105, 0.03, 0.05 * s + 0.012);
    add(new THREE.Mesh(U.tubo([[fA.x, fA.y, fA.z], [HB.x + 0.06, 0.24, 0.045 * s], [fB.x, fB.y, fB.z]], 0.0105, 16, 10), M.cuadro), cuadro);
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.07, 18).rotateX(Math.PI / 2), M.cuadro), cuadro);        // caja del pedalier
  add(tuboEntre(V(HT.x - 0.012, HT.y + 0.05, 0), V(HT.x + 0.02, HT.y + 0.09, 0), 0.011, M.cromo), cuadro);              // potencia sin manillar
  // --- rueda de atrás (gira alrededor de su eje Z): llanta, 36 radios cruzados, buje, neumático gastado
  const rueda = new THREE.Group(); rueda.position.copy(EJ); G.add(rueda);
  const perfilLlanta = [[D.rLlanta - 0.012, -0.011], [D.rLlanta, -0.012], [D.rLlanta + 0.008, -0.01], [D.rLlanta + 0.008, 0.01], [D.rLlanta, 0.012], [D.rLlanta - 0.012, 0.011], [D.rLlanta - 0.016, 0], [D.rLlanta - 0.012, -0.011]];
  add(new THREE.Mesh(U.torno(perfilLlanta, 96), M.llanta), rueda);
  const tor = new THREE.TorusGeometry(D.rNeum, D.gNeum, 18, 120);
  { // dibujo del neumático (tacos) y desgaste: desplazamiento suave de los vértices
    const p = tor.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), rr = Math.hypot(x, y), out = rr - D.rNeum;
      if (out > D.gNeum * 0.55) { const k = 1 + 0.08 * Math.max(0, Math.sin(a * 180)) * (1 - 0.6 * rnd(Math.floor(a * 30))); p.setXYZ(i, x * (D.rNeum + out * k) / rr, y * (D.rNeum + out * k) / rr, z); }
    }
    tor.computeVertexNormals();
  }
  add(new THREE.Mesh(tor, M.goma), rueda);
  add(new THREE.Mesh(U.torno([[0.0, -0.05], [0.016, -0.05], [0.016, -0.035], [0.024, -0.033], [0.024, -0.027], [0.011, -0.025], [0.011, 0.025], [0.024, 0.027], [0.024, 0.033], [0.016, 0.035], [0.016, 0.05], [0.0, 0.05]], 32), M.cromo), rueda);
  { const radios = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0011, 0.0011, 1, 5), M.acero, 36), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V();
    for (let i = 0; i < 36; i++) {
      const lado = i % 2 ? 1 : -1, a = i / 36 * Math.PI * 2, cruz = (i % 4 < 2 ? 1 : -1) * 0.38;
      const h = V(Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.03 * lado), r = V(Math.cos(a + cruz) * (D.rLlanta - 0.012), Math.sin(a + cruz) * (D.rLlanta - 0.012), 0.004 * lado);
      const d = r.clone().sub(h); q.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); sc.set(1, d.length(), 1);
      m.compose(h.clone().addScaledVector(d, 0.5), q, sc); radios.setMatrixAt(i, m);
    }
    radios.castShadow = true; rueda.add(radios); }
  const pinon = add(new THREE.Mesh(engranaje(D.rPinon, D.nPinon, 0.003, 0.012), M.acero), rueda); pinon.position.z = D.zCad;
  // --- plato y bielas (giran con las aspas alrededor del eje Z del pedalier)
  const bielas = new THREE.Group(); G.add(bielas);
  const plato = add(new THREE.Mesh(engranaje(D.rPlato, D.nPlato, 0.0035, 0.06), M.acero), bielas); plato.position.z = D.zCad;
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; add(tuboEntre(V(0, 0, D.zCad + 0.004), V(Math.cos(a) * 0.066, Math.sin(a) * 0.066, D.zCad + 0.003), 0.006, M.acero), bielas); }
  const pedales = [];
  for (const s of [1, -1]) {
    const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.024, D.biela + 0.03, 0.011), M.cromo);
    brazo.position.set(0, (D.biela / 2) * s, D.zBiela * s); add(brazo, bielas);
    const eje = add(tuboEntre(V(0, D.biela * s, D.zBiela * s), V(0, D.biela * s, (D.zBiela + 0.07) * s), 0.006, M.acero), bielas);
    const pedal = new THREE.Group(); pedal.position.set(0, D.biela * s, (D.zBiela + 0.075) * s); bielas.add(pedal);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.085), M.pedal), pedal);
    for (const dx of [-0.05, 0.05]) add(new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.03, 0.09), M.acero), pedal).position.x = dx;
    pedales.push(pedal);
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 12).rotateX(Math.PI / 2), M.acero), bielas).position.z = 0.1;   // eje alargado hasta el buje
  // --- buje del ventilador de tractor (4 brazos) y las 4 aspas atornilladas
  const rotor = new THREE.Group(); rotor.position.z = D.zBuje; bielas.add(rotor);
  add(new THREE.Mesh(U.torno([[0.0, -0.012], [0.105, -0.012], [0.112, -0.006], [0.112, 0.004], [0.06, 0.012], [0.03, 0.02], [0.0, 0.022]], 40), M.buje), rotor);
  const aspa = aspaGeo();
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.25, brazoG = new THREE.Group(); brazoG.rotation.z = a; rotor.add(brazoG);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.006), M.buje), brazoG).position.set(0, 0.17, 0.006);
    const asp = add(new THREE.Mesh(aspa, M.pvc), brazoG); asp.position.z = 0.012; asp.rotation.y = -0.38;   // ángulo de ataque
    for (const y of [0.13, 0.24]) for (const x of [-0.012, 0.012]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 8).rotateX(Math.PI / 2), M.acero), brazoG).position.set(x, y, 0.014);
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 6).rotateX(Math.PI / 2), M.acero), rotor).position.z = 0.03;  // tuerca
  // --- cadena (eslabones que corren por el camino)
  const cam = caminoCadena(V(0, 0, 0), D.rPlato + 0.001, D.eje, D.rPinon + 0.001), paso = 0.0127, nE = Math.round(cam.L / paso);
  const eslabon = new THREE.BoxGeometry(paso * 1.05, 0.0075, 0.0072);
  const cadena = new THREE.InstancedMesh(eslabon, M.cadena, nE); cadena.castShadow = true; cadena.receiveShadow = true; G.add(cadena);
  const rodillo = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.0082, 10).rotateX(Math.PI / 2), M.acero, nE); G.add(rodillo);
  // --- dinamo de botella apoyada en el flanco del neumático (lado izquierdo, −Z): cuerpo, rodillo, y su interior
  const dinamo = new THREE.Group(); G.add(dinamo);
  const ua = V(Math.cos(D.angDinamo), Math.sin(D.angDinamo), 0), contacto = D.eje.clone().addScaledVector(ua, D.rNeum - 0.004).setZ(-D.gNeum - 0.012);
  dinamo.position.copy(contacto); dinamo.quaternion.setFromUnitVectors(V(0, 1, 0), ua);       // su eje = +Y local, hacia fuera de la rueda
  const rodDin = new THREE.Group(); dinamo.add(rodDin);       // lo que gira dentro (rodillo, eje, imán)
  add(new THREE.Mesh(U.torno([[0.0, -0.004], [0.0105, -0.004], [0.0112, 0.0], [0.0112, 0.012], [0.0105, 0.016], [0.004, 0.018], [0.0, 0.018]], 24), M.acero).rotateX(-Math.PI / 2), rodDin);
  { const st = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0016, 0.013, 0.0016), M.acero, 20), m4 = new THREE.Matrix4();
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; m4.makeTranslation(Math.cos(a) * 0.0113, 0.007, Math.sin(a) * 0.0113); st.setMatrixAt(i, m4); }
    rodDin.add(st); }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.09, 10), M.acero), rodDin).position.y = 0.055;
  const iman = new THREE.Group(); iman.position.y = 0.062; rodDin.add(iman);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.034, 32, 1, false, 0, Math.PI), M.imanN), iman);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.034, 32, 1, false, Math.PI, Math.PI), M.imanS), iman);
  const bobina = new THREE.Group(); bobina.position.y = 0.062; dinamo.add(bobina);
  { // bobina: muchas vueltas de hilo de cobre (anillos finos apilados) sobre un carrete
    // en dos mitades: la de atrás (+Z local, lejos de la cámara de «dentro») siempre; la de delante se desvanece al abrir la carcasa
    // y deja ver el imán girando dentro, rodeado del cobre
    const mitad = (sg, mat) => {
      const im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0145, 0.0011, 6, 22, Math.PI).rotateX(sg * Math.PI / 2), mat, 3 * 15), m4 = new THREE.Matrix4();
      let k = 0; for (let c = 0; c < 3; c++) for (let i = 0; i < 15; i++) { const sc = 1 + c * 0.16; m4.makeScale(sc, 1, sc).setPosition(0, -0.016 + i * 0.00225, 0); im.setMatrixAt(k++, m4); }
      bobina.add(im); return im;
    };
    M.cobreN = M.cobreN || Object.assign(M.cobre.clone(), { transparent: true });
    const anillos = mitad(1, M.cobre), anillosN = mitad(-1, M.cobreN);
    bobina.userData.anillos = anillos; bobina.userData.anillosN = anillosN; }
  const carcasa = new THREE.Group(); dinamo.add(carcasa);
  const perfilC = [[0.012, 0.018], [0.016, 0.022], [0.021, 0.03], [0.021, 0.096], [0.0185, 0.104], [0.006, 0.107], [0.0, 0.107]];
  // dos medias carcasas: la que mira a la cámara se abre en el plano de «dentro»
  const mediaA = add(new THREE.Mesh(U.torno(perfilC, 40, { a0: 0, a1: Math.PI }).rotateX(-Math.PI / 2), M.carcasa), carcasa);
  const mediaB = add(new THREE.Mesh(U.torno(perfilC, 40, { a0: Math.PI, a1: 2 * Math.PI }).rotateX(-Math.PI / 2), M.carcasa.clone()), carcasa);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.012, 8), M.cromo), carcasa).position.set(0.012, 0.1, 0);   // borne
  // soporte de la dinamo al tirante
  add(tuboEntre(V(0.024, 0.06, 0), V(0.05, 0.075, 0.03), 0.004, M.acero), carcasa);
  // --- puntos de corriente (electrones) en el cable que sale de la dinamo: los pone mundo.js por el cable del mundo
  const P = { G, cuadro, rueda, bielas, rotor, pedales, cadena, rodillo, camCadena: cam, nE, dinamo, rodDin, iman, bobina, carcasa, mediaA, mediaB,
    borne: () => carcasa.localToWorld(V(0.012, 0.106, 0)) };
  // estado: ángulo de los pedales (rad, horario visto desde +Z = negativo en three) y apertura de la dinamo (0 cerrada … 1 abierta)
  P.pon = (angPed, apertura = 0, opCarcasa = 1) => {
    bielas.rotation.z = angPed;
    for (const p of pedales) p.rotation.z = -angPed;                  // los pedales cuelgan siempre planos
    const angRueda = angPed * D.rel; rueda.rotation.z = angRueda;
    rodDin.rotation.y = -angRueda * (D.rNeum / 0.0112);
    // cadena: avanza lo mismo que el borde del plato
    const s0 = -angPed * D.rPlato, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < nE; i++) {
      const { p, t } = cam.en(s0 + i * cam.L / nE);
      q.setFromUnitVectors(V(1, 0, 0), t); p.z = D.zCad;
      m4.compose(p, q, V(1, 1, i % 2 ? 1.0 : 0.82)); cadena.setMatrixAt(i, m4);
      m4.compose(p.clone().addScaledVector(t, paso / 2), q, V(1, 1, 1)); rodillo.setMatrixAt(i, m4);
    }
    cadena.instanceMatrix.needsUpdate = true; rodillo.instanceMatrix.needsUpdate = true;
    // la media carcasa del lado de fuera se aparta y se desvanece; la otra se vuelve casi transparente
    mediaA.position.set(apertura * 0.035, 0, apertura * -0.02); mediaA.material.opacity = 1 - apertura * 0.92;
    mediaB.material.opacity = opCarcasa * (1 - apertura * 0.55);
    mediaA.material.depthWrite = mediaA.material.opacity > 0.99; mediaB.material.depthWrite = mediaB.material.opacity > 0.99;
    mediaA.visible = mediaA.material.opacity > 0.01;
    const aN = bobina.userData.anillosN; aN.material.opacity = 1 - apertura; aN.material.depthWrite = apertura < 0.01; aN.visible = apertura < 0.99;
  };
  P.pon(0);
  return P;
}
