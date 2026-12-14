// «IA en el espacio»: EL NÚCLEO DEL RENDER (lo usan main.js y los laboratorios de cada pieza, así lo que se ve en un laboratorio es lo
// que verá el director).
// DOS ESCENAS que comparten ejes y la dirección del Sol:
//   LEJOS: la Tierra, su atmósfera, las estrellas y el Sol, en KILÓMETROS, con el centro de la Tierra en el origen (tierra.js).
//   CERCA (K.scene): las piezas (el armario, el satélite, el termo), en METROS, con el origen en P0: el punto de la órbita donde están.
// En cada subfotograma se pinta LEJOS con una cámara en km que copia a la de CERCA (camL = P0 + cam/1000, misma orientación) y, encima,
// borrando solo la profundidad, CERCA. Luz de CERCA: el Sol (DirectionalLight dura con sombras; se apaga en la sombra de la Tierra y se
// pone naranja cuando el Sol roza la atmósfera) + el reflejo de la Tierra (mapa de entorno sacado de LEJOS desde P0: los metales y el
// oro reflejan la Tierra de verdad y la luz que sube de ella rellena las sombras, como en las fotos de la Estación Espacial).
// Después, como en el motor de 13 kilos: HDR lineal ACUMULADO (desenfoque de movimiento con obturador de 180° a 60 fps, foco moviendo la
// cámara por la apertura, antialias por sub-píxel), florecido de lo que pasa de 1, viñeta, tono Neutral y grano. Rótulos encima, nítidos.
//
//   const K = crearNucleo({ M, F, FIN });     K.arrancar(async build(), direccion(t) → r)
//   r = { rotulos: [], mb, exposicion, negro, dof: { ap, foco } | null, umbral, bloom,
//         P0: Vector3 (km, dónde está el origen de CERCA; lo normal: (0, RT + altura, 0), así en CERCA arriba = +y, norte = −z, este = +x),
//         SOL: Vector3 (unitario, hacia el Sol), Q: Quaternion (giro de la Tierra: K.T.giro(lon, lat, rumbo) pone ese punto debajo),
//         rotTierra (rad, si no hay Q), luces (0–1, ciudades),
//         sombra: { centro: Vector3 (m), radio (m), sesgo (normalBias, m; 0,02 si no se dice) } (caja de la sombra del Sol en CERCA),
//         entorno: false (no rehacer el reflejo de la Tierra: planos sin piezas, solo la Tierra),
//         relleno: intensidad o { k, color, dir } (luz suave desde la cámara para las piezas a contraluz; ver luzRelleno),
//         obt: fracción del obturador (1 = 180°; menos en los alejamientos de vértigo, para que los puntos no se borren),
//         cercaL: plano cercano de la cámara de LEJOS en km (1 si no se dice; menos cuando los vecinos de orbita.js están a menos de 1 km) }
//   K.et(r, q)  rótulo junto a una pieza (q.ancla, en metros) o fijo en pantalla (q.pantalla = [x, y]); como en el motor.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { crearTierra, RT } from './tierra.js';

