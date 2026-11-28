// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: LAS FRASES de arriba (monoespaciada, mayúsculas, blanca; cambian con la historia)
function buildHudPlan() { HFONT = MONO; HW = [700, 400]; }
const LINES = [
  [0.0, 3.5, ['¿Y SI TU DINERO', 'CADUCARA?']],
  [3.6, 7.15, ['CADA MES SIN GASTARLO', 'PIERDE UN 1 %.']],
  [7.25, 10.5, ['AUSTRIA, 1932.', 'UN PUEBLO LO HIZO.']],
  [10.6, 15.5, ['NADIE LO GUARDABA.', 'TODOS LO GASTABAN.']],
  [15.6, 19.5, ['ARREGLARON CALLES,', 'LUCES Y UN PUENTE.']],
  [19.6, 22.5, ['EL PARO BAJÓ.', 'EN EL PAÍS, SUBÍA.']],
  [22.6, 25.5, ['1933:', 'LO PROHIBIERON.']],
  [25.6, 29.2, ['¿AHORRAR ES BUENO PARA TI…', 'Y MALO PARA TODOS?']],
];
function hudAt(t) { hudBegin(); hg.save(); hg.textAlign = 'center'; hg.textBaseline = 'middle'; hg.letterSpacing = '7px';
  { hg.save(); hg.shadowBlur = 0; const gr = hg.createLinearGradient(0, 150, 0, 470); gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); hg.fillStyle = gr; hg.fillRect(0, 150, W, 320); hg.restore(); }
  for (const [a, b, L] of LINES) { const k = Math.min(ss(clamp((t - a) / 0.22)), 1 - ss(clamp((t - b + 0.18) / 0.18))); if (k <= 0) continue;
    hg.globalAlpha = k; hg.shadowColor = 'rgba(0,0,0,0.9)'; hg.shadowBlur = 18; hg.fillStyle = '#F2F2F2'; const fs = L[0].length > 22 ? 40 : 46; hfont(fs);
    L.forEach((s, i) => hg.fillText(s, W / 2 + 3, 262 + i * (fs + 20) + (1 - k) * 8)); }
  hg.restore(); }
window.labelsAt = function (t) { frame(t); return { p: [], h: [], k: [] }; };
