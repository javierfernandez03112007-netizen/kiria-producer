// Kit de REALISMO de Bomberados (three.js r170). Lo importa cualquier escena:
//   import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
// Lee los assets de bomberados/plantillas/realismo/cache/ (los baja preparar.sh; no están en el repo).
//   await R.entorno(renderer, scene, { hdri: 'wide_street_01' })  → luz y cielo de una foto HDRI real + sol con sombras
//   R.pbr('asfalto', { rep: [8, 8] })                              → material PBR (color, normal, rugosidad, AO)
//   await R.objeto('fire_hydrant')                                → objeto escaneado de calle (glTF)
//   await R.cargarCuerpos()                                       → una vez, antes de crear personas
//   const b = R.bombero({ era: true }); b.posar('agachado'); scene.add(b.G)
//   const c = R.curioso({ seed: 3 });  c.posar('movil');      scene.add(c.G)
//   R.autobomba()                                                 → autobomba de 8,5 m, de chapa roja con persianas
// Ver README.md (uso, poses, tiempos de render con SwiftShader).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CACHE = new URL('./cache/', import.meta.url).href;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ------------------------------------------------------------------ renderer recomendado
// Tono neutro (Khronos PBR Neutral, el mismo neutral() de flashcards.js), sin desenfoque, sin bloom, sombras suaves.
export function prepararRenderer(renderer, { exposicion = 1.0 } = {}) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposicion;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

// ------------------------------------------------------------------ ENTORNO: HDRI + sol
// La foto HDRI da el cielo, el color de la luz y los reflejos. El sol se recorta del HDRI (si no, saldría dos veces) y se
// pone como DirectionalLight con sombras en la misma dirección en que está en la foto.
export async function entorno(renderer, scene, o = {}) {
  const { hdri = 'wide_street_01', fondo = true, rotacion = 0, intensidad = 1, sol = 1, recorte = 24, sombraTam = 30, sombraRes = 2048 } = o;
  const tex = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(`${CACHE}ph/hdri/${hdri}_2k.hdr`);
  const { width: W, height: H, data } = tex.image;
  // el píxel más brillante = el sol; se recorta del HDRI y su energía (irradiancia) pasa a la DirectionalLight
  let best = -1, bi = 0;
  for (let i = 0; i < W * H; i++) { const l = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722; if (l > best) { best = l; bi = i; } }
  const px = bi % W, py = Math.floor(bi / W), E = [0, 0, 0];
  for (let y = 0; y < H; y++) {
    const dOm = (2 * Math.PI / W) * (Math.PI / H) * Math.cos((0.5 - (y + 0.5) / H) * Math.PI);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, m = Math.max(data[i], data[i + 1], data[i + 2]);
      if (m > recorte) { const k = recorte / m; for (let c = 0; c < 3; c++) { E[c] += data[i + c] * (1 - k) * dOm; data[i + c] *= k; } }
    }
  }
  const Emax = Math.max(...E, 1e-6), sunCol = new THREE.Color(E[0] / Emax, E[1] / Emax, E[2] / Emax);
  const Elum = E[0] * 0.2126 + E[1] * 0.7152 + E[2] * 0.0722;
  tex.needsUpdate = true;
  // dirección (convención equirectangular de three.js: u = atan(z, x)/2π + 0.5; la fila 0 es lo de arriba)
  const u = (px + 0.5) / W, v = 1 - (py + 0.5) / H;
  const phi = (u - 0.5) * 2 * Math.PI, th = (v - 0.5) * Math.PI;
  const dir = V(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi));
  dir.applyAxisAngle(V(0, 1, 0), rotacion);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(tex).texture; pm.dispose();
  scene.environment = env; scene.environmentIntensity = intensidad;
  scene.environmentRotation.set(0, rotacion, 0);
  if (fondo) { scene.background = tex; scene.backgroundRotation.set(0, rotacion, 0); scene.backgroundBlurriness = 0; scene.backgroundIntensity = intensidad; }
  const L = new THREE.DirectionalLight(sunCol, sol * Elum / (sunCol.r * 0.2126 + sunCol.g * 0.7152 + sunCol.b * 0.0722));
  L.position.copy(dir).multiplyScalar(60); L.castShadow = true;
  L.shadow.mapSize.set(sombraRes, sombraRes);
  const c = L.shadow.camera; c.left = c.bottom = -sombraTam / 2; c.right = c.top = sombraTam / 2; c.near = 1; c.far = 160;
  L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = 3;
  scene.add(L); scene.add(L.target);
  return { sol: L, dir, irradiancia: Elum, hdr: tex, env, seguir(p) { L.target.position.copy(p); L.position.copy(p).addScaledVector(dir, 60); } };
}

// ------------------------------------------------------------------ MATERIALES PBR (Poly Haven, 1k)
const TL = new THREE.TextureLoader(), TEX = {}, PEND = [];
// espera a que estén cargadas todas las texturas pedidas (llamarlo antes de marcar la escena como lista)
export async function listo() { await Promise.all(PEND); }
function tex(nombre, mapa, srgb, rep) {
  const k = `${nombre}/${mapa}`;
  if (!TEX[k]) {
    let ok; PEND.push(new Promise(r => { ok = r; }));
    const t = TL.load(`${CACHE}ph/tex/${nombre}/${mapa}.jpg`, () => { ok(); TEX[k]._clones.forEach(c => { c.needsUpdate = true; }); }, undefined, () => ok());
    t._clones = [];
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    TEX[k] = t;
  }
  const t = TEX[k].clone(); t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; TEX[k]._clones.push(t); return t;
}
// nombres: asfalto, acera, baldosa, fachada, fachada2, ladrillo, hierba, tierra, metal, chapa, tela_traje, vaquero, cuero, hormigon
export function pbr(nombre, o = {}) {
  const rep = o.rep || [1, 1];
  const m = new THREE.MeshStandardMaterial({
    map: o.sinColor ? null : tex(nombre, 'diff', true, rep), normalMap: tex(nombre, 'nor', false, rep),
    roughnessMap: tex(nombre, 'rough', false, rep), aoMap: o.ao === false ? null : tex(nombre, 'ao', false, rep),
    color: o.color !== undefined ? new THREE.Color(o.color) : new THREE.Color(1, 1, 1),
    roughness: o.rough ?? 1, metalness: o.metal ?? 0, normalScale: new THREE.Vector2(o.normal ?? 1, o.normal ?? 1),
  });
  if (o.aoInt !== undefined) m.aoMapIntensity = o.aoInt;
  return m;
}
// UV en metros para cajas y planos (así rep = metros por baldosa de textura): uvMundo(geo, 1.5)
export function uvMundo(geo, metros = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, a / metros, b / metros);
  }
  uv.needsUpdate = true; return geo;
}

// ------------------------------------------------------------------ OBJETOS ESCANEADOS (Poly Haven glTF)
// fire_hydrant, street_lamp_01, concrete_road_barrier, metal_trash_can, utility_box_01, modular_street_seating, power_box_01, potted_plant_02
const GL = new GLTFLoader(), MOD = {};
export async function objeto(nombre) {
  if (!MOD[nombre]) MOD[nombre] = GL.loadAsync(`${CACHE}ph/models/${nombre}/${nombre}.gltf`);
  const g = (await MOD[nombre]).scene.clone(true);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ------------------------------------------------------------------ TELA: normal de trama + arrugas (lienzo)
let _arrugas = null;
function normalArrugas() {     // pliegues alargados (ruido anisótropo) → normal map que se repite
  if (_arrugas) return _arrugas;
  const N = 512, h = new Float32Array(N * N);
  for (let o = 0; o < 5; o++) {
    const f = 3 << o, a = 1 / (1 << o);
    const ph = Array.from({ length: 6 }, (_, i) => [rnd(o * 13 + i) * 6.28, rnd(o * 7 + i + 50) * 6.28, 0.6 + rnd(o * 3 + i + 9) * 0.8]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0; const u = x / N * 6.2832, v = y / N * 6.2832;
      for (const [p, q, k] of ph) s += Math.sin(u * f * k * 0.35 + Math.sin(v * f * 0.5 + p) * 1.3 + q) * Math.cos(v * Math.round(f * 0.35) + p);
      h[y * N + x] += s * a;
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); const im = x.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) {
    const dx = h[y * N + (X + 1) % N] - h[y * N + (X + N - 1) % N], dy = h[((y + 1) % N) * N + X] - h[((y + N - 1) % N) * N + X];
    const k = 0.9, nx = -dx * k, ny = -dy * k, l = Math.hypot(nx, ny, 1), i = (y * N + X) * 4;
    im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  _arrugas = new THREE.CanvasTexture(c); _arrugas.wrapS = _arrugas.wrapT = THREE.RepeatWrapping; _arrugas.anisotropy = 4;
  return _arrugas;
}
// tela: trama de Poly Haven (tela_traje / vaquero / cuero) + arrugas grandes mezcladas en el shader
function tela(o) {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(o.color), roughness: o.rough ?? 0.9, metalness: o.metal ?? 0,
    normalMap: tex(o.trama || 'tela_traje', 'nor', false, [o.rep || 22, o.rep || 22]),
    normalScale: new THREE.Vector2(o.trNormal ?? 0.8, o.trNormal ?? 0.8),
    roughnessMap: o.trama === 'cuero' ? tex('cuero', 'rough', false, [o.rep || 22, o.rep || 22]) : null,
  });
  if (o.mapa) m.map = tex(o.trama || 'tela_traje', 'diff', true, [o.rep || 22, o.rep || 22]);
  const arr = normalArrugas(), ka = o.arrugas ?? 0.55, rep = o.repArrugas ?? 7, banda = !!o.bandas;
  m.onBeforeCompile = s => {
    s.uniforms.tArr = { value: arr }; s.uniforms.uKa = { value: ka }; s.uniforms.uRep = { value: rep };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBand; varying float vBand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand = aBand;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tArr; uniform float uKa, uRep; varying float vBand;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 a = texture2D(tArr, vNormalMapUv * uRep / ${(o.rep || 22).toFixed(1)}).xyz * 2.0 - 1.0; a.xy *= uKa;
          normal = normalize(normal + tbn * vec3(a.xy, 0.0)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bandY = 0.0, bandS = 0.0;
        ${banda ? `if (vBand < 0.026) { if (vBand < 0.0095) { diffuseColor.rgb = vec3(0.62, 0.64, 0.66); bandS = 1.0; } else { diffuseColor.rgb = vec3(0.78, 0.86, 0.06); bandY = 1.0; } }` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, bandS); roughnessFactor = mix(roughnessFactor, 0.7, bandY);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.55, bandS);');
  };
  m.customProgramCacheKey = () => `tela${banda}${ka}${rep}${o.rep || 22}`;
  return m;
}

