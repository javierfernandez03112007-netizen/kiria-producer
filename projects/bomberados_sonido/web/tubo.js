// LA TUBERÍA de «¡Ya ha explotado!»: el segundo protagonista. Acero galvanizado DN 200 con bridas, franjas rojas y soportes, de la columna del hidrante (junto a él) al depósito, a 2 km; la manguera que
// llena el camión; el temblor en su mano (S.vibra × 6 mm); el pulso naranja por el acero y el verde por el vidrio (todo lo recorrido queda encendido); y el cambio a vidrio, de la mano hacia la planta.
// Todo es función pura de t. Texturas cocidas en web/tubo/ (acero, rojo, lona: _c color · _n normal XY + rugosidad · _m metal).
//   const tb = await makeTubo(THREE, R, ctx) → { G, set(t, cam) }
import { SEP, columna, manguera, brida, abrazadera, soporte, viaducto } from './tubo_piezas.js';
import { OU } from './onda_suelo.js';

const RUTA = new URL('./tubo/', import.meta.url).href;
export async function makeTubo(THREE, R, ctx) {
  const { S, T, SIT, renderer } = ctx, TB = S.TB, { D, MANO, hT, TUBO: U, h1 } = SIT, V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'tubo';
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const SO = ctx.E.dir, SOG = `vec4(${SO.x.toFixed(4)}, ${SO.y.toFixed(4)}, ${SO.z.toFixed(4)}, 0.0)`;                                       // hacia dónde está el sol (lo manda luz.js)
  const X0 = -0.27, X1 = U.x1, yS = SIT.yTubo;                                        // el tubo empieza en la brida de la reducción de la columna
  // EL RECORRIDO: hasta x = 7, lo que manda sitios.js (la mano, la compañera, la boca de riego). Desde ahí NO baja pegado a la ladera (desde el dron parecía un bastón): va en viaducto, con una bajada recta y suave (7°, menos que
  // la mirada del dron) y dos curvas largas, hasta posarse en el llano a XC, antes de las letras. Así en pantalla es UNA línea de la mano a la planta
  const XA = 7, XM = 12, XN = 300, XC = 312, yA = yS(XA), yL = yS(XC), P0 = (yS(XA - 0.02) - yS(XA + 0.02)) / 0.04, PM = (yA - yL - P0 * (XM - XA) / 2) / ((XM - XA) / 2 + (XN - XM) + (XC - XN) / 2), yMe = yA - (P0 + PM) / 2 * (XM - XA);
  const yT = x => (x <= XA || x >= XC ? yS(x) : x <= XM ? yA - P0 * (x - XA) - (PM - P0) / (XM - XA) * (x - XA) ** 2 / 2 : x <= XN ? yMe - PM * (x - XM) : yL + PM / (XC - XN) * (XC - x) ** 2 / 2), YE = yT(0);
  // ------------------------------------------------------------------ texturas
  const TL = new THREE.TextureLoader(), tex = (n, srgb) => TL.loadAsync(RUTA + n + '.jpg').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [aC, aN, aM, rC, rN, lC, lN] = await Promise.all([tex('acero_c', 1), tex('acero_n'), tex('acero_m'), tex('rojo_c', 1), tex('rojo_n'), tex('lona_c', 1), tex('lona_n')]);
  // ------------------------------------------------------------------ uniformes comunes: el temblor, por dónde va el vidrio y por dónde va el pulso
  const UN = { uNo: { value: 0 }, uVib: { value: 0 }, uVibZ: { value: 0 }, uFase: { value: 0 }, uVid: { value: -10 }, uCal: { value: 1e6 }, uCalA: { value: 0 }, uCab: { value: 0.5 }, uCol: { value: new THREE.Color(1, 0.3, 0.02) }, uCol2: { value: new THREE.Color(1, 0.8, 0.4) }, uBla: { value: new THREE.Color(1, 0.96, 0.86) }, uPix: { value: new THREE.Vector2(1080, 1920) }, uLuz: OU.oLuz, uDes: { value: 0.3 } };
  const VIB = /* glsl */`
uniform float uVib, uVibZ, uFase; varying float vX; varying vec3 vLoc;
void tiembla(inout vec3 q) {                                                                                                   // la vibración: máxima en su mano, se apaga a los 10 m; los nudos corren por el tubo
  float e = exp(-pow(max(q.x, 0.0) / 5.5, 2.0)) * smoothstep(0.02, 0.75, q.y + ${(U.alto - YE).toFixed(3)} + max(q.x - 6.0, 0.0));
  q.y += e * uVib * cos(q.x * 0.55); q.z += e * uVibZ * cos(q.x * 0.8 + 0.4);
}`;
  // todo material de la tubería: vibra, se calienta con el pulso y desaparece (o aparece) donde ya es de vidrio. modo: 0 siempre · 1 solo acero · 2 solo vidrio
  const parche = (m, { modo = 0, calor = 0, xInst = 0, normal = null, metal = null, extra = '', rug = 0 } = {}) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, UN); if (normal) s.uniforms.tNR = { value: normal }; if (metal) s.uniforms.tMe = { value: metal };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vXi;' + VIB).replace('#include <project_vertex>', `
#ifdef USE_INSTANCING
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
  vXi = transformed.x;
#ifdef USE_INSTANCING
  vXi = instanceMatrix[3].x;
