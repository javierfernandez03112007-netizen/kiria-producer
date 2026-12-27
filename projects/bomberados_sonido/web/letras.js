// LA OFERTA GIGANTE: un cartel de verdad, de 77 m de alto, que sale de la tierra en tres empujones (BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € AL MES), con su armazón de vigas por detrás.
// Es UNA estructura: cada renglón que sale empuja hacia arriba a los de encima. Letras de cajón (Bebas): cara de chapa pintada con su filo, cajón oscuro y grueso detrás. Todo es función pura de S.letras(t) y S.TB.
// Ejes de la estructura (grupo EST): x = a lo ancho (izquierda → derecha de la imagen = −Z → +Z del mundo), y = metros sobre la llanura, z = hacia el dron (la cara está en z = 0).
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLIFOS } from './letras_glifos.js';
import { LETRAS, LLANO, hT, h1, fb, cl, mx } from './sitios.js';
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const FONDO = 5.6, ALTO = 78;                                                                    // canto de las letras (m) · alto de toda la estructura
const RUIDO = /* glsl */`
float lh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }
`;

export async function makeLetras(THREE, R, { E, renderer, S }) {
  const TB = S.TB, G = new THREE.Group(); G.name = 'letras'; G.visible = false;
  const EST = new THREE.Group(), MES = new THREE.Group(); for (const q of [EST, MES]) { q.rotation.y = -Math.PI / 2; q.position.set(LETRAS.x, LLANO, 0); G.add(q); }

  // ---------------------------------------------------------------- las letras
  const formas = s => s.map(([e, ...hs]) => { const f = new THREE.Shape(e.map(p => new THREE.Vector2(p[0], p[1]))); f.holes = hs.map(h => new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return f; });
  const limpia = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups(); return g; };
  // extrusión de z0 (detrás) a z1 (delante) con bisel; sx, sy = metros por unidad de letra
  const extruye = (s, sx, sy, x, y, z0, z1, b) => {
    const e = s.map(c => c.map(r => r.map(p => [p[0] * sx, p[1] * sy]))), g = new THREE.ExtrudeGeometry(formas(e), { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(x, y, z0 + b);
    return limpia(toCreasedNormals(g, 0.45));
  };
  const caras = { marca: [], lema: [], precio: [], oro: [], mes: [] }, cajas = [], cajasM = [];
  const palabra = (txt, x, y, sx, sy, sep, esp, cara, o = {}) => { for (const ch of txt) { if (ch === ' ') { x += esp * sx; continue; } const q = GLIFOS[ch], co = ch === ',' ? 1.2 : 1, su = ch === ',' ? 0.18 * sy : 0; cara.push(extruye(q.s, sx * co, sy * co, x, y + su, o.z0 ?? -1.2, o.z1 ?? 0, o.b ?? 0.2)); if (o.caja) o.caja.push(extruye(q.b, sx * co, sy * co, x, y + su, -FONDO, -0.75, 0.12)); x += (q.w * co + sep) * sx; } return x; };
  const ancho = (txt, sep, esp) => [...txt].reduce((s, c) => s + (c === ' ' ? esp : GLIFOS[c].w * (c === ',' ? 1.2 : 1) + sep), -sep);
  const W = LETRAS.ancho, YP = 6.4, HP = 32.0, YL = 41.4, HL = 12.2, YM = 56.0, HM = 21.2;                                       // precio · panel del lema · marca: dónde empieza cada uno y cuánto mide
  { const a = ancho('BOMBERADOS', 0.066, 0), s = W / a; palabra('BOMBERADOS', -W / 2, YM, s, HM, 0.066, 0, caras.marca, { b: 0.34, caja: cajas }); }
  { const L = 'LA APP PARA OPOSITAR A BOMBERO', a = ancho(L, 0.088, 0.17), w = W - 3.2, s = w / a; palabra(L, -w / 2, YL + 1.45, s, 9.3, 0.088, 0.17, caras.lema, { z0: -1.5, z1: -0.25, b: 0.1 }); }
  const xE = palabra('11,90', -W / 2, YP, HP, HP, 0.07, 0, caras.precio, { b: 0.42, caja: cajas }) + 0.055 * HP, xM = palabra('€', xE, YP, HP, HP, 0, 0, caras.oro, { b: 0.42, caja: cajas }) + 0.16 * HP;
  { const w = W / 2 - xM, h = w / ancho('MES', 0.07, 0); palabra('MES', xM, YP, h, h, 0.07, 0, caras.mes, { b: 0.24, caja: cajasM }); const h2 = w / ancho('AL', 0.07, 0), hh = Math.min(h2, HP - h - 2.6); palabra('AL', xM, YP + HP - hh, h2, hh, 0.07, 0, caras.mes, { b: 0.24, caja: cajasM }); }

  // ---------------------------------------------------------------- la chapa: planchas atornilladas, chorretones, polvo pegado y tierra que resbala
  const U = { uSale: { value: 0 }, uT: { value: 0 } };
  const chapa = (nombre, color, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.rug ?? 0.4, metalness: o.met ?? 0.0, envMapIntensity: o.env ?? 1 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vNQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position; vNQ = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vNQ; uniform float uSale, uT;\n' + RUIDO).replace('#include <map_fragment>', /* glsl */`
        float frente = step(0.9, vNQ.z), bisel = step(0.2, vNQ.z) * (1.0 - frente);
        vec2 pl = vec2(vQ.x / 4.9, vQ.y / 6.3 + 0.5 * mod(floor(vQ.x / 4.9), 2.0)), ip = floor(pl), fp = fract(pl), wj = fwidth(pl) * 0.8;
        float junta = max(1.0 - smoothstep(0.010, 0.010 + wj.x, min(fp.x, 1.0 - fp.x)), 1.0 - smoothstep(0.012, 0.012 + wj.y, min(fp.y, 1.0 - fp.y))) * min(1.0, 0.02 / max(wj.x, wj.y));
        float tono = lh(ip + 3.7), sucio = ln(vec2(vQ.x * 1.7, vQ.y * 0.16)) * 0.6 + ln(vec2(vQ.x * 5.1, vQ.y * 0.5)) * 0.4, mancha = ln(vQ.xy * 0.23 + 7.0) * 0.55 + ln(vQ.xy * 0.71) * 0.3 + ln(vQ.xy * 2.3) * 0.15;
        vec3 col; ${color}
        col *= mix(1.0, 0.90 + 0.16 * tono, frente) * (1.0 - 0.16 * smoothstep(0.52, 0.95, sucio)) * (0.90 + 0.17 * mancha);
        col = mix(col, col * 0.42, junta * frente * 0.55);
        float alto = vQ.y + uSale, tierra = smoothstep(0.55, 0.36, ln(vec2(vQ.x * 0.55, vQ.y * 0.10)) * 0.6 + ln(vec2(vQ.x * 1.9, vQ.y * 0.5 + 2.0)) * 0.4 + 0.012 * alto - 0.03);      // recién salida trae tierra pegada; se le va quedando solo abajo
        col = mix(col, vec3(0.19, 0.125, 0.07) * (0.7 + 0.6 * mancha), tierra * ${(o.tierra ?? 0.8).toFixed(2)} * (0.25 + 0.75 * frente));
        diffuseColor.rgb = col;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + 0.22 * sucio + 0.5 * tierra - 0.10, 0.12, 1.0);')
        .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { vec2 inc = (vec2(lh(ip + 11.0), lh(ip + 23.0)) - 0.5) * 0.055 + (vec2(ln(vQ.xy * 0.55 + 3.0), ln(vQ.xy * 0.55 + 31.0)) - 0.5) * 0.10; vec3 qn = normalize(vNQ + vec3(inc, 0.0) * frente); normal = normalize(mat3(viewMatrix) * vec3(-qn.z, qn.y, qn.x)); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += col * (1.0 - tierra) * ${(o.propia ?? 0.12).toFixed(3)} * (0.4 + 0.6 * frente);`); };
    m.customProgramCacheKey = () => 'chapa_' + nombre; return m;
  };
  const fuego = `float k = clamp((vQ.y - ${YM.toFixed(1)}) / ${HM.toFixed(1)}, 0.0, 1.0); vec3 c0 = vec3(0.36, 0.004, 0.002), c1 = vec3(0.74, 0.060, 0.002), c2 = vec3(0.84, 0.27, 0.004); col = k < 0.45 ? mix(c0, c1, k / 0.45) : mix(c1, c2, (k - 0.45) / 0.55); col = mix(col, vec3(0.95, 0.66, 0.26), bisel);`;
  const MAT = { marca: chapa('marca', fuego, { propia: 0.24, rug: 0.40, env: 0.55 }), lema: chapa('blanca', 'col = vec3(0.54, 0.53, 0.50);', { propia: 0.10, env: 0.7, tierra: 0.38 }), precio: chapa('blanca2', 'col = mix(vec3(0.54, 0.53, 0.50), vec3(0.88, 0.40, 0.05), bisel);', { propia: 0.10, env: 0.7, tierra: 0.38 }),
    oro: chapa('oro', 'col = mix(vec3(0.84, 0.23, 0.004), vec3(0.95, 0.66, 0.26), bisel);', { propia: 0.20, env: 0.55, tierra: 0.38 }), caja: chapa('caja', 'col = vec3(0.026, 0.017, 0.016);', { propia: 0, rug: 0.5, tierra: 0.55 }), viga: chapa('viga', 'col = mix(vec3(0.155, 0.16, 0.165), vec3(0.20, 0.085, 0.035), smoothstep(0.55, 0.8, mancha));', { propia: 0, rug: 0.55, met: 0.3, tierra: 0.5 }) };
  const pon = (gs, m, d) => { const q = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; d.add(q); return q; };
  pon(caras.marca, MAT.marca, EST); pon(caras.lema, MAT.lema, EST); pon(caras.precio, MAT.precio, EST); pon(caras.oro, MAT.oro, EST); pon(caras.mes, MAT.oro, MES); pon(cajas, MAT.caja, EST); pon(cajasM, MAT.caja, MES);

  // ---------------------------------------------------------------- el armazón: dos celosías de vigas, el panel del lema, las bancadas de cada renglón con su pasarela y los tornapuntas
  const VI = [], VM = [], PA = [], caja = (L, x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(limpia(g)); };
  const barra = (L, a, b, w) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.BoxGeometry(w, d.length(), w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); L.push(limpia(g)); }, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const NX = 12, PX = (W - 5) / NX, XS = Array.from({ length: NX + 1 }, (_, i) => -W / 2 + 2.5 + i * PX), YS = [-9, 5.2, 14.4, 23.2, 32.0, 40.4, 54.2, 62.8, 71.2], ZF = -FONDO - 0.6, ZT = -FONDO - 9.6;
  for (const x of XS) { barra(VI, v3(x, -14, ZF), v3(x, 71.2, ZF), 0.62); barra(VI, v3(x, -14, ZT), v3(x, 62.8, ZT), 0.55); barra(VI, v3(x, 62.8, ZT), v3(x, 71.2, ZF), 0.4); for (let j = 1; j < YS.length - 1; j++) { barra(VI, v3(x, YS[j], ZF), v3(x, YS[j], ZT), 0.32); barra(VI, v3(x, YS[j - 1], j % 2 ? ZF : ZT), v3(x, YS[j], j % 2 ? ZT : ZF), 0.26); } }
  for (let j = 1; j < YS.length; j++) { barra(VI, v3(-W / 2, YS[j], ZF), v3(W / 2, YS[j], ZF), 0.5); if (j < YS.length - 1) barra(VI, v3(-W / 2, YS[j], ZT), v3(W / 2, YS[j], ZT), 0.42); for (let i = 0; i < NX; i++) { if ((i + j) % 2) barra(VI, v3(XS[i], YS[j - 1], ZF), v3(XS[i + 1], YS[j], ZF), 0.28); else barra(VI, v3(XS[i + 1], YS[j - 1], ZF), v3(XS[i], YS[j], ZF), 0.28); } }
  for (let i = 0; i <= NX; i += 2) barra(VI, v3(XS[i], 42.8, ZT), v3(XS[i], -12, ZT - 26), 0.6);                                                                        // tornapuntas
  const pasarela = (y, x0, x1, L) => { caja(L, x0, x1, y - 0.95, y - 0.2, -FONDO - 0.4, -0.55); caja(L, x0, x1, y - 0.2, y - 0.02, -FONDO - 0.4, 1.15); for (const h of [0.55, 1.1]) caja(L, x0, x1, y + h - 0.035, y + h + 0.035, 1.02, 1.09); for (let x = x0 + 0.1; x < x1; x += 2.4) caja(L, x, x + 0.08, y - 0.1, y + 1.1, 1.02, 1.1); for (let x = x0 + 1; x < x1; x += PX / 2) barra(L, v3(x, y - 2.0, -0.7), v3(x, y - 0.2, 1.0), 0.14); };
  pasarela(YM - 0.55, -W / 2 - 0.6, W / 2 + 0.6, VI); pasarela(YP - 0.8, -W / 2 - 0.6, xM - 0.08 * HP, VI);
  for (const x of XS) caja(VI, x - 0.45, x + 0.45, -14, YP - 1.6, -4.4, -3.5);
  caja(PA, -W / 2 - 0.4, W / 2 + 0.4, YL, YL + HL, -2.6, -1.35);                                                                                                       // el panel oscuro del lema
  for (const [y0, y1] of [[YL - 0.25, YL + 0.2], [YL + HL - 0.2, YL + HL + 0.25]]) caja(VI, -W / 2 - 0.65, W / 2 + 0.65, y0, y1, -2.7, -0.9); for (const x of [-W / 2 - 0.65, W / 2 + 0.2]) caja(VI, x, x + 0.45, YL, YL + HL, -2.7, -0.9);
  // y el del precio: una plancha oscura entre el dorso de las cifras y las vigas (las claras se leen contra lo oscuro, no contra el campo). La de «€ AL MES» sube con sus letras
  const PM = [], fr = (L, x0, x1, y0, y1) => { for (const [a, b] of [[y0 - 0.25, y0 + 0.2], [y1 - 0.2, y1 + 0.25]]) caja(L, x0 - 0.25, x1 + 0.25, a, b, -FONDO - 0.28, -FONDO + 0.5); }, xC = xM - 0.09 * HP;
  caja(PA, -W / 2 - 0.4, xC, YP - 0.7, YP + HP + 0.9, -FONDO - 0.26, -FONDO - 0.03); caja(PM, xC + 0.12, W / 2 + 0.4, YP - 0.7, YP + HP + 0.9, -FONDO - 0.26, -FONDO - 0.03); fr(VI, -W / 2 - 0.4, xC - 0.25, YP - 0.7, YP + HP + 0.9); fr(VM, xC + 0.4, W / 2 + 0.4, YP - 0.7, YP + HP + 0.9);
  for (let x = xM + 0.6; x < W / 2; x += 6.4) { barra(VM, v3(x, -14, ZF - 0.05), v3(x, HP + 1, ZF - 0.05), 0.5); barra(VM, v3(x, -14, -3.6), v3(x, YP - 1.4, -3.6), 0.8); } pasarela(YP - 0.8, xM - 0.4, W / 2 + 0.6, VM);
  pon(VI, MAT.viga, EST); pon(PA, MAT.caja, EST); pon(VM, MAT.viga, MES); pon(PM, MAT.caja, MES);

  // ---------------------------------------------------------------- la tierra rota: un caballón a cada lado de la raja, con surcos y terrones
  const CAB = (() => {
    const nx = 34, nz = 250, x0 = 317, x1 = 352, g = new THREE.BufferGeometry(), p = [], a = [], q = [], uv = [], ix = [];
    const alza = (x, z) => { const d = x < 333 ? 328.6 - x : x - 338.5, an = 61 + 6 * fb(x * 0.35 + (z > 0 ? 9 : 0), 4.2), e = 1 - sm(an - 3, an + 3, Math.abs(z)); if (d < 0) return -2.5 * e; const l = 2.0 + 8.5 * fb(z * 0.13 + 3.1, x < 333 ? 1.5 : 7.5) + 4.0 * fb(z * 0.55, x < 333 ? 11.5 : 17.5) - 1.2, k = d / l; return k > 1 ? 0 : e * (x < 333 ? 0.62 : 1) * (1.4 + 3.4 * fb(z * 0.13 + 9.7, x < 333 ? 3.3 : 5.9)) * Math.pow(1 - k, 1.5) * (0.62 + 0.85 * fb(x * 0.55, z * 0.55)) * sm(-0.05, 0.12, k); };
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = mx(x0, x1, i / nx), z = mx(-72, 72, j / nz), h = alza(x, z); p.push(x, hT(x, z) + h, z); a.push(h); uv.push(x / 9, z / 9); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const o = i * (nz + 1) + j; ix.push(o, o + 1, o + nz + 1, o + 1, o + nz + 2, o + nz + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = R.pbr('tierra', { color: 0xa08468, normal: 1.6, ao: false }), u = { uCab: { value: 0 } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uCab; varying float vH;').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += aH * (uCab - 1.0) - 0.30 * (1.0 - smoothstep(0.02, 0.35, abs(aH))) - 0.5 * (1.0 - smoothstep(0.0, 0.12, uCab)); vH = aH;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\n' + RUIDO).replace('#include <color_fragment>', '#include <color_fragment>\nif (abs(vH) < 0.03) discard; diffuseColor.rgb *= 0.62 + 0.75 * ln(vMapUv * 7.0) * ln(vMapUv * 23.0 + 5.0) + 0.10 * vH;'); };
    const M = new THREE.Mesh(g, m); M.receiveShadow = M.castShadow = true; M.frustumCulled = false; G.add(M); return { M, u };
  })();

  // ---------------------------------------------------------------- los empujones: cuándo, cuánto y dónde rompen
  const X0 = -W / 2, X1 = W / 2, GOL = [{ t: TB.marca, d: 0.62, f: 1.0, a: X0, b: X1 }, { t: S.T.que9 - 0.05, d: 0.5, f: 0.62, a: X0, b: X1 }, { t: TB.precio, d: 0.5, f: 1.35, a: X0, b: xM - 2 }, { t: TB.mes, d: 0.42, f: 0.9, a: xM, b: X1 }, { t: TB.casa + 0.05, d: 0.6, f: 0.7, a: X0, b: X1 }];
  // terrones: salen disparados, caen con la gravedad de verdad y se quedan en el suelo hasta que la tierra se cierra
  const NT = [260, 120, 340, 90, 0], TE = []; let k = 0; GOL.forEach((g, i) => { for (let j = 0; j < NT[i]; j++, k++) { const r = n => h1(k * 9 + n), del = r(1) < 0.8, x = del ? 328.5 - 2 * r(2) : 338.5 + 2 * r(2), z = mx(g.a, g.b, r(3)), vy = (2.2 + 7.0 * r(4) * r(4)) * Math.sqrt(g.f), t = 0.16 + 0.95 * Math.pow(r(5), 5) * g.f; TE.push({ t0: g.t + 0.02 + 0.55 * g.d * r(6), x, z, vx: (del ? -1 : 1) * (0.8 + 13 * r(7) * r(7)), vz: (r(8) - 0.5) * 6, vy, s: t, k }); } });
  const gt = new THREE.IcosahedronGeometry(1, 1), pp = gt.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), n = 0.62 + 0.75 * fb(x * 1.6 + z * 1.1 + 5, y * 1.6 - z * 0.9 + 9); pp.setXYZ(i, x * n, y * n * 0.82, z * n * 1.1); } gt.computeVertexNormals();
  const TER = new THREE.InstancedMesh(gt, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), TE.length); TER.castShadow = true; TER.receiveShadow = false; TER.frustumCulled = false; G.add(TER); const cT = new THREE.Color(); TE.forEach((q, i) => TER.setColorAt(i, cT.setRGB(0.085 + 0.075 * h1(i + 77), 0.054 + 0.047 * h1(i + 77), 0.030 + 0.026 * h1(i + 77))));
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function terrones(t) {
    const baja = sm(TB.casa, TB.casa + 0.55, t); let n = 0;
    for (const q of TE) { const e = t - q.t0; if (e < 0 || baja > 0.99) continue; const g0 = hT(q.x, q.z), tc = q.vy / 9.8 + Math.sqrt(q.vy * q.vy / 96 + 0.1), v = Math.min(e, tc), ro = e > tc ? 0.5 * (1 - Math.exp(-(e - tc) * 4)) : 0, x = q.x + q.vx * (v + ro * 0.6), z = q.z + q.vz * (v + ro * 0.6); let y = g0 + 0.3 + q.vy * v - 4.9 * v * v; if (e > tc) { const b = (e - tc) / 0.35; y = hT(x, z) + 0.2 * q.s + (b < 1 ? 0.6 * 4 * b * (1 - b) * q.s : 0); }
      const gi = v * (2 + 4 * h1(q.k + 31)) + ro * 2; _m.compose(_p.set(x, y - 2.5 * baja * q.s - baja, z), _q.setFromEuler(_e.set(gi + q.k, gi * 0.7 + q.k * 2, gi * 0.4)), _s.setScalar(q.s * Math.min(1, e / 0.05))); TER.setMatrixAt(n++, _m); }
    TER.count = n; TER.visible = n > 0; TER.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- el polvo: bocanadas cocidas (luz del sol dentro) que se abren, se frenan y se deshacen; y la tierra que resbala por las letras
  const TX = await new THREE.TextureLoader().loadAsync(new URL('./letras/polvo.webp', import.meta.url).href); TX.colorSpace = THREE.NoColorSpace; TX.premultiplyAlpha = false; TX.anisotropy = 2;
  const PO = []; let s = 0; const NP = [74, 34, 84, 26, 60];                                                                                                                   // [t0, vida, x, y, z, vx, vy, vz, tamaño inicial, final, densidad, frena, caída]
  GOL.forEach((g, i) => { for (let j = 0; j < NP[i]; j++, s++) { const r = n => h1(s * 13 + n + 4000), del = r(1) < 0.72, z = mx(g.a - 2, g.b + 2, (j + r(2)) / NP[i]), alto = r(3); PO.push([g.t + 0.6 * g.d * r(4) * r(4), (del ? 0.9 + 0.9 * r(5) : 1.3 + 1.9 * r(5)), del ? mx(319, 326, r(6)) : mx(341, 350, r(6)), LLANO + 0.5 + 2.5 * r(7), z, (del ? -1 : 1) * (4 + 20 * r(8)) * g.f, (1 + (del ? 7 : 17) * alto * alto) * g.f, (r(9) - 0.5) * 12, 3 + 3 * r(10), (del ? 7 + 7 * r(11) : 14 + 14 * r(11)) * (0.75 + 0.3 * g.f), (del ? (i ? 0.22 : 0.14) : 0.5) + (del ? 0.26 : 0.34) * r(12), 2.6, 0]); } });
  const NS = [64, 30, 78, 22, 0]; GOL.forEach((g, i) => { for (let j = 0; j < NS[i]; j++, s++) { const r = n => h1(s * 13 + n + 6000), z = mx(g.a, g.b, (j + r(2)) / NS[i]), v = Math.pow(r(3), 2); PO.push([g.t + 0.02 + 0.35 * g.d * r(4), 0.42 + 0.32 * r(5), mx(324, 328, r(6)), LLANO + 0.5, z, -(2 + 9 * r(8)), (11 + (i ? 27 : 40) * v) * Math.min(1, g.f), (r(9) - 0.5) * 9, 1.6 + 1.6 * r(10), (4.5 + 5 * r(11)) * (0.8 + 0.3 * g.f), 0.7 + 0.3 * r(12), 2.1, 2]); } });      // surtidores de tierra: suben de golpe y caen
  GOL.forEach((g, i) => { if (i === 3) return; for (let j = 0; j < 22; j++, s++) { const r = n => h1(s * 13 + n + 7000), l = j % 2 ? 1 : -1; PO.push([g.t + 0.05 + 0.5 * g.d * r(4), 1.8 + 1.6 * r(5), mx(322, 346, r(6)), LLANO + 1 + 3 * r(7), l * (56 + 7 * r(1)), (r(8) - 0.6) * 14, (3 + 13 * r(3)) * g.f, l * (8 + 26 * r(9)) * g.f, 4 + 3 * r(10), (13 + 13 * r(11)) * (0.75 + 0.3 * g.f), 0.5 + 0.35 * r(12), 2.2, 0]); } });       // y polvo grande por las dos puntas
  GOL.forEach((g, i) => { if (i === 3) return; for (let j = 0; j < 34; j++, s++) { const r = n => h1(s * 13 + n + 8000); PO.push([g.t + 0.04 + 0.55 * g.d * r(4), 1.1 + 1.3 * r(5), mx(318, 326, r(6)), LLANO + 1 + 1.5 * r(7), mx(g.a - 1, g.b + 1, (j + r(2)) / 34), -(14 + 52 * r(8)) * g.f, 1 + 3 * r(3), (r(9) - 0.5) * 16, 2.4 + 2 * r(10), 6 + 7 * r(11), (i ? 0.30 : 0.22) + 0.28 * r(12), 2.0, 0]); } });       // y un rodillo bajo de polvo que corre por el rastrojo hacia el dron
  const cornisa = [[0, YM + HM, 46, X0, X1], [0, YM, 40, X0, X1], [1, YL + HL, 26, X0, X1], [1, YL, 22, X0, X1], [2, YP + HP, 60, X0, xM - 2], [2, YP, 30, X0, xM - 2], [3, YP + HP, 20, xM, X1], [3, YP + 14, 14, xM, X1]];       // de dónde cae: renglón, altura final, cuántas, ancho
  const CAE = []; cornisa.forEach(([g, y, n, a, b]) => { for (let j = 0; j < n; j++, s++) { const r = q => h1(s * 13 + q + 9000); CAE.push([GOL[g].t + GOL[g].d * (0.40 + 0.9 * r(1) * r(1)), 0.6 + 0.6 * r(2), 328.4 - 1.2 * r(3), y, mx(a, b, r(4)), -0.6 - 1.5 * r(5), 0, (r(6) - 0.5) * 1.2, 0.7 + 0.8 * r(7), 2.6 + 2.6 * r(8), (g ? 0.45 : 0.30) + 0.3 * r(9), 0, 1]); } });
  // con la MARCA el polvo no la tapa: el de delante se queda a sus pies (2: techo a un 20 % de la letra), el de detrás es tierra oscura que la recorta (3) y casi no cae nada de la cornisa (1)
  for (const q of [...PO, ...CAE]) if (q[0] < TB.marca + 0.62 + 0.5 && q[0] < S.T.que9 - 0.06) q[13] = q[12] === 1 ? 1 : Math.abs(q[4]) > 55 ? 0 : q[2] > 334 ? 3 : 2;
  const TOD = [...PO, ...CAE], N = TOD.length, gp = new THREE.InstancedBufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gp.setIndex([0, 1, 2, 0, 2, 3]);
  const A = [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage)); A.forEach((a, i) => gp.setAttribute('i' + i, a));
  const mp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tx: { value: TX }, uSol: { value: new THREE.Color(1.0, 0.77, 0.54).multiply(E ? E.sol.color : new THREE.Color(1, 1, 1)).multiplyScalar(1.12) } }, vertexShader: /* glsl */`
      attribute vec4 i0, i1, i2; varying vec2 vU, vE; varying vec4 vD; varying float vY;                 // i0: sitio y tamaño · i1: giro, variante, alfa, estira
      void main() { float c = cos(i1.x), s = sin(i1.x); vec2 q = position.xy; vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vec4 v = viewMatrix * vec4(i0.xyz, 1.0); v.xy += vec2(r.x, r.y * i1.w) * i0.w; vY = i0.y + r.y * i1.w * i0.w; gl_Position = projectionMatrix * v; float n = mod(i1.y, 4.0); vU = (q * 0.485 + 0.5 + vec2(mod(n, 2.0), floor(n / 2.0))) * 0.5; vD = i1; vE = i2.xy; }`,
    fragmentShader: /* glsl */`uniform sampler2D tx; uniform vec3 uSol; varying vec2 vU, vE; varying vec4 vD; varying float vY;                                 // vE: cuánto se oscurece · hasta qué altura llega
      void main() { vec4 q = texture2D(tx, vU); float a = q.a * smoothstep(0.0, 0.55, q.a - 0.5 * (1.0 - vD.z)) * vD.z * smoothstep(${(LLANO - 0.8).toFixed(1)}, ${(LLANO + 2.5).toFixed(1)}, vY) * (1.0 - smoothstep(vE.y - 5.0, vE.y, vY)); if (a < 0.004) discard; vec3 c = mix(vec3(0.20, 0.165, 0.145), uSol, smoothstep(0.02, 0.95, q.r)); if (vD.y > 3.5) c *= vec3(0.42, 0.34, 0.27); c *= mix(vec3(1.0), vec3(0.20, 0.145, 0.115), vE.x); gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const POL = new THREE.Mesh(gp, mp); POL.frustumCulled = false; POL.renderOrder = 17; G.add(POL);
  const est = { marca: 0, lema: 0, precio: 0, mes: 0 };
  // cuánto le falta a la estructura para estar arriba del todo (≤ 0): bajo tierra → marca fuera → lema fuera → precio fuera
  const E1 = YM - 3.4, E2 = YL - 2.2, sube = q => -(ALTO + 2.5) + (ALTO + 2.5 - E1) * q.marca + (E1 - E2) * q.lema + E2 * q.precio, subeM = q => -(HP + 7) * (1 - q.mes);
  function polvo(t) {
    let n = 0; const techo = LLANO + mx(46, 7.4, sm(TB.marca + 0.10, TB.marca + 0.36, t)), claro = sm(TB.marca + 0.62, TB.marca + 1.02, t), y0 = sube(est), y3 = Math.min(subeM(est), y0);
    TOD.forEach((q, i) => { const e = t - q[0]; if (e < 0 || e > q[1]) return; const u = e / q[1], fr = q[11] ? (1 - Math.exp(-q[11] * e)) / q[11] : e, x = q[2] + q[5] * fr + 0.6 * e, z = q[4] + q[7] * fr + 0.9 * e; let y = q[3] + q[6] * fr + (q[11] ? 1.2 * e : 0), a = q[10] * Math.min(1, e / 0.07) * Math.pow(1 - u, 1.15), w = mx(q[8], q[9], 1 - Math.pow(1 - u, 2.4)), es = 1;
      if (q[12] === 2) { y -= 5.5 * e * e; es = 1.5; if (y < LLANO - 1) return; } else if (q[12]) { if (q[13]) a *= 0.45 * (1 - sm(TB.marca + 0.26, TB.marca + 0.38, t)); y = LLANO + q[3] + (i >= N - 34 ? y3 : y0) - 6.5 * e * e; es = 1 + 2.6 * u; if (y < LLANO + 1) return; a *= 0.8; }
      A[0].setXYZW(n, x, y, z, w); A[1].setXYZW(n, q[12] === 1 ? 0 : (h1(i) - 0.5) * 1.1 + (h1(i + 50) - 0.5) * 0.5 * e, (i % 4) + (q[12] === 2 ? 4 : 0), q[13] === 3 ? a * mx(1.7, 1, claro) : a, es); A[2].setXYZW(n, q[13] === 3 ? 0.85 * (1 - claro) : q[13] === 2 ? 0.35 * (1 - claro) : 0, q[13] === 2 ? techo : 999, 0, 0); n++; });
    gp.instanceCount = n; POL.visible = n > 0; if (n) A[0].needsUpdate = A[1].needsUpdate = A[2].needsUpdate = true;
  }

  const sol = E && E.sol, FAR0 = sol ? sol.shadow.camera.far : 0, NB0 = sol ? sol.shadow.normalBias : 0; let lejos = false;
  function set(t) {
    const act = t > TB.marca - 0.02 && t < TB.casa + 2.2; G.visible = act;
    if (sol && act !== lejos) { lejos = act; sol.shadow.camera.far = act ? 320 : FAR0; sol.shadow.normalBias = act ? 0.12 : NB0; sol.shadow.camera.updateProjectionMatrix(); }
    if (!act) return;
    if (sol && t < TB.casa + 0.56) sol.position.addScaledVector(E.dir, 100);                      // la estructura pasa de los 60 m a los que está el sol de la sombra: se aleja (la luz no cambia, es paralela)
    Object.assign(est, S.letras(t)); let tem = 0; GOL.forEach(g => { const e = t - g.t - 0.42 * g.d; if (e > 0) tem += g.f * 0.22 * Math.exp(-e / 0.16) * Math.sin(e * 46); });
    const y = sube(est) + tem, ym = Math.min(subeM(est) + tem * 0.5, y); EST.visible = est.marca > 0.002; MES.visible = est.mes > 0.002; EST.position.y = LLANO + y; MES.position.y = LLANO + ym; U.uSale.value = y;
    CAB.u.uCab.value = Math.min(1, 0.62 * cl(est.marca * 1.6) + 0.10 * cl(est.lema) + 0.28 * cl(est.precio)); CAB.M.visible = CAB.u.uCab.value > 0.01;
    terrones(t); polvo(t);
  }
  return { G, set, MAT, EST, MES };
}
