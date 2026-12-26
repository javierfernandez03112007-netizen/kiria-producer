"""/opt/vis/bin/python sonido/logo.py <salida.wav> [--cierre]: sonido del logotipo animado, cada golpe en su instante (los mismos tiempos que web/cortinilla.html)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orquesta import *
cierre = '--cierre' in sys.argv; D = 3.9 if cierre else 4.6; T0 = .74; L = lambda i: T0 + .04 + (i if i < 9 else i + 2.2) * .048
esc = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6']; dos = ['E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6']
let = [(L(i) + .05, n, .16, .62 + i * .03) for i, n in enumerate(esc)] + [(L(9 + i) + .05, n, .18, .68 + i * .04) for i, n in enumerate(dos)]
F = 1.94        # «¡chan!» cuando se abre la cinta
V = dict(
    marimba=('marimba', let), glock=('glock', [(t, nota(n) + 12, l, v * .62) for t, n, l, v in let]), pizz=('pizz', [(t, nota(n) - 12, l, v) for t, n, l, v in let[::2]]),
    subida=('tremolo', [(.0, ['G3', 'D4', 'G4'], T0 - .02, .55)]), acordeon=('acordeon', [(T0, ['C4', 'E4', 'G4'], .22, .8), (1.10, ['F4', 'A4', 'C5'], .14, .62), (1.30, ['F4', 'A4', 'C5'], .14, .62), (1.50, ['G4', 'B4', 'D5'], .14, .68), (1.70, ['G4', 'B4', 'D5'], .18, .74), (F, ['C4', 'G4', 'C5', 'E5'], 1.35, .85)]),
    metal=('metal', [(T0, ['C4', 'G4', 'C5'], .18, .85), (1.70, ['G3', 'D4', 'G4', 'B4'], .17, .8), (F, ['C4', 'G4', 'C5', 'E5', 'G5'], .95, .98)]), trompeta=('trompeta', [(1.46, 'G5', .11, .7), (1.58, 'A5', .11, .74), (1.70, 'B5', .17, .8), (F, 'C6', 1.05, .92)]),
    trompas=('trompa', [(T0, ['C3', 'G3'], .3, .8), (F, ['C3', 'G3', 'E4'], 1.3, .9)]), tuba=('tuba', [(T0, 'C2', .25, .9), (1.10, 'F2', .16, .75), (1.30, 'F2', .16, .7), (1.50, 'G2', .16, .75), (1.70, 'G1', .18, .85), (F, 'C2', 1.2, .95)]),
    cuerda=('cuerda', [(F, ['C3', 'G3', 'E4', 'C5', 'G5'], 1.7, .8)]), timbal=('timbal', [(.30 + i * .055, 'G2', .06, .22 + i * .055) for i in range(8)] + [(T0, 'C2', .5, .95), (1.70, 'G2', .2, .75), (F, 'C2', .9, 1.0)]),
    bateria=('bateria', [(T0, 36, .3, .95), (T0, 49, 1.2, .72), (1.70, 38, .1, .6), (1.82, 38, .1, .7), (F, 36, .4, 1.0), (F, 49, 1.8, .9)] + [(.86 + i * .096, 42, .05, .32) for i in range(11)]))
NIV = dict(marimba=.95, glock=.42, pizz=.55, subida=.38, acordeon=.48, metal=.62, trompeta=.50, trompas=.55, tuba=.70, cuerda=.50, timbal=.95, bateria=.62)
x = np.zeros((int(D * SR), 2)); A = toca(V, D)
for k, a in A.items():
    p = np.sqrt((a[np.abs(a).max(1) > 1e-3] ** 2).mean()) if np.abs(a).max() > 1e-3 else 1; x += a / p * .085 * NIV[k]
x = sala(x, 1.5, .20); e = np.zeros_like(x)
pon(e, ola(1.05, 1), -.22, 1.1); pon(e, chof(1.5, 2), T0 - .01, .62); pon(e, gaviota(3, 3, 1., -.5), .22, .30); pon(e, gaviota(9, 2, 1.1, .6), 1.18, .22); pon(e, sirena(.95), 2.42, .95); pon(e, brillo(.55), 2.26, .8)
for i in range(16):
    pon(e, burbuja(520 + 60 * i, .05, -.6 + i * .08), L(i) - .02, .22)
if cierre:
    pon(e, ola(.95, 7, 1.3), 2.78, 1.9); pon(e, chof(.7, 8), 3.18, .34); n0 = int(3.30 * SR); x[n0:] *= np.linspace(1, 0, len(x) - n0)[:, None] ** 1.6
else:
    pon(e, gaviota(21, 3, .95, .3), 3.25, .16)
y = x + e; y = filtra(y, 'high', 32); y[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]; y = limita(y / np.abs(y).max() * 1.7, .86); guarda(sys.argv[1], y); print('pico', np.abs(y).max().round(3), 'nivel', (20 * np.log10(np.sqrt((y ** 2).mean()))).round(1), 'dB')
