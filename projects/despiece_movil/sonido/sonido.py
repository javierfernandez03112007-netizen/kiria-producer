"""Sonido de «La pieza más cara»: voz, efectos hechos con números (piezas, láminas, vasitos, balanza, armario), música propia y mezcla a −15 LUFS.
    /opt/vis/bin/python sonido.py    → ../out/sonido.wav (y ../out/pistas/*.wav)"""
import os, sys, subprocess, wave, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../blender'), os.path.join(R, '../../asiento_trasero'), os.path.join(R, '../../pesqueros/sonido'), R]
import terror as Z; from plan import DUR, PAUSAS, N as TN
SR = 48000; N = int(DUR * SR); T = np.arange(N) / SR; O = os.path.join(R, '../out'); os.makedirs(O + '/pistas', exist_ok=True); rng = np.random.default_rng(5); db = lambda x: 10 ** (np.asarray(x) / 20); q_, fil, alto, norm, lados = Z.q_, Z.fil, Z.alto, Z.norm, Z.lados
ruido = lambda d: rng.standard_normal(int(d * SR))
def env(n, a=.004, s=.05): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.clip((n / SR - t) / s, 0, 1)
def rampa(a, b, d, k=1.): return a * (b / a) ** (np.linspace(0, 1, int(d * SR)) ** k)
def modos(F, D_, G, d): t = q_(d); return sum(g * np.sin(2 * np.pi * f * t + i) * np.exp(-t / a) for i, (f, a, g) in enumerate(zip(F, D_, G)))
def sopla(d, a, b, k=1.5, x0=.5): u = np.linspace(0, 1, int(d * SR)); e = np.where(u < x0, u / x0, (1 - u) / (1 - x0)) ** k; f = np.interp(u, [0, x0, 1], [a, b, a * 1.2]); x = ruido(d); C = np.geomspace(min(a, b), max(a, b), 5); L = np.stack([fil(x, c * .7, c * 1.5) for c in C]); W = np.stack([np.exp(-(np.log2(f / c) / .5) ** 2) for c in C]); return norm((L * W).sum(0) * e)
# ---------- efectos ----------
def clac(f=1., d=.12): return norm(modos([620 * f, 1480 * f, 2900 * f, 5200 * f], [.018, .010, .006, .003], [1, .8, .6, .4], d) + fil(ruido(d), 1500, 9000) * np.exp(-q_(d) / .004) * .9)
def encaja(f=1.):
    """Pieza que entra a presión: roce cortísimo, chasquido y asiento."""
    d = .22; x = np.zeros(int(d * SR)); a, b = clac(1.5 * f, .06), clac(.78 * f, .14); r = fil(ruido(.03), 2500, 9000) * np.linspace(0, 1, int(.03 * SR)) ** 2; x[:len(r)] += .35 * r; i = int(.028 * SR); x[i:i + len(a)] += .6 * a; i = int(.045 * SR); x[i:i + len(b)] += b; t = q_(d); return norm(x + .55 * np.sin(2 * np.pi * (105 * f * t + 2.2 * (1 - np.exp(-t / .012)))) * np.exp(-t / .030) * (t > .045))
