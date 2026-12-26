"""«Asiento trasero» · LÍNEA DE TIEMPO del capítulo: una sola fuente para la carretera (web/), el interior (montar.py) y el sonido (sonido.py).
Uso: python3 linea.py   → out/linea.json (un valor por fotograma) y un resumen. Todo sale de los tiempos de la voz (tiempos_cap1.json).
Mirada: guin (grados, + = a la derecha), cab (+ = arriba), fov vertical, alab (ladeo). portal: 0 = el espejo como es · 1 = ya estás dentro del espejo."""
import json, math, os
import numpy as np

RAIZ = os.path.dirname(os.path.abspath(__file__))
FPS = 30; T0 = 0.35
_L = json.load(open(os.path.join(RAIZ, 'tiempos_cap1.json')))
S = [None] + [l['start'] + T0 for l in _L]; E = [None] + [l['end'] + T0 for l in _L]      # S[k], E[k]: principio y final de la línea k
CLIC = E[28] + 0.50                                     # el broche
GIRO = E[29] - 0.50                                     # la última vez que giras la cabeza
MIRAS = GIRO + 0.98                                     # llegas al asiento: nadie, y el cinturón abrochado
VUELVES = MIRAS + 0.60
PREG = VUELVES + 0.72                                   # la pantalla pregunta: ¿qué hacemos?  A · B
CIERRA = PREG + 3.62                                    # se te cierran los ojos (y empalma con el principio)
CORTE = FIN = CIERRA + 0.50                             # sin cartela ni nada detrás
CALLA = S[22] + 1.62                                    # el aviso se calla (en «calla»)
N = int(round(FIN * FPS))
T = np.arange(N) / FPS


def suave(x):
    x = np.clip(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10)


def giro(x):                                            # los ojos arrancan rápido y se posan despacio
    x = np.clip(x, 0, 1); return suave(x ** 0.72)


def pista(ini, movs, f=giro):                           # valor inicial + [(cuando, cuánto dura, valor nuevo)]
    v = np.full(N, float(ini)); a = float(ini)
    for t0, d, b in movs:
        k = f((T - t0) / d); v = np.where(T >= t0, (1 - k) * v[min(N - 1, max(0, int(t0 * FPS)))] + k * b, v)
    return v


def ruido(frec, semilla, oct=2):                        # ruido suave en el tiempo, −1…1
    r = np.random.default_rng(semilla); y = np.zeros(N); fin0 = E[29] + 2.20       # (con la duración de la primera versión: así alargar el final no cambia lo ya calculado)
    for o in range(oct):
        f = frec * 2 ** o; n = int(fin0 * f) + 4; p = np.r_[r.uniform(-1, 1, n), np.random.default_rng(semilla + 100 + o).uniform(-1, 1, int(4 * f) + 4)]; x = T * f; i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u)
        y += (p[i] * (1 - u) + p[i + 1] * u) / 2 ** o
    return y / 1.5


