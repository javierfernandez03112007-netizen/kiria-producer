"""Banda sonora original de VÉRTEBRA: partitura propia (melodía, armonía y ritmo escritos aquí), de menos a más, encajada en el montaje.

Sol menor. Dos partes con un corte en medio, y un montaje por versión del vídeo (VERSIONES):
  A · 11 compases: nota tenida y latido → cuerdas en ostinato → (golpe grave del guante) → tambores → metales → redoble; corta en seco cuando se cierra el casco.
  (silencio: dentro del casco, solo el latido)
  B · empieza cuando se enciende la visera (tb): coro y cuerda → tema → despegue, en mayor → acorde final (y brillo al encenderse el rótulo).
Versión 2: 96 pulsos por minuto = 15 fotogramas por pulso a 24 fps; el primer compás empieza un pulso antes del vídeo para que el choque del guante, el casco, el despegue y el aterrizaje caigan en el uno.
Se toca con un banco de sonidos libre (MuseScore General, licencia MIT) por familias, y mezcla.py las junta con sala, graves y compresión.
"""
import os
import struct
import subprocess
import sys

P = 60 / 96                                                # un pulso, en segundos (lo fija compone)
BANCO = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'

# familia: (banco, programa, volumen, paneo 0-127)
FAM = {
    'contrabajos': (50, 49, 112, 74), 'contrabajos_c': (50, 48, 118, 74), 'chelos': (40, 49, 108, 84), 'chelos_c': (40, 48, 118, 84), 'violas_c': (30, 48, 108, 72), 'violas': (30, 49, 100, 72),
    'violines': (20, 49, 108, 42), 'violines_c': (20, 48, 106, 42), 'violines2': (25, 49, 100, 54), 'violines2_c': (25, 48, 100, 54), 'tremolo': (20, 44, 92, 50),
    'trompas': (0, 60, 116, 46), 'trompas2': (0, 60, 108, 58), 'metal': (0, 61, 108, 70), 'trombones': (0, 57, 114, 82), 'tuba': (0, 58, 112, 78), 'trompetas': (0, 56, 104, 66), 'trompetas2': (0, 56, 98, 56),
    'coro': (0, 52, 110, 64), 'coro2': (0, 53, 90, 64), 'timbales': (0, 47, 118, 60), 'taiko': (0, 116, 122, 64), 'bombo': (8, 116, 124, 64), 'campanas': (0, 14, 96, 70), 'arpa': (0, 46, 92, 40),
    'caja': (128, 48, 112, 56), 'platos': (128, 48, 112, 64),
}
N = dict(C=0, Db=1, D=2, Eb=3, E=4, F=5, Gb=6, G=7, Ab=8, A=9, Bb=10, B=11)
n = lambda s: 12 * (int(s[-1]) + 1) + N[s[:-1]] if isinstance(s, str) else s


class Obra:
    def __init__(s):
        s.ev = {k: [] for k in FAM}                         # (segundos, tipo, dato1, dato2)

    def nota(s, fam, t, dur, alt, fuerza):
        for a in (alt if isinstance(alt, (list, tuple)) else [alt]):
            s.ev[fam] += [(max(0, t), 'on', n(a), max(1, min(127, int(fuerza)))), (max(0, t) + dur, 'off', n(a), 0)]

    def ola(s, fam, t0, t1, a, b, forma=1.0):
        """Crescendo o diminuendo de una familia (expresión, CC11)."""
        k = max(2, int((t1 - t0) / .05))
        s.ev[fam] += [(max(0, t0 + (t1 - t0) * i / k), 'cc', 11, int(max(0, min(127, a + (b - a) * (i / k) ** forma)))) for i in range(k + 1)]


def var(x, y, semilla=[12345]):                             # desajuste humano repetible
    semilla[0] = (semilla[0] * 1103515245 + 12345) % 2 ** 31
    return x + (y - x) * semilla[0] / 2 ** 31