def filo(d=.7, k=1.): x = modos([2130, 3275, 4710, 6120, 8340, 9900], [.32, .26, .20, .15, .10, .08], [.7, 1, .8, .6, .4, .3], d); r = fil(ruido(d), 3800, 11000) * np.interp(q_(d), [0, .02, .13, .17, d], [0, .5, 1, .02, 0]); return norm(np.r_[np.zeros(int(.10 * SR)), x[:-int(.10 * SR)]] * .55 * k + r * .75)
def plink(f, a=.22): return norm(modos([f, f * 2.76, f * 5.4], [a, a * .45, a * .22], [1, .4, .2], a * 2.4))
def gota(f): d = .13; t = q_(d); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + .9 * t / d)) / SR) * np.exp(-t / .028) * np.minimum(1, t / .002))
def papel(d, k=1.): n = int(d * SR); x = fil(ruido(d), 1400, 9000) * (.25 + np.clip(Z.lento(n, 22), 0, 3)); c = np.zeros(n); i = rng.integers(0, n - 200, int(60 * d)); c[i] = rng.uniform(-1, 1, len(i)); return norm((x * .35 + alto(np.convolve(c, np.exp(-np.arange(200) / 22.))[:n], 1200) * 1.4) * np.sin(np.pi * np.linspace(0, 1, n)) ** .7)
def rayo(d=.3): n = int(d * SR); x = np.zeros(n); i = np.sort(rng.integers(0, n - 400, int(70 * d))); x[i] = rng.uniform(-1, 1, len(i)); return norm(alto(np.convolve(x, rng.standard_normal(400) * np.exp(-np.arange(400) / 40.))[:n], 1500) * np.exp(-q_(d) / (d * .5)))
def apaga(d=.42): return norm(fil(sum(np.sin(h * 2 * np.pi * np.cumsum(rampa(420, 34, d, .8)) / SR) / h for h in (1, 2, 3, 5)), 60, 3500) * np.interp(q_(d) / d, [0, .03, .7, 1], [0, 1, .7, 0]))
def enciende(d=.5, f=55.): x = fil(sum(np.sin(h * 2 * np.pi * np.cumsum(rampa(f, f * 1.05, d)) / SR + h) / h ** .45 for h in range(1, 26)), 45, 5200) * np.exp(-q_(d) / (d * .6)) * env(int(d * SR), .002, .1); return norm(np.tanh(x * .9))
def neon(d=.55): t = q_(d); z = norm(sum(np.sin(2 * np.pi * 100 * h * t + h) / h ** .5 for h in (1, 2, 3, 5, 6, 8, 11, 14)) + .3 * fil(ruido(d), 3000, 9000)[:len(t)]); e = np.maximum.reduce([(np.abs(t - a) < b) * 1. for a, b in ((.015, .014), (.10, .02), (.19, .012))] + [(t > .25) * .5 * np.exp(-(t - .25) / .16)]); return norm(z * np.convolve(e, np.ones(60) / 60, 'same'))
def zumba(d, f=108): t = q_(d); return norm(sum(np.sin(2 * np.pi * f * h * (1 + .002 * h) * t + h) / h ** 1.1 * (1 + .3 * np.sin(2 * np.pi * (.7 + .3 * h) * t)) for h in (1, 2, 3, 4, 6, 8)) + .12 * fil(ruido(d), 2500, 7000)[:len(t)]) * np.interp(t / d, [0, .15, .8, 1], [0, 1, .8, 0])
def granizo(d, pts, dens, f=(1.2, 3.2), sigue=None):
    """Muchos chasquidos pequeños: móviles que se abren, piezas que caen, luces que se encienden. dens = chasquidos por segundo (curva)."""
    n = int(d * SR); x = np.zeros((n + SR, 2)); t = 0.
    while t < d:
        r = np.interp(t / d, [p[0] for p in pts], [p[1] for p in pts]) * dens; t += rng.exponential(1 / max(r, 1.)); i = int(t * SR)
        if i < n: c = lados(clac(rng.uniform(*f), .05), rng.uniform(-.85, .85)); x[i:i + len(c)] += c * rng.uniform(.25, 1)
    return norm(x)
def metal(d=1.6, f=1.): return norm(modos([f * a for a in (187, 311, 466, 702, 1043, 1571, 2390, 3460)], [.9, .75, .62, .5, .36, .24, .15, .09], [1, .9, .8, .7, .55, .4, .3, .2], d) + fil(ruido(d), 900, 7000) * np.exp(-q_(d) / .012) * .8)
def cadena(d=.5, k=14): x = np.zeros(int((d + .2) * SR)); [x.__setitem__(slice(i, i + int(.14 * SR)), x[i:i + int(.14 * SR)] + g * modos([f, f * 1.47, f * 2.31, f * 3.9], [.035, .026, .016, .010], [1, .9, .6, .4], .14)) for i, g, f in zip((np.sort(rng.uniform(0, d, k)) * SR).astype(int), rng.uniform(.3, 1, k), rng.uniform(1500, 3100, k))]; return norm(x)
def llena(d=.62):
    """Vasito que se llena de luz: burbujas cuyo tono sube, con brillo."""
    x = np.zeros(int((d + .2) * SR))
    for t in np.sort(rng.uniform(0, d, 46)): g = gota(rng.uniform(.8, 1.2) * np.interp(t / d, [0, 1], [480, 1650])); i = int(t * SR); x[i:i + len(g)] += g * rng.uniform(.3, 1)
    return norm(x + .5 * np.r_[fil(ruido(d), 900, 5200) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** .8, np.zeros(len(x) - int(d * SR))])
