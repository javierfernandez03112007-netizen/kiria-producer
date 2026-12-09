// «El Bugatti Tourbillon por dentro»: LAS MEDIDAS COMPARTIDAS. Todas las piezas se construyen en COORDENADAS DEL COCHE leyendo de aquí
// (nunca números sueltos): así, cuando llegue el modelo 3D del coche de verdad y haya que mover el volante o el motor unos centímetros,
// basta con cambiar este archivo.
//
// COORDENADAS DEL COCHE: metros; +Y arriba; el coche mira hacia +Z; origen en el suelo, en el centro de la batalla y en el eje del coche;
// +X = lado IZQUIERDO del coche (el del conductor: volante a la izquierda). El suelo es y = 0.
//
// De Bugatti (FUENTES.md): largo 4,671 m, ancho 2,051 m (2,165 con espejos), alto 1,189 m, batalla 2,740 m. Neumáticos 285/35 R20 delante
// y 345/30 R21 detrás (diámetros ≈ 0,708 y 0,740 m). Lo demás es una estimación razonable de un coche de motor central (se ajusta al modelo).
export const LAYOUT = {
  largo: 4.671, ancho: 2.051, alto: 1.189, batalla: 2.740,
  morro: 2.40, cola: -2.27,                       // z del parachoques delantero y del final del difusor
  ruedas: {
    del: { z: 1.37, x: 0.870, r: 0.354, ancho: 0.285 },   // centro de cada rueda delantera en (±x, r, z)
    tras: { z: -1.37, x: 0.845, r: 0.370, ancho: 0.345 },
  },
  cabina: {
    ojo: [0.36, 0.98, 0.04],                      // ojo del conductor (la cámara «tú»)
    cadera: [0.36, 0.30, 0.18],                   // punto H del asiento del conductor (el del pasajero, en −x)
    respaldo: -0.12,                              // z de la parte de atrás de los respaldos
    mampara: -0.30,                               // z de la pared entre la cabina (con la batería) y el motor
    suelo: 0.12,                                  // y del suelo de la cabina
    tunel: 0.13,                                  // medio ancho del túnel central (entre los asientos)
  },
  volante: {
    c: [0.36, 0.70, 0.70],                        // centro del volante (y del cuadro, que va en el buje fijo)
    incl: 0.38,                                   // inclinación del plano del volante respecto a la vertical (rad; arriba hacia el conductor)
    diam: 0.35,                                   // diámetro exterior del aro
  },
  motor: {                                        // V16 a 90°, sin turbo, cigüeñal a lo largo del coche
    eje: 0.30,                                    // y del eje del cigüeñal
    z0: -0.36,                                    // z de la cara delantera del bloque (la que da a la cabina): cilindros 1 y 9
    z1: -1.30,                                    // z de la cara trasera del bloque (la que da a la caja de cambios)
    v: Math.PI / 2,                               // ángulo de la V
    diametro: 0.085, carrera: 0.0915,             // por cilindro (8,3 l ÷ 16 = 0,52 l): estimación, no se dice en el vídeo
  },
  caja: { z0: -1.30, z1: -1.95, y: 0.34 },        // caja de cambios de doble embrague (8 marchas) detrás del motor; el diferencial en el eje trasero
  motorTrasero: { c: [-0.27, 0.36, -1.66], r: 0.11, largo: 0.30 },   // motor eléctrico trasero (250 kW), pegado a la caja; eje a lo largo de z
  ejeDelantero: { c: [0, 0.354, 1.37], motores: 2 },                 // eje delantero eléctrico: un motor para cada rueda delantera
  bateria: {                                      // batería en T: el palo en el túnel central y el travesaño detrás de los asientos
    palo: { x: [-0.13, 0.13], y: [0.10, 0.42], z: [-0.16, 1.00] },
    travesano: { x: [-0.72, 0.72], y: [0.10, 0.62], z: [-0.30, -0.16] },
  },
  levanta: 1.30,                                  // cuánto sube el conjunto del motor al sacarlo (frases 3–9)
};
