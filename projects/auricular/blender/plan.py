"""Reloj de «El silencio está hecho de ruido» (segundos de vídeo): de aquí salen el movimiento, los sonidos y los subtítulos, para que coincidan al fotograma.
FRASES = (empieza en la voz original, acaba, segundo del vídeo en el que se coloca). N(x) pasa de la voz original al vídeo."""
import math
FPS = 30
FRASES = [(.06, 1.525, .20), (1.845, 2.89, 2.10), (3.545, 4.275, 4.05), (4.86, 5.335, 5.35), (5.765, 6.295, 6.75), (6.75, 7.305, 8.15), (7.73, 8.365, 9.55), (8.855, 9.405, 10.95), (9.99, 11.005, 13.30), (11.45, 12.2, 14.65),
          (12.61, 13.455, 15.75), (13.695, 15.295, 16.85), (15.845, 16.94, 19.0), (17.26, 19.035, 20.70), (19.765, 23.33, 22.90), (23.645, 24.365, 26.90), (24.905, 25.81, 28.20), (26.295, 27.32, 29.75), (27.655, 28.74, 31.30),
          (29.38, 31.18, 33.75), (31.465, 32.415, 35.95), (32.805, 34.37, 37.25), (35.015, 35.58, 39.30), (35.895, 37.335, 40.15), (37.84, 38.74, 42.05), (39.11, 40.63, 43.50), (41.265, 42.12, 45.60), (42.67, 43.35, 48.10), (43.71, 44.575, 49.35), (45.095, 47.16, 50.85)]


def N(x):
    a, _, v = next((q for q in reversed(FRASES) if q[0] - .12 <= x), FRASES[0]); return x - a + v
def palabra(ini, fin):
    """Horas en el vídeo de una palabra oída entre ini y fin en la voz original (al reconocedor se le adelanta la primera de cada frase: manda el centro de la palabra)."""
    a, b, v = next((q for q in reversed(FRASES) if q[0] - .25 <= (ini + fin) / 2), FRASES[0]); s = max(ini, a); return s - a + v, max(s + .06, fin) - a + v


DUR = 54.0; TOTAL = round(DUR * FPS)
# trozos para repartir el dibujo (todo es un solo escenario y una sola toma)
TOMAS = dict(gancho=(0., 4.4), piezas=(4.4, 13.0), micros=(13.0, 18.6), ola=(18.6, 27.6), choque=(27.6, 33.4), motores=(33.4, 39.1), gente=(39.1, 45.3), monta=(45.3, 50.4), estuche=(50.4, 54.0))
# ---------- piezas: el círculo (10 radios: una grande fuera y una pequeña dentro; la trasera, en el centro) ----------
R1, R2 = 11.8, 6.5
FUERA = ['punta', 'membrana', 'copa', 'bateria', 'antena', 'placa', 'tactil', 'tapa', 'casco', 'junta']
DENTRO = ['rejilla', 'bobina', 'iman', 'pines', 'iman1', 'chip', 'ventana', 'guia', 'micro3', 'iman2']
def angulo(n): return -36. * (FUERA.index(n) if n in FUERA else DENTRO.index(n))
# gancho: cada pieza se separa y hace «tic» en TIC[n]; al cerrarse, en CLAC[n]
TORRE = ['punta', 'rejilla', 'casco', 'micro3', 'junta', 'membrana', 'bobina', 'iman', 'copa', 'bateria', 'antena', 'placa', 'chip', 'tactil', 'trasera', 'tapa']
TIC = {n: .10 + .088 * i for i, n in enumerate(TORRE)}
CIERRE = ['tactil', 'chip', 'placa', 'antena', 'bateria', 'copa', 'iman', 'bobina', 'membrana', 'junta', 'micro3', 'casco', 'rejilla', 'punta', 'tapa']          # de dentro hacia fuera
CLAC = {n: 3.20 + .021 * i for i, n in enumerate(CIERRE)}; CLAC['trasera'] = 3.18
# desmontar: (sale del auricular, llega delante de la cámara o None, aterriza)
CAE = dict(punta=(5.00, 5.42, 6.20), rejilla=(5.56, None, 6.34), casco=(5.86, None, 6.56), micro3=(6.14, None, 6.72), junta=(6.26, None, 6.88), membrana=(6.55, 6.98, 7.88), bobina=(6.55, 6.98, 7.78), iman=(6.55, 6.98, 7.68), copa=(6.55, 6.98, 7.58),
           iman2=(7.30, None, 8.02), bateria=(7.95, 8.38, 9.02), pines=(8.45, None, 9.18), ventana=(8.62, None, 9.34), guia=(8.79, None, 9.50), iman1=(8.96, None, 9.66), antena=(9.35, 9.80, 10.46), placa=(10.70, 11.14, 11.86), chip=(10.70, 11.14, 11.66), tactil=(11.34, None, 12.08), tapa=(11.52, None, 12.30), trasera=(11.95, None, 12.52))
# volver a montar: sale del círculo, encaja
VUELVE_ORDEN = ['tactil', 'chip', 'placa', 'antena', 'iman1', 'guia', 'pines', 'ventana', 'bateria', 'iman2', 'copa', 'iman', 'bobina', 'membrana', 'junta', 'micro3', 'casco', 'rejilla', 'punta', 'tapa']
_t, VUELVE = 46.02, {}
for _i, _n in enumerate(VUELVE_ORDEN): _t += ({'chip': .150, 'casco': .180, 'rejilla': .135, 'punta': .130}.get(_n, .1125 - .0020 * _i)) if _i else 0; VUELVE[_n] = (_t - .42, _t + .10)
VUELVE['trasera'] = (45.45, 46.0); BROTA = {n: 45.17 + .013 * i for i, n in enumerate(FUERA + DENTRO)}
# ---------- olas de bolitas ----------
VAR = 27; PASO = .72; XV = [(-VAR / 2 + .5 + i) * PASO for i in range(VAR)]; MEDIO, SEP, AMP, RB = 10., 2.6, 1.95, .345
def frente(t): return 9.9 - 19.8 * max(0., min(1., (t - 19.15) / 7.4))               # la ola de ruido avanza a cámara lenta de derecha a izquierda
def llega_ola(x): return 19.15 + 7.4 * (9.9 - x) / 19.8
COPIA = [23.30 + 3.30 * (1 - (i / (VAR - 1))) ** .92 for i in range(VAR)]             # la bolita de cobre de la varilla i ocupa su sitio
JUNTA = [30.42 + .62 * (1 - i / (VAR - 1)) for i in range(VAR)]                        # se encuentran
NADA = [31.42 + .80 * (1 - abs(2 * i / (VAR - 1) - 1)) for i in range(VAR)]            # desaparecen de las puntas al centro
ALFILER = [(32.86, 1.), (33.10, .42), (33.24, .20), (33.32, .09)]                     # el alfiler toca la mesa
GENTE = [39.42, 39.56, 39.70, 39.84]; CALLA = [43.62, 43.90, 44.18, 44.46]; CASCOS = 41.62
ANILLO = 40; CIERRA_ANILLO = [48.98 + .30 * i / ANILLO for i in range(ANILLO)]
CAJA = dict(sale=50.42, cae=51.62, cierra=53.02, abre=53.52)
if __name__ == '__main__':
    for a, b, v in FRASES: print(f'{v:6.2f} – {v + b - a:6.2f}')
    print({k: tuple(round(x, 2) for x in v) for k, v in VUELVE.items()})
