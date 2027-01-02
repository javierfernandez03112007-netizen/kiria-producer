"""Música original de «El hacker de la DGT»: suspense electrónico a 146 pulsos con la batería a medio tiempo, hecha con chapas, pestillos y prensas (las mismas grabaciones que suenan en la imagen), bajo de sintetizador, metal y cuerda.
El pulso no es fijo: entre golpe y golpe de la imagen (ANCLAS) cabe un número entero de corcheas, así que cada golpe cae en su sitio sin que se note (el tempo se mueve ±4 %). El último compás vuelve al primero.
    /opt/vis/bin/python musica.py   → ../out/musica.wav"""
import os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../pesqueros/sonido'), os.path.join(R, '../../asiento_trasero'), os.path.join(R, '../../..')]
from orquesta import toca, filtra, sala, nota, SR
from engine.satisfactorio import grab, norm, db
DUR = 57.2; rng = np.random.default_rng(3)
#          21   DGT   rompe luces P1     reparte P2    P3     27     23 s   P4     cede   P5     +100  alarma DÍAS   apagón  Y     O      IP     enchufa casa  FALSO  tacha padres → 21
ANCLAS = [.10, 3.42, 5.20, 8.95, 11.19, 12.98, 15.43, 18.38, 24.32, 27.42, 28.84, 30.05, 32.50, 33.90, 36.20, 37.02, 39.02, 45.27, 45.62, 47.33, 48.02, 50.98, 52.87, 54.71, 55.74, 57.30]
CORCH = [16, 9, 18, 11, 9, 12, 14, 29, 15, 7, 6, 12, 7, 11, 4, 10, 31, 2, 8, 3, 14, 9, 9, 5, 8]
def h(s, e=0.): return ANCLAS[s] + e * (ANCLAS[s + 1] - ANCLAS[s]) / CORCH[s]                              # tramo s, corchea e → segundos
hz = lambda n: 440 * 2 ** ((nota(n) - 69) / 12)
AC = dict(Dm=('D', 'F', 'A'), Bb=('Bb', 'D', 'F'), Gm=('G', 'Bb', 'D'), A=('A', 'C#', 'E'), F=('F', 'A', 'C'), C=('C', 'E', 'G'), Eb=('Eb', 'G', 'Bb'))
def oc(n, o): return f'{n}{o}'


