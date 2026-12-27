// Saca de la escena (web/estado.js, web/camara.js) los tiempos y curvas que necesita sfx_track.py, para que el sonido y la imagen sean la misma película. Uso: node tiempos_sfx.mjs  → JSON
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const AQUI = dirname(fileURLToPath(import.meta.url)), lee = f => JSON.parse(readFileSync(join(AQUI, f), 'utf8')), mod = f => import(pathToFileURL(join(AQUI, 'web', f)).href);
const E = await mod('estado.js'), C = await mod('camara.js'), M = await mod('sitios.js');
const T = E.tiemposDe(lee('tiempos.json'), lee('video.json')), S = E.makeEstado(T), V = (x, y, z) => ({ x, y, z }), { L, ...palabras } = T;
const PASO = 1 / 200, n = Math.ceil(T.end / PASO) + 1, r = { T: palabras, TB: S.TB, notas: S.notas, paso: PASO, curvas: { temblor: [], silba: [], cuento: [], edad: [], marcas: [] }, cam: null };
for (let i = 0; i < n; i++) { const t = Math.min(i * PASO, T.end - 1e-6); for (const k in r.curvas) r.curvas[k].push(+S[k](t).toFixed(5)); }
try { const K = C.keysCamara(T, S.TB, S, V); r.cam = []; for (let i = 0; i < n; i++) { const c = C.toma(K, Math.min(i * PASO, T.end)); r.cam.push([...c.p, ...c.f, c.fov].map(x => +x.toFixed(3))); } } catch (e) { r.cam = null; r.aviso = String(e); }
r.compa = M.COMPA || null; r.D = M.D;
console.log(JSON.stringify(r));
