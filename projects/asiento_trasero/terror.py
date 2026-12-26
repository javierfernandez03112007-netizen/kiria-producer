"""«Asiento trasero» · los sonidos típicos del miedo (Javi, 26-12: «pon sonidos de terror de vez en cuando, algo que dé intriga, sonidos típicos»), hechos aquí, sin muestras de fuera:
puerta que chirría, viento que aúlla, trueno lejano, susurros, caja de música que se queda sin cuerda, golpe de violines, golpe grave, nota de piano, subida al revés, uñas en el cristal, tic-tac y un tarareo.
Todos salen con un pico cercano a 1; el sitio y el volumen los pone cada capítulo (sonido2.py, sonido_terror1.py).
    /opt/vis/bin/python terror.py carpeta     → un .wav de cada uno, para escucharlos sueltos"""
import math, os, sys, wave
import numpy as np
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft
SR = 48000; rng = np.random.default_rng(666)
def q_(d): return np.arange(int(d * SR)) / SR
def fil(x, a, b=None, o=2): return sosfilt(butter(o, a / (SR / 2), 'low', output='sos'), x) if b is None else sosfilt(butter(o, [a / (SR / 2), min(.999, b / (SR / 2))], 'band', output='sos'), x)
def alto(x, a, o=2): return sosfilt(butter(o, a / (SR / 2), 'high', output='sos'), x)
def norm(x, p=1.): return x / (np.abs(x).max() + 1e-9) * p
def curva(d, pts): t = q_(d); return np.interp(t / d, [p[0] for p in pts], [p[1] for p in pts])
def lento(n, f, s=1.): x = fil(rng.standard_normal(n + SR), f)[SR:]; return x / (x.std() + 1e-9) * s
def lados(x, p): a = (p + 1) * math.pi / 4; return np.stack([x * math.cos(a), x * math.sin(a)], 1) * 1.2
_ir = {}
def sala(x, cola=2.4, mez=.6, pre=.018, sorda=3200., grave=140.):
    """Eco largo y oscuro: el sonido queda lejos y no se sabe de dónde viene. Devuelve estéreo con la cola incluida."""
    k = (cola, pre, sorda, grave)
    if k not in _ir: n = int(cola * SR); t = np.arange(n) / SR; r = np.stack([alto(fil(rng.standard_normal(n), sorda), grave) * np.exp(-t / (cola / 5.5)) * np.minimum(1, t / .012) for _ in (0, 1)], 1); r /= np.sqrt((r ** 2).sum(0)); _ir[k] = np.concatenate([np.zeros((int(pre * SR), 2)), r])
    ir = _ir[k]; x = lados(x, 0) if x.ndim == 1 else x; y = np.zeros((len(x) + len(ir), 2)); y[:len(x)] = x * (1 - mez * .55); w = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1); y[:len(w)] += w * mez; return y
def talla(E, d):
    """Ruido con la forma de voz (o de viento) que se le pida: E(t, f) = cuánto suena cada frecuencia en cada instante."""
    n = int(d * SR); f, t, X = stft(rng.standard_normal(n + 4096), SR, nperseg=1024, noverlap=768); y = istft(X * E(t, f), SR, nperseg=1024, noverlap=768)[1][:n]; return y
def campana(f, c, a): return np.exp(-.5 * ((f[:, None] - np.asarray(c)[None]) / np.asarray(a)[None]) ** 2)


