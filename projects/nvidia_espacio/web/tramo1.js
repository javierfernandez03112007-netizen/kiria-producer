// «IA en el espacio» · TRAMO DE LAS FRASES 1, 2 Y 3 (contrato de main.js):
//   1 «Nvidia ha hecho un superordenador de IA… para el espacio.»
//   2 «Setenta y dos chips de IA, en una caja de media tonelada.»
//   3 «Y su gran problema lo entiendes con tu termo.»
// desde 0 hasta F[4][0] − 0,1 (la cámara acaba dentro de la boca del termo, en negro; tramo4.js sale del negro).
//
// EL MUNDO: en órbita a 520 km sobre Madrid, de noche, mirando al este, justo antes del amanecer (tramo8.js vuelve aquí: bucle). El Sol está 23° por debajo del
// horizonte (desde 520 km el borde de la Tierra está a −22,4°): delante, el borde de la Tierra con su línea fina naranja y azul.
//   · 0,0: el armario de centro de datos (armario.js) flota delante, de pie, girando muy despacio, con las puertas abiertas y los cables
//     ondeando como algas; la cámara ya se le acerca.
//   · desde 0,1 s hasta «superordenador»: los 72 chips se encienden en ola, de arriba abajo.
//   · «espacio»: el Sol asoma por el borde de la Tierra detrás del armario (destello) y lo tiñe de oro.
//   · «Setenta y dos chips»: la cámara entra entre las bandejas; los chips destellan uno a uno con el contador 0 → 72.
//   · «caja»: sale hacia atrás y el armario se pliega en la caja (un tercio); su silueta de antes queda en líneas finas («1/3»).
//   · «media tonelada»: «• KYBER GALAXY · ≈ 500 KG».
//   · «problema»: entra el termo (termo.js) dando vueltas lentas y se queda junto a la caja.
//   · «termo»: el tapón se desenrosca y se va girando; la cámara se mete por la boca negra (negro hasta tramo4.js).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R2D = THREE.MathUtils.degToRad;
export const tramo = { nombre: 'tramo1 (frases 1–3: el armario, la caja y el termo)', desde: () => -1, hasta: (M, F) => F[4][0] - 0.1 };

let K, M, F, Q1;
let Y_BANDEJAS = null;                            // altura de las 18 bandejas de GPU del armario (para seguir la onda del contador)
const ALT = 520;
export const RELLENO = 1.4;                     // luz de relleno de nucleo.js (tramo8.js acaba con la misma: bucle)
// el Sol: 23° por debajo del horizonte; asoma en «espacio» y sigue subiendo despacio
function solEn(t) {
  const el = -23.4 + 1.85 * K.sm(t, M.ia - 0.1, M.espacio + 0.35) + 2.2 * K.sm(t, M.espacio + 0.35, F[4][0]);
  return K.solDir(8, el);
}
// giro del armario: de pie, girando muy despacio sobre sí mismo, algo inclinado (flota)
function giroArmario(t) {
  const e = new THREE.Euler(R2D(4) * Math.sin(t * 0.7), R2D(-28) + t * 0.16, R2D(6) + R2D(2) * Math.sin(t * 0.5), 'YXZ');
  return new THREE.Quaternion().setFromEuler(e);
}

