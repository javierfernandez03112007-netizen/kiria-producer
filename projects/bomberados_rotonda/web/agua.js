// EL AGUA: el chorro del cañón del techo, del camión a las dos ventanas (las barre: primero la de la derecha, luego la otra). El cañón apunta por donde sale el agua.
//   const A = await makeAgua(THREE, R, ctx) → { G, set(t, cam) }      TODO es función pura de t. Va detrás del camión (lee su cañón, ya colocado)
import { makeChorro } from './chorro.js';
import { sm, mx } from './estado.js';
import { VEN, CASA } from './sitios.js';
export async function makeAgua(THREE, R, { S, M }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(), d = V(0, 0, 0), TB = S.TB; G.name = 'agua';
  const CH = makeChorro(THREE, { origen: V(1.3, 3.4, -16), destino: V(VEN[0].x, VEN[0].y, CASA.z1), grosor: 1.15, suelo: 0, calor: 0.22, viento: V(0.5, 0.2, 0.2) }); G.add(CH.G);
  function set(t, cam) {
    const k = S.agua(t), c = S.cuento(t), K = M.camion, ver = k > 0.004 && K && K.canon; G.visible = !!ver; if (!K || !K.canon) return;
    const ap = c < 0 ? 0 : sm(TB.agua - 0.9, TB.agua - 0.1, c) * (1 - sm(TB.vuelve - 1, TB.vuelve, c)); if (ap <= 0) return;
    const des = V(...S.blanco(t)); for (let i = 0; i < 2; i++) { CH.mover(K.boca(), des); d.copy(CH.dir).applyQuaternion(K.caja.getWorldQuaternion(new THREE.Quaternion()).invert()); K.canon.rotation.set(0, Math.atan2(-d.z, d.x) * ap, mx(0.16, Math.asin(Math.max(-1, Math.min(1, d.y))), ap)); K.canon.updateMatrixWorld(true); }
    if (!ver) return; CH.mover(K.boca(), des); CH.update(t, cam, { k, gotas: 0, vapor: 0.5 * S.vapor(t) });
  }
  void R; return { G, set };
}
