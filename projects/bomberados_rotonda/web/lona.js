// LA LONA DE LA OFERTA (la venta del vídeo), en la medianera: cae a tramos, un renglón cada vez. Copia de la de «¡Sin atar!», en una pared recta que mira a −X.
//   const L = await makeLona(THREE, R, ctx) → { G, set(t, cam), ancla('lona', t), largo(t), LETRAS }
// Marco propio (G, girado −90°): origen en lo alto del pretil, en la esquina; +X del marco = +Z del mundo, +Y arriba, +Z del marco = −X (hacia el dron). S.lona(t) 0 → 1: cuánta tela hay desenrollada. Función pura de t.
import { cl, mx, sm } from './estado.js';
import { LONA, VECINA } from './sitios.js';
const borde = () => 0, talud = () => 0, GIRO = -Math.PI / 2;
const TAU = Math.PI * 2, rn = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); }, f3 = x => Number(x).toFixed(4);
const W = LONA.ancho, H = LONA.d1 - LONA.d0, WD = 20.6, HD = 25.6, ESC = W / WD,      // el diseño está dibujado a 20,6 × 25,6 y se reduce entero (ESC)
  X0 = LONA.s - W / 2, X1 = LONA.s + W / 2;
// EL DISEÑO: metros desde el borde de arriba (alto 25,6 · ancho 20,6). base: donde se apoyan las letras. S.lona 0,296 · 0,408 · 0,56 · 0,875 · 1 dejan ver un renglón más cada vez (estado.js)
export const LETRAS = { marca: { base: 7.05, alto: 5.55, ancho: 19.2 }, l1: { base: 9.95, alto: 1.95, ancho: 18.9 }, l2: { base: 12.95, alto: 1.95, ancho: 9.6 }, precio: { base: 21.70, alto: 7.35, ancho: 18.8 }, mes: { y0: 22.55, y1: 25.10, base: 24.72, alto: 1.80, ancho: 9.4 } };
const KT = 0.42, BLANCO = '#f6f8fc', NEGRO = '#0f0c0c';
// la luz del cielo para lo que mira a +Z: la integral del HDRI hecha UNA vez (y lineal alrededor), en vez de leer el entorno por píxel
export function cieloFrente(THREE, E, scene) {
  const { data, width: w, height: h } = E.hdr.image, giroY = scene.environmentRotation.y, k = scene.environmentIntensity, ns = [[0, 0, 1], [0.5, 0, 0.866], [0, 0.5, 0.866]].map(n => new THREE.Vector3(...n).applyAxisAngle(new THREE.Vector3(0, 1, 0), GIRO)), S3 = ns.map(() => new THREE.Vector3()), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = 8;
  for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) { const phi = ((x + 0.5) / w - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / h) * Math.PI, dO = (2 * Math.PI / w) * (Math.PI / h) * Math.cos(th) * P * P, i = (y * w + x) * 4; d.set(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi)).applyAxisAngle(Y, giroY); ns.forEach((n, q) => { const c = n.dot(d); if (c > 0) { const a = c * dO * k; S3[q].x += data[i] * a; S3[q].y += data[i + 1] * a; S3[q].z += data[i + 2] * a; } }); }
  return { uE0: { value: S3[0] }, uEx: { value: S3[1].sub(S3[0]).multiplyScalar(2) }, uEy: { value: S3[2].sub(S3[0]).multiplyScalar(2) }, uSol: { value: new THREE.Vector3(E.sol.color.r, E.sol.color.g, E.sol.color.b).multiplyScalar(E.sol.intensity) }, uDir: { value: E.dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -GIRO) } };      // (el sol, en el marco de la lona)
}
const LUZ_GL = /* glsl */`uniform vec3 uE0, uEx, uEy, uSol, uDir;
  vec3 cieloN(vec3 n){ return max(vec3(0.), uE0 * max(n.z, .35) + uEx * n.x + uEy * n.y); }
  vec3 luzN(vec3 al, vec3 n, float sol, float amb){ return al * .31831 * (uSol * max(dot(n, uDir), 0.) * sol + cieloN(n) * amb); }`;

