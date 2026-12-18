// La cámara de «¿A cuántos grados salta?»: UNA sola cámara que no para (curva Hermite por estas llaves), sin cortes.
// Cada llave: [t, posición, foco, desplazamiento del foco en pantalla (fracción de media altura), fov]. Los tiempos son los
// de las cues (tiempos.json): al llegar otra voz, la cámara se reajusta sola.
// Marco: fachada en z = 0 mirando a +Z; el garaje en x ∈ [−8,2, −3,8]; la toma de la columna seca en x = 3,5; la calzada
// en z ∈ [5,25, 14,35]. La cámara siempre a ≥ 2,5 m de las personas.
export function keysCamara(T, V) {
  const K = [
    // 1–2 · el garaje: la puerta abierta con humo, el coche ardiendo dentro y el rociador junto a la entrada
    [-1.0, V(-2.2, 2.0, 13.3), V(-5.5, 3.05, -0.6), 0, 50],
    [0.0, V(-2.3, 2.05, 13.0), V(-5.55, 3.05, -0.6), 0, 50],
    [T.techo, V(-2.6, 2.15, 12.45), V(-5.65, 3.08, -0.6), 0, 50],
    [T.salta, V(-2.9, 2.25, 12.0), V(-5.75, 3.1, -0.6), 0, 50],
    [T.op98, V(-3.15, 2.3, 11.65), V(-5.8, 3.12, -0.6), 0, 50],
    [T.comenta, V(-3.25, 2.32, 11.55), V(-5.82, 3.12, -0.6), 0, 50],
    // 3 · a la fachada, desde la otra acera: la toma de la columna seca con el bombero, la manguera cruzando la calle y la
    //     autobomba con el otro bombero en la bomba; luego sube despacio por la tubería, planta a planta
    [T.columna + 0.45, V(5.8, 4.2, 18.6), V(4.3, 1.5, 4.0), 0, 40],
    [T.plantas3 + 0.2, V(4.6, 7.6, 19.4), V(3.6, 8.0, 0), 0, 56],
    [T.seccionamiento + 0.25, V(3.8, 13.3, 19.7), V(3.5, 14.0, 0), 0, 70],
    // 4 · todo el edificio: las llaves de las plantas 4 y 8
    [T.cuatro + 0.3, V(3.5, 17.9, 19.8), V(3.5, 18.0, 0), 0, 78],
    [T.racores, V(3.55, 18.05, 19.9), V(3.5, 18.1, 0), 0, 78],
    // 5 · baja por la fachada (la lupa enseña los racores de la toma)
    [T.cuatrocientos + 0.3, V(1.4, 9.2, 17.2), V(0.0, 7.2, 0), 0, 64],
    // 6 · vuelta al garaje
    [T.amarilla2, V(-1.7, 3.3, 13.6), V(-5.2, 3.0, -0.6), 0, 52],
    [T.c6, V(-2.6, 2.2, 12.6), V(-5.65, 3.08, -0.6), 0, 50],
    [T.grados6, V(-3.05, 2.25, 12.0), V(-5.75, 3.1, -0.6), 0, 50],
    // 7 · el móvil por delante; la cámara sigue acercándose despacio
    [T.end + 1.5, V(-3.7, 2.45, 11.0), V(-6.0, 3.15, -0.6), 0, 50],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  return K;
}