def chirrido(d=1.9, cur=((0, 11), (.10, 22), (.28, 58), (.42, 40), (.62, 92), (.78, 66), (.92, 24), (1, 9)), modos=30, bajo=240., cae=.45, tau=.020, quejido=.25, tiro=.16, semilla=4):
    """Bisagra sin aceite: la madera y el hierro se pegan y se sueltan (un tirón cada vez), y la hoja entera resuena con cada tirón; a ratos los tirones se juntan y se vuelven un quejido."""
    r = np.random.default_rng(semilla); t = q_(d); n = len(t); f0 = curva(d, cur) * np.clip(1 + tiro * lento(n, 22), .35, 1.8); ph = np.cumsum(f0) / SR; k = np.nonzero(np.diff(np.floor(ph)) > 0)[0]; x = np.zeros(n); x[k] = r.uniform(.35, 1., len(k)) * (60 / np.clip(f0[k], 14, None)) ** .35
    fm = np.geomspace(bajo, 5600, modos) * r.uniform(.92, 1.08, modos); g = r.uniform(.35, 1., modos) * (fm / bajo) ** -cae; q = q_(.16); irs = [sum(g_ * np.sin(2 * np.pi * f * s * q + i) * np.exp(-q / (tau * (f / bajo) ** -.5)) for i, (f, g_) in enumerate(zip(fm, g))) for s in (1., 1.12)]
    y = [fftconvolve(x, ir)[:n] for ir in irs]; u = np.clip(t / d * 1.2 - .1, 0, 1); y = y[0] * (1 - u) + y[1] * u; f1 = curva(d, ((0, 520), (.28, 760), (.42, 640), (.62, 980), (.80, 820), (1, 560))) * (1 + .02 * lento(n, 30)); p1 = 2 * np.pi * np.cumsum(f1) / SR; z = sum(np.sin(h * p1) / h ** .8 for h in range(1, 7)) * np.clip((f0 - 34) / 50, 0, 1) * (.5 + .5 * np.clip(lento(n, 16), -1, 1.5)); y = y / y.std() + z / z.std() * quejido * np.clip((f0 - 34) / 50, 0, 1)
    return norm(y * curva(d, ((0, 0), (.02, 1), (.94, .8), (1, 0))))


def violines(d=1.15, base=1244.5, cae=-2.5, tiembla=0.):
    """El golpe de arcos: un racimo de notas pegadas, agrio, que resbala hacia abajo."""
    t = q_(d); o = np.zeros((len(t), 2)); g_ = 2 ** (cae / 12 * np.clip((t - .10) / d, 0, 1) ** 1.4)
    for r, g in ((1., 1.), (1.0595, .95), (.9439, .8), (1.4983, .55), (1.587, .5), (.5, .55), (.5297, .5), (2.12, .22)):
        for _ in range(3): f = base * r * 2 ** (rng.normal(0, 9) / 1200) * g_ * (1 + .004 * np.sin(2 * np.pi * rng.uniform(5.5, 7.) * t + rng.uniform(0, 6))); ph = 2 * np.pi * np.cumsum(f) / SR + rng.uniform(0, 6); x = sum(np.sin(h * ph) / h ** .95 for h in range(1, 8) if base * r * h < 11000); o += lados(x * g, rng.uniform(-.8, .8))
    arco = fil(rng.standard_normal(len(t)), 2200, 7500) * (np.exp(-t / .035) * 6 + .35); e = np.minimum(1, t / .006) * np.exp(-t / (d * .42)) * np.clip((d - t) / .06, 0, 1) * (1 + tiembla * np.sin(2 * np.pi * 13 * t)); return norm(np.stack([alto(o[:, c], 380) for c in (0, 1)], 1) * e[:, None] + lados(arco * e, 0) * .9)


