// Episodio 002: en qué momento (segundos desde el primer fotograma de la toma) pasa cada cosa que se cuenta. Lo usan la escena 3D, los rótulos y el sonido, para que todo caiga a la vez. q = cuándo suena cada palabra (ep002_plan.js)
const mz = (a, b, k) => a + (b - a) * k;
/** grada: la persona i (0–46 Instagram, 47–51 TikTok) cae en su sitio */
export const LLEGA = (q, i) => i < 47 ? .10 + (q.ig + .30 - .10) * (i / 47) ** .92 : q.tk + .05 + (i - 47) * .13;
/** nacen: la persona i salta del muelle (cae .78 después) · los cinco barcos salen del agua */
export const BRINCO = (q, i) => .42 + i * (q.barco - .62) / 10, NACE = q => [q.barco - .32, q.asi - .10, mz(q.asi, q.cinco, .36), mz(q.asi, q.cinco, .68), q.cinco - .02];
/** likes: el corazón i (0–123) entra en el faro */
export const LATE = (q, i) => .30 + (q.likes + .15 - .30) * (i / 124) ** .85;
/** niebla: el corazón i (0–63) entra en la Niebla: primero los de TikTok, luego los de Instagram, que la deshacen */
export const TIK = (q, i) => q.cien + .60 + i / 64 * (q.niebla - q.cien - .70), INS = (q, i) => q.ig + .72 + i / 64 * 1.35;
/** octavo: sube a bordo la persona i (2–9; las dos primeras ya están) */
export const SUBEN = (q, i) => q.ocho - .18 + (i - 2) * .115;
/** final: salta el barco i y sale su número */
export const SALE = i => .06 + (i - 1) * .15;