CARR, PANT, ESP, RELOJ, MANOS = (2.0, -7.5), (29.3, -24.4), (43.9, 4.3), (-0.4, -21.5), (0.5, -27.0)
M = []                                                  # (cuando, dura, (guin, cab), fov)
M += [(0.42, 0.40, (1.0, -8.0), 72)]                                             # despiertas
M += [(S[2] - 0.22, 0.42, PANT, 38), (S[3] - 0.05, 1.3, (29.3, -24.6), 25), (S[4] - 0.1, 1.15, (29.05, -24.9), 17.5)]
M += [(S[5] - 0.25, 0.45, ESP, 47)]                                              # espejo (el portal lleva el zoom)
M += [(S[8] - 0.55, 0.50, RELOJ, 34), (S[8] + 0.35, 1.3, (-0.4, -21.5), 23)]
M += [(S[9] - 0.24, 0.42, (4.0, 1.0), 62), (S[10] - 0.15, 0.9, (3.0, -4.5), 70), (S[10] + 1.0, 1.7, (5.0, -4.0), 62)]
M += [(S[11] - 0.28, 0.45, PANT, 30), (S[12] - 0.1, 1.2, (29.3, -24.2), 25), (S[13] - 0.05, 1.9, (29.3, -23.9), 19.5)]
M += [(S[15] - 0.38, 0.45, ESP, 47)]
M += [(S[19] - 0.30, 0.95, (103.0, -9.5), 66), (E[19] + 0.05, 0.50, (0.5, -9.0), 72)]     # empieza a girarse… y vuelve
M += [(S[20] - 0.08, 0.40, MANOS, 60), (S[21] - 0.12, 0.45, CARR, 72), (S[22] - 0.2, 2.2, (3.0, -6.5), 64)]
M += [(S[23] - 0.3, 3.0, (2.0, -5.0), 58), (S[25] - 0.15, 0.8, (5.0, 0.5), 54)]
M += [(S[26] - 0.55, 0.60, ESP, 47)]
M += [(CLIC + 1.12, 0.42, PANT, 30), (CLIC + 1.54, 0.8, (29.2, -24.7), 23)]                     # el espejo vuelve a ser pequeño… y ahí está; los ojos ya se van
M += [(GIRO, 1.05, (139.0, -14.5), 64), (VUELVES, 0.62, PANT, 26), (PREG - 0.10, 1.2, (29.25, -24.6), 19.0), (PREG + 1.12, 2.9, (29.25, -24.55), 17.9)]                    # te giras del todo… y vuelves a la pantalla
guin = pista(-4.0, [(a, d, x[0]) for a, d, x, _ in M]); cab = pista(-17.0, [(a, d, x[1]) for a, d, x, _ in M])
fov = np.exp(pista(math.log(76), [(a, d, math.log(z)) for a, d, _, z in M]))
alab = pista(5.0, [(0.42, 0.5, -0.8), (1.2, 0.9, 0.0), (S[19] - 0.3, 0.9, 1.5), (E[19] + 0.05, 0.5, 0.0), (GIRO, 1.0, 2.5), (VUELVES, 0.55, 0.0)])
portal = pista(0, [(S[6] - 0.25, 1.55, 1.0), (S[8] - 0.62, 0.34, 0.0),
                   (S[15] + 0.35, 1.15, 1.0), (S[19] - 0.42, 0.36, 0.0),
                   (S[26] - 0.10, 1.10, 1.0), (CLIC + 0.82, 0.34, 0.0)], suave)
# dentro del espejo: encuadre propio (0 = asiento entero, 1 = la espuma, 2 = hombro y cinta)
plano = pista(0, [(S[17] + 1.0, 2.3, 1.0), (S[26] - 0.6, 0.2, 0.0), (S[28] - 0.2, 1.5, 0.35)], suave)      # el asiento entero hasta que pasa el relámpago y luego, el cojín; con la correa, entero y al final hacia el broche
ENC = [(.02, -.015, 58.), (.045, -.215, 37.)]             # encuadres dentro del espejo: (centro x, centro y en tangentes, fov vertical): asiento entero → el cojín hundido
enx, eny, enf = (ENC[0][k] + (ENC[1][k] - ENC[0][k]) * plano for k in range(3))
tam = np.clip(fov / 70, 0.15, 1)                        # de cerca, el pulso de la cabeza se nota más: se rebaja
quieto = (1 - 0.75 * portal) * tam
guin += (0.55 * ruido(0.35, 1) + 0.10 * ruido(2.1, 2)) * quieto; cab += (0.38 * np.sin(2 * np.pi * T / 3.4) + 0.32 * ruido(0.5, 3) + 0.10 * ruido(2.6, 4)) * quieto
alab += 0.35 * ruido(0.3, 5) * quieto

