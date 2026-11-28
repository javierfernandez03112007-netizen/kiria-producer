// ---------------------------------------------------------------- «Intento 200»: EL CONTADOR de arriba («INTENTO» y el número) y la frase final.
function buildHudPlan() { HFONT = MONO; }
function attemptAt(t) { const sh = shotAt(t); return sh.n ?? 1; }
function hudAt(t) { hudBegin(); const n = attemptAt(t); hg.save(); hg.textAlign = 'center'; hg.textBaseline = 'middle';
  hg.shadowColor = 'rgba(0,0,0,0.75)'; hg.shadowBlur = 18; hg.fillStyle = '#F4EFE6';
  hg.letterSpacing = '14px'; hfont(38); hg.fillText('INTENTO', W / 2 + 7, 236);
  hg.letterSpacing = '4px'; hfont(132); hg.fillText(String(n), W / 2 + 2, 330); hg.restore(); }
window.labelsAt = function (t) { frame(t); return { p: [], h: [], k: [] }; };