export async function preparar(k) {
  K = k; M = K.M; F = K.F;
  Q1 = K.T.giro(-3.7, 40.4, -90);               // debajo, Madrid de noche; el este hacia −z (donde amanece), el norte hacia −x
}
// las primeras claves de la cámara (también las usa tramo8.js para acabar en este mismo encuadre: bucle). La de −3,2 solo sirve para que
// el final llegue a este encuadre todavía en movimiento.
function KS_INI() {
  return [
    // desde arriba (≈ 20° hacia abajo) y mirando hacia donde va a salir el Sol: el borde de la Tierra pasa justo por detrás del armario
    // (mitad contra la noche, mitad contra el cielo) y en «espacio» el Sol asoma junto a su canto derecho
    [-3.2, -0.57, 3.47, 9.38, 0.0, 0.05, 0, 33],
    [-0.5, -0.43, 2.62, 7.03, 0.0, 0.05, 0, 33],
    [M.ia, -0.37, 2.27, 6.1, 0.0, 0.05, 0, 33],
    [M.espacio + 0.4, -0.27, 2.02, 5.25, 0.05, 0.1, 0, 33],
  ];
}
// ---- para tramo8.js: el mundo del principio, la cámara de las primeras claves (t ≤ M.ia: no dependen de las piezas) y el armario
export const mundo1 = () => ({ Q: Q1, P0: V(0, K.RT + ALT, 0), ALT });
export const camaraIni = t => K.claves(KS_INI(), t);
export const solIni = t => solEn(t);
export const giroIni = t => giroArmario(t);

