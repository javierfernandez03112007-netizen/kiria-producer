"""Sonidos que dan gusto (Javi, 29-12: «que los movimientos sean con sonidos satisfactorios»): cada pieza suena a su material, seca, cerca y en su sitio.
Un golpe que gusta = contacto cortísimo + cuerpo del material (muchas resonancias que se apagan solas) + un «toc» grave de la mesa + una nota de verdad muy bajita (kalimba, marimba…: banco MuseScore General, licencia MIT).
    from engine.satisfactorio import toca, iman, pop, desliza, nota, situa, cuarto, ESCALA
    /opt/vis/bin/python engine/satisfactorio.py carpeta     → un .wav de cada uno, para escucharlos sueltos
Reglas: nada de ecos largos ni zumbidos de fondo; notas de una sola escala (pentatónica: ninguna choca); al desmontar sube, al montar acaba en la nota de casa; el sonido empieza EN el contacto (el fotograma del golpe), nunca después."""
import math, os, struct, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
SR = 48000; rng = np.random.default_rng(29); BANCO = '/usr/share/sounds/sf3/MuseScore_General.sf3'
def q_(d): return np.arange(int(d * SR)) / SR
def fil(x, a, b=None, o=2): return sosfilt(butter(o, a / (SR / 2), 'low', output='sos'), x, axis=0) if b is None else sosfilt(butter(o, [a / (SR / 2), min(.999, b / (SR / 2))], 'band', output='sos'), x, axis=0)
def alto(x, a, o=2): return sosfilt(butter(o, a / (SR / 2), 'high', output='sos'), x, axis=0)
def norm(x, p=1.): return x / (np.abs(x).max() + 1e-9) * p
def db(g): return 10 ** (np.asarray(g) / 20)
def ruido(d): return rng.standard_normal(int(d * SR))
def suma(*L):
    """Junta capas [(sonido, retraso en s, dB)…] en una sola."""
    n = max(int(t * SR) + len(x) for x, t, _ in L); o = np.zeros(n)
    for x, t, g in L: i = int(t * SR); o[i:i + len(x)] += x * db(g)
    return o


# ---------- materiales: (primera resonancia Hz, proporciones, cuánto tarda en apagarse la primera s, cuánto se apagan antes las agudas, dureza del contacto ms, cuerpo grave Hz, cuánto cuerpo) ----------
PLACA = (1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.600, 4.06, 4.60, 5.13); BARRA = (1, 2.756, 5.404, 8.933); CASCO = (1, 1.37, 1.83, 2.21, 2.74, 3.18, 3.92, 4.51, 5.4, 6.3)
MAT = dict(plastico=(1080, CASCO, .015, .75, .22, 165, 1.), silicona=(210, (1, 1.7, 2.5, 3.4), .016, .9, 3.2, 96, 1.2), metal=(1850, PLACA, .11, .8, .10, 190, .5), fino=(3100, PLACA, .16, .9, .06, 0, 0), cobre=(1280, PLACA, .060, .8, .16, 170, .5), acero=(3900, (1, 1.43, 1.98, 2.61, 3.3), .050, .7, .05, 0, 0),
           lata=(640, CASCO, .036, .7, .26, 112, 1.3), circuito=(1450, CASCO, .011, .7, .16, 150, .55), membrana=(320, (1, 1.594, 2.136, 2.653, 3.156), .050, .8, .9, 130, .5), cristal=(2300, BARRA + (12.2,), .085, .9, .08, 160, .4), goma=(150, (1, 1.6, 2.3), .022, .9, 4., 88, 1.), madera=(620, (1, 2.4, 4.1, 6.3), .022, .8, .5, 140, .8))
