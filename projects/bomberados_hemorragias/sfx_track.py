# Efectos de «¿Hay que detenerla?» (las 8 hemorragias de la ficha de Adrián del lunes 14 y la venta del temario Élite).
# compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick,
# blip, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/hemorragias_real.js (setupTimes): cada
# sonido empieza cuando sale en pantalla lo que lo produce. De assets/sfx (copiados de bomberados_ph): la calle y el motor
# de la autobomba al ralentí, lejos; un toque suave al salir cada rótulo, zona o tarjeta; «acierto» en el ✓ (NO se
# detiene) y al terminar la descarga; la silueta que entra y sale; el móvil, el scroll de los apuntes, la descarga, la
# ventana del PDF, el destello y la placa. Sintetizado aquí: el roce de la ropa contra la manta cuando el bombero lo gira.
# Nada con ataque seco: todo entra con un fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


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
    rng = np.random.default_rng(14)

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    bub, toque, acierto = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("acierto"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pop(t0, pp=1.0, db=-27):          # sale un rótulo: toque suave
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-33, hi=True):
        put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # cada ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    def roce(d):                          # la ropa y la manta al girarlo: un roce que crece y se apaga, con vaivén
        t = _t(d)
        w = rng.standard_normal(len(t))
        x = (_lp(w, 3) - _lp(w, 24)) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.6 * t) ** 2) + hiss(d, seed=7) * 0.15
        return mono(x * np.sin(np.pi * cl(t / d)) ** 1.5)

    # ---- tiempos de la escena (setupTimes en hemorragias_real.js)
    gira = c["tumbalo"] + 0.35
    ph0 = c["apuntes"] - 0.3
    dl = c["temario"] - 0.05
    dl1 = c["elite"] + 0.45
    pdf = dl1 + 0.2
    placa = c["precio"] - 0.45
    s0, s1 = c["nariz"] - 0.42, c["oido5"] + 0.05
    tt = np.arange(0, L, 0.05)

    # 1 · «⚠️ SANGRE» → «POR EL OÍDO»; «comenta», «sí», «no»; «respuesta al final»
    pop(c["sangre1"] - 0.1, 0.85, -29)
    pop(c["oido1"] - 0.08, 0.95, -29)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["si"] - 0.08, -35)
    tk(c["no"] - 0.08, -35)
    tk(c["respuesta"] - 0.12, -35)
    # 2 · entra la silueta; la nariz; los dedos de la pinza
    put(_pitch(wh, 0.62), s0 - 0.1, -36, 0.8, 0.05, 0.3)
    pop(c["nariz"] - 0.08, 0.9, -28)
    pop(c["epistaxis"] - 0.08, 1.05, -29)
    for k in ("comprime", "pulgar", "indice"):
        tk(c[k] - 0.06, -36)
    # 3 · el aparato digestivo y la PLS; los pulmones (con burbujitas) y semisentado
    pop(c["vomita"] - 0.08, 0.9, -28)
    pop(c["hematemesis"] - 0.08, 1.05, -29)
    pop(c["pls"] - 0.08, 1.15, -29)
    pop(c["tose"] - 0.08, 0.9, -28)
    for i in range(5):
        pop(c["burbujas"] + i * 0.13, 1.25 + 0.1 * i, -38)
    pop(c["hemoptisis"] - 0.08, 1.05, -29)
    pop(c["semisentado"] - 0.08, 1.15, -29)
    # 4 · las otras cuatro, cada una con su tarjeta
    for i, k in enumerate(("melenas", "rectorragia", "hematuria", "metrorragia")):
        pop(c[k] - 0.08, 0.9 + 0.08 * i, -27)
        tk(c[k] - 0.04, -38)
    # 5 · se va la silueta; «otorragia»; NO SE DETIENE ✓; el giro (roce) y «tumbado…»
    put(_pitch(w2, 1.2), s1 - 0.3, -37, 0.4, 0.01, 0.15)
    pop(c["oido5"] - 0.08, 0.9, -30)
    pop(c["otorragia"] - 0.08, 1.0, -28)
    bien(c["no5"] - 0.05, -24)
    put(roce(0.7), c["tumbalo"] - 0.05, -36, 0.7, 0.05, 0.2)   # el brazo se desliza por la manta
    put(roce(1.0), gira - 0.05, -31, 1.0, 0.05, 0.3)
    pop(c["tumbalo"] - 0.08, 1.0, -30)
    # 6 · el móvil sube; el scroll de los apuntes; «cargando más»; la descarga; el PDF; las tres palabras; la placa y el precio
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    t0 = ph0 + 0.6
    while t0 < dl - 0.1:
        tk(t0, -41, False)
        t0 += max(0.07, 0.24 - 0.05 * (t0 - ph0))
    pop(c["nunca"] - 0.1, 0.8, -32)
    put(_pitch(toque, 1.25), dl - 0.03, -33, 0.25, 0.003, 0.1)
    bien(dl1, -29)
    tk(pdf - 0.22, -31)
    put(_pitch(w2, 1.5), pdf, -36, 0.35, 0.01, 0.12)
    for k in ("resumido", "organizado", "actualizado"):
        pop(c[k] - 0.08, 1.1, -29)
    put("destello", placa - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", placa - 0.1, -26, 1.0, 0.004, 0.25)
    pop(c["precio"] - 0.08, 1.1, -28)
    pop(c["minuto"] - 0.1, 1.0, -30)

    # ---- el FONDO: la calle y el motor de la autobomba (bajan con la silueta y con el móvil)
    sil = sm(s0, s0 + 0.3, tt) * (1 - sm(s1 - 0.3, s1, tt))
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kc = sm(0.0, 0.12, tt) * (1 - 0.35 * sil) * (1 - 0.5 * movil)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -40), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -45), list(zip(tt, kc))), 0.0)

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
