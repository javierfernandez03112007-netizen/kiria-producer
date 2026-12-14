# Efectos de «¿Hacia dónde abre?» (la barra Halligan: humo por debajo de una puerta cerrada y alguien dentro). compose.py
# ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, hiss, tick, at, Q,
# END, WORDS…) y llama a sfx_track(path). Tiempos como en web/halligan_real.js (setupTimes): cada sonido empieza cuando
# empieza en pantalla lo que lo produce. Sintetizados aquí: el chirrido de la puerta de chapa al abrirse, el golpe seco del
# hierro y el roce de la garra contra el canto. De assets/sfx: la calle, el fuego apagado detrás de la puerta, el motor de la
# autobomba, la radio, los pasos, los toques de los rótulos y los de la venta.


def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    SR = sfx.SR
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)
    tt = np.arange(0, L, 0.02)

    # ---- tiempos de la escena (setupTimes en halligan_real.js)
    llega = c["hay"] - 0.3
    coloca0, coloca1 = c["esta"] - 0.2, c["esta"] + 0.75
    abre0, abre1 = c["abre3"] - 0.3, c["abre3"] + 0.55
    lupa1a, lupa1b = c["sabes"] - 0.1, c["pero"] - 0.12
    lupa2a, lupa2b = c["bisagras"] - 0.15, c["esta"] - 0.22
    lupa3a, lupa3b = c["esta"] - 0.05, c["a"] - 0.18
    sube = c["compartir"] - 0.05                       # la cámara se va arriba (compartir, temario, venta)

    # ---- ambiente: la calle, la gente tras la cinta, el motor de la autobomba y la radio
    kc = 0.85 + 0.25 * sm(sube, sube + 2, tt)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -39), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -43), list(zip(tt, 0.8 + 0 * tt))), 0.0)
    put("radio", 1.6, -38, 1.0, 0.05, 0.3, track=amb)
    put("radio", c["bisagras"] + 0.4, -39, 0.9, 0.05, 0.3, track=amb)
    # el fuego, DENTRO: apagado por la puerta (paso bajo) y más presente cerca de la puerta que humea
    kf = 0.9 - 0.35 * sm(c["pero"], c["bisagras"], tt) + 0.35 * sm(c["esta"] - 0.3, c["esta"] + 0.8, tt) - 0.45 * sm(sube, sube + 2, tt)
    fu = _loop(_load("fuego"), L)
    fu = np.stack([_lp(fu[:, 0], 9), _lp(fu[:, 1], 9)], axis=1) * 2.2 if fu.ndim == 2 else _lp(fu, 9) * 2.2
    _put(amb, _env(_to(fu, -33), list(zip(tt, cl(kf)))), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -42), list(zip(tt, cl(kf)))), 0.0)

    # ---- B1 llega con las herramientas (pasos) y se para: los hierros chocan
    put("pasos", 0.0, -32, llega + 0.1, 0.05, 0.2)

    def clack(seed, f=420, dec=0.03):
        t = _t(0.16)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return (w - _lp(w, 4)) * np.exp(-t / 0.01) + np.sin(2 * np.pi * f * t) * np.exp(-t / dec) * 0.8 + np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t / (dec * 0.6)) * 0.4
    put(mono(clack(3, 610, 0.05)), llega + 0.05, -32, 0.16, 0.001, 0.06)
    # «¡HAY ALGUIEN DENTRO!» y «HUMO»
    put(mono(tick(True)), c["humo"] - 0.08, -31, 0.05, 0.001, 0.02)
    put(_pitch(bub, 0.95), c["hay"] - 0.12, -24, 0.14, 0.001, 0.05)
    put(_pitch(golpe, 1.3), c["hay"] - 0.1, -29, 0.4, 0.002, 0.2)

    # ---- LUPA 1: la Halligan; PICO, PARTE PLANA y GARRA; la sube para enseñarla (roce de guante y metal)
    put(_pitch(w2, 1.5), lupa1a - 0.1, -31, 0.4, 0.01, 0.15)
    put(_pitch(wh, 0.85), c["sabes"] - 0.1, -34, 0.4, 0.01, 0.15)
    for t0, pp in ((c["barra"] - 0.05, 1.0), (c["barra"] + 0.3, 1.12), (c["halligan"] - 0.05, 1.25)):
        put(_pitch(bub, pp), t0 - 0.02, -26, 0.14, 0.001, 0.05)
        put(mono(tick(True)), t0, -31, 0.05, 0.001, 0.02)
    put(_pitch(wh, 1.3), lupa1b - 0.1, -33, 0.4, 0.01, 0.15)

    # ---- LUPA 2: las bisagras; la puerta de chapa se abre hacia el bombero (pestillo y chirrido)
    put(_pitch(w2, 1.5), lupa2a - 0.1, -31, 0.4, 0.01, 0.15)
    for i in range(3):
        put(_pitch(bub, 1.2 + 0.1 * i), c["bisagras"] - 0.07 + 0.12 * i, -27, 0.14, 0.001, 0.05)

    def chirrido(d, seed):                          # bisagra que chirría: tono que sube y baja, áspero
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        f = 620 + 260 * np.sin(np.pi * t / d) + 40 * np.sin(2 * np.pi * 7 * t)
        ph = np.cumsum(f) / SR
        y = np.sin(2 * np.pi * ph) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * t))) * 0.5 + (_lp(w, 2) - _lp(w, 6)) * 0.4
        return y * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.15)
    put(mono(clack(7, 900, 0.02)), abre0 - 0.03, -30, 0.16, 0.001, 0.05)          # el pestillo
    put(mono(chirrido(abre1 - abre0 + 0.1, 8)), abre0, -36, abre1 - abre0 + 0.1, 0.02, 0.12)
    put(mono(tick(True)), c["abre3"] - 0.12, -30, 0.05, 0.001, 0.02)               # HACIA TI
    put(_pitch(toque, 1.1), c["si3"] - 0.12, -30, 0.4)

    # ---- LUPA 3: esta no las enseña («?»); B1 apoya la garra junto a la cerradura (roce y golpe seco, SIN abrir)
    put(_pitch(wh, 1.2), lupa2b - 0.08, -33, 0.4, 0.01, 0.15)
    put(_pitch(w2, 1.45), lupa3a - 0.1, -31, 0.4, 0.01, 0.15)
    put(_pitch(bub, 0.9), c["ensena"] - 0.12, -25, 0.14, 0.001, 0.05)

    def roce(d, seed):                              # metal contra madera: ruido estrecho que crece
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        y = (_lp(w, 2.5) - _lp(w, 7)) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t) ** 2)
        return y * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.08)
    put(mono(roce(0.45, 21)), coloca1 - 0.45, -36, 0.45, 0.02, 0.08)
    put(mono(clack(22, 260, 0.06)), coloca1 - 0.02, -27, 0.16, 0.001, 0.06)
    put(_pitch(golpe, 0.75), coloca1 - 0.02, -31, 0.4, 0.002, 0.2)
    put(_pitch(wh, 1.3), lupa3b - 0.1, -33, 0.4, 0.01, 0.15)

    # ---- LA PREGUNTA: A, B y C; COMENTA
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.1, -29, 0.05, 0.001, 0.02)
    put(_pitch(toque, 1.2), c["c"] + 0.38, -30, 0.4)

    # ---- ¡mándaselo! y la venta
    put("destello", c["compartir"] - 0.04, -24, 0.6, 0.002, 0.2)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("papeles", c["descripcion"] - 0.12, -30, 0.5, 0.01, 0.15)
    put("destello", c["marca"] - 0.12, -25, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.002, 0.25)
    put(_pitch(bub, 1.1), c["prueba"] - 0.06, -24, 0.14, 0.001, 0.05)
    put(_pitch(toque, 1.2), c["todo"] - 0.12, -28, 0.4)

    # el ambiente baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out) * 0.98
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
