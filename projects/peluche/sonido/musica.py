"""Música original de «El peluche»: caja de música desafinada, pizzicatos, cuerda y golpes. 98 pulsos por minuto: 24 compases = 58,8 s justos, y el final vuelve al principio."""
import os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../pesqueros/sonido'), os.path.join(R, '../../asiento_trasero')]
from orquesta import toca, filtra, sala, est, pon, SR
C = 58.8 / 24; P = C / 4; DUR = 58.8


def c(n, p=0.): return n * C + p * P                                     # compás n (desde 0), pulso p
def partitura():
    V = {k: [] for k in 'caja celesta pizz bajo chelo violas violin tremolo coro timbal arpa piano'.split()}
    A = lambda v, t, n, l, f: V[v].append((t, n, l, f))
    TEMA = [('E5', 0, 1), ('A5', 1, 1), ('C6', 2, 1), ('B5', 3, 1), ('G#5', 4, 1), ('E5', 5, 1), ('F5', 6, 1), ('E5', 7, 1)]                 # ocho notas: la nana del juguete (mía)
    # 1–2: solo la nana, rota, y un latido grave (el peluche habla)
    for n, p, l in (('E6', 2.6, 1), ('A6', 3.6, 1), ('G#6', 5.6, 1.5)): A('caja', p * P, n, l * P, .42)
    A('piano', .33, 'A1', 3.5, .62); A('tremolo', 1.0, ['A3', 'A#3'], 2.7, .20)
    # 2–7: entra el narrador: reloj de pizzicatos en La menor
    AC = {2: 'A', 3: 'A', 4: 'F', 5: 'E', 6: 'A', 7: 'D', 8: 'A', 9: 'F', 10: 'E'}; T3 = dict(A=('A2', 'E3', 'A3', 'C4'), F=('F2', 'C3', 'F3', 'A3'), E=('E2', 'B2', 'E3', 'G#3'), D=('D2', 'A2', 'D3', 'F3'), C=('C3', 'G3', 'C4', 'E4'), G=('G2', 'D3', 'G3', 'B3'))
    for b in range(2, 11):
        a = T3[AC[b]]; fu = .36 + .012 * b
        if b in (5, 6): fu *= .75                                       # el peluche susurra: menos
        for i in range(8): A('pizz', c(b, i / 2), a[(0, 2, 1, 3, 0, 2, 1, 2)[i]], P * .4, fu * (1.25 if i == 0 else 1. if i == 4 else .72))
        A('bajo', c(b), a[0], P * 3.6, .40); A('chelo', c(b), [a[1], a[3]], C * .98, .20 + .012 * b)
    for b in (3, 8): [A('caja', c(b, p / 2), n, l * P, .40) for n, p, l in TEMA]
    for i in range(9): A('celesta', 12.10 + .092 * i, ('A4', 'C5', 'E5', 'G5', 'A5', 'C6', 'E6', 'G6', 'A6')[i], .5, .45 + .03 * i)     # los diez sitios
    A('celesta', 10.05, 'E4', .8, .5); A('violin', c(4, 3), 'E5', C * 1.1, .24)
    # 11–14: las normas: la nana en Do mayor, inocente
    for b, k in ((11, 'C'), (12, 'G'), (13, 'C')):
        a = T3[k]
        for i in range(8): A('pizz', c(b, i / 2), a[(0, 2, 3, 2, 1, 2, 3, 2)[i]], P * .4, .42 if i % 4 == 0 else .30)
        A('arpa', c(b), [a[0], a[2]], C, .35)
    for n, p in (('G5', 0), ('C6', 1), ('E6', 2), ('D6', 3), ('B5', 4), ('G5', 5), ('A5', 6), ('B5', 7), ('C6', 8), ('E6', 10), ('G6', 11)): A('caja', c(11, p), n, P * 1.1, .48)
    # 14–18: 10, 20, 40 minutos: ostinato que sube medio tono en cada salto y se va llenando
    for t0, t1, base, f in ((34.6, 37.97, 45, .40), (37.97, 39.09, 46, .52), (39.09, 39.98, 47, .62), (39.98, 44.12, 48, .72)):
        i = 0; t = t0
        while t < t1 - .02:
            paso = P / 2 if t < 39.0 else P / 3 if t < 41.2 else P / 4; q = (0, 7, 12, 7, 13, 12, 7, 12)[i % 8]; g = f + (.16 * (t - 39.98) / 4.1 if t > 39.98 else 0); A('violas', t, base + 12 + q, paso * .8, min(.95, g * (1.15 if i % 4 == 0 else .8))); i += 1; t += paso
        A('chelo', t0, [base, base + 7], t1 - t0, f * .75); A('bajo', t0, base - 12, t1 - t0, f)
    for i, t in enumerate(np.arange(39.98, 44.0, P)): A('timbal', t, 'C2' if i % 2 == 0 else 'G1', P, .42 + .05 * i); A('violin', t, 72 + i // 2, P * .95, .30 + .055 * i)
    A('tremolo', 40.9, ['C5', 'C#5'], 3.2, .55); A('tremolo', 42.6, ['G5', 'G#5'], 1.5, .60)
    # 44.72: se le olvidan
    for v, n, f in (('bajo', ['A1', 'E1'], .95), ('chelo', ['A2', 'D#3'], .9), ('violas', ['A3', 'D#4', 'G#4'], .8), ('tremolo', ['A4', 'A#4'], .75), ('piano', ['A0', 'A1'], .98)): A(v, 44.72, n, .85, f)
    # 19–20,5: la calle nevada: coro frío y la nana despacio
    A('coro', 47.05, ['A3', 'E4', 'C5'], 1.75, .50); A('coro', 48.80, ['F3', 'C4', 'A4', 'E5'], 1.72, .62); A('chelo', 47.05, ['A2', 'E3'], 1.75, .36); A('chelo', 48.80, ['F2', 'C3'], 1.72, .44); A('arpa', 47.75, 'A3', 1, .4)
    for n, t in (('E6', 47.10), ('A6', 47.72), ('C7', 48.34), ('B6', 48.96), ('G#6', 49.58), ('E6', 50.05)): A('caja', t, n, .9, .52)
    # 20,6: el regalo: Navidad (nana en mayor) que se tuerce al levantarse la tapa
    for n, t in (('C6', 50.50), ('E6', 50.80), ('G6', 51.10), ('E6', 51.40), ('C6', 51.70), ('F#5', 52.05), ('F5', 52.45)): A('caja', t, n, .8, .55); A('celesta', t, n, .6, .28)
    A('chelo', 50.45, ['C3', 'G3'], 1.5, .34); A('chelo', 51.95, ['B2', 'F3'], 1.05, .46); A('tremolo', 52.0, ['F4', 'F#4'], .95, .30)
    # 53,15 → final: vuelve el reloj, solo, y la pregunta se queda sin resolver
    for i, t in enumerate(np.arange(53.4, 58.7, P)): A('pizz', t, ('A2', 'E3')[i % 2], P * .4, .30); A('bajo', t, 'A1', P * .5, .18) if i % 4 == 0 else None
    for n, t in (('E5', 54.45), ('A5', 55.05), ('C6', 55.66), ('B5', 56.28), ('G#5', 57.11), ('E5', 57.59), ('F5', 57.99)): A('caja', t, n, 1.1, .46)
    A('chelo', 55.0, ['A2', 'E3'], 2.1, .26); A('chelo', 57.1, ['E2', 'G#2'], 1.65, .36); A('tremolo', 57.2, ['E4', 'F4'], 1.5, .24); return V


INS = dict(caja='glock', celesta='vibrafono', pizz='pizz', bajo='contrabajo', chelo='cuerda', violas='cuerda', violin='cuerda', tremolo='tremolo', coro='coro', timbal='timbal', arpa='arpa', piano='piano')
GAN = dict(caja=.95, celesta=.55, pizz=1.05, bajo=.95, chelo=.62, violas=.72, violin=.40, tremolo=.50, coro=.75, timbal=.75, arpa=.55, piano=.85); PAN = dict(caja=.15, celesta=-.25, pizz=-.1, violas=.2, violin=-.3, chelo=.1, arpa=.3)


def desafina(x, prof=.0042):
    """Cuerda gastada: el tono de la caja de música sube y baja un poco, como si le costara girar."""
    n = len(x); t = np.arange(n) / SR; d = prof * SR * .18 * (np.sin(2 * np.pi * .62 * t) + .45 * np.sin(2 * np.pi * 1.7 * t + 1)) ; i = np.clip(np.arange(n) - 240 + d, 0, n - 2); k = i.astype(int); f = (i - k)[:, None]; return x[k] * (1 - f) + x[k + 1] * f


def musica():
    os.environ.setdefault('VOCES', '/tmp/pel_voces'); os.makedirs(os.environ['VOCES'], exist_ok=True); V = {k: q for k, q in partitura().items() if q}; Y = toca({k: (INS[k], q) for k, q in V.items()}, DUR + 3); S = {}
    for k, y in Y.items():
        y = y.astype(np.float64); y = y / (np.percentile(np.abs(y).max(1)[np.abs(y).max(1) > 1e-3], 98) + 1e-9) * .30 * GAN[k]
        if k == 'caja': y = desafina(filtra(y, 'high', 500)) + .25 * desafina(np.roll(y, int(.013 * SR), 0), .008)
        S[k] = sala(y, 2.6 if k in ('caja', 'coro', 'celesta') else 1.5, .34 if k in ('caja', 'coro', 'celesta') else .20)
    x = sum(S.values()); t = np.arange(len(x)) / SR; corte = np.clip((44.14 - t) / .03, 0, 1) + np.clip((t - 44.71) / .01, 0, 1); n = int(DUR * SR); x = x * np.minimum(1, corte)[:, None]; cola = x[n:]; x = x[:n].copy(); x[:len(cola)] += cola * .8; return x


if __name__ == '__main__':
    from scipy.io import wavfile; x = musica(); wavfile.write('/tmp/musica.wav', SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); r = [round(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int((a + 1) * SR)] ** 2)) + 1e-9), 1) for a in range(58)]; print('nivel por segundo', r)
