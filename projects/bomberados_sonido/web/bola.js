// LA EXPLOSIÓN: el libro de fotogramas de la bola (web/bola/, simulada en 3D) pintado a escala real en un plano que mira al dron, y en 3D los pedazos encendidos con su estela, el polvo que corre por el suelo
// y la sombra del hongo en los campos. TODO depende solo de S.edad(t), que va adelante, atrás y a cámara lenta. set(t, cam) coloca; listo(t) (async) carga los dos cuadros de ese instante.
//   M.bola.parpadeo(t) → 0,8–1,2: el titileo de la luz del fuego (para quien quiera usarlo) · M.bola.mancha(t) → { x, z, largo, ancho, rumbo, a }: la sombra del hongo en el suelo
import * as SIT from './sitios.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const { D, LLANO, VIENTO, h1 } = SIT, NCACHE = 24;

export const RAMPA = /* glsl */`
vec3 rampaFuego(float r) {                                                                         // brillo del libro (0–1) → luz del fuego, en lineal
  vec3 c = mix(vec3(0.0), vec3(0.148, 0.018, 0.004), smoothstep(0.02, 0.15, r));                   // valores medidos: salen rojo, naranja y amarillo vivos DESPUÉS del ACES de la escena (más altos, se lavan a blanco)
  c = mix(c, vec3(0.726, 0.041, -0.003), smoothstep(0.12, 0.37, r)); c = mix(c, vec3(1.25, 0.114, -0.011), smoothstep(0.33, 0.58, r));
  c = mix(c, vec3(1.85, 0.37, -0.017), smoothstep(0.54, 0.78, r)); c = mix(c, vec3(3.1, 1.05, 0.0), smoothstep(0.75, 0.90, r)); return mix(c, vec3(7.5, 5.2, 1.5), smoothstep(0.87, 1.0, r));
}`;
const CERCA = /* glsl */`
vec4 cerca(vec4 mv, float m) { vec4 a = projectionMatrix * mv, b = projectionMatrix * vec4(mv.xyz * (1.0 - m / length(mv.xyz)), 1.0); a.z = b.z / b.w * a.w; return a; }`;   // se pinta en su sitio, pero a la hora de tapar cuenta como m metros más cerca

