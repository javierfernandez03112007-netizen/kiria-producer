// Prueba de MOVIMIENTO del kit (t ≥ 20 en caras.js; τ = t − 20). Se carga antes de caras.js (web/index.html).
//   τ 0–14: un bombero hace un recorrido (arranca, anda, curva, para y mira, corre, frena); cámara de lado que le sigue
//   τ 20–25: galería de poses (correr, tirar, lanza, hombro, arrastrar, andando) de tres cuartos; τ 26–31, de lado (x,5–x,9: de cerca)
//   τ 32–39: dos bomberos andando con la manguera (arrastrar y hombro, con recorrido y o.pose)
//   τ 45–51: los mismos de cerca
//   τ 39–45: un curioso de pie con vivo (respira, mira alrededor, pasa el peso) y otro que mira al bombero
window.MOVIMIENTO = async (scene, R, V, MOV) => {
  const THREE = await import('three');
  const M = window.MOVT = { R, V };
  const G = M.grupo = new THREE.Group(); scene.add(G);     // todo lo del movimiento va aquí (caras.js lo oculta antes de t = 20)
  // recorrido: sale parado, anda, curva a la izquierda, para 2 s (mira a un punto), corre y frena
  M.claves = [{ t: 0, x: -3, z: 14 }, { t: 1.2, x: -2.5, z: 14 }, { t: 4, x: 0.6, z: 14.4 }, { t: 6, x: 2.2, z: 16 }, { t: 8, x: 2.2, z: 16 },
    { t: 10.2, x: 5.2, z: 19.5 }, { t: 11.4, x: 8, z: 22 }, { t: 13, x: 9.2, z: 22.8 }, { t: 14, x: 9.3, z: 22.9 }];
  M.b = R.bombero({ traje: 'marino', cuerpo: 'hombre', casco: 0xa3221c, visera: false }); G.add(M.b.G);
  M.mira = V(0.5, 1.6, 18.5);
  // galería de poses (x en fila, z = 30)
  const gal = [['correr', { fase: 0.12 }], ['tirar', {}], ['lanza', {}], ['hombro', {}], ['arrastrar', { fase: 0.3 }], ['andando', { fase: 0.0 }]];
  M.gal = gal.map(([n, o], i) => { const b = R.bombero({ traje: 'marino', cuerpo: i % 2 ? 'hombre_alto' : 'hombre', era: i === 3 }); b.G.position.set(-5 + i * 2.5, 0, 30 + i * 2.5); b.posar(n, o); G.add(b.G); return { b, n, o }; });
  // accesorios: lanza (cilindro entre las manos), rollo (toro + disco) y manguera (tubo por las manos y el hombro)
  const mLan = new THREE.MeshStandardMaterial({ color: 0x8c8f94, metalness: 0.8, roughness: 0.35 }), mMan = new THREE.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.8 });
  M.props = [];
  const tubo = (pts, r, mat) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 10), mat); m.castShadow = true; G.add(m); M.props.push(m); return m; };
  M.accesorios = () => {
    M.props.forEach(m => { G.remove(m); m.geometry.dispose(); }); M.props = [];
    for (const { b, n } of [...M.gal, ...(M.b2 ? [{ b: M.b2, n: 'arrastrar' }, { b: M.b3, n: 'hombro' }] : [])]) {
      b.G.updateMatrixWorld(true);
      if (n === 'lanza' && b.agarre) { const g = b.agarreMundo(); tubo([g.b.clone().addScaledVector(g.dir, -0.12), g.a.clone().addScaledVector(g.dir, 0.22)], 0.022, mLan); }
      if (n === 'tirar' && b.agarre) { const g = b.agarreMundo(); tubo([g.b.clone().addScaledVector(g.dir, -0.3), g.b, g.a, g.a.clone().addScaledVector(g.dir, 0.8).setY(0.05), g.a.clone().addScaledVector(g.dir, 2.5).setY(0.03)], 0.024, mMan); }
      if (n === 'hombro' && b.rollo) {
        const c = b.aMundo(b.rollo.c), e = b.rollo.eje.clone().transformDirection(b.mesh.matrixWorld);
        const g = new THREE.CylinderGeometry(b.rollo.r, b.rollo.r, b.rollo.ancho, 40, 1).rotateZ(Math.PI / 2);
        const m = new THREE.Mesh(g, mMan); m.position.copy(c); m.quaternion.setFromUnitVectors(V(1, 0, 0), e); m.castShadow = true; G.add(m); M.props.push(m);
      }
      if (n === 'arrastrar' && b.arrastre) {
        const [m1, m2] = b.arrastre.manos.map(v => b.aMundo(v)), h = b.aMundo(b.arrastre.hombro), bk = b.aMundo(b.arrastre.hombro.clone().add(V(0, -0.25, -0.22)));
        const atras = b.aMundo(V(-0.15, 0.05, -1.4)), lejos = b.aMundo(V(-0.2, 0.03, -3.5));
        tubo([m2.clone().add(V(0, -0.25, 0.05)), m2, m1, h, bk, atras, lejos], 0.024, mMan);
      }
    }
  };
  M.accesorios();
  // otros dos recorridos con la pose cambiada: arrastrando una manguera por encima del hombro y con el rollo al hombro
  M.claves2 = [{ t: 0, x: -6, z: 24 }, { t: 1, x: -5.6, z: 24 }, { t: 5, x: -2.2, z: 24.6 }, { t: 6, x: -1.8, z: 24.6 }];
  M.claves3 = [{ t: 0, x: -6, z: 27 }, { t: 1.5, x: -5.2, z: 27 }, { t: 5, x: -1, z: 27.8 }, { t: 6, x: -0.6, z: 27.8 }];
  M.b2 = R.bombero({ traje: 'arena', cuerpo: 'hombre_ancho', casco: 0xd9d4c4 }); G.add(M.b2.G);
  M.b3 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto', casco: 0xa3221c, visera: false, ojos: 0x55703f }); G.add(M.b3.G);
  // curiosos con vivo: uno mira alrededor, otro mira al bombero que pasa
  M.c1 = R.curioso({ seed: 3, cuerpo: 'mujer' }); M.c1.G.position.set(-1.2, 0, 10.5); M.c1.G.rotation.y = 0.4; G.add(M.c1.G);
  M.c2 = R.curioso({ seed: 8, cuerpo: 'hombre' }); M.c2.G.position.set(-0.3, 0, 9.8); M.c2.G.rotation.y = 0.2; G.add(M.c2.G);
  M.c3 = R.curioso({ seed: 12, cuerpo: 'hombre_ancho' }); M.c3.G.position.set(-2.1, 0, 10.1); M.c3.G.rotation.y = 0.6; M.c3.posar('movil'); G.add(M.c3.G);
};
window.MOV_UPDATE = (tau, cam) => {
  const M = window.MOVT, { R, V } = M;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const est = R.recorrido(M.b, M.claves, Math.min(tau, 14), { mirar: M.mira, kMirar: ss(5.6, 6.2, tau) * (1 - ss(7.7, 8.2, tau)), seed: 2 });
  const t23 = tau >= 45 ? Math.min(tau - 45, 6) : Math.min(Math.max(tau - 32, 0), 6);
  const e2 = R.recorrido(M.b2, M.claves2, t23, { seed: 5, pose: () => ['arrastrar'] });
  const e3 = R.recorrido(M.b3, M.claves3, t23, { seed: 6, pose: () => ['hombro'] });
  M.accesorios();
  M.c1.posar('depie'); M.c1.vivo(tau, { seed: 3 });
  M.c2.posar('manos_bolsillos'); M.c2.vivo(tau, { seed: 8, mirar: M.b.mundo('head') });
  M.c3.posar('movil'); M.c3.vivo(tau, { seed: 12 });
  if (tau < 15) {     // de lado, siguiendo al bombero a 4,5 m
    const p = V(est.x, 1.0, est.z), lado = V(Math.cos(est.dir), 0, -Math.sin(est.dir));
    cam.position.copy(p).addScaledVector(lado, -4.5).add(V(0, 0.25, 0)); cam.lookAt(p); cam.fov = 34;
  } else if (tau >= 20 && tau < 32) {     // galería: τ 20–25 de frente, 25–30 de lado
    const i = Math.floor(tau - 20) % 6, de = tau >= 26 ? 1 : 0, g = M.gal[i].b.G.position, cerca = (tau % 1) > 0.45;
    if (cerca) { cam.position.set(g.x + (de ? 2.6 : -1.3), 1.45, g.z + (de ? 0.3 : 2.3)); cam.lookAt(g.x, 1.12, g.z); cam.fov = 30; }
    else { cam.position.set(g.x + (de ? 4.4 : -2.2), 1.25, g.z + (de ? 0.4 : 3.9)); cam.lookAt(g.x, 0.9, g.z); cam.fov = 34; }
  } else if (tau >= 32 && tau < 39) {     // τ 32–39: los dos de la manguera, de lado y algo de frente
    const p = V((e2.x + e3.x) / 2, 1.0, (e2.z + e3.z) / 2);
    cam.position.copy(p).add(V(1.2, 0.35, -5.2)); cam.lookAt(p); cam.fov = 40;
  } else if (tau >= 45) {     // τ 45–51: el del rollo al hombro (τ 45–48) y el que arrastra (48–51), de tres cuartos delante
    const e = tau < 48 ? e3 : e2, p = V(e.x, 1.1, e.z), f = V(Math.sin(e.dir), 0, Math.cos(e.dir)), l = V(Math.cos(e.dir), 0, -Math.sin(e.dir));
    cam.position.copy(p).addScaledVector(f, 3.2).addScaledVector(l, -1.6).add(V(0, 0.3, 0)); cam.lookAt(p); cam.fov = 36;
  } else {     // curiosos
    cam.position.set(-1.0, 1.55, 13.4); cam.lookAt(-1.2, 1.25, 10.1); cam.fov = 34;
  }
  cam.updateProjectionMatrix();
};
