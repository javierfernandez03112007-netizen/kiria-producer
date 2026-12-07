// EL PERRO tras el cristal («¿Y si dentro está tu perro?», Bomberados). three.js r170.
// Un labrador negro de pie sobre las patas de atrás, con las delanteras en el alféizar de dentro: mira a la calle, jadea con
// la lengua fuera y a ratos araña el cristal con una pata. Solo se ve de pecho para arriba (lo demás queda tras el muro).
// Todo es función de t (sin estado entre fotogramas y sin Math.random: los fotogramas se pintan desordenados).
//   import { makePerro } from './perro_obj.js';
//   const P = makePerro({ hueco, cristal: 0.12 });   // hueco: { centro, normal (hacia fuera), w, h }; P.G ya colocado
//   cada fotograma: P.set(t);   P.cabeza() → posición de la cabeza (mundo), para el rótulo
// Marco local: origen en el plano del cristal, a la altura del alféizar; x a lo largo de la fachada, y arriba, z hacia fuera.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function makePerro(o = {}) {
  const G = new THREE.Group(); G.name = 'perro';
  const pelo = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xb98a52, roughness: 0.6, sheen: 1, sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xf0d2a0), envMapIntensity: o.env ?? 0.5 });
  const brillo = new THREE.MeshPhysicalMaterial({ color: 0x040404, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1 });
  const trufa = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0a, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
  const lenguaM = new THREE.MeshPhysicalMaterial({ color: 0xb4525e, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.55 });
  const bocaM = new THREE.MeshStandardMaterial({ color: 0x2a0c0e, roughness: 0.7, envMapIntensity: 0.3 });
  // PELO: capas que se separan de la piel por la normal (fur shells) con un ruido de puntos que se va comiendo hacia fuera;
  // el borde queda peludo en vez de liso
  const ruido = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
    let a = 1234567; const rnd = () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < N * N; i++) { const v = Math.pow(rnd(), 1.6) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.NoColorSpace; return t; })();
  const NC = o.capas ?? 7, LARGO = o.pelo ?? 0.011;
  const capas = Array.from({ length: NC }, (_, i) => { const h = (i + 1) / NC, m = pelo.clone();
    m.alphaMap = ruido; m.alphaTest = 0.18 + 0.72 * h; m.sheen = 1;
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${(h * LARGO).toFixed(5)};`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${(0.55 + 0.45 * h).toFixed(3)};`);
    };
    m.customProgramCacheKey = () => 'pelo' + i; return m; });
  const malla = (geo, mat, p, s) => { const x = new THREE.Mesh(geo, mat); if (p) x.position.copy(p); if (s) x.scale.set(...s); x.castShadow = true; x.receiveShadow = true;
    if (mat === pelo) for (const m of capas) { const c = new THREE.Mesh(geo, m); c.castShadow = false; c.receiveShadow = true; x.add(c); }
    return x; };
  const esfera = (r, seg = 32) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
  const Z0 = o.z0 ?? -0.07;    // todo el perro, algo más atrás del cristal

  // ESCULPIR: una sola malla lisa con elipsoides unidos con suavidad (sin costuras de «bolas pegadas»). Desde un punto de dentro,
  // cada vértice de una esfera se lleva por su dirección hasta la superficie (bisección); la normal sale del gradiente.
  const elip = (c, r) => p => { const x = (p.x - c.x) / r.x, y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z, k0 = Math.hypot(x, y, z),
    k1 = Math.hypot(x / r.x, y / r.y, z / r.z); return k1 < 1e-9 ? -Math.min(r.x, r.y, r.z) : k0 * (k0 - 1) / k1; };
  const capsula = (a, b, r) => p => { const pa = p.clone().sub(a), ba = b.clone().sub(a), h = Math.min(1, Math.max(0, pa.dot(ba) / ba.dot(ba))); return pa.sub(ba.multiplyScalar(h)).length() - r; };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const union = (fs, k) => p => fs.reduce((d, f) => smin(d, f(p), k), 1e9);
  const superficie = (f, c, d, rMax) => { let a = 0, b = rMax; const p = V(); for (let it = 0; it < 32; it++) { const m = (a + b) / 2; p.copy(c).addScaledVector(d, m); if (f(p) < 0) a = m; else b = m; } return c.clone().addScaledVector(d, (a + b) / 2); };
  function esculpir(f, c, rMax, ancho = 96, alto = 72) {
    const geo = new THREE.SphereGeometry(1, ancho, alto), pos = geo.attributes.position, nor = geo.attributes.normal, d = V(), e = 0.0015;
    for (let i = 0; i < pos.count; i++) {
      d.fromBufferAttribute(pos, i).normalize(); const p = superficie(f, c, d, rMax); pos.setXYZ(i, p.x, p.y, p.z);
      const g = V(f(V(p.x + e, p.y, p.z)) - f(V(p.x - e, p.y, p.z)), f(V(p.x, p.y + e, p.z)) - f(V(p.x, p.y - e, p.z)), f(V(p.x, p.y, p.z + e)) - f(V(p.x, p.y, p.z - e))).normalize();
      nor.setXYZ(i, g.x, g.y, g.z);
    }
    geo.computeBoundingSphere(); return geo;
  }

  const cuerpo = new THREE.Group(); G.add(cuerpo);
  // pecho (de pie, casi vertical), hombros y cuello, en una pieza
  const fTorso = union([elip(V(0, -0.13, -0.4 + Z0), V(0.155, 0.2, 0.13)), capsula(V(0, -0.02, -0.37 + Z0), V(0, 0.235, -0.29 + Z0), 0.08),
    elip(V(0.085, -0.05, -0.34 + Z0), V(0.06, 0.075, 0.07)), elip(V(-0.085, -0.05, -0.34 + Z0), V(0.06, 0.075, 0.07))], 0.05);
  const pecho = malla(esculpir(fTorso, V(0, -0.06, -0.37 + Z0), 0.45), pelo); cuerpo.add(pecho);
  // patas delanteras: hombro → muñeca (cilindro) y la mano (esfera aplastada) sobre el alféizar
  const pata = s => {
    const g = { s, brazo: malla(new THREE.CylinderGeometry(0.031, 0.036, 1, 20), pelo), codo: malla(esfera(0.037, 20), pelo),
      mun: malla(esfera(0.031, 20), pelo), mano: malla(esculpir(union([elip(V(0, 0, -0.01), V(0.038, 0.025, 0.045)), ...[-1, -0.35, 0.35, 1].map(k => elip(V(0.019 * k, 0.0, 0.032 - Math.abs(k) * 0.006), V(0.014, 0.018, 0.016)))], 0.012), V(0, 0, 0), 0.1, 48, 36), pelo) };
    cuerpo.add(g.brazo, g.codo, g.mun, g.mano); return g;
  };
  const PI = pata(1), PD = pata(-1);
  // cabeza: pivote arriba del cuello
  const cab = new THREE.Group(); cab.position.set(0, 0.235, -0.29 + Z0); cuerpo.add(cab);
  // cráneo, frente, mejillas, hocico con los belfos y el arranque del cuello, en una pieza
  const fCab = union([elip(V(0, 0.075, 0.0), V(0.086, 0.08, 0.104)), elip(V(0, 0.096, 0.055), V(0.066, 0.042, 0.06)),
    elip(V(0, 0.042, 0.065), V(0.08, 0.058, 0.07)), elip(V(0, 0.054, 0.14), V(0.046, 0.04, 0.082)), elip(V(0, 0.03, 0.12), V(0.045, 0.028, 0.08)),
    elip(V(0, 0.0, -0.06), V(0.07, 0.075, 0.075))], 0.03);
  cab.add(malla(esculpir(fCab, V(0, 0.06, 0.03), 0.3), pelo));
  { const tz = superficie(fCab, V(0, 0.068, 0.1), V(0, 0, 1), 0.2); cab.add(malla(esfera(0.022, 20), trufa, tz.add(V(0, 0, -0.008)), [1.3, 0.85, 0.8])); }   // trufa
  for (const s of [1, -1]) { const oz = superficie(fCab, V(0.043 * s, 0.098, 0.0), V(0, 0, 1), 0.2); cab.add(malla(esfera(0.0125, 16), brillo, oz.add(V(0, 0, -0.005)))); }   // ojos
  const orejas = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(0.078 * s, 0.112, -0.03); cab.add(g);
    const e = malla(esfera(0.066, 24), pelo, V(0.01 * s, -0.056, 0.006), [0.2, 1.0, 0.7]); e.rotation.x = -0.12; g.add(e); g.userData.s = s; return g; });
  // mandíbula de abajo (se abre al jadear) con la lengua
  const mand = new THREE.Group(); mand.position.set(0, 0.02, 0.07); cab.add(mand);
  const mb = malla(new THREE.CapsuleGeometry(0.03, 0.075, 6, 20), pelo, V(0, -0.004, 0.06)); mb.rotation.x = Math.PI / 2; mand.add(mb);
  mand.add(malla(new THREE.BoxGeometry(0.05, 0.012, 0.1), bocaM, V(0, 0.024, 0.06)));
  const lengua = malla(esfera(0.03, 20), lenguaM, V(0, 0.024, 0.105), [0.95, 0.22, 1.6]); mand.add(lengua);

  const tmp = V(), up = V(0, 1, 0);
  const tramo = (m, a, b) => { tmp.subVectors(b, a); const L = tmp.length(); m.position.copy(a).addScaledVector(tmp, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(up, tmp.normalize()); };

  // colocar en el hueco: origen en el plano del cristal, a la altura del alféizar
  if (o.hueco) {
    const h = o.hueco, n = (h.normal || V(0, 0, 1)).clone().setY(0).normalize();
    G.position.copy(h.centro).addScaledVector(n, -(o.cristal ?? 0.12)); G.position.y = h.centro.y - h.h / 2 + (o.alto ?? 0);
    if (o.lado) G.position.add(V(-n.z, 0, n.x).multiplyScalar(o.lado));
    G.lookAt(G.position.clone().add(n));
  }

  function set(t) {
    // ratos arañando el cristal (pata derecha) y la cabeza que no para: mira a la calle, a un lado y a otro
    const ar = sm(0.25, 0.55, Math.sin(0.62 * t + 0.4)), rasca = Math.abs(Math.sin(2 * Math.PI * 2.3 * t));
    const yaw = 0.34 * Math.sin(0.83 * t + 0.6) + 0.12 * Math.sin(2.1 * t + 1.3) + 0.06 * Math.sin(5.3 * t);
    const pitch = 0.2 + 0.07 * Math.sin(1.55 * t + 0.2) - 0.08 * ar;
    cab.rotation.set(pitch, yaw, 0.08 * Math.sin(1.1 * t + 2.0), 'YXZ');
    // jadeo: la boca entreabierta y la lengua fuera, ~3 veces por segundo; el pecho respira al mismo ritmo
    const j = Math.sin(2 * Math.PI * 3.1 * t);
    mand.rotation.x = 0.07 + 0.05 * Math.max(0, Math.sin(2 * Math.PI * 1.7 * t)); lengua.position.z = 0.07;
    pecho.scale.set(1.0 + 0.012 * j, 1.3, 0.85 + 0.015 * j);
    orejas.forEach(g => { g.rotation.z = g.userData.s * (0.07 + 0.03 * Math.sin(3.7 * t + g.userData.s)) - yaw * 0.08; g.rotation.x = -0.32 + 0.03 * j; });
    cuerpo.position.set(-0.025 * ar, 0.012 * j * 0.3 + 0.015 * ar, 0); cuerpo.rotation.z = -0.05 * ar;
    for (const P of [PI, PD]) {
      const s = P.s, rascar = s < 0 ? ar : 0;
      const hom = V(0.088 * s, -0.04, -0.33 + Z0), mun = V(0.1 * s, 0.05 + rascar * (0.03 + 0.06 * rasca), -0.15 + Z0 + rascar * 0.06);
      const mano = mun.clone().add(V(0.004 * s, -0.026 + rascar * 0.03, 0.045 - rascar * 0.01));
      tramo(P.brazo, hom, mun); P.codo.position.copy(hom); P.mun.position.copy(mun); P.mano.position.copy(mano);
      P.mano.rotation.x = -rascar * 1.2;
    }
  }
  set(0);
  return { G, set, cabeza: () => cab.localToWorld(V(0, 0.07, 0.06)) };
}