def bum(d=2.2, f0=36., f1=78., duro=.5):
    """Golpe grave de cine, con cuerpo en los medios para que también se note en un móvil."""
    t = q_(d); x = np.sin(2 * np.pi * (f0 * t + f1 * .06 * (1 - np.exp(-t / .06)))) * np.exp(-t / .55) * np.minimum(1, t / .003) + .55 * np.sin(2 * np.pi * (2.02 * f0 * t + f1 * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / .32) + .42 * np.sin(2 * np.pi * (4.1 * f0 * t + 60 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .16); x += fil(rng.standard_normal(len(t)), 90, 420) * np.exp(-t / .11) * duro * 2.2 + fil(rng.standard_normal(len(t)), 700, 3800) * np.exp(-t / .012) * duro * .5; return norm(np.tanh(x * 1.3))


def piano(f=55., d=5.):
    """Una tecla de abajo del todo, sola."""
    t = q_(d); o = np.zeros((len(t), 2))
    for k in range(1, 34):
        fk = k * f * math.sqrt(1 + .00042 * k * k)
        if fk > 5200: break
        a = abs(math.sin(math.pi * k / 7.7)) / k ** .82; tau = 2.6 / (1 + .24 * k)
        for de, p in ((-1.1, -.35), (.2, .1), (1.4, .4)): o += lados(np.sin(2 * np.pi * fk * 2 ** (de / 1200) * t + rng.uniform(0, 6)) * np.exp(-t / tau) * a, p)
    m = fil(rng.standard_normal(len(t)), 120, 900) * np.exp(-t / .018) * 1.6; return norm((o + lados(m, 0)) * np.minimum(1, t / .002)[:, None] * np.clip((d - t) / .4, 0, 1)[:, None])


def hz(n): s = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11); return 440 * 2 ** ((s[n[0]] + ('#' in n) + 12 * (int(n[-1]) + 1) - 69) / 12)
VALS = 'E5 A5 C6 B5 A5 E5 F5 A5 D6 C6 B5 G#5 A5 C6 E6 D6 C6 A5 B5 G#5 E5'.split()          # el vals que sonaba en la radio del capítulo 1 (mío): ahora ya es suyo
def caja(notas=None, paso=.36, frena=1.12, desafina=-32., d=1.5):
    """Caja de música: se va quedando sin cuerda. frena = cuánto tarda más cada nota que la anterior."""
    notas = notas or VALS[:6]; t0 = 0.; ini = []
    for n in notas: ini.append((n, t0)); t0 += paso; paso *= frena
    N = int((t0 + d) * SR); T = np.arange(N) / SR; o = np.zeros(N); w = 1 + .0045 * np.sin(2 * np.pi * .7 * T) + .0016 * np.sin(2 * np.pi * 6.3 * T)
    for n, a in ini:
        if n == '-': continue
        i = int(a * SR); m = min(N - i, int(d * SR)); q = np.arange(m) / SR; f = hz(n) * 2 ** ((desafina + rng.normal(0, 7)) / 1200) * w[i:i + m]; ph = 2 * np.pi * np.cumsum(f) / SR; o[i:i + m] += (np.sin(ph) * np.exp(-q / .52) + .30 * np.sin(2.003 * ph) * np.exp(-q / .30) + .24 * np.sin(3.01 * ph) * np.exp(-q / .16) + .20 * np.sin(5.42 * ph) * np.exp(-q / .06)) * np.minimum(1, q / .0012) * rng.uniform(.8, 1.); k = min(m, 900); o[i:i + k] += alto(rng.standard_normal(k), 3000) * np.exp(-np.arange(k) / 90) * .10
    return norm(o)


VOC = dict(a=(760, 1350, 2650), e=(500, 1900, 2600), i=(330, 2350, 3050), o=(500, 950, 2500), u=(360, 780, 2400))
def susurro(d=1.6, prisa=5.6, semilla=1):
    """Alguien que habla muy bajo y no se entiende: sílabas de aire con la forma de las vocales y sus eses."""
    r = np.random.default_rng(semilla); n = int(d * prisa) + 2; ts = np.concatenate([[0], np.cumsum(r.uniform(.7, 1.35, n) / prisa)]); vo = [VOC['aeiou'[r.integers(5)]] for _ in ts]; fu = r.uniform(.45, 1., len(ts)) * (r.random(len(ts)) > .14); si = r.random(len(ts)) < .42
    def E(t, f):
        F = [np.interp(t, ts + .08, [v[j] for v in vo]) for j in range(3)]; u = np.searchsorted(ts, t, side='right') - 1; u = np.clip(u, 0, len(ts) - 2); x = (t - ts[u]) / (ts[u + 1] - ts[u]); a = np.sin(np.pi * np.clip((x - .22) / .78, 0, 1)) ** .8 * fu[u]; s = np.exp(-.5 * ((x - .12) / .10) ** 2) * si[u]; q = sum(campana(f, Fj, np.full(len(t), b)) * g for Fj, b, g in zip(F, (95, 150, 260), (.75, 1., .8))); return (q + .05 * (f[:, None] < 6000)) * a[None] + s[None] * (.55 * campana(f, np.full(len(t), 5600.), np.full(len(t), 1500.)))
    x = talla(E, d); return norm(x * np.minimum(1, q_(d) / .05) * np.clip((d - q_(d)) / .18, 0, 1))
def susurros(d=1.8, k=4, semilla=3):
    """Varias voces a la vez, cada una por un lado; alguna, al revés."""
    o = np.zeros((int(d * SR), 2)); r = np.random.default_rng(semilla)
    for j in range(k): x = susurro(d * r.uniform(.7, .98), r.uniform(4.8, 7.), semilla * 10 + j); x = x[::-1] if j % 3 == 2 else x; i = int(r.uniform(0, d * SR - len(x))); o[i:i + len(x)] += lados(x, (-.9, .85, .2, -.5, .6)[j % 5]) * r.uniform(.6, 1.)
    return norm(o)


def viento(d=4., f0=430., semilla=5, ancho=.12, silba=.35, fondo=.5):
    """Aúlla entre los árboles: ráfagas anchas que suben y bajan y, encima, un silbido que nunca se queda en la misma nota."""
    r = np.random.default_rng(semilla); m = max(6, int(d * 2.2)); k = np.linspace(0, d, m); suave = lambda v: np.convolve(np.pad(np.interp(np.linspace(0, d, 400), k, v), 30, 'edge'), np.hanning(61) / np.hanning(61).sum(), 'same')[30:-30]; fr = f0 * 2 ** suave(r.uniform(-.55, .75, m)); am = suave(r.uniform(.12, 1., m)); e4 = np.linspace(0, d, 400)
    def E(t, f): c = np.interp(t, e4, fr); a = np.interp(t, e4, am) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5; return (campana(f, c, c * ancho) + silba * campana(f, c * 1.98, c * ancho * .5) + fondo * campana(f, c * .6, c * .45) + .06 * (f[:, None] < 3200) / (1 + (f[:, None] / 900) ** 2)) * a[None]
    a, b = talla(E, d), talla(E, d); return norm(np.stack([a + .4 * b, b + .4 * a], 1))


def trueno(d=6., lejos=1500., alto_=4200., onda=.013, sordo=420., semilla=2, ramas=2, eco=.35):
    """Como suena de verdad: el rayo es una línea quebrada de kilómetros y cada trozo llega a su hora (340 m/s); los que quedan a la misma distancia dan los golpes y el resto rueda."""
    r = np.random.default_rng(semilla); n = int(d * SR); y = np.zeros(n + SR); t0 = None
    for b in range(1 + ramas):
        m = int(alto_ / 2.5 * (1. if b == 0 else r.uniform(.25, .5))); giro = np.cumsum(r.normal(0, .035, (m, 2)), 0); giro -= np.linspace(0, 1, m)[:, None] * giro[-1] * .6; v = np.stack([np.sin(giro[:, 0] + r.normal(0, .5, m)), np.sin(giro[:, 1] + r.normal(0, .5, m)), -np.ones(m) * (.9 if b == 0 else r.uniform(.1, .5))], 1); v /= np.linalg.norm(v, axis=1)[:, None]; p = np.cumsum(v * 2.5, 0) + [lejos, 0, alto_ * (1. if b == 0 else r.uniform(.4, .9))]
        R_ = np.linalg.norm(p, axis=1); w = (1 - (np.sum(v * p, 1) / R_) ** 2) ** 1.5 / R_ * r.uniform(.5, 1.5, m) * (1. if b == 0 else .6); t0 = R_.min() if t0 is None else t0; i = ((R_ - t0) / 343. * SR + .02 * SR).astype(int); k = (i >= 0) & (i < n); np.add.at(y, i[k], w[k])
    q = np.arange(int(onda * SR)) / (onda * SR); N_ = (1 - 2 * q); y = fftconvolve(y, N_)[:n]; y = fil(y, sordo, o=1); z = y.copy()
    for ta, g in ((.31, .8), (.74, .55), (1.27, .45), (1.9, .3)): i = int(ta * SR); z[i:] += fil(y, sordo * .6, o=1)[:n - i] * g * eco
    return norm(np.tanh(z / z.std() * .45) * np.clip((d - q_(d)) / 1.2, 0, 1))


def subida(d=1.4, tono=330.):
    """Un platillo al revés: aspira todo y se corta en seco justo antes del golpe."""
    t = q_(d); u = t / d; e = np.exp((u - 1) * 5.2); x = np.stack([fil(rng.standard_normal(len(t)), 900, 9000, 1) for _ in (0, 1)], 1) * e[:, None] * .9; f = tono * 2 ** (u ** 2 * 7 / 12); ph = 2 * np.pi * np.cumsum(f) / SR; c = sum(np.sin(ph * r + i) + .5 * np.sin(2 * ph * r + i) for i, r in enumerate((1., 1.0595, 1.498, 2.0))); x += lados(c * e ** .8 * .11, 0); return norm(x * np.clip((d - t) / .004, 0, 1)[:, None])


def unas(d=.9, semilla=7):
    """Uñas que resbalan por el cristal."""
    r = np.random.default_rng(semilla); t = q_(d); f = curva(d, ((0, 1750), (.25, 2300), (.55, 2050), (.8, 2750), (1, 2500))) * (1 + .012 * lento(len(t), 25)); o = np.zeros(len(t))
    for r_, g in ((1., 1.), (1.018, .8), (1.51, .4)): ph = 2 * np.pi * np.cumsum(f * r_) / SR; o += g * (np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph))
    am = .45 + .55 * np.abs(np.sin(np.pi * np.cumsum(curva(d, ((0, 55), (.5, 95), (1, 70))) * (1 + .3 * lento(len(t), 18))) / SR)) ** 1.5; e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6 * np.clip(.6 + .4 * lento(len(t), 7), .1, 1.4); return norm((o * am + fil(rng.standard_normal(len(t)), 2500, 8000) * .5) * e)


