// «Cámara del móvil»: EL MÓVIL (genérico, sin marca) con su cámara de verdad: lo que ve la cámara trasera se pinta en vivo en la pantalla
// (una cámara de three.js en la lente, que renderiza la escena a una textura), con la interfaz de una app de cámara genérica encima.
// Unidades: metros. Origen en el centro del móvil; pantalla hacia +z, cámaras traseras hacia −z, arriba +y.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const MV = { W: 0.0715, H: 0.147, T: 0.0082, R: 0.0095, PREV: [0.21, 0.205 + 0.615], LENS: V(-0.0185, 0.0545, -0.0058) };   // PREV: dónde va la vista (fracción de alto de la pantalla, de abajo arriba)

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g, draw }; return t; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// interfaz de la app de cámara (genérica): barra arriba, modos, botón de disparo, miniatura de la última foto y botón de girar
function uiDraw(g, w, h, st = {}) {
  g.clearRect(0, 0, w, h);
  const top = h * (1 - MV.PREV[1]), bot = h * (1 - MV.PREV[0]);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, top); g.fillRect(0, bot, w, h - bot);
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = `600 ${h * 0.018}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  // barra de arriba: flash (rayo) y formato
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = w * 0.006; g.beginPath(); const fx = w * 0.12, fy = top * 0.55; g.moveTo(fx + 10, fy - 30); g.lineTo(fx - 8, fy + 4); g.lineTo(fx + 6, fy + 4); g.lineTo(fx - 10, fy + 30); g.stroke();
  g.fillText('4:3', w * 0.88, top * 0.55);
  // zoom: 0,5 · 1× · 2 sobre la vista
  const zy = bot - h * 0.035; [['0,5', -1], ['1×', 0], ['2', 1]].forEach(([s, k]) => { g.fillStyle = k === 0 ? 'rgba(20,20,20,0.7)' : 'rgba(20,20,20,0.45)'; g.beginPath(); g.arc(w / 2 + k * w * 0.12, zy, w * 0.045, 0, 7); g.fill(); g.fillStyle = k === 0 ? '#ffd54a' : '#fff'; g.font = `700 ${h * 0.014}px Inter, Arial`; g.fillText(s, w / 2 + k * w * 0.12, zy); });
  // modos
  g.font = `600 ${h * 0.016}px Inter, Arial`; [['VÍDEO', -1], ['FOTO', 0], ['RETRATO', 1]].forEach(([s, k]) => { g.fillStyle = k === 0 ? '#ffd54a' : 'rgba(255,255,255,0.8)'; g.fillText(s, w / 2 + k * w * 0.27, bot + h * 0.035); });
  // botón de disparo (st.press: 0–1, se hunde y oscurece), miniatura y girar
  const by = bot + h * 0.105, R0 = w * 0.105, p = st.press || 0;
  g.strokeStyle = '#fff'; g.lineWidth = w * 0.012; g.beginPath(); g.arc(w / 2, by, R0, 0, 7); g.stroke();
  g.fillStyle = `rgb(${255 - 70 * p},${255 - 70 * p},${255 - 70 * p})`; g.beginPath(); g.arc(w / 2, by, R0 * (0.84 - 0.08 * p), 0, 7); g.fill();
  if (st.thumb) { g.save(); rr(g, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13, w * 0.02); g.clip(); g.drawImage(st.thumb, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13); g.restore(); }
  else { g.fillStyle = 'rgba(60,60,60,0.9)'; rr(g, w * 0.12, by - w * 0.065, w * 0.13, w * 0.13, w * 0.02); g.fill(); }
  g.fillStyle = 'rgba(60,60,60,0.9)'; g.beginPath(); g.arc(w * 0.815, by, w * 0.065, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = w * 0.007; g.beginPath(); g.arc(w * 0.815, by, w * 0.03, 0.4, 5.6); g.stroke();
}

export function makeMovil(renderer) {
  const G = new THREE.Group();
  // cuerpo: marco de aluminio satinado y trasera de cristal esmerilado
  const marco = new THREE.MeshPhysicalMaterial({ color: 0x8a8d92, metalness: 1, roughness: 0.32, clearcoat: 0.3 });
  const trasera = new THREE.MeshPhysicalMaterial({ color: 0x2b3036, metalness: 0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.35 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(MV.W, MV.H, MV.T, 6, MV.R * 0.4), [marco, marco, marco, marco, marco, trasera]);
  body.castShadow = true; body.receiveShadow = true; G.add(body);
  const back = new THREE.Mesh(new RoundedBoxGeometry(MV.W - 0.0016, MV.H - 0.0016, 0.0006, 4, MV.R * 0.35), trasera); back.position.z = -MV.T / 2 - 0.0001; G.add(back);
  // pantalla: cristal negro brillante + panel que se enciende (vista en directo + interfaz)
  const cristal = new THREE.Mesh(new RoundedBoxGeometry(MV.W - 0.0012, MV.H - 0.0012, 0.0006, 4, MV.R * 0.35), new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }));
  cristal.position.z = MV.T / 2 + 0.0001; G.add(cristal);
  const rt = new THREE.WebGLRenderTarget(480, 640, { type: THREE.HalfFloatType });   // lineal (sin recortar): el tono se aplica al pintar la pantalla
  const ui = canvasTex(540, 1170, (g, w, h) => uiDraw(g, w, h));
  const screenMat = new THREE.ShaderMaterial({
    uniforms: { view: { value: rt.texture }, ui: { value: ui }, gain: { value: 1.0 }, prev: { value: new THREE.Vector2(...MV.PREV) }, on: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D view, ui; uniform float gain, on; uniform vec2 prev; varying vec2 vUv;
      void main(){ vec3 c = vec3(0.0); if (vUv.y > prev.x && vUv.y < prev.y) c = texture2D(view, vec2(vUv.x, (vUv.y - prev.x) / (prev.y - prev.x))).rgb * gain;
        vec4 u = texture2D(ui, vUv); c = mix(c, u.rgb, u.a); gl_FragColor = vec4(c * on, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, toneMapped: true });
  const SW = MV.W - 0.0042, SH = MV.H - 0.0042, screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat); screen.position.z = MV.T / 2 + 0.00045; G.add(screen);
  // el cristal de delante: solo sus reflejos (negro sumado: el cielo y los edificios se reflejan encima de la pantalla, como en uno de verdad)
  const reflejo = new THREE.Mesh(new RoundedBoxGeometry(MV.W - 0.0014, MV.H - 0.0014, 0.0002, 4, MV.R * 0.35), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55 }));
  reflejo.position.z = MV.T / 2 + 0.0006; reflejo.renderOrder = 3; G.add(reflejo);
  // la cámara de delante (agujero en la pantalla)
  const frontal = new THREE.Mesh(new THREE.CircleGeometry(0.0019, 32), new THREE.MeshPhysicalMaterial({ color: 0x020203, roughness: 0.1, clearcoat: 1 })); frontal.position.set(0, MV.H / 2 - 0.0068, MV.T / 2 + 0.00055); G.add(frontal);
  // isla de cámaras: placa de cristal, dos lentes con anillo metálico y tratamiento, flash y micrófono
  const isla = new THREE.Mesh(new RoundedBoxGeometry(0.029, 0.029, 0.0016, 4, 0.0062), new THREE.MeshPhysicalMaterial({ color: 0x262a30, roughness: 0.15, clearcoat: 1 }));
  isla.position.set(-0.0185, 0.0555, -MV.T / 2 - 0.0008); G.add(isla);
  const anillo = new THREE.MeshPhysicalMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.22 });
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0x07090c, metalness: 0.2, roughness: 0.02, clearcoat: 1, iridescence: 0.9, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 600] });
  for (const [x, y] of [[-0.0247, 0.0617], [-0.0247, 0.0493]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0018, 40).rotateX(Math.PI / 2), anillo); r.position.set(x, y, -MV.T / 2 - 0.0016); G.add(r);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.6).rotateX(-Math.PI / 2), vidrio); l.position.set(x, y, -MV.T / 2 - 0.0022); l.scale.z = 0.35; G.add(l);
  }
  const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0004, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.4 })); flash.position.set(-0.0123, 0.0617, -MV.T / 2 - 0.0017); G.add(flash);
  // botones laterales
  for (const [x, y, l] of [[MV.W / 2 + 0.0004, 0.03, 0.018], [-MV.W / 2 - 0.0004, 0.038, 0.009], [-MV.W / 2 - 0.0004, 0.022, 0.016], [-MV.W / 2 - 0.0004, 0.002, 0.016]]) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.0012, l, 0.0028, 2, 0.0005), marco); b.position.set(x, y, 0); G.add(b); }
  // la cámara que hace las fotos: en la lente principal, mirando hacia −z, foto vertical 3:4 (gran angular de ≈ 26 mm: 69° en vertical)
  const cam = new THREE.PerspectiveCamera(66, 3 / 4, 0.05, 600); cam.position.set(-0.0247, 0.0617, -MV.T / 2 - 0.003); G.add(cam);   // (una cámara de three.js ya mira hacia −z)
  // dibuja la vista en directo (llamar antes de renderizar el fotograma)
  const live = (scene, ocultar = []) => { const old = renderer.getRenderTarget(); G.visible = false; const vis = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; });
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); G.visible = true; ocultar.forEach((o, i) => { o.visible = vis[i]; }); };
  const setUI = (st) => { const U = ui.userData; uiDraw(U.g, U.c.width, U.c.height, st); ui.needsUpdate = true; };
  return { G, screen, screenMat, cam, rt, ui, live, setUI, body };
}
