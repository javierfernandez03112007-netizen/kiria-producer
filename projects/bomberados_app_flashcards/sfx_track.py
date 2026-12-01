# Efectos de «DÍA 3/7 · Flashcards», versión 2 (escritorio de estudio normal). Lo ejecuta compose.py (sfx_any) con sus
# funciones: _load, _to, _put, _tramo, _onset, _pitch, _loop, at, Q, END, WORDS, sfx, np. Tiempos como en web/flashcards.js
# (FADES, DRAW_A/DRAW_B y revT de la libreta, phoneTimes del móvil, planos). Regla de Javi: cada sonido empieza cuando empieza
# en pantalla lo que lo produce y acaba cuando acaba; todo sutil (nada que choque).
import math


def sfx_track(path):
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = lambda n: _onset(_load(n))   # noqa: E731
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    rs = np.random.RandomState(7)

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def banda(n, lo, hi):                                            # ruido blanco filtrado (FFT) entre lo y hi Hz
        X = np.fft.rfft(rs.randn(n)); f = np.fft.rfftfreq(n, 1 / SR)
        X[(f < lo) | (f > hi)] = 0
        y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)

    def goma(dur):                                                   # una goma que borra: roce a golpes cortos
        n = int(dur * SR); t = np.arange(n) / SR
        am = 0.35 + 0.65 * np.abs(np.sin(2 * math.pi * 7.5 * t + rs.rand() * 3)) ** 1.5
        return mono(banda(n, 900, 5200) * am * np.minimum(1, np.minimum(t / 0.05, (dur - t) / 0.12)))

    def rotulador(dur, seed):                                        # un rotulador sobre papel: siseo con pequeños tirones
        n = int(dur * SR); t = np.arange(n) / SR; r2 = np.random.RandomState(seed)
        k = np.interp(t, np.linspace(0, dur, max(4, int(dur * 9))), 0.55 + 0.45 * r2.rand(max(4, int(dur * 9))))
        return mono(banda(n, 1800, 7500) * k * np.minimum(1, np.minimum(t / 0.03, (dur - t) / 0.08)))

    # ---- tiempos de la escena (iguales que en flashcards.js)
    FADES = [(c["cabeza"] - 0.05, 0.7), (c["esto"] - 0.75, 0.9), (c["manana"] + 0.55, 0.45), (c["manana"] + 0.85, 0.45), (c["manana"] + 1.15, 0.45)]
    DA = (c["curva"] + 0.15, c["truco"] - 0.15)
    DB = (c["repasas"] + 0.15, c["despacio"] + 0.9)
    FL, TAU, REV, RF, DMAX = 0.25, 0.62, [1, 3, 7], [(0.25, 0.62), (0.42, 1.6), (0.56, 3.6), (0.7, 9)], 7.5

    def r_rev(d):
        t0, k = 0, 0
        while k < 3 and d >= REV[k]:
            t0 = REV[k]; k += 1
        f, ta = RF[k]
        return f + (1 - f) * math.exp(-(d - t0) / ta)
    P = []
    for i in range(421):
        d = DMAX * i / 420; P.append((d, r_rev(d)))
        for r in REV:
            if d < r <= DMAX * (i + 1) / 420:
                P.append((r, r_rev(r - 1e-6))); P.append((r, 1.0))
    cum = [0.0]
    for i in range(1, len(P)):
        cum.append(cum[-1] + math.hypot((P[i][0] - P[i - 1][0]) / DMAX * 0.95, P[i][1] - P[i - 1][1]))
    revt = [DB[0] + cum[next(i for i, p in enumerate(P) if p[0] >= r - 1e-9) + 1] / cum[-1] * (DB[1] - DB[0]) for r in REV]
    tapMenu = c["flash1"] + 0.72; toList = tapMenu + 0.28
    tapShow = c["avisan"] + 0.55; flipT = tapShow + 0.06; nxt = c["tarjeta"] - 0.05; bars = c["aguante"] - 0.2
    toNew = c["crea"] - 0.12; typeQ = c["crea"] + 0.02; typeA = c["crea"] + 0.5; tapSave = c["importa"] - 0.22
    toImp = c["importa"] - 0.02; tapImp = c["importa"] + 0.3; impEnd = c["anki"] + 0.3
    toDecks = c["limite"] - 0.25; scroll = c["sitio"] - 0.25

    # ---- fondo: una habitación tranquila y el reloj de la pared mientras pasa el tiempo (hoy → mañana)
    put(_loop(_load("aire"), END + 0.5), 0.0, -44, END, 0.4, 0.8, track=amb)
    tic = L("tic")
    k = 0.15
    while k < c["flash1"] - 0.3:
        put(_pitch(tic, 0.72 if int(round(k)) % 2 else 0.8), k, -39, 0.07, 0.001, 0.03, track=amb)
        k += 1.0
    wh, w2, flip, toque = L("whoosh"), L("whoosh2"), L("flip"), L("toque")
    # la cámara pasa de una cosa a otra: un aire muy suave
    for t0 in (c["olvidar"] - 0.1, c["manana"] + 0.2, c["curva"] - 0.2, c["clave"] - 0.1, c["flash1"] - 0.15, c["verdad"] - 0.15, c["marca"] - 0.25):
        put(_pitch(wh, 1.15), t0, -35, 0.6, 0.05, 0.25)
    # ---- los apuntes: el folio y cada concepto que se borra
    put("papeles", 0.0, -31, 0.8, 0.01, 0.3)
    for t0, d in FADES:
        _put(out, _to(goma(d), -33), t0)
    # ---- el calendario: la hoja de HOY se pasa por encima
    put(_pitch(flip, 0.8), c["manana"] - 0.12, -25, 0.5, 0.003, 0.2)
    put(_pitch(L("papeles"), 1.2), c["manana"] - 0.1, -33, 0.45, 0.01, 0.2)
    put("fallo", c["mitad"] - 0.02, -31, 0.6, 0.005, 0.25)          # NI LA MITAD
    # ---- la libreta: el título y la curva del olvido a rotulador; SE PUEDE HACKEAR
    _put(out, _to(rotulador(0.65, 1), -32), c["curva"] - 0.05)
    _put(out, _to(rotulador(DA[1] - DA[0], 2), -31), DA[0])
    put(_pitch(L("nota"), 1.2), c["truco"] + 0.02, -29, 0.7)
    put(_pitch(L("fallo"), 1.15), c["estudiar"] + 0.3, -32, 0.45, 0.005, 0.2)   # ESTUDIAR MÁS (tachado)
    # ---- los repasos: la línea verde; en cada repaso se gira una tarjeta y la línea vuelve arriba
    _put(out, _to(rotulador(DB[1] - DB[0], 3), -31), DB[0])
    for i, t0 in enumerate(revt):
        put(_pitch(flip, 1.0 + 0.08 * i), t0 - 0.32, -26, 0.4, 0.003, 0.15)
        put(_pitch(L("acierto"), 1.05 + 0.08 * i), t0 - 0.02, -31, 0.5, 0.005, 0.2)
        put(_pitch(L("papeles"), 1.4), t0 + 0.3, -35, 0.4, 0.01, 0.15)          # la tarjeta pasa al otro montón
    # ---- el móvil: toques, pantallas que entran, la tarjeta que se gira, el teclado, la importación y los mazos
    for t0 in (tapMenu, tapShow, tapSave, tapImp):
        put(_pitch(toque, 1.5), t0 - 0.02, -27, 0.2, 0.001, 0.08)
    for t0 in (toList, toNew, toImp, toDecks):
        put(_pitch(w2, 1.6), t0, -34, 0.35, 0.01, 0.15)
    put(_pitch(flip, 1.3), flipT, -30, 0.35, 0.003, 0.12)
    put(_pitch(L("nota"), 1.4), nxt, -30, 0.6)
    for i in range(4):
        put(_pitch(L("burbuja"), 1.1 + 0.12 * i), bars + 0.15 + 0.32 * i, -32, 0.25, 0.002, 0.1)
    for t0, d in ((typeQ, 0.45), (typeA, 0.4)):
        for j in range(9):
            put(_pitch(tic, 1.9 + 0.2 * rs.rand()), t0 + d * j / 9, -35, 0.05, 0.001, 0.02)
    put(L("acierto"), tapSave + 0.05, -29, 0.6, 0.005, 0.2)
    put(_pitch(L("aire"), 1.6), tapImp + 0.1, -38, impEnd - tapImp - 0.1, 0.1, 0.1)
    put(_pitch(L("logro"), 1.1), impEnd - 0.02, -28, 0.8, 0.005, 0.3)
    for i in range(12):
        put(_pitch(tic, 1.5 + 0.03 * i), toDecks + 0.2 + i * 0.09, -36, 0.05, 0.001, 0.02)
    put(_pitch(w2, 1.4), scroll, -33, 0.9, 0.05, 0.3)
    # ---- la pregunta (los apuntes de ayer) y el cierre
    put(_loop(_load("latido"), 4.0), c["verdad"], -35, c["marca"] - c["verdad"] - 0.2, 0.3, 0.3)
    put(_pitch(L("nota"), 1.0), c["ayer"] - 0.1, -28, 0.7)
    put(_pitch(wh, 0.75), c["marca"] - 0.3, -29, 0.8)
    put("marca", c["marca"] - 0.03, -23, 1.2, 0.002, 0.3)
    # el fondo baja cuando habla la voz
    sp = np.zeros(N2)
    try:
        for w in WORDS: sp[int(w["start"] * SR):int(w["end"] * SR)] = 1
    except Exception:
        pass
    kk = int(0.15 * SR); sp = np.convolve(sp, np.ones(kk) / kk, "same")
    out += amb * (1 - 0.45 * sp)[:, None]
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
