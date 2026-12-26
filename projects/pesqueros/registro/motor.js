// PESQUEROS AL PODER · motor del registro oficial. Es una función pura: entra la lista de partes (lo único que se apunta a mano) y sale TODO calculado.
// La usan la página del registro, la línea de órdenes y el mundo en 3D, así que el número de barcos que se ve en el vídeo es siempre el del registro.
//
// Reglas de Javi (26-12-2026), sin cambiar nada:
//   · cada 10 seguidores nuevos (TikTok + Instagram, sumados) → 1 barco
//   · cada 100 likes de un vídeo de TikTok     → desaparecen 2 barcos
//   · cada 100 likes de un vídeo de Instagram  → aparecen 2 barcos
//   · cada barco lleva 10 plazas de tripulación
// Para no contar nada dos veces: de cada red se guarda el MÁXIMO de seguidores visto, y de cada vídeo el MÁXIMO de likes visto. Solo cuenta lo que supera ese máximo.
export const REGLAS = { seguidoresPorBarco: 10, likesPorTramo: 100, barcosPorTramo: 2, tripulacion: 10 };

export const REGIONES = {
  central: { n: 1, nombre: 'Mar Central', puertos: ['Puerto Mayor', 'Villa Ancla', 'Cala Naranja'], bandera: ['#1E6FE0', '#FFFFFF', '#FFC21A'] },
  norte: { n: 2, nombre: 'Mar del Norte', puertos: ['Puerto Escarcha', 'Fiordo Rojo', 'Cabo Aurora'], bandera: ['#17375E', '#7FE3D4', '#FFFFFF'] },
  paraiso: { n: 3, nombre: 'Islas del Paraíso', puertos: ['Puerto Coral', 'Bahía Mango', 'Playa Tortuga'], bandera: ['#FF5C8A', '#FFD23F', '#19C3B2'] },
  tormentas: { n: 4, nombre: 'Mar de las Tormentas', puertos: ['Puerto Trueno', 'Roca Torcida', 'Refugio del Rayo'], bandera: ['#4B2E83', '#F7E733', '#22252E'] },
  industrial: { n: 5, nombre: 'Mar Industrial', puertos: ['Puerto Grúa', 'Astilleros Remache', 'Dique Humo'], bandera: ['#F2711C', '#3A4757', '#F4E3C1'] },
  desconocido: { n: 6, nombre: 'Océano Desconocido', puertos: ['Puerto Perdido', 'Las Ruinas', 'Isla Sin Nombre'], bandera: ['#1B1140', '#38F2D0', '#C44CF0'] },
};

export const TIPOS = {
  pesquero: { nombre: 'Pesquero', peso: 30 }, velero: { nombre: 'Velero', peso: 13 }, remolcador: { nombre: 'Remolcador', peso: 8 }, ferri: { nombre: 'Ferri', peso: 8 }, mercante: { nombre: 'Buque mercante', peso: 9 },
  yate: { nombre: 'Yate', peso: 9 }, investigacion: { nombre: 'Barco de investigación', peso: 6 }, transporte: { nombre: 'Barco de transporte', peso: 7 }, servicios: { nombre: 'Barco de servicios marítimos', peso: 6 }, crucero: { nombre: 'Crucero', peso: 4 },
};
// Los diez fundadores: uno de cada tipo, con nombre propio (se pueden rebautizar por votación).
export const FUNDADORES = [['pesquero', 'La Primera'], ['velero', 'Viento Amigo'], ['remolcador', 'Forzudo'], ['ferri', 'Ida y Vuelta'], ['mercante', 'Gran Mercado'], ['yate', 'Caracola'], ['investigacion', 'La Curiosa'], ['transporte', 'Mil Cajas'], ['servicios', 'Naranja Uno'], ['crucero', 'La Verbena']];
export const CASCOS = ['#E5392F', '#1E6FE0', '#12A594', '#FF8A1F', '#7A3FE0', '#F5B800', '#0F3F73', '#E8478C', '#3FA34D', '#C4552D', '#2BB3E8', '#5B6B7F'];
export const FRANJAS = ['#FFFFFF', '#FFD23F', '#FF6B4A', '#BFF0FF', '#FFF1D6', '#22314A'];
const QUIEN = ['Sirena', 'Gaviota', 'Marea', 'Estrella', 'Tortuga', 'Brisa', 'Perla', 'Galerna', 'Sardina', 'Ballena', 'Corriente', 'Nube', 'Ola', 'Caracola', 'Luna', 'Anchoa', 'Medusa', 'Espuma', 'Rosa', 'Golondrina', 'Tormenta', 'Aurora', 'Lubina', 'Dorada', 'Nutria', 'Bruma', 'Amapola', 'Sal', 'Campana', 'Cometa'];
const COMO = ['Valiente', 'Feliz', 'Veloz', 'Azul', 'de Oro', 'Traviesa', 'Eterna', 'del Alba', 'Bonita', 'Rebelde', 'de Plata', 'Alegre', 'Viajera', 'Fuerte', 'del Sur', 'Loca', 'Serena', 'Brillante', 'de Papel', 'Salvaje', 'Dormilona', 'del Norte', 'Invencible', 'Risueña', 'Curranta', 'Mágica', 'Coqueta', 'de Verano', 'Incansable', 'Soñadora'];

