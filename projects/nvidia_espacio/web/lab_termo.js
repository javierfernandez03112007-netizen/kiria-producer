// «IA en el espacio»: LABORATORIO DEL TERMO (termo.js). Planos de prueba (t = número de plano). Los de la frase 3 (0, 1, 2, 5, 7) copian
// el mundo y los encuadres de tramo1.js (en órbita a 520 km sobre Madrid de noche, el Sol asomando por el borde de la Tierra detrás de la
// caja, el termo en (0,95; 0,12; 0,55) inclinado 38° con la boca hacia la cámara); los de la frase 6 (4, 10), los de tramo6.js (×3,4, el
// corte mirando a la cámara girado −18°, a 2,9 m, con los 72 chips). La caja negra de 0,62 × 0,75 × 1,1 m está donde irá la de verdad.
//   0 frase 3: el termo junto a la caja (la clave de cámara de tramo1 justo antes de la zambullida), tapón puesto
//   1 el tapón desenroscándose (tapon 0,5), más cerca: asoma la rosca del cuello
//   2 la zambullida: la cámara en el eje a 10 cm de la boca (sin tapón, boca = 1)
//   5 la zambullida: 6 cm DENTRO de la boca (donde acaba tramo1): tiene que ser negro puro
//   7 el tapón alejándose (tapon 0,8), desde la cámara de tramo1
//   3 el corte (corte 1), aspecto normal, ×3,4, de tres cuartos            6 el corte a medias (corte 0,35)
//   4 el corte en térmico, como en tramo6 (con los chips)                  10 el mismo, de cerca: el hueco de vacío negro
//   8 el corte de cerca (labio, roscas, junta), aspecto normal
//   9 retrato: el termo entero al Sol de lado, con la Tierra de día debajo (para ver el acero)
//   11 de estudio: el termo de pie, de lado y de cerca, con el vaso subido (tapon 0,58)
//   12, 13 como 4 y 10 con el café a 0,85 (los chips, a 0,99, se leen mucho mejor que con 0,95)
//   14 frase 3 a 1 m: el termo entero con el tapón saliendo (tapon 0,68)
//   20–23 el plano 0 con el realce del acero: sin realce, por defecto, fuerte, solo las luces
//   PAGE=projects/nvidia_espacio/web/lab_termo.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3,4
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { crearMateriales } from './materiales.js';
import { crearTermico } from './termico.js';
import { crearTermo } from './termo.js';

