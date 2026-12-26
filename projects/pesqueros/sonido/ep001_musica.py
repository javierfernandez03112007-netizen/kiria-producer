"""Música original del episodio 001: cada compás está medido con la imagen (los cortes caen en el pulso). sonido/ep001.py la mezcla con la voz y los efectos.
Tema de la serie: mi · sol la · do' · la sol · mi · re mi · sol · la do' · re' · si re' · DO'  (aparece entero al final y a trozos en todo el episodio)."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orquesta import *
INST.update(celesta=8, cajita=10, campanas=14, bajo=32, clarinete=71, fagot=70, sordina=59, bidon=114)
FIN = 47.533; V = {}
MARES = [4.86 + i * .145 for i in range(6)]; SALTO = [22.56 + i * .147 for i in range(10)]; HUECO = [38.10 + i * .148 for i in range(10)]; ESCALA = 'A4 B4 C5 D5 E5 F5 G5 A5 B5 C6'.split()


def n(k, ins, *N):
    V.setdefault(k, (ins, []))[1].extend((t, q.split('+') if isinstance(q, str) else q, l, f) for t, q, l, f in N)


def s(k, ins, t, paso, txt, f=.7, lar=.95, f2=None):
    """fila de notas a paso fijo: «-» silencio, «_» alarga la anterior, «+» acorde"""
    T = txt.split(); i = 0
    while i < len(T):
        j = i + 1
        if T[i] not in '-_':
            while j < len(T) and T[j] == '_': j += 1
            n(k, ins, (t + i * paso, T[i], (j - i) * paso * lar, f + ((f2 - f) * i / max(1, len(T) - 1) if f2 is not None else 0)))
        i = j


def bat(*N):
    V.setdefault('bateria', ('bateria', []))[1].extend((t, m, .12 if m not in (49, 57, 55, 81, 46) else 1.6, f) for t, m, f in N)


def redoble(t0, t1, paso, f0, f1, nota_=None):
    m = int((t1 - t0) / paso)
    for i in range(m):
        f = f0 + (f1 - f0) * (i / max(1, m - 1)) ** 1.5
        n('timbal', 'timbal', (t0 + i * paso, nota_, paso, f)) if nota_ else bat((t0 + i * paso, 38, f))


# ───── 0 · la gota y el pueblo que se pinta
n('arpa', 'arpa', *[(.36 + i * .018, q, 1.2, .66) for i, q in enumerate('C3 G3 C4 E4 G4 C5 E5'.split())]); n('vibra', 'vibrafono', (.36, 'C5+E5+G5', 1.4, .55)); n('timbal', 'timbal', (.36, 'C2', .6, .7)); n('pizz', 'pizz', (.36, 'C3+G3', .2, .85)); bat((.36, 55, .4))
s('marimba', 'marimba', .66, .125, 'C5 E5 G5 B5 D6 B5 G5 E5', .55, .9, .36); n('cuerda', 'cuerda', (1.50, 'F3+C4+A4', .80, .42), (2.28, 'G3+D4+B4+D5', .74, .62))
n('arpa', 'arpa', *[(1.62 + i * .078, q, .7, .34 + i * .028) for i, q in enumerate('C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6 D6 E6 G6 A6 C7'.split())]); n('glock', 'glock', *[(t, q, .5, .34) for t, q in zip((1.9, 2.1, 2.28, 2.42, 2.55, 2.66, 2.76), 'E6 G6 A6 C7 D7 E7 G7'.split())])
# ───── 3,01 · el mapa: trompas de aventura
p, b = 3.01, .505
s('trompa', 'trompa', p, b / 2, 'G4 C5 E5 _ D5 F5 F5 E5 D5 G5 G5 _', .80, .96, .95); s('trompa', 'trompa', p, b / 2, 'C4 E4 G4 _ Bb4 D5 C5 A4 B4 D5 B4 _', .62, .96, .8)
s('pizz', 'pizz', p, b / 4, 'C4 G3 E4 G3 C4 G3 E4 G3 Bb3 F3 D4 F3 A3 F3 C4 F3 B3 G3 D4 G3 B3 G3 D4 F4', .6, .9, .8); s('tuba', 'tuba', p, b, 'C2 C2 Bb1 F2 G2 G1', .8, .7); s('cuerda', 'cuerda', p, b, 'C3+G3+E4+C5 _ Bb2+F3+D4+Bb4 F3+C4+A4+C5 G2+D3+B3+G4 G3+D4+B4+G5', .55, 1., .8)
s('timbal', 'timbal', p, b, 'C2 C2 Bb1 F2 G2', .65, .8); redoble(p + 4.6 * b, 6.0, .06, .25, .75, 'G2'); bat((p, 49, .5), *[(p + (i + d) * b, 38, .30 + i * .04) for i in range(6) for d in (.5, .75)], *[(p + i * b, 36, .55) for i in range(6)])
for t, q in zip(MARES, 'C6 D6 G6 B6 D7 G7'.split()):
    n('glock', 'glock', (t + .02, q, .4, .62)); n('marimba', 'marimba', (t + .02, nota(q) - 12, .16, .85))
# ───── 6,04 · los seis mares: el mismo tema con la ropa de cada sitio
p, e = 6.04, .244
s('acordeon', 'acordeon', p, e, '- C4+E4+G4 - C4+E4+G4 D4+F4+G4', .62, .6); s('acordeon', 'acordeon', p, e, 'E5 G5 A5 C6 B5', .70, .92); s('flauta', 'flauta', p, e, 'E6 G6 A6 C7 B6', .6, .92); s('tuba', 'tuba', p, e, 'C2 - G1 - C2', .85, .8); bat((p, 49, .55), *[(p + i * e, 36, .7) for i in (0, 2, 4)], *[(p + i * e, 38, .4) for i in (1, 3)])
p, e = 7.26, .265
s('glock', 'glock', p, e / 2, 'E6 C6 A5 C6 E6 G6 E6 C6', .55); s('celesta', 'celesta', p, e, 'E5+A5 G5+C6 E5+A5 C5+E5', .75, 1.); n('tremolo', 'tremolo', (p, 'E5+A5', 1.02, .30)); n('cuerda', 'cuerda', (p, 'A2+E3+C4+A4', 1.02, .46)); bat(*[(p + i * e / 2, 54, .5 if i % 2 == 0 else .28) for i in range(8)], (p, 81, .5))
p, e = 8.32, .26
s('bidon', 'bidon', p, e / 2, 'C5 F5 A5 - G5 F5 A5 - C6 A5 G5 F5', .85, .95); s('ukelele', 'guitarra', p, e, 'A4+C5+F5 - A4+C5+F5 A4+C5+F5 Bb4+D5+F5 G4+C5+E5', .78, .5); s('bajo', 'bajo', p, e, 'F2 - - C2 Bb1 C2', .9, .9); bat(*[(p + i * e / 2, 70, .55 if i % 2 == 0 else .30) for i in range(12)], *[(p + i * e, 75, .4) for i in (0, 1.5, 3, 5)])
for t, g, a in ((9.88, 'D2+A2+D3', 'D4+F4+A4'), (10.40, 'Bb1+F2+Bb2', 'D4+F4+Bb4'), (10.94, 'A1+E2+A2', 'C#4+E4+G4+A4')):
    n('trombon', 'trombon', (t, g, .30, .92)); n('tuba', 'tuba', (t, g.split('+')[0], .3, .9)); n('timbal', 'timbal', (t, g.split('+')[0], .4, .95)); n('tremolo', 'tremolo', (t, a, .50 if t < 10.9 else .28, .75)); bat((t, 36, .9))
bat((9.88, 49, .6)); s('cuerda', 'cuerda', 9.90, .067, 'D5 C5 Bb4 A4 G4 F4 E4 D4 D5 C5 Bb4 A4 G4 F4 D4 C4 C#5 E5 G5 A5', .5, .9, .8); n('coro', 'coro', (9.88, 'D4+A4', 1.2, .5))
p, e = 11.22, .277
s('trombon', 'trombon', p, e, 'D2+D3 D2+D3 F2+F3 D2+D3 G2+G3 A2+A3', .82, .55); s('tuba', 'tuba', p, e, 'D2 D2 F2 D2 G1 A1', .8, .6); n('metal', 'metal', (p, 'D4+F4+A4', .18, .85), (p + 3 * e, 'D4+G4+Bb4', .18, .82), (p + 5 * e, 'E4+G4+A4+C#5', .2, .88)); s('clarinete', 'clarinete', p, e / 2, '- - A4 - D5 - F5 - E5 D5 C#5 E5', .62, .9)
bat((p, 49, .4), *[(p + i * e, 36, .85) for i in (0, 1, 3, 4)], *[(p + i * e, 38, .55) for i in (2, 5)], *[(p + (i + .5) * e, 42, .5) for i in range(6)])
p, e = 12.88, .252
n('coro', 'coro', (p, 'B3+F4+A4', 1.25, .62), (14.10, 'Db4+G4+B4', 1.0, .72)); n('tremolo', 'tremolo', (p, 'B4+F5', 2.2, .42)); s('vibra', 'vibrafono', p, e, 'F5 - B5 - A5 - C#6 - G5 -', .62, 1.7); n('contrabajo', 'contrabajo', (p, 'B1', 1.2, .75), (14.10, 'Db2', .85, .75), (14.98, 'G1', .42, .85)); n('arpa', 'arpa', *[(14.95 + i * .036, q, .5, .5 + i * .03) for i, q in enumerate('G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6'.split())])
# ───── 15,40 · PESQUEROS AL PODER (los golpes de sonido/logo.py, en su sitio)
L = [16.28 + i * .048 for i in range(9)] + [16.98 + i * .048 for i in range(7)]
for i, (t, q) in enumerate(zip(L, 'C5 D5 E5 G5 A5 C6 D6 E6 G6 E5 G5 A5 C6 D6 E6 G6'.split())):
    f = .62 + (i % 9) * .035; n('marimba', 'marimba', (t, q, .16, f)); n('glock', 'glock', (t, nota(q) + 12, .3, f * .62))
    if i % 2 == 0: n('pizz', 'pizz', (t, nota(q) - 12, .15, f))
n('tremolo', 'tremolo', (15.42, 'G3+D4+G4+B4', .64, .6)); redoble(15.62, 16.06, .055, .22, .65, 'G2'); T, F = 16.10, 17.18
n('acordeon', 'acordeon', (T, 'C4+E4+G4', .22, .8), (16.42, 'F4+A4+C5', .13, .62), (16.58, 'F4+A4+C5', .13, .62), (16.76, 'G4+B4+D5', .13, .68), (16.94, 'G4+B4+D5', .16, .74), (F, 'C4+G4+C5+E5', .44, .85)); n('metal', 'metal', (T, 'C4+G4+C5', .18, .85), (16.94, 'G3+D4+G4+B4', .17, .8), (F, 'C4+G4+C5+E5+G5', .40, .98))
n('trompeta', 'trompeta', (16.62, 'G5', .1, .7), (16.78, 'A5', .1, .74), (16.94, 'B5', .17, .8), (F, 'C6', .42, .92)); n('trompa', 'trompa', (T, 'C3+G3', .3, .8), (F, 'C3+G3+E4', .44, .9)); n('tuba', 'tuba', (T, 'C2', .25, .9), (16.42, 'F2', .16, .75), (16.76, 'G2', .16, .75), (16.94, 'G1', .18, .85), (F, 'C2', .44, .95)); n('cuerda', 'cuerda', (F, 'C3+G3+E4+C5+G5', .48, .8)); n('timbal', 'timbal', (T, 'C2', .5, .95), (16.94, 'G2', .2, .75), (F, 'C2', .5, 1.))
bat((T, 36, .95), (T, 49, .7), (16.94, 38, .6), (17.06, 38, .7), (F, 36, 1.), (F, 49, .85), *[(16.22 + i * .096, 42, .32) for i in range(9)])
# ───── 17,66 · nadie: un silbido que se desinfla
n('silbido', 'silbido', (17.90, 'E5', .20, .72), (18.13, 'G5', .20, .74), (18.36, 'A5', .20, .76), (18.60, 'C6', .40, .8), (19.04, 'B5', .46, .55)); n('pizz', 'pizz', (17.80, 'C3', .3, .55), (18.80, 'G2', .3, .7), (19.28, 'Eb3+Bb3', .25, .8)); n('xilo', 'xilo', (19.62, 'C6', .1, .8), (19.70, 'C6', .1, .55))
# ───── 19,93 · Nora: «no, no» con el dedo… «los pones TÚ»
s('pizz', 'pizz', 19.95, .289, 'C3 G3 E3 G3', .82, .5); s('clarinete', 'clarinete', 20.0, .1445, 'G4 - E4 - G4 - E4 -', .72, .9); bat(*[(20.09 + i * .289, 76, .55) for i in range(4)])
n('arpa', 'arpa', *[(21.14 + i * .03, q, .4, .6) for i, q in enumerate('G4 B4 D5 F5 G5 B5'.split())]); n('acordeon', 'acordeon', (21.14, 'D4+G4', .16, .62), (21.36, 'F4+B4', .48, .70)); n('tremolo', 'tremolo', (21.14, 'G3+D4+F4+B4', .70, .5)); redoble(21.5, 21.86, .06, .25, .6, 'G2')
n('metal', 'metal', (21.88, 'C4+E4+G4+C5', .28, .95)); n('trompeta', 'trompeta', (21.88, 'E5', .28, .8)); n('tuba', 'tuba', (21.88, 'C2', .28, .9)); n('timbal', 'timbal', (21.88, 'C2', .4, .95)); n('acordeon', 'acordeon', (21.88, 'C4+E4+G4+C5', .3, .8)); bat((21.88, 36, .95), (21.88, 55, .6)); redoble(22.10, 22.50, .0735, .28, .5)
# ───── 22,24 · nace un barco: una nota por marinero
n('tremolo', 'tremolo', (22.30, 'G3+B3+D4', 1.55, .42)); n('cuerda', 'cuerda', (23.0, 'G3+D4+F4+B4', .85, .6)); redoble(23.2, 23.84, .058, .15, .72, 'G2'); redoble(23.3, 23.84, .0735, .2, .55)
for i, (t, q) in enumerate(zip(SALTO, ESCALA)):
    f = .62 + i * .035; n('marimba', 'marimba', (t, q, .15, f)); n('xilo', 'xilo', (t, nota(q) + 12, .12, f * .7)); n('pizz', 'pizz', (t, nota(q) - 12, .13, f)); bat((t, 36, .45 + i * .03))
T, q = 23.88, .605
n('metal', 'metal', (T, 'C4+E4+G4+C5+E5', .42, .95)); n('trompa', 'trompa', (T, 'C3+G3+E4', .5, .85)); n('timbal', 'timbal', (T, 'C2', .6, 1.)); bat((T, 49, .85))
s('acordeon', 'acordeon', T, q / 2, 'C6 _ A5 G5 E5 G5 D5 _', .78, .93); s('trompeta', 'trompeta', T, q / 2, 'C6 _ A5 G5 E5 G5 D5 _', .74, .9); s('flauta', 'flauta', T, q / 2, 'C7 _ A6 G6 E6 G6 D6 _', .5, .9); s('trompa', 'trompa', T, q / 2, 'E5 _ F5 E5 C5 E5 B4 _', .55, .9); s('acordeon', 'acordeon', T, q / 2, '- C4+E4+G4 - F4+A4+C5 - C4+E4+G4 - G3+B3+F4', .58, .6); s('tuba', 'tuba', T, q / 2, 'C2 - F2 - A1 - G1 -', .9, .8)
bat(*[(T + i * q, 36, .85) for i in range(4)], *[(T + (i + .5) * q, 38, .6) for i in range(4)], *[(T + (i + .5) * q, 39, .5) for i in range(4)], *[(T + i * q / 2, 54, .4) for i in range(8)])
# ───── 26,40 · el faro: asombro
n('cuerda', 'cuerda', (26.40, 'F3+C4+A4+E5', 1.0, .44), (27.38, 'D3+A3+F4+E5', 1.0, .54), (28.36, 'G3+D4+B4+G5', .56, .8)); n('coro', 'coro', (26.5, 'A4+E5', 1.85, .42), (28.36, 'B4+D5+G5', .9, .75)); s('arpa', 'arpa', 26.45, .1, 'F3 C4 E4 G4 A4 C5 E5 G5 A5 G5 E5 C5 D4 A4 C5 E5 F5 A5 C6', .42, 2.5, .62)
n('glock', 'glock', *[(26.98 + i * .1, q, .4, .36 + i * .028) for i, q in enumerate('F5 G5 A5 B5 C6 D6 E6 F6 G6 A6 B6 C7 D7'.split())]); n('arpa', 'arpa', *[(28.36 + i * .026, q, .6, .75) for i, q in enumerate('G3 B3 D4 G4 A4 B4 D5 G5 A5 B5 D6 G6 A6 B6 D7'.split())]); n('timbal', 'timbal', (28.36, 'G2', .5, .8)); bat((28.36, 49, .62), (28.36, 81, .6))
for t, a, tr, f in ((28.93, 'C4+E4+G4+C5', 'G5', .86), (29.25, 'E4+G4+C5+E5', 'C6', .97)):
    n('metal', 'metal', (t, a, .24, f)); n('trompeta', 'trompeta', (t, tr, .24, f - .1)); n('tuba', 'tuba', (t, 'C2', .22, f)); n('timbal', 'timbal', (t, 'C2', .3, f)); n('trompa', 'trompa', (t, 'C3+G3+E4', .26, f - .1)); bat((t, 36, .9))
# ───── 29,55 · la Niebla
n('contrabajo', 'contrabajo', (29.55, 'C2', 2.9, .8), (33.30, 'C2', 1.2, .38)); n('tremolo', 'tremolo', (29.55, 'C3+Eb3+Gb3', 1.2, .55), (30.80, 'C3+Eb3+A3', 1.1, .62), (31.92, 'Db3+E3+G3+Bb3', .60, .8)); n('coro', 'coro', (29.75, 'C4+Gb4', 1.05, .66), (30.90, 'C4+A4', 1.0, .66), (31.92, 'Db4+G4+Bb4', .62, .85))
for k, ins, f in (('tuba', 'tuba', .85), ('fagot', 'fagot', .75), ('timbal', 'timbal', .75)): s(k, ins, 30.06, .47, 'C2 B1 Bb1 A1 Ab1 G1', f, .5)
n('celesta', 'celesta', *[(30.15 + i * .138, q, .2, .40) for i, q in enumerate('C6 Eb6 A5 Gb6 C6 A5 Eb6 Gb6 C6 A5 Eb6 C6 Gb6 A5'.split())]); redoble(31.95, 32.48, .06, .2, .8, 'G2')
for t0, a in ((32.50, 84), (32.76, 79)):
    n('arpa', 'arpa', *[(t0 + i * .025, a - i, .10, .8 - i * .016) for i in range(24)]); n('cuerda', 'cuerda', *[(t0 + i * .025, a - 12 - i, .05, .7 - i * .015) for i in range(24)])
n('timbal', 'timbal', (32.97, 'C2', .5, .8)); n('cajita', 'cajita', (33.42, 'G5', 1.0, .62), (33.80, 'Eb5', 1.0, .56), (34.10, 'D5', .8, .5))
# ───── 34,74 · doña Cuentas: tic, tac… CERO
s('pizz', 'pizz', 34.74, .26, 'C3 G3 E3 G3 D3 G3 B2 G3', .8, .5); s('fagot', 'fagot', 34.74, .26, 'C3 _ E3 _ F3 _ G3 -', .72, .8); s('xilo', 'xilo', 35.10, .2, 'E5 F5 G5 A5 B5', .7, .5); bat(*[(34.74 + i * .13, 76 if i % 2 == 0 else 77, .42) for i in range(14)]); redoble(36.54, 36.78, .055, .25, .5)
n('tuba', 'tuba', (36.82, 'C2', .24, 1.)); n('trombon', 'trombon', (36.82, 'C2+C3+G3', .24, .98)); n('timbal', 'timbal', (36.82, 'C2', .7, 1.)); bat((36.82, 36, 1.), (36.82, 41, .8)); n('sordina', 'sordina', (37.14, 'E4', .14, .72), (37.31, 'Eb4', .30, .62))
# ───── 37,56 · los diez sitios vacíos (la misma escala, bajito) y la pregunta en el aire
n('cuerda', 'cuerda', (37.58, 'A3+C4+E4+G4', 1.22, .44), (38.82, 'F3+A3+C4+G4', .84, .52)); n('pizz', 'pizz', (37.58, 'A2', .3, .6), (38.10, 'E3', .3, .5), (38.82, 'F2', .3, .6), (39.38, 'C3', .3, .5))
for i, (t, q) in enumerate(zip(HUECO, ESCALA)): n('celesta', 'celesta', (t, q, .5, .52 + i * .02)); n('glock', 'glock', (t, nota(q) + 12, .4, .24 + i * .012))
n('cuerda', 'cuerda', (39.70, 'G2+D3+F3+C4+G4', .66, .62)); n('trompa', 'trompa', (39.70, 'G3+C4+F4', .6, .66)); n('acordeon', 'acordeon', (39.70, 'G4+C5+F5', .6, .55)); n('arpa', 'arpa', *[(39.70 + i * .032, q, .5, .6) for i, q in enumerate('G4 A4 C5 D5 F5 G5 A5 C6 D6 F6 G6'.split())]); bat((39.70, 81, .6)); redoble(39.95, 40.38, .062, .15, .4, 'G2')
# ───── 40,46 · el tema entero, de menos a más
p, q = 40.46, .538; TEMA = 'E5 _ G5 A5 C6 _ A5 G5 E5 _ D5 E5 G5 _ A5 C6 D6 _ B5 D6 E6 D6'
s('flauta', 'flauta', p, q / 2, TEMA, .72, .95, .9); s('acordeon', 'acordeon', p + 4 * q, q / 2, ' '.join(TEMA.split()[8:]), .62, .95, .85); s('trompeta', 'trompeta', p + 6 * q, q / 2, ' '.join(TEMA.split()[12:]), .68, .93, .9); s('trompa', 'trompa', p + 6 * q, q / 2, 'E5 _ F5 A5 F#5 _ D5 F5 G5 F5', .6, .93, .8)
AC = 'C3+G3+E4 C3+G3+E4 F3+C4+A4 F3+C4+A4 A2+E3+C4+A4 G2+D3+B3+G4 C3+G3+E4+C5 F3+C4+A4+C5 D3+A3+F#4+C5 G2+D3+B3+F4+B4 G2+D3+F3+B3+G4+D5'; s('cuerda', 'cuerda', p, q, AC, .40, 1., .8)
s('pizz', 'pizz', p, q / 2, 'C3 E4 G3 E4 F3 A4 C4 A4 A3 C5 G3 B4 C3 G4 F3 A4 D3 A4 G3 B4 G3 D5', .62, .6, .85); s('ukelele', 'guitarra', p, q, 'C4+E4+G4 C4+E4+G4 C4+F4+A4 C4+F4+A4 C4+E4+A4 B3+D4+G4 C4+E4+G4 C4+F4+A4 D4+F#4+C5 D4+F4+B4 D4+G4+B4', .55, .7, .7); s('tuba', 'tuba', p + 4 * q, q, 'A1 G1 C2 F2 D2 G1 G1', .72, .75, .92)
bat(*[(p + i * q / 2, 54, .22 + i * .012) for i in range(6, 22)], *[(p + i * q, 36, .5 + i * .04) for i in range(4, 11)], *[(p + (i + .5) * q, 38, .28 + i * .035) for i in range(5, 11)]); redoble(45.60, 46.34, .06, .2, .85, 'G2'); redoble(45.86, 46.34, .067, .25, .62)
T = p + 11 * q; n('metal', 'metal', (T, 'C4+E4+G4+C5+E5', .7, .98)); n('trompeta', 'trompeta', (T, 'C6', .7, .9)); n('trompa', 'trompa', (T, 'C3+G3+E4', .75, .9)); n('tuba', 'tuba', (T, 'C2', .7, .95)); n('cuerda', 'cuerda', (T, 'C3+G3+E4+C5+G5', .8, .85)); n('timbal', 'timbal', (T, 'C2', .8, 1.)); n('acordeon', 'acordeon', (T, 'C4+G4+C5+E5', .7, .8)); n('flauta', 'flauta', (T, 'E6', .7, .7)); bat((T, 36, 1.), (T, 49, .9)); n('arpa', 'arpa', *[(T + i * .02, q_, .6, .7) for i, q_ in enumerate('C4 E4 G4 C5 E5 G5 C6 E6 G6 C7'.split())])

NIV = dict(marimba=.95, glock=.40, pizz=.62, tremolo=.46, acordeon=.50, metal=.62, trompeta=.44, trompa=.66, tuba=.70, cuerda=.62, timbal=.90, bateria=.66, arpa=.62, vibra=.55, flauta=.42, celesta=.55, bidon=.85, ukelele=.62, bajo=.72, trombon=.66, coro=.52, clarinete=.55, contrabajo=.62, silbido=.55, xilo=.52, fagot=.62, cajita=.62, sordina=.50)


def teremin():
    """La voz del Océano Desconocido: un tono que resbala entre notas, con temblor."""
    P = [(12.92, 'F5'), (13.40, 'B5'), (13.86, 'A5'), (14.38, 'C#6'), (14.85, 'G5'), (15.30, 'D6')]; n_ = int(FIN * SR); t = np.arange(n_) / SR; f = np.interp(t, [q[0] for q in P], [nota(q[1]) for q in P]); f = np.convolve(np.pad(f, 2400, 'edge'), np.hanning(4801) / np.hanning(4801).sum(), 'valid') + .28 * np.sin(2 * np.pi * 6.1 * t)
    fa = 2 * np.pi * np.cumsum(440 * 2 ** ((f - 69) / 12)) / SR; e = np.interp(t, [12.92, 13.15, 14.9, 15.32], [0, 1, 1, 0]); return est((np.sin(fa) + .22 * np.sin(2 * fa) + .08 * np.sin(3 * fa)) * e, .15)


def musica():
    x = np.zeros((int(FIN * SR), 2)); A = toca(V, FIN)
    for k, a in A.items():
        m = np.abs(a).max(1) > 1e-3; p_ = np.sqrt((a[m] ** 2).mean()) if m.any() else 1; x += a / p_ * .085 * NIV[k]
    return filtra(sala(x + teremin() * .045, 1.5, .19), 'high', 34)


if __name__ == '__main__':
    y = musica(); guarda(sys.argv[1], limita(y / np.abs(y).max() * 1.5, .86)); print(len(V), 'voces', sum(len(q[1]) for q in V.values()), 'notas')
