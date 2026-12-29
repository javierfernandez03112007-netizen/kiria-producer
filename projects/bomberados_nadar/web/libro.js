// EL LIBRO «CÓMO SE NADA»: abierto, con la sobrecubierta mirando hacia fuera (el título, de tapa a tapa), dos tacos de hojas con su dibujo y una hoja que se pasa.
//   const L = makeLibro(THREE) → { G, set({ abre: 0–1 (0 cerrado), pasa: 0–1 (la hoja, de la derecha del lector a su izquierda), aire: 0–1 (hojas al viento), t }) }
//   En su sitio: el origen, en el centro del lomo; +Y arriba; +Z hacia FUERA (las tapas); el lector está en −Z y tiene la +X a su izquierda. Medidas: 0,25 × 0,33 cerrado
import { cl, mx, sm } from './sitios.js';
export const LIBRO = { w: 0.250, h: 0.330, lomo: 0.030, taco: 0.0135 };
const TAU = Math.PI * 2;
const lienzo = (THREE, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// un nadador de crol en dibujo plano (hacia la izquierda), con sus olas
export function nadador(x, X, Y, s, col, agua) {
  x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = x.strokeStyle = col; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.arc(-62, -6, 15, 0, TAU); x.fill();                                               // la cabeza
  x.lineWidth = 25; x.beginPath(); x.moveTo(-34, 4); x.lineTo(34, 12); x.stroke();                    // el tronco
  x.lineWidth = 15; x.beginPath(); x.moveTo(-34, 0); x.lineTo(-22, -44); x.lineTo(-74, -48); x.stroke();      // el brazo que recobra
  x.beginPath(); x.moveTo(-36, 8); x.lineTo(-62, 34); x.lineTo(-40, 58); x.stroke();                  // el que tira
  x.lineWidth = 17; x.beginPath(); x.moveTo(36, 12); x.lineTo(78, 4); x.lineTo(118, 12); x.stroke(); x.beginPath(); x.moveTo(36, 14); x.lineTo(76, 28); x.lineTo(114, 26); x.stroke();
  if (agua) { x.strokeStyle = agua; x.lineWidth = 8; for (const [y, a] of [[22, 0], [40, 1.4]]) { x.beginPath(); for (let i = -150; i <= 150; i += 5) x.lineTo(i, y + 5 * Math.sin(i / 14 + a)); x.stroke(); } } x.restore();
}
export function tapaCanvas(THREE, { fondo = '#0b78c9', fondo2 = '#0a4f9c', letra = '#ffffff', l1 = 'CÓMO SE', l2 = 'NADA', acento = '#ffc21a' } = {}) {
  return lienzo(THREE, 2048, 1280, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, fondo); g.addColorStop(1, fondo2); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) { x.fillStyle = ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0.92)'][k]; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 16) x.lineTo(i, h - [210, 130, 58][k] + [34, 28, 20][k] * Math.sin(i / [150, 110, 74][k] + k * 2)); x.lineTo(w, h); x.fill(); }
    // el título, a cada lado del lomo: ninguna letra cae en la bisagra
    x.fillStyle = letra; x.textBaseline = 'alphabetic'; const pon = (s, cx, y, px, an) => { x.font = `${px}px Bebas`; const m = x.measureText(s).width; x.save(); x.translate(cx, y); x.scale(an / m, 1); x.textAlign = 'center'; x.fillText(s, 0, 0); x.restore(); };
    const M = w / 2, izq = M / 2 - 14, der = M + M / 2 + 14, [a1, b1] = l1.split(' '); pon(a1, izq, 478, 520, a1.length > 3 ? 820 : 640); pon(b1 || '', der, 478, 520, 470); const q = l2.length / 2; pon(l2.slice(0, Math.ceil(q)), izq, 1096, 760, 700); pon(l2.slice(Math.ceil(q)), der, 1096, 760, 700);
    x.fillStyle = 'rgba(0,20,50,0.20)'; x.fillRect(M - 66, 0, 132, h); x.fillStyle = 'rgba(255,255,255,0.20)'; x.fillRect(M - 70, 0, 5, h); x.fillRect(M + 65, 0, 5, h); nadador(x, M + 860, 330, 1.05, acento, null); });
}
function paginas(THREE) {
  // izquierda del lienzo: la página de la IZQUIERDA del lector (+X); derecha: la de la derecha
  return lienzo(THREE, 2048, 1340, (x, w, h) => { x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, w, h); const M = w / 2;
    const T = (s, X, Y, px, c = '#16202c', al = 'left') => { x.fillStyle = c; x.textAlign = al; x.font = `${px}px Bebas`; x.fillText(s, X, Y); };
    T('LA BRAZADA', 90, 190, 168, '#0b5aa6'); for (let i = 0; i < 3; i++) { nadador(x, 520, 390 + i * 300, 1.75, '#1c2b3a', '#3a9be0'); x.fillStyle = '#e8541a'; x.beginPath(); x.arc(130, 380 + i * 300, 52, 0, TAU); x.fill(); T(String(i + 1), 130, 412 + i * 300, 92, '#fff', 'center'); x.strokeStyle = '#e8541a'; x.lineWidth = 14; x.beginPath(); x.arc(505, 330 + i * 300, 118, Math.PI * (1.15 + 0.1 * i), Math.PI * 1.8); x.stroke(); }
    T('EL CROL', M + 90, 190, 168, '#0b5aa6'); nadador(x, M + 520, 470, 2.7, '#1c2b3a', '#3a9be0'); x.fillStyle = 'rgba(30,34,42,0.62)'; for (let i = 0; i < 13; i++) x.fillRect(M + 90, 720 + i * 44, (i % 5 === 4 ? 560 : 830) - 30 * (i % 3), 13); const g = x.createLinearGradient(M - 130, 0, M + 130, 0); g.addColorStop(0, 'rgba(70,50,30,0)'); g.addColorStop(0.5, 'rgba(70,50,30,0.55)'); g.addColorStop(1, 'rgba(70,50,30,0)'); x.fillStyle = g; x.fillRect(M - 130, 0, 260, h); });
}
export function makeLibro(THREE, o = {}) {
  const { w, h, lomo, taco } = LIBRO, G = new THREE.Group(), TT = o.tapa || tapaCanvas(THREE), TP = o.hojas || paginas(THREE); G.name = 'libro';
  const mT = new THREE.MeshPhysicalMaterial({ map: TT, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), mG = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.9 }), mH = new THREE.MeshStandardMaterial({ map: TP, roughness: 0.85, side: THREE.DoubleSide }), mC = new THREE.MeshStandardMaterial({ color: 0xd9dfe6, roughness: 0.8 }), malla = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; return q; };
  // una mitad: e = +1, la tapa de delante (a la izquierda del lector). Bisagra en x = ±lomo/2
  const plano = (nx, ny, f, uv) => { const p = [], u = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(...f(i / nx, j / ny)); u.push(...uv(i / nx, j / ny)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const zh = u => -0.0025 - taco * (1 - Math.exp(-u * 16)) - 0.0035 * Math.sin(Math.PI * cl(u * 1.15)) + 0.003 * sm(0.7, 1, u);         // la comba de las hojas
  const lados = {}, W2 = w + lomo / 2; for (const e of [1, -1]) {
    const q = new THREE.Group(); q.position.x = e * lomo / 2; G.add(q); const X = u => e * u * w, uT = u => 0.5 + e * (lomo / 2 + u * w) / (2 * W2);
    const f = plano(1, 1, (u, v) => [e > 0 ? X(u) : X(1 - u), (v - 0.5) * h, 0.0016], (u, v) => [uT(e > 0 ? u : 1 - u), v]); q.add(malla(f, mT));
    const b = new THREE.BoxGeometry(w, h, 0.0030); b.translate(e * w / 2, 0, 0); q.add(malla(b, mC));
    const wp = w - 0.008, hp = h - 0.012, pg = plano(22, 1, (u, v) => { const s = e > 0 ? 1 - u : u; return [e * s * wp, (v - 0.5) * hp, zh(s)]; }, (u, v) => { const s = e > 0 ? 1 - u : u; return [0.5 - e * s * 0.5, v]; }); q.add(malla(pg, mH));
    // el canto del taco (arriba, abajo y por fuera)
    const cp = [], ci = []; const N = 22; for (const v of [0.5, -0.5]) for (let i = 0; i <= N; i++) { const s = i / N; cp.push(e * s * wp, v * hp, zh(s), e * s * wp, v * hp, -0.0014); } for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) { const a = c * (N + 1) * 2 + i * 2; ci.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } { const a = N * 2, b2 = (N + 1) * 2 + N * 2; ci.push(a, a + 1, b2, a + 1, b2 + 1, b2); } const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); const cn = cg.toNonIndexed(); cn.computeVertexNormals(); const mm = malla(cn, mG); mG.side = THREE.DoubleSide; q.add(mm); lados[e] = q; }
  { const f = plano(1, 1, (u, v) => [(u - 0.5) * lomo, (v - 0.5) * h, 0.0016], (u, v) => [0.5 + (u - 0.5) * lomo / (2 * W2), v]); const l = malla(f, mT); G.add(l); const b = new THREE.BoxGeometry(lomo, h, 0.003); G.add(malla(b, mC)); }
  // la hoja que se pasa: una lámina que se curva
  const nx = 18, hp = h - 0.014, wp = w - 0.010, HP = new Float32Array((nx + 1) * 6), HU = new Float32Array((nx + 1) * 4), HI = []; for (let i = 0; i <= nx; i++) { HU.set([0.5 + 0.5 * i / nx, 0, 0.5 + 0.5 * i / nx, 1], i * 4); if (i < nx) { const a = i * 2; HI.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(HP, 3)); hg.setAttribute('uv', new THREE.BufferAttribute(HU, 2)); hg.setIndex(HI); const hoja = malla(hg, mH); hoja.castShadow = false; G.add(hoja);
  function set({ abre = 1, pasa = 0, aire = 0, t = 0 } = {}) {
    const al = mx(1.50, 0.23, abre); lados[1].rotation.y = al; lados[-1].rotation.y = -al;                                            // las puntas de las tapas se vienen hacia el lector
    hoja.visible = (pasa > 0.001 && pasa < 0.999) || aire > 0.01; if (hoja.visible) { const k = pasa > 0 ? pasa : 0.5 + 0.35 * Math.sin(t * 19), a0 = mx(-al + 0.05, -Math.PI + al - 0.05, k), be = 1.5 * Math.sin(Math.PI * k) * (1 - 0.35 * k); let X = -0.002, Z = -taco * 0.9; for (let i = 0; i <= nx; i++) { const s = i / nx, a = a0 + be * (s - 0.35) * (1 - 0.2 * s); if (i) { X -= Math.cos(a) * wp / nx; Z += Math.sin(a) * wp / nx; } HP.set([X, -hp / 2, Z, X, hp / 2, Z], i * 6); } hg.attributes.position.needsUpdate = true; hg.computeVertexNormals(); }
  }
  set({}); return { G, set, mats: { mT, mH, mG } };
}
