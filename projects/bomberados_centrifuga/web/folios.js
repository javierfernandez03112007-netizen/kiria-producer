// FOLIOS que caen y vuelan revueltos y se ordenan solos en un TEMARIO con tapa («¡Ni una gota!», la venta). three.js r170.
// Centrado en el origen, mira a +Z; en el caos ocupa ≈ 3,4 × 4,4 × 2,2 m (cientos de folios); ordenado, un tomo de 1,2 × 1,6 m.
//
//   import { makeFolios } from './folios.js';
//   const FO = makeFolios(THREE); scene.add(FO.G); FO.G.position.set(…);        // después de document.fonts.ready (la tapa va en Bebas)
//   FO.update(t, { caos, orden, cierre });
//     caos   0–1  0: no hay nada (están por encima del cuadro) … 1: todos cayendo. Súbelo en ≈ 1 s.
//     orden  0–1  los folios dejan de volar y entran uno detrás de otro en el tomo (el contratapa sale al empezar). ≈ 0,9–1,2 s.
//     cierre 0–1  la tapa gira sobre el lomo y cierra (ya suavizado por quien llama). ≈ 0,65 s, desde orden ≈ 0,8: que no parezca un corte.
// Función pura de t (sin Math.random ni estado). Opciones: n (340), luz (0,34: luz propia del papel, para que se lea al anochecer),
// giro (−0,42 rad: el tomo de 3/4, para que se vea el lomo), alto (1,6).
export function makeFolios(THREE, o = {}) {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
  const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const bk = x => { x = cl(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
  const N = o.n ?? 340, NT = 5, luz = o.luz ?? 0.34, HB = o.alto ?? 1.6, WB = HB * 0.75, GRU = 0.24, giro = o.giro ?? -0.42;
  const G = new THREE.Group(); G.name = 'folios';
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ---------------------------------------------------------------- los papeles: renglones, títulos, subrayador, tablas y esquemas
  function hoja(s) {
    const w = 384, h = 512, c = lienzo(w, h), x = c.getContext('2d'), r = i => rnd(s * 53.7 + i * 3.13);
    x.fillStyle = ['#fbfaf5', '#f6f3ea', '#fdfdfb', '#f3f5f8', '#faf6e6'][s % 5]; x.fillRect(0, 0, w, h);
    x.fillStyle = ['#b3261e', '#1f3a6e', '#16191f', '#0f5a7a', '#a14a10'][s % 5]; x.fillRect(34, 34, 150 + 120 * r(1), 17);
    let y = 78, i = 2; const tinta = '#565c66';
    while (y < h - 34) {
      const que = r(i++);
      if (que < 0.12 && y < h - 170) {                                   // un esquema: la bomba (dos círculos y la salida) o una tabla
        if (r(i++) < 0.55) { x.strokeStyle = '#2b3b57'; x.lineWidth = 5; x.beginPath(); x.arc(w / 2, y + 62, 52, 0, 7); x.stroke(); x.beginPath(); x.arc(w / 2, y + 62, 18, 0, 7); x.stroke(); x.beginPath(); x.moveTo(w / 2 + 52, y + 62); x.lineTo(w / 2 + 52, y - 2); x.stroke(); }
        else { x.strokeStyle = '#7b828d'; x.lineWidth = 3; for (let a = 0; a < 4; a++) { x.strokeRect(44, y + a * 29, 296, 29); } x.beginPath(); x.moveTo(150, y); x.lineTo(150, y + 116); x.stroke(); }
        y += 138; continue;
      }
      if (que < 0.24) { x.fillStyle = '#22262d'; x.fillRect(34, y, 90 + 120 * r(i++), 11); y += 25; continue; }
      const largo = (que > 0.86 ? 0.45 : 0.86 + 0.14 * r(i++)) * (w - 68);
      if (r(i++) < 0.13) { x.fillStyle = ['rgba(255,221,51,0.75)', 'rgba(140,235,140,0.7)', 'rgba(255,150,190,0.6)'][s % 3]; x.fillRect(30, y - 5, largo * (0.5 + 0.5 * r(i++)), 18); }
      x.fillStyle = tinta; let q = 34; while (q < 34 + largo) { const p = 14 + 44 * r(i++); x.fillRect(q, y, Math.min(p, 34 + largo - q), 6.5); q += p + 8; }
      y += 17.5; if (que > 0.86) y += 11;
    }
    return tex(c);
  }
  const geoH = new THREE.PlaneGeometry(0.75, 1, 4, 6); { const p = geoH.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.075 * Math.cos(x * 3.4 + 0.5) + 0.05 * Math.sin(y * 3.1 + 0.7) - 0.06); } geoH.computeVertexNormals(); }
  const porTipo = Math.ceil(N / NT), H = [];
  for (let k = 0; k < NT; k++) {
    const m = hoja(k), im = new THREE.InstancedMesh(geoH, new THREE.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: luz, roughness: 0.92, side: THREE.DoubleSide }), porTipo);
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(im); H.push(im);
  }
  // cada folio: su sitio en el caos, su baile y su turno al ordenarse
  const L = []; for (let i = 0; i < porTipo * NT; i++) L.push({ x: (rnd(i * 3.17) - 0.5) * 3.5, z: (rnd(i * 5.71) - 0.5) * 2.3, f: rnd(i * 7.93), v: 0.55 + 0.75 * rnd(i * 2.39), a: 0.16 + 0.34 * rnd(i * 4.77), w: 1.3 + 2.1 * rnd(i * 6.61), fi: rnd(i * 9.13) * TAU,
    ex: V(rnd(i * 1.71) - 0.5, rnd(i * 8.83) - 0.5, rnd(i * 3.59) - 0.5).normalize(), g: (rnd(i * 6.07) - 0.5) * 5.2, g0: rnd(i * 2.93) * TAU, s: 0.40 + 0.20 * rnd(i * 5.23), tu: 0 });
  { const T = L.map((l, i) => [rnd(i * 11.7) * 0.75 + 0.25 * cl((l.f + 0.1)), i]).sort((a, b) => a[0] - b[0]); T.forEach(([, i], r) => { L[i].tu = r / (L.length - 1); }); }

  // ---------------------------------------------------------------- el tomo: contratapa, lomo, bloque de hojas y tapa
  function tapa() {
    const w = 768, h = 1024, c = lienzo(w, h), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#14233f'); g.addColorStop(1, '#0a1220'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d3202a'; x.fillRect(0, 716, w, 132); x.fillStyle = '#ffffff'; x.fillRect(0, 700, w, 12); x.fillRect(0, 852, w, 12);
    x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = '400 262px Bebas'; let a = x.measureText('TEMARIO').width, p = 262 * Math.min(1, 640 / a); x.font = `400 ${p}px Bebas`; x.fillText('TEMARIO', w / 2, 330);
    x.fillStyle = '#ffc83d'; x.font = '400 92px Bebas'; x.fillText('OPOSICIÓN A BOMBERO', w / 2, 446); x.fillRect(w / 2 - 90, 486, 180, 9);
    x.save(); x.translate(w / 2, 598); x.beginPath(); x.moveTo(0, -84); x.bezierCurveTo(18, -46, 62, -22, 52, 28); x.bezierCurveTo(46, 60, 22, 74, 0, 76); x.bezierCurveTo(-24, 74, -48, 58, -52, 26); x.bezierCurveTo(-54, 2, -36, -14, -30, -36); x.bezierCurveTo(-16, -26, -12, -14, -10, -2); x.bezierCurveTo(4, -24, 8, -52, 0, -84); x.closePath(); x.fillStyle = '#ff8a1f'; x.fill();
    x.beginPath(); x.moveTo(4, -14); x.bezierCurveTo(14, 8, 30, 18, 24, 44); x.bezierCurveTo(20, 60, 8, 66, 0, 66); x.bezierCurveTo(-14, 66, -26, 54, -24, 38); x.bezierCurveTo(-22, 20, 0, 12, 4, -14); x.closePath(); x.fillStyle = '#ffd95c'; x.fill(); x.restore();
    x.fillStyle = '#ffffff'; x.font = '400 124px Bebas'; a = x.measureText('ÉLITE BOMBEROS').width; p = 124 * Math.min(1, 690 / a); x.font = `400 ${p}px Bebas`; x.fillText('ÉLITE BOMBEROS', w / 2, 782 + p * 0.36);
    x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(26, 0, 5, h); return tex(c);
  }
  function canto() { const c = lienzo(64, 256), x = c.getContext('2d'); x.fillStyle = '#f3f0e6'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 32; i++) { x.fillStyle = `rgba(90,84,70,${0.10 + 0.22 * rnd(i * 3.3)})`; x.fillRect(i * 2 + 0.5, 0, 0.9, 256); } return tex(c); }
  const cub = (c, e = 0.16) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.02, emissive: c, emissiveIntensity: e }), azul = 0x101c33;
  const tc = tapa(), mTapa = new THREE.MeshStandardMaterial({ map: tc, emissiveMap: tc, emissive: 0xffffff, emissiveIntensity: luz * 0.9, roughness: 0.38 }), mAz = cub(azul), mCan = new THREE.MeshStandardMaterial({ map: canto(), emissive: 0xf3f0e6, emissiveIntensity: luz * 0.6, roughness: 0.95 });
  const LIBRO = new THREE.Group(); G.add(LIBRO);
  const caja = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = b.receiveShadow = false; return b; };
  const contra = caja(WB + 0.05, HB + 0.05, 0.022, mAz); contra.position.z = -GRU / 2 - 0.011; LIBRO.add(contra);
  const lomo = caja(0.024, HB + 0.05, GRU + 0.044, mAz); lomo.position.x = -WB / 2 - 0.025; LIBRO.add(lomo);
  // la cara del bloque enseña la MISMA página que el último folio en llegar (que mide 0,985 del bloque): al quitar los folios no cambia nada
  const mUlt = H[L.findIndex(l => l.tu === 1) % NT].material.clone(); { const m = mUlt.map.clone(), r = 1 / 0.985; m.repeat.set(r, r); m.offset.set(0.5 - r / 2, 0.5 - r / 2); m.needsUpdate = true; mUlt.map = mUlt.emissiveMap = m; }
  const bloque = caja(1, 1, 1, [mCan, mCan, mCan, mCan, mUlt, mUlt]); LIBRO.add(bloque);
  const EJE = new THREE.Group(); EJE.position.set(-WB / 2 - 0.025, 0, GRU / 2 + 0.011); LIBRO.add(EJE);
  const front = caja(WB + 0.05, HB + 0.05, 0.022, [mAz, mAz, mAz, mAz, mTapa, mAz]); front.position.x = (WB + 0.05) / 2; EJE.add(front);

  const _p = V(0, 0, 0), _s = V(1, 1, 1), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _b = V(0, 0, 0), _e = new THREE.Euler();
  const ALT = 4.6, Yt = 2.45;
  function update(t, S = {}) {
    const caos = cl(S.caos ?? 0), orden = cl(S.orden ?? 0), cierre = cl(S.cierre ?? 0);
    // el tomo, de 3/4, respirando un poco; un golpecito al cerrarse
    const kg = sm(0.0, 0.9, orden); _e.set(0.05 * kg + 0.015 * Math.sin(t * 1.1), giro * kg + 0.05 * Math.sin(t * 0.9 + 0.6), 0.0); LIBRO.quaternion.setFromEuler(_e);
    LIBRO.position.set(0, 0.03 * Math.sin(t * 1.4), 0); LIBRO.scale.setScalar(1 + 0.055 * Math.sin(Math.PI * cierre));
    const kc = bk(cl(orden / 0.22)); LIBRO.visible = orden > 0.001; contra.scale.setScalar(Math.max(0.001, kc)); lomo.scale.set(1, Math.max(0.001, kc), Math.max(0.001, kc));
    const hechas = cl((orden - 0.24) / 0.66), gr = Math.max(0.002, GRU * 0.985 * hechas - 0.0015); bloque.visible = hechas > 0.01; bloque.scale.set(WB, HB, gr); bloque.position.z = -GRU / 2 + gr / 2;
    const ka = sm(0.3, 0.62, orden); EJE.visible = ka > 0.002; EJE.scale.set(Math.max(0.001, ka), 1, 1); EJE.rotation.y = mx(-2.55, 0, cierre);
    LIBRO.updateMatrix();
    const todas = orden >= 0.999; for (const im of H) im.visible = caos > 0.001 && !todas; if (caos <= 0.001 || todas) return;
    for (let i = 0; i < L.length; i++) {
      const l = L[i], im = H[i % NT], j = (i / NT) | 0;
      const y0 = l.f * ALT + l.v * t, vu = y0 / ALT, fr = vu - Math.floor(vu), y = Yt - fr * ALT;                       // cae y vuelve a entrar por arriba
      const bal = Math.sin(t * l.w + l.fi), x = l.x + l.a * bal + 0.22 * Math.sin(t * 0.8 + y * 1.3), z = l.z + l.a * 0.7 * Math.cos(t * l.w * 0.8 + l.fi);
      const borde = sm(0, 0.07, fr) * (1 - sm(0.93, 1, fr));
      _p.set(x, y + (1 - caos) * (4.4 + 2.2 * l.f), z);                                                              // entran cayendo desde fuera del cuadro (caos ya viene suavizado)
      _q.setFromAxisAngle(l.ex, l.g0 + l.g * t * 0.55 + 0.6 * bal); let esc = l.s * borde;
      const o1 = cl((orden - 0.04 - 0.62 * l.tu) / 0.30);
      if (o1 > 0) {                                                                                                  // a su sitio en el tomo, de atrás adelante
        const k = e3(o1), zt = -GRU / 2 + GRU * 0.985 * (0.02 + 0.98 * l.tu); _b.set(0, 0, zt).applyMatrix4(LIBRO.matrix);
        const arco = Math.sin(Math.PI * k); _p.lerp(_b, k); _p.z += 0.9 * arco; _p.x += 0.35 * arco * (l.x > 0 ? 1 : -1); _p.y += 0.25 * arco;
        _q.slerp(LIBRO.quaternion, sm(0.15, 0.85, o1)); esc = mx(esc, HB * 0.985, k * k); _s.set(esc, esc, mx(esc, 0.0015, sm(0.35, 0.8, o1)));   // plano ANTES de posarse: si no, cruza a los demás y se ven medias páginas
      } else _s.set(esc, esc, esc);
      if (esc < 1e-4) _s.setScalar(1e-4);
      _m.compose(_p, _q, _s); im.setMatrixAt(j, _m);
    }
    for (const im of H) im.instanceMatrix.needsUpdate = true;
  }
  update(0, {});
  return { G, update, libro: LIBRO };
}
