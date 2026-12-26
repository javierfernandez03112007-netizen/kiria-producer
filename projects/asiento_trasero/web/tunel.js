// «Asiento trasero», capítulo 2 con la A: EL TÚNEL (boca de hormigón en el monte, tubo con chapado sucio, una lámpara de sodio de tarde en tarde en la pared de la derecha).
// Lo llama carretera.js con window.TUNEL. Cada cosa vive en (s = metros de carretera, u = a la izquierda del eje, z), como el resto del camino.
// D.boca: s de la boca · D.lamparas: [[s, cuánto luce], …] ordenadas · D.t_boca, D.t_para: cuándo entras y cuándo se paran las limpias
const MED = 4.9, PIE = 3.05, ARCO = 2.55;                           // medio ancho, dónde empieza el arco y cuánto sube
export function hacer({ THREE, U, D, mat, malla, cargar, PH, COMUN, RUTA, rnd, poner, med, altos, mundo }) {
  const B = D.boca; U.uTun.value.set(B, B + 1e6);
  // ---------------------------------------------------------------- para cada metro, sus dos lámparas
  const n = 2048, d = new Float32Array(n * 4), l = D.lamparas; let k = 0;
  for (let s = 0; s < n; s++) { while (k < l.length && l[k][0] < s) k++; const a = l[k - 1] || [-1e4, 0], b = l[k] || [1e5, 0]; d.set([a[0], a[1], b[0], b[1]], s * 4); }
  const tx = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true; U.uLuces.value = tx;

  // ---------------------------------------------------------------- el tubo
  const P = [[-4.02, -.02, 0, 1], [-4.05, .15, .7, .7], [-4.12, .17, 0, 1], [-4.82, .17, 0, 1], [-MED, .22, 1, .2], [-MED, 1.2, 1, 0], [-MED, 2.24, 1, 0], [-MED, PIE, 1, 0]];
  for (let i = 1; i < 18; i++) { const a = Math.PI * (1 - i / 18), c = Math.cos(a), s = Math.sin(a), h = Math.hypot(c / MED, s / ARCO); P.push([MED * c, PIE + ARCO * s, -c / MED / h, -s / ARCO / h]); }
  P.push(...[[MED, PIE, -1, 0], [MED, 2.24, -1, 0], [MED, 1.2, -1, 0], [MED, .22, -1, .2], [4.82, .17, 0, 1], [4.12, .17, 0, 1], [4.05, .15, -.7, .7], [4.02, -.02, 0, 1]]);
  const S = []; for (let x = -312; x <= 312; x += 4) S.push(x);
  const p = [], q = [], ix = [], m = P.length; let arco = 0;
  const L = P.map((v, j) => { if (j) arco += Math.hypot(v[0] - P[j - 1][0], v[1] - P[j - 1][1]); return arco; });
  for (const x of S) P.forEach((v, j) => { p.push(x, v[0], v[1]); q.push(v[2], v[3], L[j]); });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix);
  const vs = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; in vec3 position, aN; out vec3 vP, vQ, vN; out float vL;
  void main(){ float s = max(floor(uCar / 4.) * 4. + position.x, uTun.x); vQ = vec3(s, position.yz); vL = aN.z; vN = vec3(0., aN.xy); vP = aCoche(s, position.y, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const HORM = `uniform sampler2D tHor, tHorN; uniform float uEsp;
  float rayita(float x, float a){ float w = fwidth(x) * .8 + 1e-4; return smoothstep(a + w, a - w, abs(x)); }\n`;
  const fs = COMUN + HORM + `in vec3 vP, vQ, vN; in float vL; out vec4 o;
  void main(){ vec3 pl = vec3(vP.xy, vP.z * uEsp), nq = normalize(vN); float s = vQ.x, u = vQ.y, z = vQ.z, r = length(vP - uOjo), cer = smoothstep(70., 15., r);
    vec3 h = texture(tHor, vec2(s, vL) * .30).rgb, hn = texture(tHorN, vec2(s, vL) * .30).xyz * 2. - 1.; float g = dot(h, vec3(.3, .5, .2));
    float acera = step(z, .19), chapa = step(.19, z) * smoothstep(2.27, 2.25, z), lad = sign(u);
    vec3 c = mix(vec3(g) * vec3(.50, .47, .43) * 1.10, vec3(.34, .315, .265) * (.62 + .6 * g), chapa); c = mix(c, vec3(g) * .46, acera);
    // juntas del chapado y del hormigón, y la canaleta de los cables
    c *= 1. - chapa * .55 * max(rayita(fract(s / 1.25 + .5) - .5, .004), rayita(z - 1.21, .006)) * cer; c *= 1. - (1. - chapa) * (1. - acera) * .5 * rayita(fract(s / 6. + .5) - .5, .003);
    float can = step(3.18, z) * step(z, 3.40); c = mix(c, vec3(.10, .10, .11) * (.6 + .4 * fract(s * 2.)), can * .85);
    // hollín arriba, barro abajo y chorretones de agua que bajan del techo
    float ho = fbm(vec2(s * .23, vL * .7)); c *= mix(1., .40, smoothstep(.35, .75, ho) * smoothstep(1.2, 4.4, z)); c *= mix(1., .42, chapa * smoothstep(1.1, .2, z) * (.5 + .5 * ruido(vec2(s * 1.7, z * 3.))));
    float cho = smoothstep(.62, .80, ruido(vec2(s * .85 + .08 * sin(z * 5.), 3.)) * .75 + .25 * ruido(vec2(s * 4.1, z * .7))) * step(.19, z) * smoothstep(.2, 1., z); c *= mix(1., .38, cho); float moj = cho * smoothstep(.55, .75, ruido(vec2(s * .21, 9.)));
    // luz: los faros, las lámparas y lo que rebota
    vec3 nb = normalize(nq + vec3(hn.x, 0., 0.) * .5 * cer + vec3(0., -nq.z, nq.y) * hn.y * .5 * cer), nc = vec3(nb.y, -nb.x, nb.z); float ef = lambert(pl, nc, .05), el = lamparas(vQ, nb, .03);
    vec3 col = c * ef / 3.1416 * FARO + c * el / 3.1416 * SODIO + c * pilotos(pl, nc) / 3.1416 * vec3(1., .045, .02) + CIELO * c * .06;
    // el brillo del chapado: la lámpara reflejada, larga y sucia
    vec4 l = deS(s); vec3 v = normalize(uOjo - pl); vec3 R = reflect(-v, nc); for (int i = 0; i < 2; i++) { vec2 a = i == 0 ? l.xy : l.zw; if (a.y <= 0.) continue; vec3 w = vec3(UL + .16 - u, -(a.x - s), ZL - z); float r2 = dot(w, w) + .05; col += SODIO * a.y * 26. * (chapa * .9 + moj * 1.5 + .10) * pow(max(dot(R, w / sqrt(r2)), 0.), 26.) / r2; }
    // captafaros pequeños en las dos paredes: te devuelven los faros
    float ca = step(abs(fract(s / 12.5) - .5) * 12.5, .075) * step(abs(z - .86), .045); col += ca * luxTotal(pl) * 1.3 * (u < 0. ? vec3(1., .42, .06) : vec3(1., .96, .88));
    o = vec4(bruma(col, vP, 1.), 1.); }`;
  const mk = (vs_, fs_, u_ = {}, o_ = {}) => mat(vs_, fs_, u_, o_), T = { tHor: { value: null }, tHorN: { value: null } }; malla(g, mk(vs, fs, T), 1);

  // ---------------------------------------------------------------- las lámparas
  const c = new THREE.BoxGeometry(1, 1, 1), gl = new THREE.InstancedBufferGeometry(); gl.index = c.index; gl.setAttribute('position', c.attributes.position); gl.setAttribute('normal', c.attributes.normal); gl.setAttribute('iL', new THREE.InstancedBufferAttribute(new Float32Array(l.flat()), 2)); gl.instanceCount = l.length;
  malla(gl, mk(COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; in vec3 position, normal; in vec2 iL; out vec3 vP, vL, vN; out float vK; void main(){ float ds = iL.x - uCar; vK = iL.y; if (abs(ds) > 300.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vP = aCoche(iL.x + position.y * 3.1, UL + position.x * .17, ZL + position.z * .20); vL = position; vN = vec3(normal.x, -normal.y, normal.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    COMUN + `uniform float uEsp; in vec3 vP, vL, vN; in float vK; out vec4 o; void main(){ float bo = step(abs(vL.y), .485) * step(abs(vL.z), .36); float tubo = exp(-pow((vL.z + .05) / .20, 2.)) * smoothstep(.5, .44, abs(vL.y)); vec3 pl = vec3(vP.xy, vP.z * uEsp);
      vec3 col = mix(vec3(.05) * (luxTotal(pl) / 3.1416 + .3 * vK), SODIO * vK * (46. + 330. * tubo) * (.75 + .25 * ruido(vec2(vL.y * 9., 1.))), max(bo * step(.4, vN.x + max(-vN.z, 0.)), 0.)); o = vec4(bruma(col, vP, 1.), 1.); }`), 2);

  // ---------------------------------------------------------------- la boca: un muro de hormigón en el monte
  const f = new THREE.Shape(); [[-17, -9], [19, -9], [19, 6.2], [9.5, 8.1], [-9, 8.1], [-17, 5.6]].forEach(([a, b], i) => i ? f.lineTo(a, b) : f.moveTo(a, b)); const h = new THREE.Path(); [[-MED, -9.2 + .3], [-MED, PIE]].forEach(([a, b], i) => i ? h.lineTo(a, b) : h.moveTo(a, b));
  for (let i = 1; i < 24; i++) { const a = Math.PI * (1 - i / 24); h.lineTo(MED * Math.cos(a), PIE + ARCO * Math.sin(a)); } h.lineTo(MED, PIE); h.lineTo(MED, -8.9); f.holes.push(h);
  const gb = new THREE.ShapeGeometry(f), vb = COMUN + RUTA + `uniform mat4 projectionMatrix, viewMatrix; uniform float uRet; in vec3 position; out vec3 vP; out vec2 vU; out float vG; void main(){ vU = position.xy; vec3 r = punto(uTun.x); vG = r.z; vP = aCoche(uTun.x - uRet, position.x, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const fb = COMUN + HORM + `uniform float uRet; in vec3 vP; in vec2 vU; in float vG; out vec4 o; void main(){ vec3 pl = vec3(vP.xy, vP.z * uEsp); vec2 q = vU; float y = max(q.y - ${PIE.toFixed(2)}, 0.); float bo = q.y < ${PIE.toFixed(2)} ? abs(q.x) - ${MED.toFixed(2)} : (length(vec2(q.x / ${MED.toFixed(2)}, y / ${ARCO.toFixed(2)})) - 1.) * 3.4;          // distancia al borde del hueco
    vec3 h = texture(tHor, q * .26).rgb, hn = texture(tHorN, q * .26).xyz * 2. - 1.; float g = dot(h, vec3(.3, .5, .2)); vec3 c = vec3(g) * vec3(.62, .60, .56); float aro = smoothstep(.62, .60, bo); c = mix(c * .82, vec3(g * .55 + .12) * vec3(.62, .60, .54) * mix(.55, 1., ruido(vec2(q.x * 1.3, q.y * 2.1))), aro); c *= 1. - .6 * rayita(bo - .61, .02);
    c *= 1. - .35 * (1. - aro) * max(rayita(fract(q.y / 1.22) - .5, .006), rayita(fract(q.x / 2.44) - .5, .004)); float cho = smoothstep(.50, .78, ruido(vec2(q.x * 1.1, 4.)) * .7 + .3 * ruido(vec2(q.x * 5., q.y * .5))); c *= mix(1., .34, cho * smoothstep(1., 6., q.y)); c *= mix(vec3(1.), vec3(.42, .50, .30), smoothstep(.45, .75, fbm(q * .6)) * (1. - aro) * .8);          // agua y musgo
    vec3 n = normalize(vec3(-sin(vG) + hn.x * .5, cos(vG), hn.y * .5)); float e = lambert(pl, n, .08); vec3 col = c * e / 3.1416 * FARO + CIELO * c * .5; vec4 l = deS(uTun.x + 3.); col += c * SODIO * l.w * 14. * exp(-max(bo, 0.) / .16) * .30; o = vec4(bruma(col, vP, 1.), 1.); }`;
  malla(gb, mk(vb, fb, { ...T, uRet: { value: .02 } }), 1);
  // el canto de la boca: medio metro de grueso que coge la luz de dentro
  // ---------------------------------------------------------------- el monte encima
  for (let i = 0; i < 46; i++) { const s = B + 1.5 + rnd() * 26, u = -11 + rnd() * 24; poner(s, u, altos[Math.floor(rnd() * altos.length)], .55 + rnd() * .5); }
  return Promise.all([cargar(PH + 'hormigon/diff.jpg', true), cargar(PH + 'hormigon/nor.jpg')]).then(([a, b]) => { T.tHor.value = a; T.tHorN.value = b; });
}
