// ---------------------------------------------------------------- «Intento 200»: EL CONTADOR de arriba («INTENTO» y el número) y la frase final.
function buildHudPlan() { HFONT = MONO; }
function attemptAt(t) { const sh = shotAt(t), u = t - (sh.t0 ?? 0); const n = typeof sh.n === 'function' ? sh.n(u) : (sh.n ?? 1); return sh.tau && sh.pop !== false && sh.tau(u) < 0 ? n - 1 : n; }
const PHRASE = ['EL INTENTO 200', 'SOLO LO VE QUIEN HACE', 'LOS 199 ANTERIORES.'], PH0 = 24.25;
function hudAt(t) { hudBegin(); const n = attemptAt(t); hg.save(); hg.textAlign = 'center'; hg.textBaseline = 'middle';
  const cA = 1 - ss(clamp((t - (PH0 - 0.35)) / 0.3)); hg.globalAlpha = cA;
  // al clavar el 200, el número late y se vuelve dorado un momento
  const land = 22.0 + (SK.tL - 0.78), pk = clamp(1 - Math.abs(t - land - 0.12) / 0.35), sc = 1 + 0.22 * pk * pk;
  hg.shadowColor = 'rgba(0,0,0,0.75)'; hg.shadowBlur = 18; hg.fillStyle = '#F4EFE6';
  if (cA > 0) { hg.letterSpacing = '14px'; hfont(38); hg.fillText('INTENTO', W / 2 + 7, 236);
    hg.save(); hg.translate(W / 2 + 2, 330); hg.scale(sc, sc); hg.letterSpacing = '4px'; hfont(132); if (n === 200 && t > land) hg.fillStyle = `rgb(${244},${Math.round(lerp(239, 206, Math.min(1, (t - land) * 3)))},${Math.round(lerp(230, 110, Math.min(1, (t - land) * 3)))})`;
    hg.fillText(String(n), 0, 0); hg.restore(); }
  const pA = ss(clamp((t - PH0) / 0.35)); if (pA > 0) { hg.save(); hg.globalAlpha = pA * 0.55; hg.shadowBlur = 0; const gr = hg.createLinearGradient(0, 120, 0, 560); gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); hg.fillStyle = gr; hg.fillRect(0, 120, W, 440); hg.restore(); hg.globalAlpha = pA; hg.fillStyle = '#F6F1E8'; hg.letterSpacing = '6px'; hfont(54); PHRASE.forEach((l, i) => hg.fillText(l, W / 2 + 3, 250 + i * 72 + (1 - pA) * 12)); }
  hg.restore(); }
window.labelsAt = function (t) { frame(t); return { p: [], h: [], k: [] }; };
