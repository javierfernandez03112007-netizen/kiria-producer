// LA LUZ de «Faltan tres piezas»: mañana de verano, el sol por detrás y a la izquierda de la cámara (el agua blanca y los letreros, de cara al sol).
// La usan la escena y todas las pruebas de los módulos: así cada pieza se ajusta con la luz de verdad. ACES con exposición 1,0.
//   const E = await ponLuz(R, THREE, renderer, scene, { fondo })   → { sol, dir, irradiancia, hdr, env, seguir(p), sombraTam(m) }
export const HDRI = 'kloofendal_48d_partly_cloudy', ROT = -2.7672672528837436;               // sol a 48° de altura, hacia (−0,62; +0,78) en (x, z)
export async function ponLuz(R, THREE, renderer, scene, o = {}) {
  R.prepararRenderer(renderer, { exposicion: 1.0 }); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const E = await R.entorno(renderer, scene, { hdri: HDRI, fondo: o.fondo ?? false, rotacion: ROT, intensidad: 0.62, sol: 1, recorte: 24, sombraTam: o.sombraTam ?? 46, sombraRes: 4096 });
  E.sombraTam = m => { const c = E.sol.shadow.camera; if (Math.abs(c.right - m / 2) < 0.01) return; c.left = c.bottom = -m / 2; c.right = c.top = m / 2; c.updateProjectionMatrix(); };
  E.seguir(new THREE.Vector3(0, 0, 9));
  return E;
}