// ------------------------------------------------------------------ PERSONAS (MakeHuman CC0, esqueleto de 74 huesos)
const CUERPOS = {};
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export async function cargarCuerpos(lista = ['hombre', 'hombre_ancho', 'hombre_alto', 'mujer']) {
  await Promise.all(lista.map(async n => {
    if (CUERPOS[n]) return;
    const d = await (await fetch(`${CACHE}mh_${n}.json`)).json();
    CUERPOS[n] = { ...d, pos: dec(d.pos, Float32Array), nor: dec(d.nor, Float32Array), uv: dec(d.uv, Float32Array),
      si: dec(d.si, Uint16Array), sw: dec(d.sw, Float32Array), reg: dec(d.reg, Uint8Array), idx: dec(d.idx, Uint32Array) };
  }));
}
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };

const SOLD = {};
function soldar(C) {      // id soldado de cada vértice (misma posición) y lista de vecinos soldados
  if (SOLD[C.nombre]) return SOLD[C.nombre];
  const m = new Map(), id = new Uint32Array(C.nv); let n = 0;
  for (let i = 0; i < C.nv; i++) { const k = `${C.pos[i * 3].toFixed(5)},${C.pos[i * 3 + 1].toFixed(5)},${C.pos[i * 3 + 2].toFixed(5)}`; let w = m.get(k); if (w === undefined) { w = n++; m.set(k, w); } id[i] = w; }
  const S = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < C.idx.length; t += 3) for (let a = 0; a < 3; a++) { const u = id[C.idx[t + a]], v = id[C.idx[t + (a + 1) % 3]]; if (u !== v) { S[u].add(v); S[v].add(u); } }
  return (SOLD[C.nombre] = { id, n, adj: S.map(x => (x.size ? [...x] : [0])) });
}
// Crea la malla vestida: vestir(i, x, y, z, región, info) → [clave de material, grosor en m, aBand]
function persona(cuerpo, mats, vestir, opc = {}) {
  const C = CUERPOS[cuerpo]; if (!C) throw new Error(`cuerpo ${cuerpo} sin cargar: await cargarCuerpos()`);
  const nv = C.nv, P = new Float32Array(C.pos), N = C.nor, band = new Float32Array(nv).fill(1);
  const hb = {}; C.huesos.forEach((b, i) => { hb[b.n] = { ...b, i }; });
  // datos de la cabeza (para pelo, verdugo, casco)
  let top = 0, cz = 0, nh = 0; for (let i = 0; i < nv; i++) if (C.reg[i] === RG.head) { top = Math.max(top, P[i * 3 + 1]); cz += P[i * 3 + 2]; nh++; }
  cz /= nh;
  const info = { H: C.altura, top, cz, hb };
  const key = new Uint8Array(nv), keys = [], G0 = new Float32Array(nv), DB = new Float32Array(nv).fill(-1);
  for (let i = 0; i < nv; i++) {
    const [k, g, b, d] = vestir(i, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], C.reg[i], info);
    let j = keys.indexOf(k); if (j < 0) { j = keys.length; keys.push(k); }
    key[i] = j; band[i] = b ?? 1; G0[i] = g; if (d !== undefined) DB[i] = Math.abs(d);
  }
  // vértices soldados (las costuras de UV duplican vértices en el mismo sitio) y vecinos
  const W = soldar(C), nw = W.n, wid = W.id;
  const wp = new Float32Array(nw * 3); for (let i = 0; i < nv; i++) wp.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], wid[i] * 3);
  // 1) pies: media espacial (radio 3 cm) → forma de zapato o bota, sin dedos; suela plana
  const pies = []; for (let w = 0; w < nw; w++) pies[w] = 0; for (let i = 0; i < nv; i++) if (C.reg[i] === RG.foot) pies[wid[i]] = 1;
  const PI_ = []; for (let w = 0; w < nw; w++) if (pies[w]) PI_.push(w);
  const rr = opc.radioPie ?? 0.03;
  for (let pass = 0; pass < 2; pass++) {
    const nx = wp.slice();
    for (const w of PI_) {
      let x = 0, y = 0, z = 0, n = 0; const X = wp[w * 3], Y = wp[w * 3 + 1], Z = wp[w * 3 + 2];
      for (const q of PI_) { const dx = wp[q * 3] - X, dy = wp[q * 3 + 1] - Y, dz = wp[q * 3 + 2] - Z; if (dx * dx + dy * dy + dz * dz < rr * rr) { x += wp[q * 3]; y += wp[q * 3 + 1]; z += wp[q * 3 + 2]; n++; } }
      nx[w * 3] = x / n; nx[w * 3 + 1] = Y < 0.03 ? Math.min(Y, y / n) : y / n; nx[w * 3 + 2] = z / n;
    }
    wp.set(nx);
  }
  // 2) grosor de la ropa: se suaviza un poco para que el borde sea un dobladillo
  let g = new Float32Array(nw); const gc = new Float32Array(nw); for (let i = 0; i < nv; i++) { g[wid[i]] += G0[i]; gc[wid[i]]++; } for (let w = 0; w < nw; w++) g[w] /= gc[w];
  for (let it = 0; it < 2; it++) { const n2 = g.slice(); for (let w = 0; w < nw; w++) { let a = 0; for (const q of W.adj[w]) a += g[q]; n2[w] = g[w] * 0.5 + a / W.adj[w].length * 0.5; } g = n2; }
  const extraPie = opc.extraPie ?? 0.006;
  for (let i = 0; i < nv; i++) {
    const w = wid[i], t = (G0[i] > 0.0015 ? Math.max(g[w], G0[i] * 0.7) : Math.min(g[w], 0.003)) + (C.reg[i] === RG.foot ? extraPie : 0);
    P[i * 3] = wp[w * 3] + N[i * 3] * t; P[i * 3 + 1] = wp[w * 3 + 1] + N[i * 3 + 1] * t; P[i * 3 + 2] = wp[w * 3 + 2] + N[i * 3 + 2] * t;
  }
  // 3) triángulos: los que tienen dos prendas se CORTAN por la línea del borde (bordes rectos, no en sierra)
  const pos = Array.from(P), nor = Array.from(N), uvs = Array.from(C.uv), si = Array.from(C.si), sw = Array.from(C.sw), bd = Array.from(band);
  const corte = new Map();
  const cut = (i, j) => {     // vértice nuevo en la arista i–j, en el punto del borde
    const kk = i < j ? `${i}_${j}` : `${j}_${i}`; if (corte.has(kk)) return corte.get(kk);
    const di = DB[i], dj = DB[j], t = di >= 0 && dj >= 0 && di + dj > 1e-6 ? di / (di + dj) : 0.5;
    const n = pos.length / 3;
    for (let c = 0; c < 3; c++) { pos.push(pos[i * 3 + c] + (pos[j * 3 + c] - pos[i * 3 + c]) * t); nor.push(nor[i * 3 + c] + (nor[j * 3 + c] - nor[i * 3 + c]) * t); }
    uvs.push(uvs[i * 2] + (uvs[j * 2] - uvs[i * 2]) * t, uvs[i * 2 + 1] + (uvs[j * 2 + 1] - uvs[i * 2 + 1]) * t);
    const m = new Map(); for (let c = 0; c < 4; c++) { m.set(si[i * 4 + c], (m.get(si[i * 4 + c]) || 0) + sw[i * 4 + c] * (1 - t)); m.set(si[j * 4 + c], (m.get(si[j * 4 + c]) || 0) + sw[j * 4 + c] * t); }
    const top4 = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); while (top4.length < 4) top4.push([0, 0]);
    const tot = top4.reduce((a, b) => a + b[1], 0) || 1; top4.forEach(([k, w]) => { si.push(k); sw.push(w / tot); });
    bd.push(bd[i] + (bd[j] - bd[i]) * t);
    corte.set(kk, n); return n;
  };
  const tri = C.idx.length / 3, byM = keys.map(() => []);
  for (let t = 0; t < tri; t++) {
    const v = [C.idx[t * 3], C.idx[t * 3 + 1], C.idx[t * 3 + 2]], k = v.map(x => key[x]);
    if (k[0] === k[1] && k[1] === k[2]) { byM[k[0]].push(...v); continue; }
    if (k[0] !== k[1] && k[1] !== k[2] && k[0] !== k[2]) { byM[Math.min(...k)].push(...v); continue; }
    // el vértice solitario (s) y los otros dos (a, b), en el orden original
    const s0 = k[0] !== k[1] && k[0] !== k[2] ? 0 : k[1] !== k[0] && k[1] !== k[2] ? 1 : 2;
    const S = v[s0], A = v[(s0 + 1) % 3], B = v[(s0 + 2) % 3];
    const pA = cut(S, A), pB = cut(S, B);
    byM[key[S]].push(S, pA, pB);
    byM[key[A]].push(pA, A, B, pA, B, pB);
  }
  const idx = []; let o = 0;
  const geo = new THREE.BufferGeometry();
  byM.forEach((L, m) => { for (const x of L) idx.push(x); geo.addGroup(o, L.length, m); o += L.length; });
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(si), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(sw), 4));
  geo.setAttribute('aBand', new THREE.BufferAttribute(new Float32Array(bd), 1));
  const bones = C.huesos.map(b => { const B = new THREE.Bone(); B.name = b.n; return B; });
  C.huesos.forEach((b, i) => {
    const B = bones[i];
    if (b.p < 0) B.position.fromArray(b.h); else { B.position.fromArray(b.h).sub(V(...C.huesos[b.p].h)); bones[b.p].add(B); }
  });
  const mesh = new THREE.SkinnedMesh(geo, keys.map(k => mats[k]));
  mesh.add(bones[0]); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const G = new THREE.Group(); G.add(mesh);
  const bone = {}; bones.forEach(b => { bone[b.name] = b; });
  return new Persona(G, mesh, bone, C, info);
}

