// ---------------------------------------------------------------- «Intento 200» (sin voz; ~25 s; color cálido de cine). LA HISTORIA Y LA LUZ.
// Un chaval intenta un kickflip escaleras abajo en una plaza; se cae una y otra vez (el contador de arriba sube) mientras pasa la tarde, la noche, la
// lluvia y el amanecer; los amigos se aburren y se van. En el intento 200, al amanecer, lo clava; la cámara da una vuelta entera a su alrededor y los
// amigos, que volvían, gritan. Frase final: «EL INTENTO 200 / SOLO LO VE QUIEN HACE / LOS 199 ANTERIORES.»
let TL = {};
// la luz del día que pasa: tarde dorada, puesta de sol, anochecer, noche, lluvia, alba y amanecer (el sol se pone por el oeste, +x, y sale por el este, −x)
Object.assign(MOODS, {
  oro: { zen: 0x2f62b0, hor: 0xffb478, gnd: 0x6a5a50, sunD: [0.74, 0.17, -0.5], sunC: 0xffc890, sunS: 1.0, stars: 0.0, clouds: 0.55, fogC: 0xf0b48a, fogD: 0.0032,
    key: [0xffb874, 3.4], keyD: [0.74, 0.2, -0.5], fill: [0x8fa4e8, 0.3], hemi: [0xffd9bb, 0x5e4a3c, 0.5], env: 0.55, exp: 1.0 },
  ocaso: { zen: 0x2c3a72, hor: 0xff8a5a, gnd: 0x4a3a44, sunD: [0.8, 0.04, -0.45], sunC: 0xff8c50, sunS: 1.2, stars: 0.0, clouds: 1.0, fogC: 0xd88a72, fogD: 0.0045,
    key: [0xff9a5c, 2.2], keyD: [0.8, 0.09, -0.45], fill: [0x7a7ad8, 0.32], hemi: [0xffb898, 0x3e3240, 0.5], env: 0.5, exp: 1.0 },
  azul: { zen: 0x101a3e, hor: 0x5a5a8e, gnd: 0x1c1a24, sunD: [0.8, -0.08, -0.45], sunC: 0xff7a50, sunS: 0.25, stars: 0.3, clouds: 0.5, fogC: 0x3a3c5e, fogD: 0.006,
    key: [0x8a9ae0, 0.5], keyD: [0.3, 0.7, -0.5], fill: [0x5a6ab8, 0.18], hemi: [0x5a6aa8, 0x1a1820, 0.32], env: 0.25, exp: 1.0 },
  noche2: { zen: 0x040814, hor: 0x16203c, gnd: 0x07080c, sunD: [0.36, 0.40, -0.84], sunC: 0xdbe6ff, sunS: 0.5, stars: 1.0, clouds: 0.0, fogC: 0x0d1428, fogD: 0.007,
    key: [0x8fa6ff, 0.32], keyD: [0.36, 0.6, -0.7], fill: [0x4a6aa8, 0.05], hemi: [0x24345a, 0x0a0b10, 0.14], env: 0.1, exp: 1.0 },
  lluvia: { zen: 0x070a12, hor: 0x1e2430, gnd: 0x07080c, sunD: [0.36, 0.40, -0.84], sunC: 0x9aa6c0, sunS: 0.0, stars: 0.0, clouds: 0.0, fogC: 0x1a202c, fogD: 0.022,
    key: [0x9aa8c8, 0.22], keyD: [0.2, 0.8, -0.4], fill: [0x5a6a88, 0.06], hemi: [0x2a3446, 0x0a0b10, 0.2], env: 0.18, exp: 1.0 },
  alba: { zen: 0x2a4a86, hor: 0xe8a8b8, gnd: 0x4a4250, sunD: [-0.86, -0.02, 0.4], sunC: 0xffb0a0, sunS: 0.6, stars: 0.0, clouds: 0.9, fogC: 0xb8a6c0, fogD: 0.005,
    key: [0xc8b0e0, 0.9], keyD: [-0.5, 0.6, 0.4], fill: [0x8aa0e0, 0.3], hemi: [0xd8c8e8, 0x4a4250, 0.5], env: 0.45, exp: 1.0 },
  amanecer: { zen: 0x4a7ac0, hor: 0xffc898, gnd: 0x6a5a50, sunD: [-0.86, 0.1, 0.42], sunC: 0xffd2a0, sunS: 1.15, stars: 0.0, clouds: 0.8, fogC: 0xf0c8a8, fogD: 0.004,
    key: [0xffc890, 3.0], keyD: [-0.86, 0.16, 0.42], fill: [0x9ab0ee, 0.35], hemi: [0xffe2c8, 0x5e4e44, 0.6], env: 0.6, exp: 1.0 },
});
async function buildScene() {
  TL = { end: END };
  const G = new THREE.Group(); scene.add(G); S.G = G;
  buildPlaza(G); buildCast(G); buildRain(G);
  S.flow = [];
  envAll(scene); nightify(scene); NIGHT.on = true;
  NIGHT.zones.lamps = t => S.lampK ?? 0; NIGHT.zones.win = t => S.winK ?? 0; NIGHT.zones.shop = t => S.shopK ?? 0;
}
// el estado de la escena en un instante: luz (mezcla de ambientes), farolas y ventanas, mojado del suelo, y lo que hace cada uno
function stageAt(t, st) { NOW = t; const sh = shotAt(t); S.shot = sh;
  const m = typeof sh.mood === 'function' ? sh.mood(t - sh.t0) : (sh.mood || { oro: 1 }); moodMix(m); S.shR = sh.shR || 0; S.shC = sh.shC ? _v(...sh.shC) : null; lightsAt(st.l, st.p.distanceTo(st.l));
  const fv = (v, d = 0) => typeof v === 'function' ? v(t - sh.t0) : (v ?? d); S.lampK = fv(sh.lamps); S.winK = fv(sh.wins); S.shopK = fv(sh.shops);
  post.uniforms.ca.value = 0.05; post.uniforms.vig.value = 0.3; post.uniforms.bloom.value = 0.16; post.uniforms.mbk.value = sh.mb ?? 0.8;
  animAt(t, sh, st); rainAt(t, sh.rain ? (typeof sh.rain === 'function' ? sh.rain(t - sh.t0) : sh.rain) : 0, sh.wet ? (typeof sh.wet === 'function' ? sh.wet(t - sh.t0) : sh.wet) : 0);
  wetPerson(CAST.A, sh.wetA ?? 0); }
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
