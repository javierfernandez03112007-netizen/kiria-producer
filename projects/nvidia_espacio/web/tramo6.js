// «IA en el espacio» · TRAMO DE LAS FRASES 6 Y 7 (contrato de main.js):
//   6 «Pero en el vacío no hay aire que se lleve el calor: los chips son el café de tu termo.»
//   7 «Por eso despliega radiadores, como alas, que sueltan el calor en forma de luz invisible.»
// desde 0,9 s antes de «vacío» (la vista del millón de tramo4.js) hasta F[8][0] − 0,1 (tramo8.js).
//
//   · empujón: de la Tierra envuelta en el millón (34.000 km) a UNO de los puntos: nuestro satélite, hasta su caja (3 m).
//   · «vacío … aire»: la caja se vuelve de cristal y un barrido la pasa a cámara térmica: los chips trabajando (sin rótulo: ya lo dice
//     el subtítulo).
//   · «calor»: el calor no tiene quién se lo lleve y se amontona: el naranja crece hasta llenar la caja.
//   · «café … termo»: la caja se convierte (destello) en el termo cortado por la mitad, en térmico: el café naranja-blanco con los chips
//     dentro, la pared de dentro, el hueco de vacío (negro: «VACÍO») y la pared de fuera, fría (azul).
//   · frase 7: vuelve a ser la caja; los tubos se encienden y sacan el calor; «radiadores … alas»: se despliegan los dos radiadores y el
//     líquido caliente los recorre; «sueltan»: ondas rojas; «luz invisible»: el barrido devuelve la vista normal y quedan solo las ondas:
//     plano héroe del satélite entero sobre la línea del amanecer.
import * as THREE from 'three';
import * as T4 from './tramo4.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R2D = THREE.MathUtils.degToRad;
export const tramo = { nombre: 'tramo6 (frases 6–7: el calor, el termo y los radiadores)', desde: (M, F) => Math.min(F[6][0] - 0.1, M.vacio - 0.9), hasta: (M, F) => F[8][0] - 0.1 };

let K, M, F, W = null, VM = null, CH = null, ESC_T = 3.4;

export async function preparar(k) {
  K = k; M = K.M; F = K.F;
  // los 72 chips dentro del café del termo (en térmico, lo más caliente): cuadraditos sobre la cara del corte
  const g = new THREE.PlaneGeometry(1, 1);
  const mat = K.TM.material(0.99);
  CH = new THREE.InstancedMesh(g, mat, 72); CH.visible = false; CH.frustumCulled = false; CH.renderOrder = 5;
  K.scene.add(CH); K.HUDS.push(CH);              // (main.js los apaga antes de cada fotograma)
}
function mundo() { if (!W) { W = T4.mundo(); VM = T4.vistaMillon(); } return W; }

// coloca los 72 chips en el café del termo cortado (coordenadas locales del termo: eje +y; corte en el plano z = 0, mirando a +z)
function ponChips(Tm, op) {
  const c = Tm.anclas && Tm.anclas.cafe ? Tm.anclas.cafe : V(0, -0.03, 0);
  const rIn = Tm.anclas && Tm.anclas.paredDentro ? Math.abs(Tm.anclas.paredDentro.x) * 0.78 : 0.028;
  const alto = 0.15, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), p = V();
  const cols = 6, filas = 12, lado = Math.min((2 * rIn) / cols, alto / filas) * 0.62;
  for (let i = 0; i < 72; i++) {
    const cx = i % cols, fy = Math.floor(i / cols);
    p.set(-rIn + (cx + 0.5) * (2 * rIn / cols), c.y - alto / 2 + (fy + 0.5) * (alto / filas), 0.0015);
    s.setScalar(lado * op);
    m.compose(p, q, s); CH.setMatrixAt(i, m);
  }
  CH.instanceMatrix.needsUpdate = true;
}

