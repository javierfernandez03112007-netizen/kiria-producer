// Banco de pruebas de gente.js (no sale en el vídeo): los personajes de 1854 en fila, las poses animadas, el hacha y la multitud, con la luz
// del palacio (HDRI leadenhall_market + una luz de techo con sombras). Cada segundo entero de tl es un encuadre distinto (hoja de pruebas).
//   LABINIT='window.LAB={pieza:"lab_gente",plano:"fila",cargar:["lab_gente"],entornos:["palacio"],o:{dur:3}}' PR=0.5 \
//     node projects/ascensor/web/capture.mjs out/lab_gente "0,1,2"
import * as THREE from 'three';
import { cargarGente, caballero, dama, obrero, otis, ayudante, multitud } from './gente.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let L = null;
const MUL = V(0, 0, -40);      // la multitud, lejos de la fila

export async function build(S) {
  const G = new THREE.Group(); S.scene.add(G);
  const t0 = performance.now();
  await cargarGente(S);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), S.R.pbr('tarima', { rep: [36, 36], rough: 0.8 }));
  suelo.receiveShadow = true; suelo.position.z = -20; G.add(suelo);
  // luz de día que entra por el techo de cristal (un poco inclinada) con sombras
  const sol = new THREE.DirectionalLight(0xfff2e2, 2.4); sol.position.set(5, 16, 7); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); const c = sol.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.near = 1; c.far = 40;
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 3;
  G.add(sol, sol.target);
  const sol2 = new THREE.DirectionalLight(0xfff2e2, 2.4); sol2.position.set(MUL.x + 5, 16, MUL.z + 7); sol2.target.position.copy(MUL); sol2.castShadow = true;
  sol2.shadow.mapSize.set(2048, 2048); const c2 = sol2.shadow.camera; c2.left = c2.bottom = -10; c2.right = c2.top = 10; c2.near = 1; c2.far = 40;
  sol2.shadow.bias = -0.0004; sol2.shadow.normalBias = 0.02; sol2.shadow.radius = 2;
  G.add(sol2, sol2.target);
  // la fila: caballero con copa, caballero con bombín, dos damas, obrero, Otis (palacio), Otis (fábrica), el ayudante
  const fila = [
    caballero(S, { seed: 3, sombrero: 'copa', barba: 'patillas' }), caballero(S, { seed: 8, sombrero: 'bombin', cuerpo: 'hombre_alto' }),
    dama(S, { seed: 4, chal: true }), dama(S, { seed: 9, chal: false }),
    obrero(S, { seed: 5, delantal: true }), otis(S, { levita: true }), otis(S, { levita: false }), ayudante(S),
  ];
  fila.forEach((p, i) => { p.G.position.set(((i % 4) - 1.5) * 0.95, 0, i < 4 ? 0 : -2.2); G.add(p.G); });
  // multitud de prueba
  const mul = multitud(S, { n: 260, centro: MUL, radio: 8, radioMin: 1.5, mira: MUL.clone().add(V(0, 9, 0)), cerca: 10, cercaDe: MUL.clone().add(V(0, 0, 3)) });
  G.add(mul);
  L = { G, fila, mul, sol, sol2 };
  console.log(`ERROR(info) lab_gente build ${(performance.now() - t0).toFixed(0)} ms; personas: ${fila.length + mul.userData.personas.length}; inst: ` +
    (mul.userData.inst ? mul.userData.inst.grupos.map(g => `${g.L.length}×${g.M.tris}`).join(' ') : '-'));
  return { G };
}

function cam(S, p, m, fov = 35) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); S.cam.fov = fov; S.cam.near = 0.05; S.cam.far = 300; S.cam.updateProjectionMatrix(); }