// ------------------------------------------------------------------ POSES
// Una pose = direcciones de cada tramo en el espacio del cuerpo (x = su izquierda, y arriba, z hacia donde mira).
// apuntar() gira el hueso para que su eje vaya a esa dirección; los dedos se cierran con «puño».
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
const n3 = (x, y, z) => V(x, y, z).normalize();
class Persona {
  constructor(G, mesh, bone, C, info) {
    this.G = G; this.mesh = mesh; this.bone = bone; this.C = C; this.info = info; this.extra = [];
    this.rest = {}; C.huesos.forEach(b => { this.rest[b.n] = { h: V(...b.h), t: V(...b.t) }; });
    this.y0 = 0;
  }
  _q(name) { const b = this.bone[name]; const q = new THREE.Quaternion(); let p = b.parent; const L = []; while (p && p.isBone) { L.unshift(p); p = p.parent; } L.forEach(x => q.multiply(x.quaternion)); return q; }
  // gira el hueso (y sus hermanos de tramo) para que su eje apunte a d (espacio del cuerpo); twist en radianes alrededor de d
  apuntar(names, d, twist = 0) {
    for (const name of [].concat(names)) {
      const r = this.rest[name], dr = r.t.clone().sub(r.h).normalize();
      const R = new THREE.Quaternion().setFromUnitVectors(dr, d.clone().normalize());
      if (twist) R.premultiply(new THREE.Quaternion().setFromAxisAngle(d.clone().normalize(), twist));
      this.bone[name].quaternion.copy(this._q(name).invert().multiply(R));
    }
  }
  girar(name, x = 0, y = 0, z = 0) { this.bone[name].quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'))); }
  puño(s, k = 1, indice = false) {      // cierra los dedos de la mano s ('L'/'R'); k = 0 abierta … 1 cerrada
    const sg = s === 'L' ? 1 : -1;
    for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
      const b = this.bone[`finger${f}-${j}.${s}`]; if (!b) continue;
      const kk = indice && f === 2 ? 0.05 : k;
      const a = (f === 1 ? 0.5 : j === 1 ? 1.1 : 1.35) * kk;
      // eje de flexión: perpendicular al dedo y a la normal de la palma (aprox. eje X local girado por la muñeca)
      const r = this.rest[b.name], d = r.t.clone().sub(r.h).normalize();
      const ax = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize().multiplyScalar(-sg);
      if (f === 1) ax.crossVectors(d, V(sg, 0, 0)).normalize();
      b.quaternion.setFromAxisAngle(ax, a);
    }
  }
  reset() { Object.values(this.bone).forEach(b => b.quaternion.identity()); this.bone.root.position.fromArray(this.C.huesos[0].h); }
  // poses: 'depie', 'andando' (fase 0..1), 'rodilla' (una rodilla en el suelo), 'agachado' (manos delante, a ras de suelo),
  // 'brazos_cruzados', 'señalando', 'movil' (grabando), 'manos_boca', 'manos_bolsillos', 'sujetar' (manos a la altura h, delante)
  posar(nombre, o = {}) {
    this.reset(); this.pose = nombre;
    const L = LIMB('L'), Rr = LIMB('R'), A = (lim, d, tw) => this.apuntar(lim, d, tw);
    const brazosAbajo = (abL = 0.1, abR = 0.1, fw = 0.05) => {
      A(L.ua, n3(abL, -1, fw)); A(Rr.ua, n3(-abR, -1, fw));
      A(L.la, n3(abL * 0.5, -1, fw + 0.22)); A(Rr.la, n3(-abR * 0.5, -1, fw + 0.22));
      A([`wrist.L`], n3(0.02, -1, fw + 0.2), 0); A([`wrist.R`], n3(-0.02, -1, fw + 0.2), 0);
      this.puño('L', 0.35); this.puño('R', 0.35);
    };
    const piernas = (aL = 0, aR = 0, kL = 0, kR = 0, sep = 0.03) => {   // ángulo del muslo hacia delante y flexión de rodilla
      const d = (a, s) => n3(s * sep, -Math.cos(a), Math.sin(a));
      A(L.ul, d(aL, 1)); A(Rr.ul, d(aR, -1));
      A(L.ll, n3(sep * 0.5, -Math.cos(aL - kL), Math.sin(aL - kL))); A(Rr.ll, n3(-sep * 0.5, -Math.cos(aR - kR), Math.sin(aR - kR)));
      A(['foot.L'], n3(0.06, -Math.sin(aL - kL) * 0.3 - 0.2, 1)); A(['foot.R'], n3(-0.06, -Math.sin(aR - kR) * 0.3 - 0.2, 1));
    };
    const cabeza = (yaw = 0, pitch = 0) => { this.girar('neck01', pitch * 0.4, yaw * 0.4, 0); this.girar('head', pitch * 0.6, yaw * 0.6, 0); };
    const p = o.fase ?? 0; let manos = null, mano = null;
    switch (nombre) {
      case 'andando': {
        const s = Math.sin(p * 2 * Math.PI), c = Math.cos(p * 2 * Math.PI);
        piernas(0.38 * s, -0.38 * s, Math.max(0, -c) * 0.7 + 0.08, Math.max(0, c) * 0.7 + 0.08);
        A(L.ua, n3(0.12, -1, -0.45 * s)); A(Rr.ua, n3(-0.12, -1, 0.45 * s));
        A(L.la, n3(0.06, -1, -0.45 * s + 0.35)); A(Rr.la, n3(-0.06, -1, 0.45 * s + 0.35));
        A(['wrist.L'], n3(0.03, -1, -0.4 * s + 0.35)); A(['wrist.R'], n3(-0.03, -1, 0.4 * s + 0.35));
        this.puño('L', 0.4); this.puño('R', 0.4);
        this.girar('spine05', 0.04, 0.08 * s, 0); this.bone.root.position.y += Math.abs(c) * 0.025 - 0.015;
        break;
      }
      case 'rodilla': {     // rodilla derecha en el suelo, la izquierda arriba; el torso algo inclinado
        piernas(1.45, -0.05, 1.5, 1.6, 0.06);
        this.girar('spine05', o.inclina ?? 0.25, 0, 0);
        manos = o.manos || V(0, 0.55, 0.5); break;
      }
      case 'agachado': {    // en cuclillas, trabajando con las manos delante, cerca del suelo
        piernas(1.25, 1.1, 2.45, 2.35, 0.13);
        this.girar('spine05', o.inclina ?? 0.55, 0, 0); this.girar('spine03', 0.15, 0, 0);
        manos = o.manos || V(0, 0.3, 0.55); break;
      }
      case 'brazos_cruzados': {
        piernas(0, 0, 0, 0, 0.06);
        A(L.ua, n3(0.25, -1, 0.35)); A(Rr.ua, n3(-0.25, -1, 0.42));
        A(L.la, n3(-1, 0.18, 0.4)); A(Rr.la, n3(1, 0.26, 0.32));
        A(['wrist.L'], n3(-1, 0.1, 0.2)); A(['wrist.R'], n3(1, 0.1, 0.2));
        this.puño('L', 0.6); this.puño('R', 0.6); break;
      }
      case 'señalando': {
        piernas(0, 0, 0, 0, 0.05); brazosAbajo();
        const d = (o.hacia || V(-0.3, 0.25, 1)).clone().normalize();
        A(Rr.ua, d); A(Rr.la, d); A(['wrist.R'], d); this.puño('R', 0.9, true); break;
      }
      case 'movil': {       // grabando con el móvil delante de la cara (mano derecha)
        piernas(0, 0, 0, 0, 0.05); brazosAbajo(0.12, 0.1); cabeza(0, -0.1);
        mano = ['R', V(-0.07, this.info.H * 0.855, this.info.cz + 0.27)]; break;
      }
      case 'manos_boca': {
        piernas(0, 0, 0, 0, 0.05); brazosAbajo();
        A(Rr.ua, n3(-0.1, -0.6, 0.8)); A(Rr.la, n3(0.55, 0.85, 0.2)); A(['wrist.R'], n3(0.45, 1, 0.1)); this.puño('R', 0.2);
        break;
      }
      case 'manos_bolsillos': {
        piernas(0, 0, 0, 0, 0.06);
        A(L.ua, n3(0.12, -1, -0.12)); A(Rr.ua, n3(-0.12, -1, -0.12)); A(L.la, n3(-0.05, -1, 0.55)); A(Rr.la, n3(0.05, -1, 0.55));
        A(['wrist.L'], n3(-0.2, -1, 0.1)); A(['wrist.R'], n3(0.2, -1, 0.1)); this.puño('L', 0.7); this.puño('R', 0.7); break;
      }
      case 'sujetar': { piernas(0, 0, 0, 0, 0.06); manos = o.manos || V(0, 1.05, 0.45); break; }
      default: piernas(0, 0, 0, 0, 0.06); brazosAbajo();
    }
    if (o.cabeza) cabeza(o.cabeza[0] || 0, o.cabeza[1] || 0);
    if (o.peso) this.girar('spine05', 0, 0, o.peso);
    this.apoyar(o.suelo ?? 0);
    if (manos) { this.sujetar(manos, o.ancho ?? 0.22); this.apoyar(o.suelo ?? 0); }
    if (mano) { this.ik(mano[0], mano[1]); this.puño(mano[0], 0.75); }
    return this;
  }
  // las dos manos en un punto (espacio del cuerpo, separadas «ancho») con codos hacia fuera: IK de dos tramos
  sujetar(c, ancho = 0.22) {
    for (const s of ['L', 'R']) { this.ik(s, c.clone().add(V((s === 'L' ? 1 : -1) * ancho / 2, 0, 0))); this.puño(s, 0.7); }
  }
  // IK de dos tramos: lleva la muñeca de la mano s al punto W (espacio del cuerpo), con el codo hacia fuera y abajo
  ik(s, W, hint) {
    this.mesh.updateMatrixWorld(true);
    const sg = s === 'L' ? 1 : -1, S = this.bone[`upperarm01.${s}`].getWorldPosition(V()); this.mesh.worldToLocal(S);
    const r = this.rest;
    const l1 = r[`lowerarm01.${s}`].h.distanceTo(r[`upperarm01.${s}`].h), l2 = r[`wrist.${s}`].h.distanceTo(r[`lowerarm01.${s}`].h);
    const D = W.clone().sub(S), d = Math.min(D.length(), (l1 + l2) * 0.999);
    const a = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const dir = D.clone().normalize(), hh = (hint || V(sg, -0.6, -0.2)).clone().normalize();
    const perp = hh.clone().sub(dir.clone().multiplyScalar(hh.dot(dir))).normalize();
    const E = S.clone().addScaledVector(dir, Math.cos(a) * l1).addScaledVector(perp, Math.sin(a) * l1);
    const L = LIMB(s);
    this.apuntar(L.ua, E.clone().sub(S)); this.apuntar(L.la, S.clone().add(dir.clone().multiplyScalar(d)).sub(E));
    this.apuntar([`wrist.${s}`], dir.clone().add(V(0, -0.3, 0)));
  }
  // baja o sube el cuerpo para que lo más bajo (suela, rodilla) toque el suelo
  apoyar(y = 0) {
    this.mesh.updateMatrixWorld(true); this.mesh.skeleton.update();
    const p = new THREE.Vector3(); let m = 1e9; const reg = this.C.reg;
    for (let i = 0; i < this.C.nv; i += 3) if (reg[i] >= 6 && reg[i] <= 8) { this.mesh.getVertexPosition(i, p); if (p.y < m) m = p.y; }
    this.bone.root.position.y += y - m; this.mesh.updateMatrixWorld(true);
    return this;
  }
  // un objeto pegado a un hueso (móvil, herramienta): pos/rot en el espacio del hueso
  pegar(obj, hueso, pos = V(), rot = new THREE.Euler()) {
    const b = this.bone[hueso]; obj.position.copy(pos); obj.rotation.copy(rot); b.add(obj); this.extra.push(obj); return obj;
  }
  // punto del cuerpo (espacio del mundo), p. ej. la mano: p.mundo('wrist.R')
  mundo(hueso) { this.G.updateMatrixWorld(true); return this.bone[hueso].getWorldPosition(V()); }
}

