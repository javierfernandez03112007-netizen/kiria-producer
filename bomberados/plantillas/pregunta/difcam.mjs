// Qué fotogramas cambian al tocar la cámara cuando el render ya está en marcha (o hecho): así se repiten solo esos.
// Uso: node bomberados/plantillas/pregunta/difcam.mjs projects/<p> <commit del render>      → tramos [A, B) a 60 fps que hay que volver a pedir
// Las costuras caen donde las dos cámaras coinciden. Solo mira la cámara: si se ha tocado la escena, los tramos son los de la escena.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const [P, REV] = process.argv.slice(2), W = path.resolve(P), rel = path.relative(process.cwd(), W), V = (x, y, z) => ({ x, y, z });
const J = f => JSON.parse(fs.readFileSync(path.join(W, f))), tmp = path.join(W, 'web', `_prueba_camara_${process.pid}.js`);
fs.writeFileSync(tmp, execFileSync('git', ['show', `${REV}:${rel}/web/camara.js`]));
try {
  const E = await import(path.join(W, 'web/estado.js')), A = await import(tmp), B = await import(path.join(W, 'web/camara.js'));
  const T = E.tiemposDe(J('tiempos.json'), J('video.json')), S = E.makeEstado(T), a = A.keysCamara(T, S.TB, S, V), b = B.keysCamara(T, S.TB, S, V);
  const fin = Math.floor((J('tiempos.json').at(-1).end + (J('video.json').cola ?? 0)) * 60);
  const N = Number(process.env.N || fin), r = []; let ini = null;
  for (let i = 0; i <= N; i++) {
    const p = A.toma(a, i / 60), q = B.toma(b, i / 60), d = i === N ? 0 : Math.hypot(...p.p.map((x, j) => x - q.p[j])) + Math.hypot(...p.f.map((x, j) => x - q.f[j])) + Math.abs(p.fov - q.fov);
    if (d > 1e-6) ini ??= i; else if (ini !== null) { r.push([ini, i]); ini = null; }
  }
  console.log(`de ${N} fotogramas cambian ${r.reduce((s, x) => s + x[1] - x[0], 0)}:`, r.map(x => `${x[0]}–${x[1]}`).join(' · ') || 'ninguno');
} finally { fs.unlinkSync(tmp); }