# ------------------------------------------------------------------ el coche y la carretera
VEL = 16.0
s = 20 + VEL * T
desvio = pista(-0.72, [(0.0, 0.95, -1.18), (0.92, 1.05, 0.22), (1.95, 1.2, 0.0)], suave) + 0.05 * ruido(0.4, 7)
rumbo = np.degrees(np.gradient(desvio, T)) / VEL                                   # grados, + = a la izquierda
CURVAS = [(0, 60, 1 / 260), (80, 130, -1 / 150), (150, 205, 1 / 170), (232, 292, 1 / 64), (306, 362, -1 / 72), (390, 440, 1 / 140), (470, 520, -1 / 160),
          (556, 606, -1 / 95), (760, 820, 1 / 150), (850, 905, -1 / 140)]
SR = np.arange(0, 1400, 1.0); kap = np.zeros(len(SR))
for a, b, k in CURVAS:
    kap += k * np.clip((SR - a) / 14, 0, 1) * np.clip((b - SR) / 14, 0, 1)
kcoche = np.interp(s, SR, kap); vol = np.degrees(np.gradient(rumbo, T)) * 0.014 + kcoche * 720 + 0.5 * ruido(0.8, 8)      # grados de volante (+ = izquierda)
vol = np.convolve(np.pad(vol, 4, 'edge'), np.ones(9) / 9, 'valid')
banda = np.interp(T, [0, 0.12, 1.35, 1.7], [1, 1, 1, 0])                            # las ruedas de la derecha sobre la banda sonora del arcén
bache = 0.10 * ruido(3.2, 9, 3) + 0.10 * banda * ruido(14, 10, 1)
coche_cab = bache + 0.05 * ruido(1.1, 11); coche_alab = -np.degrees(np.arctan(VEL ** 2 * kcoche / 9.8)) * 0.10 + 0.12 * ruido(1.4, 12)

# ------------------------------------------------------------------ aviso, pantalla, asiento y cinta
PER = 0.92                                                                          # el aviso: un pitido cada 0,92 s
PIT0 = 0.10
fase = (T - PIT0) % PER
pulso = np.where((T >= PIT0) & (T < CALLA), np.clip(fase / 0.03, 0, 1) * np.clip((0.50 - fase) / 0.10, 0, 1), 0.0)
rojo = np.where(T < CALLA, 1.0, 0.0); verde = np.clip((T - CLIC - 0.12) / 0.06, 0, 1)
radio = np.round(np.interp(T, [S[12] + 0.35, E[12] - 0.15], [6, 19]))              # de 0 a 30
aviso = np.interp(T, [S[13] - 0.35, S[13] + 0.35, S[14], E[14] + 0.25], [8, 14, 17, 34])   # la barra del aviso pasa a la de la radio y se sale
barras = np.clip((T - S[12] - 0.05) / 0.25, 0, 1) * np.clip((S[15] + 0.5 - T) / 0.3, 0, 1)
hund = suave((T - (S[17] - 1.12)) / 1.15)
cinta = np.interp(T, [S[26] - 0.9, S[26] + 0.2, S[27], S[28], CLIC], [0, 0.10, 0.42, 0.72, 1.0]); cinta = np.convolve(np.pad(cinta, 7, 'edge'), np.ones(15) / 15, 'valid'); cinta[T >= CLIC] = 1
parp = np.interp(T, [0, 0.10, 0.25, 0.305, 0.36, 0.47, 0.56], [0.58, 0.70, 0.74, 0.03, 0.03, 0.88, 1.0])                           # párpados: 0 cerrados, 1 abiertos. Al principio: ella en mitad de la carretera; un parpadeo y ya no está
parp = np.where((T > S[15] - 0.40) & (T < S[15] - 0.22), 0.05 + 0.95 * np.abs((T - (S[15] - 0.31)) / 0.09), parp)               # un parpadeo antes de volver a mirar
parp = np.where(T > CIERRA, np.interp(T, CIERRA + np.array([0, .16, .24, .44]), [1, .42, .50, 0.]), parp)                       # al final se te cierran solos: el primer fotograma los vuelve a abrir
borroso = np.interp(T, [0, 0.12, 0.30, 0.36, 0.62, CIERRA - .05, CIERRA + .35], [0.10, 0.0, 0.0, 0.55, 0.0, 0.0, 0.30])
foco = np.interp(T, [S[9] - 0.3, S[9] - 0.1, S[10] - 0.05, S[10] + 0.5, S[25] - 0.2, S[25] + 0.3, S[26] - 0.6, S[26] - 0.3], [0, 1, 1, 0, 0, 1, 1, 0])       # 0: carretera · 1: el cristal
fuera = (portal < 0.985) & ~((np.abs(guin - 29.3) < 3) & (fov < 27)) & (T < CORTE)     # ¿se ve la carretera?

