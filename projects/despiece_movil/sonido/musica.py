"""Música original de «La pieza más cara»: pulsación de sintetizador, marimba, cuerda, metal y chasquidos de piezas. 24 compases de 2,35 s = 56,4 s justos; el final vuelve al principio.
Los compases caen en la imagen: 4,70 etiqueta · 7,05 pantalla fuera · 9,40 procesador · 11,75 «this one» · 30,55 sube la cámara · 32,90 el 20 % · 35,80 golpe de la balanza · 37,60 «Why?»."""
import os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../pesqueros/sonido'), os.path.join(R, '../../asiento_trasero')]
from orquesta import toca, filtra, sala, nota, SR
DUR = 56.4; C = DUR / 24; P = C / 4; GOLPE = 35.80; rng = np.random.default_rng(3)
def c(n, p=0.): return n * C + p * P                                     # compás n (desde 0), pulso p
hz = lambda n: 440 * 2 ** ((nota(n) - 69) / 12)
AC = dict(Dm=('D', 'F', 'A'), Bb=('Bb', 'D', 'F'), Gm=('G', 'Bb', 'D'), A=('A', 'C#', 'E'), F=('F', 'A', 'C'), C=('C', 'E', 'G'), Eb=('Eb', 'G', 'Bb'))
def oct(n, o): return f'{n}{o}'


