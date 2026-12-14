// «IA en el espacio» · TRAMO DE LAS FRASES 4 Y 5 (contrato de main.js):
//   4 «¿Por qué arriba? Allí el Sol casi nunca se pone: un panel da hasta ocho veces más.»
//   5 «Y SpaceX ya puede subir hasta un millón de satélites así.»
// desde F[4][0] − 0,1 (sale del negro de la boca del termo) hasta 0,9 s antes de «vacío» (tramo6.js empuja la cámara hacia uno de los puntos).
//
// EL MUNDO (todo con la misma Tierra y el mismo Sol): 12 de diciembre, el Sol sobre el trópico de Capricornio (23° S) a 80° O → atardecer
// en España; la noche de Europa al norte, el día del Atlántico y de América. La Tierra gira de verdad sobre su eje (giro GIRO) mientras la
// órbita del amanecer al atardecer (orbita.js) se queda con el Sol.
//   · 11,2: del negro, la noche de Europa con sus ciudades, cerca (1.400 km), deslizándose.
//   · «arriba»: la cámara sube de golpe (en logaritmos) hasta 30.000 km: la Tierra entera, con la línea del día y la noche.
//   · «Sol … se pone»: la órbita se dibuja como una línea de luz sobre esa línea y el satélite (un punto brillante) la recorre deprisa,
//     siempre al Sol, mientras la Tierra gira debajo y las ciudades pasan del día a la noche.
//   · «panel»: empujón hacia el punto (de 30.000 km a 30 m): es el satélite, que despliega sus alas solares; polvo de oro.
//   · «ocho veces más»: el cartel de las dos barras (EN TU TEJADO ×1, EJEMPLO · ARRIBA: HASTA ×8).
//   · frase 5: el satélite de cerca, la cámara lo rodea despacio; «millón»: la cámara se aleja de golpe hasta 42.000 km, el satélite se
//     queda en un punto y se encienden los anillos del millón; contador hasta 1.000.000 y «PERMISO PARA HASTA 1.000.000».
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R2D = THREE.MathUtils.degToRad;
export const tramo = { nombre: 'tramo4 (frases 4 y 5: la órbita del amanecer y el millón)', desde: (M, F) => F[4][0] - 0.1, hasta: (M, F) => Math.min(F[6][0] - 0.1, M.vacio - 0.9) };

let K, M, F, Q0, POLO, SOL, PH = null, BAR = null;
const GIRO = R2D(32);                          // lo que gira la Tierra mientras el satélite da la vuelta (frase 4)
let FASE0 = 0.36, FSTOP = 1.51;                 // dónde empieza y dónde se para el satélite en su órbita (preparar() busca la parada)
const VUELTAS = 1.15;                           // vueltas que da mientras la Tierra gira (frase 4)