# --- material propio -------------------------------------------------------------------------------------------------------------------------------------------------------------
TEMA = [('D4', 1.5), ('Eb4', .5), ('D4', 1), ('Bb3', 1), ('C4', 1.5), ('D4', .5), ('G4', 2)]                  # el motivo de VÉRTEBRA: sube de un salto al final
TEMA2 = [('A4', 1.5), ('Bb4', .5), ('A4', 1), ('F4', 1), ('G4', 1.5), ('F4', .5), ('D4', 2)]
ACORDES = dict(Gm=('G', 'Bb', 'D'), Eb=('Eb', 'G', 'Bb'), Cm=('C', 'Eb', 'G'), F=('F', 'A', 'C'), Bb=('Bb', 'D', 'F'), D=('D', 'Gb', 'A'), G=('G', 'B', 'D'), Gs=('G', 'C', 'D'))


def voces(ac, lo, hi):
    """Notas del acorde entre lo y hi."""
    pcs = {N[x] for x in ACORDES[ac]}
    return [m for m in range(n(lo), n(hi) + 1) if m % 12 in pcs]


def ostinato(o, fam, t, compases, ac, oct_, f0, f1, dibujo=(0, 0, 2, 0, 1, 0, 2, 0), div=2, corto=.55):
    """Cuerda corta: el pulso que empuja. dibujo = grado del acorde (0 raíz, 1 tercera, 2 quinta, 3 octava)."""
    r, tr, q = [N[x] for x in ACORDES[ac]]
    base = 12 * (oct_ + 1) + r
    g = [0, (tr - r) % 12, (q - r) % 12, 12]
    tot = int(compases * 4 * div)
    for i in range(tot):
        ac_ = 1.0 if i % (div * 2) == 0 else .80 if i % div == 0 else .66
        o.nota(fam, t + i * P / div + var(-.006, .006), P / div * corto, base + g[dibujo[i % len(dibujo)]], (f0 + (f1 - f0) * i / tot) * ac_ + var(-3, 3))


def melodia(o, fam, t, notas, f, trans=0, liga=.97):
    for a, d in notas:
        o.nota(fam, t + var(-.012, .006), d * P * liga, n(a) + trans, f + var(-3, 3) + (4 if d >= 1.5 else 0))
        t += d * P


def golpe(o, t, f, grave=True, plato=False, timbal='G2'):
    """Golpe de conjunto: varios tambores casi a la vez."""
    for d, a in ((0, 'C2'), (.006, 'G1'), (.013, 'D2')):
        o.nota('taiko', t + d, 1.2, a, f * (1 - d * 8))
    if grave:
        o.nota('bombo', t, 1.5, 'C2', f); o.nota('bombo', t + .009, 1.5, 'G1', f * .9)
    o.nota('timbales', t + .003, 1.0, timbal, f * .95)
    if plato:
        o.nota('platos', t, 3, 49, f * .92); o.nota('platos', t + .01, 3, 57, f * .85)


def redoble(o, fam, t0, t1, a, f0, f1, div=.075):
    k = int((t1 - t0) / div)
    for i in range(k):
        o.nota(fam, t0 + i * div + var(-.006, .006), div * 1.4, a, f0 + (f1 - f0) * (i / k) ** 1.6 + var(-4, 4))


def planeta(o, t, C):
    """La estratosfera, un compás: un golpe hondo que se abre y todo flota sobre un Mib muy ancho (con la séptima mayor, que suena a asombro); una trompa lejos, arpa que sube y, al final, un redoble que vuelve a empujar."""
    golpe(o, t, 92, plato=True, timbal='Eb2')
    for fam, notas, f in (('contrabajos', ['Eb2'], 96), ('chelos', ['Bb2', 'Eb3'], 92), ('violas', ['G3', 'D4'], 88), ('coro', ['Eb4', 'G4', 'Bb4', 'D5'], 116), ('coro2', ['G4', 'Bb4', 'Eb5'], 104), ('violines2', ['Bb4', 'D5'], 100)):
        o.nota(fam, t, C * .99, notas, f); o.ola(fam, t, t + C * .55, 84, 112); o.ola(fam, t + C * .56, t + C * .97, 112, 127)
    o.nota('violines', t, 2 * P * 1.02, ['G5', 'Bb5'], 112); o.nota('violines', t + 2 * P, 2 * P * .97, ['Bb5', 'D6'], 118)
    o.nota('tremolo', t, C * .98, ['D5', 'G5'], 74); o.ola('tremolo', t, t + C * .97, 50, 120, 1.3)
    melodia(o, 'trompas', t, [('Eb4', 1.5), ('F4', .5), ('G4', 2)], 96); melodia(o, 'trompas2', t, [('Bb3', 1.5), ('Bb3', .5), ('Eb4', 2)], 84)
    for i, a in enumerate(('Eb3', 'Bb3', 'D4', 'F4', 'G4', 'Bb4', 'D5', 'F5', 'G5', 'Bb5', 'D6', 'F6', 'G6', 'F6', 'D6', 'Bb5')):
        o.nota('arpa', t + i * P / 4 + var(-.006, .006), 1.8, a, 92 + var(-5, 5) + (8 if i % 4 == 0 else 0))
    o.nota('campanas', t, 3, ['Bb4', 'G5'], 100); o.nota('campanas', t + 2 * P, 2, ['D5'], 84)
    redoble(o, 'timbales', t + 2.5 * P, t + C - .03, 'F2', 26, 118, .08); redoble(o, 'platos', t + 2 * P, t + C - .04, 49, 5, 100, .11); redoble(o, 'caja', t + 3 * P, t + C - .02, 38, 20, 108)


