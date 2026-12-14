// HUMO QUE SE CUELA POR LAS RENDIJAS de una puerta (o ventana) CERRADA: por debajo, por el canto de la cerradura y por arriba.
// Bocanadas (billboards con una textura de nube) que salen de un segmento de rendija, se separan un poco de la puerta, suben
// pegadas a ella (el humo caliente flota), crecen, se aclaran y se van con el viento. Función pura de t (sin Math.random, sin
// estado entre fotogramas): cada bocanada nace en un instante fijo y su posición es una fórmula de su edad.
//   const H = makeHumoRendijas({ scene, emisores: [...] });   cada fotograma, con la cámara puesta: H.set(t, cam)
// emisor: { a, b (extremos de la rendija, mundo), n (normal hacia fuera), tasa (bocanadas/s), vida (s), r0, r1 (radio al nacer
//          y al final, m), alfa, col (gris, lineal), sale (m/s al salir), sube (aceleración hacia arriba, m/s²), vmax (m/s),
//          muro (z de la fachada: no se meten en ella), t0 (desde cuándo sale) }
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * 128 + 64, oy = Math.floor(k / 2) * 128 + 64;
    for (let i = 0; i < 22; i++) {
      const a = rnd(k * 31 + i * 3.7) * 6.283, d = Math.sqrt(rnd(k * 17 + i * 5.1)) * 30, r = 14 + rnd(k * 7 + i * 9.3) * 22;
      const px = ox + Math.cos(a) * d, py = oy + Math.sin(a) * d * 0.9;
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      const al = 0.16 + 0.16 * rnd(k * 13 + i * 2.9);
      gr.addColorStop(0, `rgba(255,255,255,${al})`); gr.addColorStop(0.55, `rgba(255,255,255,${al * 0.55})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t;
}

export function makeHumoRendijas({ scene, emisores, seed = 1, viento = V(0.12, 0, 0.02), max = 1400 }) {
  const quad = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const iDat = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', iPos); geo.setAttribute('iDat', iDat); geo.setAttribute('iCol', iCol); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas() } },
    vertexShader: `
      attribute vec3 iPos; attribute vec4 iDat; attribute vec3 iCol;
      varying vec2 vUv; varying float vA; varying vec3 vCol; varying float vSh;
      void main() {
        vec2 q = position.xy; float c = cos(iDat.z), s = sin(iDat.z);
        vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
        vec4 mv = viewMatrix * vec4(iPos, 1.0); mv.xy += r * iDat.x * 2.0;
        gl_Position = projectionMatrix * mv;
        vec2 off = vec2(mod(iDat.w, 2.0), floor(iDat.w / 2.0)) * 0.5;
        vUv = off + (q + 0.5) * 0.5; vA = iDat.y; vCol = iCol; vSh = r.y;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec2 vUv; varying float vA; varying vec3 vCol; varying float vSh;
      void main() {
        float a = texture2D(map, vUv).a * vA; if (a < 0.004) discard;
        vec3 col = vCol * (0.86 + 0.42 * vSh);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: true,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 30; mesh.name = 'humo_rendijas'; scene.add(mesh);
  const E = emisores.map((e, j) => ({ t0: -6, vida: 3, r0: 0.05, r1: 0.4, alfa: 0.5, col: 0.32, sale: 0.25, sube: 0.6, vmax: 0.55, tasa: 20, ...e, j }));
  const buf = [];
  function set(t, cam, k = 1) {
    buf.length = 0;
    for (const e of E) {
      const per = 1 / e.tasa, i0 = Math.max(0, Math.floor((t - e.vida - e.t0) / per) - 1), i1 = Math.floor((t - e.t0) / per) + 1;
      const s0 = seed * 101 + e.j * 1009;
      for (let i = i0; i <= i1; i++) {
        const tb = e.t0 + (i + 0.85 * rnd(s0 + i * 1.37)) * per, a = t - tb;
        if (a < 0 || a > e.vida) continue;
        const u = rnd(s0 + i * 2.71), w1 = rnd(s0 + i * 4.13), w2 = rnd(s0 + i * 6.07);
        const p = e.a.clone().lerp(e.b, u);
        const L = a / e.vida, r = e.r0 + (e.r1 - e.r0) * (1 - Math.exp(-L * 2.6)) * (0.75 + 0.5 * w1);
        // sale despacio y se frena; sube cada vez más deprisa (hasta vmax); se ondula y se va con el viento
        const tau = 0.5, dOut = e.sale * tau * (1 - Math.exp(-a / tau)) * (0.6 + 0.8 * w2);
        const ta = e.vmax / e.sube, up = a < ta ? 0.5 * e.sube * a * a : 0.5 * e.sube * ta * ta + e.vmax * (a - ta);
        p.addScaledVector(e.n, dOut).add(V(0, up, 0));
        const ond = 0.05 * a * Math.sin(a * 1.7 + w1 * 6.28);
        p.x += viento.x * a * a / (a + 0.6) + ond; p.z += viento.z * a * a / (a + 0.6);
        if (e.muro !== undefined) { const zmin = e.muro + 0.35 * r + 0.01; if (p.z < zmin) p.z = zmin; }
        const al = e.alfa * k * sm(0, 0.22, a) * (1 - sm(0.4, 1, L)) * (0.7 + 0.6 * w2);
        if (al < 0.004) continue;
        const g = e.col * (1 + 0.35 * L);
        buf.push({ p, r, al, rot: w1 * 6.28 + a * (w2 - 0.5) * 0.8, idx: (i + e.j) % 4, g, d: 0 });
      }
    }
    const cp = cam.position; for (const b of buf) b.d = b.p.distanceToSquared(cp);
    buf.sort((x, y) => y.d - x.d);
    const n = Math.min(max, buf.length);
    for (let i = 0; i < n; i++) { const b = buf[i]; iPos.setXYZ(i, b.p.x, b.p.y, b.p.z); iDat.setXYZW(i, b.r, b.al, b.rot, b.idx); iCol.setXYZ(i, b.g, b.g * 0.99, b.g * 0.98); }
    iPos.needsUpdate = iDat.needsUpdate = iCol.needsUpdate = true; geo.instanceCount = n;
  }
  return { mesh, set };
}
