// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: sin rótulos en el 3D (los subtítulos de la voz se ponen al montar, en Impact)
function buildHudPlan() { HFONT = MONO; HW = [700, 400]; }
function hudAt(t) { hudBegin(); }
window.labelsAt = function (t) { frame(t); return { p: [], h: [], k: [] }; };