// Azar con semilla: el mismo número da siempre lo mismo, en cualquier máquina.
export function semilla(txt) { let h = 1779033703 ^ txt.length; for (let i = 0; i < txt.length; i++) { h = Math.imul(h ^ txt.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }
export function azar(txt) { let a = semilla(txt); return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const num = id => 'PP-' + String(id).padStart(4, '0');

/** Ficha de un barco: sale entera de su número, así que es la misma en todos los episodios. */
export function ficha(id) {
  const r = azar('barco ' + id), f = FUNDADORES[id - 1]; let tipo = f && f[0];
  if (!tipo) { let t = r() * Object.values(TIPOS).reduce((a, q) => a + q.peso, 0); tipo = Object.keys(TIPOS).find(k => (t -= TIPOS[k].peso) < 0) || 'pesquero'; } else r();
  const reg = id <= 40 ? 'central' : ['central', 'central', 'norte', 'paraiso', 'paraiso', 'tormentas', 'industrial'][Math.floor(r() * 7)], casco = CASCOS[Math.floor(r() * CASCOS.length)], franja = FRANJAS[Math.floor(r() * FRANJAS.length)];
  const p = REGIONES[reg].puertos, i = (id * 7919) % (QUIEN.length * COMO.length), vuelta = Math.floor((id - 1) / (QUIEN.length * COMO.length));     // 900 nombres distintos antes de repetir; después, «II», «III»…
  return { id, numero: num(id), nombre: f ? f[1] : `${QUIEN[i % QUIEN.length]} ${COMO[Math.floor(i / QUIEN.length)]}${vuelta ? ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][vuelta - 1] : ''}`, tipo, casco, franja, region: reg, puerto: p[Math.floor(r() * p.length)], bandera: REGIONES[reg].nombre, plazas: REGLAS.tripulacion, variante: Math.floor(r() * 1000) };
}

const entero = (n, que) => { if (!Number.isInteger(n) || n < 0) throw new Error(`${que}: tiene que ser un número entero de 0 en adelante (has puesto «${n}»)`); return n; };

/** partes: [{ fecha:'2027-01-02', ep:1, tiktok:120, instagram:85, likes:[{ red:'tiktok'|'instagram', video:'001', likes:340 }], nombres:[{ barco:3, nombre:'…' }] }, …]  (cifras TOTALES de cada momento, no lo nuevo) */
export function calcular(partes) {
  const max = { tiktok: 0, instagram: 0 }, vid = {}, barcos = [], libro = [], G = REGLAS; let sinEfecto = 0, porSeg = 0, ultimo = { tiktok: 0, instagram: 0 };
  const vivos = () => barcos.filter(b => b.estado === 'navegando'), alta = (n, d) => { const ids = []; for (let i = 0; i < n; i++) { const b = { ...ficha(barcos.length + 1), estado: 'navegando', origen: d.motivo, alta: d.fecha, ep: d.ep }; if (d.motivo === 'seguidores') { porSeg++; b.tripulantes = [G.tripulacion * (porSeg - 1) + 1, G.tripulacion * porSeg]; } barcos.push(b); ids.push(b.id); } return ids; };
  const orden = partes.map((p, i) => ({ ...p, i })).sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.i - b.i));
  for (const p of orden) {
    const d = { fecha: p.fecha, ep: p.ep ?? null };
    for (const red of ['tiktok', 'instagram']) if (p[red] != null) { ultimo[red] = entero(p[red], 'seguidores de ' + red); max[red] = Math.max(max[red], p[red]); }
    const toca = Math.floor((max.tiktok + max.instagram) / G.seguidoresPorBarco) - porSeg; if (toca > 0) libro.push({ ...d, tipo: 'alta', motivo: 'seguidores', barcos: alta(toca, { ...d, motivo: 'seguidores' }) });
    // primero lo que suma (Instagram) y luego lo que resta (TikTok): siempre el mismo orden
    for (const red of ['instagram', 'tiktok']) for (const l of (p.likes || []).filter(q => q.red === red)) {
      const k = red + ':' + l.video, v = vid[k] ??= { red, video: l.video, max: 0, tramos: 0 }; v.max = Math.max(v.max, entero(l.likes, `likes del vídeo ${l.video}`)); const n = Math.floor(v.max / G.likesPorTramo) - v.tramos; if (n <= 0) continue; const de = v.tramos * G.likesPorTramo; v.tramos += n;
      const e = { ...d, red, video: l.video, tramo: `${de} → ${v.tramos * G.likesPorTramo} likes` };
      if (red === 'instagram') libro.push({ ...e, tipo: 'alta', motivo: 'instagram', barcos: alta(n * G.barcosPorTramo, { ...d, motivo: 'instagram' }) });
      else {                                                 // a quién se lleva la niebla: sorteo con semilla pública (vídeo + tramo), repetible por cualquiera
        const r = azar(`niebla ${l.video} ${de} ${v.tramos}`), pool = vivos(), pide = n * G.barcosPorTramo, ids = []; while (ids.length < pide && pool.length) { const b = pool.splice(Math.floor(r() * pool.length), 1)[0]; b.estado = 'perdido'; b.baja = p.fecha; b.bajaEp = d.ep; ids.push(b.id); }
        sinEfecto += pide - ids.length; libro.push({ ...e, tipo: 'baja', motivo: 'tiktok', barcos: ids, sinEfecto: pide - ids.length });
      }
    }
    for (const n of p.nombres || []) { const b = barcos[n.barco - 1]; if (!b) throw new Error(`no existe el barco ${num(n.barco)}`); libro.push({ ...d, tipo: 'nombre', barcos: [b.id], antes: b.nombre, ahora: n.nombre }); b.nombre = n.nombre; }
  }
  const cu = f => barcos.filter(f).length, total = { seguidores: ultimo.tiktok + ultimo.instagram, tiktok: ultimo.tiktok, instagram: ultimo.instagram, maximo: max.tiktok + max.instagram, creados: cu(b => b.origen === 'seguidores'), ganados: cu(b => b.origen === 'instagram'), perdidos: cu(b => b.estado === 'perdido'), actuales: cu(b => b.estado === 'navegando'), sinEfecto, faltan: G.seguidoresPorBarco - (max.tiktok + max.instagram) % G.seguidoresPorBarco, episodios: new Set(partes.map(p => p.ep).filter(e => e != null)).size };
  total.tripulaciones = total.actuales; total.tripulantes = total.actuales * G.tripulacion; const r = { total, libro, barcos, videos: Object.values(vid) }; comprobar(r, max); return r;
}

/** Las cuentas se comprueban solas por otro camino; si algo no cuadra, se para. */
export function comprobar({ total: t, barcos, videos }, max) {
  const G = REGLAS, sum = red => videos.filter(v => v.red === red).reduce((a, v) => a + Math.floor(v.max / G.likesPorTramo) * G.barcosPorTramo, 0), ok = (c, m) => { if (!c) throw new Error('EL REGISTRO NO CUADRA: ' + m); };
  ok(t.creados === Math.floor((max.tiktok + max.instagram) / G.seguidoresPorBarco), 'barcos por seguidores'); ok(t.ganados === sum('instagram'), 'barcos ganados en Instagram'); ok(t.perdidos + t.sinEfecto === sum('tiktok'), 'barcos perdidos en TikTok');
  ok(t.actuales === t.creados + t.ganados - t.perdidos && t.actuales >= 0, 'barcos actuales'); ok(new Set(barcos.map(b => b.id)).size === barcos.length, 'números repetidos');
}
