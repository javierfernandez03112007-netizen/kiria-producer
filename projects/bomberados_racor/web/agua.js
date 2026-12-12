// AGUA de «¿Qué punta va con cuál?» (Bomberados): chorros (cinta a lo largo de una parábola, que se rompe en gotas), gotas
// sueltas (trazos), rocío (puffs blancos) y charcos (manchas oscuras y brillantes en el suelo). Los sombreadores del chorro y
// de las gotas, y el ruido 3D, son los de projects/bomberados_litio/web/fuego_litio.js. three.js r170, sin postproceso.
// Todo lo que se pinta lo decide quien llama en cada fotograma (función pura de t): begin(t, cam) → chorro()/gota()/puff()/
// charco() → end().
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;
let _ru3 = null, _ru3d = null;
function ruido3D() {
  if (_ru3) return _ru3;
  const N = 64, NN = N * N * N, out = new Uint8Array(NN * 2), acc = new Float32Array(NN);
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  for (let ch = 0; ch < 2; ch++) {
    acc.fill(0);
    for (const [f, amp] of [[4, 1], [8, 0.5], [16, 0.25], [32, 0.125]]) {
      const g = new Float32Array(f * f * f * 3);
      for (let i = 0; i < f * f * f; i++) {
        const z = rnd(i * 3.17 + ch * 71.3 + f * 13.1) * 2 - 1, a = rnd(i * 5.31 + ch * 17.9 + f * 7.7) * TAU, r = Math.sqrt(1 - z * z);
        g[i * 3] = r * Math.cos(a); g[i * 3 + 1] = r * Math.sin(a); g[i * 3 + 2] = z;
      }
      const c = N / f, T = new Float32Array(c), W = new Float32Array(c);
      for (let k = 0; k < c; k++) { T[k] = k / c; W[k] = fade(k / c); }
      for (let z = 0; z < N; z++) {
        const iz = (z / c) | 0, tz = T[z % c], wz = W[z % c], z0 = (iz % f) * f, z1 = ((iz + 1) % f) * f;
        for (let y = 0; y < N; y++) {
          const iy = (y / c) | 0, ty = T[y % c], wy = W[y % c], y0 = iy % f, y1 = (iy + 1) % f;
          const r00 = (z0 + y0) * f, r10 = (z0 + y1) * f, r01 = (z1 + y0) * f, r11 = (z1 + y1) * f;
          for (let x = 0; x < N; x++) {
            const ix = (x / c) | 0, tx = T[x % c], wx = W[x % c], x0 = ix % f, x1 = (ix + 1) % f, ux = tx - 1, uy = ty - 1, uz = tz - 1;
            let k = (r00 + x0) * 3; const n000 = g[k] * tx + g[k + 1] * ty + g[k + 2] * tz;
            k = (r00 + x1) * 3; const n100 = g[k] * ux + g[k + 1] * ty + g[k + 2] * tz;
            k = (r10 + x0) * 3; const n010 = g[k] * tx + g[k + 1] * uy + g[k + 2] * tz;
            k = (r10 + x1) * 3; const n110 = g[k] * ux + g[k + 1] * uy + g[k + 2] * tz;
            k = (r01 + x0) * 3; const n001 = g[k] * tx + g[k + 1] * ty + g[k + 2] * uz;
            k = (r01 + x1) * 3; const n101 = g[k] * ux + g[k + 1] * ty + g[k + 2] * uz;
            k = (r11 + x0) * 3; const n011 = g[k] * tx + g[k + 1] * uy + g[k + 2] * uz;
            k = (r11 + x1) * 3; const n111 = g[k] * ux + g[k + 1] * uy + g[k + 2] * uz;
            const a0 = n000 + (n100 - n000) * wx, a1 = n010 + (n110 - n010) * wx, a2 = n001 + (n101 - n001) * wx, a3 = n011 + (n111 - n011) * wx;
            const b0 = a0 + (a1 - a0) * wy, b1 = a2 + (a3 - a2) * wy;
            acc[(z * N + y) * N + x] += (b0 + (b1 - b0) * wz) * amp;
          }
        }
      }
    }
    let m = 0, q = 0; for (let i = 0; i < NN; i++) { m += acc[i]; q += acc[i] * acc[i]; }
    m /= NN; const sd = Math.sqrt(Math.max(1e-9, q / NN - m * m));
    for (let i = 0; i < NN; i++) out[i * 2 + ch] = Math.round(cl(0.5 + (acc[i] - m) / (4.4 * sd)) * 255);
  }
  _ru3d = out;
  const t = new THREE.Data3DTexture(out, N, N, N);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.unpackAlignment = 1; t.needsUpdate = true;
  return (_ru3 = t);
}