# un chasquido grabado de verdad debajo de cada material (percusión del banco: nota, velocidad, dB): es lo que lo hace creíble; medido con CLAP, «satisfying ASMR click» pasa de 0,28 a 0,46
REAL = dict(plastico=(37, 1.9, 1.), circuito=(33, 1.25, 0.), lata=(37, 1.05, -2.), cobre=(85, 1.1, -5.), metal=(85, 1.5, -8.), membrana=(76, .8, -9.), madera=(76, 1.1, -2.), cristal=(33, 1.7, -8.), acero=(33, 1.9, -9.), fino=(33, 2., -12.))
_R = {}
def real(k, v):
    """Muestra de percusión a otra velocidad (más aguda y corta si v > 1)."""
    v = round(v, 2)
    if (k, v) not in _R: x = nota('perc', k, 100, .4); n = int(len(x) / v); _R[k, v] = norm(np.interp(np.arange(n) * v, np.arange(len(x)), x))
    return _R[k, v]
def toca(m, f=1., fuerza=1., seco=1.):
    """Un golpe de ese material. f = más pequeño (agudo) o más grande (grave); fuerza sube el brillo, no solo el volumen."""
    f0, R, tau, cae, duro, gr, cu = MAT[m]; f0 = f0 * f; d = max(.09, tau * 7 / seco); t = q_(d); x = np.zeros(len(t))
    for i, r in enumerate(R):
        fi = f0 * r * rng.uniform(.992, 1.008)
        if fi < 15000: x += rng.uniform(.55, 1.) * r ** (-.55 + .25 * (fuerza - 1)) * np.sin(2 * np.pi * fi * t + rng.uniform(-.4, .4)) * np.exp(-t / (tau * r ** -cae / seco))
    c = max(3, int(duro * 1e-3 * SR)); k = np.hanning(c + 2)[1:-1]; x = np.convolve(x, k / k.sum())[:len(t)]; b = ruido(d) * np.exp(-t / (.0009 + duro * .0012)); b = fil(b, min(9000, 2600 / duro ** .55), min(16000, 9000 / duro ** .35)); x = norm(x) + .42 * norm(b)
    if m in REAL: k_, v_, g_ = REAL[m]; r_ = real(k_, v_ * f ** .8)[:len(x)]; x[:len(r_)] += r_ * db(g_)
    if gr: x = x + cu * .50 * np.sin(2 * np.pi * (gr * f ** .3 * t + 1.6 * (1 - np.exp(-t / .006)))) * np.exp(-t / .030)
    return norm(x * np.minimum(1, t / .00025))
def asienta(m, f=1., botes=0, fuerza=1.):
    """Cae en la mesa: un golpe firme y, si es ligera, uno o dos rebotes diminutos."""
    return norm(suma((toca(m, f, fuerza), 0, 0), *[(toca(m, f * (1.05 + .05 * i), .7), .052 * (1 - .42 ** (i + 1)) / .58, -9 - 7 * i) for i in range(botes)]))
def iman(m, f=1., grave=1.):
    """Encajar con imán: roce de nada, un «tk» de aviso y el golpe que lo cierra (8 ms después). El golpe cae en 0,012 s."""
    a = toca(m, 1.55 * f, 1.2); b = toca(m, .92 * f, 1.1); t = q_(.13); g = np.sin(2 * np.pi * (118 * f ** .4 * t + 2.1 * (1 - np.exp(-t / .010)))) * np.exp(-t / .034); return norm(suma((a, 0, -7), (b, .008, 0), (norm(g), .008, -5 + 20 * math.log10(max(.05, grave)))))
def pop(f=1., aire_=.5):
    """Silicona que se despega: se estira (chupa) y salta con un tono que sube."""
    d = .11; t = q_(d); fr = 330 * f * (1 + 1.9 * (1 - np.exp(-t / .016))); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .021) * np.minimum(1, t / .0012); x += .5 * np.sin(2 * np.pi * np.cumsum(fr * 2.02) / SR) * np.exp(-t / .011); s = fil(ruido(.055), 260 * f, 1500 * f) * np.linspace(0, 1, int(.055 * SR)) ** 2.4
    return norm(suma((norm(s), 0, -13 + 6 * aire_), (norm(x + .25 * fil(ruido(d), 1800, 7000) * np.exp(-t / .0022)), .055, 0)))                # el salto cae en 0,055 s