def partitura():
    V = {k: [] for k in 'cuerda tremolo coro trompa metal timbal piano vibra marimba bajo'.split()}; S = dict(pulso=[], sub=[], bombo=[], caja=[], hat=[], braam=[]); A = lambda v, t, n, l, f: (V if v in V else S)[v].append((t, n, l, f))
    def bajo(s, e0, e1, ac, o, f, dib=(0, 0, 3, 0, 0, 3, 0, 2), sub=True):
        """Bajo en semicorcheas: fundamental, octava y quinta."""
        r = nota(oc(AC[ac][0], o)); N = [r, r + 3 if 'm' in ac else r + 4, r + 7, r + 12]; n = int(round((e1 - e0) * 2)); p = (h(s, 1) - h(s)) / 2
        for i in range(n): A('pulso', h(s, e0 + i / 2), N[dib[i % len(dib)]], p * .9, f * (1.25 if i % 8 == 0 else 1. if i % 4 == 0 else .66 if i % 2 else .8))
        if sub: A('sub', h(s, e0), oc(AC[ac][0], 1 if AC[ac][0] in ('C', 'D', 'Eb') else 0), h(s, e1) - h(s, e0), .85 * f + .25)
    def ritmo(s, e0, e1, f, caja=True, hats=True, bombo=True):
        """Medio tiempo: bombo en 1 (y un eco en 2½), caja en 3, platillos de chapa en semicorcheas con redobles."""
        n = int(round((e1 - e0) * 2))
        for i in range(n):
            t = h(s, e0 + i / 2); j = i % 16
            if bombo and j in (0, 5, 10): A('bombo', t, 0, .3, f * (1. if j == 0 else .7))
            if caja and j == 8: A('caja', t, 0, .2, f)
            if hats and (i % 2 == 0 or j in (7, 13, 15)): A('hat', t, 0, .05, f * (.9 if i % 4 == 0 else .55))
    def golpe(t, n, f=1., l=1.6, plato=True):
        """Golpe grande: metal grave que ruge, bombo, timbal y piano."""
        A('braam', t, n, l, f); A('bombo', t, 0, .4, 1.1 * f); r = nota(n); A('timbal', t, r + 12, .6, .85 * f); A('piano', t, [r, r + 12], l, .85 * f); A('sub', t, r, l, .9 * f)
        if plato: A('trompa', t, [r + 24, r + 31], l * .6, .55 * f)
    # 0 · «21 AÑOS»: el golpe de la prensa y un suelo grave; el pulso entra de puntillas con «Son los que tiene»
    golpe(.10, 'D1', .95, 2.4); A('cuerda', .12, ['D2', 'A2'], 3.2, .30); bajo(0, 6, 16, 'Dm', 2, .42, sub=False); A('sub', h(0, 8), 'D1', h(0, 16) - h(0, 8), .6); A('tremolo', h(0, 8), ['D4', 'F4'], h(0, 16) - h(0, 8), .30); ritmo(0, 8, 16, .42, caja=False)
    # 1 · el muro escribe DGT; «Su arma: una IA»
    golpe(3.42, 'Bb0', .72, 1.2); bajo(1, 0, 8, 'Bb', 2, .60); ritmo(1, 0, 8, .6); A('cuerda', 3.42, ['Bb2', 'F3', 'D4'], 1.6, .40); A('tremolo', h(1, 3), ['F4', 'Bb4', 'D5'], h(1, 8) - h(1, 3), .50)
    # 2 · revienta y se queda a oscuras: «Su error… tú también lo cometerías»
    golpe(5.20, 'D1', 1.05, 1.2); A('cuerda', 5.95, ['D3', 'A3'], 2.9, .18)
    for e, n, f in ((5, 'F5', .5), (7, 'E5', .46), (10, 'A4', .5), (12, 'C#5', .5), (15, 'D5', .52)): A('vibra', h(2, e), n, 1.3, f); A('piano', h(2, e), oc(n[:-1], int(n[-1]) - 1), 1.3, f * .55)
    A('sub', h(2, 9), 'A0', 1.5, .45); A('tremolo', h(2, 14), ['A4', 'C#5'], h(2, 18) - h(2, 14), .34)
    # 3 · se enciende la ciudad: «Paso a paso, según la investigación»
    A('sub', 8.95, 'D1', 2.1, .6); A('cuerda', 8.95, ['D3', 'A3', 'F4'], 2.15, .36); A('coro', 8.95, ['D4', 'A4'], 2.1, .34)
    for i in range(20): A('pulso', h(3, i / 2), nota(('D3', 'A3', 'D4', 'F4', 'A4', 'D5')[i % 6]), .09, .22 + .016 * i); 
    for i in range(6): A('marimba', h(3, 1.5 * i), ('D4', 'F4', 'A4', 'D5', 'F5', 'A5')[i], .3, .42)
    # 4–5 · PASO 1: la IA jefe reparte
    golpe(11.19, 'D1', .8, 1.2); bajo(4, 0, 8.5, 'Dm', 2, .62); ritmo(4, 0, 8.5, .66); A('trompa', h(4, 3), ['D3', 'A3'], 1.0, .42); A('cuerda', h(4, 3), ['D3', 'F3', 'A3'], 1.1, .38)
    bajo(5, 0, 6, 'Bb', 2, .64); bajo(5, 6, 11.5, 'C', 2, .70); ritmo(5, 0, 11.5, .7); A('cuerda', h(5), ['Bb2', 'F3', 'D4'], h(5, 6) - h(5), .42); A('cuerda', h(5, 6), ['C3', 'G3', 'E4'], h(5, 11) - h(5, 6), .52); A('tremolo', h(5, 4), ['E5', 'G5'], h(5, 11.5) - h(5, 4), .45)
    for i in range(23): A('marimba', h(5, i / 2), nota(('Bb4', 'D5', 'F5', 'Bb5')[i % 4] if i < 12 else ('C5', 'E5', 'G5', 'C6')[i % 4]), .15, .26 + .014 * i)
    # 6 · PASO 2: todas las puertas, tres golpes a la vez
    golpe(15.43, 'G0', .8, 1.0); bajo(6, 0, 13.5, 'Gm', 2, .66); ritmo(6, 0, 6, .7); A('cuerda', 15.43, ['G2', 'D3', 'Bb3'], 1.25, .42)
    for t, n in ((16.70, ('G2', 'D3', 'G3')), (17.22, ('Ab2', 'Eb3', 'Ab3')), (17.72, ('A2', 'E3', 'A3'))): A('metal', t, list(n), .32, .74); A('timbal', t, n[0], .3, .72); A('bombo', t, 0, .3, .9); A('caja', t, 0, .2, .6)
    A('tremolo', 17.72, ['A4', 'C#5'], .6, .5)
    # 7 · PASO 3: falla, lee, corrige, repite: reloj y bajo, que respira con cada intento
    golpe(18.38, 'D1', .8, 1.0); bajo(7, 0, 6, 'Dm', 2, .60); ritmo(7, 0, 6, .66); A('metal', 19.66, ['D2', 'Ab2'], .42, .52); A('timbal', 19.66, 'D2', .4, .6)
    bajo(7, 7.5, 17, 'Gm', 2, .40, (0, 3, 2, 3, 0, 3, 2, 3), sub=False); A('sub', h(7, 8), 'G0', 1.8, .5); A('cuerda', h(7, 8), ['G3', 'Bb3', 'D4'], h(7, 17) - h(7, 8), .30); [A('vibra', h(7, e), n, .7, .40) for e, n in ((9, 'D5'), (11, 'F5'), (13, 'G5'), (15, 'Bb5'))]
    bajo(7, 17, 23, 'Bb', 2, .58); ritmo(7, 17, 23, .62); A('cuerda', h(7, 17), ['Bb2', 'F3', 'D4'], h(7, 23) - h(7, 17), .40); A('metal', 23.16, ['Bb1', 'E2'], .36, .46)
    bajo(7, 23, 28.5, 'C', 2, .60); ritmo(7, 23, 28.5, .62); A('cuerda', h(7, 23), ['C3', 'G3', 'E4'], h(7, 28.5) - h(7, 23), .44)
    # 8 · veintisiete acciones: el pulso se dobla y sube con el contador; 9 · «veintitrés segundos»
    for a, b, c, o, f in ((0, 4, 'Dm', 2, .60), (4, 8, 'F', 2, .68), (8, 11, 'Gm', 2, .74)): bajo(8, a, b, c, o, f); ritmo(8, a, b, f); A('cuerda', h(8, a), [oc(AC[c][0], 3), oc(AC[c][1], 4), oc(AC[c][2], 4)], h(8, b) - h(8, a), f * .75)
    for i in range(44): A('pulso', h(8, i / 4), nota(('D4', 'F4', 'A4', 'D5')[i % 4]) + 12 * (i // 30), .05, .16 + .008 * i)
    A('tremolo', h(8, 6), ['A4', 'D5', 'F5'], h(8, 11) - h(8, 6), .55); A('cuerda', h(8, 11.5), ['Bb2', 'D3', 'F3', 'A3'], h(8, 14.5) - h(8, 11.5), .40); A('sub', h(8, 11), 'Bb0', .7, .7); A('coro', h(8, 11.5), ['D4', 'F4', 'A4'], .7, .42)
    golpe(27.42, 'D1', .78, 1.1); A('cuerda', 27.5, ['D3', 'A3'], 1.2, .26); [A('hat', h(9, i / 2), 0, .05, .5) for i in range(4, 14)]
    # 10–11 · PASO 4: una puerta cede y se abre la luz: «El chat de la propia DGT»
    golpe(28.84, 'A0', .8, 1.0); bajo(10, 0, 5, 'A', 1, .62); A('tremolo', h(10, 1), ['A4', 'C#5', 'E5'], h(10, 5) - h(10, 1), .62); [A('timbal', h(10, e), 'A1', .2, .4 + .06 * e) for e in (2, 3, 4, 4.5)]
    golpe(30.05, 'D1', .92, 1.3); A('coro', 30.10, ['F4', 'A4', 'D5'], 2.3, .58); A('cuerda', 30.10, ['D3', 'A3', 'F4', 'A4'], 1.2, .50); A('cuerda', h(11, 6), ['Bb2', 'F3', 'D4', 'A4'], 1.15, .50); A('sub', h(11, 6), 'Bb0', 1.1, .75); ritmo(11, 4, 11.5, .55); bajo(11, 4, 6, 'Dm', 2, .5, sub=False); bajo(11, 6, 11.5, 'Bb', 2, .60, sub=False)
    # 12–13 · PASO 5: cien archivos
    golpe(32.50, 'D1', .82, 1.0); bajo(12, 0, 7, 'Dm', 2, .72); ritmo(12, 0, 7, .74); A('cuerda', 32.55, ['D3', 'A3', 'F4'], 1.3, .50); [A('marimba', h(12, i / 2), nota(('D5', 'F5', 'A5', 'D6')[i % 4]), .12, .30 + .02 * i) for i in range(14)]
    A('metal', 33.90, ['F2', 'C3', 'F3', 'A3'], .9, .70); A('trompa', 33.90, ['F3', 'C4'], .9, .6); A('bombo', 33.90, 0, .3, 1.); A('sub', 33.90, 'F0', .85, .8); bajo(13, 0, 4, 'F', 2, .66, sub=False); ritmo(13, 0, 4, .7); bajo(13, 4, 7.5, 'C', 2, .62); A('cuerda', h(13, 4), ['C3', 'G3', 'E4'], h(13, 7.5) - h(13, 4), .44)
    A('tremolo', h(13, 7), ['A3', 'Bb3'], h(13, 10) - h(13, 7), .42)
    # 14–15 · la alarma, doce días tarde; baja la palanca
    golpe(36.20, 'Eb1', .85, .8); A('cuerda', 36.2, ['Eb2', 'Bb2', 'A3'], .8, .5); golpe(37.02, 'D1', .7, .8); bajo(15, 0, 8.5, 'Dm', 2, .62); ritmo(15, 0, 8.5, .66); A('cuerda', 37.06, ['D3', 'F3', 'Bb3'], 1.6, .44); A('tremolo', h(15, 3), ['A4', 'Bb4', 'D5'], h(15, 9) - h(15, 3), .58); [A('timbal', h(15, e), 'D2', .15, .35 + .07 * (e - 5)) for e in (5, 6, 7, 7.5, 8, 8.5)]
    # 16 · a oscuras: miles de coches; «¿Y el error?»; «buscó su propio nombre»
    golpe(39.02, 'D1', 1.05, .9, plato=False)
    A('coro', 40.0, ['D4', 'A4', 'F5'], 2.0, .46); A('cuerda', 40.0, ['D3', 'A3', 'F4', 'A4'], 2.0, .40); A('sub', 40.0, 'D1', 1.9, .6); A('vibra', h(16, 11), 'A5', 1.2, .5); A('vibra', h(16, 13), 'F5', 1.4, .46)
    for i, e in enumerate(range(17, 31, 2)): A('timbal', h(16, e), 'D2', .2, .26 + .035 * i); A('pulso', h(16, e), 'D2', .16, .38 + .04 * i); A('pulso', h(16, e + 1), 'A2', .12, .26 + .03 * i)
    A('cuerda', h(16, 17), ['G2', 'D3', 'Bb3'], h(16, 24) - h(16, 17), .30); A('cuerda', h(16, 24), ['A2', 'E3', 'C#4'], h(16, 30.5) - h(16, 24), .42); A('tremolo', h(16, 25), ['A4', 'C#5', 'E5'], h(16, 30.5) - h(16, 25), .50); A('sub', h(16, 24), 'A0', 1.25, .6)
    # 17–19 · Y, O: dos teclas; su IP
    A('piano', 45.27, ['F2', 'F3'], .33, .80); A('bombo', 45.27, 0, .3, .9); A('metal', 45.27, ['F2', 'C3'], .28, .5); A('piano', 45.62, ['Bb1', 'Bb2', 'F3'], 1.1, .95); A('bombo', 45.62, 0, .3, 1.1); A('metal', 45.62, ['Bb1', 'F2', 'D3'], .6, .68); A('sub', 45.62, 'Bb0', .9, .9); A('tremolo', h(18, 2), ['D5', 'F5', 'A5'], h(18, 7.2) - h(18, 2), .5); [A('pulso', h(18, 2 + i / 2), nota(('Bb2', 'Bb3')[i % 2]), .08, .34 + .03 * i) for i in range(10)]
    golpe(47.33, 'D1', .95, .9); bajo(19, 0, 3, 'Dm', 2, .56, sub=False)
    # 20 · la luz corre por el cable hasta su casa
    for a, b, c, f in ((0, 5, 'Dm', .68), (5, 9, 'Bb', .74), (9, 13, 'A', .82)): bajo(20, a, b, c, 2, f); ritmo(20, a, b, f); A('cuerda', h(20, a), [oc(AC[c][0], 3), oc(AC[c][2], 3 if c != 'Bb' else 4), oc(AC[c][1], 4)], h(20, b) - h(20, a), f * .7); A('trompa', h(20, a), [oc(AC[c][0], 3), oc(AC[c][2], 3)], h(20, b) - h(20, a), f * .55)
    for i in range(26): A('marimba', h(20, i / 2), nota(('D4', 'A4', 'D5', 'F5')[i % 4] if i < 10 else ('D4', 'Bb4', 'D5', 'F5')[i % 4] if i < 18 else ('E4', 'A4', 'C#5', 'E5')[i % 4]), .12, .30 + .014 * i)
    A('tremolo', h(20, 7), ['A4', 'C#5', 'E5'], h(20, 13.2) - h(20, 7), .6)
    # 21–22 · «casa»; «Ojo»: todo se para, llega un mensaje; FALSO
    golpe(50.98, 'D1', 1.0, 1.1); [A('hat', h(21, 3 + i / 2), 0, .05, .32) for i in range(10)]; A('cuerda', h(21, 2.5), ['G2', 'D3'], 1.15, .22)
    golpe(52.87, 'Bb0', .92, 1.0); bajo(22, 2, 9, 'Bb', 2, .46, sub=False); ritmo(22, 2, 9, .5); A('cuerda', 52.95, ['Bb2', 'F3', 'D4'], 1.7, .34); A('vibra', h(22, 4), 'D5', .8, .4); A('vibra', h(22, 6), 'F5', .8, .42)
    # 23–24 · se tacha el enlace; «Mándaselo a tus padres»: Fa mayor, cálido, y la prensa vuelve a bajar
    A('piano', 54.71, ['C2', 'C3', 'G3'], .9, .62); A('sub', 54.71, 'C1', .9, .6); bajo(23, 0, 5, 'C', 2, .46, sub=False); ritmo(23, 0, 5, .46); A('cuerda', 54.71, ['C3', 'G3', 'E4'], 1.0, .36)
    A('piano', 55.74, ['F2', 'C3', 'A3'], 1.2, .70); A('sub', 55.74, 'F0', 1.1, .7); A('bombo', 55.74, 0, .3, .8); A('cuerda', 55.74, ['F3', 'C4', 'A4'], 1.15, .44); A('coro', 55.74, ['F4', 'A4', 'C5'], 1.1, .40); [A('vibra', t, n, .8, .5) for t, n in ((55.76, 'A5'), (55.88, 'C6'), (56.20, 'F5'), (56.30, 'A5'), (56.47, 'C6'), (56.57, 'F6'))]
    A('tremolo', h(24, 5), ['A4', 'C#5'], h(24, 7.3) - h(24, 5), .46); return V, S


INS = dict(cuerda='cuerda', tremolo='tremolo', coro='coro', trompa='trompa', metal='metal', timbal='timbal', piano='piano', vibra='vibrafono', marimba='marimba', bajo='contrabajo')
GAN = dict(cuerda=.66, tremolo=.44, coro=.58, trompa=.58, metal=.70, timbal=.66, piano=.84, vibra=.52, marimba=.40, bajo=.8, pulso=.72, sub=.80, bombo=.95, caja=.62, hat=.20, braam=.72); PAN = dict(marimba=.28, vibra=-.22, trompa=.15, metal=-.12, tremolo=.2)


def _pon(o, x, t, g):
    i = int(t * SR); m = min(len(x), len(o) - i)
    if m > 0: o[i:i + m] += x[:m] * g
def _pulso(f, d, v):
    """Bajo de sintetizador: dos dientes de sierra un pelo desafinados que se cierran al apagarse; con más fuerza, más brillo."""
    t = np.arange(int((d + .16) * SR)) / SR; H = np.arange(1, int(min(30, 7500 / f)) + 1)[:, None]; L = []
    for e in (-.0024, .0024): L.append((np.sin(2 * np.pi * f * (1 + e) * H * t + H * 1.7) / H * np.exp(-t * (5. + (H - 1) * (3.0 - 2.0 * min(1, v))))).sum(0))
    x = np.stack(L, 1); return np.tanh(x * 1.3) * (np.minimum(1, t / .0015) * np.clip((d + .16 - t) / .13, 0, 1))[:, None] * v
def _sub(f, d, v): t = np.arange(int((d + .12) * SR)) / SR; x = np.sin(2 * np.pi * f * t) + .55 * np.sin(4 * np.pi * f * t) + .30 * np.sin(6 * np.pi * f * t) + .14 * np.sin(8 * np.pi * f * t); return np.repeat((np.tanh(x * 1.1) * np.minimum(1, t / .012) * np.clip((d + .12 - t) / .12, 0, 1) * np.exp(-t * .35))[:, None], 2, 1) * v
def _braam(f, d, v):
    """Rugido de metal grave: sierras en octavas y quintas que se abren de golpe y se cierran despacio, con un temblor de chapa."""
    n = int((d + .5) * SR); t = np.arange(n) / SR; x = np.zeros((n, 2)); ab = .18 + .82 * np.minimum(1, t / .035) * np.exp(-t / (.45 * d + .1))
    for m, g in ((1, 1.), (2, .9), (3, .42), (4, .36)):
        F = f * m * 2
        for c, e in ((0, -.005), (1, .005), (0, .0016), (1, -.0016)):
            H = np.arange(1, int(min(24, 5200 / F)) + 1)[:, None]; x[:, c] += g * (np.sin(2 * np.pi * F * (1 + e) * H * t + H * (1 + m)) / H * np.exp(-H * F / (350 + 3800 * ab))).sum(0)
    x = np.tanh(x * .75) * (np.minimum(1, t / .006) * np.exp(-t / (.62 * d + .15)) * np.clip((d + .5 - t) / .3, 0, 1))[:, None]; return x * (1 + .16 * np.sin(2 * np.pi * 27 * t) * np.exp(-t / .3))[:, None] * v
def _bombo(v):
    t = np.arange(int(.42 * SR)) / SR; x = np.sin(2 * np.pi * (44 * t + 4.2 * (1 - np.exp(-t / .024)))) * np.exp(-t / .13) + .15 * rng.standard_normal(len(t)) * np.exp(-t / .0025); g = grab('golpe', .9); x[:len(g)] += .28 * g[:len(x)]; return np.repeat(x[:, None], 2, 1) * v
def _caja(v):
    """La caja es una matrícula que recibe un golpe: chapa, carcasa y un soplo."""
    t = np.arange(int(.30 * SR)) / SR; y = np.zeros(len(t))
    for k, q, g in (('metal', .82, .8), ('carcasa', .78, .9), ('lata', .9, .5)): x = norm(grab(k, q)); m = min(len(x), len(y)); y[:m] += g * x[:m]
    n = filtra(rng.standard_normal((len(t), 2)), 'band', (900, 7800)) * np.exp(-t / .060)[:, None]; return ((y * np.exp(-t / .10))[:, None] * .55 + n * .34) * v
def _hat(v): x = filtra(norm(grab(('tic', 'fino', 'rueda')[int(rng.integers(3))], rng.uniform(1.5, 2.1)))[:int(.05 * SR)], 'high', 3800); return np.repeat((x * np.exp(-np.arange(len(x)) / SR / .014))[:, None], 2, 1) * v * np.array([1, .8] if rng.uniform() < .5 else [.8, 1])


def musica():
    os.environ.setdefault('VOCES', '/tmp/dgt_voces'); os.makedirs(os.environ['VOCES'], exist_ok=True); V, S = partitura(); V = {k: q for k, q in V.items() if q}; Y = toca({k: (INS[k], q) for k, q in V.items()}, DUR + 3); M = {}; n = int((DUR + 3) * SR); t = np.arange(n) / SR
    for k, y in Y.items():
        y = y.astype(np.float64); y = y / (np.percentile(np.abs(y).max(1)[np.abs(y).max(1) > 1e-3], 98) + 1e-9) * .30 * GAN[k]; p = PAN.get(k, 0.); y = y * np.array([1 - max(0, p), 1 + min(0, p)]); M[k] = sala(y, 2.6 if k in ('coro', 'vibra', 'piano') else 1.6, .30 if k in ('coro', 'vibra') else .20)
    for k, q in S.items():
        o = np.zeros((n, 2))
        for a, no, d, v in q: _pon(o, dict(pulso=lambda: _pulso(hz(no), d, v), sub=lambda: _sub(hz(no), d, v), braam=lambda: _braam(hz(no), d, v), bombo=lambda: _bombo(v), caja=lambda: _caja(v), hat=lambda: _hat(v))[k](), a, .22 * GAN[k])
        if k == 'pulso': e = int(.308 * SR); r = np.zeros_like(o); r[e:] += .26 * o[:-e, ::-1]; r[2 * e:] += .11 * o[:-2 * e]; o = sala(o + filtra(r, 'band', (500, 4200)), 1.2, .08)
        if k in ('caja', 'braam'): o = sala(o, 1.5, .24)
        M[k] = o
    b = sum((M[k] for k in M if k != 'bombo'), 0); g = np.ones(n)
    for a, _, _, v in S['bombo']: i = int(a * SR); m = min(int(.24 * SR), n - i); g[i:i + m] = np.minimum(g[i:i + m], 1 - .36 * min(1, v) * np.exp(-np.arange(m) / SR / .085))
    x = b * g[:, None] + M['bombo']; hueco = lambda a, z, s=.03, e=.008: np.clip((a - t) / s, 0, 1) + np.clip((t - z) / e, 0, 1)                                                      # un respiro justo antes de cada golpe grande y el apagón de verdad
    x = x * np.minimum.reduce([np.ones(n)] + [np.clip(hueco(a, z), q, 1) for a, z, q in ((5.03, 5.196, .08), (18.22, 18.376, .3), (29.90, 30.046, .10), (36.06, 36.196, .15), (38.86, 39.016, .08), (39.95 - .55, 39.95, .05), (45.10, 45.266, .12), (47.17, 47.326, .08), (50.82, 50.976, .08), (52.72, 52.866, .12), (57.16, 57.296, .10))])[:, None]
    m = int(DUR * SR); cola = x[m:]; x = x[:m].copy(); x[:len(cola)] += cola; return x


if __name__ == '__main__':
    from scipy.io import wavfile; x = musica(); print('pico', round(float(np.abs(x).max()), 2)); wavfile.write(os.path.join(R, '../out/musica.wav'), SR, (np.clip(x / max(1, np.abs(x).max()), -1, 1) * 32767).astype(np.int16)); print('nivel por segundo', [round(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int((a + 1) * SR)] ** 2)) + 1e-9), 1) for a in range(57)])