def partitura():
    V = {k: [] for k in 'marimba pizz vibra glock arpa cuerda violin bajo tremolo coro trompa metal timbal piano'.split()}; S = dict(pulso=[], sub=[], bombo=[], chas=[], hat=[]); A = lambda v, t, n, l, f: (V if v in V else S)[v].append((t, n, l, f))
    def ost(t0, t1, ac, o, f, paso=P / 4, dib=(0, 1, 2, 3, 2, 1, 2, 1), v='pulso', acento=8):
        e = [oct(n, o) for n in AC[ac]]; e = [nota(x) for x in e]; e = [e[0]] + [x if x > e[0] else x + 12 for x in e[1:]]; e.append(e[0] + 12); i = 0; t = t0
        while t < t1 - .01: A(v, t, e[dib[i % len(dib)]], paso * .9, f * (1.2 if i % acento == 0 else .95 if i % 4 == 0 else .72)); i += 1; t = t0 + i * paso
    def ritmo(t0, t1, f, bombo=True, contra=True, fino=True):
        for i in range(int(round((t1 - t0) / (P / 4)))):
            t = t0 + i * P / 4
            if bombo and i % 4 == 0: A('bombo', t, 0, .3, f)
            if contra and i % 8 == 4: A('chas', t, 0, .1, f * .9)
            if fino and i % 2 == 1 or (fino and i % 4 == 2): A('hat', t, 0, .05, f * (.8 if i % 4 == 2 else .42))
    # 0–1 · el móvil estalla y las piezas flotan: pulsación en Re menor, abierta y con aire
    ost(0, c(1), 'Dm', 4, .62); ost(c(1), 3.98, 'Bb', 4, .66); A('sub', 0, 'D1', 2.2, .8); A('sub', c(1), 'Bb0', 1.5, .75); A('cuerda', 0, ['D3', 'A3', 'F4'], C, .34); A('cuerda', c(1), ['Bb2', 'F3', 'D4'], 1.6, .42); ritmo(c(0, 2), 3.7, .55)
    for t, n in ((.88, 'A5'), (1.47, 'D6'), (2.06, 'F6'), (2.94, 'E6')): A('vibra', t, n, 1.2, .5)
    A('tremolo', 2.6, ['F4', 'A4'], 1.35, .32); A('piano', 3.98, ['D2', 'D1'], 1.4, .72)
    # 2–4 · «cheap phone», «not the screen», «not the cameras», «not even the processor»: el grupo entra y sube un escalón con cada pieza que se va
    for t0, t1, a, o, f in ((c(2), c(3), 'Dm', 3, .55), (c(3), c(3, 2), 'Bb', 3, .60), (c(3, 2), c(4), 'C', 4, .62), (c(4), c(4, 2), 'Dm', 4, .66), (c(4, 2), 11.12, 'A', 4, .72)):
        ost(t0, t1, a, o, f); ost(t0, t1, a, o + 1, f * .62, P / 2, (0, 2, 1, 3), 'marimba', 4); b = AC[a][0]; A('sub', t0, oct(b, 1 if b in 'DC' else 0), t1 - t0, .8); A('bajo', t0, oct(b, 2), (t1 - t0) * .9, .42)
        A('cuerda', t0, [oct(AC[a][0], 3), oct(AC[a][2], 3 if a in ('Dm', 'F', 'C') else 4)], t1 - t0, .26 + .1 * (t0 > 9))
    ritmo(c(2), 11.1, .62); [A('timbal', t, 'D2', .3, .5) for t in (7.72, 9.12, 10.86)]
    # 5–6 · «it's this one… the size of a fingernail… the memory»: todo calla; una nota y el tema
    A('tremolo', 11.45, ['A4', 'D5'], 2.0, .22); A('coro', c(5), ['D4', 'A4'], 2.4, .30); A('cuerda', c(5), ['D3', 'A3', 'E4'], C, .22); A('sub', c(5), 'D1', 1.6, .5)
    for t, n, f in ((11.85, 'A5', .55), (12.17, 'D6', .55), (12.76, 'C6', .5), (13.38, 'F6', .66), (14.65, 'A6', .62)): A('vibra', t, n, 1.5, f); A('glock', t, n, 1.0, f * .55)
    A('cuerda', c(6), ['Bb2', 'F3', 'D4'], P * 2, .36); A('cuerda', c(6, 2), ['C3', 'G3', 'E4'], P * 2, .44); A('sub', 14.65, 'Bb0', .6, .8); A('sub', c(6, 2), 'C1', 1.0, .7); A('arpa', 14.45, 'D4', .3, .4); [A('arpa', 14.45 + .05 * i, n, .8, .4) for i, n in enumerate(('F4', 'A4', 'C5', 'D5'))]
    # 7–10 · las aplicaciones y las fotos entran en el chip; se levanta la tapa; las láminas
    for t0, t1, a, o, f in ((c(6, 3), c(7), 'C', 4, .5), (c(7), c(8), 'F', 4, .60), (c(8), c(8, 2), 'C', 4, .64), (c(8, 2), 20.5, 'Dm', 4, .6)):
        ost(t0, t1, a, o, f, dib=(0, 2, 3, 1, 2, 3, 2, 1)); b = AC[a][0]; A('sub', t0, oct(b, 1), t1 - t0, .75); A('cuerda', t0, [oct(AC[a][0], 3), oct(AC[a][1], 4), oct(AC[a][2], 4)], t1 - t0, .38)
    ritmo(c(7), 20.45, .62)
    for t, n in ((c(7), 'A5'), (c(7, 1), 'C6'), (c(7, 1.5), 'D6'), (c(7, 2), 'C6'), (c(7, 3), 'A5'), (c(8), 'G5'), (c(8, 1), 'C6'), (c(8, 1.5), 'E6'), (c(8, 2), 'D6')): A('vibra', t, n, .9, .46); A('marimba', t, n, .5, .5)
    A('tremolo', 19.9, ['D5', 'F5'], .62, .4); A('piano', 20.55, ['Bb1', 'Bb0'], 1.2, .6)
    for i, n in enumerate(('D4', 'F4', 'A4', 'C5', 'D5', 'F5', 'A5', 'C6')): t = 21.42 + .205 * i; A('arpa', t, [n, oct(n[:-1], int(n[-1]) + 1)], .9, .50 + .03 * i); A('marimba', t, n, .4, .5)
    A('cuerda', 21.3, ['D3', 'A3', 'F4'], 2.2, .36); A('cuerda', c(10), ['Bb2', 'F3', 'D4', 'A4'], 1.55, .52); A('sub', 21.42, 'D1', 2.0, .6); A('sub', c(10), 'Bb0', 1.5, .8); ost(c(10), 25.04, 'Bb', 4, .62, P / 6, (0, 1, 2, 3)); A('tremolo', c(10, 1), ['Bb4', 'D5', 'F5'], .98, .5); ritmo(21.15, 25.0, .5, bombo=False)
    # 11–13 · los cubos: asombro (coro, vibráfono); lleno/vacío, uno/cero; la cámara sube y aparece el panda
    A('coro', 25.35, ['D4', 'A4', 'E5'], 2.4, .46); A('cuerda', 25.35, ['D3', 'A3', 'E4', 'F4'], 2.5, .34); A('sub', 25.35, 'D1', 2.3, .75); A('coro', c(12), ['Bb3', 'F4', 'D5'], 2.3, .44); A('cuerda', c(12), ['Bb2', 'F3', 'A3', 'D4'], 2.3, .34); A('sub', c(12), 'Bb0', 2.1, .7)
    ost(c(11), 27.6, 'Dm', 5, .34, P / 2, (0, 2, 3, 1), 'vibra', 4); [A('arpa', 27.64 + .055 * i, n, .7, .42 + .02 * i) for i, n in enumerate(('A6', 'F6', 'D6', 'C6', 'A5', 'F5', 'D5', 'C5', 'A4', 'F4', 'D4'))]
    A('vibra', 27.92, ['F5', 'A5'], .9, .5); A('vibra', 28.56, ['D4', 'A4'], .9, .46); A('glock', 29.60, 'A6', 1.0, .62); A('vibra', 29.60, 'A5', 1.0, .6); A('vibra', 30.31, 'D4', 1.0, .6); A('marimba', 30.31, 'D4', .6, .5)
    for i in range(16): A('pulso', c(13) + i * P / 8, nota(('F4', 'A4', 'C5', 'F5')[i % 4]) + 12 * (i // 8), .09, .30 + .025 * i)
    A('coro', c(13), ['C4', 'F4', 'A4', 'C5'], 1.35, .66); A('cuerda', c(13), ['F3', 'C4', 'A4', 'F5'], 1.4, .60); A('trompa', c(13, .5), ['F3', 'C4'], 1.2, .5); A('sub', c(13), 'F1', 1.1, .8); A('tremolo', c(13), ['C5', 'F5'], 1.2, .5)
    # 14–15 · la balanza: un reloj, un año después el reloj aprieta; silencio y golpe
    for i, t in enumerate(np.arange(c(13, 2.5), 34.7, P / 2)): A('pizz', t, ('G3', 'D4', 'Bb3', 'D4')[i % 4], .2, .46 if i % 4 == 0 else .3)
    A('cuerda', 31.95, ['G2', 'D3'], 2.7, .30); A('vibra', 32.94, ['G5', 'D6'], 1.0, .56); A('glock', 32.94, 'D6', 1.0, .5); A('sub', 32.94, 'G0', 1.4, .6); A('arpa', 33.5, ['Bb4', 'D5'], .9, .36)
    for i, t in enumerate(np.arange(34.74, 35.60, P / 6)): A('pulso', t, nota('A3') + (0, 1, 7, 12)[i % 4], .08, .40 + .045 * i); A('timbal', t, 'A1', .1, .25 + .06 * i) if i % 2 == 0 else None
    A('tremolo', 34.62, ['A4', 'Bb4'], .98, .55); A('cuerda', 34.62, ['A2', 'E3', 'C#4'], .98, .5)
    for v, n, f, l in (('piano', ['D1', 'D2', 'A1'], .98, 2.2), ('metal', ['D2', 'A2', 'D3', 'Eb3'], .85, 1.0), ('trompa', ['D3', 'A3'], .85, 1.2), ('timbal', 'D2', .95, .8), ('cuerda', ['D2', 'A2', 'D3'], .72, 1.7), ('tremolo', ['D4', 'Eb4'], .42, 1.5), ('sub', 'D1', 1.0, 1.8)): A(v, GOLPE, n, l, f)
    [A('pizz', t, 'D3', .15, .34) for t in (37.0, 37.3, 37.6, 37.9)]; A('tremolo', 37.6, ['D5', 'Eb5'], .75, .30)
    # 16–19 · 6.000 móviles se abren y el armario se los traga: todo el grupo, de menos a más
    for t0, t1, a, o, f, l in ((38.42, c(17), 'Dm', 4, .60, .5), (c(17), c(17, 2.3), 'Bb', 4, .66, .6), (c(17, 2.3), c(18), 'C', 4, .72, .75), (c(18), c(19), 'F', 4, .62, .58), (c(19), 45.95, 'C', 4, .66, .62)):
        ost(t0, t1, a, o, f, dib=(0, 1, 2, 3, 1, 2, 3, 2)); b = AC[a][0]; A('sub', t0, oct(b, 1 if b in 'DCF' else 0), t1 - t0, .9); A('cuerda', t0, [oct(AC[a][0], 3), oct(AC[a][2], 3 if a != 'Bb' else 4), oct(AC[a][1], 4)], t1 - t0, l); A('trompa', t0, [oct(AC[a][0], 3), oct(AC[a][2], 3)], t1 - t0, l * .8); A('bajo', t0, oct(b, 2), t1 - t0, .5)
        ost(t0, t1, a, 2 if b != 'C' else 3, f * .7, P / 2, (0, 0, 2, 0), 'cuerda', 4)
    ritmo(38.42 + .354, 41.02, .74); ritmo(c(18), 45.9, .62); [A('timbal', t, 'D2', .25, .35 + .03 * i) for i, t in enumerate(np.arange(39.36, 41.0, P / 2))]
    A('metal', 41.30, ['C3', 'G3', 'C4', 'E4'], .9, .8); A('timbal', 41.30, 'C2', .5, .8); A('piano', 41.30, ['C2', 'C1'], 1.2, .8)
    for i in range(18): A('vibra', 41.50 + .052 * i, nota(('C5', 'E5', 'G5', 'A5', 'C6', 'E6')[i % 6]) + 12 * (i // 12), .4, .30 + .012 * i)
    for t, n, l in ((c(18), 'A4', 1.1), (c(18, 2), 'C5', 1.1), (43.62, 'D5', .8), (c(19), 'E5', 1.2)): A('trompa', t, n, l, .62); A('violin', t, oct(n[:-1], int(n[-1]) + 1), l, .5)
    A('coro', 43.62, ['F4', 'A4', 'C5'], 1.0, .55); A('coro', c(19), ['E4', 'G4', 'C5'], 1.3, .55); A('glock', 44.0, 'C6', .8, .4)
    # 19,5–21 · llegan más armarios; 2026, 2027, 2028: tres escalones y se apaga
    for i, t in enumerate(np.arange(45.98, 49.05, P / 2)): A('timbal', t, ('D2', 'A1')[i % 2], .25, .55 + .03 * i); A('pulso', t, 'D3', .2, .5); A('pulso', t + P / 4, 'A3', .15, .4)
    for t, l, b, m in ((45.98, .74, 'D', ['D3', 'A3', 'F4']), (46.72, .58, 'Eb', ['Eb3', 'Bb3', 'G4']), (47.30, .80, 'F', ['F3', 'C4', 'A4']), (48.10, 1.0, 'A', ['A3', 'C#4', 'E4', 'A4'])): A('metal', t, m, l, .62 + .12 * (t > 48)); A('trompa', t, m[:2], l, .7); A('cuerda', t, m + [oct(b, 5 if b != 'A' else 5)], l, .66); A('sub', t, oct(b, 1 if b != 'A' else 0), l, .95); A('piano', t, [oct(b, 1), oct(b, 2)], l, .7)
    A('tremolo', 48.1, ['A4', 'C#5', 'E5'], .98, .62)
    # 21–23 · el arreglo: Fa mayor, ligero; la batería nueva, el avión de papel y vuelta al principio
    for t0, t1, a, o, f in ((49.93, 51.35, 'F', 4, .46), (51.70, c(22, 2), 'Bb', 4, .50), (52.97, c(23), 'F', 4, .60), (c(23), c(23, 2), 'Bb', 4, .62), (c(23, 2), 56.2, 'C', 4, .66)):
        ost(t0, t1, a, o, f); ost(t0, t1, a, o + 1, f * .75, P / 2, (0, 2, 3, 1), 'marimba', 4); b = AC[a][0]; A('sub', t0, oct(b, 1 if b in 'FC' else 0), t1 - t0, .65); A('cuerda', t0, [oct(AC[a][0], 3), oct(AC[a][2], 4 if a != 'F' else 4), oct(AC[a][1], 4)], t1 - t0, .32 + .10 * (t0 > 52.9))
    ritmo(52.97, 56.2, .58); A('piano', 52.97, ['F2', 'C3'], 1.0, .5)
    for t, n in ((50.46, 'A5'), (50.86, 'C6'), (51.42, 'D6'), (52.97, 'F6'), (53.27, 'C6'), (53.56, 'A6'), (54.05, 'F6'), (54.64, 'D6'), (55.23, 'E6'), (55.52, 'G6'), (55.81, 'C7')): A('vibra', t, n, .9, .5); A('glock', t, n, .8, .34)
    [A('arpa', 54.30 + .07 * i, n, .6, .36) for i, n in enumerate(('F4', 'A4', 'C5', 'F5', 'A5', 'C6', 'F6', 'A6'))]; A('tremolo', 55.3, ['G4', 'C5'], .9, .42); return V, S


INS = dict(marimba='marimba', pizz='pizz', vibra='vibrafono', glock='glock', arpa='arpa', cuerda='cuerda', violin='cuerda', bajo='contrabajo', tremolo='tremolo', coro='coro', trompa='trompa', metal='metal', timbal='timbal', piano='piano')
GAN = dict(marimba=.62, pizz=.85, vibra=.62, glock=.32, arpa=.62, cuerda=.72, violin=.42, bajo=.8, tremolo=.46, coro=.62, trompa=.62, metal=.66, timbal=.66, piano=.86, pulso=.66, sub=.82, bombo=.92, chas=.40, hat=.17); PAN = dict(marimba=.28, vibra=-.22, glock=.2, arpa=-.35, violin=-.25, trompa=.15, pizz=-.1)


def _pon(o, x, t, g):
    i = int(t * SR); m = min(len(x), len(o) - i)
    if m > 0: o[i:i + m] += x[:m] * g
def _pulso(f, d, v):
    """Pulsación de sintetizador: diente de sierra que se cierra; una copia un pelo desafinada a cada lado."""
    t = np.arange(int((d + .30) * SR)) / SR; h = np.arange(1, int(min(26, 9500 / f)) + 1)[:, None]; L = []
    for e in (-.0021, .0021): L.append((np.sin(2 * np.pi * f * (1 + e) * h * t + h * 1.7) / h * np.exp(-t * (3.6 + (h - 1) * (3.4 - 2.0 * v)))).sum(0))
    return np.stack(L, 1) * (np.minimum(1, t / .002) * np.clip((d + .30 - t) / .22, 0, 1))[:, None] * v
def _sub(f, d, v): t = np.arange(int((d + .12) * SR)) / SR; x = np.sin(2 * np.pi * f * t) + .55 * np.sin(4 * np.pi * f * t) + .28 * np.sin(6 * np.pi * f * t) + .12 * np.sin(8 * np.pi * f * t); return np.repeat((np.tanh(x * 1.1) * np.minimum(1, t / .012) * np.clip((d + .12 - t) / .12, 0, 1) * np.exp(-t * .35))[:, None], 2, 1) * v
def _bombo(v): t = np.arange(int(.34 * SR)) / SR; x = np.sin(2 * np.pi * (46 * t + 3.6 * (1 - np.exp(-t / .022)))) * np.exp(-t / .10) + .22 * rng.standard_normal(len(t)) * np.exp(-t / .0025); return np.repeat(x[:, None], 2, 1) * v
def _chas(v):
    """El contratiempo es una pieza que encaja: dos chasquidos de plástico y un poco de palma."""
    t = np.arange(int(.16 * SR)) / SR; x = sum(g * np.sin(2 * np.pi * f * t + f) * np.exp(-t / a) for f, a, g in ((740, .020, .8), (1720, .012, 1.), (3350, .007, .7), (5900, .004, .5))); y = np.zeros(len(t)); k = int(.021 * SR); y[k:] = x[:-k] * .8; n = filtra(rng.standard_normal((len(t), 2)), 'band', (1300, 7000)) * np.exp(-t / .030)[:, None]; return ((x * .45 + y)[:, None] + n * .55) * v
def _hat(v): t = np.arange(int(.06 * SR)) / SR; return filtra(rng.standard_normal((len(t), 2)), 'high', 7200) * np.exp(-t / .011)[:, None] * v


def musica():
    os.environ.setdefault('VOCES', '/tmp/des_voces'); os.makedirs(os.environ['VOCES'], exist_ok=True); V, S = partitura(); V = {k: q for k, q in V.items() if q}; Y = toca({k: (INS[k], q) for k, q in V.items()}, DUR + 3); M = {}; n = int((DUR + 3) * SR); t = np.arange(n) / SR
    for k, y in Y.items():
        y = y.astype(np.float64); y = y / (np.percentile(np.abs(y).max(1)[np.abs(y).max(1) > 1e-3], 98) + 1e-9) * .30 * GAN[k]; p = PAN.get(k, 0.); y = y * np.array([1 - max(0, p), 1 + min(0, p)]); M[k] = sala(y, 2.4 if k in ('coro', 'vibra', 'glock', 'arpa') else 1.5, .30 if k in ('coro', 'vibra', 'glock', 'arpa') else .18)
    for k, q in S.items():
        o = np.zeros((n, 2))
        for a, no, d, v in q: _pon(o, dict(pulso=lambda: _pulso(hz(no), d, v), sub=lambda: _sub(hz(no), d, v), bombo=lambda: _bombo(v), chas=lambda: _chas(v), hat=lambda: _hat(v))[k](), a, .22 * GAN[k])
        if k == 'pulso':                                                 # eco que cruza de lado a lado a tres semicorcheas
            e = int(P * .75 * SR); r = np.zeros_like(o); r[e:] += .34 * o[:-e, ::-1]; r[2 * e:] += .16 * o[:-2 * e]; o = sala(o + filtra(r, 'low', 3800), 1.2, .10)
        if k == 'chas': o = sala(o, .9, .16)
        M[k] = o
    b = sum((M[k] for k in M if k != 'bombo'), 0); g = np.ones(n); [g.__setitem__(slice(int(a * SR), int(a * SR) + int(.22 * SR)), np.minimum(g[int(a * SR):int(a * SR) + int(.22 * SR)], 1 - .34 * v * np.exp(-np.arange(int(.22 * SR)) / SR / .075))) for a, _, _, v in S['bombo']]; x = b * g[:, None] + M['bombo']
    hueco = lambda a, z, s=.03, e=.01: np.clip((a - t) / s, 0, 1) + np.clip((t - z) / e, 0, 1)
    x = x * np.minimum.reduce([np.ones(n)] + [np.clip(hueco(a, z), h, 1) for a, z, h in ((11.14, 11.44, .35), (25.05, 25.33, .10), (GOLPE - .17, GOLPE - .004, .04), (49.14, 49.90, .06))])[:, None]
    m = int(DUR * SR); cola = x[m:]; x = x[:m].copy(); x[:len(cola)] += cola * .8; return x


if __name__ == '__main__':
    from scipy.io import wavfile; x = musica(); print('pico', round(float(np.abs(x).max()), 2)); wavfile.write(os.path.join(R, '../out/musica.wav'), SR, (np.clip(x / max(1, np.abs(x).max()), -1, 1) * 32767).astype(np.int16)); print('nivel por segundo', [round(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int((a + 1) * SR)] ** 2)) + 1e-9), 1) for a in range(56)])
