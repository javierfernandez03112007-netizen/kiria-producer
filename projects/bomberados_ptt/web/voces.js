// LO QUE SE VE DE LA RADIO en «Le cortan el agua»: la voz como cosa sólida que viaja, se rompe o llega. TODO es función pura de t y cuelga de S.TB. Piezas en voces_piezas.js.
//   2 · «¡AHORA / NO!» baja del cielo; el NO se suelta y revienta en el asfalto; «¡AHORA!» entra en la emisora de abajo · 4–5 · los anillos de la voz salen de la antena; al soltar, se rompen y caen
//   6 · la orden entera baja y entra · 7 · la voz cruza la ciudad y la torre la reparte · 8 · la onda dorada se hace llave, entra, gira y abre el candado
//   makeVoces(…) → { G, set(t, cam), donde(nombre, t) → [x,y,z] | null }   nombres: ahora · no · orden · onda · llave · candado · cerradura · punta
import { makeAnillos, makeTubo, makeLlave, makeCandado, makeCadena, makeCrater, makePolvo, extruye, esmalte, texturaDesgaste, oro, GLIFOS, TROZOS, LLAVE } from './voces_piezas.js';
import { toma } from './camara.js';
import { cl, sm, mx, h1, NOCAE, REPE } from './sitios.js';
import { pr, eO, e3, bk } from './estado.js';

