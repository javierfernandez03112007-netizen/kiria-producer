# Efectos de «¿Qué punta va con cuál?» (el racor Barcelona: revienta un tramo en mitad de la línea). compose.py ejecuta este
# archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, hiss, tick, at, Q, END, WORDS…)
# y llama a sfx_track(path). Tiempos como en web/racor_real.js (setupTimes, Pbomba, Pdesp): cada sonido empieza cuando
# empieza en pantalla lo que lo produce y acaba cuando acaba. Sintetizados aquí: el silbido del reventón (con su presión),
# el rollo que se desenrolla, el roce y el giro de los racores y el ¡clac! de las garras. De assets/sfx: el fuego, el agua de
# la lanza, la calle, la bomba de la autobomba, la sirena y el motor de la de otro pueblo, los pasos, la llave de la boca, los
# toques de los rótulos y los de la venta.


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

    def pr(t, a, d):
        return cl((np.asarray(t, float) - a) / d)

    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)
    tt = np.arange(0, L, 0.02)

    # ---- tiempos de la escena (setupTimes en racor_real.js)
    REV = -0.25
    cierra = c["cambia"] + 0.3
    andar1, suelta, toca, rueda1 = c["ya"] - 0.2, c["ya"] - 0.02, c["ya"] + 0.22, c["ya"] + 1.05
    separa0 = c["da"] - 0.1
    lupa0, lupa1 = c["da"] - 0.22, c["enganchan"] + 0.55
    abre = c["enganchan"] + 0.2
    llega0, llega1 = c["pueblo"] - 1.6, c["pueblo"]
    tira2, tira2b = c["pueblo"] + 0.25, c["pueblo"] + 1.05
    sube = c["compartir"] - 0.05                       # la cámara se va arriba (compartir, temario, venta)
    # presiones (0..1) como Pbomba y Pdesp
    e2 = lambda x: (lambda k: k * k * (3 - 2 * k))(cl(x))  # noqa: E731
    pb = (1 - sm(cierra, cierra + 0.5, tt)) + sm(abre, abre + 0.35, tt)
    caida = 1 + (0.04 - 1) * e2(pr(tt, REV, 1.1))
    pd = np.where(tt < abre, caida * (1 - sm(cierra, cierra + 0.55, tt)), sm(abre + 0.15, abre + 0.8, tt))
    kb = cl(1 - sm(cierra + 0.05, cierra + 0.55, tt)) * sm(REV, REV + 0.08, tt)   # el chorro del reventón
    # lo cerca que está la cámara: el portón y la lanza (0-14,6 s), la calle y la otra autobomba (14,6-22,4) y arriba
    lejos = 1 - 0.4 * sm(14.4, 15.4, tt) - 0.25 * sm(sube, sube + 2.0, tt)

    # ---- el INCENDIO (baja cuando vuelve el agua y la cámara se aleja)
    kf = (1 - 0.3 * sm(abre + 1.5, abre + 8, tt)) * lejos
    _put(amb, _env(_to(_loop(_load("fuego"), L), -30), list(zip(tt, kf))), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -35), list(zip(tt, kf))), 0.0)
    # ---- el polígono: la calle y la gente detrás de la cinta (más presente en el plano de la calle)
    kc = 0.8 + 0.4 * sm(14.6, 15.6, tt) * (1 - sm(sube, sube + 2, tt))
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -40), list(zip(tt, kc))), 0.0)
    # ---- nuestra autobomba: la bomba en marcha (sube un poco cuando la cámara pasa junto a ella)
    km = 0.65 + 0.35 * sm(14.6, 15.6, tt) * (1 - sm(sube, sube + 2, tt))
    _put(amb, _env(_to(_loop(_load("motor"), L), -40), list(zip(tt, km))), 0.0)
    put("radio", 2.4, -37, 1.0, 0.05, 0.3, track=amb)
    put("radio", 19.4, -38, 1.0, 0.05, 0.3, track=amb)

    # ---- el AGUA de la lanza: sigue a la presión en punta (se cae al reventar, vuelve con el clac)
    ka = np.sqrt(np.maximum(pd, 0)) * (1 - 0.35 * sm(14.6, 15.6, tt)) * (1 - 0.5 * sm(sube, sube + 2, tt))
    _put(out, _env(_to(_loop(_load("agua"), L), -29), list(zip(tt, ka))), 0.0)
    # ---- el REVENTÓN: el golpe (justo antes del primer fotograma) y el silbido del agua por el roto hasta que cierran
    put(_pitch(golpe, 1.45), 0.0, -26, 0.5, 0.001, 0.25)
    dr = cierra + 1.0
    hs = mono(hiss(dr, 7))
    rev = hs * 0.8 + _pitch(_loop(_load("agua"), dr * 1.3 + 0.5), 1.3)[: len(hs)] * 0.6
    _put(out, _env(_to(rev, -24), list(zip(tt, np.sqrt(kb)))), 0.0)
    put("llave", cierra - 0.05, -31, 0.45, 0.003, 0.15)          # cierran la boca

    # ---- B2 llega con el rollo, lo tira y se desenrolla
    put("pasos", 3.6, -33, andar1 - 3.6 + 0.15, 0.4, 0.2)
    put(_pitch(wh, 0.9), suelta - 0.03, -30, 0.4, 0.01, 0.15)

    def rueda(d, seed, f0=7.0):                       # el rollo rodando por el suelo: rumor grave con un golpecito por vuelta
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        f = f0 * (1 - 0.55 * t / d)
        fase = np.cumsum(f) / SR
        golpes = np.exp(-((fase % 1.0) / 0.06)) * 0.9
        y = (_lp(w, 30) * 2.2 + (w - _lp(w, 8)) * 0.12) * (0.55 + golpes)
        return y * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.2)
    put(_pitch(golpe, 0.8), toca - 0.01, -29, 0.4, 0.002, 0.2)    # el rollo toca el suelo
    put(mono(rueda(rueda1 - toca + 0.1, 11)), toca, -31, rueda1 - toca + 0.1, 0.01, 0.12)
    put(_pitch(_load("llave"), 1.3), separa0 + 0.05, -35, 0.3, 0.003, 0.1)   # desacoplan el tramo roto

    # ---- rótulos: ¡REVIENTA!, ¿MACHO? y ¿HEMBRA?
    put(mono(tick(True)), 0.02, -30, 0.05, 0.001, 0.02)
    put(_pitch(bub, 1.0), c["punta"] - 0.1, -25, 0.14, 0.001, 0.05)
    put(mono(tick(True)), c["punta"] - 0.08, -30, 0.05, 0.001, 0.02)
    put(_pitch(bub, 1.15), c["va"] - 0.07, -25, 0.14, 0.001, 0.05)
    put(mono(tick(True)), c["va"] - 0.05, -30, 0.05, 0.001, 0.02)

    # ---- LA LUPA: se abre; en casa macho y hembra (tachado); aquí las dos iguales
    put(_pitch(w2, 1.5), lupa0 - 0.1, -31, 0.4, 0.01, 0.15)
    for kk, pp in (("macho", 1.0), ("hembra", 1.12)):
        put(_pitch(bub, pp), c[kk] - 0.02, -26, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk], -31, 0.05, 0.001, 0.02)
    put(_pitch(golpe, 1.2), c["hembra"] + 0.43, -28, 0.4, 0.002, 0.2)      # la ✕ roja
    put(mono(tick(False)), c["hembra"] + 0.45, -30, 0.05, 0.001, 0.02)
    put(_pitch(toque, 1.1), c["iguales"] - 0.1, -27, 0.4)                  # «=» LAS DOS IGUALES

    def roce(d, seed):                                # metal contra metal que se acerca (ruido agudo y estrecho)
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        y = (_lp(w, 3) - _lp(w, 9)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t) ** 2)
        return y * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.1)

    def clack(seed, f=420, dec=0.03):
        t = _t(0.16)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return (w - _lp(w, 4)) * np.exp(-t / 0.01) + np.sin(2 * np.pi * f * t) * np.exp(-t / dec) * 0.8 + np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t / (dec * 0.6)) * 0.4
    put(mono(roce(0.6, 21)), c["enfrentas"] - 0.12, -35, 0.6, 0.02, 0.1)  # las enfrentas…
    put(mono(clack(22, 300, 0.02)), c["enfrentas"] + 0.58, -31, 0.16, 0.001, 0.05)   # …se tocan
    for i in range(5):                                                      # giras: el trinquete de las garras
        put(mono(clack(30 + i, 1500 + 120 * i, 0.008)), c["giras"] + 0.02 + 0.12 * i, -33, 0.1, 0.001, 0.04)
    for i in range(3):                                                      # TRES GARRAS (se encienden)
        put(_pitch(bub, 1.25 + 0.1 * i), c["tres"] - 0.06 + 0.13 * i, -27, 0.14, 0.001, 0.05)
    put("destello", c["tres"] - 0.06, -31, 0.5, 0.002, 0.2)
    put(mono(clack(40, 520, 0.05)), c["enganchan"], -21, 0.16, 0.001, 0.06)   # ¡CLAC!
    put(_pitch(golpe, 1.25), c["enganchan"], -27, 0.4, 0.002, 0.2)
    put(mono(tick(True)), c["enganchan"] + 0.01, -29, 0.05, 0.001, 0.02)

    # ---- vuelve el agua: abren la boca, la manguera se llena y el chorro se levanta; la lupa se cierra
    put("llave", abre - 0.05, -31, 0.45, 0.003, 0.15)
    put(_pitch(_load("aire"), 0.8), abre + 0.1, -31, 0.7, 0.05, 0.25)
    put(_pitch(w2, 1.1), abre + 0.12, -30, 0.6, 0.02, 0.25)
    put(_pitch(wh, 1.3), lupa1 - 0.1, -33, 0.4, 0.01, 0.15)

    # ---- la autobomba de OTRO PUEBLO: sirena que se acerca, motor, frena (aire) y se queda al ralentí
    kv = 0.25 + 0.75 * sm(llega0 - 1.6, llega1 - 0.2, tt)
    ks = kv * (1 - sm(llega1 - 0.05, llega1 + 0.35, tt))
    _put(amb, _env(_to(_loop(_onset(_load("sirena")), L), -33), list(zip(tt, ks))), 0.0)
    km2 = kv * (1 - 0.4 * sm(llega1 - 0.3, llega1 + 0.3, tt)) * (tt > llega0 - 2.5) * (1 - 0.5 * sm(sube, sube + 2, tt))
    _put(amb, _env(_to(_loop(_pitch(_load("motor"), 1.12), L), -38), list(zip(tt, km2))), 0.0)
    put(_pitch(_load("aire"), 1.15), llega1 - 0.05, -30, 0.6, 0.01, 0.25)   # freno de aire
    put(toque, max(c["otro"] - 0.1, llega1 - 0.5) - 0.02, -28, 0.4)         # rótulo OTRO PUEBLO
    # su manguera blanca: la tiran y se desenrolla hasta la nuestra; «?»
    put(_pitch(wh, 0.95), tira2 - 0.03, -31, 0.4, 0.01, 0.15)
    put(mono(rueda(tira2b - tira2 + 0.1, 12, 6.0)), tira2 + 0.05, -32, tira2b - tira2, 0.01, 0.12)
    put(_pitch(bub, 0.9), tira2b - 0.07, -25, 0.14, 0.001, 0.05)
    put(mono(tick(False)), tira2b - 0.05, -30, 0.05, 0.001, 0.02)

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
