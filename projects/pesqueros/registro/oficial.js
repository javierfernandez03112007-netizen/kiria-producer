// PARTES OFICIALES: las cifras que ha dado Javi, episodio a episodio (TOTALES de ese momento). De aquí sale el número de barcos de cada vídeo. Nunca nombres de seguidores.
import { SIETE } from '../web/siete.js';
export const PARTES = [
  { fecha: '2026-12-27', ep: 2, tiktok: 5, instagram: 47, likes: [{ red: 'instagram', video: '001', likes: 124 }], nombres: SIETE.map(b => ({ barco: b.id, nombre: b.nombre, dibujo: b.tipo, clase: b.clase, casco: b.casco, franja: b.franja, region: b.region })) },
];