// punto de la superficie (lon, lat) en los ejes de LEJOS con el giro q (la esfera de three.js: lon 0 en +x, 90° E en −z)
function lonlat(lon, lat, q, r = 1) {
  const la = R2D(lat), lo = R2D(lon);
  return V(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(r).applyQuaternion(q);
}
// el giro de la Tierra en el instante t (gira sobre su eje hacia el este)
function giroEn(t) {
  const k = K.sm(t, M.sol - 0.1, M.pone + 0.9);
  return new THREE.Quaternion().setFromAxisAngle(POLO, GIRO * k).multiply(Q0);
}
// fase del satélite en su órbita: corre durante «el Sol casi nunca se pone» y frena hasta pararse antes del empujón de «panel»
function faseEn(t) {
  const a = M.sol - 0.15, b = M.panel - 0.35;
  const k = K.cl((t - a) / (b - a));
  return FASE0 + VUELTAS * (k < 1 ? (k * k * (3 - 2 * k)) : 1);
}
export function faseFinal() { return FSTOP; }

// cámara en km (ejes de LEJOS): p, m (a donde mira), up, fov
function camLejos(t, q) {
  const ar = M.arriba, alto = K.zoom(1400, 30000, K.cl((t - (ar - 0.1)) / 1.0));
  // de encima de Europa (mirando al noreste, oblicua) a encima del Atlántico (mirando al centro)
  const kS = K.eio(K.cl((t - (ar - 0.1)) / 1.15));
  const dA = lonlat(2, 41, Q0), dB = lonlat(-28, 22, Q0);
  const dir = dA.clone().lerp(dB, kS).normalize();
  // deriva lenta antes de subir y órbita suave después
  const deriva = (t - tramo.desde(M, F)) * R2D(0.8) + K.sm(t, ar + 0.6, M.panel) * R2D(9);
  dir.applyAxisAngle(POLO, deriva);
  const p = dir.clone().multiplyScalar(K.RT + alto);
  const suelo = lonlat(9, 49, Q0, K.RT).applyAxisAngle(POLO, deriva * 0.8);
  const m = suelo.lerp(V(0, 0, 0), K.sm(alto, 2500, 16000));
  const up = POLO.clone();
  const fov = K.lerp(52, 36, K.sm(alto, 2000, 20000));
  return { p, m, up, fov };
}

// el satélite: su giro (+z hacia el Sol, +y hacia arriba)
function giroSat(P0) {
  const z = SOL.clone().normalize(), up = P0.clone().normalize();
  const y = up.clone().addScaledVector(z, -up.dot(z)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

export async function preparar(k) {
  K = k; M = K.M; F = K.F;
  Q0 = K.T.giro(-25, 18, 0);                    // la Tierra de partida (no importa el punto: es un giro cualquiera de la Tierra)
  POLO = V(0, 1, 0).applyQuaternion(Q0);
  SOL = lonlat(-80, -23, Q0).normalize();       // el Sol del 12 de diciembre a las ≈ 17 h de España
  // dónde se para el satélite: en su órbita, a la vista desde la cámara de lejos y lo más cerca posible de la costa de Portugal
  {
    const tP = M.panel - 0.3, q = giroEn(tP), c = camLejos(tP, q), meta = lonlat(-12, 40, q);
    K.O.set({ SOL, Q: q });
    let mejor = 1e9;
    for (let i = 0; i < 720; i++) {
      const f = i / 720, p = K.O.posSat(f, SOL), d = p.clone().sub(c.p), L = d.length(); d.normalize();
      // ¿la tapa la Tierra? (el rayo de la cámara al satélite corta la esfera antes de llegar)
      const b = c.p.dot(d), cc = c.p.lengthSq() - K.RT * K.RT, h = b * b - cc;
      const tapa = h > 0 && (-b - Math.sqrt(h)) < L;
      if (tapa) continue;
      const coste = p.clone().normalize().angleTo(meta);
      if (coste < mejor) { mejor = coste; FSTOP = f + 1; }
    }
    FASE0 = FSTOP - VUELTAS;
  }
  // si todavía no está el satélite: un sustituto (caja dorada con dos alas) para probar cámara y tiempos
  if (!K.P.satelite) {
    const g = new THREE.Group();
    const caja = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.4), K.MT.oro); caja.castShadow = caja.receiveShadow = true; g.add(caja);
    const ala = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.04, 2.0), K.MT.celulas);
    const a1 = ala.clone(); a1.position.x = 4.0; const a2 = ala.clone(); a2.position.x = -4.0;
    a1.rotation.x = a2.rotation.x = Math.PI / 2; g.add(a1, a2);
    PH = { grupo: g, set: () => {}, anclas: { caja: V(0, 0, 0) } };
    K.scene.add(g); K.HUDS.push(g);               // (main.js lo apaga antes de cada fotograma: solo se ve en este tramo)
  }
  // el cartel de las barras («ocho veces más»)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 420;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 420 / 1024), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 31; m.visible = false; m.frustumCulled = false; K.HUD.add(m); K.HUDS.push(m);
  BAR = { c, tex, m, clave: '' };
}