LETRAS = [round(k / 24, 4) for k in (0, 5, 8, 12, 17, 24, 29, 35)]          # kiria.ai: cuándo se enciende cada letra después de la primera (fotogramas a 24)
VERSIONES = {1: dict(ppm=100, t0=0.05, tb=27.42, lanza=3, final=5),
             2: dict(ppm=96, t0=-0.625, tb=27.5, lanza=2, final=4, acento=4, letras=38.75),
             3: dict(ppm=96, t0=-0.625, tb=29.375, lanza=2, final=4, acento=4, letras=40.625, latidos=(27.5, 28.125, 28.75)),       # la máscara se queda cerrada 2 s: un compás entero de espera
             4: dict(ppm=96, t0=-0.625, tb=29.375, lanza=2, final=5, acento=4, letras=43.125, latidos=(27.5, 28.125, 28.75), espacio=4)}       # un compás más: sale de las nubes y está sobre el planeta


def compone(ppm=96, t0=-0.625, tb=27.5, lanza=2, final=4, acento=None, letras=None, latidos=None, espacio=None):
    """t0 = inicio del compás 1 · tb = se enciende la visera (compás 1 de la parte B) · lanza = compases hasta el despegue · final = compases hasta el acorde final · acento = compás de la parte A con el primer golpe
    grande (el guante) · letras = segundo en que se enciende el rótulo · latidos = segundos de la espera con la máscara cerrada: latido, una nota grave y un hilo agudo que crecen hasta la luz
    · espacio = compás de la parte B en que está por encima del planeta: se acaban los tambores y queda el aire (coro, cuerda alta y arpa)."""
    global P
    P = 60 / ppm
    o, C = Obra(), 4 * P
    A = lambda c, pulso=0: t0 + (c - 1) * C + pulso * P     # compás c de la parte A
    B = lambda c, pulso=0: tb + (c - 1) * C + pulso * P
    fin_a = A(12)                                           # el casco se cierra

    # A1-2 · nota tenida (la del principio del vídeo: Sol-Re-Sol, con Do) y latido
    # (el sonido propio de los dos primeros clips es Do-Sol, luego Re-Sol y al final Mib: la música nace de ahí)
    o.nota('contrabajos', 0, A(2), ['C2', 'G2'], 60); o.nota('contrabajos', A(2), 4 * P - .02, ['G1', 'D2'], 62)
    for fam, notas in (('chelos', ['G2', 'D3']), ('violas', ['G3', 'D4'])):
        o.nota(fam, 0, A(3) - .02, notas, 58)
    for fam in ('contrabajos', 'chelos', 'violas'):
        o.ola(fam, 0, A(2), 34, 78); o.ola(fam, A(2) + .05, A(3), 78, 66)
    o.nota('tremolo', A(1, 2), 2.5 * P * 2, ['D5'], 34); o.ola('tremolo', A(1, 2), A(3), 20, 60)
    for c in (1, 2):
        o.nota('bombo', A(c), 1, 'G1', 52 + 6 * c); o.nota('bombo', A(c) + .24, 1, 'G1', 40 + 6 * c)
    melodia(o, 'trompas', A(1, 2), TEMA[:3], 40); melodia(o, 'trompas', A(2, 1.5), [('Bb3', 1), ('G3', 1.5)], 38)       # la llamada, lejos

    if acento:                                              # la persecución: pulso rápido que crece, y golpe grave cuando el guante lo alcanza
        for c in range(2, acento):
            k = (c - 2) / max(1, acento - 2)
            ostinato(o, 'violas_c', A(c), 1, 'Gm', 3, 34 + 26 * k, 50 + 34 * k, (0, 3, 2, 3, 1, 3, 2, 3), 4, .6)
            ostinato(o, 'violines2_c', A(c), 1, 'Gm', 4, 26 + 26 * k, 40 + 36 * k, (3, 2, 1, 2, 3, 2, 0, 2), 4, .6)
        ostinato(o, 'chelos_c', A(2), 1, 'Gm', 2, 38, 46)
        ta = A(acento)
        o.nota('tremolo', A(acento - 1), C * .98, ['G4', 'D5', 'G5'], 70); o.ola('tremolo', A(acento - 1), ta - .02, 20, 120, 1.6)
        o.nota('trombones', A(acento - 1), C * .96, ['G2', 'D3'], 60); o.ola('trombones', A(acento - 1), ta - .05, 20, 100, 1.8)
        redoble(o, 'platos', A(acento - 1, 1), ta - .04, 49, 4, 78, .11); redoble(o, 'timbales', A(acento - 1, 2), ta - .03, 'G2', 24, 96, .08)
        golpe(o, ta, 122, plato=True, timbal='G1'); golpe(o, ta + .02, 112, plato=False, timbal='G1')
        o.nota('trombones', ta, 1.9 * P, ['G1', 'D2', 'G2'], 124); o.nota('tuba', ta, 1.9 * P, 'G1', 126); o.nota('metal', ta, 1.7 * P, ['G2', 'D3', 'G3'], 112); o.nota('trompas', ta, 1.7 * P, ['D3', 'G3', 'D4'], 104)
        o.ola('trombones', ta, ta + 1.9 * P, 127, 70)

    # A3-11 · armonía de cada compás
    arm = {3: 'Gm', 4: 'Eb', 5: 'Cm', 6: 'Gm', 7: 'Gm', 8: 'Eb', 9: 'Bb', 10: 'F', 11: 'D'}
    if acento:                                              # tras el golpe del guante ya no se para: todo entra dos compases antes y más lleno
        arm.update({4: 'Gm', 5: 'Eb', 6: 'Cm'})
    paso = lambda c: c + (2 if acento and c >= acento else 0)
    lleno = lambda c: .34 + .66 * (c - acento) / (11 - acento) if acento and c >= acento else (c - 3) / 8         # 0 → 1 a lo largo de la subida
    for c, ac in arm.items():
        u, c0 = lleno(c), c
        c = paso(c)
        r = ACORDES[ac][0]
        o.nota('contrabajos', A(c0), C * .99, [r + '1' if N[r] >= 4 else r + '2'], 56 + 52 * u)
        if c >= 3:
            ostinato(o, 'chelos_c', A(c0), 1, ac, 2, 44 + 54 * u, 50 + 54 * u)
        if c >= 5:
            ostinato(o, 'violas_c', A(c0), 1, ac, 3, 36 + 60 * u, 44 + 60 * u, (0, 2, 3, 2, 1, 2, 3, 2), 4, .6)
        if c >= 7:
            ostinato(o, 'contrabajos_c', A(c0), 1, ac, 1, 60 + 40 * u, 66 + 40 * u)
            ostinato(o, 'violines2_c', A(c0), 1, ac, 4, 34 + 58 * u, 42 + 58 * u, (3, 2, 1, 2, 3, 2, 0, 2), 4, .6)
        if c >= 9:
            ostinato(o, 'violines_c', A(c0), 1, ac, 5 if N[r] < 7 else 4, 60 + 40 * u, 70 + 44 * u, (3, 2, 3, 1, 3, 2, 3, 2), 4, .6)
        if c >= 5 and c0 != acento:                         # cuerda y metal tenidos, que respiran (en el compás del golpe suena su propio metal)
            o.nota('chelos', A(c0), C * .98, voces(ac, 'D3', 'Bb3')[:2], 40 + 60 * u)
            o.nota('trombones', A(c0), C * .97, voces(ac, 'D2', 'D3')[:2], 30 + 74 * u)
            o.nota('tuba', A(c0), C * .97, r + '1' if N[r] >= 4 else r + '2', 34 + 70 * u)
    for fam in ('trombones', 'tuba', 'chelos', 'contrabajos'):
        for c in range(acento + 1 if acento else 3, 12):
            v = 8 * lleno(c)
            o.ola(fam, A(c), A(c, 3.9), 58 + 4 * v, 84 + 5 * v, 1.4)
    # tambores que van entrando
    for c in range(3, 12):
        u, e = lleno(c), paso(c)
        if c != acento:
            golpe(o, A(c), 50 + 62 * u, grave=c >= 4, plato=c in (7, 9) or (acento and c == 10))
        for p, k in ((1.5, .55), (2, .8), (3, .62), (3.5, .7)):
            if e >= 5:
                o.nota('taiko', A(c, p), .8, 'D2' if p % 1 else 'C2', (44 + 66 * u) * k)
        if e >= 8:
            for i in range(16):
                o.nota('taiko', A(c, i / 4) + var(-.005, .005), .3, 'G2', (36 + 52 * u) * (.9 if i % 4 == 0 else .55 if i % 2 else .7))
    if acento:                                              # llamada de las trompas entre los golpes, antes del tema
        melodia(o, 'trompas', A(5, 2), [('G3', .5), ('Bb3', .5), ('D4', 1)], 84); melodia(o, 'trompas', A(6, 2), [('G3', .5), ('C4', .5), ('Eb4', 1)], 92)
        melodia(o, 'metal', A(6, 2), [('G3', .5), ('C4', .5), ('Eb4', 1)], 78, -12)
        redoble(o, 'timbales', A(6, 2.5), A(7) - .03, 'G2', 40, 100, .08); redoble(o, 'platos', A(6, 2.5), A(7) - .04, 49, 6, 76, .11)
    # el tema: primero trompas solas, luego con todo el metal
    melodia(o, 'trompas', A(7), TEMA, 78); melodia(o, 'trompas2', A(7), TEMA, 70, -12)
    melodia(o, 'trompas', A(9), TEMA2, 98); melodia(o, 'trompas2', A(9), TEMA2, 92, -12); melodia(o, 'metal', A(9), TEMA2, 80, -12)
    for fam, notas in (('trompas', ['D4', 'A4']), ('trompas2', ['D3', 'Gb3']), ('metal', ['A3', 'D4']), ('trombones', ['D3', 'A2'])):      # compás 11: dominante y crescendo
        o.nota(fam, A(11), C * .98, notas, 104); o.ola(fam, A(11), A(11, 3.95), 60, 127, 1.6)
    o.nota('violines', A(11), C * .98, ['A5', 'D6'], 96); o.ola('violines', A(11), A(11, 3.95), 40, 127, 1.5)
    o.nota('coro', A(11), C * .98, ['D4', 'Gb4', 'A4', 'D5'], 100); o.ola('coro', A(11), A(11, 3.95), 30, 120, 1.7)
    redoble(o, 'caja', A(10, 2), fin_a - .02, 38, 14, 118); redoble(o, 'timbales', A(11), fin_a - .02, 'D2', 30, 122, .08)
    redoble(o, 'platos', A(11, 1), fin_a - .03, 49, 6, 96, .11)
    for fam in FAM:                                         # corte seco
        o.ev[fam].append((fin_a + .16, 'cc', 123, 0))
    golpe(o, fin_a, 127, plato=False, timbal='G1'); o.nota('trombones', fin_a, .16, ['G1', 'D2'], 127); o.nota('tuba', fin_a, .16, 'G1', 127)

    # dentro del casco: latido
    for t, f in ((fin_a + .19, 74), (fin_a + .37, 62)) if not latidos else [p for i, t in enumerate(latidos) for p in ((t, 78 + 8 * i), (t + .17, 62 + 8 * i))]:       # los mismos instantes que el latido de los efectos
        o.nota('bombo', t, .5, 'G1', f)
    if latidos:
        for fam, notas, f in (('contrabajos', ['G1', 'D2'], 74), ('chelos', ['G2'], 60), ('tremolo', ['D5'], 58)):
            t = fin_a + .5 if fam != 'tremolo' else latidos[0]
            o.ev[fam].append((t - .03, 'cc', 11, 8)); o.nota(fam, t, tb - .10 - t, notas, f); o.ola(fam, t, tb - .12, 10, 92 if fam != 'tremolo' else 80, 1.5)
        redoble(o, 'timbales', latidos[-1] + .05, tb - .10, 'G1', 14, 66, .08); redoble(o, 'platos', latidos[-1], tb - .10, 49, 3, 46, .11)

    # B1 · se enciende la visera: coro y cuerda en Mib, y a mitad de compás Fa (fogonazo visto desde fuera)
    for fam in FAM:
        o.ev[fam].append((tb - .05, 'cc', 11, 127))
    for p0, p1, ac, f in ((0, 2, 'Eb', 88), (2, 4, 'F', 112)):
        o.nota('coro', B(1, p0), (p1 - p0) * P * 1.02, voces(ac, 'Bb3', 'Bb4'), f); o.nota('coro2', B(1, p0), (p1 - p0) * P, voces(ac, 'Bb4', 'F5'), f)
        o.nota('violines', B(1, p0), (p1 - p0) * P, voces(ac, 'Bb4', 'Bb5')[-2:], f); o.nota('violines2', B(1, p0), (p1 - p0) * P, voces(ac, 'F4', 'D5')[:2], f)
        o.nota('chelos', B(1, p0), (p1 - p0) * P, voces(ac, 'Bb2', 'G3')[:2], f); o.nota('contrabajos', B(1, p0), (p1 - p0) * P, ACORDES[ac][0] + '2', f)
    for fam in ('coro', 'coro2', 'violines', 'violines2', 'chelos'):
        o.ola(fam, B(1), B(1, 1.95), 40, 112, 1.3)
    golpe(o, B(1), 84, plato=False, timbal='Eb2'); golpe(o, B(1, 2), 118, plato=True, timbal='F2')
    o.nota('trombones', B(1, 2), 2 * P, ['F2', 'C3'], 112); o.nota('trompas', B(1, 2), 2 * P, ['F3', 'A3', 'C4'], 104); o.nota('tuba', B(1, 2), 2 * P, 'F2', 112)
    redoble(o, 'timbales', B(1, 3), B(2) - .02, 'F2', 50, 118, .08)

    # B2 … despegue-1 · tema completo; el compás de antes del despegue sube por escalas con redoble
    armB = {}
    for c in range(2, lanza + 1):
        armB[c] = 'Gm' if (c - 2) % 2 == 0 else 'Eb'
    armB[lanza + 1], armB[lanza + 2] = 'Bb', 'F'
    for c in range(lanza + 3, final + 1):
        armB[c] = 'Eb' if c % 2 else 'F'
    if espacio:                                             # Sib (despega) → Mib (el planeta) → Fa (se lanza) → Sol
        armB[espacio], armB[espacio + 1] = 'Eb', 'F'
    for c, ac in armB.items():
        if c == espacio:
            planeta(o, B(c), C)
            continue
        arriba = c > lanza                                  # ya vuela
        f = 124 if arriba else 112
        r = ACORDES[ac][0]
        for fam, o_ in (('contrabajos_c', 1), ('chelos_c', 2)):
            ostinato(o, fam, B(c), 1, ac, o_, f - 4, f)
        for fam, o_ in (('violas_c', 3), ('violines2_c', 4)):
            ostinato(o, fam, B(c), 1, ac, o_, f - 12, f - 4, (0, 2, 3, 2, 1, 2, 3, 2), 4, .6)
        ostinato(o, 'violines_c', B(c), 1, ac, 5 if N[r] < 7 else 4, f - 10, f, (3, 2, 3, 1, 3, 2, 3, 2), 4, .6)
        o.nota('contrabajos', B(c), C * .98, r + '1' if N[r] >= 4 else r + '2', f); o.nota('tuba', B(c), C * .97, r + '1' if N[r] >= 4 else r + '2', f)
        q = (n(r + '2') + 7, n(r + '3')) if N[r] < 9 else (n(r + '1') + 7, n(r + '2'))             # quinta y octava: grave abierto, sin barro
        o.nota('trombones', B(c), C * .97, list(q), f - 4); o.nota('metal', B(c), C * .97, voces(ac, 'F3', 'E4')[:2], f - 14)
        o.nota('coro', B(c), C * .98, voces(ac, 'D4', 'F5')[:3], f - 6)
        golpe(o, B(c), f + 2, plato=True, timbal=r + '2')
        for p, k in ((1.5, .72), (2, .95), (3, .80), (3.5, .74)):
            o.nota('taiko', B(c, p), .8, 'C2' if p % 1 == 0 else 'D2', f * k)
        o.nota('bombo', B(c, 2), 1.0, 'C2', f * .82)
        for p in (1, 3, 3.5):
            o.nota('caja', B(c, p) + var(-.004, .004), .2, 38, f * .55)
    if lanza >= 3:
        melodia(o, 'trompas', B(2), TEMA[:4], 122); melodia(o, 'trompas2', B(2), TEMA[:4], 118, -12); melodia(o, 'trompetas', B(2), TEMA[:4], 104)
    sube = [('G4', 1), ('A4', 1), ('Bb4', 1), ('C5', 1)]
    if sube:
        melodia(o, 'trompas', B(lanza), sube, 122); melodia(o, 'trompetas', B(lanza), sube, 116); melodia(o, 'metal', B(lanza), sube, 116, -12)
        redoble(o, 'caja', B(lanza, 1), B(lanza + 1) - .02, 38, 40, 124); redoble(o, 'timbales', B(lanza, 2), B(lanza + 1) - .02, 'F2', 60, 124, .08); redoble(o, 'platos', B(lanza, 2), B(lanza + 1) - .04, 49, 10, 110, .1)
    # despegue: el motivo arriba del todo, en mayor
    vuelo = [('D5', 1.5), ('Eb5', .5), ('D5', 1), ('Bb4', 1), ('C5', 1.5), ('D5', .5), ('F5', 1), ('A5', 1)]
    for fam, tr, f in (('trompetas', 0, 122), ('trompetas2', 0, 108), ('trompas', -12, 127), ('trompas2', -12, 124), ('violines', 0, 118), ('violines2', 12, 100)):
        melodia(o, fam, B(lanza + 1), vuelo[:4] if espacio else vuelo, f, tr)
        if espacio:                                         # la segunda mitad del motivo, cuando vuelve a caer
            melodia(o, fam, B(espacio + 1), vuelo[4:], f, tr)
    golpe(o, B(lanza + 1), 127, plato=True, timbal='Bb1'); golpe(o, B(lanza + 1) + .02, 122, plato=False, timbal='Bb1')
    o.nota('campanas', B(lanza + 1), 3, ['Bb4', 'F5'], 104)
    if espacio:
        golpe(o, B(espacio + 1) + .012, 118, plato=True, timbal='F2')

    # acorde final (Sol mayor) que se queda sonando
    t = B(final + 1)
    for fam in FAM:
        if fam not in ('platos', 'campanas'):
            o.ev[fam].append((t - .03, 'cc', 123, 0))
    for fam, notas in (('contrabajos', ['G1', 'D2']), ('chelos', ['G2', 'D3', 'G3']), ('violas', ['B3', 'D4']), ('violines2', ['G4', 'B4']), ('violines', ['D5', 'G5']), ('trombones', ['G2', 'D3', 'G3']), ('tuba', ['G1']),
                       ('trompas', ['B3', 'D4', 'G4']), ('trompas2', ['G3', 'D4']), ('trompetas', ['D5', 'G5']), ('trompetas2', ['B4', 'D5']), ('metal', ['G3', 'B3', 'D4']), ('coro', ['G3', 'B3', 'D4', 'G4', 'B4', 'D5'])):
        largo = 1.0 if letras is None else letras - t + 2.75
        o.nota(fam, t, largo, notas, 127); o.ola(fam, t, t + .9, 127, 96)
        if letras:                                          # el acorde baja, y vuelve a crecer mientras se enciende el rótulo
            o.ola(fam, t + .92, letras - .1, 96, 58); o.ola(fam, letras - .08, letras + LETRAS[-1], 60, 108); o.ola(fam, letras + LETRAS[-1] + .05, t + largo, 108, 46)
    golpe(o, t, 127, plato=True, timbal='G1'); golpe(o, t + .018, 124, plato=False, timbal='G2'); o.nota('campanas', t, 3, ['G4', 'D5', 'G5'], 112)
    if letras:                                              # rótulo: arpa que sube, campanas y un golpe suave
        for d, a in zip(LETRAS, ('G4', 'B4', 'D5', 'G5', 'A5', 'B5', 'D6', 'G6')):
            o.nota('arpa', letras + d, 2.5, a, 92 + 24 * d); o.nota('campanas', letras + d, 2.2, a, 70 + 14 * d)
        fin = letras + LETRAS[-1]
        for i, a in enumerate(('G5', 'B5', 'D6', 'G6')):
            o.nota('arpa', fin + .045 * (i + 1), 2.5, a, 104)
        o.nota('campanas', fin, 3, ['G5', 'B5', 'D6'], 110); golpe(o, letras, 74, plato=False, timbal='G1'); golpe(o, fin, 96, plato=True, timbal='G1')
    o.dur = t + (3.2 if letras is None else letras - t + 3.4)
    o.marcas = dict(corte=fin_a, luz=tb, fogonazo=B(1, 2), despegue=B(lanza + 1), final=t, acento=A(acento) if acento else None, letras=letras, latidos=latidos, espacio=(B(espacio), B(espacio + 1)) if espacio else None)
    return o


