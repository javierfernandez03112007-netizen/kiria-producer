// VENTANAS CON INTERIOR para ver a 5–20 m desde la calle: la habitación NO es geometría, la calcula el sombreador del cristal (interior mapping) en un solo dibujo por casa:
// suelo, techo, paredes, lámpara (de techo, colgante o de pie), mueble o cuadro al fondo, visillo y cortinas con pliegues (al trasluz), y el cristal que refleja el cielo del HDRI y las casas de enfrente.
//   const V = ventanas(THREE, E, lista, o); scene.add(V.mesh);        lista: la de edificio_plano.js: [{ a, b, c, d, trozos, seed, puerta, k }]   a, b, c, d = esquinas del hueco (abajo izq., abajo der., arriba der., arriba izq.)
//   V.pon(i, fuerza, blanco, daño)      fuerza 1 = normal (cálida) · 5–7 = sobretensión · 0 = apagada;  blanco 0–1;  daño 0–1 = la bombilla ya no luce pero el casquillo queda al rojo un instante
//   V.sube()                            una vez por fotograma, después de los pon
//   V.tLuz                              textura N × 1: la luz (RGB) que da cada hueco. La lee la obra (edificio_mat.js): cada vértice sabe qué huecos le alumbran y cuánto (edificio_hornear.mjs)
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const tono = (s, bl) => { const c = s < 0.62 ? [1, 0.46, 0.125] : s < 0.88 ? [1, 0.53, 0.18] : [1, 0.64, 0.32], b = [1, 0.985, 0.95]; return c.map((x, i) => x + (b[i] - x) * bl); };
export function ventanas(THREE, E, lista, o = {}) {
  const N = lista.length, est = new Float32Array(N * 4), tex = new THREE.DataTexture(est, N, 1, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter;
  const P = [], Q = [], S = [], D = [], I = [];
  lista.forEach((v, i) => {
    const w = Math.hypot(v.b[0] - v.a[0], v.b[2] - v.a[2]), h = v.d[1] - v.a[1], alto = v.alto ?? h, ux = (v.b[0] - v.a[0]) / w, uz = (v.b[2] - v.a[2]) / w;
    for (const tr of v.trozos || [[v.a, v.b, v.c, v.d]]) { const k = P.length / 3; for (const p of tr) { const u = (p[0] - v.a[0]) * ux + (p[2] - v.a[2]) * uz, y = p[1] - v.a[1]; P.push(...p); Q.push(u, y, w, alto); S.push(i, v.seed ?? i * 0.618 % 1, v.puerta ? 0.05 : 0.95, v.techo ?? 0.27); D.push(ux, uz); }
      I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  });
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(P, 3)); g.setAttribute('aQ', f(Q, 4)); g.setAttribute('aS', f(S, 4)); g.setAttribute('aD', f(D, 2)); g.setIndex(I); g.computeBoundingSphere();
  const U = { uEst: { value: tex }, uHdr: { value: E.hdr }, uRot: { value: new THREE.Vector2(Math.cos(-E.rot), Math.sin(-E.rot)) }, uCie: { value: E.cielo }, uAmb: { value: E.amb.clone() }, uFr: { value: new THREE.Vector3(o.frente ?? 16, o.altoFrente ?? 17, 0) }, uLuz: { value: o.luz ?? 1.75 } };
  const COLOR = `vec3 tono(float s, float bl){ vec3 c = s < 0.62 ? vec3(1.0, 0.46, 0.125) : s < 0.88 ? vec3(1.0, 0.53, 0.18) : vec3(1.0, 0.64, 0.32); return mix(c, vec3(1.0, 0.985, 0.95), bl); }`;
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 aQ, aS; attribute vec2 aD; varying vec2 vU; varying vec3 vW; flat varying vec4 vS; flat varying vec4 vT; flat varying vec2 vD; flat varying vec4 vE; uniform sampler2D uEst;
      void main(){ vU = aQ.xy; vT = vec4(aQ.zw, 0.0, 0.0); vS = aS; vD = aD; vE = texelFetch(uEst, ivec2(int(aS.x + 0.5), 0), 0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; flat varying vec4 vS; flat varying vec4 vT; flat varying vec2 vD; flat varying vec4 vE; uniform sampler2D uHdr; uniform vec2 uRot; uniform float uCie, uLuz; uniform vec3 uAmb, uFr;
      ${COLOR}
      float h1(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); } float ca(float a, float b, float x, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
      vec3 cielo(vec3 d){ vec3 q = vec3(d.x * uRot.x + d.z * uRot.y, d.y, -d.x * uRot.y + d.z * uRot.x); return min(textureLod(uHdr, vec2(atan(q.z, q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0).rgb, vec3(3.0)) * uCie; }
      // lo que hay enfrente: casas en sombra con alguna ventana encendida y, por encima, el cielo de verdad
      vec3 refleja(vec3 p, vec3 r, vec3 n){ float t = (uFr.x) / max(dot(r, n), 1e-3); vec3 q = p + r * t; float u = q.x * vD.x + q.z * vD.y; float al = uFr.y + 2.6 * floor(h1(floor(u / 14.0)) * 3.0 - 1.0); if (q.y > al || t > 90.0) return cielo(r);
        vec2 c = vec2(u / 2.9, (q.y - 3.9) / 2.95), f = fract(c), k = floor(c); float v = step(0.28, f.x) * step(f.x, 0.72) * step(0.3, f.y) * step(f.y, 0.8) * step(0.0, c.y), e = step(0.6, h1(k.x * 3.7 + k.y * 11.3)); return uAmb * mix(vec3(0.30, 0.21, 0.16), vec3(0.03), v) + v * e * vec3(1.0, 0.6, 0.27) * 0.30 * uLuz; }
      void main(){
        vec3 d = normalize(vW - cameraPosition), n = vec3(-vD.y, 0.0, vD.x), U = vec3(vD.x, 0.0, vD.y); float s = vS.y, w = vT.x, h = vT.y, id = vS.x;
        vec3 l = vec3(dot(d, U), d.y, max(-dot(d, n), 0.02)); l.xy += vec2(l.x == 0.0 ? 1e-4 : 0.0, l.y == 0.0 ? 1e-4 : 0.0);                                  // local: x a lo ancho, y arriba, z hacia dentro
        vec3 o = vec3(vU, 0.0), A = vec3(-0.5 - 1.3 * h1(s * 31.0), -vS.z, 0.0), B = vec3(w + 0.5 + 1.3 * h1(s * 57.0), h + vS.w, 3.1 + 1.4 * h1(s * 13.0));       // la habitación
        vec3 lu = tono(vE.w, vE.y) * vE.x * uLuz * (0.85 + 0.45 * h1(s * 19.0)); float fz = vE.x;
        vec3 par = h1(s * 7.0) < 0.35 ? vec3(0.78, 0.72, 0.60) : h1(s * 7.0) < 0.6 ? vec3(0.70, 0.62, 0.48) : h1(s * 7.0) < 0.8 ? vec3(0.62, 0.66, 0.66) : vec3(0.74, 0.63, 0.51);
        // la lámpara: 0 plafón en el techo · 1 colgante con pantalla · 2 de pie junto a la pared
        float tl = h1(s * 43.0) < 0.42 ? 0.0 : h1(s * 43.0) < 0.80 ? 1.0 : 2.0; vec3 L = tl < 0.5 ? vec3(mix(0.35, 0.65, h1(s * 3.0)) * w, B.y - 0.05, 0.75 + 0.55 * h1(s * 5.0)) : tl < 1.5 ? vec3(mix(0.3, 0.7, h1(s * 3.0)) * w, B.y - 0.42 - 0.25 * h1(s * 9.0), 0.85 + 0.6 * h1(s * 5.0)) : vec3(mix(A.x, 0.0, 0.2) + step(0.5, h1(s * 3.0)) * (w + 0.7), -vS.z + 1.55, 0.75);
        // la caja
        vec3 T = (mix(A, B, step(0.0, l)) - o) / l; T.z = B.z / l.z; float t = min(T.x, min(T.y, T.z)); vec3 p = o + l * t, nn = t == T.y ? vec3(0.0, -sign(l.y), 0.0) : t == T.x ? vec3(-sign(l.x), 0.0, 0.0) : vec3(0.0, 0.0, -1.0), al = par;
        float aw = 0.0012 * length(vW - cameraPosition) + 0.002;
        if (t == T.y) al = l.y > 0.0 ? vec3(0.80, 0.78, 0.74) : vec3(0.34, 0.22, 0.13) * (0.85 + 0.2 * h1(floor(p.x / 0.12)));
        else if (t == T.z) { float x = p.x / (w + 1.0), y = p.y + vS.z; float k = h1(s * 23.0); if (k < 0.4) { float m = ca(0.25, 0.62, x, aw) * ca(1.2, 1.85, y, aw); al = mix(al, vec3(0.16, 0.12, 0.09), m); m = ca(0.28, 0.59, x, aw) * ca(1.26, 1.79, y, aw); al = mix(al, vec3(0.42, 0.40, 0.34), m); } else if (k < 0.75) { float m = ca(0.3, 0.8, x, aw) * step(y, 2.05); al = mix(al, vec3(0.30, 0.17, 0.09) * (0.7 + 0.5 * step(0.05, abs(x - 0.55))), m); } al *= 0.92; }
        else { al *= 0.9; float y = p.y + vS.z; al = mix(al, vec3(0.33, 0.2, 0.11), ca(1.1, 1.9, p.z, aw) * step(y, 2.0) * step(0.5, h1(s * 61.0))); }
        // cornisa y zócalo
        al *= 1.0 - 0.22 * step(abs(nn.y), 0.5) * smoothstep(0.10, 0.07, B.y - p.y);
        vec3 r = L - p; float r2 = dot(r, r) + 0.10, co = max(dot(nn, r) / sqrt(r2), 0.0); if (tl < 1.5 && tl > 0.5 && nn.y < -0.5) co = 0.55 + 0.45 * co;
        float rin = smoothstep(0.0, 0.45, min(min(p.x - A.x, B.x - p.x), min(p.y - A.y, B.y - p.y)) + abs(nn.y) * 0.0 + 0.25);                                          // rincones algo más oscuros
        vec3 c = al * lu * (1.15 * co / (0.30 + 0.62 * r2) + 0.24) * mix(0.72, 1.0, rin);
        c += al * uAmb * 0.55 * exp(-p.z * 1.1) * (nn.y < -0.5 ? 0.35 : 0.8);                                                                                        // la claridad de la calle que entra
        // la lámpara a la vista
        { vec3 q = o - L; float ra = tl < 0.5 ? 0.21 : tl < 1.5 ? 0.17 : 0.18, ach = tl < 0.5 ? 0.30 : 0.75; vec3 e = vec3(1.0, 1.0 / ach, 1.0), qq = q * e, dd = l * e; float a = dot(dd, dd), b = dot(qq, dd), cc = dot(qq, qq) - ra * ra, di = b * b - a * cc; if (di > 0.0) { float tt = (-b - sqrt(di)) / a; if (tt > 0.0 && tt < t + 0.2) { vec3 hp = o + l * tt - L; float ed = sqrt(di / a) / ra; vec3 pan = lu * (tl > 0.5 ? mix(1.5, 3.4, smoothstep(0.25, 0.95, ed)) : 3.6) + vec3(0.5, 0.48, 0.44) * uAmb * 0.35; c = mix(c, pan, smoothstep(0.0, 0.22, ed)); t = tt; } }
          if (tl > 0.5 && tl < 1.5) { float tt = (L.z) / l.z; vec3 hp = o + l * tt; if (tt < t) c = mix(c, vec3(0.03), ca(L.x - 0.008, L.x + 0.008, hp.x, aw) * step(L.y, hp.y)); } }
        // cortina y visillo, a 14 cm del cristal
        { vec3 q = o + l * (0.14 / l.z); float k = h1(s * 97.0), x = q.x / w, y = B.y - 0.10 - q.y; float an = 0.16 + 0.16 * h1(s * 37.0), ci = k < 0.30 ? 0.42 : an, vi = k > 0.55 ? 1.0 : 0.0; if (k > 0.93) { ci = 0.51; }
          float ond = 0.018 * sin(q.y * 2.3 + s * 40.0), fr = 62.0 + 30.0 * h1(s * 11.0), fw = clamp(1.6 - fwidth(q.x) * fr * 0.55, 0.0, 1.0); float pl = 0.5 + 0.5 * sin(q.x * fr + 1.9 * sin(q.x * 9.0 + s * 20.0) + q.y * 0.4); pl = mix(0.5, pl, fw);
          float lat = 1.0 - smoothstep(-0.006, 0.006, min(x + ond, 1.0 - x + ond) - ci); vec3 tela = h1(s * 83.0) < 0.35 ? vec3(0.82, 0.74, 0.58) : h1(s * 83.0) < 0.6 ? vec3(0.60, 0.42, 0.32) : h1(s * 83.0) < 0.8 ? vec3(0.50, 0.48, 0.50) : vec3(0.86, 0.78, 0.68);
          float dl = length(vec2(q.x - L.x, q.y - L.y)); vec3 tras = lu * (0.62 / (0.7 + 0.55 * dl * dl) + 0.10);                                                    // la luz de la lámpara que atraviesa la tela
          if (y > 0.0) { vec3 v1 = vec3(0.92, 0.86, 0.76) * (tras * (0.85 + 0.45 * pl) + uAmb * 0.20 * (0.6 + 0.5 * pl)); float av = vi * (0.52 + 0.24 * pl); c = mix(c, v1, av); vec3 v2 = tela * (tras * (0.32 + 0.55 * pl) + uAmb * 0.26 * (0.45 + 0.7 * pl)); c = mix(c, v2, lat); }
          c = mix(c, vec3(0.12, 0.09, 0.07) * (lu * 0.5 + uAmb), ca(-0.012, 0.018, y, aw)); }
        // el casquillo al rojo, un instante después de reventar
        c += vec3(1.0, 0.16, 0.03) * vE.z * 1.4 * exp(-60.0 * pow(length(cross(L - o, normalize(l))), 2.0));
        // el cristal: verdoso, un pelín torcido, dos hojas
        vec2 to = (vec2(h1(s * 91.0 + step(0.5, vU.x / w)), h1(s * 57.0 + step(0.5, vU.x / w))) - 0.5) * 0.022 + (vU / vec2(w, h) - 0.5) * 0.012; vec3 ng = normalize(n + U * to.x + vec3(0.0, to.y, 0.0)), rf = reflect(d, ng); float cs = max(-dot(d, ng), 0.0), F = 0.07 + 0.75 * pow(1.0 - cs, 4.8);
        c = c * vec3(0.94, 0.94, 0.90) * (1.0 - F) + refleja(vW, rf, n) * F; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'ventanas'; mesh.castShadow = false;
  // ---- la luz que sale de cada hueco, para la obra
  const luz = new Float32Array(N * 4), tLuz = new THREE.DataTexture(luz, N, 1, THREE.RGBAFormat, THREE.FloatType); tLuz.minFilter = tLuz.magFilter = THREE.NearestFilter; const T = lista.map(v => h1(v.seed * 71)), B = lista.map(v => (0.85 + 0.45 * h1(v.seed * 19)) * U.uLuz.value);
  const pon = (i, fu = 1, bl = 0, da = 0) => { est[i * 4] = fu; est[i * 4 + 1] = bl; est[i * 4 + 2] = da; est[i * 4 + 3] = T[i]; const c = tono(T[i], bl); for (let k = 0; k < 3; k++) luz[i * 4 + k] = c[k] * fu * B[i]; };
  for (let i = 0; i < N; i++) pon(i); tex.needsUpdate = tLuz.needsUpdate = true;
  return { mesh, pon, sube() { tex.needsUpdate = tLuz.needsUpdate = true; }, n: N, lista, U, tLuz };
}
