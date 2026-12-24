// Cámara de «¡Ni una gota!» (la bomba centrífuga, ficha de Adrián del DOMINGO 27): UN DRON que no para y sin cortes (Hermite en
// centrifuga_real.js), con planos ABIERTOS como los dos virales. Claves [t, posición, foco, desplazamiento vertical del foco en
// pantalla, fov]. Todo colgado de las cues (T): se adapta a la voz real.
//  1 · sobre el río, desde la derecha: río, mangote, camión, la lanza seca y la casa en llamas; baja y se acerca por encima del agua.
//  2 · la trasera del camión llena el ancho: sube la persiana.  3 · la bomba de cebado y el agua que sube por el mangote.
//  4 · 3/4 desde la derecha y baja: el agua entra por el ojo.  5 · de frente: el rodete.  6 · sube a la boca de la voluta.
//  7 · se retira: la bomba en la mitad de arriba (las tarjetas, abajo).  8 · sube por el techo del camión: el chorro sobre la casa.
//  9 · al costado del equipo de la lanza (seca) con la casa delante.  10 · vuelve sobre el río: los folios.  11 · se aleja.
// H: { V, CB (centro de la centrífuga), CEB (cebado), TEM (el temario), LAN (punta de la lanza), CAS (la casa) }.
export function keysCamara(T, H) {
  const { V, CB, CEB, TEM, LAN, CAS } = H, K = [], lerp = (a, b, u) => a + (b - a) * u, ad = (p, x, y, z) => p.clone().add(V(x, y, z));
  // el foco lejano se trae a 9 m por su mismo rayo: los giros salen suaves entre lo cercano y lo lejano
  const k = (t, p, f, fov, despl = 0) => { const d = f.distanceTo(p), M = 9; K.push([t, p, d > M ? p.clone().addScaledVector(f.clone().sub(p).divideScalar(d), M) : f, despl, fov]); };
  // 1 · TODO de un vistazo (río abajo, camión, lanza seca, casa en llamas); baja despacio: el río no sale del cuadro hasta «gota»
  k(-0.6, V(4.75, 4.95, 15.7), V(0.35, 0.95, -8), 56);
  k(0.7, V(4.35, 4.65, 14.9), V(0.3, 0.8, -8), 56);
  k(T.gota + 0.35, V(3.1, 3.75, 12.7), V(0.2, 0.75, -4), 55);
  // 2 · la trasera: sube la persiana
  k(T.auto + 0.15, V(1.2, 2.8, 8.5), V(0.02, 1.78, -0.3), 47);
  k(T.examen + 0.1, V(0.6, 2.45, 6.6), V(0.05, 1.78, -0.4), 45);
  // 3 · la de cebado (a la derecha); se abre hacia atrás: el agua sube del río por el mangote; y vuelve a entrar
  k(T.otra + 0.35, V(1.35, 2.35, 5.75), V(0.35, 1.42, -0.3), 46);
  k(lerp(T.cebarla, T.general, 0.8), V(2.3, 2.75, 7.2), V(0.22, 0.95, 1.4), 50);
  k(T.volumetrica + 0.3, V(2.75, 2.15, 5.3), V(0.1, 1.38, 0.5), 49);
  // 4 · 3/4 desde la derecha y baja: entra por el ojo
  k(lerp(T.ahora, T.centro, 0.75), V(2.15, 1.55, 3.05), ad(CB, 0.12, -0.05, 0.4), 47);
  k(T.axial + 0.1, V(1.45, 1.75, 3.05), ad(CB, 0.1, 0.0, 0.2), 46);
  // 5 · de frente: el rodete lanza el agua hacia fuera
  k(T.giro + 0.35, V(0.45, 2.2, 3.6), ad(CB, 0.06, 0.0, 0), 45);
  k(T.centrifuga, V(-0.05, 2.45, 3.65), ad(CB, 0.05, 0.04, 0), 44);
  // 6 · la boca de la voluta
  k(lerp(T.sale, T.mayoria, 0.4), V(0.35, 2.75, 3.6), ad(CB, 0.2, 0.22, 0), 45);
  // 7 · la trampa: la bomba, en la mitad de arriba (y 480–1050), y las llamas del tejado por encima del camión; las tarjetas, abajo
  k(T.trampa - 0.05, V(-0.1, 2.3, 4.45), ad(CB, 0.12, 0.05, 0), 55, -0.19);
  k(T.difusor, V(-0.5, 1.98, 4.85), ad(CB, 0.08, 0.04, 0), 58, -0.21);
  k(T.radial, V(0.3, 2.03, 5.05), ad(CB, 0.08, 0.04, 0), 58, -0.21);
  k(T.caudal - 0.15, V(1.05, 2.75, 5.5), ad(CB, 0.16, 0.2, -0.4), 57, -0.17);
  // 8 · por encima del techo: la lanza suelta el chorro sobre la casa
  k(T.presion + 0.3, V(3.2, 4.35, 6.2), V(2.15, 2.15, -8), 55);
  k(T.fuego + 0.05, V(4.75, 4.5, 5.5), V(1.9, 2.2, -10), 54);
  // 9 · con la manguera seca: los dos de la lanza a la derecha, la casa que arde detrás, y sitio abajo para los bocadillos
  k(T.tu + 0.35, V(4.45, 3.35, 4.3), V(3.05, 0.95, -8), 54);
  k(T.aceleras, V(4.05, 2.85, 3.5), V(2.85, 0.75, -8), 54);
  k(T.comenta + 0.15, V(4.35, 3.05, 5.0), V(2.75, 0.85, -7.5), 54);
  // 10 · vuelve sobre el río: los folios caen delante y se ordenan; el temario, centrado en y ≈ 1100
  k(T.cuantas + 0.85, V(4.5, 3.45, 10.5), ad(TEM, -0.3, -0.1, -0.8), 53, 0.04);
  k(T.organizando + 0.35, V(4.25, 3.4, 13.0), TEM.clone(), 50, 0.06);
  k(T.ya, V(3.85, 3.35, 13.4), TEM.clone(), 48, 0.1);
  k(T.hecho + 0.2, V(3.45, 3.25, 12.6), TEM.clone(), 46, 0.14);
  k(T.precio + 0.1, V(3.15, 3.15, 12.1), TEM.clone(), 46, 0.15);
  // 11 · el dron se aleja: temario (a la derecha del camión), camión, río y fuego
  k(T.mandaselo + 0.1, V(3.45, 3.9, 13.8), ad(TEM, -0.5, -0.1, -1.5), 50, 0.1);
  k(T.end + 0.2, V(4.7, 5.7, 18.2), V(0.9, 1.5, -5), 55);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