def midi(ev, prog, sal):
    """Un archivo MIDI de una pista (a 1000 pulsos por segundo: los tiempos ya van en segundos)."""
    ba, pr, vol, pan = prog
    can = 9 if ba == 128 else 0
    tk = lambda t: int(round(t * 960))
    L = [(0, bytes([0xB0 | can, 0, ba if ba < 128 else 0])), (0, bytes([0xB0 | can, 32, 0])), (0, bytes([0xC0 | can, pr])), (0, bytes([0xB0 | can, 7, vol])), (0, bytes([0xB0 | can, 10, pan])), (0, bytes([0xB0 | can, 91, 0])),
         (0, bytes([0xB0 | can, 93, 0])), (0, bytes([0xB0 | can, 11, 127]))]
    orden = {'off': 0, 'cc': 1, 'on': 2}
    for t, k, a, b in sorted(ev, key=lambda e: (tk(e[0]), orden[e[1]])):
        L.append((tk(t) + 1, bytes([(0x90 if k == 'on' else 0x80 if k == 'off' else 0xB0) | can, a, b])))
    out, ult = b'\x00\xff\x51\x03' + (500000).to_bytes(3, 'big'), 0          # 120 ppm con 480 por negra = 960 por segundo
    for t, m in L:
        d, v = t - ult, []
        ult = t
        v.append(d & 127)
        while d > 127:
            d >>= 7
            v.append((d & 127) | 128)
        out += bytes(reversed(v)) + m
    out += b'\x00\xff\x2f\x00'
    open(sal, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(out)) + out)


def toca(o, carpeta):
    """Cada familia, en su propio archivo de audio y sin sala (la sala la pone la mezcla)."""
    os.makedirs(carpeta, exist_ok=True)
    ps = []
    for fam, ev in o.ev.items():
        if not any(e[1] == 'on' for e in ev):
            continue
        m, w = os.path.join(carpeta, fam + '.mid'), os.path.join(carpeta, fam + '.wav')
        midi(ev, FAM[fam], m)
        ps.append(subprocess.Popen(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.5', '-r', '48000', '-o', 'synth.polyphony=512', '-o', 'synth.dynamic-sample-loading=1', '-T', 'wav', '-O', 'float', '-F', w, BANCO, m], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE))
        if len(ps) == 3:
            for p in ps:
                e = p.communicate()[1].decode()[-200:]
                if p.returncode:
                    raise SystemExit(e)
            ps = []
    for p in ps:
        p.communicate()


if __name__ == '__main__':
    o = compone(**VERSIONES[2])
    print({k: round(v, 3) for k, v in o.marcas.items() if v}, 'dura %.1f s' % o.dur)
    toca(o, sys.argv[1])