def camara_foto(): x = np.zeros(int(.2 * SR)); a, b = clac(1.9, .06), clac(1.2, .09); x[:len(a)] += a; i = int(.062 * SR); x[i:i + len(b)] += .8 * b; r = fil(ruido(.06), 2500, 9500) * env(int(.06 * SR), .004, .03); x[int(.01 * SR):int(.01 * SR) + len(r)] += .3 * r; return norm(x)
def enjambre(d=2.5):
    """Seis mil chips volando: aire con miles de roces finos y un tono que sube mientras giran."""
    n = int(d * SR); t = q_(d); a = fil(ruido(d), 2600, 9000) * (.55 + .45 * np.clip(Z.lento(n, 26), -1, 2)); b = fil(ruido(d), 260, 1500); e = np.interp(t / d, [0, .12, .45, .85, 1], [0, .45, 1, .8, 0]); g = .5 + .5 * np.sin(2 * np.pi * np.cumsum(np.interp(t / d, [0, 1], [.8, 2.4])) / SR); y = norm((a * .55 + b * .8) * e); return np.stack([y * (.45 + .55 * g), y * (.45 + .55 * (1 - g))], 1) * 1.1


E = {k: np.zeros((N, 2)) for k in ('piezas', 'aire', 'golpes', 'ambiente')}
def pon(pista, x, t, g, p=0., sala=0., cola=1.2):
    x = lados(x, p) if x.ndim == 1 else x
    if sala: x = Z.sala(x, cola, sala, .008, 4200., 180.)
    i = int(t * SR); x = x[max(0, -i):]; i = max(0, i); o = E[pista]; m = min(len(x), N - i); o[i:i + m] += x[:m] * db(g)
    if m < len(x) and i > N * .9: r = min(len(x) - m, N); o[:r] += x[m:m + r] * db(g)                                             # la cola del final entra por el principio: bucle
NOTAS = [523.25, 587.33, 698.46, 783.99, 880., 1046.5, 1174.66, 1396.91, 1567.98, 1760., 2093., 2349.32]


