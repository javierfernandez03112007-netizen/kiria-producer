// LA PRESA: la pared (hormigón en tongadas de 1,5 m, bloques de 12 m, chorretones, cal y musgo), la coronación (losas, junta de borde, línea amarilla gastada), la barandilla (abierta en el tramo de él, con dos postes y la cadena quitada), el pretil del lago y los SEGUROS (el anclaje).
//   const P = await makePresa(THREE, R, { E, renderer, SIT }) → { G, set(t), ancla('ojal' | 'mosqueton') }      La forma sale de sitios.js (borde, talud, enPared). Nada se mueve: es función del sitio
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ruidoTex } from './ruido.js';
import { ARCO, borde, talud, enPared, HUECO, SEGURO, CAE, h1, cl, mx } from './sitios.js';
const TAU = Math.PI * 2, PAS = { d: 42, s0: -83, s1: -19, puerta: -20.6, pates: -47 };                  // la pasarela de servicio: profundidad, de dónde a dónde, la puerta de la galería y la escalera de pates (dan la medida de la altura)

// el hormigón: base de Poly Haven + el dibujo de la obra, en metros (vMu = [a lo largo, hacia abajo o hacia dentro])
export function hormigon(THREE, R, { pared = true, color = 0xffffff, rep = 2.6 } = {}) {
  const m = R.pbr('hormigon', { color, ao: false, normal: pared ? 1.25 : 0.9 }); m.envMapIntensity = 1; m.customProgramCacheKey = () => 'hormigon_presa' + pared;
  m.onBeforeCompile = s => { s.uniforms.tRu = { value: ruidoTex(THREE) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aM; varying vec2 vMu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMu = aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vMu; uniform sampler2D tRu; float gAsp = 0.0, gMoja = 0.0;
      float raya(float x, float paso, float ancho, float fw) { float d = (0.5 - abs(fract(x / paso) - 0.5)) * paso, w = ancho * 0.5 + fw * 0.75; return (1.0 - smoothstep(w * 0.55, w, d)) * min(1.0, ancho / w); }
      float hId(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 m = vMu, fw = vec2(length(vec2(dFdx(m.x), dFdy(m.x))), length(vec2(dFdx(m.y), dFdy(m.y)))); vec3 c = diffuseColor.rgb; float l0 = dot(c, vec3(0.33)); c = mix(vec3(l0), c, 0.55) * vec3(1.02, 1.0, 0.97);
        vec4 a = texture2D(tRu, m / 31.0), b = texture2D(tRu, m / 6.1 + 0.37), g = texture2D(tRu, m / 1.7 + 0.11);
        ${pared ? `
        float ton = floor(m.y / 1.5), blo = floor(m.x / 12.0), id = hId(vec2(blo, ton)); c *= 1.62 * (0.88 + 0.17 * id) * (0.74 + 0.52 * a.r) * (0.86 + 0.28 * b.g);
        float jh = raya(m.y, 1.5, 0.022, fw.y), jv = raya(m.x, 12.0, 0.045, fw.x), jp = raya(m.x + 1.5 * mod(ton, 2.0), 3.0, 0.010, fw.x), t3 = floor(m.y / 4.5), i3 = hId(vec2(blo, t3 + 40.0)), aj = abs(fract(m.y / 4.5 + 0.5) - 0.5) * 4.5, av = abs(fract(m.x / 12.0 + 0.5) - 0.5) * 12.0;
        // vistas de lejos: cada tongada grande con su tono, y la junta con su mancha ancha y blanda
        c *= 0.86 + 0.26 * i3; c *= 1.0 - 0.34 * smoothstep(0.42 + fw.y, 0.0, aj) * (0.55 + 0.9 * b.r) - 0.40 * smoothstep(0.55 + fw.x, 0.0, av) * (0.6 + 0.8 * a.g);
        // agujeros del encofrado (dos por panel) con su reguero de óxido
        vec2 q = vec2(m.x + 1.5 * mod(ton, 2.0), m.y) / vec2(1.5, 0.75) - 0.5, iq = floor(q), dq = (q - iq - 0.5) * vec2(1.5, 0.75); float ag = (1.0 - smoothstep(0.014, 0.014 + 0.006 + fw.y, length(dq))) * min(1.0, 0.02 / (fw.y + 0.01));
        // chorretones negros que bajan de las juntas y de la coronación; cal blanca; musgo arriba
        float ch = texture2D(tRu, vec2(m.x / 14.0, m.y / 120.0)).b, c2 = texture2D(tRu, vec2(m.x / 5.0 + 0.3, m.y / 46.0)).b, bajo = fract(m.y / 1.5), arr = exp(-m.y / 7.0);
        float neg = smoothstep(0.50, 0.74, ch + 0.20 * arr) * (0.45 + 0.55 * b.r) + 0.55 * smoothstep(0.56, 0.78, c2 + 0.13 * arr) * (1.0 - 0.5 * bajo); c *= mix(vec3(1.0), vec3(0.40, 0.40, 0.385), clamp(neg, 0.0, 1.0) * 0.86); { float ag2 = texture2D(tRu, vec2(m.x / 37.0 + 0.2, m.y / 300.0)).b, ag3 = texture2D(tRu, vec2(m.x / 9.5 + 0.7, m.y / 90.0 + 0.4)).b; c *= mix(vec3(1.0), vec3(0.42, 0.42, 0.41), 0.80 * smoothstep(0.50, 0.70, ag2 + 0.22 * exp(-m.y / 26.0)) * (0.35 + 0.65 * b.r)); c = mix(c, vec3(0.70, 0.68, 0.63), 0.42 * smoothstep(0.60, 0.80, ag3) * smoothstep(0.35, 0.6, a.g)); }
        float cal = smoothstep(0.62, 0.80, texture2D(tRu, vec2(m.x / 7.0 + 0.61, m.y / 60.0 + 0.2)).b) * (1.0 - bajo) * smoothstep(0.42, 0.6, b.r) * smoothstep(0.16, 0.05, fw.y); c = mix(c, vec3(0.62, 0.60, 0.56), 0.42 * cal);
        float mus = smoothstep(0.52, 0.80, a.r * 0.5 + b.g * 0.35 + 0.42 * arr) * (0.25 + 0.75 * arr); c = mix(c, vec3(0.050, 0.062, 0.030), 0.55 * mus);
        c *= 1.0 - 0.62 * jh - 0.70 * jv - 0.28 * jp - 0.55 * ag; c *= 1.0 + 0.16 * raya(m.y - 0.022, 1.5, 0.018, fw.y) * smoothstep(0.10, 0.03, fw.y); gAsp = -0.12 * neg;
        // a media pared, la pasarela de servicio (s < ${PAS.s1}): su sombra, larga y ladeada; y al final, la puerta de la galería (acero azul, con su marco claro y su dintel)
        { float dp = m.y - ${PAS.d.toFixed(1)}, so = smoothstep(-0.02, 0.06 + fw.y, dp) * smoothstep(0.80 + fw.y, 0.62, dp) * step(m.x, ${(PAS.s1 - 1.0).toFixed(1)}); c *= 1.0 - 0.52 * so;
          vec2 pu = vec2(m.x - ${PAS.puerta.toFixed(1)}, ${PAS.d.toFixed(1)} - m.y); vec2 f2 = max(fw, vec2(0.004)); vec4 r = vec4(smoothstep(-0.95 - f2.x, -0.95, pu.x), smoothstep(0.95 + f2.x, 0.95, pu.x), smoothstep(-0.02, 0.02, pu.y), smoothstep(2.55 + f2.y, 2.55, pu.y)); float ma = r.x * r.y * r.z * r.w; c = mix(c, vec3(0.50, 0.49, 0.46) * (0.8 + 0.4 * b.g), 0.85 * ma);
          vec4 r2 = vec4(smoothstep(-0.68 - f2.x, -0.68, pu.x), smoothstep(0.68 + f2.x, 0.68, pu.x), smoothstep(0.03, 0.07, pu.y), smoothstep(2.22 + f2.y, 2.22, pu.y)); float ho = r2.x * r2.y * r2.z * r2.w; c = mix(c, vec3(0.035, 0.075, 0.115) * (0.7 + 0.6 * b.r) * (1.0 - 0.6 * smoothstep(0.012 + f2.x, 0.004, abs(pu.x))), ho); }` : `
        float bo = 1.0 - smoothstep(0.47, 0.48, m.y), los = floor(m.x / 5.0), id = hId(vec2(los, step(0.48, m.y))); c *= 1.70 * (0.90 + 0.14 * id) * (0.72 + 0.50 * a.r) * (0.84 + 0.32 * b.g) * (0.90 + 0.20 * g.g); c = mix(c, c * 1.16 * vec3(1.02, 1.01, 0.98), bo);
        float jl = raya(m.x, 5.0, 0.014, fw.x), jb = (1.0 - smoothstep(0.004, 0.012 + fw.y, abs(m.y - 0.475))), j2 = (1.0 - smoothstep(0.004, 0.012 + fw.y, abs(m.y - 2.6)));
        // manchas: agua seca, aceite, y polvo claro que se junta en las juntas y al pie del pretil
        float man = smoothstep(0.55, 0.80, b.r); c *= 1.0 - 0.30 * man; c *= 1.0 - 0.42 * smoothstep(0.66, 0.82, texture2D(tRu, m / 11.0 + 0.7).r); c = mix(c, vec3(0.34, 0.29, 0.22), 0.34 * smoothstep(0.55, 0.85, a.r * 0.4 + g.r * 0.6) + 0.42 * smoothstep(4.0, 4.7, m.y));
        // musgo y hierbajos secos en la junta de borde
        c = mix(c, vec3(0.085, 0.085, 0.040), 0.7 * smoothstep(0.035, 0.0, abs(m.y - 0.475)) * smoothstep(0.45, 0.62, g.r));
        c *= 1.0 - 0.60 * jl - 0.66 * jb - 0.5 * j2;
        // la línea amarilla de «no pasar», gastada
        float li = smoothstep(0.050, 0.044, abs(m.y - 0.72)) * smoothstep(0.30, 0.62, 0.6 * g.g + 0.4 * b.g + 0.10); c = mix(c, vec3(0.62, 0.37, 0.035) * (0.7 + 0.5 * g.g), 0.86 * li);
        gAsp = -0.10 * man;`}
        // grano fino: los áridos, cuando se ve de cerca
        float cerca = 1.0 - smoothstep(0.002, 0.010, max(fw.x, fw.y)); if (cerca > 0.0) { vec4 e = texture2D(tRu, m / 0.31), e2 = texture2D(tRu, m / 0.093 + 0.5); c *= mix(1.0, (0.80 + 0.40 * e.g) * (0.86 + 0.28 * e2.g) * (1.0 - 0.45 * e2.a * step(0.4, e.r)), cerca); }
        diffuseColor.rgb = c; }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * 1.12 + gAsp, 0.35, 1.0);'); };
  return m;
}

// la cinta de los seguros: azul, con los cantos claros y las costuras blancas en los dos extremos
function cintaTex(THREE) { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#17489a'; g.fillRect(0, 0, 64, 512); for (let y = 0; y < 512; y += 4) { g.fillStyle = y % 8 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)'; g.fillRect(0, y, 64, 2); } g.fillStyle = '#e8b21c'; g.fillRect(3, 0, 5, 512); g.fillRect(56, 0, 5, 512); g.strokeStyle = '#f2efe6'; g.lineWidth = 3; for (const y0 of [18, 400]) { g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(i % 2 ? 48 : 16, y0 + i * 7.5); g.stroke(); g.strokeRect(15, y0 - 4, 34, 98); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export async function makePresa(THREE, R, { E, SIT, S }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'presa'; const { R: RA, ancho, alto, x0, x1, canto } = ARCO, REP = 2.6;
  // ------------------------------------------------ pared y coronación, en una rejilla del arco. s: a lo largo · perfil: [separación hacia el vacío, y]
  const S0 = [], paso = s => (Math.abs(s + 4) < 16 ? 1 : 3); for (let s = x0; s <= x1 + 1e-6; s += paso(s)) S0.push(s);
  const malla = (perf, uvV, mat, nombre) => { const nS = S0.length, nP = perf.length, pos = new Float32Array(nS * nP * 3), uv = new Float32Array(nS * nP * 2), aM = new Float32Array(nS * nP * 2), ix = [];
    for (let i = 0; i < nS; i++) for (let j = 0; j < nP; j++) { const a = S0[i] / RA, r = RA - perf[j][0], k = i * nP + j; pos.set([r * Math.sin(a), perf[j][1], RA - r * Math.cos(a)], k * 3); uv.set([S0[i] / REP, uvV(j) / REP], k * 2); aM.set([S0[i], uvV(j)], k * 2); }
    for (let i = 0; i < nS - 1; i++) for (let j = 0; j < nP - 1; j++) { const a = i * nP + j, b = a + 1, c = a + nP, d = c + 1; ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 2)); g.setIndex(ix); g.computeVertexNormals();
    // que miren hacia fuera: la pared, a +Z; la coronación, arriba
    const n = g.attributes.normal; if ((nombre === 'pared' ? n.getZ(5) : n.getY(n.count >> 1)) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, mat); o.name = nombre; o.receiveShadow = true; o.castShadow = nombre === 'coronacion'; o.frustumCulled = false; G.add(o); return o; };
  const PP = []; for (let i = 0; i <= 4; i++) { const f = i / 4 * Math.PI / 2; PP.push([-canto + canto * Math.sin(f), -canto + canto * Math.cos(f)]); } const PD = PP.map((_, i) => i * 0.02); for (const d of [0.4, 1.2, 3, 6, 10, 15, 20, 26, 32, 37, 42, 47, 52, 57, 62, 67, 72, 78, 84, 90, 97, 104, 112]) { PP.push([talud(d), -d]); PD.push(d); }
  malla(PP, j => PD[j], hormigon(THREE, R, { pared: true }), 'pared');
  const PC = [[-canto, 0], [-0.25, 0], [-0.6, 0], [-1.2, 0], [-2, 0], [-3, 0], [-4, 0], [-4.70, 0]]; malla(PC, j => -PC[j][0], hormigon(THREE, R, { pared: false }), 'coronacion');
  // el pretil del lago: 0,95 m de alto y 0,30 de grueso, con su albardilla
  const PR = [[-4.70, 0], [-4.70, 0.90], [-4.66, 0.90], [-4.66, 1.00], [-5.04, 1.00], [-5.04, 0.90], [-5.0, 0.90], [-5.0, -9]], PRd = [2, 2.9, 2.94, 3.04, 3.42, 3.52, 3.56, 12]; const pr = malla(PR.flatMap((p, i) => (i && i < PR.length - 1 ? [p, p] : [p])), j => PRd.flatMap((p, i) => (i && i < PRd.length - 1 ? [p, p] : [p]))[j], hormigon(THREE, R, { pared: false }), 'pretil'); pr.castShadow = false;

  // ------------------------------------------------ la barandilla: postes cada 2 m, tres tubos y su placa. Abierta en el tramo de él
  const ace = new THREE.MeshStandardMaterial({ color: 0x8f979c, metalness: 0.72, roughness: 0.46 }), L = [], cil = (a, b, r, n = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate(...a.clone().addScaledVector(d, 0.5).toArray()); return g; };
  const en = (s, y, e = -0.13) => { const a = s / RA, r = RA - e; return V(r * Math.sin(a), y, RA - r * Math.cos(a)); }; const HB = [0.42, 0.76, 1.08];
  for (const [a, b] of [[x0, HUECO.x0], [HUECO.x1, x1]]) { const n = Math.round((b - a) / 2), ps = Array.from({ length: n + 1 }, (_, i) => mx(a, b, i / n)); for (const [i, s] of ps.entries()) { const cerca = Math.abs(s - 0.5) < 12; L.push(cil(en(s, 0.0), en(s, 1.10), 0.024, cerca ? 14 : 6)); if (cerca) { const g = new THREE.BoxGeometry(0.13, 0.012, 0.11); const p = en(s, 0.006); g.translate(p.x, p.y, p.z); L.push(g); } if (i) for (const h of HB) L.push(cil(en(ps[i - 1], h), en(s, h), h > 1 ? 0.024 : 0.017, cerca ? 12 : 6)); } }
  { const g = mergeGeometries(L.map(q => { q.deleteAttribute('uv'); return q; })), o = new THREE.Mesh(g, ace); o.name = 'barandilla'; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); }

  // ------------------------------------------------ la cadena de plástico (roja y blanca) que cerraba el hueco: descolgada de su poste, y tirada en el suelo
  { const n = 26, E = new THREE.TorusGeometry(0.020, 0.0052, 6, 12), o = new THREE.InstancedMesh(E, new THREE.MeshStandardMaterial({ roughness: 0.42 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e2 = new THREE.Vector3(1, 1.55, 1), col = new THREE.Color(), pts = []; const s0 = HUECO.x0, C0 = [[0.0, 0.98, 0.030], [0.02, 0.60, 0.050], [0.05, 0.22, 0.062], [0.13, 0.03, 0.090], [0.34, 0.012, 0.150], [0.56, 0.012, 0.080], [0.80, 0.012, 0.130]].map(([a, y, z]) => en(s0 + a, y, -0.13 - z)); const cu = new THREE.CatmullRomCurve3(C0); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = cu.getPointAt(u), t = cu.getTangentAt(u); q.setFromUnitVectors(V(0, 1, 0), t); q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i % 2 ? Math.PI / 2 : 0.2)); m.compose(p, q, e2); o.setMatrixAt(i, m); o.setColorAt(i, col.set(Math.floor(i / 3) % 2 ? 0xe9e6e0 : 0xc4201a)); pts.push(p); } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = 'cadena'; G.add(o); }

  // ------------------------------------------------ a media pared: la pasarela (rejilla, ménsulas y barandilla), y la escalera de pates con sus aros, de la coronación a la pasarela
  { const W = [], q3 = (s, d, e) => V(...enPared(s, d, e)), bar = (a, b, r) => W.push(cil(a, b, r, 5)), D = PAS.d, an = 1.15; const N = Math.round((PAS.s1 - PAS.s0) / 2); let ant = null;
    for (let i = 0; i <= N; i++) { const s = mx(PAS.s0, PAS.s1, i / N), a = q3(s, D, 0.02), b = q3(s, D, an), h = q3(s, D - 1.08, an), hm = q3(s, D - 0.56, an); bar(b, h, 0.026); if (i % 2 === 0) { bar(a, b, 0.040); bar(q3(s, D + 0.85, 0.02), q3(s, D, an - 0.12), 0.034); } if (ant) { bar(ant.h, h, 0.028); bar(ant.hm, hm, 0.020); bar(ant.b, b, 0.050); const g = new THREE.BufferGeometry(), P = [ant.a, ant.b, b, a].flatMap(v => [v.x, v.y, v.z]); g.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4]); g.computeVertexNormals(); W.push(g); } ant = { a, b, h, hm }; }
    const s = PAS.pates, l = 0.24; for (const k of [-1, 1]) for (let d = -0.9; d < D - 0.2; d += 6) bar(q3(s + k * l, d, 0.17), q3(s + k * l, Math.min(D, d + 6), 0.17), 0.026); for (let d = -0.6; d < D; d += 0.30) bar(q3(s - l, d, 0.17), q3(s + l, d, 0.17), 0.014);
    for (let d = 1.6; d < D - 2.2; d += 1.2) { let p0 = q3(s - l, d, 0.17); for (let i = 1; i <= 6; i++) { const f = Math.PI * i / 6, p = q3(s - 0.36 * Math.cos(f) * mx(l / 0.36, 1, Math.sin(f)), d, 0.17 + 0.66 * Math.sin(f)); bar(p0, p, 0.018); p0 = p; } } for (const f of [0.5, 0.25, 0.75].map(v => Math.PI * v)) for (let d = 1.6; d < D - 3; d += 6) bar(q3(s - 0.36 * Math.cos(f), d, 0.17 + 0.66 * Math.sin(f)), q3(s - 0.36 * Math.cos(f), Math.min(D - 2.3, d + 6), 0.17 + 0.66 * Math.sin(f)), 0.014);
    const fa = new THREE.SphereGeometry(0.13, 10, 8); fa.translate(...enPared(PAS.puerta, D - 2.75, 0.14)); const la = new THREE.Mesh(fa, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.95) })); la.name = 'farol'; G.add(la);
    const o = new THREE.Mesh(mergeGeometries(W.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })), new THREE.MeshStandardMaterial({ color: 0x5f676c, metalness: 0.45, roughness: 0.62, side: THREE.FrontSide })); o.name = 'pasarela'; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; G.add(o); }

  // ------------------------------------------------ los SEGUROS: dos placas atornilladas, su cinta a un punto y el aro. El mosquetón (con su gatillo, abierto o cerrado) lo pone cuerda.js
  const SE = new THREE.Group(); SE.position.set(SEGURO.x, 0, SEGURO.z); const dir = V(SEGURO.hacia[0], 0, SEGURO.hacia[1]).normalize(), lat = V(-dir.z, 0, dir.x); G.add(SE);
  const zinc = new THREE.MeshStandardMaterial({ color: 0xb4b9bd, metalness: 0.9, roughness: 0.36 }), cinta = new THREE.MeshStandardMaterial({ map: cintaTex(THREE), roughness: 0.88 }), tor = [], cin = [];
  for (const e of [1, -1]) { const c = dir.clone().multiplyScalar(-0.34).addScaledVector(lat, 0.20 * e), yaw = Math.atan2(dir.x, dir.z); const p = new THREE.BoxGeometry(0.15, 0.010, 0.15); p.rotateY(yaw); p.translate(c.x, 0.005, c.z); tor.push(p);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const g = new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6); const q = V(0.055 * a, 0, 0.055 * b).applyAxisAngle(V(0, 1, 0), yaw); g.translate(c.x + q.x, 0.016, c.z + q.z); tor.push(g); const v = new THREE.CylinderGeometry(0.006, 0.006, 0.014, 8); v.translate(c.x + q.x, 0.026, c.z + q.z); tor.push(v); }
    const aro = new THREE.TorusGeometry(0.030, 0.0075, 8, 20); aro.rotateY(yaw + 1.57); aro.translate(c.x, 0.040, c.z); tor.push(aro);
    // la cinta, plana, del aro de la placa al punto de unión
    const a0 = c.clone().add(V(0, 0.030, 0)).addScaledVector(dir, 0.022), b0 = dir.clone().multiplyScalar(-0.045).add(V(0, 0.016, 0)); const d = b0.clone().sub(a0), w = V(0, 1, 0).cross(d).normalize().multiplyScalar(0.0125), pos = [], uvc = [], ix = [], N = 10; for (let i = 0; i <= N; i++) { const u = i / N, q = a0.clone().addScaledVector(d, u); q.y = Math.max(0.006, q.y - 0.016 * Math.sin(Math.PI * u)); for (const [k, y] of [[1, 0.0022], [-1, 0.0022], [-1, -0.0022], [1, -0.0022]]) { pos.push(q.x + w.x * k, q.y + y, q.z + w.z * k); uvc.push(k > 0 ? 0 : 1, u); } if (i) for (let j = 0; j < 4; j++) { const A = (i - 1) * 4 + j, B = (i - 1) * 4 + (j + 1) % 4; ix.push(A, A + 4, B, B, A + 4, B + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvc, 2)); g.setIndex(ix); g.computeVertexNormals(); cin.push(g); }
  { const aro = new THREE.TorusGeometry(0.030, 0.006, 8, 24); aro.rotateX(Math.PI / 2 - 0.10); aro.translate(dir.x * -0.030, 0.014, dir.z * -0.030); tor.push(aro); }
  for (const [g, m] of [[mergeGeometries(tor.map(q => { q.deleteAttribute('uv'); return q; })), zinc], [mergeGeometries(cin), cinta]]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; SE.add(o); }
  return { G, set() {}, ojal: V(SEGURO.x, 0.014, SEGURO.z).addScaledVector(dir, -0.002), dir, lat };
}
