# Efectos de «¿Llamas, calor, humo o gases?» (teoría del fuego, ficha de Adrián del domingo 20). compose.py ejecuta este
# archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, at, Q, END, WORDS…) y
# llama a sfx_track(path). Tiempos como en web/humo_real.js (setupTimes): cada sonido empieza cuando sale en pantalla lo
# que lo produce. De assets/sfx (copiados de bomberados_perro): el fuego y las brasas de fondo todo el vídeo (más bajos
# cuando sube el móvil), la calle y el motor de la autobomba muy lejos; un toque suave al salir cada etiqueta u opción;
# «acierto» en cada ✓; los toques en la pantalla del móvil y el roce de cada pantalla que entra; el destello y la placa
# BOMBERADOS. Nada con ataque seco: todo entra con un fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


def sfx_track(path):
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    bub, toque, acierto = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("acierto"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pop(t0, pp=1.0, db=-27):          # sale una etiqueta u opción: toque suave
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-33):
        put(mono(tick(True)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # cada ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    # ---- tiempos de la escena (setupTimes en humo_real.js)
    ph0 = c["no8"] - 0.5
    taps = [c["queremos1"] + (c["horas"] - c["queremos1"]) * 0.55, c["aproveches"] + 0.15, c["minuto"] + 0.02]
    sl = [c["queremos2"] - 0.08, c["cada"] - 0.12]
    calor_ops = [c["transmision"] + 0.02 + i * 0.17 for i in range(4)]
    tt = np.arange(0, L, 0.05)

    # 1 · la alarma ya suena con el fuego (fondo); 2 · las cuatro etiquetas sobre el fuego y «comenta tu letra»
    for i, k in enumerate(("llamas", "calor1", "humo1", "gases")):
        pop(c[k] - 0.08, 0.9 + 0.08 * i, -27)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["respuesta"] - 0.1, -35)
    # 3–4 · la tarjeta del gas: entra, cada opción al oírla y la C ✓
    put(_pitch(wh, 0.8), c["gas"] - 0.3, -35, 0.45, 0.01, 0.15)
    for i, k in enumerate(("metano", "butano", "hidrogeno1", "etanol")):
        pop(c[k] - 0.06, 0.95 + 0.07 * i, -28)
    bien(c["hidrogeno2"] - 0.05)
    # 5–6 · la tarjeta de la transmisión del calor (opciones sin voz: toques muy suaves), B ✓ y las tres formas en el fuego
    put(_pitch(w2, 1.1), c["formas"] - 0.25, -35, 0.4, 0.01, 0.15)
    for t0 in calor_ops:
        tk(t0, -36)
    bien(c["conduccion"] - 0.05)
    for i, k in enumerate(("conduccion", "conveccion", "radiacion")):
        pop(c[k] - 0.05 + (0.14 if i == 0 else 0.0), 1.0 + 0.1 * i, -29)
    # 7 · vuelven las cuatro etiquetas y la C se pone verde
    for i in range(4):
        pop(c["y7"] - 0.05 + i * 0.09, 0.9 + 0.06 * i, -31)
    bien(c["c7"] - 0.08, -24)
    # 8 · el móvil sube; un toque en cada respuesta buena (✓), las pantallas que entran y la placa
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    for t0 in taps:
        tk(t0 - 0.03, -31)
        put(_pitch(toque, 1.25), t0 - 0.03, -34, 0.25, 0.003, 0.1)
        bien(t0 + 0.05, -29)
    for t0 in sl:
        put(_pitch(w2, 1.5), t0, -37, 0.35, 0.01, 0.12)
    put("destello", c["marca"] - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.004, 0.25)

    # ---- el FONDO: el fuego crepitando y las brasas todo el vídeo; la calle y el motor de la autobomba, lejos
    kf = sm(0.0, 0.12, tt) * (1 - 0.6 * sm(ph0 - 0.2, ph0 + 0.8, tt))
    env = list(zip(tt, kf))
    _put(amb, _env(_to(_loop(_load("fuego"), L), -29), env), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -34), env), 0.0)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -43), env), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -45), env), 0.0)

    # el fondo baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.45 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out)

    # pico real (×4 con interpolación por FFT) por debajo de −1 dBTP: si se pasa, se baja todo
    def pico_real(x):
        n = len(x)
        X = np.fft.rfft(x, axis=0)
        Z = np.zeros((4 * n // 2 + 1, x.shape[1]), complex)
        Z[:len(X)] = X
        return np.abs(np.fft.irfft(Z, 4 * n, axis=0) * 4).max()
    tp = pico_real(y)
    lim = 10 ** (-1.3 / 20)
    if tp > lim:
        y = y * (lim / tp)
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