def efectos():
    p = pon
    # 1 el móvil estalla y se vuelve a cerrar
    p('golpes', Z.bum(1.6, 38, 90), -.16, -5.5); p('golpes', metal(1.4, 1.6), -.14, -17, .1, .3); p('piezas', granizo(.75, ((0, 1), (.5, .5), (1, .1)), 46, (.7, 2.4)), -.16, -12); p('aire', sopla(.85, 400, 3600, 1.2, .25), -.20, -10); p('aire', sopla(2.6, 220, 700, 1.1, .4), .35, -24)
    p('piezas', filo(1.1, 1.1), .72, -19, -.5, .35); p('piezas', filo(1.1, 1.), 1.42, -20, .1, .35); p('piezas', filo(1.1, .9), 2.10, -21, .5, .35)
    for i, t in enumerate((3.40, 3.50, 3.585, 3.66, 3.725, 3.785, 3.84, 3.89)): p('piezas', encaja(1.5 - .07 * i), t - .04, -13 + .5 * i, (-.5, .4, -.3, .5, -.2, .3, -.1, .1)[i])
    p('aire', sopla(.62, 500, 2600, 1.6, .85), 3.34, -14); p('piezas', encaja(.62), 3.94, -5.5); p('golpes', Z.bum(1.0, 46, 70), 3.975, -11); p('aire', sopla(.7, 300, 1300, 1.4), 3.55, -19)
    # 2 etiqueta, pantalla, cámaras, procesador
    p('aire', sopla(.45, 600, 2400, 1.3, .7), 4.50, -19, .5); p('piezas', norm(modos([240, 520, 980], [.03, .02, .012], [1, .7, .4], .15) + .5 * papel(.15)), 5.52, -12, .3); p('piezas', papel(.3), 5.56, -22, .3); p('aire', sopla(.42, 700, 2200, 1.3), 6.50, -20, .5)
    p('piezas', encaja(1.25), 6.70, -13); p('piezas', filo(.6, .8), 6.86, -20, .2, .3); [p('piezas', clac(1.6 + .2 * i, .06), 6.98 + .075 * i, -17, -.3 + .2 * i) for i in range(5)]; p('aire', sopla(.62, 400, 2900, 1.3, .6), 7.62, -11, -.3); [p('piezas', modos([3100 + 260 * i, 5300 + 200 * i, 8100], [.05, .035, .02], [1, .6, .3], .16), 7.74 + .06 * i, -21, -.5 + .25 * i) for i in range(5)]
    p('piezas', encaja(1.1), 8.02, -14); [p('piezas', camara_foto() * .8, 8.40 + .15 * i, -16 - i, -.2 + .2 * i) for i in range(3)]; p('aire', sopla(.55, 400, 2900, 1.3, .55), 9.05, -12, .4); p('piezas', encaja(1.3), 9.42, -14)
    p('piezas', filo(.6, .7), 9.62, -21, 0, .3); p('piezas', encaja(1.6), 9.97, -12); p('piezas', rayo(.32), 10.05, -19); p('piezas', plink(1174.66), 10.14, -21, -.2, .3); p('piezas', plink(1760.), 10.24, -21, .2, .3); p('aire', sopla(.55, 400, 3000, 1.3, .5), 10.80, -12, -.4); p('aire', sopla(1.0, 260, 2100, 1.4, .45), 11.12, -13); p('piezas', granizo(.55, ((0, .4), (.4, 1), (1, .1)), 24, (1.2, 2.6)), 11.16, -20)
    # 3 la memoria, en la uña
    p('aire', sopla(1.1, 240, 900, 1.6, .6), 11.15, -23); p('piezas', filo(.9, 1.), 11.76, -19, .1, .4); p('piezas', norm(modos([2600, 4100, 6900], [.012, .008, .005], [1, .7, .5], .06)), 13.365, -10); p('piezas', plink(1396.91, .5), 13.38, -17, 0, .4); p('golpes', Z.bum(.8, 52, 60), 13.37, -17); p('aire', sopla(.7, 400, 1700, 1.4), 14.10, -20); p('piezas', filo(.9, 1.), 14.52, -20, 0, .4)
    # 4 aplicaciones y fotos que entran
    p('aire', sopla(3.9, 330, 1500, .9, .55), 15.42, -17)
    for i, t in enumerate(np.r_[np.sort(rng.uniform(15.98, 18.55, 40))]): p('piezas', gota(NOTAS[int(rng.integers(3, 12))] * .75), t, -23, rng.uniform(-.8, .8))
    for t in (17.44, 18.08): p('piezas', camara_foto(), t - .02, -10)
    for t in np.sort(rng.uniform(17.3, 19.25, 16)): p('piezas', papel(.12), t, -25, rng.uniform(-.7, .7))
    # 5 se levanta la tapa; las láminas
    p('golpes', Z.subida(.62, 420), 19.93, -15); p('piezas', encaja(.8), 20.515, -7); p('piezas', metal(.9, 2.2), 20.55, -19, 0, .3); p('golpes', Z.bum(.9, 48, 70), 20.55, -12); p('aire', sopla(.75, 400, 2900, 1.3, .4), 20.90, -13, .4)
    for i in range(8): t = 21.42 + .205 * i; p('piezas', papel(.36), t - .02, -13 + .2 * i, (-.35, .35)[i % 2]); p('aire', sopla(.34, 700 + 60 * i, 2600 + 160 * i, 1.3, .4), t, -21, (-.35, .35)[i % 2]); p('piezas', plink(NOTAS[i + 1] * 2, .12), t + .02, -25, (-.35, .35)[i % 2])
    p('piezas', filo(1.1, .8), 24.38, -20, 0, .4); p('golpes', Z.subida(.78, 330), 24.28, -12); p('aire', sopla(.9, 300, 3400, 1.5, .85), 24.25, -12)
    # 6 los vasitos
    p('golpes', enciende(.8, 49.), 25.30, -12); p('golpes', Z.bum(1.5, 36, 70), 25.30, -10); p('piezas', granizo(.8, ((0, .3), (.3, 1), (1, .2)), 40, (2.4, 4.6)), 25.34, -24); p('aire', sopla(1.35, 220, 1500, 1.4, .72), 26.05, -19)
    p('aire', sopla(.75, 900, 4200, 1.2, .45), 27.55, -20); p('piezas', llena(.62), 27.74, -11, -.15, .15); p('piezas', plink(1396.91, .4), 28.36, -19, -.2, .4); p('piezas', modos([880, 1460, 2210], [.09, .06, .04], [1, .6, .4], .3), 28.44, -17, .25, .2); p('aire', sopla(.5, 260, 700, 1.5), 28.60, -22, .3); p('piezas', encaja(.72), 29.38, -9, .2, .15)
    p('piezas', plink(1760., .45), 29.58, -14, -.2, .35); p('golpes', Z.bum(.7, 62, 50), 29.58, -17); p('piezas', plink(587.33, .45), 30.29, -13, .2, .35); p('golpes', Z.bum(.8, 44, 50), 30.29, -15); p('aire', sopla(1.15, 260, 3100, 1.3, .8), 30.42, -10); p('piezas', granizo(1.0, ((0, .1), (.8, 1), (1, .3)), 70, (2.2, 5.0)), 30.55, -24)
    # 7 la balanza
    p('piezas', filo(.8, .7), 31.76, -23, 0, .3); p('piezas', neon(), 31.88, -20, 0, .15); p('ambiente', cadena(.8, 9), 32.0, -27, .4, .3); p('ambiente', cadena(.9, 8), 32.9, -28, -.4, .3); p('piezas', encaja(1.0), 32.90, -14, .4); p('piezas', plink(1174.66, .3), 32.94, -18, .4, .3)
    p('piezas', neon(), 34.60, -14, 0, .15); p('golpes', Z.chirrido(.8, ((0, 40), (.3, 85), (.7, 150), (1, 60)), bajo=170., cae=.6, quejido=.15, semilla=9), 34.78, -13, 0, .2); p('golpes', Z.subida(.86, 260), 34.80, -14); p('aire', sopla(.7, 240, 1300, 1.8, .9), 35.06, -14, .4)
    t = 34.98
    while t < 35.62: p('piezas', clac(2.6, .04), t, -20, .4); t += .055
    p('golpes', Z.bum(2.4, 31, 96, .9), 35.795, -.5); p('golpes', metal(2.2, .62) * np.interp(q_(2.2), [0, .16, .34, .95, 1.3, 2.2], [1, 1, .38, .38, .6, .6]), 35.80, -5.5, .3, .30); p('golpes', metal(1.2, 1.5), 35.805, -13, .3, .3); p('ambiente', cadena(.9, 26), 35.83, -17, .1, .25); p('piezas', granizo(.8, ((0, 1), (.4, .6), (1, .15)), 40, (.8, 2.6)), 35.86, -16)
    t = 35.84
    while t < 36.2: p('piezas', clac(2.6, .04), t, -19, .4); t += .045
    p('piezas', encaja(1.2), 36.20, -11, .4); p('piezas', plink(1396.91, .5), 36.24, -15, .4, .3); p('ambiente', cadena(1.2, 12), 36.4, -24, -.2, .3)
    p('ambiente', zumba(.9, 74), 37.36, -13); p('piezas', rayo(.3), 37.40, -22); p('golpes', Z.subida(.75, 300), 37.50, -13); p('aire', sopla(.72, 260, 3600, 1.5, .85), 37.55, -9); p('golpes', Z.bum(1.0, 40, 90), 38.22, -11)
    # 8 los 6.000 móviles y el armario
    p('piezas', granizo(1.25, ((0, .25), (.35, 1), (.8, .9), (1, .1)), 95, (.9, 2.4)), 38.42, -11); p('aire', enjambre(2.55), 38.55, -10.5)
    for k in range(18): t = 39.20 + .098 * k; p('piezas', encaja(.62 + .022 * k), t - .045, -10.5 + .12 * k, (-.18, .18)[k % 2], .10); p('golpes', Z.bum(.35, 62, 60), t, -19)
    p('golpes', encaja(.42), 40.975, -8, .5, .2); p('golpes', encaja(.42), 41.095, -8, -.5, .2); p('golpes', Z.bum(1.6, 36, 90), 41.295, -5); p('golpes', metal(1.4, .8), 41.30, -14, 0, .3); p('ambiente', zumba(7.8, 60), 41.3, -23); p('aire', sopla(.5, 300, 1500), 40.88, -17)
    for r in range(18): p('piezas', plink(NOTAS[r % 6 + 1 if r < 6 else (r - 6) % 6 + 4] * (1 if r < 12 else 2), .10), 41.50 + .052 * r, -22, (-.2, .2)[r % 2]); p('piezas', clac(2.2 + .06 * r, .04), 41.50 + .052 * r, -25)
    p('aire', sopla(1.2, 240, 1100, 1.4), 42.4, -19); p('piezas', granizo(1.15, ((0, .5), (.6, 1), (1, .1)), 80, (2.4, 5.0)), 43.60, -22); p('golpes', Z.bum(1.3, 40, 70), 43.62, -12); p('aire', sopla(1.0, 500, 2700, 1.2, .5), 43.60, -21)
    for i in range(15): t = 45.98 + .036 * i + .02 * rng.uniform(-1, 1); p('golpes', Z.bum(.8, 34 + rng.uniform(0, 10), 80), t, -16, rng.uniform(-.6, .6)); p('golpes', encaja(.40), t - .04, -20, rng.uniform(-.8, .8), .2)
    p('aire', sopla(.9, 200, 1300, 1.2, .5), 45.55, -12); p('ambiente', zumba(3.2, 50), 46.1, -17)
    for i, t in enumerate((46.72, 47.30, 48.10)): p('golpes', neon(.6), t - .02, -19 + i, 0, .15); p('golpes', enciende(.7, (55., 58.3, 65.4)[i]), t, -16 + 1.5 * i); p('golpes', Z.bum(1.6, 38 - 3 * i, 85), t, -11 + 1.5 * i)
    p('golpes', apaga(.62), 49.08, -9); [p('golpes', encaja(.5), 49.10 + .11 * i, -16, (-.6, .6, -.3, .3)[i], .25) for i in range(4)]; p('golpes', Z.bum(1.0, 34, 60), 49.55, -13)
    # 9 el arreglo
    p('aire', sopla(.95, 260, 1500, 1.4, .55), 49.62, -17, -.3); p('piezas', filo(.8, .9), 50.42, -20, 0, .3); p('aire', sopla(1.0, 240, 1200, 1.4, .3), 51.14, -18, .3); p('piezas', encaja(.8), 51.38, -10, -.1); p('golpes', Z.bum(.7, 60, 60), 51.42, -15); p('aire', sopla(.6, 300, 1700), 51.5, -20, -.6)
    p('piezas', encaja(1.3), 52.08, -13); p('piezas', gota(300.), 52.36, -12); p('aire', sopla(.5, 400, 2800, 1.3, .45), 52.46, -13, .4); p('aire', sopla(.35, 600, 2400, 1.6, .9), 52.64, -16); p('piezas', encaja(.7), 52.925, -5.5, 0, .12); p('piezas', plink(1396.91, .4), 52.98, -19, 0, .35)
    p('aire', sopla(.45, 300, 1500, 1.5, .85), 53.12, -19); p('piezas', encaja(1.0), 53.515, -8, 0, .12); [p('piezas', plink(f, .45), 53.58 + .085 * i, -17, (-.2, .2, 0)[i], .35) for i, f in enumerate((1046.5, 1318.5, 2093.))]; p('piezas', gota(900.), 54.14, -18)
    p('piezas', papel(.3), 54.24, -16); p('aire', sopla(1.35, 500, 2700, 1.1, .35), 54.30, -14, .2); [p('piezas', papel(.12), 54.5 + .13 * i, -24 - i, .2 + .08 * i) for i in range(7)]; p('aire', sopla(1.0, 260, 1000, 1.4, .6), 55.0, -20); p('golpes', Z.subida(.85, 300), 55.42, -13); p('aire', sopla(.7, 300, 2600, 1.5, .9), 55.58, -14)