def desliza(d=.16, f=1., sube=1.5):
    """Dos piezas ajustadas que se separan (sube > 1) o entran (sube < 1): roce fino que cambia de tono."""
    n = int(d * SR); u = np.linspace(0, 1, n); g = np.abs(fil(ruido(d), 240)); C = np.geomspace(900 * f, 6500 * f, 5); fr = 1700 * f * sube ** (2 * u - 1); x = sum(fil(ruido(d), c * .72, c * 1.4) * np.exp(-(np.log2(fr / c) / .75) ** 2) for c in C); return norm(x * (.35 + g / (g.max() + 1e-9)) * np.sin(np.pi * u ** (.6 if sube < 1 else 1.4)) ** .8)
def aire(d=.4, a=350., b=1900., x0=.6, k=1.6):
    """Algo que pasa suave: nada de siseo, casi todo por debajo de 3 kHz."""
    u = np.linspace(0, 1, int(d * SR)); e = np.where(u < x0, u / x0, (1 - u) / (1 - x0)) ** k; f = np.interp(u, [0, x0, 1], [a, b, a * 1.3]); C = np.geomspace(min(a, b), max(a, b), 6); return norm(sum(fil(ruido(d), c * .72, c * 1.38) * np.exp(-(np.log2(f / c) / .5) ** 2) for c in C) * e)
def gota(f=900., k=1.): t = q_(.12); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + .75 * np.minimum(1, t / .045))) / SR) * np.exp(-t / .024) * np.minimum(1, t / .0015) + .10 * k * fil(ruido(.12), 3000, 9000) * np.exp(-t / .0016))
def rueda(f=1.): return norm(suma((toca('circuito', 1.5 * f), 0, -4), (toca('plastico', 1.25 * f), .011, 0)))                                   # un número que salta en un contador mecánico
def toc(f=120., tau=.045): t = q_(tau * 7); return norm(np.sin(2 * np.pi * (f * t + 2.4 * (1 - np.exp(-t / .012)))) * np.exp(-t / tau) * np.minimum(1, t / .002) + .3 * np.sin(2 * np.pi * 2.03 * f * t) * np.exp(-t / (tau * .5)))


# ---------- notas de verdad ----------
def _var(n):
    b = [n & 127]
    while n > 127: n >>= 7; b.insert(0, n & 127 | 128)
    return bytes(b)
KALIMBA, MARIMBA, CELESTA, CAMPANITAS, CAJA_MUSICA, VIBRAFONO, ARPA, PIZZICATO = 108, 12, 8, 9, 10, 11, 46, 45; _N = {}; GUARDADO = os.path.expanduser('~/.cache/satisfactorio')
def _banco(prog, LARGO=2.6, A=28, B=108):
    """Todas las notas de un instrumento de una vez (arrancar el sintetizador para cada una es lo lento) y guardadas en el disco."""
    r = f'{GUARDADO}/{prog}.npy'
    if not os.path.exists(r):
        os.makedirs(GUARDADO, exist_ok=True); c = 9 if prog == 'perc' else 0; ev = b'' if c else b'\0' + bytes([0xC0, prog]); s_ = int((LARGO - .3) * 960); q = 0
        for n in range(A, B): ev += _var(q) + bytes([0x90 | c, n, 100]) + _var(s_) + bytes([0x80 | c, n, 0]); q = int(LARGO * 960) - s_
        ev += _var(960) + b'\xff\x2f\0'; f = tempfile.mktemp(suffix='.mid'); open(f, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(ev)) + ev)
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '1', '-r', str(SR), '-F', f + '.wav', BANCO, f], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); w = wave.open(f + '.wav'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32).mean(1) / 32768; os.remove(f); os.remove(f + '.wav')
        L = int(LARGO * SR); x = np.r_[x, np.zeros(max(0, L * (B - A) - len(x)), np.float32)]; np.save(r, x[:L * (B - A)].reshape(B - A, L))
    return np.load(r, mmap_mode='r'), A
