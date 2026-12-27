// LA TORRE DE OFICINAS QUE ARDE: muro cortina de los 2000 (solo se ve la fachada z = 0, que mira a +Z, al sol). Vidrio con su propio sombreador (oficinas por «interior mapping» y reflejo
// proyectado en la calle, las casas de enfrente, los camiones, la cesta y el cielo del HDRI), perfiles de aluminio instanciados, el piso quemado con sus tres roturas, el hollín y el bajo.
// Las llamas y el humo los pone fuego.js; el agua, agua.js. Todo es función pura de t: set(t) solo cambia unos uniformes (S.fuego, S.reloj, S.cesta) y el vaivén de las lamas descolgadas.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TORRE as O, HUECOS, PISO, yPlanta, TECHO, CESTA, HEROE, BOMBA, ESCALA, PUNTA, h1, h2, fb, n2, cl, mx, sm } from './sitios.js';
import { ROT } from './luz.js';

const MOD = O.modulo, NM = Math.round((O.x1 - O.x0) / MOD), xM = i => O.x0 + i * MOD;
const ANTE = 0.85, DINTEL = 3.3;                                       // de suelo de planta a antepecho y a dintel (los de SIT.HUECOS): entre dintel y antepecho, el paño de forjado
const yQ = yPlanta(PISO), YM = [11, 37];                               // franja con mapa de hollín
const PUERTA = { x: 10, r: 1.2 };                                      // puerta giratoria: módulos 8,5 … 11,5
const roto = (x, i) => i === PISO && HUECOS.some(h => x > h.x0 && x < h.x1);