export function dirige(t, r, k) {
  K = k;
  const { sm, cl, lerp, eio, et, cartel, claves, ventana } = K;
  const A = K.P.armario, Tm = K.P.termo;
  r.P0 = V(0, K.RT + ALT, 0); r.Q = Q1; r.SOL = solEn(t); r.luces = 1;
  r.sombra = { centro: V(0, 0, 0), radio: 2.2, sesgo: t > M.problema - 0.6 ? 0.0025 : 0.006 };
  r.mb = 6;
  r.negro = sm(t, -0.2, 0.12);
  r.relleno = RELLENO;                           // (a contraluz del amanecer el armario era una silueta negra)

  // ---- tiempos
  const tCaja = M.caja - 0.05, tPliegaFin = M.caja + 1.25;
  const tTermo = M.problema - 0.35;              // entra el termo
  const tBoca = M.termo + 0.25;                  // empieza la zambullida
  const tNegro = tramo.hasta(M, F) - 0.04;       // cruza la boca: negro (2–3 fotogramas antes de tramo4.js)
  // con el termo la cámara mira hacia abajo: las luces de las ciudades, tan cerca, serían manchas naranjas enormes
  r.luces = 1 - 0.97 * sm(t, M.problema - 0.4, M.problema + 0.2);

  // ---- el armario
  const qa = giroArmario(t);
  if (A) {
    A.grupo.visible = true; A.grupo.quaternion.copy(qa);
    if (!Y_BANDEJAS && A.anclas && A.anclas.contando) {
      Y_BANDEJAS = [];
      for (let i = 0; i < 18; i++) { A.set({ contados: i * 4 + 2 }); Y_BANDEJAS.push(A.anclas.contando.y); }
    }
    // (desde el primer fotograma: con la ola en «superordenador», el primer segundo era el armario oscuro casi quieto y, con el final
    // apagado, el bucle pasaba 1,2 s a oscuras)
    const encendidos = 72 * sm(t, 0.1, M.superordenador + 0.6);
    const contados = 72 * cl((t - (M.setenta + 0.05)) / (M.chips + 0.75 - M.setenta));
    // (la puerta la cierra y la abre el propio pliegue: puertas se queda en 1)
    A.set({ encendidos, contados: t > M.setenta ? contados : 0, brillo: 1, puertas: 1, cables: t,
      pliegue: sm(t, tCaja, tPliegaFin), fantasma: sm(t, tPliegaFin - 0.25, tPliegaFin + 0.2) * (1 - sm(t, M.problema + 0.6, M.problema + 1.1)) });
  }
  const an = (n, d) => (A && A.anclas && A.anclas[n] ? A.anclas[n].clone() : d.clone()).applyQuaternion(qa);
  const cen = an('centro', V(0, 0, 0)), chipsA = an('chipsArriba', V(0, 0.8, 0.2)), caja = an('caja', V(0, 0, 0)), cajaA = an('cajaArriba', V(0, 0.38, 0));

  // ---- el termo: entra por la derecha dando vueltas y se queda junto a la caja, inclinado con la boca hacia la cámara
  const posT = V(0.95, 0.12, 0.55);
  let qt = new THREE.Quaternion();
  if (Tm && t > tTermo - 0.1) {
    const k = eio(cl((t - tTermo) / 1.3));
    const desde = V(3.6, 0.9, -0.4);
    const p = desde.clone().lerp(posT, k);
    const giro = (1 - k) * 5.5 + t * 0.25;
    qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(R2D(lerp(70, 38, k)), giro, R2D(lerp(-40, -22, k)), 'XYZ'));
    Tm.grupo.visible = true; Tm.grupo.position.copy(p); Tm.grupo.quaternion.copy(qt);
    // (boca 1: por dentro negro del todo para la zambullida; el tapón se va hacia la derecha de la cámara)
    Tm.set({ tapon: sm(t, M.termo - 0.15, M.termo + 0.75), taponRumbo: 0.4, corte: 0, termicoCafe: 0.92, boca: sm(t, tBoca - 0.5, tBoca + 0.1), olas: t });
  }
  const ejeT = V(0, 1, 0).applyQuaternion(qt);
  const boca = (Tm && Tm.anclas && Tm.anclas.boca ? Tm.anclas.boca.clone() : V(0, 0.16, 0)).applyQuaternion(qt).add(Tm ? Tm.grupo.position : posT);

  // ---- cámara (claves en metros, alrededor del armario; la Tierra delante)
  const KS = [
    ...KS_INI(),
    // «Setenta y dos chips»: entre las bandejas
    [M.chips, chipsA.x * 0.4 + 0.55, chipsA.y - 0.1, 2.0, chipsA.x * 0.5, chipsA.y - 0.25, chipsA.z * 0.4, 36],
    [M.chips + 0.8, chipsA.x * 0.4 + 0.3, chipsA.y - 0.55, 1.35, chipsA.x * 0.5, chipsA.y - 0.6, chipsA.z * 0.4, 38],
    // «caja»: hacia atrás mientras se pliega
    [M.caja + 0.35, 1.2, 0.2, 3.6, caja.x, caja.y, caja.z, 34],
    [M.tonelada, 1.5, 0.35, 3.3, caja.x, caja.y + 0.05, caja.z, 34],
    // «problema»: plano de los dos (la caja y el termo que llega)
    [M.problema + 0.4, 1.9, 0.45, 3.2, 0.45, 0.08, 0.2, 34],
    [tBoca, posT.x + 0.9, posT.y + 0.55, posT.z + 1.6, posT.x, posT.y + 0.05, posT.z, 34],
  ];
  // el tapón se va hacia la derecha de la cámara: taponRumbo va en los ejes del termo, así que se calcula con la cámara (de las claves,
  // antes de la zambullida) y el giro del termo en M.termo (fijo: el tapón no cambia de rumbo mientras se va)
  if (Tm && t > tTermo - 0.1) {
    const tc = M.termo, c = claves(KS, tc);
    const kc = eio(cl((tc - tTermo) / 1.3));
    const qc = new THREE.Quaternion().setFromEuler(new THREE.Euler(R2D(lerp(70, 38, kc)), (1 - kc) * 5.5 + tc * 0.25, R2D(lerp(-40, -22, kc)), 'XYZ'));
    const mC = new THREE.Matrix4().lookAt(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), V(0, 1, 0));
    const dl = V(1, 0, 0).applyMatrix4(new THREE.Matrix4().extractRotation(mC)).applyQuaternion(qc.invert());
    Tm.set({ tapon: sm(t, M.termo - 0.15, M.termo + 0.75), taponRumbo: Math.atan2(-dl.z, dl.x), corte: 0, termicoCafe: 0.92, boca: sm(t, tBoca - 0.5, tBoca + 0.1), olas: t });
  }
  let [px, py, pz, mx, my, mz, fov] = claves(KS, t);
  let p = V(px, py, pz), m = V(mx, my, mz);
  // «Setenta y dos chips»: la mirada baja con la onda del contador (de 36 a 72 va por las bandejas de abajo, que si no se quedan fuera);
  // la altura de la onda, promediada en ±0,24 s (entre las dos tandas de bandejas hay un hueco: sin promedio sería un salto); empieza
  // a seguirla pronto (con la cuenta aún arriba) para que no dé un tirón hacia abajo
  const wC = Y_BANDEJAS ? sm(t, M.setenta + 0.35, M.chips + 0.2) * (1 - sm(t, M.chips + 0.8, M.caja + 0.3)) : 0;
  if (wC > 0.001) {
    const yOnda = tt => {
      const c = 72 * cl((tt - (M.setenta + 0.05)) / (M.chips + 0.75 - M.setenta));
      const f = Math.min(17, Math.max(0, c / 4 - 0.5)), i0 = Math.floor(f), i1 = Math.min(17, i0 + 1);
      return lerp(Y_BANDEJAS[i0], Y_BANDEJAS[i1], f - i0);
    };
    let ys = 0; for (let j = -3; j <= 3; j++) ys += yOnda(t + j * 0.08); ys /= 7;
    const loc = A.anclas.chipsArriba.clone(); loc.y = ys;
    const yW = loc.applyQuaternion(qa).y;
    const dy = (yW + 0.04) - m.y;
    m.y += dy * wC; p.y += dy * wC * 0.75;
  }
  if (Tm && t > tBoca - 0.6) {
    // la zambullida: la cámara se pone en el eje del termo y entra por la boca. Acelera y no frena: cruza la boca (negro) a 0,04 s del
    // final del tramo, y tramo4.js sale del negro enseguida (con eio frenaba junto a la boca y quedaban 0,4 s de negro y un fundido)
    const ts = tBoca - 0.6, tb = tNegro, u = (t - ts) / (tb - ts), a = 0.5;
    const e = u < a ? u * u / (2 * a * (1 - a / 2)) : (u - a / 2) / (1 - a / 2);       // 0 → 1 en tb (y sigue, ya dentro)
    const kz = Math.min(e, 1.3);
    const dEje = 0.04 + (1.1 - 0.04) * (1 - kz);
    const pe = boca.clone().addScaledVector(ejeT, dEje), me = boca.clone().addScaledVector(ejeT, -0.4);
    const ka = sm(kz, 0.0, 0.55);
    p.lerp(pe, ka); m.lerp(me, ka); fov = lerp(fov, 40, ka);
    r.mb = 8;
  }
  K.camara(p, m, fov);
  K.rango(Math.max(0.05, p.distanceTo(m)));
  r.dof = null;
  if (t > tNegro) r.negro = 1 - sm(t, tNegro, tNegro + 0.03);

  // ---- rótulos
  if (t > M.setenta - 0.1 && t < M.caja + 0.2) {
    const op = ventana(t, M.setenta, M.caja - 0.15, 0.15);
    const n = Math.min(72, Math.floor(72 * cl((t - (M.setenta + 0.05)) / (M.chips + 0.75 - M.setenta))));
    cartel(r, { txt: String(n), sub: 'chips de IA', grande: true, y: 0.62, fr: 0.46, op });
  }
  if (t > tPliegaFin - 0.3 && t < M.problema + 1.0) {
    const op = ventana(t, tPliegaFin - 0.1, M.problema + 0.6, 0.2);
    et(r, { txt: '1/3', sub: 'del tamaño', ancla: cajaA.clone().add(V(0.0, 0.25, 0)), dy: 0.1, op: op * (1 - sm(t, M.media - 0.1, M.media + 0.1)), fr: 0.3 });
    et(r, { txt: 'KYBER GALAXY · ≈ 500 KG', ancla: cajaA, dy: 0.16, op: sm(t, M.media - 0.05, M.media + 0.15) * (1 - sm(t, M.problema + 0.3, M.problema + 0.6)), fr: 0.62, punto: true, linea: true });
  }
  return r;
}
