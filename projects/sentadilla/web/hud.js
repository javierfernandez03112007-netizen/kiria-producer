// Rótulos del vídeo de la sentadilla: una capa 2D (lienzo de 1080×1920 pegado a la pantalla) que se pinta en cada fotograma con lo que toca
// según la voz (historia.js) y con los puntos del cuerpo proyectados (rodillas, cadera, punta del pie, barra…). Estilo de las ilustraciones
// médicas que gustaron (vídeo de los dedos): tinta oscura con un halo blanco sobre el fondo claro; rojo = músculo protagonista / error,
// verde = bien, ámbar = aviso. Más la pared de luz de la punta del pie (3D, en la escena).
import * as THREE from 'three';
import { tiempos, marca, finLinea, FIN, C1, C2, ss, cl, mix } from './historia.js';

const W = 1080, H = 1920;
const TINTA = '#1b1c1e', HALO = 'rgba(255,255,255,0.95)', ROJO = '#c8322c', VERDE = '#15924a', AMBAR = '#d07a00', PALIDO = '#e0735c';
const F = 'InterK, Inter, Arial, sans-serif';

export class Hud {
  constructor(S) {
    this.S = S; const PR = S.PR || 1;
    const c = document.createElement('canvas'); c.width = W * PR; c.height = H * PR; this.c = c;
    this.g = c.getContext('2d'); this.g.scale(PR, PR);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.premultiplyAlpha = true; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    this.tex = tex;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, premultipliedAlpha: true });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false;
    this.escena = new THREE.Scene(); this.escena.add(q); this.camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // pared de luz (3D): la vertical de la punta del pie de B
    const pg = document.createElement('canvas'); pg.width = 8; pg.height = 256; const gg = pg.getContext('2d');
    const gr = gg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    gg.fillStyle = gr; gg.fillRect(0, 0, 8, 256);
    const tp = new THREE.CanvasTexture(pg);
    this.pared = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff3020, alphaMap: tp, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    this.pared.renderOrder = 5; this.pared.visible = false; S.scene.add(this.pared);
    this.borde = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }));
    this.borde.visible = false; S.scene.add(this.borde);
  }

  // ---------------------------------------------------------------- primitivas
  texto(s, x, y, o = {}) {
    const g = this.g, sz = o.size || 48, op = o.op ?? 1; if (op <= 0.003) return 0;
    g.save(); g.globalAlpha = op;
    g.font = `${o.peso || 800} ${sz}px ${F}`; g.letterSpacing = `${o.esp ?? 0}px`;
    g.textAlign = o.alin || 'center'; g.textBaseline = o.base || 'middle';
    if (o.halo !== 0) { g.lineJoin = 'round'; g.miterLimit = 2; g.lineWidth = (o.halo ?? sz * 0.2) * 2; g.strokeStyle = o.haloCol || HALO; g.strokeText(s, x, y); }
    g.fillStyle = o.color || TINTA; g.fillText(s, x, y);
    const w = g.measureText(s).width; g.restore(); return w;
  }
  medir(s, sz, peso = 800, esp = 0) { const g = this.g; g.save(); g.font = `${peso} ${sz}px ${F}`; g.letterSpacing = `${esp}px`; const w = g.measureText(s).width; g.restore(); return w; }
  trazo(pts, o = {}) {
    const g = this.g, op = o.op ?? 1; if (op <= 0.003 || pts.length < 2) return;
    g.save(); g.globalAlpha = op; g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
    if (o.guion) g.setLineDash(o.guion);
    const camino = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
    if (o.halo !== 0) { camino(); g.lineWidth = (o.w || 8) + 2 * (o.halo ?? 5); g.strokeStyle = HALO; g.stroke(); }
    camino(); g.lineWidth = o.w || 8; g.strokeStyle = o.color || TINTA; g.stroke();
    g.restore();
  }
  aro(x, y, r, o = {}) {
    const g = this.g, op = o.op ?? 1; if (op <= 0.003) return;
    g.save(); g.globalAlpha = op;
    if (o.halo !== 0) { g.beginPath(); g.arc(x, y, r, o.a0 ?? 0, o.a1 ?? Math.PI * 2); g.lineWidth = (o.w || 8) + 10; g.strokeStyle = HALO; g.stroke(); }
    g.beginPath(); g.arc(x, y, r, o.a0 ?? 0, o.a1 ?? Math.PI * 2); g.lineWidth = o.w || 8; g.strokeStyle = o.color || TINTA; g.lineCap = 'round'; g.stroke();
    g.restore();
  }
  punto(x, y, r, o = {}) {
    const g = this.g, op = o.op ?? 1; if (op <= 0.003) return;
    g.save(); g.globalAlpha = op;
    g.beginPath(); g.arc(x, y, r + 5, 0, Math.PI * 2); g.fillStyle = HALO; g.fill();
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = o.color || TINTA; g.fill();
    if (o.centro) { g.beginPath(); g.arc(x, y, r * 0.45, 0, Math.PI * 2); g.fillStyle = o.centro; g.fill(); }
    g.restore();
  }
  // flecha de (x0,y0) a (x1,y1)
  flecha(x0, y0, x1, y1, o = {}) {
    const op = o.op ?? 1; if (op <= 0.003) return;
    const a = Math.atan2(y1 - y0, x1 - x0), L = o.punta || 34, w = o.w || 12;
    const bx = x1 - Math.cos(a) * L * 0.8, by = y1 - Math.sin(a) * L * 0.8;
    const g = this.g;
    const forma = () => {
      g.beginPath(); g.moveTo(x1, y1);
      g.lineTo(x1 - Math.cos(a - 0.55) * L, y1 - Math.sin(a - 0.55) * L);
      g.lineTo(x1 - Math.cos(a + 0.55) * L, y1 - Math.sin(a + 0.55) * L); g.closePath();
    };
    g.save(); g.globalAlpha = op;
    // halo
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(bx, by); g.lineWidth = w + 10; g.strokeStyle = HALO; g.stroke();
    forma(); g.lineWidth = 10; g.strokeStyle = HALO; g.stroke();
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(bx, by); g.lineWidth = w; g.strokeStyle = o.color || TINTA; g.stroke();
    forma(); g.fillStyle = o.color || TINTA; g.fill();
    g.restore();
  }
  check(x, y, s, o = {}) {      // ✓ dibujado (s = tamaño)
    const k = cl(o.k ?? 1); if (k <= 0) return;
    const p = [[x - 0.45 * s, y + 0.02 * s], [x - 0.12 * s, y + 0.33 * s], [x + 0.5 * s, y - 0.36 * s]];
    // se dibuja de izquierda a derecha según k
    const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), L = (l1 + l2) * k;
    const pts = [p[0]];
    if (L <= l1) pts.push([mix(p[0][0], p[1][0], L / l1), mix(p[0][1], p[1][1], L / l1)]);
    else { pts.push(p[1]); const r = (L - l1) / l2; pts.push([mix(p[1][0], p[2][0], r), mix(p[1][1], p[2][1], r)]); }
    this.trazo(pts, { w: o.w || s * 0.16, color: o.color || VERDE, op: o.op ?? 1, halo: o.halo ?? 6 });
  }
  cruz(x, y, s, o = {}) {
    const k = cl(o.k ?? 1); if (k <= 0) return; const h = s * 0.42;
    this.trazo([[x - h, y - h], [x - h + 2 * h * Math.min(1, k * 2), y - h + 2 * h * Math.min(1, k * 2)]], { w: s * 0.16, color: ROJO, op: o.op ?? 1 });
    if (k > 0.5) this.trazo([[x + h, y - h], [x + h - 2 * h * (k - 0.5) * 2, y - h + 2 * h * (k - 0.5) * 2]], { w: s * 0.16, color: ROJO, op: o.op ?? 1 });
  }
  insignia(letra, x, y, r, o = {}) {      // círculo blanco con la letra
    const g = this.g, op = o.op ?? 1; if (op <= 0.003) return;
    g.save(); g.globalAlpha = op;
    g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = 18; g.shadowOffsetY = 5;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = o.fondo || '#ffffff'; g.fill();
    g.shadowColor = 'rgba(0,0,0,0)';
    g.lineWidth = r * 0.09; g.strokeStyle = o.borde || TINTA; g.stroke();
    g.font = `900 ${r * 1.22}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || TINTA;
    g.fillText(letra, x, y + r * 0.06);
    g.restore();
  }
  pastilla(s, x, y, o = {}) {       // texto blanco en una pastilla oscura
    const g = this.g, op = o.op ?? 1; if (op <= 0.003) return;
    const sz = o.size || 40, w = this.medir(s, sz, 800, o.esp ?? 2) + sz * 1.3, h = sz * 1.6;
    g.save(); g.globalAlpha = op;
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = o.fondo || TINTA; g.fill();
    g.font = `800 ${sz}px ${F}`; g.letterSpacing = `${o.esp ?? 2}px`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || '#ffffff';
    g.fillText(s, x + (o.esp ?? 2) / 2, y + sz * 0.04);
    g.restore();
  }
  etiqueta(s, px, py, tx, ty, o = {}) {   // «• TEXTO» en (tx, ty) con una línea fina hasta el punto (px, py)
    const op = o.op ?? 1; if (op <= 0.003) return;
    const sz = o.size || 44, izq = tx < px;
    this.trazo([[px, py], [tx + (izq ? 14 : -14), ty]], { w: 4, color: TINTA, op, halo: 4 });
    this.punto(px, py, 9, { color: o.color || TINTA, op });
    this.texto(s, tx, ty, { size: sz, peso: 800, alin: izq ? 'right' : 'left', op, esp: 1 });
  }

  // ---------------------------------------------------------------- lo que se ve en cada momento
  // la parte 3D (la pared de luz) se coloca ANTES de pintar la escena
  escena3d(t, Q) { this.paredB(t, Q, tiempos(), marca(6, 'punta'), true); }

  pintar(t, Q) {
    const g = this.g; g.clearRect(0, 0, W, H);
    const T = tiempos(), m = marca;
    const vent = (a, da, b, db) => ss(a, a + da, t) * (1 - ss(b, b + db, t));
    const tCual = m(2, 'Cuál'), finBucle = t > FIN - 1;

    // ---- A y B: una tarjeta encima de cada uno con la medida del glúteo («?» hasta «El B»)
    // (se cortan con el plano 1 y vuelven en el 3 cuando se va el «¿ ? / 3»)
    const tB = m(3, 'B'), tTri = m(1, 'triple'), tMand = m(9, 'Mándaselo');
    const opT = t < C1 ? 1 : ss(tMand + 0.4, tMand + 0.7, t);
    if (opT > 0) {
      const llen = finBucle || t > T.tCuant ? 0 : ss(tB + 0.05, tB + 0.75, t);
      this.texto('GLÚTEO MAYOR', W / 2, 336, { size: 38, peso: 900, esp: 4, op: opT, color: ROJO });
      for (const [q, v] of [['A', 2.2], ['B', 6.7]]) {
        const p = Q.p(q, 'base'); if (!p) continue;
        this.tarjeta(q, q === 'A' ? Math.max(200, p.x) : Math.min(W - 200, p.x), 432, v, llen, { op: opT, ok: q === 'B' ? llen : 0, apagado: q === 'A' ? llen : 0, pulso: q === 'B' ? cl((t - tB) / 0.35) : 0 });
      }
      if (llen > 0.6) this.texto('×3', W / 2, 432, { size: 64, peso: 900, color: ROJO, op: opT * ss(tB + 0.6, tB + 0.9, t) });
      this.texto('10 semanas · resonancia magnética · Kubo y otros, 2019', W / 2, 512, { size: 26, peso: 600, op: opT * ss(tB + 0.3, tB + 0.6, t) * (llen > 0 ? 1 : 0) });
      void tTri;
    }

    // ---- el glúteo de los dos: un pulso al oír «glúteo»
    const tGlu = m(1, 'glúteo');
    const kp = cl((t - tGlu) / 0.7);
    if (kp > 0 && kp < 1) for (const [q, n] of [['A', 'gluteoL'], ['B', 'gluteoR']]) { const p = Q.p(q, n); if (p) this.aro(p.x, p.y, 30 + 90 * kp, { w: 7, color: ROJO, op: 1 - kp, halo: 0 }); }

    // ---- cuenta atrás (3 · 2 · 1) en el silencio
    const t3 = finLinea(2), t0 = m(3, 'El');
    if (t >= t3 && t < t0 + 0.1) {
      const d = (t0 - t3) / 3, k = Math.min(2, Math.floor((t - t3) / d)), f = (t - t3 - k * d) / d;
      const op = ss(0, 0.08, f) * (1 - ss(0.9, 1.0, f) * (k === 2 ? 1 : 0.4));
      const cx = W / 2, cy = 840, s = 1 + 0.22 * (1 - ss(0, 0.25, f));
      g.save(); g.globalAlpha = op; g.beginPath(); g.arc(cx, cy, 132, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.88)'; g.fill(); g.restore();
      this.aro(cx, cy, 132, { w: 12, color: ROJO, a0: -Math.PI / 2, a1: -Math.PI / 2 + Math.PI * 2 * (1 - f), op, halo: 0 });
      this.texto(String(3 - k), cx, cy + 8, { size: 210 * s, peso: 900, op, halo: 0 });
    }

    // ---- 1: profundidad (vista de atrás y de lado): la cadera de B pasa por debajo de la rodilla
    const tHasta = m(3, 'hasta'), tCad = m(3, 'cadera'), tRod = m(3, 'rodilla');
    const opL = ss(C1 + 0.05, C1 + 0.3, t) * (1 - ss(11.45, 11.75, t)); void tHasta;
    if (opL > 0) {
      const kW = Q.w('B', 'rodR'), hW = Q.w('B', 'cadR');
      if (kW && hW) {
        const a = Q.proy(new THREE.Vector3(kW.x, kW.y, kW.z + 0.12)), b = Q.proy(new THREE.Vector3(kW.x, kW.y, kW.z - 0.7));
        const debajo = hW.y < kW.y, col = debajo ? VERDE : ROJO;
        this.trazo([[a.x, a.y], [b.x, b.y]], { w: 8, color: col, op: opL, guion: [26, 18], cap: 'butt' });
        const pk = Q.proy(kW), ph = Q.proy(hW);
        this.punto(pk.x, pk.y, 15, { color: TINTA, centro: '#ffffff', op: opL });
        const opH = opL * ss(tCad - 0.1, tCad + 0.1, t);
        this.punto(ph.x, ph.y, 15, { color: col, centro: '#ffffff', op: opH });
        this.texto('CADERA', ph.x, ph.y + 58, { size: 40, op: opH, color: col });
        this.texto('RODILLA', pk.x - 10, pk.y - 54, { size: 40, op: opL * ss(tRod - 0.25, tRod, t), alin: 'right' });
        if (debajo) this.check(ph.x + 95, ph.y + 4, 84, { k: ss(tRod, tRod + 0.3, t), op: opL });
      }
    }

    // ---- 2: rodillas hacia dentro (de frente)
    const tDonde = m(5, 'donde');
    const opR = vent(13.45, 0.25, T.tMeten - 0.1, 0.2);
    const opIn = vent(T.tMeten - 0.05, 0.2, T.tEmp - 0.05, 0.15);
    const opOut = vent(T.tEmp, 0.2, tDonde - 0.05, 0.25);
    const opPie = vent(tDonde, 0.25, T.tTer - 0.3, 0.3);
    if (opR + opIn + opOut + opPie > 0) {
      const kL = Q.p('B', 'rodFL'), kR = Q.p('B', 'rodFR');
      if (kL && kR) {
        const pul = 1 + 0.08 * Math.sin((t - 13.45) * 9);
        for (const k of [kL, kR]) this.aro(k.x, k.y, 62 * pul, { w: 10, color: ROJO, op: opR });
        const mx = (kL.x + kR.x) / 2, yTop = Math.min(kL.y, kR.y) - 60;     // entre las rodillas, a su altura (no en la entrepierna)
        if (opR > 0) this.texto('?', mx, yTop, { size: 150, peso: 900, color: ROJO, op: opR });
        for (const k of [kL, kR]) {
          const sg = Math.sign(k.x - mx) || 1, ki = ss(T.tMeten - 0.05, T.tMeten + 0.3, t), ko = ss(T.tEmp, T.tEmp + 0.35, t);
          this.flecha(k.x + sg * 250, k.y, k.x + sg * mix(250, 78, ki), k.y, { color: ROJO, op: opIn, w: 18, punta: 52 });
          // verdes: desde dentro, empujando cada rodilla hacia fuera (caben siempre en el cuadro)
          const largo = Math.min(200, Math.abs(k.x - mx) - 30), cola = k.x - sg * largo;
          if (largo > 60) this.flecha(cola, k.y, mix(cola, k.x - sg * 30, ko), k.y, { color: VERDE, op: opOut, w: 18, punta: 52 });
        }
        this.cruz(mx, yTop, 110, { k: ss(T.tMeten, T.tMeten + 0.3, t), op: opIn });
        if (opPie > 0) {
          const pL = Q.p('B', 'puntaL'), pR = Q.p('B', 'puntaR');
          for (const [k, p] of [[kL, pL], [kR, pR]]) if (p) {
            const kk = ss(tDonde, tDonde + 0.45, t);
            this.trazo([[k.x, k.y], [mix(k.x, p.x, kk), mix(k.y, p.y, kk)]], { w: 10, color: VERDE, op: opPie, guion: [24, 14], cap: 'butt' });
            this.punto(p.x, p.y, 12, { color: VERDE, op: opPie * ss(0.8, 1, kk) });
          }
          this.check(mx, yTop, 110, { k: ss(T.tPies - 0.1, T.tPies + 0.25, t), op: opPie });
        }
      }
    }

    // ---- 3: la punta del pie (rótulos de la pared) · «Sí» · frenar → cadera y espalda baja
    this.paredB(t, Q, T, m(6, 'punta'), false);
    const tCadera = m(7, 'cadera');
    const opC = vent(tCadera - 0.1, 0.25, T.tPerf - 0.3, 0.3);
    if (opC > 0) {
      const ph = Q.p('B', 'cadR');
      if (ph) { const pul = 1 + 0.1 * Math.sin((t - tCadera) * 10); this.aro(ph.x, ph.y, 54 * pul, { w: 11, color: AMBAR, op: opC }); this.texto('+ CARGA', ph.x + 74, ph.y + 74, { size: 42, color: AMBAR, alin: 'left', op: opC }); }
    }
    const opE = vent(T.tEsp + 0.05, 0.3, T.tPerf - 0.3, 0.3);
    if (opE > 0) { const p = Q.p('B', 'lumbarR'); if (p) this.etiqueta('ESPALDA BAJA', p.x, p.y, p.x + (p.x < W / 2 ? 190 : -190), p.y - 170, { op: opE, color: AMBAR, size: 46 }); }

    // ---- la perfecta: guías (de frente), plomada (de lado), lista y nombres de los músculos
    const tPies8 = m(8, 'pies'), tHom = m(8, 'hombros'), tMedio = m(8, 'medio');
    const opG = vent(tPies8 - 0.05, 0.3, T.tBarra - 0.1, 0.3);
    if (opG > 0) for (const s of ['L', 'R']) {
      const a = Q.p('B', 'hombro' + s), b = Q.p('B', 'pie' + s);
      if (a && b) { const k = ss(tPies8, tHom + 0.3, t); this.trazo([[a.x, a.y], [a.x, mix(a.y, b.y, k)]], { w: 8, color: VERDE, op: opG, guion: [22, 14], cap: 'butt' }); this.punto(a.x, a.y, 11, { color: VERDE, op: opG }); if (k > 0.95) this.punto(b.x, b.y, 11, { color: VERDE, op: opG }); }
    }
    const opPl = vent(T.tBarra + 0.1, 0.3, T.tAbd + 0.5, 0.35);
    if (opPl > 0) {
      const bw = Q.w('B', 'barraFin'), mw = Q.w('B', 'medioR');
      if (bw && mw) {
        const a = Q.proy(bw), b = Q.proy(new THREE.Vector3(bw.x, 0, mw.z)), k = ss(T.tBarra + 0.1, tMedio + 0.2, t);
        this.trazo([[a.x, a.y], [mix(a.x, b.x, k), mix(a.y, b.y, k)]], { w: 8, color: VERDE, op: opPl });
        this.punto(a.x, a.y, 14, { color: VERDE, centro: '#ffffff', op: opPl });
        if (k > 0.95) { this.punto(b.x, b.y, 14, { color: VERDE, centro: '#ffffff', op: opPl }); this.texto('MEDIO DEL PIE', b.x + 34, b.y - 66, { size: 34, color: VERDE, alin: 'left', op: opPl * ss(tMedio, tMedio + 0.3, t) }); }
      }
    }
    this.lista(t, T);
    const corte2 = t < C2 ? 1 : 0;        // lo de B se va con el corte al plano de los dos
    const opEsp = ss(T.tSin + 0.1, T.tSin + 0.4, t) * corte2;
    if (opEsp > 0) {
      const a = Q.p('B', 'espaldaA'), b = Q.p('B', 'espaldaB');
      if (a && b) { const k = ss(T.tSin + 0.1, T.tSin + 0.6, t); this.trazo([[a.x, a.y], [mix(a.x, b.x, k), mix(a.y, b.y, k)]], { w: 12, color: VERDE, op: opEsp }); }
    }
    // nombres: el glúteo arriba a la izquierda; el cuádriceps abajo a la derecha (arriba está el disco)
    const opM = ss(T.tAbajo + 0.1, T.tAbajo + 0.4, t) * corte2;
    if (opM > 0) {
      const etq = [['CUÁDRICEPS', 'cuadR', PALIDO, T.tAbajo + 0.15, -1], ['GLÚTEO MAYOR', 'gluteoR', ROJO, T.tAbajo + 0.45, 1]];
      for (const [s, n, col, a, lado] of etq) {
        const p = Q.p('B', n); if (!p) continue;
        const op = opM * ss(a, a + 0.25, t);
        const ancho = this.medir(s, 42, 800, 1) + 20;
        if (lado < 0) this.etiqueta(s, p.x, p.y, Math.max(p.x + 60, W - 40 - ancho), p.y + 200, { op, color: col, size: 42 });
        else this.etiqueta(s, p.x, p.y, Math.max(p.x - 230, 40 + ancho), p.y - 130, { op, color: col, size: 42 });
      }
    }

    // ---- ¿cuántas has acertado?
    const opS = vent(T.tCuant, 0.25, m(9, 'Mándaselo') + 0.1, 0.3);
    if (opS > 0) this.texto('¿ ? / 3', W / 2, 410, { size: 170, peso: 900, op: opS, esp: 4 });
    // ---- «a medias» (A)
    const tMed = m(9, 'medias');
    const opMed = vent(tMed - 0.12, 0.2, FIN - 0.6, 0.3);
    if (opMed > 0) { const p = Q.p('A', 'cadL'); if (p) this.etiqueta('A MEDIAS', p.x, p.y, Math.max(p.x - 40, 300), p.y + 230, { op: opMed, color: ROJO, size: 54 }); }

    // ---- la tapa de los cortes: el disco que cruza por delante del objetivo tapa también todo lo de la escena (rótulos, tarjetas, lista)
    const tp = Q.tapa && Q.tapa();
    if (tp) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const c of tp) { g.beginPath(); g.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2); g.fill(); } g.restore(); }
    this.cabecera(t, T, tCual);
    this.tex.needsUpdate = true;
  }

  // ---- cabecera: el nombre del ejercicio siempre arriba (encima de todo, también de la tapa)
  cabecera(t, T, tCual) {
    const m = marca;
    this.texto('SENTADILLA CON BARRA', W / 2, 132, { size: 70, peso: 900, esp: 3 });
    // segunda línea: semanas (al principio y al cerrar el bucle) → pregunta 1/3, 2/3, 3/3 → la perfecta
    const nSem = t < 0.45 ? 1 : Math.min(10, 1 + Math.floor((t - 0.45) / 0.1));
    const opSem = Math.max(1 - ss(tCual - 0.35, tCual, t), ss(FIN - 0.6, FIN - 0.2, t));
    const finBucle = t > FIN - 1;
    const semTxt = finBucle ? 'SEMANA 1' : nSem === 10 ? '10 SEMANAS' : `SEMANA ${nSem}`;
    if (opSem > 0) this.pastilla(semTxt, W / 2, 232, { size: 40, op: opSem, fondo: nSem === 10 && !finBucle ? ROJO : TINTA });
    const preg = [[tCual, '1 / 3'], [T.tSeg, '2 / 3'], [T.tTer, '3 / 3'], [T.tPerf - 0.1, 'LA PERFECTA']];
    for (let i = 0; i < preg.length; i++) {
      const a = preg[i][0], b = i + 1 < preg.length ? preg[i + 1][0] : T.tCuant;
      const op = ss(a, a + 0.25, t) * (1 - ss(b - 0.05, b + 0.15, t));
      if (op <= 0) continue;
      const pop = 1 + 0.25 * (1 - ss(a, a + 0.3, t));
      const txt = i < 3 ? `PREGUNTA ${preg[i][1]}` : '✓  LA PERFECTA';
      this.pastilla(txt, W / 2, 232, { size: 40 * pop, op, fondo: i < 3 ? TINTA : VERDE });
    }
  }

  tarjeta(letra, x, y, v, llen, o) {
    const g = this.g, op = o.op ?? 1, w = 344, h = 92, x0 = x - w / 2;
    g.save(); g.globalAlpha = op * (1 - 0.35 * (o.apagado || 0));
    g.shadowColor = 'rgba(0,0,0,0.14)'; g.shadowBlur = 22; g.shadowOffsetY = 6;
    g.beginPath(); g.roundRect(x0, y - h / 2, w, h, 26); g.fillStyle = 'rgba(255,255,255,0.93)'; g.fill();
    g.restore();
    const ok = (o.ok || 0) > 0.2, pop = 1 + 0.2 * Math.sin(Math.PI * (o.pulso || 0));
    this.insignia(letra, x0 + 48, y, 32 * pop, { op, fondo: ok ? VERDE : '#ffffff', color: ok ? '#ffffff' : TINTA, borde: ok ? VERDE : TINTA });
    const bx = x0 + 94, bw = 118;
    g.save(); g.globalAlpha = op;
    g.beginPath(); g.roundRect(bx, y - 16, bw, 32, 16); g.fillStyle = '#e6e2dd'; g.fill();
    const f = (v / 7.2) * llen;
    if (f > 0.001) { g.beginPath(); g.roundRect(bx, y - 16, Math.max(32, bw * f), 32, 16); g.fillStyle = ROJO; g.fill(); }
    g.restore();
    const txt = llen < 0.02 ? '?' : '+' + (v * llen).toFixed(1).replace('.', ',') + ' %';
    this.texto(txt, bx + bw + 14, y + 2, { size: llen < 0.02 ? 52 : 38, peso: 900, alin: 'left', op: op * (1 - 0.35 * (o.apagado || 0)), halo: 0, color: llen < 0.02 ? TINTA : (letra === 'B' ? ROJO : TINTA) });
  }

  // pared de luz en la vertical de la punta del pie de B (3D) y su rótulo (2D)
  paredB(t, Q, T, tPunta, en3d) {
    const tRodilla6 = marca(6, 'rodilla');
    const opA = ss(tRodilla6 - 0.2, tRodilla6 + 0.3, t) * (1 - ss(T.tSi + 0.35, T.tSi + 0.75, t));    // la pregunta (roja → verde con «Sí»)
    const verde = ss(T.tSi, T.tSi + 0.15, t);
    const opF = ss(T.tFren - 0.15, T.tFren + 0.2, t) * (1 - ss(T.tPerf - 0.5, T.tPerf - 0.1, t));        // frenar (roja otra vez)
    const op = Math.max(opA, opF);
    const pL = Q.w('B', 'puntaL'), pR = Q.w('B', 'puntaR');
    if (op <= 0.003 || !pL || !pR) { if (en3d) this.pared.visible = this.borde.visible = false; return; }
    const z = Math.max(pL.z, pR.z), xc = (pL.x + pR.x) / 2, ancho = Math.abs(pL.x - pR.x) + 0.5;
    const kv = opF > opA ? 0 : verde;
    if (en3d) {
      this.pared.visible = this.borde.visible = true;
      this.pared.position.set(xc, 0.5, z); this.pared.scale.set(ancho, 1.0, 1);
      this.borde.position.set(xc, 0.004, z); this.borde.scale.set(ancho, 1, 1);
      const col = new THREE.Color(0xff3020).lerp(new THREE.Color(0x20c060), kv);
      this.pared.material.color.copy(col); this.borde.material.color.copy(col);
      this.pared.material.opacity = 0.32 * op; this.borde.material.opacity = op; this.borde.material.transparent = true;
      return;
    }
    // rótulo en el canto de la pared más cercano a la cámara, a media altura (dentro de la zona segura)
    const e0 = Q.proy(new THREE.Vector3(xc - ancho / 2, 0.42, z)), e1 = Q.proy(new THREE.Vector3(xc + ancho / 2, 0.42, z));
    const e = e0.z < e1.z ? e0 : e1, mitad = this.medir('PUNTA DEL PIE', 38, 800, 1) / 2 + 30;
    this.texto('PUNTA DEL PIE', cl(e.x, mitad, W - mitad), Math.min(e.y, 1240), { size: 38, esp: 1, op: opA * ss(tPunta - 0.1, tPunta + 0.2, t), color: kv > 0.5 ? VERDE : ROJO });
    if (verde > 0 && opA > 0) { const pk = Q.p('B', 'rodFR'); if (pk) this.check(pk.x - 110, pk.y - 100, 100, { k: ss(T.tSi, T.tSi + 0.3, t), op: opA }); }
  }

  lista(t, T) {
    const m = marca;
    const items = [['Pies al ancho de hombros', m(8, 'pies'), m(8, 'hombros')], ['Barra sobre el medio del pie', m(8, 'barra'), m(8, 'pie')],
      ['Abdomen duro', m(8, 'abdomen'), m(8, 'duro')], ['Hasta abajo', m(8, 'hasta'), m(8, 'abajo')], ['Sin redondear la espalda', m(8, 'sin'), m(8, 'espalda')]];
    const op = ss(items[0][1] - 0.15, items[0][1] + 0.05, t) * (t < C2 ? 1 : 0);     // la tarjeta entra con su primera línea (no vacía)
    if (op <= 0) return;
    // en la franja de los subtítulos (los de esta frase no se ponen): la tarjeta crece hacia arriba desde 1.540 px (por encima de lo que
    // tapa Instagram); cada punto nuevo entra abajo y empuja a los demás
    const g = this.g, x0 = 160, dy = 56, w = 760, base = 1540;
    const ks = items.map(it => ss(it[1] - 0.12, it[1] + 0.1, t));
    const nA = Math.max(1, ks.reduce((a, b) => a + b, 0)), top = base - 28 - dy * nA;
    g.save(); g.globalAlpha = op * 0.94; g.shadowColor = 'rgba(0,0,0,0.12)'; g.shadowBlur = 24; g.shadowOffsetY = 6;
    g.beginPath(); g.roundRect(x0 - 28, top, w + 56, base - top, 22); g.fillStyle = '#ffffff'; g.fill(); g.restore();
    items.forEach(([s, a, b], i) => {
      const k = ks[i]; if (k <= 0) return;
      const y = top + 14 + dy / 2 + i * dy, kc = ss(b - 0.05, b + 0.25, t);
      g.save(); g.globalAlpha = op * k;
      g.beginPath(); g.roundRect(x0, y - 19, 38, 38, 9); g.lineWidth = 4.5; g.strokeStyle = kc > 0.5 ? VERDE : '#9a9690'; g.stroke();
      if (kc > 0) { g.fillStyle = `rgba(21,146,74,${0.14 * kc})`; g.fill(); }
      g.restore();
      if (kc > 0) this.check(x0 + 19, y + 2, 34, { k: kc, op: op * k, halo: 0, w: 6 });
      this.texto(s, x0 + 60, y + 2, { size: 36, peso: 800, alin: 'left', op: op * k, halo: 0, color: TINTA });
    });
  }

  render(renderer) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(this.escena, this.camara); renderer.autoClear = ac; }
}
