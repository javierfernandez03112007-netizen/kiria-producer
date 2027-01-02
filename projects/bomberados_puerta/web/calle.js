// LA CALLE de «Faltan tres piezas»: el bloque de viviendas de los 70 que llena el fondo de TODO el vídeo, su acera y la plaza-aparcamiento de asfalto. Metros; fachada en z = 0.
//   const C = await makeCalle(THREE, R, { scene, E, renderer, S, T, SIT }) → { G, set(t, cam), … }
//   set(t): solo mueve el aire (toldos, ropa, hojas, la cortina del balcón abierto) en el sombreador; nada se recalcula. Función pura de t.
// Cómo está hecha: calle_plano.js (la obra, geometría pura) + calle_kit.js (mallas) + calle_capas.js (texturas) + calle_mat.js (materiales). La luz del cielo y los rebotes van horneados
// por vértice (calle_luz.webp, lo hace calle_hornear.js con el mismo sol y el mismo cielo) y la sombra del sol, en dos mapas propios que se pintan una vez al cargar.
import { obra, COCHES } from './calle_plano.js';
import { Malla } from './calle_kit.js';
import { hazMateriales } from './calle_mat.js';
import { imagen } from './calle_capas.js';
import { ROT } from './luz.js';

const BASE = import.meta.url;
export async function makeCalle(THREE, R, ctx) {
  const { scene, E, renderer } = ctx, G = new THREE.Group(); G.name = 'calle'; scene.add(G); const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const o = obra(); E.rot = ROT; const Q = await hazMateriales(THREE, { base: BASE, E });
  // ------------------------------------------------------------------ geometrías, con su luz
  const ORD = ['fac', 'vid', 'tel', 'cal', 'asf', 'hoj', 'coc'], total = ORD.reduce((s, k) => s + o[k].nv, 0), luz = await leeLuz(total, ORD.map(k => o[k]));
  const geo = {}; let i0 = 0; for (const k of ORD) {
    const m = o[k], g = new THREE.BufferGeometry(), n = m.nv, f = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s); g.setAttribute('position', f(m.p, 3)); g.setAttribute('normal', f(m.n, 3)); g.setAttribute('uv', f(m.u, 2)); g.setAttribute('color', f(m.c, 3)); g.setAttribute('capa', f(m.k, 2)); g.setAttribute('luz', new THREE.BufferAttribute(luz.subarray(i0 * 3, (i0 + n) * 3), 3));
    if (m.n4) g.setAttribute('mov', f(m.a, 4)); if (m.n4 > 1) g.setAttribute('dat', f(m.b, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.i), 1)); g.computeBoundingSphere(); geo[k] = g; i0 += n;
  }
  // lo que aquí estorba (SIT.QUITA: cajas [x0, x1, y0, y1, z0, z1] por malla) se quita del ÍNDICE, por el centro de cada triángulo: los vértices siguen siendo los mismos y casan con la luz horneada
  for (const [k, L] of Object.entries((ctx.SIT && ctx.SIT.QUITA) || {})) { const g = geo[k], p = g.attributes.position.array, I = g.index.array, N = []; for (let i = 0; i < I.length; i += 3) { const c = [0, 1, 2].map(j => (p[I[i] * 3 + j] + p[I[i + 1] * 3 + j] + p[I[i + 2] * 3 + j]) / 3); if (!L.some(b => c[0] > b[0] && c[0] < b[1] && c[1] > b[2] && c[1] < b[3] && c[2] > b[4] && c[2] < b[5])) N.push(I[i], I[i + 1], I[i + 2]); } console.log('> calle: fuera ' + (I.length - N.length) / 3 + ' triángulos de ' + k); g.setIndex(new THREE.BufferAttribute(new Uint32Array(N), 1)); }
  { const m = o.man, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.u, 2)); g.setAttribute('capa', new THREE.Float32BufferAttribute(m.k, 2)); g.setIndex(m.i); geo.man = g; }
  const pon = (g, m, orden, recibe = true) => { const x = new THREE.Mesh(g, m); x.renderOrder = orden; x.receiveShadow = recibe; x.castShadow = false; x.matrixAutoUpdate = false; x.frustumCulled = false; G.add(x); return x; };
  // lo que tapa va antes y las superficies grandes al final: así no se pinta lo que no se ve
  const X = { fac: pon(geo.fac, Q.obra(), 0.3), vid: pon(geo.vid, Q.vidrio(), 0.25), tel: pon(geo.tel, Q.obra({ mueve: true, trans: 0.22 }), -0.2), cal: pon(geo.cal, Q.obra({ calle: true }), 0.4), asf: pon(geo.asf, Q.asfalto(), 0.5), hoj: pon(geo.hoj, Q.hojas(), 0.1) };
  pon(geo.man, Q.mancha(), 0.6, false); const autos = COCHES.map(c => { const m = new THREE.Mesh(geo.coc, Q.coche(c.c)); m.position.set(c.x, 0.004, c.z); m.rotation.y = c.giro; m.renderOrder = 0; m.receiveShadow = false; m.updateMatrixWorld(true); m.matrixAutoUpdate = false; G.add(m); return m; });
  // ------------------------------------------------------------------ las dos sombras fijas del sol: fachada (≈ 7 mm por texel) y calle (≈ 10 mm)
  const extra = autos, ciega = (alfa) => new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, ...(alfa ? { map: Q.tHoj, alphaTest: 0.42 } : {}) });
  const sombra = (U, P, res = 4096) => {
    const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160), ce = P.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / P.length); c.position.copy(ce).addScaledVector(E.dir, 70); c.up.set(0, 1, 0); c.lookAt(ce); c.updateMatrixWorld(true); const inv = c.matrixWorld.clone().invert(), b = new THREE.Box3(); for (const p of P) b.expandByPoint(p.clone().applyMatrix4(inv)); c.left = b.min.x - 0.1; c.right = b.max.x + 0.1; c.bottom = b.min.y - 0.1; c.top = b.max.y + 0.1; c.near = 1; c.far = -b.min.z + 3; c.updateProjectionMatrix();
    const dt = new THREE.DepthTexture(res, res, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(res, res, { depthTexture: dt, format: THREE.RedFormat, generateMipmaps: false });
    const e = new THREE.Scene(), A = ciega(false), H = ciega(true); for (const k of ['fac', 'tel', 'cal', 'hoj']) { const m = new THREE.Mesh(geo[k], k === 'hoj' ? H : A); m.frustumCulled = false; e.add(m); } for (const m of extra) { const n = new THREE.Mesh(m.geometry, A); n.matrixAutoUpdate = false; n.matrix.copy(m.matrixWorld); n.matrixWorldNeedsUpdate = true; n.frustumCulled = false; e.add(n); }
    const rt0 = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(e, c); renderer.setRenderTarget(rt0); A.dispose(); H.dispose();
    U.tS.value = dt; U.mS.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(c.projectionMatrix).multiply(inv); U.uPx.value.set(1 / res, 1 / res); return (c.right - c.left) / res;
  };
  const esq = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => V(x, y, z))));
  const mm = [sombra(Q.somF, esq(-13.6, 16.4, 0, 18.6, -0.6, 1.9)), sombra(Q.somC, esq(-14.6, 15.5, 0, 0.3, 0, 16))]; console.log('calle: vértices ' + total + ', sombras a ' + mm.map(x => (x * 1000).toFixed(1)).join(' y ') + ' mm');
  return { G, X, Q, autos, set(t) { Q.uT.value = t; } };
}
// la luz horneada: RGB por vértice (raíz cuadrada, de 0 a 1,2) en calle_luz.webp, sin pérdida, con la cuenta de vértices en los primeros píxeles. Si no casa con la obra, una aproximada
async function leeLuz(n, L) {
  const o = new Float32Array(n * 3);
  try { const im = await imagen(new URL('calle_luz.webp', BASE).href), d = im.data, m = d[0] * 65536 + d[1] * 256 + d[2]; if (m === n) { for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = d[(i + 2) * 4 + c] / 255; o[i * 3 + c] = v * v * 1.2; } return o; } console.log('calle: la luz horneada es de otra obra (' + m + ' vértices y hay ' + n + '); va una aproximada'); } catch (e) { console.log('calle: sin luz horneada; va una aproximada'); }
  let i = 0; for (const m of L) for (let k = 0; k < m.nv; k++, i++) { const y = m.n[k * 3 + 1], z = Math.max(0, m.n[k * 3 + 2]), u = Math.max(0, y), a = Math.max(0, -y); o[i * 3] = 0.14 + 0.13 * u + 0.1 * z + 0.06 * a; o[i * 3 + 1] = 0.145 + 0.15 * u + 0.11 * z + 0.03 * a; o[i * 3 + 2] = 0.16 + 0.24 * u + 0.12 * z; }
  return o;
}