// ---- el cartel de las dos barras: arriba se llena sin parar; en el tejado solo de día y menos con nubes (EJEMPLO)
function iconoSol(g, x, y, r, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill(); g.strokeStyle = '#ffd25a'; g.lineWidth = r * 0.14; for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(an) * r * 0.78, y + Math.sin(an) * r * 0.78); g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); g.stroke(); } g.restore(); }
function iconoLuna(g, x, y, r, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#c9d6ff'; g.beginPath(); g.arc(x, y, r * 0.62, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x + r * 0.32, y - r * 0.2, r * 0.55, 0, 7); g.fill(); g.restore(); }
function iconoNube(g, x, y, r, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#d8dde6'; for (const [dx, dy, rr] of [[-0.35, 0.1, 0.38], [0.05, -0.15, 0.48], [0.42, 0.12, 0.36]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, rr * r, 0, 7); g.fill(); } g.fillRect(x - 0.7 * r, y + 0.05 * r, 1.4 * r, 0.42 * r); g.restore(); }
function pintaBarras(k, ciclo) {
  // k: 0–1 avance del tiempo del cartel; ciclo: 0–1 dentro del «día» del tejado (0–0,45 sol, 0,45–0,6 nubes, 0,6–1 noche)
  const { c, tex } = BAR, g = c.getContext('2d'), W = c.width, H = c.height;
  const clave = k.toFixed(3); if (BAR.clave === clave) return; BAR.clave = clave;
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(8,10,16,0.62)'; const rr = 34;
  g.beginPath(); g.moveTo(rr, 0); g.lineTo(W - rr, 0); g.quadraticCurveTo(W, 0, W, rr); g.lineTo(W, H - rr); g.quadraticCurveTo(W, H, W - rr, H); g.lineTo(rr, H); g.quadraticCurveTo(0, H, 0, H - rr); g.lineTo(0, rr); g.quadraticCurveTo(0, 0, rr, 0); g.fill();
  const Fn = 'InterK, Arial', x0 = 56, x1 = W - 56, bw = x1 - x0;
  // energía: arriba crece lineal hasta el final; el tejado acumula 1/8 de eso, solo de día (y la mitad con nubes)
  const arriba = k;
  const dias = 2.0, u = k * dias, d = Math.floor(u), f = u - d;
  const tasa = x => x < 0.45 ? 1 : x < 0.6 ? 0.45 : 0;
  const integra = x => { const a = Math.min(x, 0.45), b = Math.min(Math.max(x - 0.45, 0), 0.15); return a + b * 0.45; };
  const porDia = integra(1);
  const tejado = ((d * porDia + integra(f)) / (dias * porDia)) / 8;
  const estado = tasa(f);
  const fila = (y, titulo, sub, val, color, der) => {
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.font = `800 50px ${Fn}`; g.fillText(titulo, x0, y);
    if (sub) { const w = g.measureText(titulo).width; g.font = `600 30px ${Fn}`; g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText(sub, x0 + w + 18, y); }
    g.textAlign = 'right'; g.font = `900 54px ${Fn}`; g.fillStyle = color; g.fillText(der, x1, y);
    const yb = y + 22, hb = 38;
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(x0, yb, bw, hb);
    const grd = g.createLinearGradient(x0, 0, x0 + bw, 0); grd.addColorStop(0, color); grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd; g.fillRect(x0, yb, bw * Math.min(1, val), hb);
    if (val > 0.003) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x0 + bw * Math.min(1, val) - 4, yb - 4, 6, hb + 8); }
  };
  fila(150, 'EN TU TEJADO', 'EJEMPLO', tejado, '#9fb3c8', '×1');
  // el tiempo del tejado: sol, nubes o noche
  const xi = x0 + 580, yi = 112;                  // (columna de los iconos entre «EJEMPLO», que acaba en ≈ 582, y «HASTA ×8», que empieza en ≈ 690)
  if (estado === 1) iconoSol(g, xi, yi, 30, 1); else if (estado > 0) iconoNube(g, xi, yi, 30, 1); else iconoLuna(g, xi, yi, 30, 1);
  fila(330, 'ARRIBA', null, arriba, '#ffc94a', 'HASTA ×8');
  iconoSol(g, xi, 292, 30, 1);
  tex.needsUpdate = true;
}