const K = crearNucleo({ FIN: 20 });
const { V, scene, cam } = K;
const R2D = THREE.MathUtils.degToRad;
let TT, TM, caja, CH;
async function build() {
  const MT = crearMateriales(); TM = crearTermico();
  TT = crearTermo(THREE, MT, TM); scene.add(TT.grupo);
  caja = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.1, 0.75), MT.aluNegro); caja.castShadow = caja.receiveShadow = true; scene.add(caja);
  // los 72 chips de tramo6.js (cuadraditos térmicos sobre la cara del corte, en el café)
  CH = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), TM.material(0.99), 72); CH.frustumCulled = false; CH.renderOrder = 5; scene.add(CH);
  const c = TT.anclas.cafe, rIn = Math.abs(TT.anclas.paredDentro.x) * 0.78, alto = 0.15, cols = 6, filas = 12;
  const lado = Math.min((2 * rIn) / cols, alto / filas) * 0.62, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(lado, lado, lado), p = V();
  for (let i = 0; i < 72; i++) {
    const cx = i % cols, fy = Math.floor(i / cols);
    p.set(-rIn + (cx + 0.5) * (2 * rIn / cols), c.y - alto / 2 + (fy + 0.5) * (alto / filas), 0.0015);
    m.compose(p, q, s); CH.setMatrixAt(i, m);
  }
  CH.instanceMatrix.needsUpdate = true;
  window.TT = TT;
  window.INFO = () => ({ triangulos: TT.triangulos, mallas: TT.grupo.children.length });
  for (const k in TT.realce) REALCE[k] = TT.realce[k].value;
}
const REALCE = {};
// variantes del realce del acero para la frase 3 (planos 20–23 = plano 0 con: sin realce, el de por defecto, fuerte, solo la luz)
// [entorno, borde, luz]
const VARIANTES = { 20: [1, 0, 0], 21: null, 22: [2.2, 2.0, 2.4], 23: [1, 0, 1.5] };
const solDir = (az, el) => { const a = R2D(az), e = R2D(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function mira(pc, obj, fov, up = V(0, 1, 0)) { cam.position.copy(pc); cam.up.copy(up); cam.lookAt(obj); cam.fov = fov; cam.updateProjectionMatrix(); }

// el mundo y el termo de la frase 3 (tramo1.js, hacia t ≈ 16 s)
const POS_T = V(0.95, 0.12, 0.55), GIRO_T = 4.0;
function mundo3(r) {
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-3.7, 40.4, -90); r.SOL = solDir(8, -19.8);
  r.sombra = { centro: V(0, 0, 0), radio: 2.2, sesgo: 0.0025 };
  caja.visible = true; caja.position.set(0, 0, 0); caja.rotation.set(R2D(4) * Math.sin(11.2), R2D(-28) + 2.56, R2D(6) + R2D(2) * Math.sin(8), 'YXZ');
  const g = TT.grupo; g.position.copy(POS_T); g.quaternion.setFromEuler(new THREE.Euler(R2D(38), GIRO_T, R2D(-22), 'XYZ'));
  g.updateMatrixWorld();
  const eje = V(0, 1, 0).applyQuaternion(g.quaternion), boca = g.localToWorld(TT.anclas.boca.clone());
  return { eje, boca };
}
// el termo cortado de la frase 6 (tramo6.js): de pie respecto a la cámara, el corte mirándola, girado −18°, ×3,4, a 2,9 m
function termo6(pc, objetivo, fov) {
  mira(pc, objetivo, fov);
  const fw = cam.getWorldDirection(V()), zT = fw.clone().negate(), yT = cam.up.clone().addScaledVector(zT, -cam.up.dot(zT)).normalize();
  const xT = new THREE.Vector3().crossVectors(yT, zT);
  const qT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xT, yT, zT));
  qT.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), R2D(-18)));
  const g = TT.grupo; g.quaternion.copy(qT); g.position.copy(objetivo); g.scale.setScalar(3.4);
  CH.visible = true; CH.position.copy(g.position); CH.quaternion.copy(qT); CH.scale.setScalar(3.4);
}
function direccion(t) {
  let n = Math.round(t); const g = TT.grupo;
  for (const k in REALCE) TT.realce[k].value = REALCE[k];
  if (n in VARIANTES) { const v = VARIANTES[n]; if (v) [TT.realce.entorno.value, TT.realce.borde.value, TT.realce.luz.value] = v; n = 0; }
  // (LABINIT="window.MBLAB=6" para medir con el desenfoque de movimiento del director)
  const r = { rotulos: [], mb: window.MBLAB || 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, 0.03, 0), radio: 0.3, sesgo: 0.0012 } };
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-20, 30, 0); r.SOL = solDir(200, 32);
  TM.U.term.value = 0; TM.U.plano.value.set(0, 1, 0, 1e6); TM.U.ancho.value = 0.05;
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1);
  caja.visible = false; CH.visible = false;
  const est = { tapon: 0, corte: 0, boca: 0, taponRumbo: 0.4, termicoCafe: 0.92, olas: 3.3 };
  if (n === 14) {                                 // 14: el termo entero con el tapón saliendo (tapon 0,68), a 1 m, desde la clave de tramo1
    mundo3(r); est.tapon = 0.68;
    mira(POS_T.clone().add(V(0.9, 0.55, 1.6).normalize().multiplyScalar(1.0)), POS_T.clone().add(V(-0.02, 0.07, 0.02)), 34);
  } else if (n === 0 || n === 1 || n === 7 || n === 11) { // frase 3: la clave de cámara de tramo1 antes de la zambullida (a 1,9 m)
    mundo3(r);
    est.tapon = n === 1 || n === 11 ? 0.58 : n === 7 ? 0.75 : 0;
    if (n === 1 || n === 11) {                    // de cerca y de lado (algo por debajo del vaso): la rosca del cuello asomando
      const c = g.localToWorld(V(0, 0.094, 0)), a = V(0, 1, 0).applyQuaternion(g.quaternion);
      const k = V(0.9, 0.55, 1.6).normalize(), kp = k.clone().addScaledVector(a, -k.dot(a)).normalize().addScaledVector(a, n === 1 ? -0.3 : -0.12).normalize();
      if (n === 1) mira(c.clone().addScaledVector(kp, 0.36), c, 30);
      else {                                      // 11: de estudio, para ver la rosca: el termo de pie, la cámara de lado
        caja.visible = false; g.position.set(0, 0, 0); g.quaternion.identity(); r.SOL = solDir(245, 22); r.Q = K.T.giro(-20, 30, 0);
        r.sombra = { centro: V(0, 0.09, 0), radio: 0.2, sesgo: 0.0008 };
        mira(V(0.05, 0.075, 0.29), V(0, 0.096, 0), 20);
      }
    } else mira(POS_T.clone().add(V(0.9, 0.55, 1.6)), POS_T.clone().add(V(0, 0.05, 0)), 34);
  } else if (n === 2 || n === 5) {                // la zambullida (tramo1: en el eje, mirando 0,4 m hacia dentro, fov 40)
    const { eje, boca } = mundo3(r);
    est.tapon = 1; est.boca = 1;
    mira(boca.clone().addScaledVector(eje, n === 2 ? 0.10 : -0.06), boca.clone().addScaledVector(eje, -0.4), 40);
  } else if (n === 3 || n === 6) {                // el corte ×3,4 de tres cuartos (6: a medias)
    est.corte = n === 3 ? 1 : 0.35; g.scale.setScalar(3.4);
    r.SOL = solDir(205, 30); r.sombra = { centro: V(0, 0.05, 0), radio: 0.8, sesgo: 0.004 };
    mira(V(1.2, 0.45, 2.45), V(0.02, 0.04, 0), 32);
  } else if (n === 4 || n === 10 || n === 12 || n === 13) {  // térmico, como en tramo6 (10: de cerca, el hueco de vacío; 12–13: café 0,85)
    est.corte = 1; est.termicoCafe = n >= 12 ? 0.85 : 0.95;
    const d = V(Math.sin(R2D(-14)), 0.3, Math.cos(R2D(-14))).normalize();
    termo6(d.clone().multiplyScalar(2.9), V(0, 0, 0), 34);
    TM.U.term.value = 1; TM.U.plano.value.set(1, 0, 0, 1e6);
    r.sombra = { centro: V(0, 0, 0), radio: 0.8, sesgo: 0.004 };
    if (n === 10 || n === 13) {                   // apunta al hueco de vacío del lado +x (el de «VACÍO»)
      g.updateMatrixWorld();
      const a = g.localToWorld(TT.anclas.vacio.clone());
      mira(cam.position.clone(), a, 9);
    }
  } else if (n === 8) {                           // el corte de cerca (labio, roscas, junta)
    est.corte = 1; g.scale.setScalar(3.4);
    r.SOL = solDir(210, 34); r.sombra = { centro: V(0, 0.4, 0), radio: 0.5, sesgo: 0.004 };
    mira(V(0.42, 0.53, 1.07), V(0.07, 0.42, 0), 22);
  } else if (n === 9) {                           // retrato al Sol, con la Tierra de día
    g.rotation.set(0.32, 0.5, -0.38);
    r.SOL = solDir(250, 18); r.Q = K.T.giro(-20, 30, 0);
    r.sombra = { centro: V(0, 0, 0), radio: 0.3, sesgo: 0.0012 };
    mira(V(0.12, 0.10, 0.95), V(0, 0.0, 0), 30);
  }
  TT.set(est);
  return r;
}
K.arrancar(build, direccion);
