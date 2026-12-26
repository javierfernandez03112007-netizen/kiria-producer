// Episodio 001 · «El océano que no existía»: qué toma se ve en cada momento. 30 fotogramas por segundo; los tiempos salen de voz/ep001_tiempos.json
export const FPS = 30, FIN = 1392, f = s => Math.round(s * 30);
export const TOMAS = [
  { k: 'gota', escena: 'gota', de: 0, a: f(3.06) },                                              // La gota cae y pinta el puerto
  { k: 'mapa', de: f(3.0), a: f(6.06) },                                                         // Nacen seis mares (2D: montaje)
  { k: 'central', escena: 'region', datos: { r: 'central' }, de: f(5.95), a: f(7.36) },          // Uno de puertos
  { k: 'norte', escena: 'region', datos: { r: 'norte' }, de: f(7.16), a: f(8.42) },              // Uno de hielo
  { k: 'paraiso', escena: 'region', datos: { r: 'paraiso' }, de: f(8.22), a: f(9.98) },          // Uno que huele a mango
  { k: 'tormentas', escena: 'region', datos: { r: 'tormentas' }, de: f(9.78), a: f(11.32) },     // Uno de tormentas
  { k: 'industrial', escena: 'region', datos: { r: 'industrial' }, de: f(11.12), a: f(12.98) },  // Uno que nunca duerme
  { k: 'desconocido', escena: 'region', datos: { r: 'desconocido' }, de: f(12.78), a: f(15.5) }, // Y uno del que nadie vuelve igual
  { k: 'logo', de: f(15.3), a: f(17.7) },                                                        // Cortinilla (2D)
  { k: 'vacio', escena: 'vacio', de: f(17.55), a: f(20.0) },                                     // Solo faltan… los pesqueros
  { k: 'nora', escena: 'nora', de: f(19.9), a: f(22.3) },                                        // Los pones tú
  { k: 'nace', escena: 'nace', de: f(22.2), a: f(26.4) },                                        // Nace un barco
  { k: 'faro', escena: 'faro', de: f(26.3), a: f(29.68) },                                       // El faro trae dos más
  { k: 'niebla', escena: 'niebla', de: f(29.5), a: f(34.8) },                                    // La Niebla se lleva dos
  { k: 'cuentas', escena: 'cuentas', de: f(34.7), a: f(37.6) },                                  // Cero
  { k: 'subes', escena: 'subes', de: f(37.45), a: f(40.5) },                                     // ¿Subes?
  { k: 'nombre', de: f(40.35), a: f(45.9) },                                                     // Sin nombre (2D sobre el mapa)
  { k: 'cierre', de: f(45.55), a: FIN },                                                         // El color vuelve a la gota (la primera toma, al revés)
];
