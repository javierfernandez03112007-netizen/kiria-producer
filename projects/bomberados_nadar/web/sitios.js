// EL MAPA de «¡Que se ahoga!» (metros; Y arriba; el agua, en y = 0). El dron mira hacia −Z: a su derecha, +X; a su izquierda, −X. El sol, bajo y dorado, entra por detrás del dron y por la izquierda: las caras que nos miran llevan sol.
// De delante a atrás: el hombre que se ahoga y su kayak volcado · la punta del PANTALÁN (el arcón rojo con el móvil a la izquierda, ÉL a la derecha) · los CINCO, sentados en su borde izquierdo · las calles de los nadadores, a la izquierda del pantalán, hacia el fondo ·
// el velero · la otra orilla. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const GR = Math.PI / 180;

// ------------------------------------------------------------------ el PANTALÁN flotante: tablas a lo ancho, a lo largo de Z; la punta, en z = 0; al fondo dobla a la derecha (la pasarela a tierra)
export const PAN = { x0: 0.35, x1: 2.25, z0: -16, y: 0.50, tabla: 0.142, junta: 0.010, grueso: 0.034 }, PASARELA = { x0: 2.25, x1: 24, z0: -16, z1: -14.4 };
export const PILOTES = [[2.40, -1.98], [2.40, -8.2], [0.20, -14.2], [9.0, -16.15], [16.0, -16.15]], PILOTE = { r: 0.12, alto: 1.42 };
// el ARCÓN rojo de material, en la punta, a la izquierda; encima, SOLO el móvil, de pie (apagado hasta la frase 6), mirando hacia fuera y un poco a la derecha
export const ARCON = { x: 0.76, z: -0.27, ancho: 0.66, alto: 0.40, fondo: 0.40, y0: PAN.y };
export const MOVIL = { x: 0.78, y: PAN.y + 0.40 + 0.0800, z: -0.19, ancho: 0.0745, alto: 0.158, inclina: -20, yaw: 16 };            // centro de la PANTALLA

// ------------------------------------------------------------------ ÉL. yaw 0 mira a +Z (al dron) · −90 a −X · 180 al fondo
export const EL = {
  punta: { x: 1.56, z: -0.42, yaw: -20 },                                                        // la portada: de cara, en la punta, a la derecha del arcón
  borde: { x: 1.46, z: -0.17, yaw: -14 },                                                        // al filo, para tocar el agua con la punta del pie
  agacha: { x: 1.36, z: -0.26, yaw: -52 },                                                       // agachado al filo, enseñándole la página al del agua
  coge: { x: 1.52, z: -0.95, yaw: -24 },                                                         // donde coge el aro
  salta: { x: 0.50, z: -1.12, yaw: -96 },                                                        // el último pie en las tablas: se tira hacia −X
  entra: { x: -1.75, z: -1.30 }, sale: { x: -2.0, z: -2.70 },                                    // por dónde entra en el agua y por dónde asoma
};
// ------------------------------------------------------------------ LAS CALLES (x) y por dónde va cada uno. TÚ y cinco rivales
export const CALLE = { tu: -1.80, r: [-1.05, -1.80, -4.10, -3.52, -0.33] };                       // r[0] = RIVAL 1 … r[4] = RIVAL 5 (el 2 va detrás de TÚ, por su calle)
export const BANCO = { x: 0.55, yaw: -90, r: [-5.2, -4.3, -3.4, -6.1, -7.0] };                    // (z) dónde está sentado cada rival: en el borde izquierdo, con los pies colgando
export const BOYAS = [{ z: -9.0, n: 'LEGISLACIÓN' }, { z: -9.8, n: 'HIDRÁULICA' }, { z: -10.6, n: 'RESCATE' }], BOYA_X = CALLE.tu - 0.86;
// ------------------------------------------------------------------ EL HOMBRE del agua y su kayak: por dónde se los va llevando la corriente
export const HOMBRE = { ini: { x: 0.84, z: 0.80 }, pie: { x: 0.87, z: 0.22 }, lado: { x: 0.50, z: 0.64 }, camino: [[-1.4, 1.9], [-4.1, 0.9], [-4.5, -2.4], [-3.0, -6.2]], fin: { x: -1.95, z: -13.1 } };
export const KAYAK = { ini: { x: 2.74, z: 1.70, yaw: 52 }, lado: { x: 3.65, z: 2.45, yaw: 62 }, fin: { x: 7.5, z: 4.6, yaw: 80 }, largo: 2.75 };          // entra por la derecha del cuadro, delante del pantalán; se aparta antes de que el dron baje a los pies
// ------------------------------------------------------------------ alrededor del hombre, a salvo, los seis (frase 8): [x, z] respecto a HOMBRE.fin; el primero, TÚ. El dron los mira desde +Z y desde arriba
export const CORRO = [[-0.80, 0.08], [0.88, 0.12], [0.56, 1.24], [-0.92, 1.12], [-0.88, -1.15], [1.00, -1.15]],
  VIA = [[], [], [], [[-3.52, -13.10]], [[-0.36, -13.15]]];      // VIA: por dónde rodea cada rival hasta su sitio

// ------------------------------------------------------------------ EL VELERO con la oferta en la vela: cruza por el fondo de derecha a izquierda. La vela mira a +Z
export const VELA = { ancho: 6.6, alto: 10.2, y0: 1.35, x: -2.6, z: -22 };                       // dónde está cuando se lee
// ------------------------------------------------------------------ las olas de verdad (las que mueven a los cuerpos): [largo de onda, rumbo en grados, altura, fase]
export const OLAS = [[4.6, 196, 0.020, 0.4], [3.1, 232, 0.014, 2.1], [2.15, 171, 0.0100, 4.0], [1.35, 214, 0.0050, 1.2], [0.93, 150, 0.0034, 5.1]];