#endif
  vX = transformed.x; vLoc = transformed; tiembla(transformed);
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;`)
        .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vX, vXi; varying vec3 vLoc; uniform float uVid, uCal, uCalA, uCab, uLuz, uDes; uniform vec3 uCol, uCol2, uBla; ${normal ? 'uniform sampler2D tNR;' : ''} ${metal ? 'uniform sampler2D tMe;' : ''}`)
        .replace('#include <clipping_planes_fragment>', `${modo === 1 ? (xInst ? 'if (vXi < uVid) discard;' : 'if (vX < uVid) discard;') : modo === 2 ? 'if (vXi > uVid) discard;' : ''}\n#include <clipping_planes_fragment>`)
        .replace('#include <roughnessmap_fragment>', normal ? `vec3 nr = texture2D(tNR, vMapUv).xyz; float roughnessFactor = roughness * mix(${rug.toFixed(2)}, nr.z, ${rug > 0 ? '0.45' : '1.0'});` : '#include <roughnessmap_fragment>')
        .replace('#include <metalnessmap_fragment>', metal ? 'float metalnessFactor = metalness * texture2D(tMe, vMapUv).r;' : '#include <metalnessmap_fragment>')
        .replace('#include <normal_fragment_maps>', normal ? `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 a = cross(q1, normal), b = cross(normal, q0), Ta = a * s0.x + b * s1.x, Bi = a * s0.y + b * s1.y; float de = max(dot(Ta, Ta), dot(Bi, Bi)); float es = de == 0.0 ? 0.0 : inversesqrt(de);
          vec2 xy = nr.xy * 2.0 - 1.0; normal = normalize(normal + faceDirection * (Ta * es * xy.x + Bi * es * xy.y)); }` : '#include <normal_fragment_maps>')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = mix(reflectedLight.directSpecular, vec3(0.93, 1.0, 1.06) * 0.7 * dot(reflectedLight.directSpecular, vec3(0.33)), uDes);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${extra}
        ${calor ? 'diffuseColor.rgb *= 1.0;' : ''}`)
        .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        ${calor ? `{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), on = smoothstep(uCal - 0.25, uCal + 0.05, vX) * uCalA, ca = exp(-max(vX - uCal, 0.0) / uCab), lu = dot(diffuseColor.rgb, vec3(0.33));                // encendido (color de pantalla, sin tono): cantos de brasa, centro claro y la cabeza casi blanca; la textura se sigue viendo
          vec3 hot = mix(uCol * vec3(0.86, 0.40, 0.45), uCol, smoothstep(0.08, 0.72, nv)); hot = mix(hot, uCol2, clamp(0.62 * pow(nv, 3.5) + 0.55 * ca * nv, 0.0, 1.0)); hot = mix(hot, uCol2, 0.20) * (0.86 + 0.30 * smoothstep(0.02, 0.28, lu)); hot = min(hot * (1.0 + 0.35 * ca), vec3(1.0)); hot = mix(hot, uBla, 0.92 * smoothstep(0.35, 0.75, ca) * smoothstep(0.05, 0.55, nv));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, hot + gl_FragColor.rgb * 0.05, on * ${calor.toFixed(2)}); }` : ''}`);
    };
    m.customProgramCacheKey = () => ['tubo', modo, calor, xInst, !!normal, !!metal, extra.length, rug].join();
    return m;
  };
  const M = o => new THREE.MeshStandardMaterial(o);
  const mAcero = parche(M({ map: aC, color: 0xc2c6ca, metalness: 0.62, roughness: 1.0, envMapIntensity: 1.25 }), { modo: 1, calor: 1, normal: aN, metal: aM, rug: 0.52 });
  const mBrida = parche(M({ color: 0x868a8b, metalness: 0.5, roughness: 0.5, envMapIntensity: 1.2 }), { modo: 1, xInst: 1, calor: 0.98, extra: 'diffuseColor.rgb *= 0.72 + 0.5 * fract(sin(dot(floor(vLoc.yz * 260.0), vec2(12.9, 78.2))) * 43758.5) * 0.35;' });
  const mTorn = parche(M({ color: 0xa8a292, metalness: 0.55, roughness: 0.5 }), { modo: 1, xInst: 1, calor: 0.5 });
  const mAbra = parche(M({ color: 0xb9bdc0, metalness: 1, roughness: 0.28 }), { modo: 2 });
  const mRojo = parche(M({ map: rC, metalness: 0, roughness: 1 }), { normal: rN });
  const mNegro = parche(M({ color: 0x23211f, metalness: 0.7, roughness: 0.55 })), mAlu = parche(M({ color: 0xb6b3aa, metalness: 0.9, roughness: 0.42 })), mZinc = parche(M({ color: 0x9b9d9c, metalness: 0.85, roughness: 0.5 }));
  const mLona = parche(M({ map: lC, metalness: 0, roughness: 1 }), { normal: lN });
  const mPerfil = M({ color: 0x7e8384, metalness: 0.35, roughness: 0.62 }), mHorm = R.pbr('hormigon', { color: 0xd6d2c8, rep: [1, 1], ao: false }); mHorm.map && (mHorm.color.setRGB(1.55, 1.55, 1.55));

  // ------------------------------------------------------------------ el tubo: tramos cada vez más bastos. u = metros / 6 · v = ángulo (arriba 0,5; +Z por encima de 0,5)
  const barrido = (xs, n, r, UV = 1) => {
    const p = [], q = [], uv = [], ix = [];
    for (const x of xs) { const e = 0.5, d = (yT(x + e) - yT(x - e)) / (2 * e), l = Math.hypot(1, d), tx = 1 / l, ty = d / l, y = yT(x); for (let j = 0; j <= n; j++) { const a = (j / n - 0.5) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), nx = -ty * c, ny = tx * c; p.push(x + nx * r, y + ny * r, s * r); q.push(nx, ny, s); uv.push((x - SEP) / 6 * UV, j / n); } }
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  };
  const pas = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  const malla = (g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.castShadow = !!o.s; q.receiveShadow = !!o.r; q.renderOrder = o.o || 0; q.frustumCulled = !!o.f; G.add(q); return q; };
  const cerca = malla(barrido(pas(X0, 16, 0.25), 56, U.r), mAcero, { s: 1, r: 1 }), medio = malla(barrido(pas(16, 130, 1.5), 20, U.r), mAcero), lejos = malla(barrido(pas(130, X1, 12), 8, U.r), mAcero);

  // ------------------------------------------------------------------ bridas (cada 6 m cerca, cada 12 m lejos), abrazaderas para el vidrio y soportes
  const inst = (partes, xs, o = {}) => partes.map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, xs.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = V(0, 0, 1); xs.forEach((x, i) => { const d = o.recto ? 0 : Math.atan((yT(x + 0.5) - yT(x - 0.5))); Q.setFromAxisAngle(Z, d); M4.compose(V(x, o.pie ? hT(x, 0) : yT(x), 0), Q, V(1, 1, 1)); q.setMatrixAt(i, M4); }); q.castShadow = !!o.s; q.receiveShadow = !!o.s; q.frustumCulled = false; G.add(q); return q; });
  const xB = []; for (let x = SEP + 6; x < 126; x += 6) xB.push(x); const xB2 = []; for (let x = xB[xB.length - 1] + 12; x < X1 - 4; x += 12) xB2.push(x);
  const cer = a => a.filter(x => x < 14), le = a => a.filter(x => x >= 14);
  inst(brida(THREE, U.r, 1, mBrida, mTorn), cer(xB), { s: 1 }); inst(brida(THREE, U.r, 0, mBrida, mTorn), [...le(xB), ...xB2]);
  const ABR = inst(abrazadera(THREE, U.r, mAbra), Array.from({ length: 24 }, (_, i) => SEP + 3 * (i + 1)), {});
  const xS = [], xP1 = []; for (let x = 1.15; x < X1 - 20; x += U.apoyo) (x < 8 || x > XC ? xS : xP1).push(x);                                       // los de siempre (a 1 m del suelo) y, en medio, los del viaducto: cada uno, de su altura y pisando el suelo
  inst(soporte(THREE, U, 1, { horm: mHorm, perfil: mPerfil, torn: mTorn }), cer(xS), { s: 1, pie: 1, recto: 1 }); inst(soporte(THREE, U, 0, { horm: mHorm, perfil: mPerfil, torn: mTorn }), le(xS), { pie: 1, recto: 1 });
  for (const [g, m] of viaducto(THREE, U, xP1, yT, hT, { horm: mHorm, perfil: mPerfil, torn: mTorn })) malla(g, m, { r: 1 });

  // ------------------------------------------------------------------ la columna del hidrante y la manguera
  for (const [g, m, s] of columna(THREE, SIT, { rojo: mRojo, negro: mNegro, alu: mAlu, zinc: mZinc, horm: mHorm }, X0)) malla(g, m, { s: s !== 0, r: 1, f: 0 });
  for (const [g, m] of manguera(THREE, SIT, { lona: mLona, alu: mAlu, negro: mNegro })) malla(g, m, { s: 1, r: 1 });

  // ------------------------------------------------------------------ la sombra del tubo en el suelo, más allá de la sombra buena (la dirección, de E.dir): una tira oscura pintada
  { const p = [], a = [], ix = [], xs = [...pas(6.5, 330, 1.5), ...pas(342, 900, 12)], qx = -SO.x / SO.y, qz = -SO.z / SO.y; xs.forEach((x, i) => { let h = U.alto; for (let k = 0; k < 6; k++) h = 0.5 * h + 0.5 * Math.max(0.2, yT(x) - hT(x + qx * h, qz * h)); const X = x + qx * h, z = qz * h, an = U.r * Math.hypot(1, qz) * (1 + 0.02 * h); for (const [s, k] of [[-1.5, 0], [-0.7, 1], [0.7, 1], [1.5, 0]]) { p.push(X, hT(X, z + s * an) + 0.05, z + s * an); a.push(k * sm(7.0, 8.6, x) * (1 - sm(500, 900, x)) * 0.42 / (1 + Math.max(0, h - 1) * 0.12)); } if (i) for (let j = 0; j < 3; j++) { const b = i * 4 + j, c = b - 4; ix.push(c, c + 1, b, b, c + 1, b + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('al', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix);
    malla(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, vertexShader: 'attribute float al; varying float v; void main() { v = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(0.045, 0.035, 0.025, v); }' }), { o: 1 }); }

  // ------------------------------------------------------------------ LAS CINTAS de cara a la cámara: la línea de lejos (ancho mínimo 2,5 px), el pulso (7–9 px) y su halo
  const xC = []; for (let x = X0; x < X1; x += Math.max(0.3, Math.min(9, (x - X0) * 0.05))) xC.push(x); xC.push(X1);
  const gC = new THREE.BufferGeometry(); { const p = [], l = [], ix = []; xC.forEach((x, i) => { for (const s of [-1, 1]) { p.push(x, yT(x), 0); l.push(s, (yT(x + 0.5) - yT(x - 0.5))); } if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b, b - 1, b + 1); } }); gC.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gC.setAttribute('lado', new THREE.Float32BufferAttribute(l, 2)); gC.setIndex(ix); }
  const cinta = (min, ens, frag, o, ex = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...UN, uMin: { value: min }, uK: { value: ens }, uGor: { value: ex.gor || 0 }, uFan: { value: 1e6 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec2 lado; uniform float uMin, uK, uGor; uniform vec2 uPix; uniform float uCal, uCalA; varying float vS, vXw, vR, vW, vDi; ${VIB}
void main() { vec3 q = position; vX = q.x; vLoc = q; tiembla(q); vec4 c = modelViewMatrix * vec4(q, 1.0), c2 = modelViewMatrix * vec4(q + vec3(1.0, lado.y, 0.0) * (0.05 + 0.02 * abs(c.z)), 1.0); vec4 a = projectionMatrix * c, b = projectionMatrix * c2;
  vec2 pa = a.xy / max(a.w, 0.01) * uPix * 0.5, pb = b.xy / max(b.w, 0.01) * uPix * 0.5, d = pb - pa; d = length(d) < 1e-4 ? vec2(0.0, 1.0) : normalize(d); float esc = uPix.x / 1080.0, r = ${U.r.toFixed(3)} * projectionMatrix[1][1] * uPix.y * 0.5 / max(-c.z, 0.05);
  float w = max(r * uK, uMin * 0.5 * esc) * (1.0 + uGor * uCalA * exp(-abs(q.x - uCal) / (0.022 * abs(c.z) + 0.6))); vS = lado.x; vXw = q.x; vR = r / esc; vW = w / esc; vDi = -c.z; a.xy += vec2(-d.y, d.x) * lado.x * w / (uPix * 0.5) * a.w; a.z -= 0.00002 * a.w; gl_Position = a; }`,
    fragmentShader: `uniform float uVid, uCal, uCalA, uFan, uCab, uLuz, uNo; uniform vec3 uCol, uCol2; varying float vS, vXw, vR, vW, vDi;\nvoid main() { ${frag}\n${ex.tono ? '#include <tonemapping_fragment>' : ''}\n#include <colorspace_fragment>\n}` }); return malla(gC, m, { o }); };
  const linea = cinta(5.6, 2.0, /* glsl */`float a = (1.0 - smoothstep(1.8, 2.8, vR)) * (1.0 - uNo); if (a < 0.01 || vXw < 20.0) discard; float g = smoothstep(-0.2, 0.2, uVid - vXw), s = vS * 2.0, cu = 1.0 - smoothstep(0.80, 1.10, abs(s));                          // el tubo en el centro y, al lado de −Z, su sombra en el suelo: así la línea se lee sobre cualquier cultivo
    vec3 c = mix(vec3(0.74, 0.78, 0.82) * (0.95 + 0.40 * (1.0 - s * s)), vec3(0.50, 0.72, 0.70) * (0.9 + 0.5 * smoothstep(0.35, 0.9, abs(s))), g); c += c * vec3(0.9, 0.35, 0.06) * uLuz * exp(-(${D.toFixed(1)} - vXw) / 500.0); float so = smoothstep(0.6, 1.0, s) * (1.0 - smoothstep(1.4, 2.0, s)) * 0.32 * smoothstep(285.0, 330.0, vXw); gl_FragColor = vec4(mix(vec3(0.05, 0.04, 0.03), c, cu), a * max(cu, so));`, 2, { tono: 1 });
  const halo = cinta(34, 2.6, /* glsl */`if (uCalA < 0.01) discard; float w0 = 0.004 * vDi + 0.15, on = smoothstep(uCal - w0, uCal + w0, vXw), ca = exp(-max(vXw - uCal, 0.0) / (0.05 * vDi + 0.5)) * on, f = 1.0 - abs(vS); gl_FragColor = vec4(uCol * vec3(1.0, 0.72, 1.0), f * f * on * uCalA * (0.34 + 0.40 * ca));`, 20, { gor: 0.8 });
  const brasa = cinta(17, 0.98, /* glsl */`if (uCalA < 0.01) discard; float w0 = 0.003 * vDi, on = smoothstep(uCal - w0, uCal + w0 * 0.3, vXw), ca = exp(-max(vXw - uCal, 0.0) / (0.035 * vDi + 0.5)) * on, lej = 1.0 - smoothstep(4.0, 7.0, vR), s = abs(vS), nu = 1.0 - smoothstep(0.25, 0.75, s);
    gl_FragColor = vec4(min(mix(uCol, uCol2, 0.42 * nu + 0.55 * ca * (0.4 + 0.6 * nu)) * (1.0 + 0.5 * ca), vec3(1.0)), on * uCalA * lej * (1.0 - smoothstep(0.84, 1.0, s)));`, 21, { gor: 0.12 });
  // LA CABEZA del pulso. Lejos: una gota de cara a la cámara (unos 42 px de ancho, centro casi blanco, canto de color, la cola hacia la planta). Cerca: un aro de luz alrededor del tubo. Se pasan el relevo por tamaño en pantalla
  const uTam = { value: 21 }, uCabA = { value: 0 }, uTg = { value: 0 }, gCa = new THREE.PlaneGeometry(2, 1);
  const cab = new THREE.Mesh(gCa, new THREE.ShaderMaterial({ uniforms: { ...UN, uTam, uCabA, uTg }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: /* glsl */`uniform float uTam, uTg; uniform vec2 uPix; varying vec2 q; varying float vPx;
void main() { vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0), c2 = modelViewMatrix * vec4(vec3(1.0, uTg, 0.0) * 0.06 * abs(c.z), 1.0), a = projectionMatrix * c, b = projectionMatrix * c2, ce = projectionMatrix * vec4(c.xyz * 0.5, 1.0); vec2 d = (b.xy / b.w - a.xy / a.w) * uPix; d = length(d) < 1e-4 ? vec2(0.0, 1.0) : normalize(d); if (d.y < 0.0) d = -d;
  float esc = uPix.x / 1080.0; vPx = 0.40 * projectionMatrix[1][1] * 960.0 / max(-c.z, 0.05); q = vec2(position.x * 1.15, position.y * 4.0 + 0.9); vec2 o = (vec2(d.y, -d.x) * q.x + d * q.y) * uTam * esc; gl_Position = vec4((a.xy / a.w + o / (uPix * 0.5)) * ce.w, ce.z, ce.w); }`,
    fragmentShader: /* glsl */`uniform vec3 uCol, uCol2, uBla; uniform float uCabA, uTam; varying vec2 q; varying float vPx; void main() { float y = q.y, w = y < 0.0 ? sqrt(max(0.0, 1.0 - y * y)) : mix(1.0, 0.40, smoothstep(0.0, 2.6, y)), s = abs(q.x) / max(w, 0.02), r = y < 0.0 ? length(q) : s, e = 0.10; float a = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * (1.0 - smoothstep(1.9, 2.8, y)) * uCabA * (1.0 - smoothstep(38.0, 60.0, vPx)); if (a < 0.004) discard;
  vec3 c = mix(uBla, uCol2, smoothstep(0.42, 0.66, r + 0.16 * max(y, 0.0))); c = mix(c, uCol, smoothstep(0.62, 0.80, r + 0.10 * max(y, 0.0))); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}` })); cab.frustumCulled = false; cab.renderOrder = 22.5; cab.visible = false; G.add(cab);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.033, 12, 56).rotateY(Math.PI / 2).scale(2.0, 1, 1), new THREE.ShaderMaterial({ uniforms: { ...UN, uCabA: { value: 0 } }, transparent: true, vertexShader: 'varying vec3 vN, vP; varying float vPx; void main() { vec4 c = modelViewMatrix * vec4(position, 1.0); vPx = 0.40 * projectionMatrix[1][1] * 960.0 / max(-c.z, 0.05); vN = normalMatrix * normal; vP = c.xyz; gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform vec3 uCol, uCol2, uBla; uniform float uCabA; varying vec3 vN, vP; varying float vPx; void main() { float n = abs(dot(normalize(vN), normalize(vP))); vec3 c = mix(uCol, uCol2, smoothstep(0.30, 0.60, n)); c = mix(c, uBla, smoothstep(0.55, 0.85, n)); float a = uCabA * smoothstep(34.0, 52.0, vPx); if (a < 0.004) discard; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}' })); aro.renderOrder = 22.6; aro.frustumCulled = false; aro.visible = false; G.add(aro);
  // EL RITMO del pulso: la física va recta con el tiempo, pero así los últimos 20 m (media pantalla) pasarían en un fotograma. Se reparte por lo que se recorre EN PANTALLA: arranca despacio en la planta y acelera; el tubo de cerca, en los últimos 0,35 s. tapa: [de x, a x, peso] el trozo que tapa la compañera se pasa más deprisa
  const ritmo = (cx, cy, cz, a, n, tapa = [0, 0, 1]) => { const xs = [], ac = [0]; for (let i = 0; i <= 700; i++) xs.push(MANO.x + (D - MANO.x) * (Math.exp(6 * (1 - i / 700)) - 1) / (Math.exp(6) - 1)); for (let i = 1; i <= 700; i++) { const w = x => [(cy - yT(x)) / (x - cx), cz / (x - cx)], p = w(xs[i - 1]), q = w(xs[i]); ac.push(ac[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]) * (xs[i] > tapa[0] && xs[i] < tapa[1] ? tapa[2] : 1)); }
    return u => { if (u <= 0) return D; if (u >= 1) return Math.max(X0 - 1, MANO.x - (u - 1) * 60); const s = (a * u + (1 - a) * Math.pow(u, n)) * ac[700]; let i = 0, j = 700; while (j - i > 1) { const m = (i + j) >> 1; if (ac[m] <= s) i = m; else j = m; } return xs[i] + (xs[j] - xs[i]) * (s - ac[i]) / Math.max(1e-9, ac[j] - ac[i]); }; };
  const RIT = { 2: ritmo(-5.6, 2.45, 0.1, 0.45, 3), 3: ritmo(-10.0, 6.15, 2.2, 0.42, 5), 4: ritmo(-5.4, 2.6, 0.6, 0.50, 3.4, [9, 520, 0.22]) };
  const fantasma = cinta(3.4, 0.22, /* glsl */`if (uCalA < 0.01) discard; float w0 = 0.004 * vDi, on = smoothstep(uFan - w0, uFan + w0, vXw), d = max(vXw - uFan, 0.0), ca = exp(-d / (0.10 * vDi + 1.0)) * on; gl_FragColor = vec4(vec3(1.0, 0.22, 0.012), uCalA * ca * 0.85 * (1.0 - smoothstep(0.6, 1.0, abs(vS))));`, 22);

  // ------------------------------------------------------------------ EL VIDRIO: una sola piel con fresnel, el fondo refractado (se copia el fotograma ya pintado y se mira dado la vuelta, como a través de una barra de agua), pared gruesa verdosa y agua
  let foto = null; const uFoto = { value: null }, tam = new THREE.Vector2();
  const mVid = M({ color: 0x000000, metalness: 0, roughness: 0.035, envMapIntensity: 2.0 }); mVid.transparent = true;
  mVid.onBeforeCompile = s => {
    Object.assign(s.uniforms, UN, { uFoto, uReloj: UR });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pend; varying vec4 vEje, vEje2; varying vec3 vNc, vTan;' + VIB).replace('#include <project_vertex>', `vX = transformed.x; vLoc = position; vec3 cen = vec3(position.x + normal.y * 0.0, position.y, 0.0) - vec3(normal.x, normal.y, 0.0) * ${U.r.toFixed(3)}; vec3 dl = transformed; tiembla(transformed); dl = transformed - dl;
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition; vec3 tg = normalize(vec3(1.0, pend, 0.0)); vEje = projectionMatrix * modelViewMatrix * vec4(cen + dl, 1.0); vEje2 = projectionMatrix * modelViewMatrix * vec4(cen + dl + tg * 0.2, 1.0); vTan = normalize(normalMatrix * tg);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uFoto; uniform vec2 uPix; uniform float uVid, uCal, uCalA, uCab, uReloj, uDes; uniform vec3 uCol, uCol2, uBla; varying float vX; varying vec3 vLoc, vTan; varying vec4 vEje, vEje2;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n21(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <clipping_planes_fragment>', 'if (vX > uVid) discard;')
      .replace('#include <opaque_fragment>', /* glsl */`
        vec3 vis = normalize(vViewPosition), vp = normalize(vis - vTan * dot(vis, vTan)); float cb = clamp(dot(normalize(vNormal), vp), 0.0, 1.0), b = sqrt(1.0 - cb * cb), sen = max(0.22, length(vis - vTan * dot(vis, vTan)));      // b: a qué altura del canto pasa la mirada (0 el eje … 1 el borde)
        const float K = 0.80; float pared = (b > K ? sqrt(1.0 - b * b) : sqrt(1.0 - b * b) - sqrt(K * K - b * b)) * 2.0 / sen, agua = b < K ? sqrt(K * K - b * b) * 2.0 / sen : 0.0;
        vec2 e0 = (vEje.xy / vEje.w * 0.5 + 0.5) * uPix, e1 = (vEje2.xy / vEje2.w * 0.5 + 0.5) * uPix, ej = e1 - e0; ej = length(ej) < 1e-3 ? vec2(0.0, 1.0) : normalize(ej); vec2 pe = vec2(-ej.y, ej.x); float sg = dot(gl_FragCoord.xy - e0, pe), R0 = abs(sg) / max(b, 0.05);
        float on = n21(vec2(vX * 9.0 - uReloj * 2.0, sg / max(R0, 1.0) * 3.0)) - 0.5, bk = b < K ? -2.6 * b / K : mix(3.6, 1.2, (b - K) / (1.0 - K)); vec2 mir = gl_FragCoord.xy - pe * sg + pe * sign(sg) * R0 * bk + (pe * 0.10 + ej * 0.25) * on * R0;
        vec3 fon = texture2D(uFoto, clamp(mir / uPix, 0.002, 0.998)).rgb; fon = pow(fon, vec3(2.2));
        vec3 tin = exp(-vec3(0.85, 0.30, 0.38) * pared * 0.15) * exp(-vec3(0.34, 0.12, 0.05) * agua * 0.055) * 1.10; fon *= tin;
        fon = mix(fon, vec3(0.07, 0.26, 0.20), 0.62 * smoothstep(0.88, 1.0, b)); fon *= 1.0 - 0.55 * smoothstep(0.045, 0.0, abs(b - K)) * 0.8;                                                                                            // el canto verde y la raya oscura de la pared de dentro
        fon += vec3(0.75, 0.9, 0.88) * 0.35 * smoothstep(0.05, 0.0, abs(b - 0.90)) * (0.6 + 0.8 * n21(vec2(vX * 1.3, 3.0)));                                                                                                       // el brillo de la cara de dentro
        float calo = smoothstep(uCal - 0.25, uCal + 0.05, vX) * uCalA, cab = exp(-max(vX - uCal, 0.0) / uCab) * calo, den = b < K ? 1.0 : 0.35; vec3 luzv = min(mix(mix(uCol * 0.75, uCol, 1.0 - b), uCol2, 0.42 * pow(1.0 - b, 2.0) + 0.50 * cab) * (1.0 + 0.25 * cab), vec3(1.0)); luzv = mix(luzv, uBla, 0.92 * smoothstep(0.35, 0.75, cab) * smoothstep(1.0, 0.75, b));
        vec3 spe = toneMapping(mix(reflectedLight.directSpecular, vec3(0.95, 1.0, 1.03) * 0.6 * dot(reflectedLight.directSpecular, vec3(0.33)), uDes) * 1.2 + reflectedLight.indirectSpecular); vec3 bas = mix(fon, luzv, calo * den * 0.84);
        gl_FragColor = vec4(bas + spe * (1.0 - bas * 0.5), 1.0);`)
      .replace('#include <tonemapping_fragment>', '');
  };
  const UR = { value: 0 };
  const gV = barrido(pas(X0, 40, 0.25), 48, U.r); { const p = gV.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i); a[i] = yT(x + 0.5) - yT(x - 0.5); } gV.setAttribute('pend', new THREE.BufferAttribute(a, 1)); }
  const vid = malla(gV, mVid, { o: 20.5, s: 1 }), gV2 = barrido(pas(40, 420, 4), 12, U.r); { const p = gV2.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i); a[i] = yT(x + 0.5) - yT(x - 0.5); } gV2.setAttribute('pend', new THREE.BufferAttribute(a, 1)); } const vid2 = malla(gV2, mVid, { o: 20.4 });
  vid2.onBeforeRender = r => { r.getDrawingBufferSize(tam); if (!foto || foto.image.width !== tam.x) { foto = new THREE.FramebufferTexture(tam.x, tam.y); foto.minFilter = foto.magFilter = THREE.LinearFilter; uFoto.value = foto; } r.copyFramebufferToTexture(foto); };
  // las burbujas del agua: suben al lomo y van despacio hacia él
  const NB = 260, gB = new THREE.SphereGeometry(1, 10, 8), mB = new THREE.ShaderMaterial({ uniforms: UN, transparent: true, depthWrite: false, vertexShader: `${VIB} varying vec3 vN, vP; void main() { vec3 q = (instanceMatrix * vec4(position, 1.0)).xyz; vX = q.x; vLoc = q; tiembla(q); vec4 c = modelViewMatrix * vec4(q, 1.0); vN = normalMatrix * normal; vP = c.xyz; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform float uVid; varying float vX; varying vec3 vN, vP; void main() { if (vX > uVid) discard; vec3 n = normalize(vN), v = normalize(-vP); float f = 1.0 - clamp(dot(n, v), 0.0, 1.0), h = pow(clamp(dot(reflect(-v, n), normalize((viewMatrix * ${SOG}).xyz)), 0.0, 1.0), 24.0); gl_FragColor = vec4(mix(vec3(0.86, 0.96, 0.95), vec3(0.16, 0.30, 0.28), smoothstep(0.45, 0.85, f)) + h, max(0.10 + 0.75 * smoothstep(0.35, 0.8, f), h)); }` });
  const bur = new THREE.InstancedMesh(gB, mB, NB); bur.renderOrder = 21; bur.frustumCulled = false; G.add(bur);

  // ------------------------------------------------------------------ GOTAS que saltan del lomo, polvillo, y las perlas de agua que hay en él
  const NG = 84, FAG = /* glsl */`varying vec3 vN, vP; uniform float uOp; void main() { vec3 n = normalize(vN), v = normalize(-vP), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), so = normalize((viewMatrix * ${SOG}).xyz); float nv = clamp(dot(n, v), 0.0, 1.0), y = dot(n, up);   // agua: el mundo del revés (cielo abajo, suelo arriba), borde oscuro y el sol en un punto
    vec3 c = mix(vec3(0.78, 0.90, 1.0), vec3(0.30, 0.31, 0.30), smoothstep(-0.35, 0.45, y)); c = mix(c, vec3(0.08, 0.09, 0.09), smoothstep(0.45, 0.10, nv) * 0.6); float h = pow(clamp(dot(reflect(-v, n), so), 0.0, 1.0), 60.0) + 0.45 * pow(clamp(dot(n, -so + v * 1.2), 0.0, 1.0), 10.0); gl_FragColor = vec4(c + h * 1.6, clamp(mix(0.42, 0.85, smoothstep(0.7, 0.2, nv)) * uOp + h, 0.0, 1.0));\n#include <colorspace_fragment>\n}`,
    gota = op => new THREE.ShaderMaterial({ uniforms: { ...UN, uOp: { value: op } }, transparent: true, depthWrite: false, vertexShader: `${VIB} varying vec3 vN, vP; void main() { vec3 q = (instanceMatrix * vec4(position, 1.0)).xyz; vX = q.x; vLoc = q; tiembla(q); vec4 c = modelViewMatrix * vec4(q, 1.0); vN = normalMatrix * mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)) * 1e-6); vP = c.xyz; gl_Position = projectionMatrix * c; }`, fragmentShader: FAG }), mG = gota(1), got = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mG, NG); got.frustumCulled = false; got.renderOrder = 22; G.add(got);
  const NP = 90, gP = new THREE.PlaneGeometry(2, 2), aP = new Float32Array(NP); gP.setAttribute('al', new THREE.InstancedBufferAttribute(aP, 1)); const mP = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float al; varying vec2 u; varying float a; void main() { u = position.xy; a = al; vec4 c = modelViewMatrix * instanceMatrix[3]; c.xy += position.xy * length(instanceMatrix[0].xyz); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 u; varying float a; void main() { float d = 1.0 - dot(u, u); if (d < 0.0) discard; gl_FragColor = vec4(0.66, 0.58, 0.46, a * d * d); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const pol = new THREE.InstancedMesh(gP, mP, NP); pol.frustumCulled = false; pol.renderOrder = 19; G.add(pol);
  const NR = 240, roc = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 3, 0, 6.2832, 0, 1.5708), gota(0.45), NR); roc.frustumCulled = false; roc.renderOrder = 21.5; { const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Xe = V(1, 0, 0); for (let i = 0; i < NR; i++) { const x = X0 + 0.05 + 6.2 * Math.pow(h1(i + 40), 1.3), a = (h1(i + 900) + h1(i + 1900) - 1) * 1.15, r = 0.0012 + 0.0034 * Math.pow(h1(i + 77), 3); if (Math.abs(x - MANO.x) < 0.12 && Math.abs(a) < 1) { M4.makeScale(0, 0, 0); } else { Q.setFromAxisAngle(Xe, a); M4.compose(V(x, yT(x) + Math.cos(a) * U.r, Math.sin(a) * U.r), Q, V(r * (1 + 0.5 * h1(i)), r * 0.55, r)); } roc.setMatrixAt(i, M4); } } G.add(roc);
  // el destello de la llegada, en la mano
  const des = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uCol: UN.uCol, uCol2: UN.uCol2, k: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q; void main() { q = position.xy; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform vec3 uCol, uCol2; uniform float k, u; varying vec2 q; void main() { float r = length(q); if (r > 1.0) discard; float n = pow(1.0 - r, 3.0), an = smoothstep(0.10, 0.0, abs(r - u)) * (1.0 - u); gl_FragColor = vec4(mix(uCol, uCol2, n) * (n * 1.5 + an * 0.5) * k, 1.0); }' })); des.renderOrder = 23; G.add(des);
  // el polvillo y las gotas: cuatro temblores
  const EV = [[TB.noto1, 0.75], [TB.noto2, 1], [TB.llega3, 1], [TB.llega4, 1]], M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), CE = new THREE.Matrix4().makeScale(0, 0, 0);
  const NAR = [new THREE.Color(1.0, 0.255, 0.012), new THREE.Color(1.0, 0.78, 0.30), new THREE.Color(1.0, 0.95, 0.80)], VER = [new THREE.Color(0.016, 0.76, 0.20), new THREE.Color(0.55, 1.0, 0.72), new THREE.Color(0.90, 1.0, 0.93)];

  function set(t, cam) {
    renderer.getDrawingBufferSize(UN.uPix.value);
    const vb = S.vibra(t), te = S.temblor(t); UN.uVib.value = 0.006 * vb; UN.uVibZ.value = 0.0028 * te * Math.sin(t * 2 * Math.PI * 18.7 + 0.8);
    // el vidrio corre de la mano hacia la planta (a velocidad constante a ojos de la cámara)
    const k = S.vidrio(t), xV = k <= 0 ? -10 : k >= 1 ? 1e5 : X0 - 0.1 + 1.2 * (Math.exp(k * Math.log(1 + (X1 + 1) / 1.2)) - 1); UN.uVid.value = xV; vid.visible = vid2.visible = k > 0; bur.visible = k > 0; ABR.forEach(q => { q.visible = k > 0; }); cerca.visible = xV < 16; medio.visible = xV < 130; lejos.visible = xV < X1;
    UR.value = S.reloj(t); UN.uDes.value = S.vuelta(t) === 3 || S.vuelta(t) === 4 ? 0.9 : 0.85;
    // el pulso: lo recorrido queda encendido; al rebobinar se apaga hacia la planta (sale de S.edad)
    UN.uNo.value = S.vacio(t); const vu = S.vuelta(t), e = S.edad(t), ap = 1 - sm(TB.noto2 + 0.20, TB.noto2 + 0.75, t), an = vu === 2 && e > 0 && ap > 0, ac = vu === 3 && e > 0, vi = vu === 4 && e > 0 && t < TB.vacio, v = vi ? 4800 : 5000, u = v * e / D, xP = ac || vi || an ? RIT[vu](u) : X0 - 1, on = (ac || vi || an) && e > 0.0005;
    const lle = an ? TB.noto2 : ac ? TB.llega3 : TB.llega4, des0 = t - lle, noc = 1 - sm(TB.cae + 0.10, TB.vacio - 0.05, t) * (t < TB.vuelve ? 1 : 0), fin = on ? (an ? 0.8 * ap : noc) : 0; UN.uCal.value = on ? xP : 1e6; UN.uCalA.value = fin * (1 - 0.18 * sm(0.1, 0.5, des0)); UN.uCab.value = 1.2; const C = vi ? VER : NAR; UN.uCol.value.copy(C[0]); UN.uCol2.value.copy(C[1]); UN.uBla.value.copy(C[2]); if (des0 > 0) UN.uCab.value = 0.05 + 1.2 * Math.exp(-des0 / 0.12);
    halo.visible = brasa.visible = on && noc > 0.004; fantasma.visible = vi && t < TB.llega4 + 0.02; fantasma.material.uniforms.uFan.value = vi ? RIT[4](u * 1.0417) : 1e6;
    const cA = on ? sm(0, 0.03, u) * (1 - sm(1.0, 1.02, u)) : 0; cab.visible = aro.visible = cA > 0.01; if (cab.visible) { const pe = (yT(xP + 0.5) - yT(xP - 0.5)); cab.position.set(xP, yT(xP), 0); uTg.value = pe; uCabA.value = cA; uTam.value = (an ? 17 : 21) * (0.6 + 0.4 * sm(0, 0.05, u)); aro.position.copy(cab.position); aro.rotation.z = Math.atan(pe); aro.material.uniforms.uCabA.value = cA * sm(0.40, 0.95, xP); }
    const kd = on && des0 > -0.02 ? sm(-0.02, 0.03, des0) * Math.exp(-Math.max(0, des0) / 0.13) : 0; des.visible = kd > 0.01; if (des.visible) { des.position.set(MANO.x, MANO.y + 0.03, MANO.z); des.scale.setScalar(vi ? 0.42 : 0.52); des.material.uniforms.k.value = (vi ? 0.55 : an ? 0.40 : 0.85) * kd; des.material.uniforms.u.value = cl(des0 / 0.35); }
    // gotas y polvillo: vuelo libre desde cada temblor
    let i = 0, j = 0; got.visible = pol.visible = false;
    for (const [q, f] of EV) { const d = t - q; if (d < 0 || d > 1.1) continue; got.visible = pol.visible = true;
      for (; i < NG; i++) { const a = h1(i + q * 3.1), b = h1(i * 1.7 + 31), c = h1(i * 2.3 + 77), x = X0 + 0.05 + 4.6 * a * a, ang = (b - 0.5) * 1.9, t0 = 0.10 * h1(i + 300), w = d - t0; if (w < 0 || i > NG * f) { got.setMatrixAt(i, CE); continue; }
        const up = (0.55 + 1.35 * c) * f * Math.exp(-Math.max(x, 0) / 6), y0 = yT(x) + Math.cos(ang) * U.r, y = y0 + up * w - 4.905 * w * w, z = Math.sin(ang) * U.r + (b - 0.5) * 0.9 * w * (0.4 + up), r = 0.0024 + 0.0046 * h1(i + 611) ** 2; if (y < hT(x, z) + 0.005) { got.setMatrixAt(i, CE); continue; }
        const vy = up - 9.81 * w; M4.compose(V(x + (a - 0.5) * 0.3 * w, y, z), Q0, V(r, r * (1 + Math.min(1.2, Math.abs(vy) * 0.22)), r)); got.setMatrixAt(i, M4); }
      for (; j < NP; j++) { const a = h1(j + 1200 + q), b = h1(j * 1.9 + 13), c = h1(j * 2.7 + 5), x = X0 + 5.4 * a, s = b < 0.5 ? -1 : 1, w = d - 0.12 * c; if (w < 0) { pol.setMatrixAt(j, CE); aP[j] = 0; continue; } const y = yT(x) + U.r * (0.75 - 0.4 * c) + 0.10 * w - 0.34 * w * w * (0.4 + c), z = s * U.r * (0.6 + 0.4 * c) + s * 0.16 * (1 - Math.exp(-3 * w)) + 0.10 * w; const r = 0.022 + 0.075 * (1 - Math.exp(-2.4 * w)); M4.makeScale(r, r, r); M4.setPosition(x + 0.05 * w, y, z); pol.setMatrixAt(j, M4); aP[j] = 0.42 * f * sm(0, 0.05, w) * (1 - sm(0.35, 1.0, w)) * Math.exp(-Math.max(0, x) / 5); }
      break; }
    if (got.visible) { got.instanceMatrix.needsUpdate = pol.instanceMatrix.needsUpdate = true; gP.attributes.al.needsUpdate = true; }
    if (bur.visible) { const L = 9, re = S.reloj(t); for (let n = 0; n < NB; n++) { const a = h1(n + 2100), b = h1(n * 1.3 + 8), c = h1(n * 2.1 + 55), x = X0 + 0.05 + (((a * L - re * (0.16 + 0.22 * b)) % L) + L) % L, ra = 0.0016 + 0.0062 * c * c * c, gi = (b - 0.5) * 1.5 * (0.35 + c), rr = (U.r * 0.80 - ra) * (c > 0.35 ? 0.985 : 0.4 + 0.55 * b); M4.makeScale(ra * 1.1, ra * 0.82, ra); M4.setPosition(x, yT(x) + Math.cos(gi) * rr + 0.0015 * Math.sin(re * 5 + n), Math.sin(gi) * rr); bur.setMatrixAt(n, M4); } bur.instanceMatrix.needsUpdate = true; }
  }
  await R.listo();
  return { G, set };
}
