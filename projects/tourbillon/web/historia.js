// «El Bugatti Tourbillon por dentro»: LOS TIEMPOS de la voz de Javi (ElevenLabs, 9-12; tiempos.json: cada palabra con su segundo).
// ESCRITO POR marcas.py (no editar a mano: cambiar marcas.py y volver a ejecutarlo).
// Una sola cámara continua: no hay planos. M = segundo (absoluto) en que empieza cada palabra que cambia la imagen; F = inicio y fin
// de cada frase; TRAMOS = partes del vídeo para orientarse (no son cortes); RUGIDO = hueco sin voz antes del cierre.
export const FIN = 55.96;   // la voz acaba en 54,76 s; 1,20 s de cola (igual que el montaje)
export const RUGIDO = [50.87, 52.47];
export const F = [
  [0.00, 4.91],   // 1 El nuevo Bugatti tiene dieciséis cilindros y necesita tres motores eléctricos.
  [5.51, 11.34],   // 2 Sus relojes los montan relojeros suizos: más de seiscientas piezas, con zafiros y rubíes.
  [11.69, 14.25],   // 3 Detrás de ti va el motor. Vamos a sacarlo.
  [14.95, 21.77],   // 4 En cada cilindro, una chispa hace explotar aire y gasolina… y la explosión empuja el pistón, que hace girar el cigüeñal.
  [22.07, 26.12],   // 5 A nueve mil vueltas, el motor hace mil doscientas explosiones por segundo.
  [26.46, 31.73],   // 6 Su antecesor llevaba cuatro turbos: meten aire a presión… más aire, más explosión.
  [32.03, 35.84],   // 7 Pero un turbo tarda en soplar: necesita que el motor ya vaya rápido.
  [36.19, 41.50],   // 8 Este no lleva ni uno: pesa ciento cincuenta kilos menos… pero le falta ese empujón.
  [41.81, 46.02],   // 9 Por eso lleva los eléctricos: hacen lo que hacían los turbos… pero desde parado.
  [46.37, 50.87],   // 10 Mil de gasolina, ochocientos eléctricos: mil ochocientos caballos.
  [52.47, 54.76],   // 11 Mándaselo a quien dice que la gasolina está muerta.
];
export const M = {
  nuevo: 0.16, bugatti: 0.48, dieciseis: 1.36, cilindros: 2.00, necesita: 2.88, tres: 3.49, motores: 3.76, electricos: 4.24,
  sus: 5.51, relojes: 5.67, montan: 6.37, relojeros: 6.77, suizos: 7.33, mas: 8.13, seiscientas: 8.53, piezas: 9.25, zafiros: 10.15, rubies: 10.83,
  detras: 11.69, ti: 12.22, motor3: 12.78, vamos: 13.41, sacarlo: 13.79,
  en4: 14.95, cilindro: 15.29, chispa: 16.09, explotar: 16.81, aire: 17.29, gasolina: 17.77, explosion: 18.81, empuja: 19.29, piston: 19.93, girar: 20.73, ciguenal: 21.13,
  nueve: 22.20, vueltas: 22.77, motor5: 23.33, mil5: 23.89, doscientas: 24.11, explosiones: 24.85, segundo: 25.65,
  antecesor: 26.59, cuatro: 27.61, turbos: 27.93, meten: 28.71, aire6: 29.05, presion: 29.45, masaire: 30.09, aire6b: 30.33, masexplosion: 30.89, explosion6: 31.13,
  pero7: 32.03, turbo7: 32.29, tarda: 32.69, soplar: 33.17, necesita7: 33.87, motor7: 34.53, rapido: 35.49,
  este: 36.19, uno: 37.21, pesa: 37.73, ciento: 38.07, kilos: 38.87, menos: 39.35, pero8: 39.97, falta: 40.31, empujon: 40.95,
  eso: 41.91, electricos9: 42.71, hacen: 43.56, turbos9: 44.56, pero9: 45.19, desde: 45.36, parado: 45.68,
  mil10: 46.37, gasolina10: 46.80, ochocientos10: 47.60, electricos10: 48.32, mil10b: 49.18, ochocientos10b: 49.32, caballos: 50.24,
  mandaselo: 52.47, dice: 53.30, gasolina11: 53.69, muerta: 54.39,
};
export const TRAMOS = [
  ['dron', 0.00, 4.91],
  ['picado', 4.91, 5.51],
  ['relojes', 5.51, 11.54],
  ['sacar', 11.54, 14.65],
  ['cilindro', 14.65, 21.92],
  ['v16', 21.92, 26.31],
  ['turbos', 26.31, 31.88],
  ['retraso', 31.88, 36.04],
  ['sinturbos', 36.04, 41.66],
  ['electricos', 41.66, 46.22],
  ['montaje', 46.22, 50.87],
  ['rugido', 50.87, 52.32],
  ['cierre', 52.32, 55.96],
];
export const tramoEn = t => TRAMOS.find(x => t >= x[1] && t < x[2]) || TRAMOS[TRAMOS.length - 1];
