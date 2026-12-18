# Efectos de «¿A cuántos grados salta?» (rociador de ampolla amarilla y columna seca, ficha de Adrián del viernes 18).
# compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick,
# blip, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/rociador_real.js (setupTimes): cada sonido
# empieza cuando sale en pantalla lo que lo produce. De assets/sfx (copiados de bomberados_humo): el fuego y las brasas de
# fondo (bajan cuando la cámara sube por la fachada, cuando el rociador ya echa agua y cuando sube el móvil), la calle y el
# motor de la autobomba lejos; un toque suave al salir cada etiqueta u opción; «acierto» en cada ✓; los toques y las
# pantallas del móvil; el destello y la placa BOMBERADOS. Sintetizados aquí: el CHASQUIDO del cristal al reventar la
# ampolla (crujido + esquirlas + golpe sordo), el AGUA del rociador (siseo que no para), los CLICS del racor al acoplar, el
# golpe de las llaves de seccionamiento y la subida de tensión del termómetro. Nada con ataque seco: todo entra con un
# fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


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
    rng = np.random.default_rng(18)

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

    def tk(t0, db=-33, hi=True):
        put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # cada ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    # ---- sonidos sintetizados
    def cristal():                        # la ampolla revienta: crujido brillante, esquirlas que tintinean y un golpe sordo
        t = _t(0.7)
        w = rng.standard_normal(len(t))
        crack = (w - _lp(w, 3)) * np.exp(-t / 0.011) * 1.0
        crack2 = (w - _lp(w, 8)) * np.exp(-np.maximum(0, t - 0.018) / 0.02) * (t > 0.018) * 0.45
        tin = np.zeros(len(t))
        for i in range(11):
            t0 = 0.012 + rng.random() * 0.32
            f = 3100 + rng.random() * 4600
            m = t >= t0
            u = t[m] - t0
            tin[m] += 0.22 * (1 - t0 * 1.8) * np.sin(2 * np.pi * f * u) * np.exp(-u / (0.025 + rng.random() * 0.05))
        sordo = np.sin(2 * np.pi * 150 * t) * np.exp(-t / 0.035) * 0.55
        return mono(crack + crack2 + tin + sordo)

    def agua(d):                          # el rociador: siseo claro que respira + la lluvia sobre el coche (más grave)
        t = _t(d)
        a = hiss(d, seed=5)
        w = rng.standard_normal(len(t))
        lluvia = (_lp(w, 4) - _lp(w, 30)) * (0.85 + 0.15 * np.sin(2 * np.pi * 1.7 * t + 1.0)) * 0.5
        gotas = np.zeros(len(t))
        for i in range(int(d * 26)):     # gotas gruesas sueltas
            t0 = rng.random() * d
            m = (t >= t0) & (t < t0 + 0.02)
            u = t[m] - t0
            gotas[m] += 0.18 * np.sin(2 * np.pi * (900 + rng.random() * 1600) * u) * np.exp(-u / 0.004)
        x = a + lluvia + gotas
        return mono(x * np.minimum(1, t / 0.06))

    def clic():                           # el racor al acoplar: dos golpes metálicos cortos (clac-clac)
        t = _t(0.16)
        def g1(t0, f1, f2, a):
            m = t >= t0
            u = t[m] - t0
            y = np.zeros(len(t))
            w = rng.standard_normal(m.sum())
            y[m] = a * ((w - _lp(w, 2)) * np.exp(-u / 0.002) * 0.6 + np.sin(2 * np.pi * f1 * u) * np.exp(-u / 0.018) + 0.6 * np.sin(2 * np.pi * f2 * u) * np.exp(-u / 0.012))
            return y
        return mono(g1(0.0, 2300, 3700, 0.6) + g1(0.075, 2050, 3400, 0.8))

    def llave():                          # la llave de seccionamiento: golpe metálico más grave
        t = _t(0.3)
        return mono(np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.05) * 0.6 + np.sin(2 * np.pi * 1380 * t) * np.exp(-t / 0.07) * 0.25
                    + np.sin(2 * np.pi * 2710 * t) * np.exp(-t / 0.03) * 0.12)

    def subida(d):                        # el termómetro sube: un tono que sube despacio y tiembla un poco
        t = _t(d)
        f = 330 + (900 - 330) * (t / d) ** 1.6
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.3 + 0.7 * (t / d)) * (0.85 + 0.15 * np.sin(2 * np.pi * 11 * t))
        return mono(y * np.minimum(1, t / 0.2) * 0.35)

    # ---- tiempos de la escena (setupTimes en rociador_real.js)
    t_pop = c["setenta6"] + 0.05
    t67 = c["amarilla2"] + 0.45
    ph0 = c["compite"] - 0.45
    taps = [c["compite"] + 0.5, c["opositores"] + (c["espana"] - c["opositores"]) * 0.76, c["espana"] + 0.72]
    sl = [c["opositores"] + 0.18, c["espana"] + 0.08]
    t_placa = c["demuestra"] - 0.15
    tt = np.arange(0, L, 0.05)

    # 1 · la alarma ya suena con el fuego (fondo); la lupa se abre sobre el rociador y sale «AMPOLLA AMARILLA»
    put(_pitch(w2, 1.35), c["rociador"] - 0.15, -36, 0.35, 0.01, 0.12)
    pop(c["rociador"] - 0.05, 0.9, -29)
    pop(c["amarilla1"] - 0.05, 1.05, -27)
    tk(c["grados1"] - 0.1, -35)
    # 2 · las cuatro temperaturas al oírlas; «comenta tu letra» y «respuesta al final»
    for i, k in enumerate(("op93", "op67", "op79", "op98")):
        pop(c[k] - 0.08, 0.9 + 0.08 * i, -27)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["respuesta"] - 0.12, -35)
    # 3 · la cámara cruza hasta la toma (barrido largo), «COLUMNA SECA», la tubería sube planta a planta y la tarjeta
    put(_pitch(wh, 0.55), c["comenta"] + 0.9, -38, 2.2, 0.4, 0.8)
    pop(c["columna"] - 0.08, 0.95, -28)
    put(_pitch(w2, 0.7), c["seca"] - 0.1, -35, 1.9, 0.08, 0.6)
    ya, ytop = 1.55, 26.6
    for n in range(1, 9):
        yn = 3.6 + (n - 1) * 2.9
        obj = (yn + 0.9 - ya) / (ytop - ya)
        lo, hi = 0.0, 1.0
        for _ in range(30):
            mid = (lo + hi) / 2
            if mid * mid * (3 - 2 * mid) < obj:
                lo = mid
            else:
                hi = mid
        tk(c["seca"] - 0.05 + 1.9 * lo, -38 + 0.4 * n)
    for i in range(4):
        tk(c["plantas3"] - 0.2 + i * 0.16, -36)
    # 4 · A ✓ y las dos llaves (plantas 4 y 8)
    bien(c["cuatro"] - 0.05)
    put(llave(), c["cuatro"] + 0.3, -30, 0.3, 0.002, 0.1)
    put(llave(), c["cuatro"] + 0.46, -31, 0.3, 0.002, 0.1)
    # 5 · la lupa sobre los racores: clac-clac al decir «racores» y al decir la norma; la tarjeta y C ✓
    put(_pitch(w2, 1.35), c["racores"] - 0.2, -36, 0.35, 0.01, 0.12)
    put(clic(), c["racores"] + 0.15, -27, 0.16, 0.001, 0.03)
    for i in range(4):
        tk(c["racores"] - 0.05 + i * 0.13, -36)
    bien(c["veintitres"] - 0.05)
    put(clic(), c["veintitres"] + 0.12, -29, 0.16, 0.001, 0.03)
    # 6 · vuelta al garaje (barrido hacia abajo); vuelven la lupa y las opciones; el termómetro sube; 67 °C ✗;
    #     la ampolla REVIENTA al decir «79» y el agua ya no para; C ✓
    put(_pitch(wh, 0.6), c["cuatrocientos"] + 0.1, -37, 1.9, 0.3, 0.7)
    pop(c["y6"] - 0.05, 0.9, -29)
    for i in range(4):
        tk(c["y6"] - 0.05 + i * 0.08, -37)
    pop(c["amarilla2"] - 0.05, 1.05, -28)
    put(subida(t_pop - (c["y6"] + 0.25)), c["y6"] + 0.25, -37, t_pop - c["y6"] - 0.25, 0.2, 0.03)
    put(mono(blip(330, 240, 0.12)), t67 - 0.04, -31, 0.12, 0.002, 0.03)
    put(mono(blip(300, 210, 0.14)), t67 + 0.1, -32, 0.14, 0.002, 0.04)
    put(cristal(), t_pop - 0.005, -23, 0.7, 0.0005, 0.25)
    d_agua = END + 0.5 - t_pop
    ka = list(zip(tt - t_pop, 1 - 0.55 * sm(ph0 - 0.2, ph0 + 0.8, tt)))
    _put(out, _env(_tramo(_to(agua(d_agua), -30), d_agua, 0.04, 0.6), [(max(0.0, x), g) for x, g in ka if x >= 0] or [(0, 1)]), t_pop)
    bien(c["c6"] - 0.05, -24)
    # 7 · el móvil sube; un toque en cada respuesta buena (✓), las pantallas que entran y la placa
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    for t0 in taps:
        tk(t0 - 0.03, -31)
        put(_pitch(toque, 1.25), t0 - 0.03, -34, 0.25, 0.003, 0.1)
        bien(t0 + 0.05, -29)
    for t0 in sl:
        put(_pitch(w2, 1.5), t0, -37, 0.35, 0.01, 0.12)
    put("destello", t_placa - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", t_placa - 0.1, -26, 1.0, 0.004, 0.25)

    # ---- el FONDO: el fuego y las brasas (bajan con la cámara arriba, con el agua y con el móvil); la calle; el motor
    arriba = sm(c["columna"] + 0.2, c["columna"] + 1.6, tt) * (1 - sm(c["cuatrocientos"], c["amarilla2"], tt))
    kf = sm(0.0, 0.12, tt) * (1 - 0.45 * arriba) * (1 - 0.45 * sm(t_pop + 0.2, t_pop + 4.0, tt)) * (1 - 0.55 * sm(ph0 - 0.2, ph0 + 0.8, tt))
    kc = sm(0.0, 0.12, tt) * (1 - 0.5 * sm(ph0 - 0.2, ph0 + 0.8, tt))
    km = kc * (1 + 0.8 * sm(c["comenta"] + 1.5, c["columna"] + 0.5, tt) * (1 - sm(c["plantas3"], c["seccionamiento"], tt)))
    _put(amb, _env(_to(_loop(_load("fuego"), L), -28), list(zip(tt, kf))), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -33), list(zip(tt, kf))), 0.0)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -42), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -45), list(zip(tt, km))), 0.0)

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