// Trazos (chispas y gotas): el segmento entre dos puntos (dónde estaba hace 1/120 s y dónde está), dibujado en píxeles con
// extremos redondos; como mínimo 0,7 px de semiancho (si es más fino, menos opacidad). Color en espacio de pantalla.
const SV = /* glsl */`
attribute vec4 iA, iB, iC;
uniform vec2 uRes;
varying vec2 vP; varying float vL, vW; varying vec4 vC;
void main() {
  vec4 a = projectionMatrix * (modelViewMatrix * vec4(iA.xyz, 1.0));
  vec4 b = projectionMatrix * (modelViewMatrix * vec4(iB.xyz, 1.0));
  if (a.w < 0.05 || b.w < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vP = vec2(0.0); vL = 0.0; vW = 0.0; vC = vec4(0.0); return; }
  vec2 hr = uRes * 0.5, sa = a.xy / a.w * hr, sb = b.xy / b.w * hr;
  vec2 dv = sb - sa; float L = length(dv); vec2 dir = L > 1e-4 ? dv / L : vec2(1.0, 0.0), nr = vec2(-dir.y, dir.x);
  float wpx = iA.w * projectionMatrix[1][1] / b.w * hr.y, W = max(wpx, 0.7), M = W + 1.0;
  float s = position.x + 0.5, ext = (s * 2.0 - 1.0) * M;
  vec2 p = mix(sa, sb, s) + dir * ext + nr * position.y * 2.0 * M;
  float w = mix(a.w, b.w, s), z = mix(a.z / a.w, b.z / b.w, s);
  gl_Position = vec4(p / hr * w, z * w, w);
  vP = vec2(s * L + ext, position.y * 2.0 * M); vL = L; vW = W;
  vC = vec4(iC.rgb, iC.a * min(1.0, wpx / W));
}`;
const SF = /* glsl */`
varying vec2 vP; varying float vL, vW; varying vec4 vC;
void main() {
  float dx = max(max(-vP.x, vP.x - vL), 0.0), d = length(vec2(dx, vP.y));
  float m = 1.0 - smoothstep(vW - 0.5, vW + 0.6, d);
  float head = mix(0.45, 1.0, clamp(vP.x / max(vL, 1e-3), 0.0, 1.0));
  float a = m * vC.a * head;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vC.rgb * a, a);
}`;
// Chorro de agua: cinta a lo largo de la parábola, girada hacia la cámara; normal de un cilindro (reflejo del cielo con
// Fresnel, brillo del sol) y aire dentro (blanco) que aumenta al romperse; vetas que corren a la velocidad del agua.
const AV = /* glsl */`
uniform vec3 uP0, uVel, uCamL; uniform float uTv, uW0, uW1, uT, uVm;
varying vec2 vXY; varying float vAl; varying vec3 vWp, vRt, vTg;
void main() {
  float s = position.y + 0.5, tt = s * uTv;
  vec3 p = uP0 + uVel * tt + vec3(0.0, -4.905, 0.0) * tt * tt;
  vec3 tg = normalize(uVel + vec3(0.0, -9.81, 0.0) * tt);
  vec3 rt = cross(tg, uCamL - p); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(1.0, 0.0, 0.0);
  float w = mix(uW0, uW1, pow(s, 1.5));
  p += rt * (sin(uT * 9.0 + s * 7.0) * 0.008 + sin(uT * 23.0 - s * 13.0) * 0.004) * s;
  vec3 wp = p + rt * position.x * 2.0 * w * 1.5;
  vXY = vec2(position.x * 2.0 * 1.5, s); vAl = tt * uVm;
  vWp = (modelMatrix * vec4(wp, 1.0)).xyz; vRt = rt; vTg = tg;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
}`;
const AF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uK, uVm, uEnvInt; uniform vec3 uSunW, uSunC, uCamW; uniform mat3 uEnvRot;
varying vec2 vXY; varying float vAl; varying vec3 vWp, vRt, vTg;
#include <common>
#ifdef ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
#include <cube_uv_reflection_fragment>
#endif
void main() {
  float x = vXY.x, s = vXY.y;
  float al = vAl - uT * uVm;
  vec2 n1 = texture(tRu, vec3(x * 0.3 + 0.13, al * 0.8, uT * 0.9)).rg;
  float n2 = texture(tRu, vec3(x * 1.2 + 0.71, al * 2.6, uT * 1.9)).r;
  float st = texture(tRu, vec3(x * 1.1 + 0.37, al * 0.6, uT * 0.7)).r;
  float rough = mix(0.04, 0.6, smoothstep(0.1, 1.0, s));
  float e = abs(x + (n1.r - 0.5) * rough * 1.6) + (n2 - 0.5) * rough * 0.9;
  float xn = clamp(x, -0.97, 0.97);
  float m = 1.0 - smoothstep(0.78, 1.0, e);
  float holes = smoothstep(0.6, 1.0, s) * smoothstep(0.5, 0.75, n2 * 0.75 + n1.g * 0.45);
  m *= (1.0 - 0.85 * holes) * smoothstep(0.0, 0.015, s) * (1.0 - smoothstep(0.96, 1.0, s));
  if (m * uK < 0.01) discard;
  
  vec3 vc = normalize(uCamW - vWp);
  vec3 fw = vc - vTg * dot(vc, vTg); fw = length(fw) > 1e-4 ? normalize(fw) : vc;
  vec3 N = normalize(vRt * xn + fw * sqrt(1.0 - xn * xn));
  vec3 R = reflect(-vc, N);
  float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, vc), 0.0, 1.0), 5.0);
  vec3 refl = vec3(0.6, 0.7, 0.8), amb = vec3(0.5, 0.55, 0.6);
  #ifdef ENVMAP_TYPE_CUBE_UV
  refl = textureCubeUV(envMap, uEnvRot * R, 0.15).rgb * uEnvInt;
  amb = textureCubeUV(envMap, uEnvRot * N, 1.0).rgb * uEnvInt;
  #endif
  float aer = clamp(0.2 + 0.6 * smoothstep(0.4, 0.8, st) + 0.45 * s, 0.0, 1.0) * mix(0.55, 1.0, sqrt(1.0 - xn * xn));
  vec3 dif = vec3(0.88) * (uSunC * max(dot(N, uSunW), 0.0) * RECIPROCAL_PI + amb);
  vec3 spec = uSunC * pow(max(dot(R, uSunW), 0.0), 80.0) * 0.35;
  vec3 col = mix(amb * 0.5 + refl * F, dif, aer) + spec;
  float a = m * uK * mix(0.55 + F * 0.35, 0.95, aer);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// rocío: puff blanco que mira a la cámara, borde suave con ruido