// ------------------------------------------------------------------ CARAS: nacimiento del pelo, ojos, cejas, labios y piel
// Marcas de cada cuerpo en reposo: centro y radio de los ojos (ajuste de esfera a los vértices RG.eye), punta de la nariz,
// línea de la boca y la oreja. Con ellas el pelo nace donde nace de verdad y la cara y las orejas quedan de piel.
const MARCAS = {}, BOCA = { hombre: -0.0733, hombre_ancho: -0.0712, hombre_alto: -0.0722, mujer: -0.0618 };     // línea de los labios (bajo los ojos)
function marcas(C) {
  if (MARCAS[C.nombre]) return MARCAS[C.nombre];
  const P = C.pos, R = C.reg, nv = C.nv, pt = i => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const ojo = sg => {
    const L = []; for (let i = 0; i < nv; i++) if (R[i] === RG.eye && (P[i * 3] >= 0 ? 1 : -1) === sg) L.push(pt(i));
    const c = L.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / L.length); let r = 0;
    for (let it = 0; it < 30; it++) {
      r = L.reduce((a, p) => a + p.distanceTo(c), 0) / L.length;
      const n = V(0, 0, 0); for (const p of L) { const d = p.clone().sub(c); n.add(p.clone().addScaledVector(d, -r / (d.length() || 1))); }
      c.copy(n.multiplyScalar(1 / L.length));
    }
    return { c, r };
  };
  const oL = ojo(1), oR = ojo(-1), ey = (oL.c.y + oR.c.y) / 2, ez = (oL.c.z + oR.c.z) / 2, ex = (oL.c.x - oR.c.x) / 2;
  let nar = V(0, ey - 0.04, ez + 0.045), z0 = 1e9, z1 = -1e9, ox = 0, oy = ey, oz = 0;
  for (let i = 0; i < nv; i++) {
    if (R[i] !== RG.head) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (Math.abs(x) < 0.006 && y < ey - 0.015 && y > ey - 0.07 && z > nar.z) nar = V(0, y, z);
    if (Math.abs(y - (ey + 0.03)) < 0.005) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (y > ey - 0.07 && y < ey + 0.03 && Math.abs(x) > ox) { ox = Math.abs(x); oy = y; oz = z; }
  }
  const O = { x: ox, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 };     // la oreja: lo que sobresale del cráneo (más de 7,8 cm del eje)
  for (let i = 0; i < nv; i++) {
    if (R[i] !== RG.head) continue;
    const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (x > ox - 0.012 && Math.abs(y - oy) < 0.05 && Math.abs(z - oz) < 0.05) { O.y0 = Math.min(O.y0, y); O.y1 = Math.max(O.y1, y); O.z0 = Math.min(O.z0, z); O.z1 = Math.max(O.z1, z); }
  }
  O.y = (O.y0 + O.y1) / 2; O.z = (O.z0 + O.z1) / 2;
  const zc = (z0 + z1) / 2, az = z => Math.atan2(ox - 0.006, z - zc) * 180 / Math.PI;
  O.fF = az(O.z1); O.fB = az(O.z0);     // azimut del borde delantero y trasero de la oreja
  return (MARCAS[C.nombre] = { oL: oL.c, oR: oR.c, r: (oL.r + oR.r) / 2, ey, ez, ex, nariz: nar, boca: ey + (BOCA[C.nombre] ?? nar.y - ey - 0.02), zc, oreja: O });
}
const curva = (pts, x) => {     // interpolación suave entre puntos [x, y] ordenados por x
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const t = (x - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (0.5 - 0.5 * Math.cos(Math.PI * t)); }
  return pts[pts.length - 1][1];
};
// Estilo de pelo por semilla. Alturas sobre la línea de los ojos (m): F frente, e entradas, S fin de la patilla, N nuca;
// gT/gL volumen arriba y en los lados; fleq flequillo (pelo largo)
function estiloPelo(s, mujer, largo, o = {}) {
  const r = k => rnd(s * 3.7 + k * 1.91);
  if (largo) return { largo: true, F: 0.056, e: 0, S: -0.004, N: -1, gT: o.grosorPelo ?? 0.014, gL: 0.010, fleq: o.flequillo ?? r(1) < 0.35 };
  if (mujer) return { largo: false, F: 0.056, e: 0, S: -0.004, N: -0.072, gT: o.grosorPelo ?? 0.012, gL: 0.006, fleq: o.flequillo ?? r(1) < 0.35 };
  return { largo: false, F: 0.057 + r(3) * 0.006, e: [0, 0.006, 0.012][Math.floor(r(4) * 3)], S: -0.008 - r(5) * 0.014, N: -0.084,
    gT: o.grosorPelo ?? [0.008, 0.012, 0.016][Math.floor(r(2) * 3)], gL: 0.004, fleq: false };
}
// > 0 dentro del pelo: distancia (aprox., m) al nacimiento. φ = azimut alrededor del eje vertical de la cabeza (0 delante, 90 el lado)
function distPelo(x, y, z, M, E) {
  const yy = y - M.ey, ax = Math.abs(x), phi = Math.atan2(ax, z - M.zc) * 180 / Math.PI, O = M.oreja;
  const eTop = O.y1 - M.ey + 0.007, F = E.fleq ? 0.040 : E.F, fF = O.fF, fB = O.fB;
  const pts = [[0, F], [E.fleq ? 26 : 22, F], [E.fleq ? 40 : 38, E.F + E.e], [48, E.F + E.e * 0.6], [fF - 34, 0.044], [fF - 22, 0.026], [fF - 15, 0.010], [fF - 12, E.S], [fF - 3, E.S], [fF + 1, eTop], [fB + 3, eTop]];
  if (E.largo) pts.push([fB + 12, -1], [180, -1]); else pts.push([fB + 6, eTop], [fB + 26, E.N], [180, E.N]);
  for (let i = 1; i < pts.length; i++) pts[i][0] = Math.max(pts[i][0], pts[i - 1][0] + 0.5);
  let f = yy - curva(pts, phi) - 0.0016 * Math.sin(phi * 0.31 + 1.3) - 0.0009 * Math.sin(phi * 0.87);
  const q = ((y - O.y) / ((O.y1 - O.y0) / 2 + 0.006)) ** 2 + ((z - O.z) / ((O.z1 - O.z0) / 2 + 0.008)) ** 2;   // la oreja, siempre de piel
  if (ax > O.x - 0.03 && q < 1) f = Math.min(f, -(1 - q) * 0.02 - 0.0005);
  return f;
}
// pelo y piel de la cabeza de una persona sin casco: [material, grosor, aBand, distancia al borde] o null (no es la cabeza)
function vestirCabeza(x, y, z, r, M, E) {
  if (r !== RG.head && r !== RG.neck) return null;
  const fp = distPelo(x, y, z, M, E);
  if (fp <= 0) return r === RG.head ? ['piel', 0, fp, fp] : null;
  const yy = y - M.ey;
  let g = E.gL + (E.gT - E.gL) * cl((yy - 0.02) / 0.07);
  if (E.largo) g = Math.max(g, 0.012 + cl((0.03 - yy) / 0.12) * 0.016 + (z < M.zc ? 0.004 : 0));
  return ['pelo', 0.0012 + (g - 0.0012) * cl(fp / 0.012), Math.min(fp, 0.05), fp];
}
// pelo: mechones finos procedurales (en el espacio de reposo de la cabeza: no resbalan al moverse), relieve, brillo suave
// (sheen) y más claro en las puntas; en el nacimiento se ve la piel (ralo). Sin trama de tela.
const GLSL_RUIDO = `
  float hP(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnW(vec2 p, float N) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, N), b = mod(i.x + 1.0, N);
    return mix(mix(hP(vec2(a, i.y)), hP(vec2(b, i.y)), f.x), mix(hP(vec2(a, i.y + 1.0)), hP(vec2(b, i.y + 1.0)), f.x), f.y); }`;
