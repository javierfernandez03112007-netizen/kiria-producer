# Efectos de «DÍA 7/7 · Retos diarios» (escritorio de las flashcards v2: web/retos_mesa.js). Lo ejecuta compose.py (sfx_any)
# con sus funciones: _load, _to, _put, _tramo, _onset, _pitch, _loop, at, Q, END, WORDS, sfx, np. Las cuentas de tiempos son
# LAS MISMAS que en retos_mesa.js (setupTimes, setupShots): si se cambia una allí, cambiarla aquí.
# Regla de Javi: cada sonido empieza cuando empieza en pantalla lo que lo produce y acaba cuando acaba; todo sutil.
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
    pr = lambda t, t0, d: min(1.0, max(0.0, (t - t0) / d))  # noqa: E731
    mx = lambda a, b, k: a + (b - a) * k  # noqa: E731

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def banda(n, lo, hi):                                            # ruido blanco filtrado (FFT) entre lo y hi Hz
        X = np.fft.rfft(rs.randn(n)); f = np.fft.rfftfreq(n, 1 / SR)
        X[(f < lo) | (f > hi)] = 0
        y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)

    def folio(dur=0.06):                                             # un folio que cae sobre la pila: un «fsss» corto de papel
        n = int(dur * SR); t = np.arange(n) / SR
        return mono(banda(n, 1400, 6500) * np.exp(-t / (dur * 0.35)) * np.minimum(1, t / 0.004))

    # ---- tiempos de la escena (iguales que en retos_mesa.js)
    H10 = c["diez"] + 0.42                                           # el reloj llega a las 18:00
    tOfHours = lambda h: H10 * (1 - (1 - h / 10) ** (2 / 3))  # noqa: E731
    FALL = 0.11
    sheets = [tOfHours(10 * i / 30) for i in range(1, 30)]
    mugs = [tOfHours(h) for h in (2.0, 5.0, 8.0)]
    balls = [tOfHours(h) for h in (4.2, 6.6, 9.1)]
    a0, a1 = c["constancia"] - 0.05, c["poreso"] - 0.45
    flipsA = [(a0 + (d - 1) * (a1 - a0) / 7, 0.5) for d in range(1, 8)]
    b0, b1, nB = c["completas"] - 0.05, c["llevas"] - 0.5, 82
    flipsB = [(b0 + (b1 - b0) * (k / (nB - 1)) ** 0.5, mx(0.42, 0.16, math.sqrt(k / (nB - 1)))) for k in range(nB)]
    dia90 = flipsB[-1][0] + flipsB[-1][1] * 0.5
    tapStart = c["retos"] + 0.35; quiz = tapStart + 0.3; done = c["pequeno"] + 0.2
    q1, qE = quiz + 0.8, done - 0.1
    qT = [quiz] + [q1 + (qE - q1) * ((i - 1) / 9) ** 0.8 for i in range(1, 11)]
    semana, manana = c["habito"] - 0.15, c["motivacion"] - 0.1
    cta, tapAcepto = c["aceptas"] - 0.35, c["acepto"] - 0.08
    tapa, tarjeta = c["llevas"] - 0.05, c["mes"] - 0.15
    shots = [c["hay"] - 0.1, c["diez"] - 0.15, c["constancia"] - 0.55, c["adrian"] - 0.1, c["disciplina"] - 0.1, c["poreso"] - 0.15,
             c["completas"] - 0.15, c["llevas"] - 0.25, c["gratis"] - 0.2, c["porque"] - 0.15, c["sino"] - 0.15, c["aceptas"] - 0.2]

    # ---- fondo: una habitación tranquila
    put(_loop(_load("aire"), END + 0.5), 0.0, -44, END, 0.4, 0.8, track=amb)
    wh, w2, flip, toque, tic = L("whoosh"), L("whoosh2"), L("flip"), L("toque"), L("tic")
    # la cámara pasa de una cosa a otra: un aire muy suave
    for t0 in shots:
        put(_pitch(wh, 1.15), t0, -36, 0.6, 0.05, 0.25)
    # ---- 1 · el día de 10 horas: el reloj a toda prisa, los folios que caen, las tazas, las bolas de papel
    put(_loop(_load("reloj_rapido"), H10 + 0.3), 0.0, -31, H10, 0.003, 0.25)
    put(_pitch(tic, 0.75), H10 - 0.02, -30, 0.25, 0.001, 0.12)      # las agujas se paran en las 18:00
    put(_pitch(L("golpe"), 1.3), H10 - 0.05, -31, 0.5, 0.003, 0.25)  # «10 H» en rojo
    for i, t0 in enumerate(sheets):
        _put(out, _to(folio(0.05 + 0.03 * rs.rand()), -41 + 2 * rs.rand()), t0 + FALL - 0.01)
    for t0 in mugs:
        put(_pitch(toque, 0.62), t0, -32, 0.3, 0.001, 0.15)
    for t0 in balls:
        put(_pitch(L("papeles"), 1.7), t0 + FALL - 0.03, -37, 0.22, 0.005, 0.1)
    # ---- 2 · el calendario: cada hoja que se pasa
    for d, (t0, dur) in enumerate(flipsA):
        put(_pitch(flip, 0.92 + 0.03 * d), t0 + 0.04, -27, 0.4, 0.003, 0.15)
    # ---- 3 · el móvil: el toque en «Empezar reto», las preguntas, ¡reto completado!, la semana, «mañana, otro reto»
    for t0 in (tapStart, tapAcepto):
        put(_pitch(toque, 1.5), t0 - 0.02, -27, 0.2, 0.001, 0.08)
    for t0 in (quiz, done - 0.05, cta):
        put(_pitch(w2, 1.6), t0, -34, 0.35, 0.01, 0.15)
    for i in range(10):
        ok = mx(qT[i], qT[i + 1], 0.55)                              # la respuesta buena se pone verde
        if i == 0:
            put(_pitch(L("acierto"), 1.1), ok, -31, 0.45, 0.005, 0.2)
        else:
            put(_pitch(tic, 1.3 + 0.06 * i), qT[i], -35, 0.06, 0.001, 0.03)
            put(_pitch(tic, 1.9 + 0.06 * i), ok, -37, 0.05, 0.001, 0.02)
    put(L("logro"), done, -26, 1.2, 0.005, 0.4)
    for j in range(7):
        put(_pitch(tic, 1.4 + 0.08 * j), semana + 0.1 + j * 0.11 + 0.025, -34, 0.06, 0.001, 0.03)
    put(_pitch(L("nota"), 1.2), manana, -31, 0.7)
    # ---- 5 · el calendario vuela hasta el 90 (hojas cada vez más deprisa); el regalo se abre
    for k, (t0, dur) in enumerate(flipsB):
        u = k / (nB - 1)
        put(_pitch(flip, 1.0 + 0.45 * u), t0 + 0.03, -32 - 9 * u, max(0.12, 0.35 - 0.2 * u), 0.002, 0.08)   # muchas a la vez: más bajas
    put(L("logro"), dia90, -26, 1.0, 0.005, 0.35)                   # ¡90 DE 90!
    put(_pitch(L("burbuja"), 0.75), tapa, -28, 0.3, 0.002, 0.12)     # la tapa salta
    put(_pitch(wh, 1.4), tapa + 0.02, -33, 0.45, 0.02, 0.2)
    put(_pitch(L("golpe"), 1.8), tapa + 0.55, -33, 0.35, 0.002, 0.2)  # y cae detrás, plana
    put(_pitch(L("papeles"), 1.3), tarjeta, -34, 0.45, 0.01, 0.2)    # la tarjeta sale del papel de seda
    put(L("destello"), tarjeta + 0.05, -31, 0.8, 0.005, 0.3)
    put(_pitch(L("moneda"), 1.0), tarjeta + 0.42, -30, 0.5, 0.003, 0.2)
    # ---- 6 · las dos maneras: ✕ y ✓
    put(L("fallo"), c["porque"] + 0.15, -32, 0.6, 0.005, 0.25)
    put(_pitch(L("acierto"), 1.0), c["sino"] + 0.4, -29, 0.55, 0.005, 0.2)
    # ---- 7 · ¿aceptas el reto?: el botón, la caja de comentarios que se escribe sola y se envía
    put(_pitch(L("acierto"), 1.15), tapAcepto + 0.06, -29, 0.5, 0.005, 0.2)
    put(_pitch(w2, 1.4), c["comenta"] - 0.15, -35, 0.35, 0.01, 0.15)
    for k in range(6):
        put(_pitch(tic, 2.0 + 0.25 * rs.rand()), c["acepto"] - 0.12 + (k + 0.5) / 6 * 0.35, -35, 0.05, 0.001, 0.02)
    put(_pitch(toque, 1.8), c["acepto"] + 0.3, -30, 0.2, 0.001, 0.08)
    # ---- 8 · la placa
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
