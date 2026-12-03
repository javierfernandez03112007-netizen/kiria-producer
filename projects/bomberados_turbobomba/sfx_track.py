# Efectos de la TURBOBOMBA (versión realista). Lo ejecuta compose.py (sfx_any) con sus funciones: _load, _to, _put, _tramo,
# _onset, _pitch, _loop, at, Q, END, WORDS, sfx, np. Tiempos como en web/turbobomba.js (planos y estado de la bomba).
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
    rs = np.random.RandomState(11)

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def paso_bajo(y, hz):                                            # filtro paso bajo (FFT) para el sonido «bajo el agua»
        Y = np.fft.rfft(y, axis=0); f = np.fft.rfftfreq(len(y), 1 / SR); Y[f > hz] *= 0.04
        return np.fft.irfft(Y, len(y), axis=0)

    # tramos bajo el agua (como los planos de la escena): de «bomba» a «a 10 bares» y de la pregunta a «mándaselo»
    bajo = [(c["bomba"] - 0.3 + 0.35, c["diez"] - 0.3 + 0.35), (c["a"] - 0.35 + 0.35, c["compartir"] - 0.3 + 0.35)]
    def en_agua(t): return any(a <= t < b for a, b in bajo)
    # ---- fondo de calle: ciudad, la autobomba al ralentí con la bomba, el agua que corre
    ciudad = _loop(_load("ciudad"), END + 0.5); motor = _loop(_load("motor"), END + 0.5); agua = _loop(_load("agua"), END + 0.5, 0.1)
    put(ciudad, 0.0, -38, END, 0.3, 0.6, track=amb); put(motor, 0.0, -36, END, 0.3, 0.6, track=amb); put(agua, 0.0, -37, END, 0.3, 0.6, track=amb)
    # ---- bajo el agua: el fondo se apaga y suena sordo, con burbujas y el zumbido de la turbina
    n = len(amb); env = np.zeros(n)
    for a, b in bajo: env[int(a * SR):int(b * SR)] = 1
    k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, "same")
    sordo = paso_bajo(amb.copy(), 400) * 0.8
    amb = amb * (1 - env)[:, None] + sordo * env[:, None]
    gl = _loop(_load("burbuja"), END + 0.5, 0.1)
    for a, b in bajo:
        put(_pitch(gl, 0.6), a, -33, b - a, 0.3, 0.4)
    # la turbina girando: un zumbido grave que sube al arrancar (bajo el agua)
    t = np.arange(N2) / SR
    rps = 1.8 * np.clip((t - (c["bomba"] - 0.5)) / 1.0, 0, 1)
    fase = np.cumsum(2 * math.pi * (40 + 25 * rps) / SR)
    hum = (0.6 * np.sin(fase) + 0.3 * np.sin(2.03 * fase) + 0.15 * rs.randn(N2) * 0.2) * (rps / 1.8)
    _put(out, _to(mono(hum * env[:N2] if len(env) >= N2 else hum), -34), 0.0)
    # ---- golpes de sentido: «¿más agua?», sin motor, el corte que se abre, los rótulos de las partes
    wh, w2, toque = L("whoosh"), L("whoosh2"), L("toque")
    put(_pitch(wh, 0.9), c["mas"] - 0.35, -31, 0.7)
    put(_pitch(L("burbuja"), 0.8), c["bomba"] - 0.25, -28, 0.8, 0.01, 0.3)                # entra al agua
    put(_pitch(L("golpe"), 0.7), c["motor"] - 0.02, -30, 0.5, 0.002, 0.2)
    put(_pitch(w2, 0.8), c["arriba"] - 0.1, -30, 0.8)                                       # se abre el corte
    for k2 in ("turbina", "eje", "abajo"): put(_pitch(toque, 1.3), c[k2] - 0.03, -30, 0.25, 0.001, 0.08)
    put(_pitch(L("burbuja"), 1.1), c["saca"] - 0.05, -31, 0.6, 0.01, 0.2)                   # el agua sucia que entra
    put(_pitch(toque, 1.15), c["limpia"] - 0.03, -31, 0.25, 0.001, 0.08)
    put(_pitch(L("acierto"), 1.1), c["cebarla"] - 0.05, -30, 0.6, 0.005, 0.2)
    # ---- fuera: el chorro de agua sucia al imbornal (más fuerte en su plano)
    put(_pitch(L("agua"), 1.25), c["diez"] - 0.2, -27, c["examen"] - c["diez"], 0.2, 0.4)
    put(_pitch(L("nota"), 1.2), c["mil"] - 0.03, -29, 0.7)
    # ---- la pregunta: la manguera sin agua, las letras, ¡comenta!
    put(_pitch(L("fallo"), 1.0), c["deja"] + 0.1, -30, 0.5, 0.005, 0.2)
    for i, k3 in enumerate(("a", "b", "c")): put(_pitch(L("flip"), 1.0 + 0.1 * i), c[k3] - 0.08, -26, 0.4)
    put(_pitch(L("nota"), 1.1), c["comenta"] - 0.03, -27, 0.7)
    # ---- compartir y la marca
    put(_pitch(w2, 1.2), c["compartir"] - 0.05, -28, 0.8)
    put("marca", c["marca"] - 0.03, -23, 1.2, 0.002, 0.3)
    # el fondo baja cuando habla la voz
    sp = np.zeros(N2)
    try:
        for w in WORDS: sp[int(w["start"] * SR):int(w["end"] * SR)] = 1
    except Exception:
        pass
    kk = int(0.15 * SR); sp = np.convolve(sp, np.ones(kk) / kk, "same")
    out += amb[:N2] * (1 - 0.45 * sp)[:, None]
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