def nota(prog, n, vel=80, d=1.6):
    """Nota n (60 = do central) del instrumento prog; prog = 'perc' para percusión (75 claves, 76/77 cajas chinas, 81 triángulo…). vel solo cambia la fuerza."""
    if (prog, n) not in _N:
        M, A = _banco(prog); x = norm(np.array(M[n - A], float)); i = int(np.argmax(np.abs(x) > .02)); _N[prog, n] = x[max(0, i - 40):]
    x = _N[prog, n][:int(d * SR)].copy(); m = int(.05 * SR); x[-m:] *= np.linspace(1, 0, m); return x * (vel / 80) ** 1.3
ESCALA = [53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93, 96]                                                             # fa mayor pentatónica: fa sol la do re
def con_nota(x, prog, n, g=-12., vel=80, d=1.1): return suma((x, 0, 0), (nota(prog, n, vel, d), 0, g))


# ---------- sitio ----------
def situa(x, p=0., cerca=1.):
    """Mono → estéreo como lo oye una cabeza: el oído de lejos lo recibe hasta 0,6 ms más tarde y más sordo. p de −1 a 1."""
    p = max(-1., min(1., p)); r = int(abs(p) * .00060 * SR); l = np.r_[np.zeros(r), x]; s = fil(l, 5200 - 3000 * abs(p)); k = min(1., abs(p) * 1.15); lejos = (l * (1 - k) + s * k) * db(-6.5 * abs(p)); y = np.r_[x, np.zeros(r)] * db(1.2 * abs(p)); return np.stack([lejos, y] if p > 0 else [y, lejos], 1) * .85 * cerca
_ir = {}
def eco(cola=.22):
    """Respuesta de la mesa y las paredes cerca: primeras reflexiones y una cola de dos décimas."""
    if cola not in _ir:
        n = int(cola * 2 * SR); t = np.arange(n) / SR; h = np.stack([alto(fil(rng.standard_normal(n), 5200), 260) * np.exp(-t / (cola / 3)) * np.minimum(1, t / .009) for _ in (0, 1)], 1); h /= np.sqrt((h ** 2).sum(0))
        for a, g, c in ((.0031, .5, 0), (.0043, .45, 1), (.0079, .32, 1), (.0098, .30, 0), (.0147, .2, 0), (.0171, .18, 1)): h[int(a * SR), c] += g
        _ir[cola] = h
    return _ir[cola]
def cuarto(x, mez=.12, cola=.22):
    """Da realidad sin que se note el eco. Con muchos sonidos, mejor sumarlos todos y pasar la suma una vez."""
    h = eco(cola); o = np.zeros((len(x) + len(h), 2)); o[:len(x)] = x; w = np.stack([fftconvolve(x[:, c], h[:, c]) for c in (0, 1)], 1); o[:len(w)] += w * mez; return o


def guarda(f, x):
    x = np.stack([x, x], 1) if x.ndim == 1 else x
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    D = sys.argv[1]; os.makedirs(D, exist_ok=True); L = {f'golpe_{m}': asienta(m, 1., 1) for m in MAT} | {f'iman_{m}': iman(m) for m in ('plastico', 'metal', 'lata', 'circuito')} | dict(pop=pop(), desliza=desliza(), aire=aire(), gota=gota(), rueda=rueda(), toc=toc(), kalimba=nota(KALIMBA, 72), marimba=nota(MARIMBA, 60))
    for k, x in L.items(): guarda(f'{D}/{k}.wav', cuarto(situa(np.r_[np.zeros(4800), x * .7, np.zeros(9600)])))
    o = np.zeros((int(len(L) * .55 * SR) + SR, 2))
    for i, x in enumerate(L.values()): y = cuarto(situa(x * .6, (-.6, 0, .6)[i % 3])); a = int((.1 + .55 * i) * SR); y = y[:len(o) - a]; o[a:a + len(y)] += y
    guarda(D + '/todos.wav', o); print(len(L), 'sonidos en', D)