def voz():
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(R, '../assets/voz.mp3'), '-af', 'highpass=f=65', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).astype(float); o = np.zeros(N); C = [a for a, _ in PAUSAS] + [len(x) / SR]          # los trozos entre pausa y pausa, cada uno en su sitio del vídeo
    for a, b in zip(C, C[1:]):
        y = x[int(a * SR):int(b * SR)].copy(); m = min(len(y) // 2, 240); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); i = int(TN(a + 1e-4) * SR); y = y[:N - i] * db(np.interp(a, [24.9, 25.1, 27.9, 28.2, 30.8, 30.86, 33.0, 33.1, 40.7, 40.9, 43.0, 47, 47.2], [0, 2.4, 2.4, 0.5, 0.5, 2.4, 2.4, 0, 0, 2.0, 3.0, 3.0, 0])); o[i:i + len(y)] += y
    e = np.sqrt(np.maximum(fil(o ** 2, 7.), 0)); u = np.percentile(e[e > .01], 85); g = np.minimum(1, (u / np.maximum(e, 1e-4)) ** .35) * np.clip(1 + .22 * np.log2(np.maximum(u / np.maximum(e, u / 6), 1)), 1, 1.7); o = o * fil(g, 12.); o = np.tanh(o / u * .55) * u / .55; o = o / np.sqrt(np.mean(o[e > u * .35] ** 2)) * db(-15.6); return o + .10 * fil(o, 5000, 12000)


def guarda(f, x):
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
def abre(f): w = wave.open(f); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(float) / 32768


def main():
    V = voz(); efectos(); mu = abre(O + '/musica.wav')[:N]; h = np.clip(fil(np.clip(np.sqrt(np.maximum(fil(V ** 2, 9.), 0)) / db(-20), 0, 1), 5.), 0, 1)[:, None]; d = lambda q: db(-q * h); mu = mu - .52 * h * np.stack([fil(mu[:, k], 650, 3600, 1) for k in (0, 1)], 1)          # con voz, la música se aparta justo en la zona de la voz
    fx = lambda k: E[k] - .35 * h * np.stack([fil(E[k][:, j], 700, 3600, 1) for j in (0, 1)], 1)
    P = dict(voz=lados(V, 0), musica=mu * db(MUS + np.interp(T, ARCO[0], ARCO[1]))[:, None] * d(8.0), piezas=fx('piezas') * d(4.5), aire=fx('aire') * d(5.0), golpes=fx('golpes') * d(3.0), ambiente=fx('ambiente') * d(4))
    for k, x in P.items(): guarda(f'{O}/pistas/{k}.wav', x)
    m = sum(P.values()); pk = np.abs(m).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in range(-240, 241, 48)]); red = np.minimum(1, .84 / np.maximum(e, 1e-6)); red = np.minimum(red, fil(red, 30.)).clip(.1, 1); m = m * red[:, None]; br = f'{O}/pistas/bruto.wav'; guarda(br, m)
    mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); fi = f'{O}/sonido.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.80:attack=2:release=60:level=false', '-ar', '48000', fi]); print('final', ' '.join(mide(fi).split())[:230])
    q = lambda x, a, b: round(float(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1); print('s · voz · música · efectos'); [print(a, q(P['voz'], a, a + 2), q(P['musica'], a, a + 2), q(sum(P[k] for k in E), a, a + 2), end=' | ') for a in range(0, 56, 2)]; print()
MUS = 1.0; ARCO = ([0, 4, 5, 25, 25.4, 28.8, 30.4, 31.4, 31.7, 32.4, 35.8, 35.95, 36.15, 36.8, 37.2, 38.4, 41, 43.5, 45.9, 46.4, 47.6, 49, 50, 56.4], [0, 0, -.5, -.5, -3, -2.5, -1, -1, -3, 0, 0, 0, -8, -8, -1, -1.5, -2, -3, -2.5, -3.5, -6, -6, 0, 0])          # la música entra a su nivel; en el armario baja un pelo para que no tape


if __name__ == '__main__': main()