def tictac(n=8, per=.5, acel=1., agudo=1., cuerpo=.7, tau=1.):
    """Un reloj de pared en una casa vacía: tic… tac."""
    o = np.zeros(int((n * per + .5) * SR)); t0 = 0.
    for k in range(n):
        q = q_(.14); a = (1., .80)[k % 2] * agudo; x = sum(g * np.sin(2 * np.pi * f * a * q + i) * np.exp(-q / (s * tau)) for i, (f, s, g) in enumerate(((2350, .005, 1.), (3720, .004, .8), (5400, .0025, .6), (1240, .008, .5), (640, .013, cuerpo), (310, .020, cuerpo * .7)))) + alto(rng.standard_normal(len(q)), 2500) * np.exp(-q / .0009) * .9; x += .45 * np.roll(x, int(.021 * SR)) * (q > .021); i = int(t0 * SR)
        if i + len(x) < len(o): o[i:i + len(x)] += x * (1., .85)[k % 2]
        t0 += per; per *= acel
    return norm(o)


def tarareo(notas=None, paso=.62, frena=1.05, aire=.10, nasal=1., vib=.011):
    """Alguien canturrea con la boca cerrada, lejos: el vals de la radio."""
    notas = notas or ['E4', 'A4', 'C5', 'B4', 'A4', 'E4']; ini = []; t0 = .10
    for n in notas: ini.append((t0, hz(n))); t0 += paso; paso *= frena
    d = t0 + .5; t = q_(d); esc = np.zeros(len(t)); [esc.__setitem__(slice(int(a * SR), None), b) for a, b in ini]; esc[:int(ini[0][0] * SR)] = ini[0][1]; f = np.exp(fil(np.log(esc) - math.log(ini[0][1]), 5.)) * ini[0][1]; f = f * (1 + vib * np.sin(2 * np.pi * (5.1 + .3 * lento(len(t), 1.)) * t) * np.clip(lento(len(t), 1.2) * .4 + .7, 0, 1.4) + .004 * lento(len(t), 6) + .002 * lento(len(t), 40)); ph = 2 * np.pi * np.cumsum(f) / SR; o = np.zeros(len(t))
    for k in range(1, 16): fk = k * f; o += np.sin(k * ph + k * k * .4) * (1. / (1 + ((fk - 290) / 170) ** 2) + nasal * (.20 / (1 + ((fk - 1020) / 130) ** 2) + .10 / (1 + ((fk - 2350) / 220) ** 2) + .05 / (1 + ((fk - 3300) / 300) ** 2)))
    e = np.zeros(len(t))
    for j, (a, _) in enumerate(ini): b = ini[j + 1][0] if j + 1 < len(ini) else d - .1; e = np.maximum(e, np.interp(t, [a - .06, a + .13, b - .16, b + .06], [.30 if j else 0, 1, .80, .30 if j + 1 < len(ini) else 0]))
    e *= 1 + .06 * np.clip(lento(len(t), 5), -2, 2); return norm((o / o.std() + fil(rng.standard_normal(len(t)), 700, 5200, 1) * aire * (1 + .5 * np.sin(ph))) * e)


def guarda(n, x):
    x = lados(x, 0) if x.ndim == 1 else x
    with wave.open(n, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x * .8, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    d = sys.argv[1] if len(sys.argv) > 1 else 'out/terror'; os.makedirs(d, exist_ok=True)
    for n, f in dict(chirrido=chirrido, violines=lambda: sala(violines(), 1.8, .5), bum=lambda: sala(bum(), 2.4, .5, sorda=900, grave=40), piano=lambda: sala(piano(), 3., .5), caja=lambda: sala(caja(), 2.6, .6), susurros=lambda: sala(susurros(), 1.6, .4), viento=viento, trueno=trueno, subida=subida, unas=unas, tictac=lambda: sala(tictac(), 1.4, .3), tarareo=lambda: sala(tarareo(), 2.8, .7)).items(): x = f(); guarda(os.path.join(d, n + '.wav'), x); print(n, round(len(x) / SR, 2), 's')
