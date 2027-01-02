"""Reloj del vídeo de la DGT, en segundos de vídeo y clavado a la voz de Javi (out/voz/palabras.json, lo hace ../voz.py). De aquí salen el movimiento, los sonidos y los subtítulos.
Las tres primeras escenas que se construyeron antes de tener la voz guardan su propio reloj: RELOJ[escena](t de vídeo) da el tiempo de escena y .inv() hace la vuelta."""
import numpy as np
FPS = 30
DUR = 57.2; TOTAL = round(DUR * FPS)


class Reloj:
    """Cúbica monótona por parejas (vídeo, escena): cambia de ritmo sin tirones."""
    def __init__(s, P): s.x, s.y = (np.array(q, float) for q in zip(*P)); s.m = s._p(s.x, s.y)
    @staticmethod
    def _p(x, y):
        h = np.diff(x); d = np.diff(y) / h; m = np.r_[d[0], [0 if a * b <= 0 else 3 * (p + q) / ((2 * q + p) / a + (q + 2 * p) / b) for a, b, p, q in zip(d[:-1], d[1:], h[:-1], h[1:])], d[-1]]; return m
    def __call__(s, t):
        x, y, m = s.x, s.y, s.m
        if t <= x[0]: return float(y[0] + (t - x[0]) * m[0])
        if t >= x[-1]: return float(y[-1] + (t - x[-1]) * m[-1])
        i = int(np.searchsorted(x, t, 'right') - 1); h = x[i + 1] - x[i]; u = (t - x[i]) / h; return float(y[i] * (1 + 2 * u) * (1 - u) ** 2 + h * m[i] * u * (1 - u) ** 2 + y[i + 1] * u * u * (3 - 2 * u) + h * m[i + 1] * u * u * (u - 1))
    def inv(s, q):
        a, b = s.x[0] - 1, s.x[-1] + 1
        for _ in range(40): c = (a + b) / 2; a, b = (c, b) if s(c) < q else (a, c)
        return (a + b) / 2


# reloj de escena del cañón (también lo usa la prensa, que va 1:1)
GOLPE = .10                                                                     # la prensa toca la chapa: «Veintiún»
T_DGT, T_ENJ, T_ROMPE, T_OSC, T_AGUJ = 3.25, 4.30, 4.92, 5.75, 8.70              # se escribe DGT · entra el enjambre · revienta el muro · a oscuras · por el agujero del tornillo
RELOJ = dict(canon=Reloj([(2.10, 2.10), (3.42, 3.25), (4.22, 4.30), (5.20, 4.92), (6.00, 5.75), (6.72, 6.55), (8.62, 8.70), (8.90, 8.95)]),
             puertas=Reloj([(15.12, 14.62), (15.43, 14.94), (16.08, 15.72), (16.70, 16.02), (17.22, 16.38), (17.72, 16.74), (18.02, 17.28), (18.12, 17.45)]))
def reloj(esc, t): return RELOJ[esc](t) if esc in RELOJ else t
# ciudad: luz · PASO 1 · se abre la tapa · reparte · todos listos · salen
T_LUZ, T_P1, T_ABRE, T_REPARTE, T_LISTO, T_SALE = 8.95, 11.19, 11.64, 12.98, 14.62, 14.74
# cerradura: PASO 3 · el contador echa a andar · 23 s · PASO 4 · gira
T_P3, T_27, T_23, T_P4, T_GIRA = 18.38, 24.32, 27.42, 28.84, 30.05
# intentos de la llave: (entra, dentro, sale, talla hasta)
IN = [(18.88, 19.62, 21.88, 22.72), (22.80, 23.14, 23.62, 24.22)]; _u = 24.25
for _d in (.40, .36, .31, .27, .23, .20, .17, .15): IN.append((_u, _u + _d * .30, _u + _d * .52, _u + _d * .98)); _u += _d
IN.append((_u, _u + .12, 99., 99.)); FIN27 = _u + .12                            # el último se queda dentro: el contador llega a 27
# chat: escribe · se retiran los cerrojos · se abre;  archivo: PASO 5 · el «+100» · los días · la alarma · «DÍAS» · la palanca
T_ESCRIBE, T_CERROJO, T_ESCOT = 31.00, 31.66, 31.82
T_P5, T_CIEN, T_DIAS0, T_ALARMA, T_DIAS, T_PALANCA = 32.50, 33.90, 35.42, 36.20, 37.02, 39.02
# coches: teclea Y · O;  ip: golpe de la prensa · sale el hilo;  calle: llama a la puerta;  móvil: FALSO · a tus padres
T_Y, T_O, T_IP, T_ENCH, T_CASA = 45.27, 45.62, 47.33, 48.02, 50.98
T_SMS, T_FALSO, T_TACHA, T_MAMA, T_PAPA, T_LLEGA, T_VISTO, T_NOMBRE, T_BARRE = 51.44, 52.87, 54.71, 55.74, 55.86, 56.20, 56.33, 56.47, 56.84
# cada escena es un trozo de la misma toma (segundos de vídeo)
TOMAS = dict(prensa=(0., 2.10), canon=(2.10, 8.90), ciudad=(8.90, 15.12), puertas=(15.12, 18.12), cerradura=(18.12, 30.55), chat=(30.55, 32.40), archivo=(32.40, 39.85), coches=(39.85, 46.15), ip=(46.15, 49.05), calle=(49.05, 51.30), movil=(51.30, 57.20))
