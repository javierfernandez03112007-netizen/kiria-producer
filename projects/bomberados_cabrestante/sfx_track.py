# Efectos de «El cabrestante NO puede» (física del cabrestante: un coche de morro en la cuneta). compose.py ejecuta este
# archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, at, Q, END, WORDS…) y
# llama a sfx_track(path). Tiempos como en web/cabrestante_real.js: cada sonido empieza cuando empieza en pantalla lo que lo
# produce. Sintetizados aquí: el motor eléctrico del cabrestante que se fuerza y se clava (gemido que baja, engranajes,
# chasquido del embrague), el cable de acero tenso que cruje, el viento en el campo y algún pájaro. De assets/sfx: el motor
# de la autobomba al ralentí, los golpes de aire de los cortes, los toques de los rótulos y los de la venta.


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

    def caja(x, k):                       # media móvil rápida (paso bajo) para ventanas largas
        k = max(1, int(k))
        cs = np.cumsum(np.concatenate([np.zeros(1), x]))
        y = (cs[k:] - cs[:-k]) / k
        return np.concatenate([np.full(k // 2, y[0]), y, np.full(len(x) - len(y) - k // 2, y[-1])])[:len(x)]
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)
    tt = np.arange(0, L, 0.05)
    # tiempos de la escena (setupTimes en cabrestante_real.js)
    TENS = [(0.0, c["no1"] + 0.2), (c["no1"] + 0.55, c["no2"] + 0.6)]
    corte_motor, corte_preg = c["le2"] - 0.25, c["que4"] - 0.25
    cerca = lambda t: 0.42 if t < corte_motor else (1.0 if t < corte_preg else 0.3)  # noqa: E731

    # ---- el CABRESTANTE: motor eléctrico que se fuerza (el tono baja: se clava), engranajes y el embrague
    def motor_cab(d, seed):
        t = _t(d)
        rng = np.random.default_rng(seed)
        f = 205 - 78 * (1 - np.exp(-t / 0.55)) + 5 * np.sin(2 * np.pi * 3.1 * t) + 3 * np.sin(2 * np.pi * 7.7 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        m = np.tanh(2.2 * np.sin(ph)) * 0.5 + 0.22 * np.sin(2 * ph + 0.3) + 0.12 * np.sin(3 * ph)
        g = np.sin(7 * ph + 0.5 * np.sin(2 * np.pi * 23 * t)) * 0.16 * (0.7 + 0.3 * np.sin(2 * np.pi * 4.3 * t))
        w = rng.standard_normal(len(t))
        rasp = (_lp(w, 14) - _lp(w, 90)) * 0.9 * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t) ** 2)
        y = m + g + rasp
        return y * np.minimum(1, t / 0.12) * np.minimum(1, (d - t) / 0.18)

    def clack(seed):
        t = _t(0.12)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return (w - _lp(w, 4)) * np.exp(-t / 0.01) + np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.03) * 0.8

    def crujido(d, seed, n):              # el cable de acero tenso: crujidos metálicos sueltos (resonancias agudas)
        t = _t(d)
        rng = np.random.default_rng(seed)
        y = np.zeros(len(t))
        for _ in range(n):
            a = rng.uniform(0.05, d - 0.3)
            fr = rng.uniform(1700, 4200)
            u = np.clip(t - a, 0, None)
            y += np.sin(2 * np.pi * fr * u + 0.6 * np.sin(2 * np.pi * 37 * u)) * np.exp(-u / rng.uniform(0.02, 0.07)) * (t >= a) * rng.uniform(0.3, 1)
        return y
    for i, (a, b) in enumerate(TENS):
        d = b - a + 0.3
        g = cerca(a + 0.1)
        db = 20 * np.log10(g)
        put(mono(clack(10 + i)), a - 0.05, -27 + db, 0.12, 0.001, 0.05)
        put(mono(motor_cab(d, 20 + i)), a, -22 + db, d, 0.02, 0.2)
        put(mono(crujido(d, 40 + i, int(d * 3.5))), a + 0.1, -31 + db, d, 0.01, 0.2)
        put(_pitch(golpe, 0.6), a + 0.05, -33 + db, 0.4, 0.002, 0.2)         # el tirón (grave)
        put(mono(clack(30 + i)), b + 0.25, -30 + db, 0.12, 0.001, 0.05)      # se suelta

    # ---- el CAMPO: viento a rachas (con la hierba) y algún pájaro lejos
    w = np.random.default_rng(3).standard_normal(int(L * SR))
    tw = np.arange(len(w)) / SR
    racha = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tw + 1.3) * np.sin(2 * np.pi * 0.047 * tw + 0.4)
    viento = caja(w, 160) * 6.0 * racha + (w - caja(w, 9)) * 0.05 * racha ** 2
    kv = 1 - 0.5 * sm(c["descripcion"] - 0.2, c["descripcion"] + 0.6, tt)
    _put(amb, _env(_to(mono(viento), -36), list(zip(tt, kv))), 0.0)
    rngp = np.random.default_rng(8)
    for tp in (1.3, 4.1, 9.4, 13.0, 17.6, 20.2, 25.5, 29.8):
        t = _t(0.5)
        y = np.zeros(len(t))
        for j in range(int(rngp.integers(2, 5))):
            a = j * rngp.uniform(0.07, 0.11)
            u = np.clip(t - a, 0, None)
            f0 = rngp.uniform(3000, 4600)
            y += np.sin(2 * np.pi * (f0 * u + 9000 * u * u)) * np.exp(-u / 0.025) * (t >= a)
        put(mono(y), tp, -41, 0.5, 0.002, 0.1, track=amb)
    # la autobomba al ralentí (cerca en el plano del cabrestante)
    gm = np.array([1.0 if corte_motor <= t < corte_preg else 0.6 for t in tt]) * kv
    _put(amb, _env(_to(_loop(_load("motor"), L), -40), list(zip(tt, gm))), 0.0)

    # ---- cortes de plano
    for i, tc in enumerate((corte_motor, corte_preg)):
        put(_pitch(w2 if i % 2 else wh, 1.3), tc - 0.12, -32, 0.4, 0.02, 0.15)

    # ---- rótulos del gancho: 2.000 KG, NO SALE, CABRESTANTE
    put(mono(tick(False)), c["pesa"] - 0.12, -30, 0.05, 0.001, 0.02)
    put(_pitch(bub, 0.9), c["pesa"] - 0.1, -27, 0.14, 0.001, 0.05)
    put(_pitch(golpe, 0.85), c["no1"] - 0.1, -26, 0.5, 0.002, 0.2)
    put(toque, c["cabrestante1"] - 0.12, -28, 0.4)
    # el motor: MOTOR? → MOTOR ✓; el tambor: CABLE ENROLLADO y 5 CAPAS
    put(mono(tick(True)), c["motor"] - 0.15, -30, 0.05, 0.001, 0.02)
    put(_pitch(bub, 1.3), c["no2"] - 0.06, -23, 0.14, 0.001, 0.05)
    put(mono(tick(True)), c["no2"] - 0.04, -29, 0.05, 0.001, 0.02)
    put(toque, c["sobra"] - 0.12, -28, 0.4)
    put(_pitch(bub, 1.0), c["enrollado"] - 0.1, -25, 0.14, 0.001, 0.05)

    # ---- LA LUPA: se abre (aire), cada capa nueva (toque que sube) y la fuerza baja un 10 % (golpe que baja)
    put(_pitch(w2, 1.5), c["cada"] - 0.32, -31, 0.4, 0.01, 0.15)
    LT = [c["capa"] + 0.08, c["engorda"] + 0.05, c["engorda"] + 0.38, c["tambor"] + 0.05]
    for i, tl in enumerate(LT):
        put(_pitch(bub, 1.0 + 0.1 * i), tl - 0.03, -26, 0.14, 0.001, 0.05)
        put(mono(tick(True)), tl - 0.02, -32, 0.05, 0.001, 0.02)
    FT = [c["quita"] - 0.05, c["diez"] - 0.12, c["diez"] + 0.33, c["fuerza"] - 0.1]
    for i, tf in enumerate(FT):
        put(_pitch(golpe, 0.95 - 0.08 * i), tf - 0.02, -27, 0.4, 0.002, 0.2)
        put(mono(tick(False)), tf - 0.01, -31, 0.05, 0.001, 0.02)
    put("destello", c["diez"] - 0.12, -31, 0.5, 0.002, 0.2)

    # ---- LA PREGUNTA: A, B y C
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.1, -29, 0.05, 0.001, 0.02)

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

    # el ambiente (y el cabrestante) bajan cuando habla la voz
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