export function dirige(t, r, k) {
  K = k;
  const { sm, cl, lerp, eio, zoom, et, cartel, ventana } = K;
  const w = mundo();
  const S = K.P.satelite, Tm = K.P.termo;
  r.P0 = w.P0sat.clone(); r.Q = w.Q; r.SOL = w.SOL; r.luces = 1;
  r.sombra = { centro: V(0, 0, 0), radio: 9, sesgo: 0.012 };
  r.mb = 6;
  const ini = tramo.desde(M, F);

  // ---- tiempos
  const tCaja = ini + 0.85;                     // ya junto a la caja (con «vacío»)
  const tVacio = M.vacio - 0.1;                 // la caja se vuelve de cristal y térmica
  const tCalor = M.calor - 0.1, tCalorFin = M.chips2 + 0.1;
  const tCafe = M.cafe - 0.12;                  // destello: la caja pasa a ser el termo
  const tVuelve = F[7][0] - 0.15;               // destello: el termo vuelve a ser la caja
  const tRad = M.despliega - 0.05, tRadFin = M.alas + 0.3;
  const tOndas = M.sueltan - 0.1;
  const tNormal = M.luz - 0.1;                  // el barrido devuelve la vista normal
  const termo = t >= tCafe && t < tVuelve;

  // ---- el satélite
  const qs = w.qs;
  if (S) {
    S.grupo.visible = !termo; S.grupo.quaternion.copy(qs);
    const cristal = sm(t, tVacio, tVacio + 0.45) * (1 - sm(t, tRad - 0.2, tRad + 0.3));
    const calor = lerp(0.3, 1.0, sm(t, tCalor, tCalorFin)) * (1 - 0.35 * sm(t, M.radiadores, tRadFin + 0.6));
    S.set({ alas: 1, radiadores: sm(t, tRad, tRadFin), liquido: sm(t, tVuelve + 0.1, tRad + 0.2) * 0.35 + 0.65 * sm(t, tRad + 0.2, tRadFin + 0.5),
      flujo: t, cristal, calor, ondas: sm(t, tOndas, tOndas + 0.4), tOndas: t, polvo: 0, tPolvo: t });
  }
  const anS = (n, d) => (S && S.anclas && S.anclas[n] ? S.anclas[n].clone() : d.clone()).applyQuaternion(qs);
  const caja = anS('caja', V(0, 0, 0)), radD = anS('radDer', V(0, 2.2, 0)), radI = anS('radIzq', V(0, -2.2, 0));

  // ---- la cámara
  // de cerca, junto a la caja: tres cuartos desde el lado del Sol, algo por encima; rodea despacio
  const angC = R2D(lerp(-34, -14, cl((t - tCaja) / (tCafe - tCaja))));
  const dirCaja = w.ez.clone().multiplyScalar(Math.cos(angC)).addScaledVector(w.ex, Math.sin(angC)).addScaledVector(w.ey, 0.3).normalize();
  // héroe: desde atrás en la órbita y del lado del Sol, por encima: detrás, el horizonte por la línea del amanecer
  const angH = R2D(lerp(-58, -66, cl((t - tRad) / (F[8][0] - tRad))));
  const dirHeroe = w.ez.clone().multiplyScalar(Math.cos(angH)).addScaledVector(w.ex, Math.sin(angH)).addScaledVector(w.ey, 0.42).normalize();
  let p, m, fov = 34, up = w.up.clone();
  if (t < tCaja) {
    // empujón desde la vista del millón: siempre mirando al satélite (en el centro desde el principio)
    const k0 = cl((t - ini) / (tCaja - ini));
    const dist = zoom(VM.dist, 3.3, k0);
    const kl = Math.log(VM.dist / dist) / Math.log(VM.dist / 3.3);
    const dir = VM.dir.clone().lerp(dirCaja, sm(kl, 0.15, 0.8)).normalize();
    p = caja.clone().addScaledVector(dir, dist);
    m = VM.mir.clone().lerp(caja, sm(kl, 0.0, 0.25));
    fov = lerp(VM.fov, 34, sm(kl, 0.1, 0.9));
    up = VM.up.clone().lerp(w.up, sm(kl, 0.3, 0.9)).normalize();
    // el millón sigue ahí mientras se cruza (de 34.000 a ≈ 600 km) y se apaga antes de llegar (brillo, no millon: millon los apagaría por anillos)
    K.O.set({ SOL: w.SOL, Q: w.Q, millon: 1, brillo: 1 - sm(kl, 0.25, 0.6), tM: t, punto: sm(dist, 25, 500), fase: T4.FASE_SAT(), foco: w.P0sat,
      vecinos: 0.3 + 0.7 * sm(kl, 0.0, 0.25) });
    r.mb = 8;
    // los carteles del millón (tramo4.js) se apagan al arrancar: así da tiempo a leer el permiso sin frenar el empujón
    const fC = 1 - sm(t, ini + 0.05, ini + 0.4);
    if (fC > 0.01) {
      cartel(r, { txt: K.miles(1e6), grande: true, y: 0.66, fr: 0.62, op: fC });
      cartel(r, { txt: 'PERMISO PARA HASTA 1.000.000', sub: 'de satélites que son centros de datos', y: 0.5, fr: 0.62, op: fC });
    }
    r.luces = 1 - sm(kl, 0.1, 0.35);              // (las ciudades del fondo, apagadas mientras la cámara corre: si no, rayas naranjas)
    if (S) S.grupo.visible = dist < 60000;
  } else if (t < tVuelve + 0.35) {
    // junto a la caja (y al termo, que ocupa su sitio)
    // (con el termo se acerca a 2,3 m: así el hueco de vacío, negro, se lee bien cuando sale «VACÍO»)
    const d = lerp(3.3, 2.9, sm(t, tCaja, tCafe)) - 0.6 * sm(t, M.cafe + 0.25, M.termo2 - 0.1) * (1 - sm(t, tVuelve - 0.1, tVuelve + 0.3));
    p = caja.clone().addScaledVector(dirCaja, d); m = caja.clone(); fov = 34;
    r.luces = sm(t, tCaja, tCaja + 0.7);
  } else {
    // se aleja hasta el satélite entero y pasa a la vista de héroe
    const k1 = eio(cl((t - (tVuelve + 0.35)) / (tRadFin - tVuelve - 0.1)));
    const d = zoom(2.9, 21, k1);
    const dir = dirCaja.clone().lerp(dirHeroe, k1).normalize();
    const dH = lerp(21, 19.5, sm(t, tRadFin, F[8][0]));
    p = caja.clone().addScaledVector(dir, t < tRadFin ? d : dH); m = caja.clone().lerp(V(0, -1.0, 0).applyQuaternion(qs), k1); fov = lerp(34, 36, k1);
  }
  // salida: barrido rápido hacia el negro del espacio (el corte escondido: tramo8.js entra con el barrido contrario)
  // (0,5: el satélite sale del cuadro con ≈ 0,47 × la distancia; con 3,2 y con 0,9 quedaban 0,37 y 0,2 s de negro entre los dos
  // barridos; así el radiador se ve, borroso, abajo del todo hasta el último fotograma y el negro es de 1–2 fotogramas)
  const fin = tramo.hasta(M, F), kw = cl((t - (fin - 0.3)) / 0.3);
  if (kw > 0) { m = m.clone().addScaledVector(w.up, p.distanceTo(m) * 0.5 * kw * kw); r.mb = 8; }
  K.camara(p, m, fov, up);
  K.rango(Math.max(1, p.distanceTo(m)));

  // ---- la cámara térmica: barrido de izquierda a derecha de la pantalla al empezar y de vuelta en «luz invisible»
  const der = V(1, 0, 0).applyQuaternion(K.cam.quaternion);
  const c0 = caja.dot(der);
  if (t >= tVacio && t < tNormal + 0.6) {
    K.TM.U.term.value = 1;
    const kin = cl((t - tVacio) / 0.5), kout = cl((t - tNormal) / 0.5);
    let wv = 1e6;
    if (kin < 1) wv = c0 - 1.6 + 3.2 * eio(kin);
    else if (kout > 0) wv = c0 + 14 - 28 * eio(kout);          // de vuelta: lo que queda por delante del frente vuelve a lo normal
    if (kout >= 1) K.TM.U.term.value = 0;
    K.TM.U.plano.value.set(der.x, der.y, der.z, wv);
    K.TM.U.ancho.value = kout > 0 ? 0.25 : 0.05;
    K.TM.U.ruidoT.value = t;
    r.exposicion = 1.0;
  }

  // ---- el termo cortado (en el sitio de la caja, de pie respecto a la cámara, con el corte mirándola)
  if (Tm && termo) {
    Tm.grupo.visible = true;
    const fw = K.cam.getWorldDirection(V());
    const zT = fw.clone().negate(), yT = K.cam.up.clone().addScaledVector(zT, -K.cam.up.dot(zT)).normalize(), xT = new THREE.Vector3().crossVectors(yT, zT);
    const qT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xT, yT, zT));
    // un giro suave para que no parezca un dibujo plano
    qT.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), R2D(-18) + 0.06 * (t - tCafe)));
    Tm.grupo.quaternion.copy(qT); Tm.grupo.position.copy(caja);
    const esc = ESC_T * (0.92 + 0.08 * eio(cl((t - tCafe) / 0.4)));
    Tm.grupo.scale.setScalar(esc);
    Tm.set({ tapon: 0, corte: 1, termicoCafe: 0.85, olas: t });   // (a 0,85 el café es amarillo y los chips, blancos, se distinguen)
    CH.visible = true; ponChips(Tm, sm(t, tCafe + 0.25, tCafe + 0.6));
    CH.position.copy(Tm.grupo.position); CH.quaternion.copy(qT); CH.scale.setScalar(esc);
  } else CH.visible = false;
  // destellos de los cambios caja ↔ termo
  const fl = Math.max(1 - Math.abs(t - tCafe) / 0.12, 1 - Math.abs(t - tVuelve) / 0.12, 0);
  if (fl > 0) { r.exposicion = (r.exposicion || 1) * (1 + 3.5 * fl * fl); r.mb = 8; }

  // ---- rótulos
  // (sin los títulos «VACÍO · ni una mota de aire» y «EL CALOR SE QUEDA DENTRO»: decían lo mismo que el subtítulo a la vez, y el segundo,
  // blanco sobre la caja ya amarilla, casi no se leía; el calor lo cuenta la cámara térmica)
  if (Tm && termo) {
    const L = (n, d) => (Tm.anclas && Tm.anclas[n] ? Tm.anclas[n].clone() : d.clone()).multiplyScalar(Tm.grupo.scale.x).applyQuaternion(Tm.grupo.quaternion).add(Tm.grupo.position);
    et(r, { txt: 'CAFÉ = CHIPS', ancla: L('cafe', V(0, 0, 0)), dx: -0.52, dy: 0.2, op: ventana(t, M.cafe + 0.15, tVuelve - 0.2, 0.15), fr: 0.42, punto: true, linea: true });
    et(r, { txt: 'VACÍO', ancla: L('vacio', V(0.04, 0, 0)), dx: 0.32, dy: 0.05, op: ventana(t, M.termo2 - 0.05, tVuelve - 0.2, 0.15), fr: 0.3, punto: true, linea: true });
    et(r, { txt: 'PARED FRÍA', ancla: L('paredFuera', V(0.045, -0.05, 0)), dx: 0.3, dy: -0.18, op: ventana(t, M.termo2 + 0.2, tVuelve - 0.2, 0.15), fr: 0.36, punto: true, linea: true });
  }
  et(r, { txt: 'RADIADORES', ancla: radD, dy: 0.12, op: ventana(t, M.radiadores + 0.1, M.sueltan + 0.3, 0.2), fr: 0.4, punto: true, linea: true });
  et(r, { txt: 'LUZ INFRARROJA', sub: '(invisible)', ancla: radI.clone().add(w.ex.clone().multiplyScalar(-2.0)), dy: -0.12, op: ventana(t, M.luz - 0.05, F[8][0], 0.2), fr: 0.5, punto: true, linea: true });
  return r;
}