export function dirige(t, r, k) {
  K = k;
  const { cl, sm, eio, lerp, zoom, et, cartel, miles } = K;
  const ini = tramo.desde(M, F);
  const q = giroEn(t);
  r.Q = q; r.SOL = SOL; r.luces = 1;
  r.negro = sm(t, ini, ini + 0.06);              // (sale del negro de la boca del termo casi de golpe: nada de fundidos)
  const fase = faseEn(t);
  const fStop = faseFinal();
  O_set(t, { dibujo: 0, fase, punto: 0, millon: 0 });   // (antes de posSat: deja puesto el eje de la Tierra)
  const P0sat = K.O.posSat(fStop, SOL);         // dónde se para el satélite (km)
  const sat = K.P.satelite || PH;
  if (PH) PH.grupo.visible = false;

  // ---- momentos
  const tPanel = M.panel - 0.3;                 // empieza el empujón hacia el satélite
  const tCerca = M.panel + 0.35;                // ya está de cerca
  const tMillon = M.millon - 0.12;              // empieza el alejamiento del millón
  const lejos1 = t < tPanel;
  const lejos2 = t >= tMillon;
  // órbita: se dibuja con «Sol» y se queda; el punto del satélite brilla mientras se ve de lejos
  const dib = sm(t, M.sol - 0.1, M.pone + 0.2);
  O_set(t, { dibujo: dib, fase, punto: 1, millon: 0 });

  // la órbita sola solo se ve de lejos (de cerca sus puntos se separan)
  if (lejos1) {
    // ---------------------------------------------------------- de lejos: la noche de Europa → la Tierra entera con la órbita
    const c = camLejos(t, q);
    // antes del empujón la cámara se gira hacia el satélite (que se queda en el centro durante todo el empujón)
    const kA = sm(t, tPanel - 0.5, tPanel);
    const m = c.m.clone().lerp(P0sat, kA);
    aCerca(r, V(0, 0, 0), c.p, m, c.up, c.fov);
    r.entorno = false;
    const kk = ventana(t, M.pone - 0.25, tPanel - 0.1, 0.2);
    if (kk > 0.01) et(r, { txt: 'SIEMPRE AL SOL', sub: 'órbita del amanecer al atardecer', ancla: P0sat.clone().multiplyScalar(1000), dy: 0.1, op: kk, fr: 0.46, linea: true });
    r.mb = 6;
    return r;
  }

  // ---------------------------------------------------------- de cerca (y los empujones): CERCA en el satélite
  r.P0 = P0sat.clone();
  const up = P0sat.clone().normalize();
  const qs = giroSat(P0sat);
  const g = sat.grupo; g.visible = true; g.quaternion.copy(qs);
  // ejes del satélite en el mundo
  const ex = V(1, 0, 0).applyQuaternion(qs), ey = V(0, 1, 0).applyQuaternion(qs), ez = V(0, 0, 1).applyQuaternion(qs);
  // la cámara de cerca: tres cuartos desde el lado del Sol, algo por encima, rodeando despacio
  const ang = R2D(lerp(-38, -12, cl((t - tCerca) / (tMillon - tCerca))));
  const dirC = ez.clone().multiplyScalar(Math.cos(ang)).addScaledVector(ex, Math.sin(ang)).addScaledVector(ey, 0.32).normalize();
  const dCerca = lerp(24, 19, sm(t, tCerca, tMillon));
  const mira = ey.clone().multiplyScalar(-0.6);
  let dist, dir, mir, fov = 34, upMillon = null;
  if (t < tCerca) {
    // empujón: de la cámara de lejos (≈ 30.000 km) al satélite, siempre mirándolo (está en el centro desde antes de empezar)
    const k0 = cl((t - tPanel) / (tCerca - tPanel));
    const c = camLejos(tPanel, giroEn(tPanel));
    const dLejos = c.p.distanceTo(P0sat) * 1000;
    // en logaritmos, arranque corto y frenada larga: lo lejano (el satélite es un punto en el negro) pasa deprisa y el satélite llega
    // despacio, se ve crecer (con eio, dos tercios del empujón eran el punto solo y el satélite entraba de golpe al final)
    const a = 0.15, g = (k0 < a ? k0 * k0 / (2 * a) : k0 - a / 2) / (1 - a / 2);
    dist = Math.exp(lerp(Math.log(dLejos), Math.log(dCerca), 1 - Math.pow(1 - g, 3)));
    const dIni = c.p.clone().sub(P0sat).normalize();
    const kl = Math.log(dLejos / dist) / Math.log(dLejos / dCerca);          // 0 lejos → 1 cerca
    dir = dIni.clone().lerp(dirC, sm(kl, 0.1, 0.7)).normalize();
    mir = mira.clone().multiplyScalar(sm(kl, 0.6, 1));
    fov = lerp(c.fov, 34, sm(kl, 0.2, 1));
    r.mb = 8;
    // las luces de las ciudades del fondo se apagan mientras la cámara corre (con el desenfoque de movimiento serían rayas naranjas)
    r.luces = 1 - sm(kl, 0.0, 0.07);
  } else if (!lejos2) {
    dist = dCerca; dir = dirC; mir = mira;
    r.luces = sm(t, tCerca + 0.2, tCerca + 0.9);
  } else {
    // alejamiento del millón: del satélite a 34.000 km en 1,45 s, en logaritmos con arranque y frenada suaves (lo más rápido, × 2,7 cada
    // 4 fotogramas: se lee; con eio era cada fotograma y medio y todo se borraba); mira al satélite y, ya lejos, al centro de la Tierra
    const k1 = cl((t - tMillon) / 1.45);
    const dLejos = 34000e3;
    dist = Math.exp(lerp(Math.log(dCerca), Math.log(dLejos), sm(k1, 0, 1)));
    const kl = Math.log(dist / dCerca) / Math.log(dLejos / dCerca);          // 0 cerca → 1 lejos
    const dFin = P0sat.clone().normalize().applyAxisAngle(POLO, R2D(-30)).add(SOL.clone().multiplyScalar(0.45)).normalize();
    // A (cerca): la cámara sube hasta casi encima del satélite (que sigue en el centro): detrás de él se ve la Tierra de noche con sus
    // ciudades y, alrededor, los vecinos que se encienden (de lado, detrás solo había espacio negro). B (lejos): desde ahí, el satélite y
    // el centro de la Tierra están casi en la misma línea: se pasa a mirar al centro sin barrido y la cámara rodea la Tierra hasta la vista
    // final (sin giros bruscos: con eio y de lado, la Tierra entraba de golpe y borrosa)
    const dArriba = up.clone().addScaledVector(SOL, 0.12).normalize();
    const kA = sm(kl, 0.0, 0.4), kB = sm(kl, 0.5, 1);
    dir = dirC.clone().lerp(dArriba, kA).normalize().lerp(dFin, kB).normalize();
    mir = mira.clone().multiplyScalar(1 - kA).lerp(V(0, 0, 0).sub(P0sat).multiplyScalar(1000), sm(kl, 0.4, 0.65));
    fov = lerp(34, 38, sm(kl, 0.4, 1));
    // arriba en pantalla: de la vertical del lugar (cámara de lado) al norte (cámara encima, mirando abajo), y lejos, el polo
    const norteH = POLO.clone().addScaledVector(up, -POLO.dot(up)).normalize();
    upMillon = up.clone().lerp(norteH, kA).normalize();
    r.mb = 8; r.obt = 0.4;                      // obturador corto: los satélites que se encienden son puntos, no rayas
    r.cercaL = Math.min(1, Math.max(0.002, dist / 1000 * 0.25));   // (con 1 km fijo, los vecinos más cercanos que eso se cortaban: negro)
    r.luces = 1;
  }
  const pc = dir.clone().multiplyScalar(dist);
  const upC = (upMillon || up).clone().lerp(POLO, sm(dist, 2e6, 2e7)).normalize();
  K.camara(pc, mir, fov, upC); K.rango(Math.max(1, dist));
  r.sombra = { centro: V(0, 0, 0), radio: 9 };
  // el satélite visto de lejos es el punto de luz de orbita.js; de cerca, la pieza (el punto sigue hasta que la pieza ya se ve bien: a
  // 500 m ocupa ≈ 9 % del ancho; a 25 m, todo)
  const kPunto = sm(dist, 25, 500);
  O_set(t, { dibujo: dib * sm(dist, 2.5e6, 9e6) * (lejos2 ? 1 - sm(t, tMillon + 0.5, tMillon + 1.0) : 1), fase: fStop, punto: kPunto, millon: lejos2 ? sm(t, M.millon + 0.05, M.millon + 1.25) : 0, foco: P0sat,
    vecinos: lejos2 ? sm(t, tMillon + 0.1, tMillon + 0.3) * (1 - 0.7 * sm(Math.log(dist / dCerca) / Math.log(34000e3 / dCerca), 0.8, 1)) : 0,
    // la ola de los vecinos: empieza dentro del cuadro (se ve cómo se van encendiendo alrededor) y luego corre más que la cámara
    vecinosOla: lejos2 ? dist / 1000 * lerp(0.8, 6, sm(t, tMillon + 0.25, tMillon + 0.8)) + 0.08 : -1 });
  g.visible = dist < 60000;

  // ---- el satélite: alas en «panel», polvo de oro mientras se llena la barra
  const alas = sm(t, M.panel + 0.05, M.panel + 1.25);
  const polvo = sm(t, M.panel + 0.5, M.panel + 1.0) * (1 - sm(t, F[5][0] + 0.5, F[5][0] + 1.2));
  sat.set({ alas, radiadores: 0, liquido: 0, flujo: t, cristal: 0, calor: 0, ondas: 0, tOndas: t, polvo, tPolvo: t });

  // ---- rótulos y carteles
  // «ocho veces más»: las dos barras
  const kb = ventana(t, M.ocho - 0.15, F[4][1] + 0.35, 0.2);
  if (kb > 0.01) {
    const kt = cl((t - (M.ocho - 0.1)) / (F[4][1] - M.ocho + 0.1));
    pintaBarras(kt, 0);
    const pos = K.enPantalla(0, 0.55, Math.max(2, K.cam.near * 4));   // (arriba: el satélite va en medio y los subtítulos abajo)
    BAR.m.visible = true; BAR.m.material.opacity = kb; BAR.m.position.copy(pos); BAR.m.quaternion.copy(K.cam.quaternion); BAR.m.scale.setScalar(K.anchoEn(pos, 0.86));
  }
  if (t > tCerca - 0.1 && t < tMillon) {
    const kp = ventana(t, M.panel + 0.25, M.ocho - 0.2, 0.2);
    const aD = (sat.anclas && sat.anclas.alaDer) || V(4, 0, 0);
    if (kp > 0.01) et(r, { txt: 'PANELES SOLARES', ancla: aD.clone().applyQuaternion(qs), dy: 0.12, op: kp, fr: 0.4, punto: true, linea: true });
  }
  // frase 5: el millón
  if (lejos2) {
    const kc = sm(t, M.millon + 0.05, M.millon + 1.1);
    const n = 1e6 * Math.pow(kc, 2.2);
    const fuera = 1;                             // (siguen en el empujón de tramo6.js, que los apaga en sus primeros 0,4 s)
    const op = sm(t, M.millon - 0.05, M.millon + 0.15) * fuera;
    cartel(r, { txt: miles(n), grande: true, y: 0.66, fr: 0.62, op });
    cartel(r, { txt: 'PERMISO PARA HASTA 1.000.000', sub: 'de satélites que son centros de datos', y: 0.5, fr: 0.62, op: sm(t, M.millon + 0.5, M.millon + 0.8) * fuera });
  }
  return r;
}
function O_set(t, o) { K.O.set({ SOL, Q: giroEn(t), tM: t, ...o }); }
// pone CERCA en el origen del mundo (planos solo de la Tierra): la cámara en km → metros
function aCerca(r, P0, p, m, up, fov) {
  r.P0 = P0;
  K.camara(p.clone().sub(P0).multiplyScalar(1000), m.clone().sub(P0).multiplyScalar(1000), fov, up);
  K.rango(p.length() * 1000);
}
const ventana = (t, a, b, e = 0.25) => { const s = (x, p, q) => { const k = Math.min(1, Math.max(0, (x - p) / (q - p))); return k * k * (3 - 2 * k); }; return s(t, a - e, a) * (1 - s(t, b, b + e)); };

// ---- para tramo6.js y tramo8.js: el mundo del satélite (la Tierra ya girada, el Sol, dónde está el satélite y su giro)
export function mundo() {
  const q = giroEn(1e9);
  K.O.set({ SOL, Q: q });
  const P0sat = K.O.posSat(FSTOP, SOL);
  const qs = giroSat(P0sat);
  return { Q: q, SOL: SOL.clone(), POLO: POLO.clone(), P0sat, qs, up: P0sat.clone().normalize(),
    ex: V(1, 0, 0).applyQuaternion(qs), ey: V(0, 1, 0).applyQuaternion(qs), ez: V(0, 0, 1).applyQuaternion(qs) };
}
// la vista final del millón (de ahí empuja tramo6.js): dirección desde el satélite, distancia (m), a dónde mira (m, CERCA), fov y arriba
export function vistaMillon() {
  const W = mundo();
  const dFin = W.P0sat.clone().normalize().applyAxisAngle(POLO, R2D(-30)).add(SOL.clone().multiplyScalar(0.45)).normalize();
  return { dir: dFin, dist: 34000e3, mir: V(0, 0, 0).sub(W.P0sat).multiplyScalar(1000), fov: 38, up: POLO.clone() };
}
export const FASE_SAT = () => FSTOP;