RAYOS = [S[17] + 0.62, S[27] + 0.30]                                                # relámpagos: con el asiento recién hundido y con la correa a medio camino
RAYO_FIN = [round((MIRAS - 0.02) * FPS) / FPS, [1., .74, .22, .95, .84, .66, .50, .36, .24, .15, .08]]            # el último, al llegar la cabeza: alumbra el cinturón cerrado sobre nadie
preg = np.clip((T - PREG + 0.06) / 0.30, 0, 1); opA = np.clip((T - PREG - 0.42) / 0.20, 0, 1); opB = np.clip((T - PREG - 0.84) / 0.20, 0, 1)          # la pregunta en la pantalla y sus dos botones
_u = T - PREG - 1.45; _p = (CIERRA - PREG - 1.45) / 4; brillo = np.where((_u >= 0) & (T < CIERRA), np.where((_u % (2 * _p)) < _p, -1., 1.) * np.clip(np.minimum(_u % _p, _p - _u % _p) / .10, 0, 1), 0.)            # se encienden por turnos, dos veces cada una (−1 la A, 1 la B): ninguna sale más que la otra

if __name__ == '__main__':
    d = dict(fps=FPS, n=N, T0=T0, fin=FIN, corte=CORTE, clic=CLIC, calla=CALLA, per=PER, pit0=PIT0, S=S, E=E, curvas=CURVAS, rayos=RAYOS, rayo_fin=RAYO_FIN, giro=GIRO, miras=MIRAS, vuelves=VUELVES, preg_t=PREG, cierra=CIERRA,
             **{k: [round(float(x), 5) for x in v] for k, v in dict(guin=guin, cab=cab, fov=fov, alab=alab, portal=portal, plano=plano, s=s, desvio=desvio, rumbo=rumbo, volante=vol,
                coche_cab=coche_cab, coche_alab=coche_alab, banda=banda, pulso=pulso, rojo=rojo, verde=verde, radio=radio, aviso=aviso, barras=barras, hund=hund, cinta=cinta, parp=parp,
                borroso=borroso, foco=foco, enx=enx, eny=eny, enf=enf, preg=preg, op_a=opA, op_b=opB, brillo=brillo, fuera=fuera).items()})
    os.makedirs(os.path.join(RAIZ, 'out'), exist_ok=True); json.dump(d, open(os.path.join(RAIZ, 'out', 'linea.json'), 'w'))
    print(f'{FIN:.2f} s, {N} fotogramas; carretera en {int(fuera.sum())}; clic {CLIC:.2f}, calla {CALLA:.2f}; giro {GIRO:.2f}, miras {MIRAS:.2f}, vuelves {VUELVES:.2f}, pregunta {PREG:.2f}, cierra {CIERRA:.2f}')
    for k in range(1, 30):
        i = int((S[k] + E[k]) / 2 * FPS); print(f'{k:2d} {S[k]:5.2f}–{E[k]:5.2f} g {guin[i]:6.1f} c {cab[i]:6.1f} f {fov[i]:5.1f} p {portal[i]:.2f} s {s[i]:5.0f} v {vol[i]:6.1f}  {_L[k - 1]["text"]}')