export function plano(S, nombre, tl, o) {
  const { fila, mul } = L;
  const i = Math.floor(tl + 1e-6);
  const ent = { entorno: 'palacio', entornoOpc: { fondo: 0x0b0b0c } };
  fila.forEach(p => { p.G.visible = true; });
  mul.visible = nombre === 'multitud';
  // como en el palacio: una sola luz con sombras (la de la multitud en su plano; la de la fila en los demás)
  L.sol.castShadow = nombre !== 'multitud'; L.sol2.castShadow = nombre === 'multitud';
  if (nombre === 'fila') {
    // poses de reposo (de pie, mirando al frente) salvo el ayudante con el hacha arriba
    fila.forEach((p, k) => { if (p.tipo === 'ayudante') p.hacha(0); else p.posar('depie'); });
    const vistas = [
      [V(0, 1.6, 6.2), V(0, 1.0, -0.3), 33],        // 0: fila de delante, de frente
      [V(0, 1.7, 3.6), V(0, 1.0, -2.4), 36],        // 1: fila de detrás (entre los de delante)
      [V(0, 1.6, -8.6), V(0, 1.0, -2.0), 33],       // 2: de espaldas
      [V(0.2, 9.5, 2.5), V(0, 0.8, -1.1), 36],      // 3: desde arriba (≈ 9 m)
      [V(-1.8, 1.7, 3.2), V(-0.95, 1.2, 0), 30],    // 4: caballeros de cerca (≈ 3,5 m)
      [V(0.9, 1.5, 3.3), V(0.5, 1.0, 0), 30],       // 5: damas de cerca
      [V(-0.6, 1.6, 1.5), V(-0.5, 1.15, -2.2), 32],   // 6: Otis y el obrero
      [V(1.9, 1.6, 0.9), V(1.0, 1.15, -2.2), 32],   // 7: Otis fábrica y ayudante
    ];
    const v = vistas[Math.min(i, vistas.length - 1)];
    cam(S, v[0], v[1], v[2]);
    return ent;
  }
  if (nombre === 'detalle') {
    // una persona sola (tl entero = cuál), de medio cuerpo, desde un ángulo (o.vista: 0 frente, 1 tres cuartos, 2 lado, 3 espalda, 4 arriba)
    fila.forEach(p => { if (p.tipo === 'ayudante') p.hacha(0); else p.posar('depie'); });
    // con o.persona fija, el segundo entero elige la vista (o.vistas); si no, elige la persona
    const p = fila[Math.min(o.persona ?? i, fila.length - 1)], P0 = p.G.position, vi = o.persona !== undefined ? (o.vistas || [0, 1, 2, 3, 4])[i % (o.vistas || [0, 1, 2, 3, 4]).length] : (o.vista ?? 0);
    fila.forEach(q => { q.G.visible = q === p; });
    const ang = [0, 0.75, 1.57, 3.14, 0.4][vi], d = o.dist ?? 1.7, y = o.y ?? (p.tipo === 'dama' ? 1.25 : 1.38);
    const alto = vi === 4 ? 1.6 * d / 1.7 : 0.08;
    cam(S, V(P0.x + Math.sin(ang) * d, y + alto, P0.z + Math.cos(ang) * d), V(P0.x, y, P0.z), o.fov ?? 30);
    return ent;
  }
  if (nombre === 'poses') {
    const d = o.dur || 3, k = cl(tl / d);
    const P = ['mirar_arriba', 'aplaudir', 'quitarse_sombrero', 'sombrero_en_alto', 'señalar_arriba', 'manos_boca', 'tirar_cuerda', 'hacha'];
    fila.forEach((p, j) => {
      const n = P[j];
      if (n === 'hacha') p.hacha(k);
      else p.posar(n, { k, fase: tl * 2.6, giro: 0.2 });
    });
    const vistas = [[V(0, 1.7, 6.0), V(0, 1.1, -1.0), 38], [V(4.2, 2.2, 3.2), V(0, 1.1, -1.1), 38], [V(0, 1.6, -9), V(0, 1.1, -1.0), 30]];
    const v = vistas[o.vista ?? 0]; cam(S, v[0], v[1], v[2]);
    return ent;
  }
  if (nombre === 'hacha') {
    const a = fila[7]; fila.forEach(p => { p.G.visible = p === a; });
    const d = o.dur || 3, k = cl(tl / d);
    a.hacha(k);
    const f = a.userData.filo(), p0 = a.G.position;
    // 0: tres cuartos por delante (su izquierda) · 1: de lado (desde su izquierda) · 2: cerca del filo (como el plano C) · 3: de espaldas
    const vistas = [[V(p0.x + 1.8, 1.6, p0.z + 3.0), V(p0.x + 0.1, 1.3, p0.z + 0.3), 40], [V(p0.x + 3.6, 1.4, p0.z + 0.5), V(p0.x, 1.3, p0.z + 0.5), 40],
      [f.clone().add(V(0.75, 0.2, 0.55)), f.clone().add(V(-0.25, -0.05, -0.2)), 40], [V(p0.x - 1.2, 1.7, p0.z - 3.2), V(p0.x, 1.3, p0.z + 0.2), 40]];
    const v = vistas[o.vista ?? 0]; cam(S, v[0], v[1], v[2]);
    return ent;
  }
  if (nombre === 'multitud') {
    fila.forEach(p => { p.G.visible = false; });
    const modo = o.modo || 'mirar';
    mul.userData.animar(tl, modo, { t0: o.t0 ?? 0.8, k: 1, d: tl * 1.2 });
    const c = MUL;
    const vistas = [
      [V(c.x + 0.5, c.y + 9.2, c.z + 1.0), V(c.x, 0, c.z - 1.5), 40],      // 0: desde la plataforma, mirando abajo
      [V(c.x, 2.2, c.z + 13), V(c.x, 1.2, c.z), 34],                        // 1: a ras de suelo, de lejos
      [V(c.x + 2.5, 1.7, c.z + 5.5), V(c.x, 1.3, c.z + 1.0), 40],           // 2: cerca de los de delante
      [V(c.x + 0.3, c.y + 9.2, c.z + 0.3), V(c.x + 0.2, 0, c.z + 3.5), 22], // 3: vértigo (cerrado) hacia abajo
    ];
    const v = vistas[o.vista ?? Math.min(i, 3)]; cam(S, v[0], v[1], v[2]);
    return ent;
  }
  return ent;
}