export async function makeTorre(THREE, R, { E, S, T }) {
  const G = new THREE.Group(); G.name = 'torre';
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const malla = (g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.castShadow = o.sombra ?? true; q.receiveShadow = true; q.frustumCulled = o.corte ?? true; if (o.orden) q.renderOrder = o.orden; G.add(q); return q; };

  // ================================================================ mapas
  // hollín (R), churretes de agua sucia (G) y polvo de fachada (B), en metros de fachada
  const MW = 1024, MH = 912, dat = new Uint8Array(MW * MH * 4);
  for (let j = 0; j < MH; j++) { const y = YM[0] + (YM[1] - YM[0]) * (j + 0.5) / MH;
    for (let i = 0; i < MW; i++) { const x = O.x0 + (O.x1 - O.x0) * (i + 0.5) / MW; let s = 0, w = 0;
      const mod = Math.floor((x - O.x0) / MOD), vr = 0.72 + 0.5 * h1(mod * 3.7 + 5);
      for (let k = 0; k < 3; k++) { const h = HUECOS[k], cx = (h.x0 + h.x1) / 2, a = [0.92, 1.08, 1][k], dy = y - h.y1;
        if (dy > -0.25) {                                             // abanico hacia arriba, un poco vencido por el viento
          const an = 1.78 + 0.30 * dy + 0.5 * (fb(y * 0.9 + k * 9, x * 0.35) - 0.5) * (1 + dy * 0.6), d = Math.abs(x - cx - 0.1 * dy) / an, lengua = fb(x * 1.7 + k * 5, y * 0.33), alto = (6.6 + 4.2 * lengua) * a * vr;
          s = Math.max(s, 1.12 * sm(1.15, 0.62, d + 0.35 * (fb(x * 2.6, y * 0.8 + k) - 0.5)) * Math.pow(cl(1 - dy / alto), 0.62) * (0.78 + 0.45 * fb(x * 4.5, y * 0.5 + 3 * k)));
        }
        const bx = Math.max(h.x0 - x, 0, x - h.x1), by = Math.max(h.y0 - y, 0, y - h.y1), r = Math.hypot(bx, by * 1.3); s = Math.max(s, 0.95 * sm(0.75 + 0.5 * fb(x * 3, y * 3), 0.05, r));    // el cerco
        if (y < h.y0 && bx < 0.6) { const c = Math.pow(cl(fb(x * 7.3 + k, y * 0.06) * 1.75 - 0.52), 1.1), l = 1.2 + 6.5 * h1(Math.floor(x * 6.5) + k * 31); w = Math.max(w, c * cl(1 - (h.y0 - y) / l) * sm(0.6, 0.1, bx)); }
      }
      if (y > yQ + 3.2) s = Math.max(s, sm(-5, -2.4, x) * sm(12.6, 10.4, x) * cl(1 - (y - yQ - 3.2) / 6) * (0.16 + 0.42 * fb(x * 2.1, y * 0.45)), sm(-3.6, -1.6, x) * sm(11.8, 9.8, x) * sm(26.4, 22.6, y + 1.8 * fb(x * 1.9, 3)) * (0.62 + 0.5 * fb(x * 3.3, y * 0.6)));
      if (y > yQ + ANTE && y < yQ + 3.5) s = Math.max(s, sm(-5.6, -3.2, x) * sm(13.4, 11.2, x) * (0.42 + 0.5 * fb(x * 1.3, y * 1.1)) * sm(yQ + 0.6, yQ + 2.6, y));
      const i4 = (j * MW + i) * 4; dat[i4] = 255 * cl(s); dat[i4 + 1] = 255 * cl(w); dat[i4 + 2] = 255 * cl(0.35 * fb(x * 9, y * 0.7) + 0.65 * Math.pow(fb(x * 22, y * 0.25), 1.6)); dat[i4 + 3] = 255; } }
  const tMan = new THREE.DataTexture(dat, MW, MH); tMan.magFilter = THREE.LinearFilter; tMan.minFilter = THREE.LinearMipmapLinearFilter; tMan.generateMipmaps = true; tMan.anisotropy = 8; tMan.needsUpdate = true;
  // las casas de enfrente (z = 24), para el reflejo: 128 × 28 m, con alfa 0 donde hay cielo
  const tEnf = new THREE.CanvasTexture(lienzo(2048, 512, (g, w, h) => {
    const px = w / 128, py = h / 28, P = ['#b98f6c', '#c9bda6', '#a4634a', '#d3c7ad', '#8f8a80', '#b9784f', '#cdb98d', '#a08a74'];
    for (let b = 0; b < 8; b++) { const x0 = b * 16 * px, H = 15 + 9 * h1(b + 20.3), yT = h - H * py, W = 15.6 * px; g.fillStyle = P[b]; g.fillRect(x0, yT, W, H * py); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x0, yT, W, 5); g.fillRect(x0 + W - 3, yT, 3, H * py);
      g.fillStyle = P[(b + 3) % 8]; g.fillRect(x0 + 40 + 60 * h1(b), yT - 2.4 * py, 3.4 * px, 2.4 * py);                                                                  // casetón
      const n = Math.floor((H - 4.4) / 3), c = 5 + (b % 2);
      for (let f = 0; f < n; f++) for (let k = 0; k < c; k++) { const wx = x0 + (k + 0.5) * W / c, wy = h - (4.4 + f * 3 + 2.5) * py, r = h2(b * 9 + k, f), an = (b % 3 ? 1.25 : 1.7) * px, al = (k % 2 ? 1.5 : 2.2) * py; g.fillStyle = '#e8e2d5'; g.fillRect(wx - an / 2 - 2, wy - 2, an + 4, al + 4); g.fillStyle = r < 0.3 ? '#cfc8b8' : '#20262b'; g.fillRect(wx - an / 2, wy, an, al); if (r > 0.45) { g.fillStyle = '#d8d1c0'; g.fillRect(wx - an / 2, wy, an, al * (0.2 + 0.5 * h1(r * 90))); } if (k % 2 === 0) { g.fillStyle = b % 2 ? '#3a3a3a' : '#9a8d7a'; g.fillRect(wx - an * 0.9, wy + al * 0.62, an * 1.8, al * 0.42); } if (r > 0.86) { g.fillStyle = ['#2f6b46', '#c98a2e', '#7f2a22'][k % 3]; g.fillRect(wx - an * 0.8, wy - 2, an * 1.6, al * 0.42); } }
      g.fillStyle = '#4b4742'; g.fillRect(x0, h - 3.9 * py, W, 3.9 * py); for (let k = 0; k < 4; k++) { g.fillStyle = ['#1d2226', '#2a2f31', '#80352a', '#23424a'][(k + b) % 4]; g.fillRect(x0 + 8 + k * W / 4, h - 3.3 * py, W / 4 - 16, 3.1 * py); g.fillStyle = ['#d9d3c4', '#b84a2a', '#2c5f86', '#d8b545'][(k * 3 + b) % 4]; g.fillRect(x0 + 8 + k * W / 4, h - 3.9 * py, W / 4 - 16, 0.6 * py); }
    }
  })); tEnf.colorSpace = THREE.SRGBColorSpace; tEnf.wrapS = THREE.RepeatWrapping; tEnf.anisotropy = 8;
  // muebles junto al vidrio (fila de abajo) y al fondo (fila de arriba): 4 casillas de 3 × 1,5 m por fila
  const tMue = new THREE.CanvasTexture(lienzo(2048, 1024, g => {
    const C = 512, m = C / 3, caja = (o, x, y, a, b, c) => { g.fillStyle = c; g.fillRect(o + x * m, o2 + 512 - (y + b) * m * 1.0 * (512 / (1.5 * m)) , a * m, b * 512 / 1.5); }; let o2 = 512;
    const planta = (o, x, y, r, s) => { for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (h1(i + s) - 0.5) * 2.7, l = r * (0.5 + 0.6 * h1(i * 3 + s)); g.strokeStyle = `rgb(${30 + 50 * h1(i)},${70 + 70 * h1(i + 9)},${30 + 26 * h1(i + 5)})`; g.lineWidth = 5 + 6 * h1(i + 2); g.beginPath(); const X = o + x * m, Y = o2 + 512 - y * 341; g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * m * 0.5, Y + Math.sin(a) * l * 341 * 0.8, X + Math.cos(a) * l * m, Y + Math.sin(a) * l * 341 * 0.62); g.stroke(); } };
    const silla = (o, x, c) => { caja(o, x - 0.24, 0.62, 0.48, 0.55, c); caja(o, x - 0.26, 0.42, 0.52, 0.1, '#23262a'); caja(o, x - 0.03, 0.1, 0.06, 0.34, '#555'); caja(o, x - 0.28, 0.05, 0.56, 0.05, '#333'); };
    const mesa = (o, x, a, c) => { caja(o, x, 0.7, a, 0.045, c); caja(o, x + 0.04, 0.02, 0.05, 0.7, '#8d9194'); caja(o, x + a - 0.09, 0.02, 0.05, 0.7, '#8d9194'); caja(o, x + a - 0.5, 0.08, 0.4, 0.58, '#c9ccd0'); }, pant = (o, x, a = 0.55) => { caja(o, x, 0.86, a, 0.34, '#15181b'); caja(o, x + a / 2 - 0.03, 0.74, 0.06, 0.14, '#777'); };
    // junto al vidrio
    silla(0, 1.0, '#2a3036'); mesa(0, 0.2, 2.5, '#c8a77a'); pant(0, 0.6); pant(0, 1.7); caja(0, 1.35, 0.745, 0.2, 0.13, '#e9e6dd');
    mesa(512, 0.1, 1.4, '#dcdcd8'); pant(512, 0.4, 0.6); planta(512, 2.3, 0.42, 0.75, 3); caja(512, 2.1, 0.02, 0.42, 0.42, '#e6e2da');
    silla(1024, 2.1, '#8a2f28'); mesa(1024, 0.9, 2.0, '#e2ddd2'); pant(1024, 1.2); caja(1024, 0.15, 0.02, 0.5, 0.62, '#b9a06f'); caja(1024, 0.2, 0.64, 0.42, 0.3, '#c5ad7c'); caja(1024, 2.4, 0.745, 0.3, 0.24, '#eee');
    planta(1536, 0.5, 0.3, 0.8, 17); caja(1536, 0.3, 0.02, 0.4, 0.3, '#5b5f63'); caja(1536, 1.3, 0.02, 0.62, 1.0, '#d9dadb'); caja(1536, 1.32, 0.8, 0.58, 0.1, '#30353a'); planta(1536, 2.6, 0.62, 0.4, 31); caja(1536, 2.4, 0.02, 0.4, 0.6, '#9b7b55');
    // al fondo
    o2 = 0; const libros = (o, x, a) => { caja(o, x, 0.02, a, 1.46, '#5a5148'); for (let f = 0; f < 4; f++) { caja(o, x + 0.04, 0.08 + f * 0.36, a - 0.08, 0.3, '#2b2723'); for (let i = 0; i < a * 16; i++) caja(o, x + 0.06 + i * 0.06, 0.08 + f * 0.36, 0.05, 0.18 + 0.1 * h1(i + f * 7 + x), ['#8a2f28', '#2f4f6b', '#d8d2c2', '#3d6a4d', '#c9a24a', '#e8e6e0'][Math.floor(6 * h1(i * 3 + f + o))]); } };
    libros(0, 0.2, 1.4); caja(0, 1.9, 0.02, 0.9, 1.1, '#cfd2d5'); libros(512, 1.5, 1.3); caja(512, 0.1, 0.02, 1.2, 1.2, '#7f8b94'); caja(1024, 0.1, 0.02, 2.8, 1.25, '#8d9aa1'); caja(1024, 0.3, 0.75, 0.9, 0.42, '#e9e7e0'); libros(1536, 0.1, 0.9); caja(1536, 1.4, 0.02, 1.4, 0.75, '#b98f5d'); planta(1536, 2.2, 0.78, 0.5, 8);
  })); tMue.colorSpace = THREE.SRGBColorSpace; tMue.anisotropy = 4;

  // ================================================================ luz del fuego y hollín, comunes a todos los materiales de la torre
  const U = { uMan: { value: tMan }, uF: { value: V3(0.7, 0.7, 0.7) }, uFg: { value: 0.7 }, uT: { value: 0 }, uHdr: { value: E.hdr }, uEnf: { value: tEnf }, uMue: { value: tMue }, uSol: { value: V3(1, 1, 1) }, uDir: { value: E.dir.clone() }, uCes: { value: V3(0, 0, 0) }, uCam: { value: V3(0, 0, 0) } };
  U.uSol.value.set(E.sol.color.r, E.sol.color.g, E.sol.color.b).multiplyScalar(E.sol.intensity);
  const f1 = n => Number(n).toFixed(4), HX = HUECOS.map(h => (h.x0 + h.x1) / 2);
  const COMUN = `
    uniform sampler2D uMan; uniform vec3 uF; uniform float uFg, uT; varying vec3 vW;
    float hA(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); } float hB(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float nB(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hB(i), hB(i + vec2(1, 0)), f.x), mix(hB(i + vec2(0, 1)), hB(i + vec2(1, 1)), f.x), f.y); }
    float fB(vec2 p){ return 0.5 * nB(p) + 0.3 * nB(p * 2.03 + 7.1) + 0.2 * nB(p * 4.1 - 3.3); }
    vec3 mancha(vec3 p){ vec2 q = vec2((p.x - ${f1(O.x0)}) / ${f1(O.x1 - O.x0)}, (p.y - ${f1(YM[0])}) / ${f1(YM[1] - YM[0])}); return q.y < 0.0 || q.y > 1.0 ? vec3(0.0, 0.0, 0.4 * nB(p.xy * vec2(9.0, 0.6))) : texture2D(uMan, q).rgb; }
    vec3 luzFuego(vec3 p, vec3 n){ if (abs(p.y - 21.5) > 9.0) return vec3(0.0); vec3 s = vec3(0.0); float ale = 1.0 - smoothstep(1.4, 5.5, abs(p.y - 21.6)); if (p.z > -0.1) ale *= mix(0.38, 1.0, smoothstep(18.7, 19.9, p.y)); float hx[3]; hx[0] = ${f1(HX[0])}; hx[1] = ${f1(HX[1])}; hx[2] = ${f1(HX[2])}; float fu[3]; fu[0] = uF.x; fu[1] = uF.y; fu[2] = uF.z;
      for (int i = 0; i < 3; i++) { vec3 a = vec3(hx[i], 21.4, 0.75) - p, b = vec3(hx[i] + 0.4, 20.6, -2.1) - p; float da = dot(a, a), db = dot(b, b); s += fu[i] * (vec3(1.0, 0.36, 0.075) * 4.6 * max(dot(n, a) / sqrt(da) + 0.25, 0.0) / (0.7 + da * (0.8 + 0.12 * da)) + (p.z < 0.12 ? vec3(1.0, 0.30, 0.05) * 6.0 * max(dot(n, b) / sqrt(db) + 0.15, 0.0) / (0.9 + db) : vec3(0.0))); } return s * ale; }`;
  const VW = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        w4 = instanceMatrix * w4;
      #endif
      vW = (modelMatrix * w4).xyz; }`); };
  // material normal + hollín + luz del fuego (o.quema: ya viene quemado; o.brasa: ascuas)
  const ahuma = (m, o = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uMan: U.uMan, uF: U.uF, uFg: U.uFg, uT: U.uT }); VW(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN + '\nfloat gHol;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 mm = mancha(vW); gHol = ${o.quema ? '1.0' : 'clamp(mm.r * 1.12, 0.0, 1.0)'}; float v = nB(vW.xy * vec2(3.1, 0.9) + 3.0); ${o.quema ? 'diffuseColor.rgb *= 0.6 + 0.8 * nB(vW.xy * 7.0 + vW.z * 5.0);' : `diffuseColor.rgb *= 0.90 + 0.13 * v - 0.16 * mm.b; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.047, 0.042), 0.62 * mm.g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013, 0.012, 0.0115) * (0.7 + 0.9 * nB(vW.xy * 21.0)), gHol);`} }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.88, gHol);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - gHol;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 nW = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += luzFuego(vW, nW) * (diffuseColor.rgb * 0.8 + 0.012);
            ${o.brasa ? `float br = smoothstep(${f1(1 - o.brasa)}, 1.0, (0.55 * fB(vW.xz * 13.0 + vW.y * 9.0) + 0.6 * fB(vW.xz * 2.1 + 4.0)) * 1.42) * (0.65 + 0.35 * sin(uT * 3.0 + vW.x * 9.0 + vW.z * 7.0)); totalEmissiveRadiance += vec3(2.2, 0.42, 0.04) * br * br * (0.4 + 0.6 * uFg);` : ''} }`);
      if (o.quema) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', 'iblIrradiance += getIBLIrradiance(geometryNormal);');       // lo quemado no refleja: sin la consulta cara del entorno
      if (o.sinCielo) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `irradiance *= ${f1(o.sinCielo)}; iblIrradiance *= ${f1(o.sinCielo)}; radiance *= ${f1(o.sinCielo)};\n#include <lights_fragment_end>`);
    }; m.customProgramCacheKey = () => 'torre' + JSON.stringify(o); return m; };
  const M = {
    alu: ahuma(new THREE.MeshStandardMaterial({ color: 0xc3c9cb, metalness: 0.35, roughness: 0.42 })), junta: ahuma(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.85 })),
    quemado: ahuma(new THREE.MeshStandardMaterial({ color: 0x2c2825, metalness: 0.25, roughness: 0.75, side: THREE.DoubleSide }), { quema: 1, sinCielo: 0.55 }),
    negro: ahuma(new THREE.MeshStandardMaterial({ color: 0x141110, roughness: 0.95, side: THREE.DoubleSide }), { quema: 1, sinCielo: 0.12 }), ascua: ahuma(new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.95, side: THREE.DoubleSide }), { quema: 1, sinCielo: 0.12, brasa: 0.42 }),
    lama: ahuma(new THREE.MeshStandardMaterial({ color: 0x9a9894, metalness: 0.1, roughness: 0.55, side: THREE.DoubleSide }), { sinCielo: 0.8 }),
  };

  // ================================================================ EL VIDRIO
  const mV = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  mV.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aQ; attribute vec2 aL; flat varying vec4 vQ; varying vec2 vL; varying vec3 vW, vN0;').replace('#include <project_vertex>', '#include <project_vertex>\nvQ = aQ; vL = aL; vW = transformed; vN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN + `
      uniform sampler2D uHdr, uEnf, uMue; uniform vec3 uSol, uDir, uCes, uCam; flat varying vec4 vQ; varying vec2 vL; varying vec3 vN0;
      vec3 cielo(vec3 d){ float c = ${f1(Math.cos(-ROT))}, s = ${f1(Math.sin(-ROT))}; vec3 q = vec3(d.x * c + d.z * s, d.y, -d.x * s + d.z * c); return min(texture2D(uHdr, vec2(atan(q.z, q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5)).rgb, vec3(2.4)) * 0.62; }
      float caja(vec3 o, vec3 d, vec3 a, vec3 b, out vec3 n){ vec3 i = 1.0 / d, p = (a - o) * i, q = (b - o) * i, mi = min(p, q), ma = max(p, q); float t0 = max(max(mi.x, mi.y), mi.z), t1 = min(min(ma.x, ma.y), ma.z); n = -sign(d) * step(vec3(t0), mi); return t1 > max(t0, 0.0) ? t0 : 1e5; }
      float tubo(vec3 o, vec3 d, vec3 a, vec3 b, float r, out float k){ vec3 u = b - a, w = o - a; float A = dot(d, u), B = dot(u, u), C = dot(d, w), D = dot(u, w), den = B - A * A; k = clamp((D - A * C) / max(den, 1e-4), 0.0, 1.0); vec3 p = a + u * k; float t = max(dot(p - o, d), 0.0); return length(o + d * t - p) < r ? t : 1e5; }
      // lo que se refleja: calle, casas de enfrente, camiones, escala, cesta, él y el cielo
      vec3 refleja(vec3 P, vec3 r){ vec3 A = vec3(0.30, 0.37, 0.47), c; float tw = (24.0 - P.z) / max(r.z, 1e-3), tg = r.y < -1e-3 ? -P.y / r.y : 1e6, t = min(tw, tg); vec3 q = P + r * t;
        if (tg < tw) { float z = q.z; bool ac = z < 4.0 || z > 20.0; vec3 al = ac ? vec3(0.40, 0.375, 0.34) * (0.86 + 0.14 * step(0.03, fract(q.x / 0.6)) * step(0.03, fract(z / 0.6))) : vec3(0.105, 0.106, 0.11) * (0.8 + 0.4 * nB(q.xz * vec2(0.4, 1.4)));
          if (!ac) { float ra = step(abs(fract(q.x / 6.0) - 0.5), 0.25); al = mix(al, vec3(0.7), max(ra * (step(abs(z - 8.0), 0.07) + step(abs(z - 16.0), 0.07)), step(abs(abs(z - 12.0) - 0.12), 0.05))); }
          float so = smoothstep(11.0, 12.2, z + 2.5 * sin(q.x * 0.21)); c = al * (A + uSol * 0.742 * 0.318 * (1.0 - so)); c = mix(c, vec3(0.45, 0.55, 0.68), clamp((t - 70.0) / 500.0, 0.0, 0.6)); }
        else { vec4 e = q.y < 28.0 ? texture2D(uEnf, vec2(q.x / 128.0, q.y / 28.0)) : vec4(0.0); c = mix(cielo(r), e.rgb / max(e.a, 0.01) * A * 1.15, e.a); if (q.y < 9.0) { float cp = fB(vec2(q.x * 0.55, q.y * 0.6)); float ar = smoothstep(0.42, 0.55, cp - abs(q.y - 5.0) * 0.06) * step(0.4, fract(q.x / 9.0 + 0.2)); c = mix(c, vec3(0.05, 0.085, 0.03), ar); } }
        vec3 n; float k, h;
        h = caja(P, r, vec3(${f1(BOMBA.x0)}, 0.5, ${f1(BOMBA.z - 1.25)}), vec3(${f1(BOMBA.x1)}, ${f1(BOMBA.alto)}, ${f1(BOMBA.z + 1.25)}), n); if (h < t) { t = h; vec3 p = P + r * h; c = (n.y > 0.5 ? vec3(0.5) : p.y < 1.0 ? vec3(0.6, 0.58, 0.08) : fract(p.x / 1.5) < 0.86 && p.x < 20.5 && p.y > 1.15 && p.y < 2.6 ? vec3(0.42, 0.43, 0.45) : vec3(0.42, 0.018, 0.012)) * (A + uSol * 0.318 * max(dot(n, uDir), 0.0)); }
        h = caja(P, r, vec3(${f1(ESCALA.x0)}, 0.5, ${f1(ESCALA.z - 1.25)}), vec3(${f1(ESCALA.x1)}, 1.9, ${f1(ESCALA.z + 1.25)}), n); if (h < t) { t = h; c = vec3(0.42, 0.018, 0.012) * (A + uSol * 0.318 * max(dot(n, uDir), 0.0)); }
        h = tubo(P, r, vec3(${f1(ESCALA.x + 0.5)}, ${f1(ESCALA.base + 0.4)}, ${f1(ESCALA.z)}), vec3(${f1(PUNTA.x)}, ${f1(PUNTA.y)}, ${f1(PUNTA.z)}) + uCes, 0.40, k); if (h < t) { float ce = abs(fract(k * 42.0) - 0.5) * 2.0; vec3 e = vec3(0.62, 0.64, 0.65) * (A * 0.8 + uSol * 0.07); c = mix(c, e, ce > 0.3 ? 0.82 : 0.25); t = h; }
        vec3 C = vec3(${f1(CESTA.x)}, ${f1(CESTA.y)}, ${f1(CESTA.z)}) + uCes; h = caja(P, r, C + vec3(-0.65, -0.12, -1.15), C + vec3(0.65, 1.1, 1.15), n); if (h < t) { vec3 p = P + r * h - C; bool ma = p.y < 0.35 || p.y > 1.02 || fract(p.x * 2.6 + p.z * 2.2) < 0.13; if (ma) { c = (p.y < 0.35 ? vec3(0.46, 0.02, 0.014) : vec3(0.6)) * (A + uSol * 0.318 * max(dot(n, uDir), 0.0)); t = h; } }
        h = tubo(P, r, vec3(${f1(HEROE.x)}, ${f1(CESTA.y + 0.25)}, ${f1(HEROE.z)}) + uCes, vec3(${f1(HEROE.x)}, ${f1(CESTA.y + 1.62)}, ${f1(HEROE.z)}) + uCes, 0.24, k); if (h < t) c = (k > 0.9 ? vec3(0.75, 0.5, 0.02) : vec3(0.34, 0.24, 0.11)) * (A + uSol * 0.09);
        // las llamas que salen por las roturas también se ven en los paños vecinos
        float hx[3]; hx[0] = ${f1(HX[0])}; hx[1] = ${f1(HX[1])}; hx[2] = ${f1(HX[2])}; float fu[3]; fu[0] = uF.x; fu[1] = uF.y; fu[2] = uF.z; if (P.y > 17.0 && P.y < 31.0) for (int i = 0; i < 3; i++) { vec3 e = vec3(1.25, 1.5 + 1.1 * fu[i], 0.65), o = (P - vec3(hx[i], 21.6 + fu[i], 0.75)) / e, d = r / e; float b = -dot(o, d) / dot(d, d); if (b > 0.0) { vec3 p = o + d * b; float g = 1.0 - length(p); if (g < -0.4) continue; vec3 w = P + r * b; g += 0.9 * (fB(vec2(w.x * 2.2 + w.z, w.y * 1.4 - uT * 3.2)) - 0.5); c = mix(c, vec3(2.3, 0.80, 0.13) * (0.5 + g), smoothstep(0.08, 0.42, g) * 0.9); } }
        return c; }
      // la oficina detrás del vidrio. Devuelve luz que sale (sin teñir); al = lo que tapa cerca del vidrio (persiana o estor), que se ilumina como superficie de verdad
      vec4 persiana(vec3 P, vec3 d, float pl){ float z = 0.13, dz = max(-d.z, 0.02); vec3 q = P + d * (z / dz); float mo = floor((q.x - ${f1(O.x0)}) / 1.5), fx = fract((q.x - ${f1(O.x0)}) / 1.5), r = hB(vec2(mo, pl * 7.0 + 3.0)), ro = floor(mo / 3.0), r2 = hB(vec2(ro, pl * 3.0 + 11.0)), yF = ${f1(O.bajo)} + 3.5 * (pl - 1.0);
        float L = r2 < 0.22 ? 0.0 : r2 < 0.6 ? 0.35 + 1.2 * floor(r * 4.0) / 4.0 : r < 0.25 ? 2.45 : r < 0.6 ? 0.9 : 0.12; if (r > 0.93) L += (fx - 0.5) * 0.35; float yb = yF + ${f1(DINTEL)} - L; if (L < 0.05 || q.y < yb || q.y > yF + 3.4 || abs(fx - 0.5) > 0.465) return vec4(0.0);
        bool es = hA(pl * 5.0 + 2.0) < 0.36; vec3 c = es ? vec3(0.52, 0.50, 0.45) : vec3(0.74, 0.74, 0.70); float a = 1.0;
        if (es) { c *= 0.94 + 0.08 * sin(q.x * 40.0); if (q.y < yb + 0.035) c *= 0.55; } else { float u = fract(q.y / 0.05), w = fwidth(P.y) / 0.05, f = clamp(1.15 - w * 2.4, 0.0, 1.0); c *= mix(0.86, 0.66 + 0.5 * u, f); a = mix(0.9, smoothstep(0.02, 0.1, u) , f); if (abs(abs(fx - 0.5) - 0.3) < 0.008) c *= 0.75; if (q.y < yb + 0.03) { c = vec3(0.7); a = 1.0; } }
        return vec4(c, a); }
      vec3 oficina(vec3 P, vec3 d, float pl, float qm){ float yF = ${f1(O.bajo)} + 3.5 * (pl - 1.0), W = 1.5 * (2.0 + floor(hA(pl * 3.0 + 1.0) * 3.0)), of = 1.5 * floor(hA(pl + 40.0) * 3.0), al = 3.12, D = 4.6 + 2.0 * hA(pl + 9.0); if (pl < 0.5) { yF = 0.15; W = 9.0; of = 2.0; al = 4.3; D = 8.0; }
        float ix = floor((P.x + of) / W), x0 = ix * W - of, id = hB(vec2(ix + 3.0, pl)), dz = min(d.z, -0.01); vec3 di = vec3(abs(d.x) < 1e-4 ? 1e-4 : d.x, abs(d.y) < 1e-4 ? 1e-4 : d.y, dz);
        float tx = ((di.x > 0.0 ? x0 + W : x0) - P.x) / di.x, ty = ((di.y > 0.0 ? yF + al : yF) - P.y) / di.y, tz = (-D - P.z) / di.z, t = min(tx, min(ty, tz)); vec3 h = P + di * t; float pr = -h.z;
        float luz = step(0.42, id), amb = 0.17 * exp(-pr * 0.45) + 0.035 + 0.075 * luz; vec3 c, wc = id < 0.25 ? vec3(0.62, 0.60, 0.55) : id < 0.5 ? vec3(0.50, 0.56, 0.60) : id < 0.75 ? vec3(0.66, 0.62, 0.54) : vec3(0.56, 0.44, 0.34);
        if (t == ty && di.y > 0.0) { vec2 g = h.xz / 0.6; float li = step(0.94, fract(g.x)) + step(0.94, fract(g.y)); c = vec3(0.72) * amb * 1.15 * (1.0 - 0.3 * min(li, 1.0)); vec2 p = vec2(fract(h.x / 2.4), fract((h.z + 0.6) / 1.8)); if (p.x > 0.3 && p.x < 0.8 && p.y > 0.4 && p.y < 0.75) c = mix(vec3(0.5) * amb, vec3(1.15, 1.17, 1.12), luz); }
        else if (t == ty) { c = (id < 0.6 ? vec3(0.17, 0.19, 0.22) : vec3(0.33, 0.25, 0.17)) * amb * (0.85 + 0.3 * nB(h.xz * 6.0)); vec3 so = h + uDir * (pr / max(uDir.z, 0.1)); float su = step(yF + 0.9, so.y) * step(so.y, yF + 3.25) * step(0.06, abs(fract((so.x - ${f1(O.x0)}) / 1.5 + 0.5) - 0.5)); c += (id < 0.6 ? vec3(0.17, 0.19, 0.22) : vec3(0.33, 0.25, 0.17)) * uSol * 0.18 * su; }
        else if (t == tx) { c = wc * amb * (0.8 + 0.2 * smoothstep(0.0, 0.3, h.y - yF)); if (fract(-h.z / 2.3) > 0.55 && h.y - yF > 1.1 && h.y - yF < 1.9) c *= 0.45; }
        else { if (pl < 0.5) amb *= 0.7; c = wc * amb * 0.9; float u = fract(h.x / 3.0 + id); if (u > 0.62 && u < 0.92 && h.y - yF < 2.15) c = (id > 0.4 ? vec3(0.30, 0.19, 0.11) : vec3(0.42)) * amb; else if (h.y - yF > 2.3) c *= 1.15; }
        if (pl > 0.5) { vec3 q = P + di * ((-2.9 - P.z) / di.z); float ta = (-2.9 - P.z) / di.z, v = (q.y - yF) / 1.5; if (ta < t && v > 0.0 && v < 1.0) { float ce = floor(hB(vec2(floor(q.x / 3.0), pl + 5.0)) * 4.0); vec4 m = texture2D(uMue, vec2((ce + clamp(fract(q.x / 3.0), 0.01, 0.99)) / 4.0, 0.5 + 0.5 * clamp(v, 0.01, 0.99))); c = mix(c, m.rgb / max(m.a, 0.02) * (amb * 0.8), m.a); }
          float zm = -0.62 - 0.3 * id; q = P + di * ((zm - P.z) / di.z); ta = (zm - P.z) / di.z; v = (q.y - yF) / 1.5; if (ta < t && v > 0.0 && v < 1.0) { float ce = floor(hB(vec2(floor((q.x + 1.0) / 3.0), pl * 2.0 + 1.0)) * 4.0); vec4 m = texture2D(uMue, vec2((ce + clamp(fract((q.x + 1.0) / 3.0), 0.01, 0.99)) / 4.0, 0.5 * clamp(v, 0.01, 0.99))); vec3 so = q + uDir * (-zm / max(uDir.z, 0.1)); float su = step(so.y, yF + 3.25) * step(0.07, abs(fract((so.x - ${f1(O.x0)}) / 1.5 + 0.5) - 0.5)); c = mix(c, m.rgb / max(m.a, 0.02) * (0.13 + uSol * 0.10 * su), m.a); } }
        return c; }
      vec3 ardiendo(vec3 P, vec3 d){ vec3 s = vec3(0.0); for (int i = 0; i < 2; i++) { vec3 q = P + d * ((i == 0 ? 1.1 : 2.8) / max(-d.z, 0.12)); vec2 u = vec2(q.x * 1.5 + 0.5 * nB(vec2(q.x * 2.2, q.y * 2.0 - uT * 2.6)), q.y * 0.8 - uT * 1.8 + float(i) * 7.0); float f = fB(u) + 0.3 * fB(u * 2.7), h = clamp((q.y - 19.2) / 2.9, 0.0, 1.0), k = smoothstep(0.52 + 0.45 * h, 0.95 + 0.2 * h, f + 0.16 * uFg); s += mix(vec3(0.055, 0.011, 0.003) * (1.0 - h), vec3(1.9, 0.52, 0.07), k * k) * (0.1 + 0.9 * uFg) * (i == 0 ? 0.8 : 0.6); } return s; }
      vec3 gN, gEm; float gFil;`)
    .replace('#include <color_fragment>', `
      { float tp = floor(vQ.y + 0.5), pl = vQ.w, sd = vQ.x; vec3 d = normalize(vW - uCam), mm = mancha(vW), n = normalize(vN0); if (pl < 3.2) mm.r = 0.0;
        // cada paño, un pelín torcido y abombado (cámara de aire): el reflejo se rompe de uno a otro
        vec2 to = (vec2(hA(sd * 91.0), hA(sd * 57.0 + 3.0)) - 0.5) * 0.026, ab = (vL - 0.5) * vec2(0.020, 0.014) * (hA(sd * 23.0) - 0.35) * 1.6; n = normalize(n + vec3(to + ab + 0.0004 * vec2(sin(vW.y * 9.0 + sd * 40.0), sin(vW.y * 14.0 + sd * 9.0)), 0.0)); if (tp == 1.0) n = normalize(vN0 + vec3(to * 1.4 + ab * 0.6, 0.0));
        gN = n; vec3 r = reflect(d, n); r.z = max(r.z, 0.002); float co = max(-dot(d, n), 0.0), F = 0.17 + 0.83 * pow(1.0 - co, 5.0); if (tp == 1.0) F = 0.10 + 0.85 * pow(1.0 - co, 5.0); if (tp == 5.0) F = 0.0;
        float ho = clamp(mm.r * 1.08, 0.0, 1.0); if (tp == 4.0) ho = clamp(ho + 0.2, 0.0, 1.0); F *= 1.0 - 0.93 * smoothstep(0.1, 0.8, ho); vec3 T = tp == 5.0 ? vec3(1.0) : vec3(0.33, 0.52, 0.53), in_ = vec3(0.0), df = vec3(0.0);
        if (tp == 1.0) { df = vec3(0.050, 0.105, 0.135) * (0.93 + 0.14 * hA(sd * 13.0)); }
        else { vec4 pe = tp == 0.0 || tp == 4.0 || tp == 5.0 ? persiana(vW, d, pl) : vec4(0.0); in_ = tp == 2.0 ? ardiendo(vW, d) : oficina(vW, d, pl, 0.0) * (1.0 - pe.a); if (tp == 4.0) in_ *= 0.35; df = pe.rgb * pe.a * T * 0.86; in_ *= T; }
        float pv = (0.007 + 0.035 * mm.b * mm.b + 0.05 * smoothstep(0.1, 0.0, vL.y) * nB(vW.xy * 9.0)); df += pv * vec3(0.9, 0.86, 0.78); df = mix(df, vec3(0.10, 0.085, 0.072), 0.55 * mm.g); F *= 1.0 - 0.45 * mm.g;
        float tz = 0.72 + 0.5 * nB(vW.xy * vec2(6.0, 2.0)) ; df = mix(df, vec3(0.020, 0.0175, 0.016) * tz, ho); in_ *= 1.0 - (tp == 2.0 ? 0.55 : 0.96) * ho; diffuseColor.rgb = df * (1.0 - F); gEm = in_ * (1.0 - F) + refleja(vW, r) * F * vec3(0.76, 0.98, 1.06); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEm + luzFuego(vW, gN) * (diffuseColor.rgb * 0.8 + 0.008);')
    .replace('#include <lights_fragment_maps>', 'iblIrradiance += getIBLIrradiance(geometryNormal);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.0); material.specularF90 = 0.0;'); };
  mV.customProgramCacheKey = () => 'torre_vidrio'; mV.shadowSide = THREE.DoubleSide;

  const gP = [], gNo = [], gL = [], gQ = [], gI = []; let sem = 0;
  // un paño de vidrio: cuatro esquinas (abajo izq., abajo der., arriba der., arriba izq.), tipo y planta. 0 ventana · 1 forjado · 2 piso quemado · 3 vestíbulo · 4 ahumada · 5 hueco abierto sin vidrio
  const pano = (E4, tipo, pl, mod) => { const b = gP.length / 3, u = V3(...E4[1]).sub(V3(...E4[0])), w = V3(...E4[3]).sub(V3(...E4[0])), n = u.cross(w).normalize(), s = h2(mod + 0.5, pl * 5 + tipo + (++sem % 7)); E4.forEach((p, i) => { gP.push(...p); gNo.push(n.x, n.y, n.z); gL.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i]); gQ.push(s, tipo, mod, pl); }); gI.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const plano = (x0, x1, y0, y1, z, t, p, m) => pano([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], t, p, m);
  const ABAT = [[2, 8], [3, 12], [4, 14], [4, 5], [6, 15], [7, 6], [2, 15]], hojas = [];      // [planta, módulo] de las ventanas entreabiertas (la mitad de arriba, proyectante)
  const yPart = 1.02;                                                                                                  // travesaño que parte las ventanas practicables
  for (let p = 1; p <= O.n; p++) for (let m = 0; m < NM; m++) { const x0 = xM(m), x1 = xM(m + 1), y = yPlanta(p), xc = (x0 + x1) / 2;
    plano(x0, x1, y - (p === 1 ? 0.4 : 3.5 - DINTEL), y + ANTE, -0.03, 1, p, m);
    if (roto(xc, p)) continue;
    const t = p === PISO && xc > -5 ? 2 : p === PISO + 1 && xc > -3.5 && xc < 11.5 ? 4 : 0;
    if (t === 0 && ABAT.some(a => a[0] === p && a[1] === m)) { const yb = y + ANTE + yPart; plano(x0, x1, y + ANTE, yb, -0.03, 0, p, m); plano(x0, x1, yb, y + DINTEL, -0.05, 5, p, m); hojas.push({ x0: x0 + 0.05, x1: x1 - 0.05, y0: yb + 0.03, y1: y + DINTEL - 0.04, a: 0.10 + 0.08 * h2(p, m), p, m }); } else plano(x0, x1, y + ANTE, y + DINTEL, -0.03, t, p, m); }
  plano(O.x0, O.x1, yPlanta(13) - 0.2, TECHO + 1.1, -0.03, 1, 13, 0);
  for (const h of hojas) { const L = h.y1 - h.y0, dz = Math.sin(h.a) * L, dy = Math.cos(h.a) * L; pano([[h.x0, h.y1 - dy, 0.03 + dz], [h.x1, h.y1 - dy, 0.03 + dz], [h.x1, h.y1, 0.03], [h.x0, h.y1, 0.03]], 0, h.p, h.m); }
  for (let m = 0; m < NM; m++) { const x0 = xM(m), x1 = xM(m + 1); if (Math.abs((x0 + x1) / 2 - PUERTA.x) < 1.5) { plano(x0, x1, 2.55, 4.55, -0.03, 3, 0, m); continue; } plano(x0, x1, 0.7, 4.55, -0.03, 3, 0, m); }
  plano(xM(15), xM(17), 0.15, 2.55, -1.75, 3, 0, 40);
  const gV = new THREE.BufferGeometry(); gV.setAttribute('position', new THREE.Float32BufferAttribute(gP, 3)); gV.setAttribute('normal', new THREE.Float32BufferAttribute(gNo, 3)); gV.setAttribute('aL', new THREE.Float32BufferAttribute(gL, 2)); gV.setAttribute('aQ', new THREE.Float32BufferAttribute(gQ, 4)); gV.setIndex(gI);
  const vidrio = malla(gV, mV, { orden: 0.6 });                      // detrás de todo lo opaco: lo que tapan la cesta, él y los perfiles no se calcula vidrio.name = 'torre_vidrio';

  // ================================================================ PERFILES: montantes y travesaños de 6 × 14 cm con tapeta y juntas
  const perfil = (W, z0, z1, L) => { const a = W / 2, b = a * 0.72, c = 0.007, s = new THREE.Shape(); [[-a, z0], [-a, z1 - 0.034], [-b, z1 - 0.034], [-b, z1 - 0.026], [-a, z1 - 0.026], [-a, z1 - c], [-a + c, z1], [a - c, z1], [a, z1 - c], [a, z1 - 0.026], [b, z1 - 0.026], [b, z1 - 0.034], [a, z1 - 0.034], [a, z0]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, steps: 1 }); return g; };
  const vert = L => perfil(0.06, -0.03, 0.11, L).rotateX(-Math.PI / 2).scale(1, 1, -1), inst = (g, m, L, o) => { const q = new THREE.InstancedMesh(g, m, L.length); L.forEach((a, i) => q.setMatrixAt(i, a)); q.castShadow = o?.sombra ?? true; q.receiveShadow = true; q.frustumCulled = false; G.add(q); return q; };
  const inv = g => { if (g.index) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } } else { for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize, A = a.array; for (let k = 0; k < A.length; k += 3 * s) for (let j = 0; j < s; j++) { const t = A[k + j]; A[k + j] = A[k + s + j]; A[k + s + j] = t; } } } g.computeVertexNormals(); return g; };
  const pos = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(...s));
  const gMon = inv(vert(3.488)), Mo = [], Tr = [];
  for (let p = 1; p <= O.n; p++) for (let m = 0; m <= NM; m++) { const x = xM(m), y = yPlanta(p) - 0.2; if (p === PISO && HUECOS.some(h => Math.abs(x - (h.x0 + h.x1) / 2) < 0.1)) { Mo.push(pos(x, y, 0, 0, 0, 0, [1, 1.05 / 3.488, 1])); continue; } Mo.push(pos(x + 0.0015 * (h2(m, p) - 0.5), y, 0, 0, 0, 0)); }
  for (let m = 0; m <= NM; m++) { if (m === 16) { Mo.push(pos(xM(m), 2.55, 0, 0, 0, 0, [1, 2.05 / 3.488, 1])); continue; } Mo.push(pos(xM(m), 0.7, 0, 0, 0, 0, [1, 3.9 / 3.488, 1.0])); }
  inst(gMon, M.alu, Mo);
  const gTr = perfil(0.06, -0.03, 0.075, MOD - 0.064).rotateY(Math.PI / 2).toNonIndexed(); { // el perfil del montante, tumbado a lo largo de X (centro en y = 0, cara en +Z)
    const g = perfil(0.06, -0.03, 0.075, MOD - 0.064), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, z + 0.032, x, y); } g.computeVertexNormals(); gTr.copy(g); }
  for (let m = 0; m < NM; m++) { const x = xM(m); for (let p = 1; p <= O.n; p++) { const y = yPlanta(p); if (p > 1) Tr.push(pos(x, y - 0.2, 0)); Tr.push(pos(x, y + ANTE, 0)); if (!roto(x + 0.7, p) && ABAT.some(a => a[0] === p && a[1] === m)) Tr.push(pos(x, y + ANTE + yPart, 0)); } Tr.push(pos(x, TECHO - 0.2, 0)); if (m < 15 || m > 16) Tr.push(pos(x, 0.73, 0)); Tr.push(pos(x, 4.55, 0)); if (m > 14 && m < 17) Tr.push(pos(x, 2.55, 0)); }
  inst(gTr, M.alu, Tr);
  // marcos de las hojas entreabiertas y su compás
  { const L = []; for (const h of hojas) { const H = h.y1 - h.y0, W = h.x1 - h.x0, c = pos(0, h.y1, 0.03, -h.a), b = (x, y, z, a, e, f) => { const g = new THREE.BoxGeometry(a, e, f); g.translate(x, y, z); g.applyMatrix4(c); L.push(g); }; b((h.x0 + h.x1) / 2, -0.02, 0, W + 0.04, 0.05, 0.045); b((h.x0 + h.x1) / 2, -H + 0.02, 0, W + 0.04, 0.05, 0.045); b(h.x0, -H / 2, 0, 0.045, H, 0.045); b(h.x1, -H / 2, 0, 0.045, H, 0.045); for (const x of [h.x0 + 0.02, h.x1 - 0.02]) { const g = new THREE.BoxGeometry(0.015, 0.02, Math.sin(h.a) * H * 0.6 + 0.02); g.translate(x, h.y1 - 0.6 * H, 0.03 + Math.sin(h.a) * H * 0.3); L.push(g); } } malla(mergeGeometries(L), M.alu); }
  // juntas negras: entre tramos de montante, y burletes a los lados
  { const q = [], b = (x, y, z, a, e, f) => { const g = new THREE.BoxGeometry(a, e, f); g.translate(x, y, z); q.push(g); }; for (let p = 1; p <= O.n; p++) for (let m = 0; m <= NM; m++) b(xM(m), yPlanta(p) - 0.206, 0.035, 0.05, 0.014, 0.13); malla(mergeGeometries(q), M.junta, { sombra: false }); }

  // ================================================================ EL PISO QUE ARDE
  const caja = (a, b, c, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(a, b, c).applyMatrix4(pos(x, y, z, rx, ry, rz)), Yt = yPlanta(PISO + 1) - 0.32;
  // montantes centrales doblados por el calor
  const tuerce = (x0, y0, H, f, W = 0.06, D = 0.13, n = 14) => { const g = new THREE.BoxGeometry(W, H, D, 1, n, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = a.getY(i) / H + 0.5, [dx, dz, gi] = f(k), c = Math.cos(gi), s = Math.sin(gi), x = a.getX(i), z = a.getZ(i); a.setXYZ(i, x0 + dx + x * c + z * s, y0 + k * H, 0.035 + dz - x * s + z * c); } g.computeVertexNormals(); return g; };
  const Qm = [], Ho = 2.45;
  Qm.push(tuerce(HX[0], 19.88, Ho, k => [0.16 * Math.sin(k * Math.PI) + 0.03 * Math.sin(k * 9), 0.12 * Math.sin(k * Math.PI) ** 2, 0.5 * Math.sin(k * 3)]));
  Qm.push(tuerce(HX[1], 19.88, 0.95, k => [0.03 * k, 0.03 * k + 0.24 * k ** 3, 0.7 * k])); { const g = tuerce(HX[1] + 0.02, 21.72, 0.6, k => [-0.22 * (1 - k) ** 2, 0.16 * (1 - k) ** 2, 0.6 * (1 - k)]); Qm.push(g); }      // el del centro, fundido y partido (ahí pega el chorro)
  Qm.push(tuerce(HX[2], 19.88, Ho, k => [-0.10 * Math.sin(k * Math.PI) + 0.04 * k, 0.05 + 0.2 * Math.abs(Math.sin(k * Math.PI)) ** 1.5, -0.4 * Math.sin(k * 3)]));
  for (let k = 0; k < 3; k++) { const h = HUECOS[k]; for (let i = 0; i < 9; i++) { const x = h.x0 + 0.1 + 2.8 * h1(i + k * 20), L = 0.12 + 0.55 * h1(i * 3 + k * 7) ** 2; Qm.push(caja(0.012, L, 0.006, x, h.y1 - L / 2, 0.03 + 0.05 * h1(i + k), 0.1, h1(i) * 3, 0.25 * (h1(i + 5) - 0.5))); } }          // burletes colgando
  malla(mergeGeometries(Qm), M.quemado);
  // el cuarto: suelo, techo, fondo, columnas; techo desmontable caído, bandejas, conductos, mesas y sillas
  const Ne = [], As = [], Z = -5.1; Ne.push(caja(17.2, 0.12, 5.0, 4.2, Yt + 0.25, Z / 2 - 0.08), caja(0.1, 3.42, 5.0, -4.4, yQ + 1.72, Z / 2 - 0.08), caja(0.1, 3.42, 5.0, 12.8, yQ + 1.72, Z / 2 - 0.08)); As.push(new THREE.PlaneGeometry(17.2, 5.0, 90, 26).rotateX(-Math.PI / 2).translate(4.2, yQ + 0.06, Z / 2 - 0.08));
  { const a = As[0].attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + 0.32 * fb(a.getX(i) * 1.7, a.getZ(i) * 1.7) ** 2 * (a.getZ(i) < -0.3 ? 1 : 0)); As[0].computeVertexNormals(); }
  for (const [x, z] of [[1.75, -0.9], [6.25, -0.9], [-3.6, -1.2], [11.3, -1.4]]) Ne.push(new THREE.CylinderGeometry(0.24, 0.24, 3.4, 18).translate(x, yQ + 1.7, z));
  for (let i = 0; i < 36; i++) { const x = -3 + 14 * h1(i + 2), z = -0.25 - 4 * h1(i + 77), L = 0.5 + 1.5 * h1(i + 31); Ne.push(caja(0.022, L, 0.022, x, Yt + 0.2 - L / 2 * 0.95, z, 0.6 * (h1(i + 9) - 0.5), h1(i) * 3, 0.9 * (h1(i + 4) - 0.5))); }         // perfiles en T y varillas
  for (let i = 0; i < 24; i++) { const x = -2.6 + 13 * h1(i + 102), z = -0.5 - 3.4 * h1(i + 177), c = h1(i + 131); Ne.push(caja(0.58, 0.016, 0.58, x, Yt - 0.1 - 0.75 * c * c, z, 0.5 + 0.9 * (h1(i + 9) - 0.2), h1(i) * 2, 1.1 * (h1(i + 14) - 0.5))); }          // placas vencidas
  for (const [z, y0, ca] of [[-1.25, Yt - 0.12, 0.5], [-2.7, Yt - 0.2, 0.25]]) for (let i = 0; i < 48; i++) { const x = -3.4 + i * 0.31, y = y0 - ca * Math.max(0, Math.sin(x * 0.75 + z)) ** 3; Ne.push(caja(0.03, 0.02, 0.3, x, y, z)); for (const s of [-0.15, 0.15]) Ne.push(caja(0.33, 0.06, 0.012, x + 0.15, y + 0.02, z + s, 0, 0, -ca * 1.3 * Math.max(0, Math.sin(x * 0.75 + z)) ** 2 * Math.cos(x * 0.75 + z))); }      // bandejas de cables
  { const c = new THREE.CatmullRomCurve3([V3(-3, Yt - 0.35, -2), V3(1, Yt - 0.42, -2.1), V3(3.2, Yt - 1.05, -1.9), V3(4.6, Yt - 1.5, -1.6)]); Ne.push(new THREE.TubeGeometry(c, 40, 0.2, 14).toNonIndexed()); }
  for (let i = 0; i < 16; i++) { const x = -1.9 + 12 * h1(i + 300), z = -0.3 - 2 * h1(i + 320), L = 0.6 + 1.1 * h1(i + 340), c = new THREE.QuadraticBezierCurve3(V3(x, Yt + 0.1, z), V3(x + 0.1, Yt - L * 1.2, z + 0.1), V3(x + 0.7 * (h1(i + 360) - 0.3), Yt - L * (0.6 + 0.6 * h1(i)), z)); Ne.push(new THREE.TubeGeometry(c, 10, 0.008, 5)); }        // cables
  const mesa = (x, z, ry, cae) => { const m = pos(x, yQ + 0.05, z, 0, ry, 0), p = [caja(1.5, 0.035, 0.75, 0, 0.73 - (cae ? 0.12 : 0), 0, 0, 0, cae ? 0.16 : 0), caja(0.05, 0.72, 0.6, -0.7, 0.36, 0), caja(0.05, cae ? 0.45 : 0.72, 0.6, 0.7, cae ? 0.22 : 0.36, 0), caja(0.4, 0.55, 0.5, 0.42, 0.3, 0.02), caja(0.55, 0.33, 0.03, -0.25, 1.0, 0.1, 0.25, 0.2, 0.12), caja(0.05, 0.16, 0.05, -0.25, 0.8, 0.1)]; p.forEach(g => g.applyMatrix4(m)); As.push(...p); };
  mesa(-1.2, -1.25, 0.1, 0); mesa(0.7, -2.9, -0.3, 1); mesa(3.2, -1.5, 0.2, 1); mesa(5.6, -3.0, 0, 0); mesa(8.0, -1.35, -0.12, 0); mesa(9.8, -2.7, 0.4, 1);
  const silla = (x, z, ry, cai) => { const m = pos(x, yQ + 0.08, z, cai ? 1.25 : 0, ry, 0), p = [caja(0.5, 0.07, 0.48, 0, 0.47, 0), new THREE.CylinderGeometry(0.028, 0.028, 0.4, 8).translate(0, 0.27, 0), caja(0.07, 0.34, 0.03, 0, 0.66, -0.23), caja(0.46, 0.05, 0.03, 0, 1.24, -0.27), caja(0.03, 0.5, 0.03, -0.215, 0.99, -0.26), caja(0.03, 0.5, 0.03, 0.215, 0.99, -0.26), caja(0.42, 0.04, 0.02, 0, 0.98, -0.26), caja(0.3, 0.05, 0.02, -0.04, 1.1, -0.26, 0, 0, 0.2)]; for (let i = 0; i < 5; i++) p.push(caja(0.3, 0.035, 0.04, 0.15 * Math.cos(i * 1.257), 0.06, 0.15 * Math.sin(i * 1.257), 0, -i * 1.257, 0)); for (const s of [-1, 1]) p.push(caja(0.04, 0.03, 0.26, 0.27 * s, 0.7, 0.02), caja(0.03, 0.24, 0.03, 0.27 * s, 0.58, -0.04)); p.forEach(g => g.applyMatrix4(m)); As.push(...p); };
  silla(4.75, -0.95, 2.6, 0); silla(0.25, -1.1, -2.4, 0); silla(9.3, -1.15, 0.5, 1); silla(6.6, -2.1, 1, 0);
  Ne.push(caja(1.0, 1.9, 0.4, -0.6, yQ + 0.95, -4.6), caja(1.2, 1.5, 0.4, 4.2, yQ + 0.75, -4.6, 0, 0, 0.06), caja(0.9, 2.0, 0.45, 9, yQ + 1, -4.6));
  const junta = L => mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
  malla(junta(Ne), M.negro, { sombra: false, orden: 0.3 }); malla(junta(As), M.ascua, { sombra: false, orden: 0.4 });
  // el fondo del cuarto: resplandor con lenguas de fuego detrás de las siluetas (se ve por debajo del colchón de humo)
  const mF = new THREE.ShaderMaterial({ uniforms: { uFg: U.uFg, uT: U.uT }, vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vW; uniform float uFg, uT; ${COMUN.split('\n').filter(l => /float (hA|nB|fB)\(/.test(l)).join('\n')}
      void main(){ float h = (vW.y - 19.0) / 3.3; float wx = vW.x - vW.z * 1.3; vec2 p = vec2(wx * 1.15 + 0.35 * nB(vec2(wx * 2.0, vW.y * 2.0 - uT * 2.4)), vW.y * 0.75 - uT * 1.55); float f = fB(p) + 0.35 * fB(p * 2.3 + 9.0) - 0.17, k = smoothstep(0.30 + 0.42 * h, 0.75 + 0.3 * h, f + 0.17 * uFg); vec3 c = mix(vec3(0.075, 0.013, 0.003) * (0.3 + 1.4 * nB(p * 1.7)), vec3(1.6, 0.42, 0.05), k); c = mix(c, vec3(3.0, 1.5, 0.35), smoothstep(0.62, 1.0, k) * (1.0 - h)); c *= (0.12 + 0.88 * uFg) * smoothstep(1.02, 0.45, h) ; gl_FragColor = vec4(c, 1.0); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`.replace(' #include <tone', '\n#include <tone') });
  malla(mergeGeometries([new THREE.PlaneGeometry(17.2, 3.5).translate(4.2, yQ + 1.7, Z + 0.02), new THREE.PlaneGeometry(4.8, 3.5).rotateY(-Math.PI / 2).translate(12.72, yQ + 1.7, -2.7)]), mF, { sombra: false, orden: 0.5 });

  // dientes de vidrio sujetos al marco: triángulos y esquirlas irregulares, ahumados, con el canto claro
  const Di = [], Ca = [], cinta = (L, a, b, w, z) => { const d = V3(b[0] - a[0], b[1] - a[1], 0), l = d.length() || 1, n = [-d.y / l * w / 2, d.x / l * w / 2], P = [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]]; for (const i of [0, 1, 2, 0, 2, 3]) L.push(P[i][0], P[i][1], z); };
  const diente = P => { const z = -0.028; for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) Di.push(p[0], p[1], z); for (let i = 1; i < P.length; i++) cinta(Ca, P[i - 1], P[i], 0.0035, z + 0.003); };
  HUECOS.forEach((h, k) => { for (let m = 0; m < 2; m++) { const x0 = h.x0 + m * MOD + 0.03, x1 = x0 + MOD - 0.06, s = i => h1(i * 7.7 + k * 41 + m * 97); let x = x0, i = 0;
      while (x < x1 - 0.05) { const a = 0.14 + 0.3 * s(i), b = Math.min(x1, x + a), H = (0.07 + 0.62 * s(i + 20) ** 2.4) * (0.6 + 0.8 * Math.abs((x + a / 2 - x0) / MOD - 0.5)); if (s(i + 40) > 0.16) diente([[x, h.y0 + 0.03], [x + a * (0.05 + 0.5 * s(i + 60)), h.y0 + H], [x + a * (0.45 + 0.4 * s(i + 70)), h.y0 + H * (0.35 + 0.5 * s(i + 80))], [b, h.y0 + 0.03]]); x = b; i++; }
      x = x0; while (x < x1 - 0.05) { const a = 0.16 + 0.42 * s(i), b = Math.min(x1, x + a), H = 0.05 + 0.5 * s(i + 20) ** 2.6; if (s(i + 40) > 0.4) diente([[x, h.y1 - 0.03], [x + a * (0.2 + 0.6 * s(i + 60)), h.y1 - H], [b, h.y1 - 0.03]]); x = b; i++; }
      const lado = m ? x1 : x0, sg = m ? -1 : 1; let y = h.y0; while (y < h.y1 - 0.1) { const a = 0.2 + 0.4 * s(i), b = Math.min(h.y1, y + a), H = 0.05 + 0.42 * s(i + 20) ** 2.2; if (s(i + 40) > 0.25) diente([[lado, y], [lado + sg * H, y + a * (0.2 + 0.6 * s(i + 60))], [lado + sg * H * 0.4, y + a * 0.85], [lado, b]]); y = b; i++; } } });
  const tri = (L, m, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.computeVertexNormals(); return malla(g, m, o); };
  const mDi = ahuma(new THREE.MeshStandardMaterial({ color: 0x5f7f79, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.66, side: THREE.DoubleSide, depthWrite: false }), { diente: 1 }); mDi.envMapIntensity = 1; tri(Di, mDi, { orden: 1, sombra: false }); tri(Ca, new THREE.MeshStandardMaterial({ color: 0x66756f, roughness: 0.35, side: THREE.DoubleSide }), { sombra: false });
  // cristales rajados: del piso quemado (entre roturas) y de la planta de arriba
  const Ra = []; const raja = (x0, x1, y0, y1, s, den) => { const r = i => h1(i * 3.31 + s * 17.3), ox = mx(x0, x1, 0.2 + 0.6 * r(1)), oy = mx(y0, y1, 0.15 + 0.7 * r(2)), n = den + Math.floor(4 * r(3)), dentro = p => p[0] > x0 + 0.03 && p[0] < x1 - 0.03 && p[1] > y0 + 0.03 && p[1] < y1 - 0.03;
    for (let i = 0; i < n; i++) { let a = 6.283 * (i + 0.7 * r(i + 10)) / n, p = [ox, oy], j = 0; const w = 0.0035 + 0.003 * r(i + 30); while (j < 26) { a += (r(i * 31 + j + 50) - 0.5) * 0.55; const q = [p[0] + Math.cos(a) * 0.13, p[1] + Math.sin(a) * 0.13]; if (!dentro(q)) break; cinta(Ra, p, q, w * Math.max(0.3, 1 - j * 0.09), -0.022); if (r(i * 13 + j + 90) > 0.86) { let b = a + (r(j + i) > 0.5 ? 0.8 : -0.8), u = q; for (let k = 0; k < 6; k++) { b += (r(k + j * 7 + i) - 0.5) * 0.5; const v = [u[0] + Math.cos(b) * 0.11, u[1] + Math.sin(b) * 0.11]; if (!dentro(v)) break; cinta(Ra, u, v, w * 0.4, -0.022); u = v; } } p = q; j++; } } };
  for (const m of [6, 7, 10, 13, 16]) raja(xM(m), xM(m + 1), yQ + ANTE, yQ + DINTEL, m, 8); for (const m of [7, 8, 9, 11, 12, 14, 15]) raja(xM(m), xM(m + 1), yQ + 3.5 + ANTE, yQ + 3.5 + DINTEL, m + 40, m % 2 ? 4 : 7); raja(xM(12), xM(13), yQ - 3.5 + ANTE, yQ - 3.5 + DINTEL, 77, 3);
  tri(Ra, new THREE.MeshStandardMaterial({ color: 0x93aaa6, roughness: 0.4, side: THREE.DoubleSide }), { sombra: false });
  // lamas de persiana descolgadas de un extremo: se mecen con el aire del fuego
  const gLa = new THREE.BoxGeometry(1.34, 0.002, 0.036).translate(0.67, 0, 0), LAMA = []; HUECOS.forEach((h, k) => { for (let m = 0; m < 2; m++) { if ((k === 2) === (m === 1)) continue; const n = k === 1 ? 9 : 15 + Math.floor(8 * h1(k * 3 + m)); for (let i = 0; i < n; i++) LAMA.push({ x: h.x0 + 0.06 + m * MOD + 0.02 * h1(i), y: h.y1 - 0.06 - 0.052 * i - 0.01 * h1(i + k), z: -0.09 - 0.05 * h1(i * 5), a: -(0.20 + 0.011 * i + 0.11 * k + (h1(i * 3 + k * 9 + m) > 0.88 ? 0.95 : 0.05 * h1(i * 3 + k * 9 + m))), g: 0.9 * (h1(i + 13) - 0.5), f: 6.28 * h1(i + m * 5 + k * 11), l: h1(i * 9 + k) > 0.8 ? 0.55 : 1 }); } });
  const lamas = inst(gLa, M.lama, LAMA.map(() => new THREE.Matrix4())), mT = new THREE.Matrix4();

  // ================================================================ EL BAJO
  const piedra = R.pbr('hormigon', { rough: 0.8 }); piedra.color.setRGB(2.1, 2.0, 1.85); { const L = [], b = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(R.uvMundo(g, 1.6)); }; for (let x = O.x0; x < O.x1 - 0.1; x += MOD) if (x < 8.4 || x > 11.4) { b(x + 0.004, x + MOD - 0.004, 0.0, 0.62, -0.3, 0.07); b(x + 0.004, x + MOD - 0.004, 0.625, 0.7, -0.3, 0.1); } b(8.5, 11.5, -0.1, 0.165, -2, 0.35); b(O.x0 - 0.05, O.x0 + 0.35, 0, 5, -0.4, 0.13); b(O.x1 - 0.35, O.x1 + 0.05, 0, 5, -0.4, 0.13); malla(junta(L), piedra); }
  // marquesina de chapa con canto claro, tirantes y focos; rótulo neutro
  { const L = [], b = (a, h, f, x, y, z, rx = 0) => L.push(caja(a, h, f, x, y, z, rx)); b(4.2, 0.05, 2.0, 10, 3.42, 1.05); b(4.26, 0.2, 0.05, 10, 3.42, 2.07); b(0.05, 0.2, 2.02, 7.88, 3.42, 1.06); b(0.05, 0.2, 2.02, 12.12, 3.42, 1.06); for (const x of [8.5, 11.5]) L.push(new THREE.CylinderGeometry(0.018, 0.018, 1.98, 8).applyMatrix4(pos(x, 4.0, 0.88, Math.atan2(1.6, -1.16) + 0))); malla(junta(L), M.alu);
    const c = lienzo(1024, 128, (g, w, h) => { g.fillStyle = '#23282c'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef0f0'; g.font = '600 74px Montserrat, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '14px'; g.fillText('EDIFICIO DE OFICINAS', w / 2, h / 2 + 4); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const r = malla(new THREE.BoxGeometry(3.2, 0.4, 0.06).translate(10, 4.78, 0.12), [0, 1, 2, 3].map(() => M.junta).concat([new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), M.junta])); r.name = 'rotulo'; }
  // puerta giratoria: tambor de vidrio curvo con cuatro hojas
  { const mg = new THREE.MeshStandardMaterial({ color: 0x9fc0ba, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }), z = -0.45, g = []; for (const a of [Math.PI / 2 - 0.45, -Math.PI / 2 - 0.45]) g.push(new THREE.CylinderGeometry(PUERTA.r, PUERTA.r, 2.25, 14, 1, true, a, 0.9 + 0.0).translate(PUERTA.x, 1.32, z)); for (let i = 0; i < 4; i++) g.push(new THREE.PlaneGeometry(1.12, 2.15).translate(0.58, 0, 0).rotateY(0.5 + i * Math.PI / 2).translate(PUERTA.x, 1.27, z)); malla(junta(g), mg, { orden: 1, sombra: false });
    const f = [new THREE.CylinderGeometry(PUERTA.r + 0.05, PUERTA.r + 0.05, 0.16, 32).translate(PUERTA.x, 2.52, z), new THREE.CylinderGeometry(0.04, 0.04, 2.3, 10).translate(PUERTA.x, 1.3, z)]; for (let i = 0; i < 4; i++) { const a = 0.5 + i * Math.PI / 2, c = Math.cos(a), s = -Math.sin(a); f.push(caja(0.04, 2.25, 0.04, PUERTA.x + 1.14 * c, 1.28, z + 1.14 * s), caja(1.1, 0.07, 0.04, PUERTA.x + 0.57 * c, 0.24, z + 0.57 * s, 0, a), caja(0.03, 0.9, 0.05, PUERTA.x + 0.85 * c, 1.2, z + 0.85 * s, 0, a)); } for (const a of [0.45, -0.45, Math.PI + 0.45, Math.PI - 0.45]) f.push(caja(0.06, 2.3, 0.06, PUERTA.x + PUERTA.r * Math.cos(a), 1.3, z + PUERTA.r * Math.sin(a))); malla(junta(f), M.alu); }

  // cristales rotos (y algún trozo de aluminio, placa y papel) en la acera, debajo de las roturas
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.1, 0, 0.5, 0.5, 0, -0.1, -0.5, 0, -0.3, 0.5, 0, -0.1, 0.15, 0, -0.55], 3)); g.computeVertexNormals(); const L = [], Lg = [], yA = 0.158;
    for (let i = 0; i < 3200; i++) { const h = HUECOS[i % 3], r = h1(i * 1.7), z = 0.25 + 3.3 * h1(i * 2.3 + 5) ** 1.5, x = (h.x0 + h.x1) / 2 + (h1(i + 0.5) + h1(i * 5.1) + r - 1.5) * 2.6, s = 0.014 + 0.07 * h1(i * 3.1) ** 4 + (i % 29 === 0 ? 0.13 * h1(i + 2) : 0); const enM = x > 7.95 && x < 12.1 && z < 2.05; if (enM && i % 2) continue; (i % 7 < 6 ? L : Lg).push(pos(x, (enM ? 3.448 : yA) + 0.004 + 0.25 * s * h1(i + 9), z, 0.7 * (h1(i + 11) - 0.5), 6.28 * h1(i + 12), 0.7 * (h1(i + 13) - 0.5), [s, s, s * (0.5 + h1(i + 14))])); }
    inst(g, new THREE.MeshStandardMaterial({ color: 0xd3e6e0, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.6, side: THREE.DoubleSide }), L, { sombra: false }); inst(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, emissive: 0xf4fbff, emissiveIntensity: 0.9, side: THREE.DoubleSide }), Lg, { sombra: false });
    const B = [], P = []; for (let i = 0; i < 26; i++) { const h = HUECOS[i % 3], x = (h.x0 + h.x1) / 2 + 4 * (h1(i + 60) - 0.5), z = 0.4 + 2.6 * h1(i + 70); if (x > 7.8) continue; if (i % 3 === 0) P.push(caja(0.21, 0.004, 0.297, x, yA + 0.012, z, 0.05, h1(i) * 6, 0.06)); else if (i % 3 === 1 && i % 2) B.push(caja(0.12 + 0.3 * h1(i + 3), 0.014, 0.03, x, yA + 0.02, z, 0, h1(i) * 6, 0.03)); else B.push(caja(0.06 + 0.12 * h1(i + 5), 0.015, 0.05 + 0.12 * h1(i + 6), x, yA + 0.015, z, 0.05, h1(i) * 6, 0)); } malla(junta(B), M.quemado); malla(junta(P), new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.95 })); }

  // el cuerpo de la torre (no se ve): tapa lo de detrás y echa la sombra
  { const L = [caja(O.x1 - O.x0, TECHO - 0.1, O.z1 - O.z0 - 5.4, (O.x0 + O.x1) / 2, TECHO / 2, (O.z0 - 5.4) / 2), caja(O.x1 - O.x0, 1.2, 0.3, (O.x0 + O.x1) / 2, TECHO + 0.5, -0.2), caja(O.x1 - O.x0 - 0.02, 0.2, 5.4, (O.x0 + O.x1) / 2, TECHO, -2.75), caja(0.1, TECHO, 5.4, O.x0 + 0.02, TECHO / 2, -2.75), caja(0.1, TECHO, 5.4, O.x1 - 0.02, TECHO / 2, -2.75)]; malla(junta(L), new THREE.MeshStandardMaterial({ color: 0x6d7478, roughness: 0.7 })); }

  const parp = (r, i) => 1 + 0.13 * Math.sin(r * 9.1 + i * 2.1) + 0.09 * Math.sin(r * 15.7 + i * 4.7) + 0.06 * Math.sin(r * 27.3 + i);
  function set(t, cam) { const r = S.reloj(t), f = S.fuego(t); U.uT.value = r; U.uFg.value = f; U.uF.value.set(f * 0.92 * parp(r, 0), f * 1.05 * parp(r, 1), f * parp(r, 2)); U.uCes.value.set(...S.cesta(t).d); if (cam) U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    LAMA.forEach((l, i) => { const k = 0.02 + 0.05 * f; lamas.setMatrixAt(i, mT.compose(V3(l.x, l.y, l.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(l.g + 0.3 * k * Math.sin(r * 3.3 + l.f), 0.10 * k * 4 * Math.sin(r * 2.1 + l.f), l.a + k * Math.sin(r * 2.7 + l.f * 0.4) + 0.5 * k * Math.sin(r * 5.3 + l.f))), V3(l.l, 1, 1))); }); lamas.instanceMatrix.needsUpdate = true; }
  set(0, null);
  return { G, set, U, mat: M };
}
