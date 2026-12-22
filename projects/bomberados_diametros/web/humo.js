// HUMO NEGRO por la balconera (barato): bocanadas que son cuadrados de cara a la cámara (billboards) con ruido, iluminados por
// el sol como bolas de humo (normal de esfera), ordenados de atrás adelante en cada fotograma. Sin bloom ni desenfoque.
// TODO es función pura de t: la bocanada i nace en t ≡ i·VIDA/N (mód. VIDA), así a t = 0 ya hay humo de todas las edades.
//   const H = makeHumo({ scene, hueco: { x, y0, y1, w, z }, sol: E.dir, n: 64, vida: 6.5, viento: V(0.35, 0, 0.05) });
//   cada fotograma, con la cámara ya puesta: H.set(t, cam);
import * as THREE from 'three';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ruido de valor 2D que se repite (256², fbm de 5 octavas), dos canales distintos
function texRuido() {
  const N = 256, out = new Uint8Array(N * N * 4);
  for (let ch = 0; ch < 2; ch++) {
    const acc = new Float32Array(N * N); let amp = 1, tot = 0;
    for (const f of [4, 8, 16, 32, 64]) {
      const g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = rnd(i * 1.37 + f * 17.1 + ch * 91.7);
      const c = N / f;
      for (let y = 0; y < N; y++) {
        const iy = Math.floor(y / c), ty = (y % c) / c, wy = ty * ty * (3 - 2 * ty), y0 = iy % f, y1 = (iy + 1) % f;
        for (let x = 0; x < N; x++) {
          const ix = Math.floor(x / c), tx = (x % c) / c, wx = tx * tx * (3 - 2 * tx), x0 = ix % f, x1 = (ix + 1) % f;
          const a = g[y0 * f + x0] + (g[y0 * f + x1] - g[y0 * f + x0]) * wx, b = g[y1 * f + x0] + (g[y1 * f + x1] - g[y1 * f + x0]) * wx;
          acc[y * N + x] += (a + (b - a) * wy) * amp;
        }
      }
      tot += amp; amp *= 0.55;
    }
    for (let i = 0; i < N * N; i++) out[i * 4 + ch] = Math.round(cl(acc[i] / tot) * 255);
  }
  for (let i = 0; i < N * N; i++) out[i * 4 + 3] = 255;
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const VS = `
attribute vec3 iPos; attribute vec4 iDat; attribute float iSem;
uniform vec3 uSol;
varying vec2 vUv; varying vec2 vQ; varying float vA; varying float vD; varying float vSem; varying vec3 vSol;
void main() {
  vUv = position.xy;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iDat.y), s = sin(iDat.y);
  vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
  mv.xy += q * iDat.x; vQ = q;
  gl_Position = projectionMatrix * mv;
  vA = iDat.z; vD = iDat.w; vSem = iSem;
  vSol = normalize((viewMatrix * vec4(uSol, 0.0)).xyz);
}`;
const FS = `
uniform sampler2D uRuido; uniform float uT; uniform vec3 uColSol; uniform vec3 uAmb;
varying vec2 vUv; varying vec2 vQ; varying float vA; varying float vD; varying float vSem; varying vec3 vSol;
void main() {
  float r2 = dot(vUv, vUv); if (r2 > 1.0) discard;
  vec2 o = vec2(vSem * 7.31, vSem * 3.17);
  float n1 = texture2D(uRuido, vUv * 0.42 + o + vec2(0.0, -uT * 0.035)).r;
  float n2 = texture2D(uRuido, vUv * 0.95 + o * 1.7 + vec2(uT * 0.02, -uT * 0.05)).g;
  float n = n1 * 0.62 + n2 * 0.38;
  float borde = 1.0 - smoothstep(0.18, 1.0, r2 + (0.55 - n) * 0.95);
  float a = vA * borde * smoothstep(0.22, 0.58, n + 0.28 * (1.0 - r2));
  if (a < 0.004) discard;
  vec3 nr = normalize(vec3(vQ * 0.9, sqrt(max(0.0, 1.0 - r2)) + 0.15));
  float dif = clamp(dot(nr, vSol) * 0.55 + 0.45, 0.0, 1.0);
  float alb = mix(0.028, 0.22, vD) * (0.85 + 0.3 * n);
  vec3 col = vec3(alb) * (uAmb + uColSol * dif);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeHumo(o) {
  const N = o.n ?? 64, VIDA = o.vida ?? 6.5, H = o.hueco, viento = o.viento || new THREE.Vector3(0.35, 0, 0.05);
  const base = new THREE.PlaneGeometry(2, 2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position);
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const aDat = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const aSem = new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', aPos); g.setAttribute('iDat', aDat); g.setAttribute('iSem', aSem);
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true,
    uniforms: { uRuido: { value: texRuido() }, uT: { value: 0 }, uSol: { value: (o.sol || new THREE.Vector3(0.5, 0.7, 0.4)).clone().normalize() },
      uColSol: { value: new THREE.Color(o.colSol ?? 0xfff1dc).multiplyScalar(o.kSol ?? 1.15) }, uAmb: { value: new THREE.Color(o.amb ?? 0x9aa6b4).multiplyScalar(o.kAmb ?? 0.75) } },
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 30; o.scene.add(mesh);
  const P = [], tmp = new THREE.Vector3(), M = new THREE.Matrix4();
  for (let i = 0; i < N; i++) P.push({ p: new THREE.Vector3(), s: 0, r: 0, a: 0, d: 0, sem: 0, z: 0 });
  // la bocanada i a la edad a (s): sale por la mitad de arriba del hueco, se separa poco de la fachada y sube pegada a ella,
  // se abre y se aclara; el viento la lleva de lado. k: fuerza (0..1)
  function bocanada(i, a, ciclo, out) {
    const sd = i * 1.618 + ciclo * 7.13, u = rnd(sd), v = rnd(sd + 1.3), w = rnd(sd + 2.7);
    const x0 = H.x + (u - 0.5) * H.w * 0.85, y0 = H.y1 - 0.15 - v * (H.y1 - H.y0) * 0.38, z0 = H.z - 0.35;
    const sube = 0.55 * a + 0.42 * a * a / (1 + 0.16 * a);               // m: empuje del humo caliente
    const sal = 0.85 * (1 - Math.exp(-a / 0.45)) + 0.16 * a;               // m: hacia fuera (y poco: sube pegado a la fachada)
    const ond = Math.sin(a * 1.7 + sd * 5.1) * 0.25 * a, ond2 = Math.cos(a * 1.3 + sd * 3.3) * 0.12 * a;
    out.p.set(x0 + viento.x * a + ond, y0 + sube, z0 + sal + viento.z * a + ond2);
    out.s = 0.32 + 0.62 * a + 0.05 * a * a + w * 0.25;
    out.r = sd * 2.3 + a * (0.15 + 0.2 * (u - 0.5));
    out.a = sm(0.0, 0.28, a) * (1 - sm(VIDA * 0.55, VIDA, a)) * (0.62 + 0.25 * w);
    out.d = sm(0.4, VIDA * 0.8, a);
    out.sem = rnd(sd + 4.4);
  }
  return {
    mesh,
    set(t, cam, k = 1) {
      mat.uniforms.uT.value = t;
      cam.updateMatrixWorld(); M.copy(cam.matrixWorldInverse);
      const L = [];
      for (let i = 0; i < N; i++) {
        const nac = i * VIDA / N + rnd(i * 3.7) * 0.06, q = t - nac, ciclo = Math.floor(q / VIDA), a = q - ciclo * VIDA;
        const b = P[i]; bocanada(i, a, ciclo, b); b.a *= k;
        if (b.a < 0.01) continue;
        tmp.copy(b.p).applyMatrix4(M); b.z = tmp.z; L.push(b);
      }
      L.sort((p, q) => p.z - q.z);     // de lejos (z más negativo) a cerca
      L.forEach((b, j) => {
        aPos.array[j * 3] = b.p.x; aPos.array[j * 3 + 1] = b.p.y; aPos.array[j * 3 + 2] = b.p.z;
        aDat.array[j * 4] = b.s; aDat.array[j * 4 + 1] = b.r; aDat.array[j * 4 + 2] = b.a; aDat.array[j * 4 + 3] = b.d; aSem.array[j] = b.sem;
      });
      g.instanceCount = L.length;
      aPos.needsUpdate = aDat.needsUpdate = aSem.needsUpdate = true;
    },
  };
}