const { cl, sm } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function crearNucleo({ M = {}, F = [], FIN = 45, nRot = 6 } = {}) {
  const PR = window.PR || 1, W = 1080, H = 1920;
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
  R.prepararRenderer(renderer, { exposicion: 1.0 });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();                          // CERCA (metros)
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 6000); scene.add(cam);
  const LEJOS = new THREE.Scene();                          // la Tierra (km)
  const camL = new THREE.PerspectiveCamera(30, W / H, 1, 2e6);
  const HUD = new THREE.Scene();
  const S = { scene, cam, renderer, V, THREE, U, M, F, FIN, P: {}, LEJOS, camL };
  window.S = S; window.END = FIN;

  // ---------------------------------------------------------------- luz de CERCA
  const SOLC = new THREE.Color(1.0, 0.965, 0.925);         // luz del Sol fuera de la atmósfera (≈ 5.800 K)
  const sol = new THREE.DirectionalLight(SOLC, 4.2);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 2;
  scene.add(sol, sol.target);
  const SOMBRA = { centro: V(0, 0, 0), radio: 6 };
  // relleno: luz suave que llega de detrás de la cámara (arriba a la izquierda), la de las fotos de producto. De noche sobre la Tierra el
  // reflejo del entorno es casi negro y, a contraluz del amanecer, las piezas eran siluetas. r.relleno = intensidad (0: nada; el Sol es
  // 4,2) o { k, color: [r, g, b], dir: [x, y, z] en ejes de la cámara }. Siempre encendida (con 0): si no, cambiar el número de luces
  // recompila todos los materiales.
  const relleno = new THREE.DirectionalLight(0xb8c8ff, 0); scene.add(relleno, relleno.target);
  const _rd = new THREE.Vector3(), _rf = new THREE.Vector3();
  function luzRelleno(rr) {
    const o = typeof rr === 'number' ? { k: rr } : (rr || { k: 0 });
    relleno.intensity = o.k || 0;
    if (o.color) relleno.color.setRGB(o.color[0], o.color[1], o.color[2]); else relleno.color.setRGB(0.74, 0.82, 1.0);
    _rd.set(...(o.dir || [-0.55, 0.5, 1])).normalize().applyQuaternion(cam.quaternion);
    cam.getWorldDirection(_rf);
    relleno.target.position.copy(cam.position).add(_rf); relleno.position.copy(relleno.target.position).addScaledVector(_rd, 10);
  }
  function luzSol(P0, SOL, rc) {
    // ¿el Sol, visto desde P0, está tapado por la Tierra o rozando la atmósfera? hm = altura mínima del rayo hacia el Sol (km)
    const hm = P0.dot(SOL) < 0 ? _a.copy(P0).cross(SOL).length() - RT : 1e9;
    const k = sm(hm, -25, 12);                               // 0 = eclipse (de noche)
    const rojo = 1 - sm(hm, 10, 90);                          // el Sol atraviesa la atmósfera: luz de amanecer
    sol.color.copy(SOLC).lerp(_c.setRGB(1.0, 0.5, 0.22), rojo * 0.85);
    sol.intensity = 4.2 * k * (1 - 0.35 * rojo);
    const ce = rc?.centro || SOMBRA.centro, ra = rc?.radio || SOMBRA.radio;
    sol.shadow.normalBias = rc?.sesgo ?? 0.02;                // piezas pequeñas (el termo: 9 cm) piden menos (≈ 0,0012 × escala)
    sol.target.position.copy(ce); sol.position.copy(ce).addScaledVector(SOL, ra * 3);
    const c = sol.shadow.camera;
    if (c.right !== ra || c.far !== ra * 6) { c.left = -ra; c.right = ra; c.top = ra; c.bottom = -ra; c.near = 0.01; c.far = ra * 6; c.updateProjectionMatrix(); }
    return k;
  }
  const _a = new THREE.Vector3(), _c = new THREE.Color();

  // ---------------------------------------------------------------- reflejo de la Tierra (entorno de CERCA), uno por P0/SOL/giro
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cubo = new THREE.WebGLCubeRenderTarget(192, { type: THREE.HalfFloatType });
  const cubCam = new THREE.CubeCamera(1, 2e6, cubo);
  let envKey = '', envRT = null;
  function entorno(T, P0, SOL, Q, rot) {
    const key = [P0.x, P0.y, P0.z].map(x => Math.round(x / 20)).join(',') + '|' + [SOL.x, SOL.y, SOL.z].map(x => x.toFixed(2)).join(',') + '|' +
      (Q ? [Q.x, Q.y, Q.z, Q.w].map(x => x.toFixed(3)).join(',') : rot.toFixed(2));
    if (key === envKey) return;
    envKey = key;
    T.paraEntorno(true);                                    // sin estrellas ni Sol (la luz del Sol ya es la DirectionalLight)
    cubCam.position.copy(P0); LEJOS.add(cubCam); cubCam.update(renderer, LEJOS); LEJOS.remove(cubCam);
    T.paraEntorno(false);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromCubemap(cubo.texture);
    scene.environment = envRT.texture;
  }

  // ---------------------------------------------------------------- rótulos (los del motor de 13 kilos)
  let FUENTE_OK = false;
  async function cargarFuente() {
    try {
      for (const [fam, f, w] of [['InterK', 'Inter-Bold.otf', 700], ['InterK', 'Inter-Black.otf', 900], ['InterK', 'Inter-SemiBold.otf', 600]]) {
        const ff = new FontFace(fam, `url(../../../engine/fonts/${f})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
      }
      FUENTE_OK = true;
    } catch (e) { console.error('ERROR fuente', e); }
  }
  const ROT = [];
  function rotuloMesh() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 30; m.visible = false; m.frustumCulled = false; HUD.add(m);
    const lg = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
    const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false }));
    ln.renderOrder = 29; ln.visible = false; ln.frustumCulled = false; HUD.add(ln);
    const pt = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, toneMapped: false }));
    pt.renderOrder = 29; pt.visible = false; pt.frustumCulled = false; HUD.add(pt);
    return { m, c, tex, ln, pt, key: '' };
  }
  function rotuloSet(L, o) {
    if (!o || (o.op ?? 1) <= 0.003) { L.m.visible = false; L.ln.visible = false; L.pt.visible = false; return; }
    const key = [o.txt, o.sub, o.punto, o.grande, o.alin, o.color].join('|');
    if (L.key !== key) {
      L.key = key; const g = L.c.getContext('2d'), w = L.c.width, h = L.c.height; g.clearRect(0, 0, w, h);
      const Fn = FUENTE_OK ? 'InterK' : 'Arial', al = o.alin || 'centro', peso = o.grande ? 900 : 700;
      g.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center'; g.textBaseline = 'middle';
      const x0 = al === 'izq' ? 24 : al === 'der' ? w - 24 : w / 2;
      // un contorno oscuro suave (como el de los subtítulos) con su sombra difusa y, encima, la letra con una sombra pegada: se lee
      // también encima de la manta plateada y de los brillos del Sol (en fondo negro no se nota)
      const conSombra = (s, x, y, b1) => {
        const fsz = parseFloat(g.font.split(' ')[1]) || 100;
        g.save(); g.lineJoin = 'round'; g.lineWidth = Math.max(4, 0.12 * fsz); g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.shadowOffsetY = 2; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = b1; g.strokeText(s, x, y); g.restore();
        g.shadowOffsetY = 1; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6; g.fillText(s, x, y);
      };
      g.fillStyle = o.color || '#ffffff';
      const txt = (o.punto ? '• ' : '') + o.txt;
      let fs = o.grande ? 190 : o.sub ? 104 : 112;
      g.font = `${peso} ${fs}px ${Fn}`;
      const ancho = g.measureText(txt).width; if (ancho > w - 56) { fs = Math.floor(fs * (w - 56) / ancho); g.font = `${peso} ${fs}px ${Fn}`; }
      conSombra(txt, x0, o.sub ? h * 0.36 : h * 0.52, o.sub ? 14 : 20);
      if (o.sub) { g.font = `600 58px ${Fn}`; g.fillStyle = 'rgba(255,255,255,0.92)'; conSombra(o.sub, x0, h * 0.82, 10); }
      L.tex.needsUpdate = true;
    }
    const op = o.op ?? 1;
    L.m.visible = true; L.m.material.opacity = op; L.m.position.copy(o.pos); L.m.quaternion.copy(cam.quaternion); L.m.scale.setScalar(o.w ?? 0.3);
    if (o.linea) {
      const p = L.ln.geometry.attributes.position, a = o.lineaDesde || o.pos;
      p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, o.linea.x, o.linea.y, o.linea.z); p.needsUpdate = true;
      L.ln.visible = true; L.ln.material.opacity = op * 0.9;
      const d = cam.position.distanceTo(o.linea), r = 0.0042 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
      L.pt.visible = true; L.pt.material.opacity = op; L.pt.position.copy(o.linea); L.pt.quaternion.copy(cam.quaternion); L.pt.scale.setScalar(r);
    } else { L.ln.visible = false; L.pt.visible = false; }
  }
  const _p = new THREE.Vector3(), _f = new THREE.Vector3();
  const LIM = { x: 0.80, arriba: 0.80, abajo: -0.30 };
  const _mc = document.createElement('canvas').getContext('2d');
  function fracTexto(o) {
    const Fn = FUENTE_OK ? 'InterK' : 'Arial';
    _mc.font = `${o.grande ? 900 : 700} ${o.grande ? 190 : o.sub ? 104 : 112}px ${Fn}`;
    let w = Math.min(_mc.measureText((o.punto ? '• ' : '') + o.txt).width, 968);
    if (o.sub) { _mc.font = `600 58px ${Fn}`; w = Math.max(w, _mc.measureText(o.sub).width); }
    return Math.min(1, w / 1024);
  }
  function junto(p, dx = 0, dy = 0.14, mx = LIM.x) {
    cam.updateMatrixWorld(); _p.copy(p).project(cam);
    return V(cl(_p.x + dx, -mx, mx), cl(_p.y + dy, LIM.abajo, LIM.arriba), Math.min(_p.z, 0.9999)).unproject(cam);
  }
  function enPantalla(x, y, d = 2) { cam.getWorldDirection(_f); _p.copy(cam.position).addScaledVector(_f, d).project(cam); return V(x, y, _p.z).unproject(cam); }
  function anchoEn(pos, fr) { cam.getWorldDirection(_f); const d = _f.dot(_p.copy(pos).sub(cam.position)); return fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect; }
  function et(r, q) {
    const op = q.op ?? 1; if (!(op > 0.003) || window.SIN_ROTULOS) return;    // (SIN_ROTULOS: la base de la portada, portada.py)
    const fr = q.fr ?? 0.40;
    if (q.pantalla) {
      const pos = enPantalla(q.pantalla[0], q.pantalla[1], Math.max(2, cam.near * 4));
      r.rotulos.push({ txt: q.txt, sub: q.sub, pos, w: anchoEn(pos, fr), op, grande: q.grande, punto: q.punto, alin: q.alin, color: q.color });
      return;
    }
    if (!q.ancla) return;
    // si lo que señala sale del cuadro, el rótulo se apaga (si no, se quedaba pegado al borde con la línea apuntando fuera, como «LUZ
    // INFRARROJA» en el barrido hacia el cohete); detrás de la cámara, nada
    cam.updateMatrixWorld(); _p.copy(q.ancla).applyMatrix4(cam.matrixWorldInverse);
    if (_p.z > -cam.near) return;
    _p.copy(q.ancla).project(cam);
    const opF = op * (1 - sm(Math.max(Math.abs(_p.x), Math.abs(_p.y)), 1.02, 1.3)); if (!(opF > 0.003)) return;
    const punto = q.punto ?? false;
    const mx = Math.min(0.85, Math.max(0, 0.95 - fr * fracTexto({ txt: q.txt, sub: q.sub, punto, grande: q.grande })));
    const dx = q.dx ?? 0, dy = q.dy ?? 0.14, pos = junto(q.ancla, dx, dy, mx);
    const o = { txt: q.txt, sub: q.sub, pos, w: anchoEn(pos, fr), op: opF, punto, grande: q.grande, color: q.color };
    if (q.linea) { o.linea = q.ancla; o.lineaDesde = junto(q.ancla, dx, dy - (dy >= 0 ? 0.035 : -0.035), mx); }
    r.rotulos.push(o);
  }

  // ---------------------------------------------------------------- acumulación, florecido y tono (los del motor de 13 kilos)
  let PO = null;
  function postPreparar() {
    if (PO) return PO;
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    const rtMS = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 });
    const rt1 = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType });
    const acc = rt(s.x, s.y);
    const niv = []; let w = s.x / 2, h = s.y / 2; for (let i = 0; i < 6; i++) { niv.push({ d: rt(w, h), u: rt(w, h) }); w /= 2; h /= 2; }
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const sh = (fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    // (un brillo del Sol en la manta plateada puede pasar del máximo de half float: sale infinito y, al pasar el tono, un punto negro con un
    // halo blanco; aquí se queda en 64, muy brillante pero finito, y un NaN toma el color de sus vecinos)
    const suma = sh(`uniform sampler2D t; uniform float k; uniform vec2 px; varying vec2 vUv;
      vec3 lee(vec2 uv){ vec3 c = texture2D(t, uv).rgb; return any(isnan(c)) ? vec3(-1.0) : min(max(c, vec3(0.0)), vec3(64.0)); }
      void main(){
        vec3 c = lee(vUv);
        if (c.r < 0.0) {
          vec3 s = vec3(0.0); float n = 0.0, w;
          vec3 v = lee(vUv + vec2(px.x, 0.0)); w = step(0.0, v.r); s += v * w; n += w;
          v = lee(vUv - vec2(px.x, 0.0)); w = step(0.0, v.r); s += v * w; n += w;
          v = lee(vUv + vec2(0.0, px.y)); w = step(0.0, v.r); s += v * w; n += w;
          v = lee(vUv - vec2(0.0, px.y)); w = step(0.0, v.r); s += v * w; n += w;
          c = n > 0.0 ? s / n : vec3(0.0);
        }
        gl_FragColor = vec4(c * k, 1.0);
      }`,
      { t: { value: null }, k: { value: 1 }, px: { value: new THREE.Vector2(1 / s.x, 1 / s.y) } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    const filtro = sh(`uniform sampler2D t; uniform vec2 px; uniform float umbral; varying vec2 vUv;
      void main(){
        vec3 c = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25;
        float b = max(c.r, max(c.g, c.b)), kn = umbral * 0.5;
        float so = clamp(b - umbral + kn, 0.0, 2.0 * kn); so = so * so / (4.0 * kn + 1e-4);
        c *= max(so, b - umbral) / max(b, 1e-4);
        gl_FragColor = vec4(min(c, vec3(60.0)), 1.0);
      }`, { t: { value: null }, px: { value: new THREE.Vector2() }, umbral: { value: 1.2 } });
    const baja = sh(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0);
      }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    const sube = sh(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px; uniform float kb; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += (texture2D(t, vUv + px * vec2(-1.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(0.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(0.0, 1.0)).rgb) * 2.0;
        c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 16.0 + texture2D(b, vUv).rgb * kb, 1.0);
      }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, kb: { value: 1 } });
    const fin = new THREE.ShaderMaterial({
      uniforms: { tA: { value: acc.texture }, tB: { value: niv[0].u.texture }, kB: { value: 0.06 }, vig: { value: 0.28 }, negro: { value: 1 }, semilla: { value: 0 }, res: { value: new THREE.Vector2(s.x, s.y) } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tA, tB; uniform float kB, vig, negro, semilla; uniform vec2 res; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec3 c = texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb * kB;
          vec2 q = (vUv - 0.5) * vec2(res.x / res.y, 1.0);
          c *= (1.0 - vig * smoothstep(0.18, 0.78, length(q))) * negro;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          float n = h(gl_FragCoord.xy + semilla) + h(gl_FragCoord.yx * 1.37 + semilla * 1.7) - 1.0;
          gl_FragColor.rgb += n * (1.4 / 255.0);
        }`, depthTest: false, depthWrite: false });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), suma); q.frustumCulled = false;
    const qs = new THREE.Scene(); qs.add(q);
    PO = { rtMS, rt1, acc, niv, suma, filtro, baja, sube, fin, q, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    return PO;
  }
  function pasa(mat, destino) { PO.q.material = mat; renderer.setRenderTarget(destino); renderer.render(PO.qs, PO.qc); }
  const HALTON = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  // obturador y sub-píxel descorrelados (lección de lab_bascula.js del motor): tramos del obturador con desplazamiento fijo al azar y
  // parejas de sub-píxel en orden barajado (fijo)
  const BAR = {};
  function barajado(n) {
    if (BAR[n]) return BAR[n];
    let a = (0x9e3779b9 ^ Math.imul(n, 0x85ebca6b)) | 0;
    const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = p[i]; p[i] = p[j]; p[j] = x; }
    return (BAR[n] = { p, u: p.map(() => rnd()) });
  }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _fw = new THREE.Vector3(), _foc = new THREE.Vector3();
  function apertura(dof, i, n) {
    if (!dof || !(dof.ap > 0) || n < 2) return;
    const k = (i * 7) % n, rr = dof.ap * Math.sqrt((k + 0.5) / n), a = k * 2.39996 + 0.6;
    cam.updateMatrixWorld();
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_fw);
    _foc.copy(cam.position).addScaledVector(_fw, dof.foco);
    cam.position.addScaledVector(_r, rr * Math.cos(a)).addScaledVector(_u, rr * Math.sin(a));
    cam.lookAt(_foc);
  }
  let T = null;                                             // la Tierra (tierra.js)
  const P0_DEF = V(0, RT + 500, 0), SOL_DEF = V(1, 0, 0);
  // pinta LEJOS y CERCA en el destino con el estado del subfotograma r
  function pintaEscenas(r, destino, jx, jy) {
    const P0 = r.P0 || P0_DEF, SOL = r.SOL || SOL_DEF;
    T.set({ SOL, Q: r.Q, rot: r.rotTierra || 0, luces: r.luces ?? 1 });
    cam.updateMatrixWorld();
    camL.position.copy(P0).addScaledVector(cam.position, 0.001); camL.quaternion.copy(cam.quaternion);
    const nL = r.cercaL ?? 1;                                  // plano cercano de LEJOS (km): 1 km, o menos si hay puntos de LEJOS muy cerca
    if (camL.fov !== cam.fov || camL.near !== nL) { camL.fov = cam.fov; camL.near = nL; camL.updateProjectionMatrix(); }
    if (jx !== undefined) camL.setViewOffset(W, H, jx / PR, jy / PR, W, H); else camL.clearViewOffset();
    camL.updateMatrixWorld();
    T.alCamara(camL);
    luzSol(P0, SOL, r.sombra); luzRelleno(r.relleno);
    renderer.setRenderTarget(destino); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true);
    const ac = renderer.autoClear; renderer.autoClear = false;
    if (r.lejos !== false) renderer.render(LEJOS, camL);
    renderer.clearDepth();
    renderer.render(scene, cam);
    renderer.autoClear = ac;
  }
  function renderFrame(r0, pinta) {
    const P = postPreparar(), n = Math.max(1, Math.min(window.MBMAX || 99, r0.mb || 1)), ac = renderer.autoClear;
    const destino = n >= 4 ? P.rt1 : P.rtMS;
    T.set({ SOL: r0.SOL || SOL_DEF, Q: r0.Q, rot: r0.rotTierra || 0, luces: r0.luces ?? 1 });
    if (r0.entorno !== false) entorno(T, r0.P0 || P0_DEF, r0.SOL || SOL_DEF, r0.Q, r0.rotTierra || 0);
    renderer.setRenderTarget(P.acc); renderer.setClearColor(0x000000, 1); renderer.clear();
    const bz = barajado(n);
    for (let i = 0; i < n; i++) {
      S.mbSub = i > 0;
      const r = n > 1 ? pinta(((i + bz.u[i]) / n - 0.5) * (0.5 / 60) * (r0.obt ?? 1)) : r0;   // obt: fracción del obturador de 180°
      apertura(r.dof, i, n);
      let jx, jy;
      if (n >= 4) { const k = bz.p[i] + 1; jx = HALTON(k, 2) - 0.5; jy = HALTON(k, 3) - 0.5; cam.setViewOffset(W, H, jx / PR, jy / PR, W, H); }
      pintaEscenas(r, destino, jx, jy);
      if (n >= 4) cam.clearViewOffset();
      P.suma.uniforms.t.value = destino.texture; P.suma.uniforms.k.value = 1 / n;
      renderer.autoClear = false; pasa(P.suma, P.acc); renderer.autoClear = ac;
    }
    S.mbSub = false;
    const kb = r0.bloom ?? 1;
    P.filtro.uniforms.t.value = P.acc.texture; P.filtro.uniforms.px.value.set(0.5 / P.acc.width, 0.5 / P.acc.height); P.filtro.uniforms.umbral.value = r0.umbral ?? 1.2;
    pasa(P.filtro, P.niv[0].d);
    for (let i = 1; i < P.niv.length; i++) { const s = P.niv[i - 1].d; P.baja.uniforms.t.value = s.texture; P.baja.uniforms.px.value.set(1 / s.width, 1 / s.height); pasa(P.baja, P.niv[i].d); }
    for (let i = P.niv.length - 2; i >= 0; i--) {
      const s = i === P.niv.length - 2 ? P.niv[i + 1].d : P.niv[i + 1].u;
      P.sube.uniforms.t.value = s.texture; P.sube.uniforms.b.value = P.niv[i].d.texture; P.sube.uniforms.px.value.set(1 / s.width, 1 / s.height); P.sube.uniforms.kb.value = 1;
      pasa(P.sube, P.niv[i].u);
    }
    P.fin.uniforms.kB.value = 0.05 * kb; P.fin.uniforms.negro.value = r0.negro ?? 1; P.fin.uniforms.semilla.value = (r0.t || 0) * 37.0 % 100;
    renderer.toneMappingExposure = r0.exposicion ?? 1.0;
    pasa(P.fin, null);
  }

  // ---------------------------------------------------------------- arranque y contrato con capture.mjs
  function arrancar(build, direccion) {
    renderer.debug.onShaderError = (gl, prog, vs, fs) => { console.error('ERROR shader', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
    window.renderAt = t => {
      const pinta = (dt = 0) => { const r = direccion(t + dt); r.t = t; return r; };
      const r = pinta(0);
      renderFrame(r, pinta);
      const rc = pinta(0);                                    // rótulos con la cámara del centro del obturador
      for (let i = 0; i < ROT.length; i++) rotuloSet(ROT[i], rc.rotulos && rc.rotulos[i]);
      const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(HUD, cam); renderer.autoClear = ac;
    };
    window.glLost = () => renderer.getContext().isContextLost();
    window.dbgEval = s => eval(s);
    (async () => {
      await cargarFuente();
      T = await crearTierra(LEJOS, renderer); S.T = T; K.T = T;
      await build();
      for (let i = 0; i < nRot; i++) ROT.push(rotuloMesh());
    })()
      .then(R.listo).then(() => { renderer.compile(scene, cam); renderer.compile(LEJOS, camL); window.ready = true; })
      .catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
  }

  const K = { THREE, S, U, V, M, F, FIN, cam, camL, scene, LEJOS, renderer, HUD, sol, RT, et, junto, enPantalla, anchoEn, arrancar, T: null };
  return K;
}
