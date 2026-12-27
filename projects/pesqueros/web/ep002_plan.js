// Episodio 002 · «Los primeros barcos»: qué toma se ve en cada momento. 30 fotogramas por segundo. Todo sale de voz/ep002_tiempos.json: si cambia la voz, se recoloca solo.
import { GRUPO } from './grupos.js';
const URLT = new URL('../voz/ep002_tiempos.json', import.meta.url), nodo = typeof window === 'undefined';
export const T = nodo ? JSON.parse((await import('fs')).readFileSync(URLT)) : await (await fetch(URLT)).json();
export const FPS = 30, f = s => Math.round(s * 30), nrm = w => w.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
/** segundo en que empieza (o acaba) la palabra w de la frase i; n = cuál, si se repite */
export const di = (i, w, n = 1) => { const q = T.palabras.filter(p => p.f === i && nrm(p.w) === nrm(w))[n - 1]; if (!q) throw Error(`frase ${i}: no está «${w}»`); return q.a; }, acaba = (i, w, n = 1) => T.palabras.filter(p => p.f === i && nrm(p.w) === nrm(w))[n - 1].b;
export const ini = i => T.frases[i].a, FINVOZ = T.frases.at(-1).b, FIN = f(FINVOZ + 1.05), GORDO = .12;
/** cortes: segundo en que entra cada toma */
export const C = { salto: 0, cartel: di(0, 'El') - .12, puerto: di(0, '¡Los') - .06, grada: ini(1) - .08, nacen: ini(2) - .08, likes: ini(3) - .08, thor: ini(4) - .08, sunny: ini(5) - .10, salada: ini(6) - .10, seismares: ini(7) - .10, tiburon: ini(8) - .10, titanic: ini(9) - .10, mareastrum: ini(10) - .10, niebla: ini(11) - .08, octavo: di(12, 'Y') - .06, final: ini(13) - .08 };
const K = Object.keys(C), L = 8; // 8 fotogramas de solape a cada lado para los pasos
/** momentos de cada toma (segundos desde su primer fotograma) */
const Q = { salto: { marineros: di(0, 'marineros!') }, cartel: { vacio: di(0, 'vacío.') }, puerto: { barcos: di(0, 'barcos'), llegado: di(0, 'llegado!') },
  grada: { ig: di(1, 'cuarenta'), tk: di(1, 'TikTok,'), cinco: di(1, 'cinco.'), total: di(1, 'total,'), n52: di(1, '¡cincuenta'), hab: di(1, 'habitantes!') }, nacen: { diez: di(2, 'diez'), barco: di(2, 'barco,'), asi: di(2, 'así'), cinco: di(2, 'cinco.') },
  likes: { cien: di(3, 'ciento'), likes: di(3, 'likes.'), dos: di(3, '¡Dos'), siete: di(3, 'siete.') }, thor: { thor: di(4, 'Thor,'), olas: di(4, 'olas'), trueno: di(4, 'trueno.') }, sunny: { nombre: di(5, 'Thousand'), alegre: di(5, 'alegre'), busca: di(5, 'busca') },
  salada: { nombre: di(6, 'Agua'), rumbo: di(6, 'rumbo'), paraiso: di(6, 'paraíso.') }, seismares: { esconde: di(7, 'esconde'), nombre: di(7, 'Seis'), cubierto: di(7, 'cubierto') }, tiburon: { acerca: di(8, 'acerca'), guerra: di(8, 'guerra'), forma: di(8, 'forma'), tib: di(8, 'tiburón.'), fin: T.frases[8].b },
  titanic: { sirena: di(9, 'sirena'), es: di(9, '¡Es'), nombre: di(9, 'Titanic!') }, mareastrum: { nombre: di(10, 'Mareastrum,'), voraz: di(10, 'Voraz'), pequeno: di(10, 'pequeño'), valiente: di(10, 'valiente.') }, niebla: { cien: di(11, 'cien'), ...(T.palabras.some(p => nrm(p.w) === 'hunden') ? { niebla: di(11, 'hunden') - .45, lleva: di(11, 'hunden') } : { niebla: di(11, 'Niebla'), lleva: di(11, 'lleva') }), dos: di(11, 'dos'), ig: ini(12), mas: di(12, 'más.') },
  octavo: { ocho: di(12, 'ocho'), nace: di(12, '¡nace') }, final: { fav: di(13, 'favorito?'), com: di(13, '¡Coméntalo,'), sig: di(13, 'síguenos'), sube: di(13, 'sube'), bordo: di(13, 'bordo!') } };
export const TOMAS = K.map((k, i) => { const de = Math.max(0, f(C[k]) - (i ? L : 0)), a = i < K.length - 1 ? f(C[K[i + 1]]) + L : FIN; return { k, escena: k, local: 1, de, a, datos: { dur: (a - de) / FPS, q: Object.fromEntries(Object.entries(Q[k]).map(([n, s]) => [n, +(s - de / FPS).toFixed(3)])) } }; });
/** las 52 personas: 47 de Instagram y 5 de TikTok, de diez en diez por barco; quien no está en la lista sale con «¿eres tú?» */
export const letreros = ({ instagram, tiktok }) => { const ig = [...instagram]; while (ig.length < 47) ig.push('¿eres tú?'); return [...ig.slice(0, 47), ...tiktok].map((n, i) => [n, GRUPO[Math.min(5, Math.floor(i / 10))]]); };