export function ruidoTex(THREE, n = 256) {                                                         // ruido que se repite: R, G = empujes · B = grano de humo (bollos) · A = suave
  const d = new Uint8Array(n * n * 4), hs = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), h = (a, b) => hs(((a % p) + p) % p, ((b % p) + p) % p, s); return mx(mx(h(i, j), h(i + 1, j), u), mx(h(i, j + 1), h(i + 1, j + 1), u), v); };
  const f = (x, y, p, s, o, bollo) => { let a = 0.5, v = 0, w = 0; for (let k = 0; k < o; k++) { const q = vn(x * p, y * p, p, s + k); v += a * (bollo ? 1 - Math.abs(2 * q - 1) : q); w += a; a *= 0.55; p *= 2; } return v / w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 4; d[i] = 255 * f(u, v, 8, 1, 4); d[i + 1] = 255 * f(u, v, 8, 11, 4); d[i + 2] = 255 * f(u, v, 8, 21, 5, true); d[i + 3] = 255 * f(u, v, 4, 31, 5); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export async function makeBola(THREE, R, ctx) {
  const { S, E, renderer } = ctx, G = new THREE.Group(); G.name = 'bola';
  // ---------------------------------------------------------------- el libro
  let base = null, L = null;
  for (const b of [window.BOLA_LIBRO, './bola/', './_prueba_bola/'].filter(Boolean)) { try { const r = await fetch(b + 'libro.json'); if (r.ok) { L = await r.json(); base = b; break; } } catch (e) { /* se prueba el siguiente */ } }
  if (!L) console.log('> bola: no hay libro de fotogramas en web/bola/');
  const C = L ? L.cuadros : [], cache = new Map();
  const vacia = c => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; }, NADA = vacia([0, 0, 0, 255]), QUIETO = vacia([128, 128, 0, 255]);
  const carga = async (f, mip) => {
    if (cache.has(f)) { const t = cache.get(f); cache.delete(f); cache.set(f, t); return t; }
    const r = await fetch(base + f); if (!r.ok) throw new Error('bola: falta ' + f);
    const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = new THREE.Texture(im);
    t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true;
    renderer.initTexture(t); cache.set(f, t); return t;
  };
  const suelta = usa => { for (const [f, t] of cache) { if (cache.size <= NCACHE) break; if (usa.includes(f)) continue; t.dispose(); if (t.image && t.image.close) t.image.close(); cache.delete(f); } };
  const par = e => { let i = 0; while (i < C.length - 2 && e >= C[i + 1].t) i++; return [C[i], C[Math.min(i + 1, C.length - 1)]]; };

  const sol = E.sol.color.clone().multiplyScalar(E.sol.intensity / Math.PI), ruido = ruidoTex(THREE);
  // ---------------------------------------------------------------- el plano de la bola
  const U = { tA: { value: NADA }, tB: { value: NADA }, vA: { value: QUIETO }, vB: { value: QUIETO }, wA: { value: new THREE.Vector4(-1, 1, 0, 1) }, wB: { value: new THREE.Vector4(-1, 1, 0, 1) }, win: { value: new THREE.Vector4(-1, 1, 0, 1) }, uK: { value: 0 }, dA: { value: 0 }, dB: { value: 0 }, vm: { value: 1 }, uE: { value: 0 }, uFa: { value: new THREE.Vector4() }, uSol: { value: sol }, tN: { value: ruido }, uCu: { value: new THREE.Vector2(1, 0) }, uDer: { value: new THREE.Vector3(0, 0, 1) }, uTit: { value: 1 }, uBas: { value: 5 }, uAp: { value: new THREE.Vector2(1, 1) } };                                       // uAp: al caer en el vacío se apaga (x, el color; y, la opacidad)
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform vec4 win; uniform vec3 uDer; varying vec2 vP; ${CERCA}
      void main() { vP = vec2(mix(win.x, win.y, uv.x), mix(win.z, win.w, uv.y)); gl_Position = cerca(modelViewMatrix * vec4(uDer * vP.x + vec3(0.0, vP.y, 0.0), 1.0), 95.0); }`,
    fragmentShader: `uniform sampler2D tA, tB, vA, vB, tN; uniform vec4 wA, wB, uFa; uniform float uK, dA, dB, vm, uE, uTit, uBas; uniform vec2 uCu, uAp; uniform vec3 uSol; varying vec2 vP; ${RAMPA}
      vec2 en(vec4 w, vec2 p) { return vec2((p.x - w.x) / (w.y - w.x), (w.w - p.y) / (w.w - w.z)); }
      vec4 lee(sampler2D s, vec4 w, vec2 p) { vec2 q = en(w, p); vec4 c = texture2D(s, q); vec2 d = step(vec2(0.0), q) * step(q, vec2(1.0)); c.g *= d.x * d.y; return c; }
      void main() {
        vec2 v = (mix(texture2D(vA, en(wA, vP)).rg, texture2D(vB, en(wB, vP)).rg, uK) - 0.50196) * 2.0 * vm;                        // m/s de lo que se ve aquí
        float la = 13.0 + 11.0 * smoothstep(0.0, 6.0, uE), pe = uE + 0.05;                                                          // el detalle fino: ruido que viaja con el humo, en dos fases que se funden
        vec4 n1 = texture2D(tN, (vP - v * pe * uFa.x) / (la * 8.0) + uFa.y * vec2(0.37, 0.61)), n2 = texture2D(tN, (vP - v * pe * uFa.z) / (la * 8.0) + uFa.w * vec2(0.37, 0.61) + 0.5);
        float w1 = 1.0 - abs(2.0 * fract(uFa.x * 5.0 + 0.5) - 1.0); vec4 n = mix(n2, n1, w1); float em = 1.0 / sqrt(w1 * w1 + (1.0 - w1) * (1.0 - w1)); n = (n - 0.5) * em;
        vec2 p = vP + n.rg * (1.6 + 2.6 * smoothstep(0.0, 6.0, uE));
        vec4 a = lee(tA, wA, p - v * dA), b = lee(tB, wB, p + v * dB);
        float ga = a.g * (1.0 - uK), gb = b.g * uK, g = ga + gb; if (g < 0.004) discard;
        float fu = clamp((a.r * ga + b.r * gb) / g * uCu.x + uCu.y, 0.0, 1.0), lu = (a.b * ga + b.b * gb) / g;                       // uCu: contraste del fuego según la edad (grietas amarillas, orillas oscuras)
        fu = max(0.0, fu - 0.26 * smoothstep(2.0, 5.0, uE) * (1.0 - smoothstep(0.35, 0.97, g)) * (1.0 - smoothstep(0.35, 0.7, fu)));                 // el webp guarda el color a media resolución: sin esto, el humo lleva un cerco rojo
        float bo = 4.0 * g * (1.0 - g); g = clamp(g + n.b * bo * 0.55, 0.0, 1.0); g = smoothstep(0.14, 0.86, g) * smoothstep(0.0, uBas * (1.0 + 0.8 * n.a), vP.y);                       // el pie se deshace: visto desde arriba no puede haber una raya recta
       
        fu = clamp(fu * (1.0 + 0.20 * n.b * (1.0 - smoothstep(0.8, 1.0, fu))) + 0.03 * n.a * fu, 0.0, 1.0); lu = clamp(lu * (1.0 + 0.42 * n.b), 0.0, 1.0);
        vec3 h = vec3(0.074, 0.060, 0.051) * (vec3(0.085, 0.130, 0.205) * (0.7 + 0.5 * lu) + uSol * vec3(1.22, 0.94, 0.66) * lu * (0.42 + 0.72 * lu));                                    // humo de gas: pardo negruzco, con el sol y el cielo
        vec3 c = h + rampaFuego(fu) * uTit;
        c = mix(c, vec3(0.50, 0.56, 0.64), 0.045);                                                                                   // dos kilómetros de aire
        gl_FragColor = vec4(c * uAp.x, g * uAp.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const bola = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); bola.frustumCulled = false; bola.renderOrder = 11; bola.position.set(D, LLANO, 0); G.add(bola);

  // ---------------------------------------------------------------- los pedazos encendidos y su estela de humo: parábola con rozamiento; todo se calcula en el sombreador con la edad
  const NP = 30, NS = 48, PZ = [];
  for (let i = 0; i < NP; i++) {
    const lado = (i % 2 ? 1 : -1), az = lado * Math.PI / 2 + (h1(i + 3) - 0.5) * 1.9, el = mx(0.10, 1.25, Math.pow(h1(i * 3 + 11), 0.9)), v0 = mx(240, 520, Math.pow(h1(i * 7 + 5), 1.5)), k = mx(0.95, 1.6, h1(i * 5 + 2));
    const v = [v0 * Math.cos(el) * Math.cos(az), v0 * Math.sin(el), v0 * Math.cos(el) * Math.sin(az)], y = q => 12 + (v[1] + 9.8 / k) * (1 - Math.exp(-k * q)) / k - 9.8 * q / k;
    let a = 0.05, b = 60; while (y(b) > 0) b += 20; for (let j = 0; j < 50; j++) { const c = (a + b) / 2; if (y(c) > 0) a = c; else b = c; } PZ.push({ v, k, tl: a, s: h1(i * 13 + 1) });
  }
  const PC = /* glsl */`attribute vec4 aV; attribute vec4 aQ; uniform float uE; uniform vec2 uB; varying vec4 vQ; varying float vA, vF; ${CERCA}
    vec3 sitio(float q) { q = clamp(q, 0.0, aQ.x); float x = (1.0 - exp(-aV.w * q)) / aV.w; return vec3(aV.x * x, 12.0 + (aV.y + 9.8 / aV.w) * x - 9.8 * q / aV.w, aV.z * x); }
    float fuera(vec3 p) { return smoothstep(0.80, 1.06, length(vec2((p.y - uB.y * 0.42) / (uB.y * 0.58), p.z / uB.x))); }`;            // solo se ven cuando asoman por la silueta de la bola
  const UP = { uE: U.uE, uB: { value: new THREE.Vector2(1, 1) }, tN: { value: ruido }, uSol: { value: sol }, uLuz: { value: 0 }, uAp: U.uAp };
  const estela = delante => {
    const g = new THREE.BufferGeometry(), v = [], q = [], u = [], ix = []; let n = 0;
    PZ.forEach(p => { if ((p.v[0] < 0) !== delante) return; for (let j = 0; j <= NS; j++) for (const l of [-1, 1]) { v.push(...p.v, p.k); q.push(p.tl, p.s, j / NS, l); u.push(0, 0, 0); } for (let j = 0; j < NS; j++) { const a = n + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n += (NS + 1) * 2; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(u, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(v, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: UP, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: PC + `
      vec3 humo(float q, float ed) { vec3 p = sitio(q); float w = (1.0 - exp(-aV.w * q)) / aV.w * length(aV.xyz); return p + vec3(${VIENTO[0]}, 0.9, ${VIENTO[2]}) * ed * 1.2 + (vec3(sin(w * 0.050 + aQ.y * 40.0), sin(w * 0.041 + aQ.y * 70.0), sin(w * 0.046 + aQ.y * 20.0)) * 0.6 + vec3(sin(w * 0.13 + aQ.y * 11.0), sin(w * 0.11 + 2.0), sin(w * 0.12 + aQ.y * 9.0)) * 0.3) * min(ed, 4.0) * 1.1; }
      void main() { float vida = 5.5 + 3.5 * aQ.y, q0 = max(0.0, uE - vida), q = mix(q0, min(uE, aQ.x), aQ.z * aQ.z * 0.35 + aQ.z * 0.65), ed = uE - q; vec3 p = humo(q, ed), p2 = humo(q + 0.03, ed);
        vec4 a = modelViewMatrix * vec4(p, 1.0), b = modelViewMatrix * vec4(p2, 1.0); vec2 t = b.xy / -b.z - a.xy / -a.z; t = length(t) > 1e-7 ? normalize(t) : vec2(0.0, 1.0);
        float an = (0.8 + 2.4 * sqrt(max(ed, 0.0)) + 1.5 * ed) * (0.55 + 0.9 * aQ.y); a.xy += vec2(-t.y, t.x) * aQ.w * an;
        vA = fuera(p) * (1.0 - smoothstep(0.0, vida, ed)) * (0.40 + 0.35 * aQ.y) * smoothstep(0.0, 0.03, uE) * exp(-q * 0.42) / (1.0 + 0.10 * ed); vF = exp(-ed * 9.0) * (1.0 - smoothstep(2.0, 5.5, uE)); vQ = vec4(aQ.w, (1.0 - exp(-aV.w * q)) / aV.w * length(aV.xyz) / (10.0 + 5.0 * ed) + aQ.y * 9.0, ed, aQ.y);
        gl_Position = cerca(a, 60.0); }`, fragmentShader: `uniform sampler2D tN; uniform vec3 uSol; uniform vec2 uAp; uniform float uLuz; varying vec4 vQ; varying float vA, vF; ${RAMPA}
      void main() { vec4 n = texture2D(tN, vec2(vQ.x * 0.09 + vQ.w, vQ.y * 0.21)); float r = abs(vQ.x) + (n.a - 0.5) * 0.9 + (n.b - 0.5) * 0.5, a = (1.0 - smoothstep(0.25, 0.95, r)) * vA * (0.55 + 0.9 * n.b); if (a < 0.004) discard;
        vec3 c = vec3(0.095, 0.080, 0.070) * (vec3(0.10, 0.14, 0.21) + uSol * (0.45 + 0.35 * vQ.x)) + rampaFuego(0.62) * vF * 0.8; gl_FragColor = vec4(mix(c, vec3(0.50, 0.56, 0.64), 0.05) * uAp.x, clamp(a, 0.0, 1.0) * uAp.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = delante ? 12 : 10; o.position.set(D, LLANO, 0); G.add(o); return o;
  };
  const brasa = delante => {
    const g = new THREE.BufferGeometry(), v = [], q = [], u = [], ix = []; let n = 0;
    PZ.forEach(p => { if ((p.v[0] < 0) !== delante) return; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.push(...p.v, p.k); q.push(p.tl, p.s, 0, 0); u.push(x, y, 0); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(u, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(v, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: UP, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: PC + `
      void main() { vec3 p = sitio(uE), p2 = sitio(uE - 0.022); vec4 a = modelViewMatrix * vec4(p, 1.0), b = modelViewMatrix * vec4(p2, 1.0); vec2 t = a.xy / -a.z - b.xy / -b.z; float l = length(t) * -a.z; t = l > 0.01 ? normalize(t) : vec2(0.0, 1.0);
        float s = (0.9 + 1.7 * aQ.y); a.xy += vec2(t.y, -t.x) * position.x * s + t * position.y * (s + 0.35 * l); vA = fuera(p) * smoothstep(0.0, 0.03, uE); vA *= 1.0 - smoothstep(4.0, 8.0, uE); vF = 1.0 - smoothstep(1.5, 5.0 + 3.0 * aQ.y, uE); vQ = vec4(position.xy, aQ.y, uE); gl_Position = cerca(a, 62.0); }`,
      fragmentShader: `uniform sampler2D tN; uniform vec2 uAp; varying vec4 vQ; varying float vA, vF; ${RAMPA}
      void main() { float n = texture2D(tN, vQ.xy * 0.11 + vec2(vQ.z * 7.0, -vQ.w * 1.3)).a - 0.5, r = length(vQ.xy) + n * 1.1; float a = (1.0 - smoothstep(0.55, 0.95, r)) * vA; if (a < 0.01) discard;
        gl_FragColor = vec4((vec3(0.02) + rampaFuego((0.95 - 0.35 * r) * vF)) * uAp.x, a * mix(0.6, 1.0, vF) * uAp.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = delante ? 13 : 10; o.position.set(D, LLANO, 0); G.add(o); return o;
  };
  const vuelo = [estela(false), brasa(false), estela(true), brasa(true)];

  // ---------------------------------------------------------------- el faldón de polvo: cientos de bollos de tierra que corren pegados al suelo, en corona, y se posan. Cada bollo se alumbra como una bola con el borde roído
  const ND = 460, UD = { uE: U.uE, tN: { value: ruido }, uSol: { value: sol }, uLuz: UP.uLuz, uAp: U.uAp, uDi: { value: new THREE.Vector3(E.dir.z, E.dir.y, -E.dir.x) } };
  const polvo = delante => {
    const g = new THREE.BufferGeometry(), v = [], u = [], ix = [], L2 = []; let n = 0;
    for (let i = 0; i < ND; i++) { const az = 2 * Math.PI * h1(i + 70); if ((Math.cos(az) < 0) === delante) L2.push([az, h1(i * 3 + 90), h1(i * 5 + 17), h1(i * 11 + 4)]); }
    L2.sort((a, b) => Math.cos(b[0]) * (100 + 90 * b[1]) - Math.cos(a[0]) * (100 + 90 * a[1]));                                                        // de lejos a cerca (el dron mira siempre a +X)
    for (const q of L2) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.push(...q); u.push(x, y, 0); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(u, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(v, 4)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: UD, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aD; uniform float uE; varying vec4 vQ; varying vec2 vA; ${CERCA}
      void main() { float ex = 1.0 - exp(-uE / (1.1 + 0.8 * aD.z)), r = 58.0 + (70.0 + 150.0 * aD.y) * ex + 4.0 * uE, al = fract(aD.w * 7.3), s = (5.0 + 11.0 * ex + 0.8 * uE) * (0.45 + 1.0 * aD.w * aD.w + 0.25 * al) * (1.15 - 0.35 * aD.y);
        vec3 p = vec3(cos(aD.x) * r + ${VIENTO[0]} * uE, s * 0.30 + (4.0 + 13.0 * ex) * al * al * (1.2 - aD.y), sin(aD.x) * r + ${VIENTO[2]} * uE); vec4 a = modelViewMatrix * vec4(p, 1.0); a.xy += position.xy * vec2(1.25, 1.0) * s;
        vA = vec2(smoothstep(0.18, 0.80, uE) * (1.0 - smoothstep(2.5, 8.5 + 4.0 * aD.z, uE)) * (0.55 + 0.35 * al), clamp((p.y + position.y * s) / 22.0, 0.0, 1.0)); vQ = vec4(position.xy, aD.z * 13.0, aD.w * 9.0); gl_Position = cerca(a, 100.0); }`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uSol, uDi; uniform vec2 uAp; uniform float uLuz, uE; varying vec4 vQ; varying vec2 vA;
      void main() { float c0 = cos(vQ.z), s0 = sin(vQ.z); vec2 q = mat2(c0, s0, -s0, c0) * vQ.xy * 0.085 + vQ.zw + uE * 0.004; vec4 n = texture2D(tN, q), m2 = texture2D(tN, q * 2.6 + 0.4); vec2 d = (n.rg - 0.5) * 0.75 + (m2.rg - 0.5) * 0.35; vec2 x = vQ.xy + d; float r = length(x);
        float a = (1.0 - smoothstep(0.50, 0.90, r)) * vA.x; if (a < 0.004) discard; vec3 N = vec3(x, sqrt(max(0.05, 1.0 - r * r)));                               // x: derecha (+Z) · y: arriba · z: hacia el dron (−X)
        float l = clamp(dot(N, uDi) * 0.55 + 0.42 + (m2.b - 0.5) * 0.35, 0.0, 1.1) * mix(0.62, 1.0, vA.y);
        vec3 c = vec3(0.27, 0.215, 0.155) * (vec3(0.11, 0.155, 0.23) + uSol * l * 0.50 + vec3(0.75, 0.27, 0.05) * uLuz * (0.25 + 0.75 * vA.y)); gl_FragColor = vec4(mix(c, vec3(0.50, 0.56, 0.64), 0.06) * uAp.x, a * uAp.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = delante ? 13 : 10; o.position.set(D, LLANO, 0); G.add(o); return o;
  };
  vuelo.push(polvo(false), polvo(true));

  // ---------------------------------------------------------------- la sombra del hongo en los campos: cae a favor del sol (hacia +X y −Z)
  const US = { uA: { value: 0 }, tN: { value: ruido }, uE: U.uE, uMe: { value: new THREE.Vector4(1, 1, 1, 1) } }, som = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: US, transparent: true, depthWrite: false,
    vertexShader: `uniform vec4 uMe; varying vec2 vQ; ${CERCA} void main() { vQ = vec2(position.x * 2.0 * uMe.z, (0.5 - position.z) * (uMe.x + uMe.y)); gl_Position = cerca(modelViewMatrix * vec4(vQ.x, 0.0, -vQ.y, 1.0), 45.0); }`,     // vQ en metros: a lo ancho, y a lo largo desde el pie del hongo · uMe: a dónde cae el sombrero, medio largo, medio ancho, medio tallo
    fragmentShader: `uniform sampler2D tN; uniform vec4 uMe; uniform float uA, uE; varying vec2 vQ; void main() { vec2 e = vec2(vQ.x / uMe.z, (vQ.y - uMe.x) / uMe.y); float n = texture2D(tN, e * 0.10 + uE * 0.004).a - 0.5, m = texture2D(tN, vQ / 900.0 + uE * 0.004).a - 0.5;
      float a = 1.0 - smoothstep(0.48, 0.95, length(e) + n * 0.55), b = (1.0 - smoothstep(0.55, 1.25, abs(vQ.x) / uMe.w + m * 0.9)) * smoothstep(0.0, 40.0, vQ.y) * (1.0 - step(uMe.x, vQ.y)); a = max(a, b * 0.9) * uA; if (a < 0.004) discard; gl_FragColor = vec4(0.010, 0.017, 0.034, a); }` }));
  som.renderOrder = 10; som.frustumCulled = false; G.add(som);
  const cot = Math.hypot(E.dir.x, E.dir.z) / E.dir.y, rum = Math.atan2(E.dir.x, E.dir.z);                                                      // con el sol bajo, la sombra se estira y cae lejos
  const mancha = t => { const e = S.edad(t), h = e > 0 ? S.bola.alto(e) : 1, w = e > 0 ? S.bola.ancho(e) : 1, y = h * 0.66, d = E.dir; return { x: D - d.x / d.y * y, z: -d.z / d.y * y, largo: w * 0.42 + h * 0.36 * cot, ancho: w * 0.56, rumbo: rum, a: e > 0 ? 0.62 * sm(2.2, 4.5, e) : 0 }; };
  const parpadeo = t => { const e = S.edad(t); return e <= 0 ? 1 : 1 + (0.09 * Math.sin(e * 23.1) + 0.07 * Math.sin(e * 37.7 + 1.3) + 0.05 * Math.sin(e * 61.3 + 2.1)) * (1 - 0.6 * sm(3, 9, e)); };
  const CURVA = window.BOLA_CURVA || [[0, 1.08, 0.03], [0.2, 1.10, 0.03], [0.4, 1.20, 0.01], [0.7, 1.35, -0.02], [1, 1.48, -0.045], [2, 1.80, -0.128], [3, 1.85, -0.15], [4, 1.70, -0.09], [6, 1.35, -0.03], [9, 1.10, 0], [14, 1.0, 0]];   // edad, ganancia, desplazamiento
  const curva = e => { let i = 0; while (i < CURVA.length - 2 && e >= CURVA[i + 1][0]) i++; const p = CURVA[i], q = CURVA[i + 1], k = cl((e - p[0]) / (q[0] - p[0])); return [mx(p[1], q[1], k), mx(p[2], q[2], k)]; };
  let ahora = [null, null];
  const set = (t, cam) => {
    const e = S.edad(t), ap = sm(S.TB.cae + 0.06, S.TB.vacio - 0.05, t) * (t < S.TB.vacio ? 1 : 0); G.visible = e > 0 && ap < 0.999 && S.hayMundo(t) && C.length > 0; if (!G.visible) return;    // ap: 0 → 1, cuánto se ha apagado al caer en el vacío (acaba 3 fotogramas antes de que sea noche cerrada)
    U.uAp.value.set(Math.pow(1 - ap, 0.9), 1 - sm(0.70, 1, ap)); const enc = 1 - 0.66 * ap; bola.scale.setScalar(enc); vuelo.forEach(o => o.scale.setScalar(enc));                    // y se encoge hacia el depósito, como si se lo llevaran lejos
    U.uE.value = e; U.uCu.value.set(...curva(e)); UP.uLuz.value = S.luz(t) * parpadeo(t); U.uTit.value = mx(1, parpadeo(t), 0.5);
    const c = cam.position, dx = D - c.x, dz = -c.z, l = Math.hypot(dx, dz) || 1; U.uDer.value.set(-dz / l, 0, dx / l); U.uBas.value = mx(4, 30, sm(0.03, 0.16, (c.y - LLANO) / l)) * sm(0.2, 1.5, e) + 1;
    const [A, B] = par(e), pone = (w, q, s) => w.value.set(q.x0 * s, q.x1 * s, q.y0 * s, q.y1 * s); ahora = [A, B]; U.vm.value = L.vmax;
    if (e < A.t) { const s = mx(0.16, 1, Math.pow(e / A.t, 0.6)); pone(U.wA, A, s); pone(U.wB, A, s); U.uK.value = 0; U.dA.value = U.dB.value = 0; ahora = [A, A]; }                          // antes del primer cuadro: el fogonazo, naciendo
    else { const k = A === B ? 0 : cl((e - A.t) / (B.t - A.t)); pone(U.wA, A, 1); pone(U.wB, B, 1); U.uK.value = k; U.dA.value = k * (B.t - A.t); U.dB.value = (1 - k) * (B.t - A.t); }
    U.win.value.set(Math.min(U.wA.value.x, U.wB.value.x), Math.max(U.wA.value.y, U.wB.value.y), Math.min(U.wA.value.z, U.wB.value.z), Math.max(U.wA.value.w, U.wB.value.w));
    const K = 5, f = Math.log(e + 0.05) * K, f1 = f - Math.floor(f), g = f + 0.5, f2 = g - Math.floor(g); U.uFa.value.set((f1 - 0.5) / K, Math.floor(f), (f2 - 0.5) / K, Math.floor(g));
    UP.uB.value.set(Math.max(4, S.bola.ancho(e) / 2), Math.max(4, S.bola.alto(e))); vuelo.forEach(o => { o.visible = e < 13; });
    const s = mancha(t); som.visible = s.a > 0.01; if (som.visible) { som.position.set(D, LLANO + 0.6, 0); som.rotation.y = s.rumbo; US.uMe.value.set(Math.hypot(s.x - D, s.z), s.largo, s.ancho, s.ancho * 0.30); US.uA.value = s.a * U.uAp.value.y; }
  };
  const listo = async t => { if (!G.visible) return; const [A, B] = ahora, fs = [A.f, B.f, A.v, B.v], q = [await carga(fs[0], true), await carga(fs[1], true), await carga(fs[2], false), await carga(fs[3], false)]; U.tA.value = q[0]; U.tB.value = q[1]; U.vA.value = q[2]; U.vB.value = q[3]; suelta(fs); };
  return { G, set, listo, parpadeo, mancha };
}
