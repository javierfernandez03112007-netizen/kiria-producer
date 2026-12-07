# Efectos de «¿Por qué vuelve a arder?» (fuego de clase L, baterías de litio). compose.py ejecuta este archivo con sus
# funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, blip, stamp_hit, hiss, at, Q, END, WORDS…)
# y llama a sfx_track(path). Tiempos como en web/litio_real.js (setupTimes, estadoFuego): cada plano empieza 0,3 s antes de su
# palabra; cada sonido empieza cuando empieza en pantalla lo que lo produce y acaba cuando acaba. Efectos de ElevenLabs ya
# generados para otros vídeos (copiados en assets/sfx) y sintetizados aquí: el rugido de los chorros de la batería y los
# chasquidos de las chispas.
def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    # tiempos de la escena (litio_real.js)
    pop = c["arder"] - 0.06
    hay, se6, que6 = c["hay"], c["se6"], c["que6"]
    enf = hay - 0.3
    jets = [(pop, hay + 0.9), (c["el1"] - 0.05, c["normal"]), (c["solo1"] + 0.12, hay + 0.7), (c["bateria"] - 0.06, hay + 0.6),
            (c["y3"] - 0.02, hay + 0.4), (c["lado"], hay + 0.2)]
    s = {"cerca": c["no2"] - 0.3, "lupa": c["por3"] - 0.3, "dron": c["por4"] - 0.3, "agua": c["y5"] - 0.3, "humea": se6 - 0.3,
         "pregunta": c["a"] - 0.3, "cierre": c["compartir"] - 0.3}
    cortes = [s[k] for k in ("cerca", "dron", "agua", "humea", "pregunta", "cierre")]

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    tt = np.arange(0, L, 0.05)

    def plano_db(t):                      # cuánto se oye el fuego según lo cerca que está la cámara (dB)
        tab = [(-9, 0), (s["cerca"], 3), (s["lupa"], -2), (s["dron"], -9), (s["agua"], -1), (s["humea"], 2), (s["pregunta"], -5), (s["cierre"], -10)]
        v = tab[0][1]
        for t0, d in tab:
            if t >= t0:
                v = d
        return v
    pg = np.array([10 ** (plano_db(t) / 20) for t in tt])
    # el FUEGO: arde, el polvo lo apaga, vuelve solo, el agua lo apaga (lo mismo que las llamas de la escena)
    kll = np.maximum(1 - sm(0.3, 1.45, tt), sm(pop - 0.02, pop + 0.9, tt)) * (1 - sm(hay + 0.3, se6 + 0.2, tt))
    _put(amb, _env(_to(_loop(_load("fuego"), L), -29), list(zip(tt, kll * pg))), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -34), list(zip(tt, np.maximum(kll, 0.25 * (1 - sm(que6, c["compartir"], tt))) * pg))), 0.0)
    # el RUGIDO de los chorros (ruido grave que tiembla) mientras sale fuego de la batería
    def roar(d, seed=3):
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        lo = _lp(w, 10) - _lp(w, 160)
        fl = 0.72 + 0.18 * np.sin(2 * np.pi * 7.3 * t) * np.sin(2 * np.pi * 2.9 * t + 1) + 0.1 * np.sin(2 * np.pi * 13.1 * t)
        return lo * fl * 3.0
    kj = np.zeros_like(tt)
    for t0, t1 in jets:
        kj = np.maximum(kj, (tt >= t0) * (1 - sm(t1 - 0.45, t1, tt)))
    _put(amb, _env(_to(mono(roar(L)), -27), list(zip(tt, kj * pg))), 0.0)
    _put(amb, _env(_to(_loop(_pitch(_load("aire"), 0.62), L), -33), list(zip(tt, kj * pg))), 0.0)
    # el estallido de cada chorro: golpe seco, trueno corto y una lluvia de chispas
    def chispas(d, seed):
        t = _t(d)
        rng = np.random.default_rng(seed)
        y = np.zeros(len(t))
        for _ in range(int(60 * d)):
            i = int(rng.uniform(0, 1) ** 1.6 * (len(t) - 400))
            n = int(rng.uniform(60, 260))
            y[i:i + n] += rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
        return (y - _lp(y, 3)) * np.exp(-t / (d * 0.5))
    for i, (t0, _) in enumerate(jets):
        big = i == 0
        put(_pitch(golpe, 0.8 if big else 1.1), t0 - 0.02, -17 if big else -24, 0.7, 0.002, 0.3)
        put(_pitch(_load("trueno"), 1.7 if big else 2.2), t0 - 0.01, -21 if big else -28, 0.9 if big else 0.6, 0.002, 0.4)
        put(mono(chispas(1.2, 20 + i)), t0, -24 if big else -29, 1.2, 0.001, 0.3)
    # el EXTINTOR de polvo: el chorro (siseo fuerte) desde el primer fotograma hasta que lo suelta
    put("aire", 0.0, -21, c["y1"] - 0.2, 0.002, 0.25)
    put(mono(hiss(c["y1"] - 0.2, 5)), 0.0, -27, c["y1"] - 0.2, 0.002, 0.25)
    # sin llamas, la batería sisea (ventea gas) cada vez más… hasta que revienta
    ven = _env(_to(_tramo(_pitch(_load("aire"), 1.35), pop - 1.3, 0.3, 0.02), -31), [(0, 0.35), (pop - 1.6, 1.0), (pop - 1.3, 1.0)])
    _put(out, ven, 1.3)
    # la LUPA de rayos X: se abre con un barrido; la celda que se calienta (un tono que sube) y las que fallan (chasquidos)
    put("glitch", c["bateria"] - 0.1, -27, 0.2, 0.001, 0.05)
    put(_pitch(w2, 1.4), c["bateria"] - 0.12, -28, 0.45, 0.01, 0.15)
    t_h = _t(c["y3"] - c["celda"] + 0.1)
    f_h = 180 + 520 * (t_h / t_h[-1]) ** 2
    calienta = np.sin(2 * np.pi * np.cumsum(f_h) / sfx.SR) * (0.4 + 0.6 * t_h / t_h[-1]) * 0.3
    put(mono(calienta), c["celda"] - 0.12, -31, len(t_h) / sfx.SR, 0.2, 0.05)
    fallos = [c["y3"] - 0.04, c["lado"] - 0.05] + [c["lado"] - 0.25 + (i - 2) * 0.28 + 0.55 for i in range(2, 8)]
    for i, tf in enumerate(fallos):
        if tf > s["dron"] - 0.05:
            break
        put(_pitch(golpe, 1.5 + 0.08 * i), tf, -25 - 1.5 * i, 0.35, 0.001, 0.15)
        put(mono(chispas(0.5, 40 + i)), tf, -28 - i, 0.5, 0.001, 0.2)
    # la NORMA: la ficha, el sello 2026, las letras de siempre y la L nueva
    put("papeles", c["desde"] - 0.12, -31, 0.45, 0.01, 0.15)
    put(mono(stamp_hit()), c["anio"] - 0.03, -22, 0.25, 0.001, 0.08)
    for i in range(5):
        put(_pitch(bub, 0.9 + 0.08 * i), c["norma"] - 0.15 + i * 0.1, -27, 0.12, 0.001, 0.04)
    put(_pitch(golpe, 0.9), c["clase"] - 0.08, -22, 0.6, 0.002, 0.3)
    put("destello", c["clase"] - 0.06, -26, 0.6, 0.002, 0.2)
    # AHOGAR ✗ / ENFRIAR ✓
    put(toque, c["ahogar"] - 0.1, -27, 0.4)
    put("fallo", c["llamas5"] + 0.05, -26, 0.6, 0.002, 0.15)
    put(_pitch(toque, 1.15), hay - 0.08, -27, 0.4)
    put("acierto", c["enfriarla"] + 0.15, -26, 0.6, 0.002, 0.15)
    # el AGUA de la manguera y el VAPOR donde golpea la batería caliente
    ka = sm(enf, enf + 0.25, tt) * (1 - sm(que6 - 0.15, que6 + 0.3, tt))
    _put(amb, _env(_to(_loop(_load("agua"), L), -27), list(zip(tt, ka * np.maximum(pg, 0.5)))), 0.0)
    _put(amb, _env(_to(mono(hiss(L, 9)), -31), list(zip(tt, ka * np.maximum(pg, 0.5)))), 0.0)
    kv = sm(enf + 0.15, enf + 0.7, tt) * (1 - 0.65 * sm(que6, que6 + 2.0, tt)) * (1 - sm(c["compartir"], END, tt))
    _put(amb, _env(_to(_loop(_load("vapor"), L), -28), list(zip(tt, kv * np.maximum(pg, 0.6)))), 0.0)
    # la calle: ciudad, la autobomba con la bomba en marcha
    _put(amb, _to(_loop(_load("ciudad"), L), -38), 0.0)
    _put(amb, _to(_loop(_load("motor"), L), -42), 0.0)
    # cortes de sitio: un golpe de aire corto
    for i, tc in enumerate(cortes):
        put(_pitch(w2 if i % 2 else wh, 1.3), tc - 0.12, -32, 0.4, 0.02, 0.15)
    # la pregunta y la venta
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.1, -29, 0.05, 0.001, 0.02)
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
    # el ambiente baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for w in WORDS:
        sp[int((w["start"] - 0.06) * 100):int((w["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / sfx.SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out) * 0.98
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