const PV = /* glsl */`
attribute vec4 iP, iC;
varying vec2 vQ; varying vec4 vC; varying float vS;
void main() {
  vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.0);
  mv.xy += position.xy * 2.0 * iP.w;
  vQ = position.xy * 2.0; vC = iC; vS = fract(iP.x * 3.17 + iP.z * 1.31);
  gl_Position = projectionMatrix * mv;
}`;
const PF = /* glsl */`
uniform sampler3D tRu; uniform float uT;
varying vec2 vQ; varying vec4 vC; varying float vS;
void main() {
  float n = texture(tRu, vec3(vQ * 0.35 + vS * 7.0, uT * 0.15 + vS)).r;
  float d = length(vQ) + (n - 0.5) * 0.55;
  float a = (1.0 - smoothstep(0.25, 1.0, d)) * vC.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vC.rgb * a, a);
}`;

function texCharco() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
  const vn = (px, py) => { const i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const h = (a, b) => rnd(a * 12.9898 + b * 78.233); const a = h(i, j), b = h(i + 1, j), cc = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v);
    const n = 0.55 * vn(u * 3 + 5, v * 3 + 2) + 0.3 * vn(u * 7 + 1, v * 7 + 9) + 0.15 * vn(u * 17, v * 17);
    const e = 1 - cl((r + (n - 0.5) * 0.7 - 0.55) / 0.12);
    const k = (j * N + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.round(255 * cl(e));
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeAgua(opts = {}) {
  const scene = opts.scene, renderer = opts.renderer || null;
  const G = new THREE.Group(); G.name = 'agua'; scene.add(G);
  const ru = ruido3D();
  const premul = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const inst = (geoBase, attrs, n) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = geoBase.index; g.setAttribute('position', geoBase.getAttribute('position'));
    const A = {}; for (const [k, sz] of attrs) { A[k] = new Float32Array(Math.max(1, n) * sz); g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], sz).setUsage(THREE.DynamicDrawUsage)); }
    g.instanceCount = 0; return { g, A, n };
  };
  const sinRayos = m => { m.raycast = () => {}; m.frustumCulled = false; return m; };
  // gotas (trazos)
  const NG = opts.nGotas ?? 4000;
  const uS = { uRes: { value: new THREE.Vector2(1080, 1920) } };
  const gotas = inst(new THREE.PlaneGeometry(1, 1), [['iA', 4], ['iB', 4], ['iC', 4]], NG);
  gotas.m = sinRayos(new THREE.Mesh(gotas.g, new THREE.ShaderMaterial({ uniforms: uS, vertexShader: SV, fragmentShader: SF, ...premul })));
  gotas.m.renderOrder = 24; gotas.m.name = 'gotas'; G.add(gotas.m);
  // rocío
  const NP = opts.nPuffs ?? 400;
  const uP = { tRu: { value: ru }, uT: { value: 0 } };
  const puffs = inst(new THREE.PlaneGeometry(1, 1), [['iP', 4], ['iC', 4]], NP);
  puffs.m = sinRayos(new THREE.Mesh(puffs.g, new THREE.ShaderMaterial({ uniforms: uP, vertexShader: PV, fragmentShader: PF, ...premul })));
  puffs.m.renderOrder = 23; puffs.m.name = 'rocio'; G.add(puffs.m);
  // chorros (cintas)
  const NJ = opts.nChorros ?? 12, J = [];
  for (let i = 0; i < NJ; i++) {
    const u = { tRu: { value: ru }, uT: { value: 0 }, uK: { value: 0 }, uP0: { value: V() }, uVel: { value: V(1, 0, 0) }, uCamL: { value: V() }, uCamW: { value: V() }, uTv: { value: 0.3 },
      uW0: { value: 0.014 }, uW1: { value: 0.07 }, uVm: { value: 10 }, envMap: { value: null }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 }, uSunW: { value: V(0, 1, 0) }, uSunC: { value: V(3, 3, 3) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: AV, fragmentShader: AF, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const me = sinRayos(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 64), m)); me.renderOrder = 21.5; me.visible = false; me.name = 'chorro'; G.add(me);
    J.push({ me, u });
  }
  // charcos
  const NC = opts.nCharcos ?? 8, CH = [], txC = texCharco();
  for (let i = 0; i < NC; i++) {
    const m = new THREE.MeshStandardMaterial({ map: txC, color: new THREE.Color(0.02, 0.022, 0.026), roughness: 0.12, metalness: 0, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); me.renderOrder = 2; me.receiveShadow = true; me.visible = false; me.name = 'charco'; me.raycast = () => {};
    G.add(me); CH.push(me);
  }
  // el HDRI (reflejo del cielo en el agua)
  let env = null, sol = null;
  const ponEnv = () => {
    const e = scene && scene.environment && scene.environment.mapping === THREE.CubeUVReflectionMapping ? scene.environment : null;
    if (!e || e === env) return;
    env = e; const Hh = e.image.height, mm = Math.log2(Hh) - 2;
    const defs = { ENVMAP_TYPE_CUBE_UV: '', CUBEUV_TEXEL_WIDTH: 1 / (3 * Math.max(Math.pow(2, mm), 7 * 16)), CUBEUV_TEXEL_HEIGHT: 1 / Hh, CUBEUV_MAX_MIP: mm.toFixed(1) };
    for (const j of J) { j.me.material.defines = { ...defs }; j.u.envMap.value = e; j.me.material.needsUpdate = true; }
  };
  const camW = V(), sunW = V(0.3, 0.8, 0.2).normalize(), sunC = V(3, 3, 3), envRot = new THREE.Matrix3(), _e = new THREE.Euler(), _m4 = new THREE.Matrix4(), _sz = new THREE.Vector2();
  let nj = 0, ng = 0, np = 0, nc = 0, T = 0, envInt = 1;
  const api = {
    G,
    begin(t, cam) {
      T = t; nj = ng = np = nc = 0; ponEnv();
      if (!sol && scene) scene.traverse(o => { if (o.isDirectionalLight && !sol) sol = o; });
      if (sol) { sunW.copy(sol.position).sub(sol.target.position).normalize(); sunC.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(sol.intensity); }
      if (env) { _e.copy(scene.environmentRotation); _e.x *= -1; _e.y *= -1; _e.z *= -1; envRot.setFromMatrix4(_m4.makeRotationFromEuler(_e)); envInt = scene.environmentIntensity ?? 1; }
      cam.updateMatrixWorld(); camW.setFromMatrixPosition(cam.matrixWorld);
      if (renderer) { renderer.getDrawingBufferSize(_sz); uS.uRes.value.copy(_sz); }
      uP.uT.value = t;
    },
    // chorro: sale de p0 con velocidad vel (m/s) y se pinta durante Tv s de vuelo; k opacidad; w0/w1 semiancho al salir/al final
    chorro(p0, vel, Tv, k, w0 = 0.014, w1 = 0.06) {
      if (nj >= NJ || k < 0.003 || Tv < 0.01) return;
      const j = J[nj++], u = j.u;
      u.uP0.value.copy(p0); u.uVel.value.copy(vel); u.uTv.value = Tv; u.uVm.value = vel.length(); u.uK.value = cl(k); u.uT.value = T;
      u.uW0.value = w0; u.uW1.value = w1; u.uCamL.value.copy(camW); u.uCamW.value.copy(camW);
      u.uEnvRot.value.copy(envRot); u.uEnvInt.value = envInt; u.uSunW.value.copy(sunW); u.uSunC.value.copy(sunC);
      j.me.visible = true;
    },
    // gota: trazo de (x0,y0,z0) a (x1,y1,z1), semiancho w (m), opacidad A
    gota(x0, y0, z0, x1, y1, z1, w, A, c = 0.86) {
      if (ng >= NG || A < 0.01) return;
      gotas.A.iA.set([x0, y0, z0, w], ng * 4); gotas.A.iB.set([x1, y1, z1, 0], ng * 4); gotas.A.iC.set([c * 0.97, c, c * 1.06, A], ng * 4); ng++;
    },
    // rocío: centro, radio (m), opacidad, luz (0..1)
    puff(x, y, z, r, A, luz = 0.8) {
      if (np >= NP || A < 0.004) return;
      puffs.A.iP.set([x, y, z, r], np * 4); puffs.A.iC.set([0.78 * luz, 0.81 * luz, 0.84 * luz, A], np * 4); np++;
    },
    // charco: centro (y del suelo), radios rx, rz, giro, opacidad
    charco(x, y, z, rx, rz, giro, A) {
      if (nc >= NC || A < 0.01) return;
      const me = CH[nc++]; me.position.set(x, y + 0.003, z); me.scale.set(rx * 2, 1, rz * 2); me.rotation.y = giro; me.material.opacity = cl(A) * 0.88; me.visible = true;
    },
    end() {
      for (let i = nj; i < NJ; i++) J[i].me.visible = false;
      for (let i = nc; i < NC; i++) CH[i].visible = false;
      gotas.g.instanceCount = ng; for (const k in gotas.A) gotas.g.attributes[k].needsUpdate = true;
      puffs.g.instanceCount = np; for (const k in puffs.A) puffs.g.attributes[k].needsUpdate = true;
      gotas.m.visible = ng > 0; puffs.m.visible = np > 0;
    },
    cuenta: () => ({ nj, ng, np, nc }),
  };
  return api;
}
