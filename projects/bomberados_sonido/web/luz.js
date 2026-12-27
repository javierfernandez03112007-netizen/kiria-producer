// LA LUZ de «¡Ya ha explotado!»: mañana despejada, el sol alto por detrás y a la derecha del dron (que mira a +X): el bombero, de cara al dron, al sol; el hongo, iluminado por la derecha.
// La usan la escena y todas las pruebas de los módulos: así cada pieza se ajusta con la luz de verdad. ACES con exposición 1,0.
//   const E = await ponLuz(R, THREE, renderer, scene, { fondo })   → { sol, dir, irradiancia, hdr, env, seguir(p), sombraTam(m) }
// sol medido: [−0.498, 0.742, 0.449] (48° de altura)
export const HDRI = 'kloofendal_48d_partly_cloudy', ROT = window.ROT_LUZ ?? -1.78;
export async function ponLuz(R, THREE, renderer, scene, o = {}) {
  R.prepararRenderer(renderer, { exposicion: 1.0 }); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const E = await R.entorno(renderer, scene, { hdri: HDRI, fondo: o.fondo ?? false, rotacion: ROT, intensidad: 0.62, sol: 1, recorte: 24, sombraTam: o.sombraTam ?? 18, sombraRes: 4096 });
  E.sombraTam = m => { const c = E.sol.shadow.camera; if (Math.abs(c.right - m / 2) < 0.01) return; c.left = c.bottom = -m / 2; c.right = c.top = m / 2; c.updateProjectionMatrix(); };
  E.seguir(new THREE.Vector3(0, 0.8, -0.6));
  return E;
}
