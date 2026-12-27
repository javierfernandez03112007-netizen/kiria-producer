// EL MÓVIL de la venta: uno para cada uno (companera.js, heroe.js, conductor.js lo pegan a su mano). makeMovil(THREE, { funda, h1 }) → Group con el origen en el centro del aparato, +Y a lo largo, +Z la PANTALLA (lo que mira quien lo lleva).
// 7,4 × 15,6 × 0,85 cm. Por detrás (lo que ve el dron): funda de goma, módulo de cámaras y un brillo del sol. Sin marcas. La pantalla enciende un poco (se ve si alguien lo gira): una pregunta con cuatro respuestas, sin ser ninguna app de verdad.
export function makeMovil(THREE, o = {}) {
  const G = new THREE.Group(); G.name = 'movil'; const W = 0.074, H = 0.156, Z = 0.0085, R = 0.011;
  const forma = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const pieza = (w, h, r, z0, z1, m, b = 0.0008) => { const g = new THREE.ExtrudeGeometry(forma(w - 2 * b, h - 2 * b, r), { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, z0 + b); const q = new THREE.Mesh(g, m); q.castShadow = true; q.frustumCulled = false; G.add(q); return q; };
  const M = (c, r, me = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me });
  const funda = M(o.funda ?? 0x1b1d22, 0.55), negro = M(0x08090b, 0.25), aro = M(0x8c9096, 0.3, 0.9), lente = M(0x05070c, 0.08);
  pieza(W + 0.003, H + 0.003, R + 0.0015, -Z / 2 - 0.0012, Z / 2 - 0.0006, funda, 0.0016); pieza(W - 0.001, H - 0.001, R, Z / 2 - 0.0012, Z / 2, negro);
  pieza(0.034, 0.036, 0.008, -Z / 2 - 0.0036, -Z / 2 - 0.0008, negro).position.set(0.0165, 0.0545, 0);                                                   // el módulo de cámaras, arriba (a la izquierda de quien lo ve por detrás)
  for (const [x, y] of [[0.009, 0.062], [0.009, 0.046], [0.0245, 0.054]]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.0066, 0.0066, 0.0016, 18).rotateX(Math.PI / 2), aro), l = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0018, 18).rotateX(Math.PI / 2), lente); a.position.set(x, y, -Z / 2 - 0.0040); l.position.set(x, y, -Z / 2 - 0.0043); G.add(a, l); }
  const c = document.createElement('canvas'); c.width = 148; c.height = 312; const k = c.getContext('2d'), caja = (x, y, w, h, r, q) => { k.fillStyle = q; k.beginPath(); k.roundRect(x, y, w, h, r); k.fill(); };
  caja(0, 0, 148, 312, 14, '#f4f6f9'); caja(0, 0, 148, 34, 0, '#ff7a1a'); caja(12, 48, 124, 12, 5, '#30343c'); caja(12, 66, 96, 12, 5, '#30343c'); caja(12, 88, 124, 60, 8, '#c9d3df');
  for (let i = 0; i < 4; i++) { caja(12, 162 + i * 34, 124, 27, 8, i === (o.buena ?? 1) ? '#22c56a' : '#ffffff'); k.strokeStyle = '#c3cad4'; k.lineWidth = 1.5; k.stroke(); caja(20, 171 + i * 34, 10, 10, 5, '#8a93a0'); caja(38, 172 + i * 34, 60 + 14 * ((i * 7) % 3), 8, 4, '#596270'); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const pa = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.005, H - 0.006), new THREE.MeshBasicMaterial({ map: tx, color: 0xe8e8e8 })); pa.position.z = Z / 2 + 0.0004; pa.name = 'pantalla'; G.add(pa);
  return G;
}

// LA POSTURA: cómo se coge. const K = agarre(THREE, C, movil, { alto, lejos, lado, ladea, recto })   C: el esqueleto (makeCuerpo de cada uno: V, sg, alt). Medidas para 1,79 m, respecto al cuello
//   En q.R / q.L van las capas K.dos (a dos manos, una a cada lado) · K.una (una mano, por detrás) · K.dedo(tap) (el índice en la pantalla; tap 0 lejos … 1 tocando). Después de C.pon(P, q, t): K.pon(P) pega el aparato a las manos.
//   K.f se puede cambiar en cada fotograma (alejarlo, inclinarlo). El aparato va SIEMPRE donde lo miran los ojos: sale del cuello, el pecho y la cabeza ya puestos. K.mira(P): su sitio en el mundo (para q.mira, tras una pasada).
export function agarre(THREE, C, movil, o = {}) {
  const { V, sg } = C, f = { alto: -0.150, lejos: 0.330, lado: 0, ladea: 0, recto: 0.35, ...o }, p = V(0, 0, 0), q = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  const sitio = P => {
    const k = C.alt(P), Qb = P._qCuerpo('spine02'), E = P._local('head').add(V(0, 0.085 * k, 0.09 * k).applyQuaternion(P._qCuerpo('head'))); p.copy(P._local('neck01')).add(V(f.lado * k, f.alto * k, f.lejos * k).applyQuaternion(Qb));
    const n = E.sub(p).normalize(); n.z -= f.recto; n.normalize(); const u = V(Math.sin(f.ladea), 1, 0); u.addScaledVector(n, -u.dot(n)).normalize(); q.setFromRotationMatrix(M4.makeBasis(V(0, 0, 0).crossVectors(u, n), u, n)); return k;
  };
  const en = (g, a) => V(-g * a[0], a[1], a[2]).applyQuaternion(q);                                                    // un sitio o una dirección en el aparato, como lo ve la mano derecha (la izquierda, en espejo)
  const coge = (w, d, pn, cod, cie) => (P, s) => { const g = sg(s), k = sitio(P); P.girar(`clavicle.${s}`, 0, -0.10 * g, 0); P.ik(s, en(g, w).multiplyScalar(k).add(p), V(cod[0] * g, cod[1], cod[2])); P._mano(s, en(g, d), en(g, pn)); P.puño(s, cie); };
  const dos = coge([0.066, -0.098, -0.030], [-0.20, 0.95, -0.14], [-0.62, -0.05, 0.78], [0.75, -1, -0.15], 0.46), una = coge([0.058, -0.098, -0.034], [-0.40, 0.90, -0.12], [-0.58, -0.05, 0.80], [0.55, -1, -0.10], 0.50);
  const dedo = (tap, x = 0.004, y = 0.01) => (P, s) => { const g = sg(s), k = sitio(P), md = en(g, [-0.42, 0.40, -0.82]).normalize(), l = P.rest[`finger2-3.${s}`].t.distanceTo(P.rest[`wrist.${s}`].h) * 0.985, t = en(g, [x, y, 0.010 + 0.045 * (1 - tap)]).multiplyScalar(k).add(p); P.girar(`clavicle.${s}`, 0, -0.12 * g, 0); P.ik(s, t.addScaledVector(md, -l).add(V(0, -0.010 * k, 0)), V(0.9 * g, -1, -0.1)); P._mano(s, md, en(g, [-0.55, -0.80, -0.10])); P.puño(s, 0.66, true); };
  const pon = P => { if (movil.parent !== P.mesh) P.mesh.add(movil); movil.position.copy(p); movil.quaternion.copy(q); movil.visible = true; movil.updateMatrixWorld(true); };
  return { f, p, q, dos, una, dedo, pon, mira: P => P.mesh.localToWorld(p.clone()) };
}