function matPelo(col, M, piel) {
  const c = new THREE.Color(col);
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, metalness: 0, sheen: 0.3, sheenRoughness: 0.4, sheenColor: c.clone().multiplyScalar(1.8),
    specularIntensity: 0.5, specularColor: c.clone().lerp(new THREE.Color(0xffffff), 0.45) });
  const u = { uCen: { value: V(0, M.ey + 0.03, M.zc) }, uPiel: { value: new THREE.Color(piel) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBand; varying float vBand; varying vec3 vHp; uniform vec3 uCen;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand = aBand; vHp = position - uCen;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vBand; varying vec3 vHp; uniform vec3 uPiel;${GLSL_RUIDO}
      float mechones(vec3 q) {
        float u = atan(q.x, q.z) / 6.2831853 + 0.5, du = min(fwidth(u), fwidth(fract(u + 0.5)));
        float th = acos(clamp(q.y / max(length(q), 1e-4), -1.0, 1.0));
        float w = (vnW(vec2(u * 9.0, th * 2.5), 9.0) - 0.5) * 2.2;
        float s = 0.5 + (vnW(vec2(u * 60.0 + w, th * 2.5), 60.0) - 0.5) * 0.5;
        s += (vnW(vec2(u * 270.0 + w * 3.0, th * 5.0), 270.0) - 0.5) * 0.45 * (1.0 - smoothstep(0.25, 0.7, du * 270.0));
        s += (vnW(vec2(u * 700.0 + w * 7.0, th * 9.0), 700.0) - 0.5) * 0.35 * (1.0 - smoothstep(0.25, 0.7, du * 700.0));
        return s; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hm = mechones(vHp);
        diffuseColor.rgb *= mix(0.42, 1.2, smoothstep(0.18, 0.82, hm));
        diffuseColor.rgb = mix(uPiel * 0.82, diffuseColor.rgb, 0.25 + 0.75 * smoothstep(0.0, 0.009, vBand));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 dH = vec2(dFdx(hm), dFdy(hm)) * 0.5;
          vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition)), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`);
  };
  m.customProgramCacheKey = () => 'pelo2';
  return m;
}
// piel de la cara: cejas (del color del pelo), labios algo rojizos y más brillantes, un poco de color en mejillas y nariz,
// párpados algo más oscuros y, si toca, barba de pocos días. Todo en el espacio de reposo (no resbala) y solo en la cara.
function matPiel(col, M, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: o.rough ?? 0.56 });
  const u = { uOL: { value: M.oL.clone() }, uOR: { value: M.oR.clone() }, uNar: { value: M.nariz.clone() }, uBoca: { value: M.boca }, uRo: { value: M.r },
    uCeja: { value: new THREE.Color(o.cejas ?? 0x2b1d12) }, uLab: { value: o.labios ?? 1 }, uBarba: { value: o.barba ?? 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBp; uniform vec3 uOL, uOR, uNar, uCeja; uniform float uBoca, uLab, uBarba, uRo;${GLSL_RUIDO}
      float gauP(vec3 d, float r) { return exp(-dot(d, d) / (r * r)); }
      float kLab = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vBp.y > uBoca - 0.09 && vBp.z > uNar.z - 0.11) {
          vec3 q = vBp, o = q.x > 0.0 ? uOL : uOR; float ey = 0.5 * (uOL.y + uOR.y);
          // mejillas y nariz algo más rosadas; párpados y ojeras algo más oscuros
          float rub = gauP(q - o - vec3(sign(q.x) * 0.012, -0.036, -0.004), 0.02) + 0.7 * gauP(q - uNar - vec3(0.0, 0.004, -0.006), 0.013);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 0.88, 0.86), clamp(rub, 0.0, 1.0) * 0.7);
          diffuseColor.rgb *= 1.0 - 0.16 * clamp(gauP((q - o - vec3(0.0, 0.002, 0.006)) * vec3(0.8, 1.2, 1.0), 0.019), 0.0, 1.0);
          // pestañas: el borde del párpado que toca el ojo, más oscuro (sobre todo arriba)
          float dO = length(q - o) - uRo;
          diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0012, 0.0042, dO)) * (q.y > o.y - 0.002 ? 0.72 : 0.35) * step(o.z - 0.004, q.z);
          // labios: superior más fino; la comisura y la línea de la boca, más oscuras
          float ly = q.y - uBoca, lx = q.x / 0.0235, lu = ly > 0.0 ? ly / 0.0082 : ly / 0.0105;
          kLab = (1.0 - smoothstep(0.55, 1.0, lx * lx + lu * lu)) * smoothstep(uNar.z - 0.05, uNar.z - 0.032, q.z) * uLab;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.98, 0.70, 0.70), kLab * 0.85);
          diffuseColor.rgb *= 1.0 - 0.5 * exp(-ly * ly / 1.6e-6) * (1.0 - smoothstep(0.8, 1.05, abs(lx))) * smoothstep(uNar.z - 0.05, uNar.z - 0.032, q.z);
          // cejas: arco sobre cada ojo, más gruesas por dentro, con pelos (ruido alargado)
          float uu = abs(q.x) - abs(o.x), ua = (uu - 0.004) / 0.026, yb = 0.0205 + 0.0045 * (1.0 - ua * ua), hb = 0.0043 - 0.0025 * clamp((uu + 0.02) / 0.046, 0.0, 1.0);
          float kc = (1.0 - smoothstep(hb * 0.45, hb, abs(q.y - ey - yb))) * smoothstep(-0.0215, -0.016, uu) * (1.0 - smoothstep(0.022, 0.029, uu)) * smoothstep(o.z - 0.008, o.z, q.z);
          kc *= 0.72 + 0.4 * vnW(vec2(uu * 1100.0 + (q.y - ey) * 500.0, (q.y - ey) * 260.0), 1e4);
          diffuseColor.rgb = mix(diffuseColor.rgb, uCeja, clamp(kc, 0.0, 1.0) * 0.88);
          // barba de pocos días (opcional)
          float kb = (1.0 - smoothstep(ey - 0.062, ey - 0.045, q.y)) * smoothstep(ey - 0.17, ey - 0.13, q.y) * smoothstep(uNar.z - 0.11, uNar.z - 0.07, q.z) * (1.0 - kLab);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.6, 0.62), kb * uBarba);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.36, kLab);');
  };
  m.customProgramCacheKey = () => 'piel2';
  return m;
}
// ojos: esfera con esclerótica blanca rota, iris del color de la semilla (fibras radiales, collarete y anillo oscuro), pupila
// y brillo húmedo (clearcoat). Van pegadas al hueso de la cabeza, en el centro de los ojos de la malla, algo más pequeñas
// que ellos (los párpados las tapan sin parpadeos de profundidad); la malla RG.eye se vuelve invisible.
const IRIS = [0x4e3220, 0x3a2416, 0x6a5030, 0x55703f, 0x5d7c9c, 0x4a2e1a];
const TEX_OJO = {};
function texOjo(col) {
  if (TEX_OJO[col]) return TEX_OJO[col];
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), c = new THREE.Color(col);
  const fib = x => { let s = 0, a = 0.6; for (const f of [11, 29, 67]) { const u = x / W * f, i = Math.floor(u), t = u - i, k = t * t * (3 - 2 * t); s += a * (rnd((i % f) + f * 3.1) * (1 - k) + rnd(((i + 1) % f) + f * 3.1) * k); a *= 0.55; } return s / 0.99; };
  const FIB = Array.from({ length: W }, (_, x) => fib(x));
  for (let y = 0; y < H; y++) {
    const th = (y + 0.5) / H * 180;
    for (let x = 0; x < W; x++) {
      let r, gg, b;
      // la columna 0,75 de la textura queda hacia arriba: sombra del párpado superior (y algo del inferior)
      const up = Math.cos(2 * Math.PI * (x / W - 0.75)), som = 1 - 0.42 * Math.max(0, up) ** 1.5 * cl((th - 14) / 30) - 0.12 * Math.max(0, -up) ** 2 * cl((th - 22) / 30);
      if (th < 24.5) {
        const pup = 1 - cl((th - 6.2) / 1.2), lim = cl((th - 19.5) / 4.5), col2 = Math.exp(-(((th - 10.5) / 2.4) ** 2));
        const k = (0.6 + 0.75 * FIB[x]) * (1 + 0.3 * col2) * (1 - 0.62 * lim) * som;
        r = c.r * k * (1 - pup) + 0.015 * pup; gg = c.g * k * (1 - pup) + 0.013 * pup; b = c.b * k * (1 - pup) + 0.013 * pup;
      } else {
        const t = cl((th - 24.5) / 2.5), s = (1 - 0.14 * cl((th - 37) / 45)) * som, v = 0.03 * cl((th - 47) / 40);
        r = (0.80 * s) * t + c.r * 0.3 * (1 - t); gg = (0.77 * s - v) * t + c.g * 0.3 * (1 - t); b = (0.74 * s - v * 1.3) * t + c.b * 0.3 * (1 - t);
      }
      const i = (y * W + x) * 4; im.data[i] = cl(r) * 255; im.data[i + 1] = cl(gg) * 255; im.data[i + 2] = cl(b) * 255; im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (TEX_OJO[col] = t);
}
const INVISIBLE = new THREE.MeshBasicMaterial({ visible: false });
function ponerOjos(P, M, iris) {
  const mat = new THREE.MeshPhysicalMaterial({ map: texOjo(iris), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 });
  const geo = new THREE.SphereGeometry(M.r * 0.97, 24, 16).rotateX(Math.PI / 2);
  P.ojos = [M.oL, M.oR].map(c => { const e = new THREE.Mesh(geo, mat); e.name = 'ojo'; e.receiveShadow = true; return P.pegar(e, 'head', c.clone().sub(P.rest.head.h)); });
  return P.ojos;
}

// ------------------------------------------------------------------ BOMBERO
// Equipo completo: casco con visera dorada bajada, verdugo, chaquetón y cubrepantalón con bandas reflectantes (amarillo y
// plata), guantes, botas y ERA opcional (espaldera, botella, regulador). traje: 'marino' | 'arena' | 'negro' | color.
// Opcionales: bandas: false (sin bandas reflectantes, p. ej. un traje de protección química), verdugo (color de la capucha), rugoso.
const TRAJES = { marino: 0x1f2b3d, arena: 0x9c8a63, negro: 0x23252a, rojo: 0x6e1c1a };
export function bombero(o = {}) {
  const cuerpo = o.cuerpo || 'hombre', colT = TRAJES[o.traje || 'marino'] ?? o.traje;
  const cara = o.visera === false, Mc = cara ? marcas(CUERPOS[cuerpo] || (() => { throw new Error(`cuerpo ${cuerpo} sin cargar: await cargarCuerpos()`); })()) : null;
  const mats = {
    chaq: tela({ color: colT, rough: o.rugoso ?? 0.92, bandas: o.bandas !== false, arrugas: 0.7, rep: 26 }),
    pant: tela({ color: new THREE.Color(colT).multiplyScalar(0.92), rough: o.rugoso ?? 0.92, bandas: o.bandas !== false, arrugas: 0.75, rep: 26 }),
    botas: tela({ color: 0x141414, rough: 0.55, trama: 'cuero', rep: 14, arrugas: 0.3 }),
    guantes: tela({ color: o.guantes ?? 0x2a2622, rough: 0.7, trama: 'cuero', rep: 18, arrugas: 0.5 }),
    verdugo: tela({ color: o.verdugo ?? 0x2b2c30, rough: 1, arrugas: 0.35, rep: 40 }),
    piel: cara ? matPiel(o.piel ?? 0xb98068, Mc, { cejas: o.cejas ?? 0x2a1d14, barba: o.barba ?? 0, rough: 0.55 }) : new THREE.MeshStandardMaterial({ color: o.piel ?? 0xb98068, roughness: 0.6 }),
    ojos: cara ? INVISIBLE : new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 }),
  };
  const P = persona(cuerpo, mats, (i, x, y, z, r, I) => {
    const H = I.H, k = H / 1.79, hem = 0.80 * k, bota = 0.30 * k, cuello = 1.555 * k;
    const bandaY = (cs) => cs.reduce((m, c) => Math.min(m, Math.abs(y - c * k)), 1);
    switch (r) {
      case RG.eye: return ['ojos', 0];
      case RG.head: {
        if (cara) {     // visera subida: el verdugo deja al aire un óvalo con la frente, los ojos, la nariz y la boca
          const e = (x / 0.066) ** 2 + ((y - Mc.ey + 0.03) / 0.078) ** 2, d = (1 - e) * 0.03;
          return e < 1 && z > Mc.zc + 0.03 ? ['piel', 0, 1, d] : ['verdugo', 0.004, 1, d];
        }
        const fr = z > I.cz + 0.05 && y < I.top - 0.075 && y > I.top - 0.205 && Math.abs(x) < 0.062;
        return fr ? ['piel', 0] : ['verdugo', 0.004];
      }
      case RG.neck: return y < cuello ? ['chaq', 0.045, 1, y - cuello] : ['verdugo', 0.006, 1, y - cuello];
      case RG.torso: case RG.thigh: {     // el chaquetón no se cierra entre las piernas: por dentro, el cubrepantalón
        const entre = y < 0.93 * k && Math.abs(x) < 0.085 * k, h2 = entre ? 0.93 * k : hem;
        return y > h2 ? ['chaq', r === RG.thigh ? 0.058 : 0.062, r === RG.torso && !entre && y > 0.9 * k ? bandaY([1.14]) : bandaY([0.86]), y - h2] : ['pant', 0.032, 1, y - h2];
      }
      case RG.uarm: return ['chaq', 0.05];
      case RG.farm: case RG.hand: {   // banda en el antebrazo; el guante empieza en la muñeca y cubre el puño
        const s = limbS(I.hb, 'lowerarm01', 'wrist', x, y, z), d = (s - 0.9) * 0.21;
        return s < 0.9 ? ['chaq', 0.044, Math.abs(s - 0.42) * 0.26, d] : ['guantes', r === RG.hand ? 0.007 : 0.04, 1, d];
      }
      case RG.shin: return y > bota ? ['pant', 0.036, bandaY([0.385]), y - bota] : ['botas', 0.022, 1, y - bota];
      case RG.foot: return ['botas', 0.016, 1, 1];
    }
    return ['chaq', 0.04];
  }, { radioPie: 0.035, extraPie: 0.008 });
  // CASCO (pegado al hueso de la cabeza)
  const hh = P.rest.head.h, top = P.info.top, cz = P.info.cz;
  const casco = new THREE.Group(); casco.name = 'casco';
  const colC = o.casco ?? 0xf1f1ee;
  const mC = new THREE.MeshPhysicalMaterial({ color: colC, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.155, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), mC);
  shell.scale.set(0.98, 0.98, 1.13); shell.position.set(0, top - 0.095 - hh.y, cz - hh.z - 0.012); casco.add(shell);
  const cresta = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 8, 48, Math.PI * 0.92), mC);
  cresta.rotation.set(0, Math.PI / 2, Math.PI * 0.04); cresta.scale.set(1, 1, 1.13); cresta.position.copy(shell.position); casco.add(cresta);
  const nuca = new THREE.Mesh(new THREE.SphereGeometry(0.162, 40, 10, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.5, Math.PI * 0.14), mC);
  nuca.scale.set(1, 1, 1.12); nuca.position.copy(shell.position); casco.add(nuca);
  const mR = new THREE.MeshStandardMaterial({ color: 0xc8d000, roughness: 0.6 });
  const refl = new THREE.Mesh(new THREE.CylinderGeometry(0.1575, 0.1575, 0.016, 48, 1, true, 0, Math.PI * 2), mR);
  refl.scale.set(0.98, 1, 1.13); refl.position.copy(shell.position).add(V(0, 0.035, 0)); casco.add(refl);
  // visera dorada bajada (espejo: no se ve la cara)
  const mV = new THREE.MeshPhysicalMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.08, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
  const vis = new THREE.Mesh(new THREE.SphereGeometry(0.168, 40, 16, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.42, Math.PI * 0.26), mV);
  vis.scale.set(1, 1.04, 1.14); vis.position.copy(shell.position).add(V(0, -0.004, 0.006)); vis.name = 'visera';
  if (o.visera !== false) casco.add(vis);
  casco.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  P.pegar(casco, 'head', V(0, 0, 0));
  if (cara) ponerOjos(P, Mc, o.ojos ?? IRIS[0]);
  // ERA: espaldera, botella de composite, manorreductor
  if (o.era) {
    const era = new THREE.Group(), s1 = P.rest.spine01.h, s3 = P.rest.spine03.h;
    const mB = new THREE.MeshPhysicalMaterial({ color: o.botella ?? 0x2d2f33, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const bot = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 8, 24), mB);
    const zb = P.info.cz - 0.255;
    bot.position.set(0, 0.03, zb - s3.z); era.add(bot);
    const plate = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.56, 0.03, 3, 0.012), new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6 }));
    plate.position.set(0, 0.02, zb + 0.075 - s3.z); era.add(plate);
    const grif = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.3 }));
    grif.position.set(0, -0.28, zb - s3.z); era.add(grif);
    for (const sg of [-1, 1]) {
      const cinta = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.5, 0.012), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 }));
      cinta.position.set(sg * 0.1, 0.1, P.info.cz + 0.06 - s3.z); cinta.rotation.x = -0.05; era.add(cinta);
    }
    era.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    P.pegar(era, 'spine03', V(0, 0, 0));
    era.children[era.children.length - 1].visible = era.children[era.children.length - 2].visible = false;   // cintas delanteras: solo si no atraviesan (pose)
  }
  return P;
}
function limbS(hb, a, b, x, y, z) {     // 0 en el hueso a … 1 en el b (proyección sobre el eje)
  const A = hb[`${a}.${x >= 0 ? 'L' : 'R'}`].h, B = hb[`${b}.${x >= 0 ? 'L' : 'R'}`].h;
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return ((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / l2;
}

// ------------------------------------------------------------------ CURIOSOS (ropa de calle con textura)
const ROPA_ARRIBA = [0x3d4a5c, 0x7a2e2e, 0xd8d4cc, 0x2f4a3a, 0x5b5148, 0x222428, 0xa8742f, 0x6b7f99, 0x8d8f91, 0x4c3a5e];
const ROPA_ABAJO = [0x2b3954, 0x1e2433, 0x3a3a3c, 0x6b6151, 0x4a5568, 0x151619];
const PIEL = [0xc99a7c, 0xb98068, 0xa06a50, 0xd6ab8e, 0x8a5a40, 0xc28a6e];
const PELO = [0x2b1d12, 0x15110d, 0x4a3320, 0x6e5434, 0x8c8c8c, 0x3a2a1c];
export function curioso(o = {}) {
  const s = o.seed ?? 1, pick = (L, k) => L[Math.floor(rnd(s * 7.3 + k) * L.length)];
  const cuerpo = o.cuerpo || ['hombre', 'mujer', 'hombre_ancho', 'hombre_alto', 'mujer'][Math.floor(rnd(s * 3.1) * 5)];
  const mujer = cuerpo === 'mujer', manga = o.manga ?? (rnd(s * 5.7) < 0.55 ? 'larga' : 'corta');
  const abrigo = o.abrigo ?? rnd(s * 9.1) < 0.45;
  if (!CUERPOS[cuerpo]) throw new Error(`cuerpo ${cuerpo} sin cargar: await cargarCuerpos()`);
  const M = marcas(CUERPOS[cuerpo]), largo = mujer ? (o.pelo_largo ?? true) : false, E = estiloPelo(s, mujer, largo, o);
  const colPelo = o.pelo ?? pick(PELO, 4), colPiel = o.piel ?? pick(PIEL, 3);
  const mats = {
    arriba: tela({ color: o.arriba ?? pick(ROPA_ARRIBA, 1), rough: 0.95, trama: abrigo ? 'tela_traje' : 'tela_traje', rep: abrigo ? 30 : 46, arrugas: 0.6, trNormal: 0.5 }),
    abajo: tela({ color: o.abajo ?? pick(ROPA_ABAJO, 2), rough: 0.9, trama: 'vaquero', rep: 24, arrugas: 0.7, mapa: false }),
    zapatos: tela({ color: o.zapatos ?? (rnd(s * 2.2) < 0.5 ? 0xe9e9e6 : 0x1c1c1c), rough: 0.6, trama: 'cuero', rep: 12, arrugas: 0.2 }),
    piel: matPiel(colPiel, M, { cejas: new THREE.Color(colPelo).multiplyScalar(0.85), barba: o.barba ?? (!mujer && rnd(s * 4.3) < 0.35 ? 0.5 : 0) }),
    pelo: matPelo(colPelo, M, colPiel),
    ojos: INVISIBLE,
  };
  const P = persona(cuerpo, mats, (i, x, y, z, r, I) => {
    const k = I.H / 1.79, cintura = 0.97 * k + (abrigo ? -0.07 * k : 0), tobillo = 0.1 * k;
    // escote: por encima del cuello y, hacia los lados, solo hasta ±xc (los hombros, tapados); dEsc > 0 → piel
    const zz = cl(z / 0.08), cuello = (mujer ? 1.49 : 1.50) * k - 0.035 * zz * zz * (3 - 2 * zz), xc = (mujer ? 0.105 : 0.095) * k;
    const ea = y - cuello, eb = (xc - Math.abs(x)) * 0.6, eh = Math.max(0.012 - Math.abs(ea - eb), 0) / 0.012, dEsc = Math.min(ea, eb) - eh * eh * 0.003;
    const gA = abrigo ? 0.022 : 0.008, gB = mujer ? 0.012 : 0.02;
    switch (r) {
      case RG.eye: return ['ojos', 0];
      case RG.head: return vestirCabeza(x, y, z, r, M, E);
      case RG.neck: case RG.torso: case RG.thigh: {
        // borde del pelo (cuello y, con melena, la espalda hasta los hombros): la distancia con signo sirve para cortar bien
        let dp = -1;
        if (r === RG.neck) dp = distPelo(x, y, z, M, E);
        if (largo && r === RG.torso) dp = Math.min(y - (M.ey - 0.2 * k), (M.zc - 0.045 - z) * 0.5, (0.1 - Math.abs(x)) * 0.5);
        if (dp > 0) return r === RG.neck ? vestirCabeza(x, y, z, r, M, E) : ['pelo', 0.02, 0.05, dp];
        const db = (d0) => (-dp < Math.abs(d0) ? dp : d0);
        if (dEsc > 0 && r !== RG.thigh) return ['piel', 0, 1, db(dEsc)];
        if (y > cintura) return ['arriba', r === RG.thigh ? 0.022 : gA, 1, db(Math.min(y - cintura, -dEsc))];
        return ['abajo', gB, 1, cintura - y];
      }
      case RG.uarm: case RG.farm: case RG.hand: {
        const bc = d0 => (Math.abs(dEsc) < Math.abs(d0) ? dEsc : d0);     // cerca del escote manda su borde
        if (dEsc > 0) return ['piel', 0, 1, dEsc];
        if (manga === 'larga' || abrigo) {
          const s = limbS(I.hb, 'lowerarm01', 'wrist', x, y, z), d = (s - 0.93) * 0.21;
          return r !== RG.uarm && s > 0.93 ? ['piel', 0, 1, d] : ['arriba', r === RG.uarm ? gA : gA * 0.85, 1, bc(d)];
        }
        const s = limbS(I.hb, 'upperarm01', 'lowerarm01', x, y, z), d = (s - 0.62) * 0.26;
        return s < 0.62 ? ['arriba', gA, 1, bc(d)] : ['piel', 0, 1, d];
      }
      case RG.shin: case RG.foot: return y < tobillo || r === RG.foot ? ['zapatos', 0.012, 1, y - tobillo] : ['abajo', gB * 0.9, 1, y - tobillo];
    }
    return ['arriba', 0.01];
  }, { radioPie: 0.03, extraPie: 0.006 });
  ponerOjos(P, M, o.ojos ?? pick(IRIS, 6));
  if (o.movil !== false) {   // móvil en la mano derecha (visible en la pose 'movil')
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.15, 0.009, 2, 0.006), new THREE.MeshPhysicalMaterial({ color: 0x111215, roughness: 0.2, metalness: 0.4, clearcoat: 1 }));
    m.castShadow = true; m.visible = false; m.name = 'movil';
    P.pegar(m, 'wrist.R', V(0, 0.09, 0.03), new THREE.Euler(0, 0, 0));
    P.movil = m;
  }
  const posar = P.posar.bind(P);
  P.posar = (n, op) => {
    const r = posar(n, op);
    if (P.movil) {
      P.movil.visible = n === 'movil';
      if (n === 'movil') {     // en la mano derecha, de pie, con la pantalla hacia la cara
        P.mesh.updateMatrixWorld(true);
        const w = P.bone['wrist.R'].getWorldPosition(V()), f = P.bone['finger3-1.R'].getWorldPosition(V()); P.mesh.worldToLocal(w); P.mesh.worldToLocal(f);
        const h = P.bone.head.getWorldPosition(V()); P.mesh.worldToLocal(h);
        P.movil.removeFromParent(); P.mesh.add(P.movil);
        P.movil.position.copy(f).addScaledVector(f.clone().sub(w).normalize(), 0.02);
        P.movil.lookAt(P.mesh.localToWorld(h.clone().setY(P.movil.position.y)));
      }
    }
    return r;
  };
  return P;
}

// ------------------------------------------------------------------ AUTOBOMBA (8,5 m, chapa roja con laca, persianas de aluminio)
export function autobomba(o = {}) {
  const G = new THREE.Group(), L = 8.5, W = 2.5;
  const rojo = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xa3110e, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 });
  const alu = pbr('chapa', { sinColor: true, color: 0xc9ccd0, rough: 0.55, metal: 0.9, rep: [1, 1], normal: 0.8 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x0c1014, roughness: 0.04, metalness: 0.9 });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.18 });
  const box = (w, h, d, m, x, y, z, r = 0.04) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; G.add(b); return b; };
  // cabina (delante, +x)
  box(2.2, 2.25, W, rojo, L / 2 - 1.1, 1.75, 0, 0.12);
  box(0.06, 0.95, W - 0.3, cristal, L / 2 + 0.005, 2.25, 0, 0.02);                    // parabrisas
  for (const s of [-1, 1]) { box(1.0, 0.75, 0.05, cristal, L / 2 - 0.75, 2.3, s * (W / 2 + 0.002), 0.02); box(0.9, 0.62, 0.05, cristal, L / 2 - 1.75, 2.3, s * (W / 2 + 0.002), 0.02); }
  box(0.08, 0.45, W - 0.1, cromo, L / 2 + 0.02, 0.95, 0, 0.02);                       // parachoques
  box(0.05, 0.42, 1.2, negro, L / 2 + 0.01, 1.42, 0, 0.02);                           // calandra
  for (const s of [-1, 1]) { const f = box(0.05, 0.16, 0.32, new THREE.MeshStandardMaterial({ color: 0xf2f2ea, emissive: 0x333330, roughness: 0.1 }), L / 2 + 0.02, 1.25, s * 0.85, 0.02); f.castShadow = false; }
  // carrozado con persianas
  box(L - 2.3, 2.4, W, rojo, -1.15, 1.85, 0, 0.06);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), alu); p.position.set(-3.55 + k * 1.95, 1.95, s * (W / 2 + 0.004)); p.rotation.y = s > 0 ? 0 : Math.PI; p.receiveShadow = true;
    p.material = alu.clone(); ['map', 'normalMap', 'roughnessMap', 'aoMap'].forEach(t => { if (p.material[t]) { p.material[t] = p.material[t].clone(); p.material[t].repeat.set(1, 1); p.material[t].rotation = Math.PI / 2; p.material[t].needsUpdate = true; } });
    G.add(p);
  }
  // franja reflectante (amarillo / rojo) y bajos
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(L - 2.4, 0.16), new THREE.MeshStandardMaterial({ color: 0xd8d200, roughness: 0.5 }));
    f.position.set(-1.15, 1.2, s * (W / 2 + 0.006)); f.rotation.y = s > 0 ? 0 : Math.PI; G.add(f);
  }
  box(L - 0.4, 0.35, W - 0.25, negro, 0, 0.72, 0, 0.03);
  // ruedas: neumático con dibujo (normal de la goma) y llanta de acero con tuercas; pasos de rueda negros
  const goma = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 });
  const llanta = new THREE.MeshStandardMaterial({ color: 0xc4c7ca, metalness: 0.85, roughness: 0.32 });
  const rueda = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0.52, z);
    const prof = new THREE.Shape(); prof.absarc(0, 0, 0.52, 0, Math.PI * 2);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 48, 1, false), goma); t.rotation.x = Math.PI / 2;
    const fl = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 12, 48), goma); fl.position.z = Math.sign(z) * 0.17;
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 40), llanta); l.rotation.x = Math.PI / 2; l.position.z = Math.sign(z) * 0.172;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 24), llanta); c.rotation.x = Math.PI / 2; c.position.z = Math.sign(z) * 0.19;
    g.add(t, fl, l, c);
    for (let k = 0; k < 10; k++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 8), llanta); n.rotation.x = Math.PI / 2; const a = k / 10 * Math.PI * 2; n.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, Math.sign(z) * 0.2); g.add(n); }
    g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); G.add(g);
    const paso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32, 1, true, -Math.PI / 2, Math.PI), negro);
    paso.rotation.x = Math.PI / 2; paso.position.set(x, 0.55, z + Math.sign(z) * 0.02); paso.material = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8, side: THREE.DoubleSide }); G.add(paso);
  };
  for (const s of [-1, 1]) { rueda(2.75, s * 1.06); rueda(-2.3, s * 1.06); rueda(-3.62, s * 1.06); }
  // espejos, tiradores, peldaños y matrícula en blanco
  for (const s of [-1, 1]) {
    box(0.05, 0.42, 0.24, negro, L / 2 - 0.15, 2.35, s * (W / 2 + 0.2), 0.02); box(0.32, 0.03, 0.03, negro, L / 2 - 0.15, 2.35, s * (W / 2 + 0.08), 0.01);
    box(0.5, 0.06, 0.3, alu, L / 2 - 1.3, 0.62, s * (W / 2 - 0.05), 0.01); box(0.5, 0.06, 0.3, alu, L / 2 - 1.3, 1.02, s * (W / 2 - 0.05), 0.01);
    box(0.18, 0.04, 0.03, cromo, L / 2 - 1.55, 1.85, s * (W / 2 + 0.02), 0.01);
    box(0.02, 1.3, 0.02, negro, L / 2 - 1.25, 2.0, s * (W / 2 + 0.003), 0.005);     // junta de la puerta
  }
  box(0.02, 0.11, 0.52, new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 }), L / 2 + 0.03, 0.8, 0, 0.01);
  // puente de luces (azules, apagadas salvo que se pida)
  const az = new THREE.MeshStandardMaterial({ color: 0x1d4fff, emissive: o.luces ? 0x2a5cff : 0x050a20, emissiveIntensity: o.luces ? 2 : 1, roughness: 0.2, transparent: true, opacity: 0.9 });
  box(0.35, 0.14, 1.9, az, L / 2 - 0.5, 2.95, 0, 0.05);
  // escalera en el techo
  for (const s of [-1, 1]) box(5.6, 0.06, 0.06, alu, -1.3, 3.15, s * 0.32, 0.01);
  for (let k = 0; k < 18; k++) box(0.04, 0.04, 0.64, alu, -4.0 + k * 0.32, 3.15, 0, 0.01);
  G.userData = { L, W };
  return G;
}