export async function makeVoces(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }) {
  const G = new THREE.Group(); G.name = 'voces'; const TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), PI = Math.PI, lerp = (a, b, k) => a.clone().lerp(b, k);
  // ---- la toma del dron en t: desproyectar un píxel a una distancia, y cuánto mide un metro
  const cT = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.3, 6000); let cTt = NaN;
  const ponCam = t => { if (t === cTt) return cT; const c = toma(KEYS, t); cT.position.set(...c.p); cT.up.set(0, 1, 0); cT.lookAt(...c.f); cT.fov = c.fov; cT.updateProjectionMatrix(); cT.updateMatrixWorld(true); cTt = t; return cT; };
  const F = fov => 960 / Math.tan(fov * PI / 360), px = (t, x, y, d) => { const c = ponCam(t), f = F(c.fov); return V((x - 540) / f * d, (960 - y) / f * d, -d).applyMatrix4(c.matrixWorld); }, ppm = (t, d) => F(ponCam(t).fov) / d, prof = (t, p) => -p.clone().applyMatrix4(ponCam(t).matrixWorldInverse).z;
  // de cara a la cámara de t, con un giro propio (guiñada y cabeceo) para que se vea el canto
  const deCara = (t, gy = 0, gx = 0, gz = 0) => ponCam(t).quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(gx, gy, gz)));
  const AZUL = [0.010, 0.27, 0.86], VERDE = [0.008, 0.42, 0.06], GRIS = [0.20, 0.215, 0.23];

  // ================================================================== LAS LETRAS
  const tex = texturaDesgaste(THREE, renderer); tex.repeat.set(0.55, 0.55);
  const BLANCO = new THREE.Color(0.88, 0.87, 0.84), ROJO = new THREE.Color(0.50, 0.002, 0.002), mB = esmalte(THREE, BLANCO, tex, { propia: 0.10 }), mR = esmalte(THREE, ROJO, tex, { propia: 0.18, barniz: 0.35 }), mX = esmalte(THREE, BLANCO, tex, { propia: 0.12 }), mCanto = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.5, metalness: 0.35 }), mRoto = new THREE.MeshStandardMaterial({ color: 0x5e0e0b, roughness: 0.55, metalness: 0.1 });
  const FONDO = 0.18, geo = {}; for (const c of Object.keys(GLIFOS)) geo[c] = extruye(THREE, GLIFOS[c].s, FONDO, 0.03, 0.55);
  const LET = [...'¡AHORANO!'].map((c, i) => { const m = new THREE.Mesh(geo[c], [i === 8 ? mX : i >= 6 ? mR : mB, mCanto]); m.castShadow = true; m.receiveShadow = false; m.visible = false; m.renderOrder = 28; G.add(m); return m; });
  // un renglón: centros x de cada letra (altura 1), centrado en 0
  const renglon = s => { const x = []; let p = 0; for (const c of s) { if (c === ' ') { p += 0.30; continue; } x.push(p + GLIFOS[c].w / 2); p += GLIFOS[c].w + 0.085; } p -= 0.085; return { x: x.map(q => q - p / 2), w: p }; };
  const R1 = renglon('¡AHORA'), R2 = renglon('NO!'), R1b = renglon('¡AHORA!'), RT = renglon('¡AHORA NO!');
  const _q = new THREE.Quaternion(), pega = (m, o, q, x, y, h, q2) => { m.position.set(x * h, y * h, 0).applyQuaternion(q).add(o); m.quaternion.copy(q); if (q2) m.quaternion.multiply(q2); m.scale.setScalar(h); m.visible = true; };

  // --- frase 2: dónde se plantan (a 11 m del dron, junto al camión) y el tamaño que tienen en el mundo
  const tP = TB.parte - 0.12, D2 = 11.0, m2 = ppm(tP, D2), hA = 136 / m2, hN = 200 / m2, O1 = px(tP, 500, 618, D2), O2 = px(tP, 392, 830, D2 - 0.1), Q2 = deCara(tP, -0.16, 0.05, 0.015), tVV = Math.min(TB.golpe + 0.16, TB.llega - 0.42), O1b = px(tVV, 515, 606, D2 - 0.7);       // base de cada renglón
  const Oent = px(TB.sale, 905, -330, 7.0), tPl = TB.sale + 0.25;
  const entra = (t, i) => { const k = pr(t, TB.sale - 0.05 + 0 * i, tPl - TB.sale); return { k, s: bk(k, 1.1) }; };
  // --- el NO: cae, pega tumbado (de cara al cielo, la cabeza hacia el fondo) y se queda en trozos
  const T0 = TB.parte + 0.07, qSuelo = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0))), H0 = hN, SUELO = V(NOCAE.x, 0, NOCAE.z + 0.62), wNO = (R2.x[1] + GLIFOS.O.w / 2) - (R2.x[0] - GLIFOS.N.w / 2), cNO = R2.x[0] - GLIFOS.N.w / 2 + wNO / 2;
  const cHold = V(cNO * hN, 0.5 * hN, 0).applyQuaternion(Q2).add(O2), qImp = qSuelo.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.30, 0.16, 0.10))), cImp = SUELO.clone().add(V(0, 0.36 * H0, 0)), ejeX = V(1, 0, 0);
  const poseNO = t => { const u = pr(t, T0, TB.golpe - T0), tir = sm(TB.parte, TB.parte + 0.05, t), c = cHold.clone(), q = Q2.clone();
    if (u <= 0) { q.multiply(_q.setFromEuler(new THREE.Euler(0, 0, -0.13 * tir))); c.y -= 0.10 * tir; return { c, q }; }
    const f = 0.25 * u + 0.75 * u * u; c.y -= 0.10; c.lerp(cImp, f); c.x = mx(cHold.x, cImp.x, u); c.z = mx(cHold.z, cImp.z, u); c.y += 0.25 * Math.sin(PI * u);
    q.multiply(_q.setFromEuler(new THREE.Euler(0, 0, -0.13))).slerp(qImp, sm(0.25, 1, u)); q.multiply(_q.setFromAxisAngle(ejeX, -2 * PI * e3(u * 0.94 + 0.03) * 1)); if (u > 0.985) q.copy(qImp); return { c, q }; };
  // los trozos: del golpe a su sitio con dos botes (parábolas) y un resbalón; al final, tumbados de cara al cielo: aún se lee «NO», roto
  const TRZ = []; ['N', 'O'].forEach((ch, L) => TROZOS[ch].forEach((z, i) => {
    const g = extruye(THREE, z.s, FONDO, 0.012, 0.5), m = new THREE.Mesh(g, [mR, mRoto]); m.castShadow = m.receiveShadow = true; m.visible = false; m.scale.setScalar(H0 * 1.12); G.add(m); const k = L * 20 + i, r = n => h1(k * 3.7 + n * 11.3);
    const x = R2.x[L] - cNO + z.c[0], y = z.c[1] - 0.5, a = Math.atan2(y, x) + 0.9 * (r(1) - 0.5), d = 0.025 + 0.075 * r(2) + (L && r(9) > 0.86 ? 0.35 : 0), fin = V(y + d * Math.sin(a) * 1.0 + y * 0.28, 0, x * 1.16 + d * Math.cos(a)).multiplyScalar(H0).add(SUELO); if (fin.z < 4.22) fin.z = 4.22;
    g.computeBoundingSphere(); TRZ.push({ m, ini: V(x, y, 0).multiplyScalar(H0).applyQuaternion(qImp).add(cImp), fin, h1: 0.35 + 0.95 * r(3) * r(3) + 0.25 * r(5), h2: 0.05 + 0.13 * r(7), yaw: (r(8) - 0.5) * 0.4, eje: V(Math.cos(a * 1.7 + 6 * r(10)), Math.sin(6 * r(10)), 0.3 * (r(11) - 0.5)).normalize(), vu: r(12) > 0.45 ? 1 : 2, rad: g.boundingSphere.radius * H0, inc: (r(13) - 0.5) * 0.16, inc2: (r(14) - 0.5) * 0.16 });
  }));
  const ponTrozo = (z, t) => { const s = t - TB.golpe, g = 11, y0 = z.ini.y, yf = FONDO * H0 / 2 + 0.02, v = Math.sqrt(2 * g * z.h1), ta = (v + Math.sqrt(v * v + 2 * g * Math.max(0, y0 - yf))) / g, tb = 2 * Math.sqrt(2 * z.h2 / g), tc = ta + tb; let kx, y; if (s < ta) { kx = 0.72 * s / ta; y = y0 + v * s - g * s * s / 2; } else if (s < tc) { const w = s - ta; kx = 0.72 + 0.23 * w / tb; y = yf + Math.sqrt(2 * g * z.h2) * w - g * w * w / 2; } else { kx = 0.95 + 0.05 * eO((s - tc) / 0.18); y = yf; }
    const m = z.m, u = cl(s / tc), gi = 2 * PI * z.vu * (1 - Math.pow(1 - u, 1.25)), al = Math.abs(Math.sin(gi)); m.position.set(mx(z.ini.x, z.fin.x, kx), Math.max(y, yf + al * z.rad * 0.55), mx(z.ini.z, z.fin.z, kx)); m.quaternion.copy(qImp).slerp(_q.copy(qSuelo).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(z.inc, z.inc2, z.yaw))), eO(u)); m.quaternion.multiply(_q.setFromAxisAngle(z.eje, gi)); m.visible = true; };
  const crater = await makeCrater(THREE, renderer); crater.position.set(SUELO.x, 0, Math.max(SUELO.z, 5.05)); crater.rotation.y = 0.4; crater.visible = false; G.add(crater);
  // cascotes y esquirlas
  const gC = new THREE.IcosahedronGeometry(1, 0); { const p = gC.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.7 + 0.5 * h1(Math.round(p.getX(i) * 9) + 3 * Math.round(p.getY(i) * 9) + 7 * Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } gC.computeVertexNormals(); }
  const CAS = new THREE.InstancedMesh(gC, new THREE.MeshStandardMaterial({ color: 0x4d4c4f, roughness: 0.95 }), 70); CAS.castShadow = true; CAS.frustumCulled = false; CAS.visible = false; G.add(CAS);
  const CHI = new THREE.InstancedMesh(gC, new THREE.MeshStandardMaterial({ color: 0xffd9a0, roughness: 0.4, emissive: 0xffa030, emissiveIntensity: 1.2 }), 16); CHI.frustumCulled = false; CHI.visible = false; G.add(CHI);
  const polvo = makePolvo(THREE, G, 46), mt = new THREE.Matrix4(), e1 = new THREE.Euler(), v1 = V(), v2 = V(), q1 = new THREE.Quaternion();

  function letras(t) {
    for (const m of LET) m.visible = false; const f2 = t >= TB.sale - 0.06 && t < TB.llega + 0.02, f6 = t >= TB.sale2 && t < TB.llega2 + 0.02; mX.color.copy(ROJO); mX.emissive.copy(ROJO);
    if (f2) {
      const rad = P('radioAbajo', t), tV = tVV, dr = lerp(O1, O1b, sm(TB.parte + 0.05, tVV, t)).sub(O1), kv = pr(t, tV, TB.llega - tV), sal = sm(TB.parte + 0.12, TB.parte + 0.34, t);      // sal: el «!» sube al renglón de arriba
      const bote = t > TB.parte ? 0.05 * Math.exp(-7 * (t - TB.parte)) * Math.sin(26 * (t - TB.parte)) : 0;                                                                // el tirón: el renglón da un respingo al quedarse sin peso
      for (let i = 0; i < 6; i++) { const { s, k } = entra(t, i), o = lerp(Oent, O1, s).add(dr), q = Q2.clone().multiply(_q.setFromEuler(new THREE.Euler(-0.9 * (1 - s), 0.5 * (1 - s), 0.25 * (1 - s)))); if (k <= 0) continue; let x = mx(R1.x[i], R1b.x[i], sal), y = bote, h = hA;
        if (kv > 0) { const r = cl((kv - 0.035 * (5 - i)) / 0.80), e = r * r * (1.6 - 0.6 * r); if (r >= 1) continue; h = hA * mx(1, 0.13, e * e * e); pega(LET[i], o, q, x, y, hA); const w = LET[i].position.clone().sub(rad).multiplyScalar(1 - e).add(rad); w.y += 0.35 * Math.sin(PI * e); LET[i].position.copy(w); LET[i].scale.setScalar(h); LET[i].quaternion.slerp(deCara(t), e); continue; } pega(LET[i], o, q, x, y, h); }
      { const { s, k } = entra(t, 7), h = mx(hN, hA, sal), kc = sm(TB.parte + 0.08, TB.parte + 0.30, t), a = V(R2.x[2] * hN, 0, 0).applyQuaternion(Q2).add(O2), b = V(R1b.x[6] * hA, bote * hA, 0).applyQuaternion(Q2).add(O1).add(dr), o = a.lerp(b, sal); o.y += 0.12 * Math.sin(PI * sal); o.z += 0.55 * Math.sin(PI * sal);
        if (k > 0) { mX.color.copy(ROJO).lerp(BLANCO, kc); mX.emissive.copy(mX.color); const q = Q2.clone().multiply(_q.setFromEuler(new THREE.Euler(-0.9 * (1 - s), 0.5 * (1 - s), 0.25 * (1 - s) - 0.5 * Math.sin(PI * sal)))); o.add(Oent.clone().sub(O1).multiplyScalar(1 - s)); const r = cl(kv / 0.80), e = r * r * (1.6 - 0.6 * r); if (r < 1) { LET[8].position.copy(o).lerp(rad, e); LET[8].position.y += 0.35 * Math.sin(PI * e); LET[8].quaternion.copy(q).slerp(deCara(t), e); LET[8].scale.setScalar(h * mx(1, 0.13, e * e * e)); LET[8].visible = true; } } }
      if (t < TB.golpe) { const { s, k } = entra(t, 6); if (k > 0) { const n = poseNO(t), d = Oent.clone().sub(O1).multiplyScalar(1 - s); n.q.multiply(_q.setFromEuler(new THREE.Euler(-0.9 * (1 - s), 0.5 * (1 - s), 0.25 * (1 - s)))); n.c.add(d); for (const j of [0, 1]) pega(LET[6 + j], n.c, n.q, R2.x[j] - cNO, -0.5, hN); } }
    }
    if (f6) {
      // la orden entera: en píxeles de la toma (siempre se lee) y con la distancia creciendo hasta la emisora de abajo
      const dur = TB.llega2 - TB.sale2, u = pr(t, TB.sale2, dur), an = P('antena', t), rad = P('radioAbajo', t), c = ponCam(t), pa = an.clone().project(c), pb = rad.clone().project(c), ax = (pa.x + 1) * 540, ay = (1 - pa.y) * 960, bx = (pb.x + 1) * 540, by = (1 - pb.y) * 960, da = prof(t, an), db = prof(t, rad);
      const K = [[0, ax, ay, Math.log(da), 5], [0.09, 400, ay + 330, Math.log(3.2), 48], [0.22, 497, 1475, Math.log(3.6), 100], [0.72, 505, 1500, Math.log(9), 98], [0.90, bx - 250, by + 60, Math.log(db * 0.8), 62], [1, bx, by, Math.log(db), 10]];
      let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const n = K.length, ss = (j, q) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (K[b][q] - K[a][q]) / (K[b][0] - K[a][0]); }, hh = K[i + 1][0] - K[i][0], w = cl((u - K[i][0]) / hh), H = q => { const w2 = w * w, w3 = w2 * w; return K[i][q] * (2 * w3 - 3 * w2 + 1) + hh * (w3 - 2 * w2 + w) * ss(i, q) + K[i + 1][q] * (-2 * w3 + 3 * w2) + hh * (w3 - w2) * ss(i + 1, q); };
      const d = Math.exp(H(3)), h = Math.max(4, H(4)) * d / F(c.fov), o = px(t, H(1), H(2), d), q = deCara(t, 0.30 * (1 - 2 * u), 0.10, -0.05 + 0.10 * u); for (let j = 0; j < 9; j++) pega(LET[j], o, q, RT.x[j], -0.5 + 0.05 * Math.sin(9 * u * 2 - j * 0.7) * (1 - u), h);
    }
  }
  function golpe(t) {
    const s = t - TB.golpe, ver = s >= 0 && t < TB.alza + 1; crater.visible = CAS.visible = ver; for (const z of TRZ) z.m.visible = false; polvo.abre();
    if (ver) {
      const k = eO(s / 0.09); crater.scale.set(0.25 + 0.75 * k, 1, 0.25 + 0.75 * k); crater.losas.scale.set(1, 0.05 + 0.95 * bk(s / 0.16, 2.2), 1); for (const z of TRZ) ponTrozo(z, t);
      for (let i = 0; i < 70; i++) { const r = n => h1(i * 5.3 + n * 17.7), a = 2 * PI * r(1), v = 1.0 + 2.8 * r(2), vy = 2.0 + 3.6 * r(3) * r(3) + r(4), tt = 2 * vy / 11, w = Math.min(s, tt), z = 0.018 + 0.055 * r(5) * r(5), des = s > tt ? 0.12 * v * eO((s - tt) / 0.35) : 0, d = 0.3 * r(6) + v * w * 0.55 + des; let zz = crater.position.z + d * Math.sin(a); const enAcera = zz < 4.0; v1.set(SUELO.x + d * Math.cos(a), Math.max((enAcera ? 0.15 : 0) + z * 0.5, vy * w - 5.5 * w * w + 0.04), zz); e1.set(9 * w * r(7), 11 * w * r(8), 7 * w); CAS.setMatrixAt(i, mt.compose(v1, q1.setFromEuler(e1), v2.setScalar(z))); } CAS.instanceMatrix.needsUpdate = true;
      const c = cam; for (let i = 0; i < 42; i++) { const r = n => h1(i * 3.1 + n * 23.9 + 4), a = 2 * PI * (i + r(1)) / 42, vv = (i % 3 ? 1.5 : 0.55) * (0.6 + 0.8 * r(2)), d = vv * (1 - Math.exp(-4.2 * s)) + 0.2, sube = i % 3 ? 0.35 * r(3) : 1.2 * r(3), dur = 0.9 + 0.7 * r(4); const tam = (0.35 + 0.5 * r(5)) * (0.5 + 1.9 * (1 - Math.exp(-3 * s))); v1.set(SUELO.x + d * Math.cos(a) + 0.25 * s, 0.42 * tam + sube * (1 - Math.exp(-3 * s)) + 0.1 * s, crater.position.z + d * Math.sin(a) - 0.1 * s); polvo.pon(v1, tam, 6.3 * r(6) + 0.6 * s * (r(7) - 0.5), 0.75 * sm(0, 0.03, s) * Math.pow(cl(1 - s / dur), 1.3), c); }
    }
    polvo.cierra(); const c = t - TB.parte; CHI.visible = c > 0 && c < 0.32; if (CHI.visible) { const o = V(-0.1 * hN, 0.98 * hN, 0.1).applyQuaternion(Q2).add(O2); for (let i = 0; i < 16; i++) { const r = n => h1(i * 7.7 + n * 13.1), a = 2 * PI * r(1); v1.set((r(3) - 0.5) * 2.2 * hN + Math.cos(a) * 2.6 * c * r(2), 1.8 * r(4) * c + Math.sin(a) * 1.5 * c, 1.6 * c * r(5)).applyQuaternion(Q2).add(o); v1.y -= 5 * c * c; CHI.setMatrixAt(i, mt.compose(v1, q1.setFromEuler(e1.set(20 * c, 9 * i, 0)), v2.setScalar((0.022 + 0.035 * r(6)) * cl(1.3 - c / 0.3)))); } CHI.instanceMatrix.needsUpdate = true; }
  }

  // ================================================================== LOS ANILLOS DE LA VOZ
  const AN = makeAnillos(THREE, G, 90), AR = makeAnillos(THREE, G, 170, PI / 4), ZE = V(0, 0, 1);
  const aro = (p, dir, r, c, g, q2) => { q1.setFromUnitVectors(ZE, v2.copy(dir).normalize()); if (q2) q1.multiply(q2); AN.pon(mt.compose(p, q1, v2.setScalar(r)), c, g); };
  // cerca (frases 4–6): salen de la punta hacia la izquierda, hacia el dron y hacia arriba. Marco fijo de la toma de la frase 5
  const cF = (() => { const c = ponCam(T.comunicar); return { r: V(1, 0, 0).applyQuaternion(c.quaternion), u: V(0, 1, 0).applyQuaternion(c.quaternion), f: V(0, 0, -1).applyQuaternion(c.quaternion) }; })(), enF = (x, y, z) => cF.r.clone().multiplyScalar(x).addScaledVector(cF.u, y).addScaledVector(cF.f, -z);
  const CAMI = s => enF(-0.70 * s, 0.10 * s, 0.62 * s), DIRE = s => enF(-0.70, 0.10, 0.62 + 0.25), RADI = s => 0.016 + 0.150 * Math.pow(s, 0.85), VELO = 0.62, PASO = 0.15;     // s: metros recorridos (≈)
  const nace = []; for (let i = 0; i < 3; i++) nace.push(TB.pulsa1 + 0.05 + i * 0.27); for (let q = nace[2] + 0.42; q < TB.ondas - 0.05; q += 0.27) nace.push(q); for (let q = TB.ondas; q < TB.suelta; q += PASO) nace.push(q);
  const nace2 = []; for (let q = TB.pulsa2 + 0.03; q < TB.sale2 - 0.02; q += q < T.dure ? PASO * 1.15 : 0.30) nace2.push(q);
  // recorrido de un anillo: velocidad constante; al soltar (sin pulso detrás) se frenan y se quedan temblando hasta que se rompen (TB.tira)
  const FR = 0.55, reco = (t, b) => { const lib = Math.min(t, TB.suelta) - b, fr = Math.max(0, t - TB.suelta); return VELO * (lib + FR * (1 - Math.exp(-fr / FR)) * 0.62); };
  const caen = []; for (let i = 0, q = TB.tira + 0.42; q < TB.pulsa2 - 0.42; q += 0.36, i++) caen.push(q);
  function cerca(t) {
    if (t > TB.pulsa1 && t < TB.tira) { const a = P('antena', t); for (const b of nace) { if (b > t) break; const s = reco(t, b); if (s > 1.9) continue; const fr = sm(TB.suelta + 0.15, TB.tira, t), p = CAMI(s).add(a), tb = 0.10 * fr * Math.sin(42 * t + b * 9); aro(p, DIRE(s), RADI(s) * bk((t - b) / 0.16, 1.4), AZUL.map((c, j) => mx(c, GRIS[j], 0.55 * fr)), 1, q1.clone().setFromEuler(new THREE.Euler(tb, 0.7 * tb, 0))); } }
    if (t >= TB.tira && t < TB.tira + 1.5) for (let n = 0; n < nace.length; n++) { const b = nace[n], s = reco(TB.tira, b); if (s > 1.9) continue; const a = P('antena', TB.tira), tt = t - TB.tira - 0.045 * Math.max(0, 6 - (nace.length - 1 - n)) * 0.5; const p = CAMI(s).add(a), r = RADI(s), qb = new THREE.Quaternion().setFromUnitVectors(ZE, DIRE(s).normalize()), col = AZUL.map((c, j) => mx(c, GRIS[j], 0.55));
      if (tt < 0) { aro(p, DIRE(s), r, col, 1); continue; }
      for (let j = 0; j < 8; j++) { const q = m => h1(n * 31 + j * 7.3 + m * 13.7), ang = (j + 0.5) * PI / 4, w = V(Math.cos(ang), Math.sin(ang), 0).applyQuaternion(qb), c = p.clone().addScaledVector(w, tt * (0.10 + 0.32 * q(1)) * (0.4 + r * 3)); c.addScaledVector(enF(0, 0, 1), tt * 0.35 * (q(2) - 0.4)); c.y -= 3.6 * tt * tt * (0.85 + 0.3 * q(3)) - 0.10 * tt * q(4); const gq = new THREE.Quaternion().setFromAxisAngle(V(q(5) - 0.5, q(6) - 0.5, q(7) - 0.5).normalize(), tt * (4 + 9 * q(8)));
        const base = qb.clone().multiply(_q.setFromAxisAngle(ZE, ang)), cen = V(1, 0, 0).applyQuaternion(base).multiplyScalar(r), qf = gq.clone().multiply(base), off = V(-0.97, 0, 0).applyQuaternion(qf).multiplyScalar(r); AR.pon(mt.compose(c.add(cen).add(off), qf, v2.setScalar(r)), col, 1); } }
    // «tu voz no sale»: sigue hablando y solo salen medios anillos grises que se caen nada más nacer
    for (let n = 0; n < caen.length; n++) { const tt = t - caen[n]; if (tt < 0 || tt > 1.25) continue; const a = P('antena', caen[n]), s = 0.10 + 0.10 * eO(tt / 0.22), ca = Math.max(0, tt - 0.20), p = CAMI(s).add(a); p.y -= 2.6 * ca * ca; p.addScaledVector(cF.r, -0.10 * ca); const r = 0.07 * bk(tt / 0.2, 1.2), qb = new THREE.Quaternion().setFromUnitVectors(ZE, DIRE(s).normalize()); qb.multiply(_q.setFromEuler(new THREE.Euler(2.2 * ca * (n % 2 ? 1 : -1), 1.5 * ca, -2.4 * ca * (n % 2 ? 1 : -1)))); for (let j = 0; j < 3 + n % 2; j++) AR.pon(mt.compose(p, qb.clone().multiply(_q.setFromAxisAngle(ZE, 0.6 + n * 1.3 + j * PI / 4)), v2.setScalar(r)), GRIS, 1); }
    if (t > TB.pulsa2 && t < TB.sale2 + 1.2) { const a = P('antena', t), g = 1 - sm(TB.sale2 + 0.1, TB.sale2 + 0.7, t); for (const b of nace2) { if (b > t) break; const s = VELO * (t - b); if (s > 1.9) continue; aro(CAMI(s).add(a), DIRE(s), RADI(s) * bk((t - b) / 0.16, 1.4), AZUL, g); } }
  }
  // el golpe verde de «recibido»: tres anillos que se abren alrededor de la emisora de abajo, de cara al dron
  function recibido(t, t0, rM, g0) { if (t < t0 || t > t0 + 0.95) return; const p = P('radioAbajo', t), d = ponCam(t).position.clone().sub(p).normalize(); p.addScaledVector(d, 0.35); for (let i = 0; i < 3; i++) { const k = (t - t0 - 0.11 * i) / 0.62; if (k <= 0 || k >= 1) continue; aro(p, d, rM * (0.10 + 0.90 * eO(k)) * (1 - 0.12 * i), VERDE, g0 * (1 - k * k * k)); } }

  // ================================================================== LA CIUDAD: DE LA ANTENA A LA TORRE
  const PUNTA = P('repeAlto', TB.repite).clone(), tV = mx(TB.alza, TB.repite, 0.62), tK = TB.gira - 0.1;
  const cu = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L7 = [P('antena', TB.alza).clone(), V(8, 21, 4.6), V(20, 27, 3.5), V(28, 31, 3), V(45, 37, 2), V(100, 50, -8), PUNTA];     // por fuera de la torre que arde (z > 0) y por encima de las casas
  // ================================================================== EL CANDADO, LA LLAVE Y LA ONDA
  const candado = makeCandado(THREE, tex), CG = new THREE.Group(); CG.add(candado); G.add(CG); const yCan = REPE.y + 12.6, CEN = V(REPE.x - 5.4, yCan, REPE.z + 3.4), YAW = -PI / 2 - 0.66, CAB = -0.20;           // la cara mira al dron, un poco a la izquierda y hacia arriba (coge sol)
  const pivote = CEN.clone().add(V(0, candado.alto, 0)); candado.position.set(0, -candado.alto, 0); CG.position.copy(pivote); const qCan = new THREE.Quaternion().setFromEuler(new THREE.Euler(CAB, YAW, 0, 'YXZ')); CG.quaternion.copy(qCan);
  const cadena = makeCadena(THREE, [[-5.4, -0.55, 3.4], [-4.9, 0.25, 4.3], [-2.4, 1.5, 3.1], [0.6, 2.3, 1.5], [1.5, 2.5, 0], [0.7, 2.4, -1.3], [-1.6, 1.7, -0.6], [-4.5, 0.3, 1.9]].map(q => V(REPE.x + q[0], pivote.y + q[1], REPE.z + q[2]))); G.add(cadena);
  const llave = makeLlave(THREE); G.add(llave); const LL = LLAVE.L, SIL = LLAVE.sil, nS = SIL.length - 1, METE = 3.25, HOLG = 1.3, tDib = TB.llave, tSol = TB.llave + 0.24, tMet = TB.llave + 0.36, ROLL0 = -0.42;
  const vaiven = t => 0.010 * Math.sin(1.3 * t) + (t > TB.gira ? 0.016 * Math.exp(-3 * (t - TB.gira)) * Math.sin(17 * (t - TB.gira)) : 0) + (t > TB.abierto ? 0.05 * Math.exp(-3 * (t - TB.abierto)) * Math.sin(13 * (t - TB.abierto)) : 0);
  const boca = t => { CG.quaternion.copy(qCan).multiply(_q.setFromAxisAngle(ZE, vaiven(t))); CG.updateMatrixWorld(true); return { p: V(0, 0, candado.D / 2 + 0.05).applyMatrix4(candado.matrixWorld), n: V(0, 0, 1).transformDirection(candado.matrixWorld) }; };
  const giro = t => { const k = pr(t, TB.gira, 0.36); return k <= 0 ? 0 : (PI / 2) * bk(k, 1.3); };
  // marco de la llave: X hacia la cerradura; rodada para que se vean la silueta y los dientes; gira 90° sobre su eje
  function poseLlave(t) { const b = boca(t), X = b.n.clone().negate(), km = pr(t, tMet, TB.gira - 0.03 - tMet), e = km * km * (1.35 - 0.35 * km), d = mx(-HOLG, METE, e), Y = UP.clone().addScaledVector(X, -UP.dot(X)).normalize(), Z = X.clone().cross(Y); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).multiply(_q.setFromAxisAngle(ejeX, ROLL0 + giro(t))); return { p: b.p.clone().addScaledVector(X, d), q, X }; }
  const J0 = (() => { const k = poseLlave(tDib); return V(-LL, 0, 0).applyQuaternion(k.q).add(k.p); })();
  const W8 = [px(tK, -320, 1180, 78), px(tK, -60, 1010, 112), px(tK, 90, 905, 140)], nA = 150, nT = nA + nS, tubo = makeTubo(THREE, nT, 10, oro(THREE, { metalness: 0.45, emissiveIntensity: 0.42 })); G.add(tubo); const PT = Array.from({ length: nT + 1 }, () => V()), RT8 = new Float32Array(nT + 1);
  const C7 = cu(L7), D7 = 1.5;
  const camino8 = t => { const k = poseLlave(t), J = V(-LL, 0, 0).applyQuaternion(k.q).add(k.p); return { J, k, c: cu([...W8, J]) }; };
  const DV = V(178, 51, -16).sub(ponCam(tK).position).normalize();
  function onda(t, c8) {
    tubo.visible = t > TB.tono && t < T.y9 + 0.75; if (!tubo.visible) return;
    const { J, k, c } = c8, head = pr(t, TB.tono, 0.60) * 1.0, kM = e3(pr(t, tDib, 0.30)), fl = 1 - sm(tSol + 0.06, tSol + 0.24, t), lat = V(0, 1, 0), nA1 = nA, fin = poseLlave(tDib), sal = 11 * t;
    const punta = fin.p.clone(), dir = punta.clone().sub(J0);
    for (let i = 0; i <= nT; i++) { let p, d; const g = i / nT; if (i <= nA1) { const u = i / nA1; p = c.getPoint(u); d = p.distanceTo(cT.position); const am = 0.78 * (d / 165) * (1 - sm(0.93, 1, u) * kM); p.addScaledVector(lat, am * Math.sin(38 * u * 1.0 - sal)); RT8[i] = 0.36 * d / 165; }
      else { const j = i - nA1, u = j / nS, w = J.clone().addScaledVector(dir, u); w.y += 0.78 * (1 + 1.6 * kM * (1 - kM) * 2) * Math.sin(38 + 38 * 0.42 * u - sal); if (kM > 0) { const s = SIL[j], o = V(s[0], s[1], 0).applyQuaternion(k.q).add(k.p); w.lerp(o, kM); w.addScaledVector(DV, -2.2 * Math.sin(PI * kM) * Math.sin(u * 19)); } p = w; RT8[i] = mx(0.36, 0.26, kM) * fl; }
      // el frente que avanza: lo que aún no ha llegado se recoge en la cabeza
      PT[i].copy(p); if (g > head) { const h = Math.max(1, Math.floor(head * nT)); if (i > h) { PT[i].copy(PT[h]); RT8[i] = 0; } } }
    tubo.pon(PT, RT8, DV);
  }
  function lejos(t, cam) {
    const ver = t > TB.alza - 0.9 && t < T.y9 + 0.75; llave.visible = false; tubo.visible = false; const kC = bk(pr(t, T.mientras2 - 0.08, 0.34), 1.5); CG.visible = cadena.visible = ver && kC > 0.01; if (!ver) return; CG.scale.setScalar(Math.max(0.01, kC)); cadena.scale.setScalar(Math.max(0.01, kC)); cadena.position.copy(pivote).multiplyScalar(1 - kC);      // el candado sale con «Mientras»: antes, la torre repite la voz sin nada que la tape
    const ab = pr(t, TB.abierto, 0.16), verde = pr(t, TB.abierto, 0.22); candado.set({ bombin: -ROLL0 - giro(t), abre: ab <= 0 ? 0 : bk(ab, 2.4), verde }); const c8 = t > TB.tono - 0.05 ? camino8(t) : null;
    if (c8) { ponCam(t); onda(t, c8); const ks = pr(t, tSol, 0.17); if (ks > 0) { llave.visible = true; llave.position.copy(c8.k.p); llave.quaternion.copy(c8.k.q); llave.scale.set(1, 1, 0.12 + 0.88 * bk(ks, 1.8)); } }
    // la fila de anillos: cruza la ciudad (7) y, al final, acompaña a la onda dorada (8)
    for (let b = TB.alza - 0.02; b < T.y9; b = b < TB.tono - 0.67 ? b + 0.12 : b < TB.tono ? TB.tono + 0.02 : b + 0.30) { if (b > t) break; const m8 = b < TB.tono ? 0 : 1; const dur = D7, u = (t - b) / dur; if (u >= 1) continue; const p = C7.getPoint(u), tg = C7.getTangent(u); let pxr = mx(185, 38, Math.pow(u, 0.65));
      if (m8 > 0 && c8) { const p8 = c8.c.getPoint(u * 0.98), t8 = c8.c.getTangent(u * 0.98); p.lerp(p8, m8); tg.lerp(t8, m8); pxr = mx(pxr, 78, m8); }
      const d = prof(t, p); if (d < 1) continue; const cierra = m8 > 0.5 ? 1 - sm(0.70, 0.86, u) : 1 - 0.75 * sm(0.93, 1, u); aro(p, tg.normalize().addScaledVector(ponCam(t).getWorldDirection(v1), 0.55), Math.min(pxr * d / F(cT.fov), 0.02 + 6 * u) * cierra, AZUL, 1); }
    // la torre los reparte: coronas que se abren desde la punta, y una fila que baja al otro camión
    const corona = (b, rM, dur, c) => { const k = (t - b) / dur; if (k <= 0 || k >= 1) return; const n = UP.clone().addScaledVector(DV, -0.62); aro(PUNTA, n, rM * (0.05 + 0.95 * eO(k * 0.9) / eO(0.9)), c, 0.50 * (1 - k * k * k)); };
    for (let i = 0; i < 4; i++) corona(TB.repite + 0.02 + i * 0.24, 13.5, 1.05, AZUL);
    for (let i = 0; i < 4; i++) corona(TB.abierto + 0.08 + i * 0.17, 10.5, 0.85, i % 2 ? AZUL : VERDE);
    const o = P('otro', t); if (t > TB.repite && t < TB.tono + 1.2) for (let i = 0; i < 9; i++) { const u = (t - TB.repite - 0.05 - 0.12 * i) / 0.95; if (u <= 0 || u >= 1) continue; const p = PUNTA.clone().lerp(o, u); p.y += 11 * Math.sin(PI * u); p.z += 7 * Math.sin(PI * u); const d = prof(t, p); aro(p, o.clone().sub(PUNTA).addScaledVector(DV, 30), mx(46, 74, u) * d / F(cT.fov), AZUL, 1); }
  }
  let ult = null;
  function set(t, c) {
    c = c || cam; ult = t; const antes = t < TB.sale - 0.1, tras = t > T.y9 + 0.8; G.visible = !(antes || tras); if (!G.visible) return;
    letras(t); golpe(t); AN.abre(); AR.abre(); cerca(t); recibido(t, TB.llega, 0.44, 0.62); recibido(t, TB.llega2, 0.9, 0.8); lejos(t, c); AN.cierra(); AR.cierra();      // recibido: pequeño y corto, no tapa al de la bomba, que es quien mueve la palanca
  }
  function donde(n, t) {
    if (n === 'ahora') return O1.toArray(); if (n === 'no') return (t < TB.golpe ? poseNO(t).c : V(SUELO.x, 0.2, SUELO.z)).toArray(); if (n === 'orden') return LET[4].position.toArray();
    if (n === 'candado') return CEN.toArray(); if (n === 'cerradura') return boca(t).p.toArray(); if (n === 'punta') return PUNTA.toArray(); if (n === 'llave') { const k = poseLlave(t); return V(-LL * 0.62, 0, 0).applyQuaternion(k.q).add(k.p).toArray(); } if (n === 'onda') return camino8(t).c.getPoint(0.8).toArray(); return null;
  }
  return { G, set, donde, dbg: { LET, TRZ, crater, candado, llave, tubo } };
}