export async function makeLona(THREE, R, ctx) {
  const { E, S, T, scene } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'lona'; G.position.set(VECINA.x0, VECINA.alto, 0); G.rotation.y = GIRO; G.updateMatrixWorld(true); const LUZ = cieloFrente(THREE, E, scene); await document.fonts.load('40px Bebas').catch(() => 0);
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const tx = (c, srgb = true, an = 2) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const z0 = (x, d, e = LONA.e) => borde(x) + talud(d) + e, tuerce = () => 0;      // z de la pared (más e) · giro de la pared en x
  // ================================================================ la impresión
  const AH = 2048, PX = AH / HD, AW = Math.round(WD * PX), c0 = WD / 2, D = LETRAS;
  const texto = (x, s, X, base, alto, ancho, color, o = {}) => {              // Bebas: la mayúscula mide 0,7 em. ancho: el que tiene que ocupar
    const f = alto * PX / 0.7; x.save(); x.font = `${f}px Bebas`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = `${(o.sep ?? 0.02) * f}px`; const m = x.measureText(s), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, k = ancho * PX / (r - l); x.translate(X * PX - k * (l + r) / 2, base * PX); x.scale(k, 1); x.lineJoin = 'round'; x.fillStyle = color; x.strokeStyle = color; x.lineWidth = (o.gordo ?? 0.014) * f; x.fillText(s, 0, 0); if (x.lineWidth) x.strokeText(s, 0, 0); x.restore(); };
  const [cA, x] = lienzo(AW, AH); {
    const w = AW, h = AH, py = D.precio.base - D.precio.alto / 2; x.fillStyle = NEGRO; x.fillRect(0, 0, w, h);
    { const g = x.createRadialGradient(0, 0, 0, 0, 0, 11 * PX); g.addColorStop(0, 'rgba(120,24,2,0.30)'); g.addColorStop(0.4, 'rgba(80,14,2,0.18)'); g.addColorStop(1, 'rgba(20,8,6,0)'); x.save(); x.translate(w / 2, py * PX); x.scale(1, 0.55); x.fillStyle = g; x.fillRect(-w, -h, 2 * w, 2 * h); x.restore(); }      // el rescoldo de detrás del precio
    const deg = (b, a, c1, c2, c3) => { const g = x.createLinearGradient(0, -a * PX, 0, 0); g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c3); void b; return g; };
    texto(x, 'BOMBERADOS', c0, D.marca.base, D.marca.alto, D.marca.ancho, deg(0, D.marca.alto, '#e88a00', '#e06200', '#d83c00'), { sep: 0.018, gordo: 0.022 });
    texto(x, 'LA APP PARA OPOSITAR', c0, D.l1.base, D.l1.alto, D.l1.ancho, BLANCO, { sep: 0.03, gordo: 0.016 }); texto(x, 'A BOMBERO', c0, D.l2.base, D.l2.alto, D.l2.ancho, BLANCO, { sep: 0.03, gordo: 0.016 });
    { const y = D.l2.base - D.l2.alto / 2; for (const s of [-1, 1]) for (const [d, col] of [[-0.66, '#c88a00'], [0.16, '#d45000']]) { const a = c0 + s * (D.l2.ancho / 2 + 0.7), b = c0 + s * D.l1.ancho / 2, sk = 0.30 * s; x.fillStyle = col; x.beginPath(); x.moveTo((a + sk) * PX, (y + d) * PX); x.lineTo(b * PX, (y + d) * PX); x.lineTo(b * PX, (y + d + 0.5) * PX); x.lineTo(a * PX, (y + d + 0.5) * PX); x.fill(); } }      // las dos bandas del chaquetón
    texto(x, '11,90 €', c0, D.precio.base, D.precio.alto, D.precio.ancho, deg(0, D.precio.alto, '#ffd23a', '#ffae00', '#f58a00'), { sep: 0.012, gordo: 0.024 });
    { const m = D.mes; x.fillStyle = '#e85600'; x.fillRect(0.7 * PX, m.y0 * PX, (WD - 1.4) * PX, (m.y1 - m.y0) * PX); texto(x, 'AL MES', c0, m.base, m.alto, m.ancho, '#0a0605', { sep: 0.06, gordo: 0.02 }); }
    // lo que es de la tela: dobladillo con pespunte, paños soldados, ollaos, polvo y roces
    const b = 0.42 * PX; x.fillStyle = 'rgba(255,240,225,0.05)'; for (const q of [[0, 0, w, b], [0, h - b, w, b], [0, 0, b, h], [w - b, 0, b, h]]) x.fillRect(...q); x.strokeStyle = 'rgba(255,122,20,0.65)'; x.lineWidth = 2; x.setLineDash([9, 6]); x.strokeRect(0.40 * PX, 0.40 * PX, w - 0.8 * PX, h - 0.8 * PX); x.setLineDash([]);
    for (let i = 1; i < 7; i++) { const X = i * w / 7; x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(X - 3, 0, 4, h); x.fillStyle = 'rgba(255,240,225,0.06)'; x.fillRect(X + 1, 0, 2, h); }
    for (let i = 0; i <= 17; i++) for (const X of [0.2, WD - 0.2]) { const Y = 0.25 + i * (HD - 0.5) / 17; x.fillStyle = '#cdb67a'; x.beginPath(); x.arc(X * PX, Y * PX, 6, 0, 7); x.fill(); x.fillStyle = '#0a0808'; x.beginPath(); x.arc(X * PX, Y * PX, 3, 0, 7); x.fill(); }
    for (let i = 0; i < 70; i++) { const X = rn(i, 1) * w, Y = rn(i, 2) * h, r = 100 + 300 * rn(i, 3), q = x.createRadialGradient(X, Y, 0, X, Y, r), a = 0.010 + 0.018 * rn(i, 4); q.addColorStop(0, `rgba(196,176,150,${a})`); q.addColorStop(1, 'rgba(196,176,150,0)'); x.fillStyle = q; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
  }
  const tA = tx(cA, true, 4);
  // ================================================================ la tela (se mueve en el sombreador, con números que salen de t)
  const CURVA = `const float D0 = ${f3(LONA.d0)}, E0 = ${f3(LONA.e)}; float pared(float x, float d){ return 0.; }`;
  const U = { ...LUZ, tA: { value: tA }, uL: { value: 0.1 }, uT: { value: 0 }, uC: { value: new THREE.Vector4() }, uCam: { value: new THREE.Vector3() } };      // uC: caída (fuerza, fase) · onda del golpe de abajo (dónde va, fuerza)
  const GL = CURVA + `uniform float uL, uT; uniform vec4 uC; float dz(vec2 p){ p /= ${f3(ESC)}; float uL = uL / ${f3(ESC)}, u = p.x / ${f3(WD / 2)}, e = 1. - .85 * u * u * u * u, top = smoothstep(0., 2.5, p.y), bot = smoothstep(0., 2.2, uL - p.y);
      float d = e * top * bot * (.19 * sin(.36 * p.x + .27 * p.y - 2.4 * uT) + .12 * sin(.62 * p.x - .23 * p.y + 1.7 * uT + 1.) + .05 * sin(1.15 * p.x + .62 * p.y - 3.4 * uT));
      d += uC.x * top * smoothstep(0., 3., uL - p.y) * (.42 * sin(p.y * .70 - uC.y + .5 * sin(p.x * .28 + uC.y * .3)) + .16 * sin(p.y * 1.55 - uC.y * 1.7 + p.x * .37)); float q = (p.y - uC.z) / 1.9; d += uC.w * top * exp(-q * q) * (.8 + .2 * sin(p.x * .52 + 2.));
      d += .16; return (.02 + .5 * (d + sqrt(d * d + .02))) * ${f3(ESC)}; }`;
  const mt = new THREE.ShaderMaterial({ uniforms: U, vertexShader: GL + `varying vec2 vP; varying vec3 vN, vW; vec3 pun(vec2 p){ float X = ${f3(LONA.s)} + p.x, d = D0 + p.y; return vec3(X, -d, pared(X, d) + E0 + dz(p)); }
      void main(){ vec2 p = vec2(position.x, -position.y * uL); vec3 a = pun(p), b = pun(p + vec2(.1, 0.)), c = pun(p + vec2(0., .1)); vN = normalize(cross(c - a, b - a)); vP = vec2(p.x / ${f3(W)} + .5, p.y); vW = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(a, 1.); }`,
    fragmentShader: LUZ_GL + `varying vec2 vP; varying vec3 vN, vW; uniform sampler2D tA; uniform float uL; uniform vec3 uCam;
      void main(){ vec3 im = texture2D(tA, vec2(vP.x, 1. - vP.y / ${f3(H)}), -.35).rgb; float le = smoothstep(.22, .42, max(im.r, im.g)); vec3 n = normalize(vN); float ar = sin(vP.x * 210. + 3. * sin(vP.y * 1.9)) * sin(vP.y * 10.5 + 2. * sin(vP.x * 31.)); n = normalize(n + vec3(ar * .05 * (1. - .7 * le), ar * .03, 0.)); float s = smoothstep(-.05, .45, uL - vP.y);
        vec3 c = luzN(im * ${KT}, n, s, .75 + .25 * s), v = normalize(uCam - vW), h = normalize(uDir + v); float nh = max(0., dot(n, h)), fr = .035 + .5 * pow(1. - max(0., dot(n, v)), 5.); c += (uSol * s * (.0085 * pow(nh, 34.) + .012 * pow(nh, 160.)) + cieloN(reflect(-v, n)) * .31831 * fr * .30) * mix(.72, .22, le);
        gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(W, 1, 60, 110).translate(0, -0.5, 0), mt); tela.name = 'tela'; tela.frustumCulled = false; tela.renderOrder = -2; mt.side = THREE.DoubleSide; G.add(tela);
  // ================================================================ el rollo (ocho tramos rectos que siguen la curva) y el tubo de arriba, con sus soportes
  const RN = 0.070, EN = (LONA.r ** 2 - RN ** 2) / H, radio = L => Math.sqrt(RN * RN + Math.max(0, H - L) * EN), giro = L => (radio(0) - radio(L)) * 2 / EN, NS = 8, LS = W / NS;
  const [cR, xR] = lienzo(1024, 512); xR.fillStyle = '#191615'; xR.fillRect(0, 0, 1024, 512); for (let i = 0; i < 420; i++) { const y = rn(i, 20) * 512; xR.fillStyle = rn(i, 21) > 0.45 ? `rgba(0,0,0,${0.05 + 0.16 * rn(i, 22)})` : `rgba(190,172,150,${0.03 + 0.07 * rn(i, 22)})`; xR.fillRect(rn(i, 23) * 1024 - 100, y, 120 + 500 * rn(i, 24), 1 + 3 * rn(i, 25)); } for (const y of [150, 162]) { xR.fillStyle = 'rgba(232,98,20,0.85)'; xR.fillRect(0, y, 1024, 3); } xR.fillStyle = 'rgba(255,240,220,0.10)'; xR.fillRect(0, 300, 1024, 5); const tR = tx(cR, true, 4); tR.wrapS = tR.wrapT = THREE.RepeatWrapping;
  const [cE, xE] = lienzo(256, 256); xE.fillStyle = '#141111'; xE.fillRect(0, 0, 256, 256); xE.strokeStyle = '#7d726a'; xE.lineWidth = 2.2; xE.beginPath(); for (let a = 0; a < 90; a += 0.12) { const r = 28 + 100 * a / 90; xE.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } xE.stroke(); xE.fillStyle = '#8b8d90'; xE.beginPath(); xE.arc(128, 128, 30, 0, 7); xE.fill(); xE.fillStyle = '#101112'; xE.beginPath(); xE.arc(128, 128, 22, 0, 7); xE.fill();
  const std = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), acero = std(0x9aa0a6, 0.42, 0.8), gris = std(0x3a3e43, 0.55, 0.5);
  const gC = new THREE.CylinderGeometry(1, 1, LS * 1.004, 40, 1).rotateZ(-Math.PI / 2); { const uv = gC.attributes.uv; for (let i = 0; i < 41 * 2; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  const rollo = new THREE.InstancedMesh(gC, [std(0xffffff, 0.66, 0, { map: tR }), std(0xffffff, 0.8, 0, { map: tx(cE) }), std(0xffffff, 0.8, 0, { map: tx(cE) })], NS); rollo.castShadow = rollo.receiveShadow = true; rollo.frustumCulled = false; G.add(rollo);
  const barra = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, LS * 1.01, 14).rotateZ(Math.PI / 2), acero, NS), sop = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.24, 0.03), gris, NS + 1), bra = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, LONA.e), gris, NS + 1), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), UNO = V(1, 1, 1); for (const o of [barra, sop, bra]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); }
  for (let i = 0; i < NS; i++) { const X = X0 + (i + 0.5) * LS; barra.setMatrixAt(i, m4.compose(V(X, -LONA.d0, z0(X, LONA.d0)), q4.setFromEuler(eu.set(0, tuerce(X), 0)), UNO)); } for (let i = 0; i <= NS; i++) { const X = mx(X0 + 0.12, X1 - 0.12, i / NS); q4.setFromEuler(eu.set(0, tuerce(X), 0)); sop.setMatrixAt(i, m4.compose(V(X, -LONA.d0 + 0.02, z0(X, LONA.d0, 0.015)), q4, UNO)); bra.setMatrixAt(i, m4.compose(V(X, -LONA.d0, z0(X, LONA.d0, LONA.e / 2)), q4, UNO)); }
  // ================================================================ cada fotograma
  let llega = T.precio; while (llega < T.precio + 4 && S.lona(llega) < 0.985) llega += 0.005; const PARA = [TB.marca9, TB.linea1, TB.linea2, TB.precio + 0.42, TB.mes + 0.2], tiron = t => PARA.reduce((a, p) => a + (t > p ? 0.16 * Math.exp(-7 * (t - p)) * Math.sin(19 * (t - p)) : 0), 0) * ESC, LG = t => { const k = S.lona(t); return cl(k * H + (k > 0 && k < 0.985 ? tiron(t) : 0), 0, H); };
  const bx = new THREE.Box3(V(X0 - 1, -LONA.d1 - 1.5, -0.5), V(X1 + 1.2, -LONA.d0 + 1.8, 4)).applyMatrix4(G.matrixWorld), fr = new THREE.Frustum(), inv = G.matrixWorld.clone().invert();
  function set(t, cam) {
    if (cam) { fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); G.visible = fr.intersectsBox(bx); if (!G.visible) return; U.uCam.value.copy(cam.position).applyMatrix4(inv); }
    const L = LG(t), r = radio(L), v = (S.lona(t + 0.012) - S.lona(t - 0.012)) / 0.024 * HD, ab = L > 0.02, x1 = t - llega; tela.visible = ab; U.uL.value = Math.max(0.05, L); U.uT.value = t; const Vv = cl(Math.abs(v) / 34); U.uC.value.set(Vv + 0.25 * (x1 > 0 ? Math.exp(-4 * x1) : 0), (t - TB.cae9) * 22, HD - 34 * Math.max(0, x1), x1 > 0 ? 0.55 * Math.exp(-2.2 * x1) : 0);
    for (let i = 0; i < NS; i++) { const X = X0 + (i + 0.5) * LS, d = LONA.d0 + (ab ? L : 0) + (1 - sm(0, 1.2, L)) * (LONA.r + 0.005); rollo.setMatrixAt(i, m4.compose(V(X, -d, LONA.e + 0.10 * ESC * Vv + r), q4.setFromEuler(eu.set(giro(L), 0, 0, 'YXZ')), V(1, r, r))); } rollo.instanceMatrix.needsUpdate = true;
  }
  set(0); const ancla = n => (n === 'lona' ? G.localToWorld(V(LONA.s, -(LONA.d0 + H / 2), LONA.e)) : null);
  return { G, set, ancla, largo: LG, LETRAS, H, ESC };
}
