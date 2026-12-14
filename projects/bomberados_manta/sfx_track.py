# Efectos de «¿Por qué ponemos una manta encima del cable del cabrestante?» (CURIOSIDAD de Adrián). compose.py ejecuta este
# archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, at, Q, END, WORDS…) y
# llama a sfx_track(path). Tiempos como en web/manta_real.js (setupTimes): cada sonido empieza cuando empieza en pantalla lo
# que lo produce. Sintetizados aquí: el motor del cabrestante que tira (y se para al romperse), el cable tenso que cruje, la
# manta que sube y cae sobre el cable (golpe sordo de tela y el cable que vibra), el chasquido de la rotura, el cable con la
# manta que cae al asfalto, el latigazo del fantasma SIN MANTA (silbido y restallido) y el tachado. De assets/sfx: el motor
# de la autobomba al ralentí, el viento, los toques de los rótulos, los whoosh, los folios, el destello y la placa.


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

    def ruido(seed, d):
        return np.random.default_rng(seed).standard_normal(len(_t(d)))

    def pop(t0, pp=1.0, db=-26):                    # aparece un rótulo
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.001, 0.05)

    def tk(t0, db=-32):
        put(mono(tick(True)), t0, db, 0.05, 0.001, 0.02)

    # ---- tiempos de la escena (setupTimes en manta_real.js)
    sube0 = c["siempre"] + 0.04
    cae1 = c["peso"] + 0.05
    rompe = c["rompe"] + 0.03
    suelo = rompe + 0.5
    lat0 = c["y3"] - 0.22
    lat1 = lat0 + 0.72
    tt = np.arange(0, L, 0.05)

    # ---- el CABRESTANTE tira (motor eléctrico forzado, engranajes) hasta que el cable se rompe
    def motor_cab(d, seed):
        t = _t(d)
        rng = np.random.default_rng(seed)
        f = 190 - 60 * (1 - np.exp(-t / 0.55)) + 5 * np.sin(2 * np.pi * 3.1 * t) + 3 * np.sin(2 * np.pi * 7.7 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        m = np.tanh(2.2 * np.sin(ph)) * 0.5 + 0.22 * np.sin(2 * ph + 0.3) + 0.12 * np.sin(3 * ph)
        g = np.sin(7 * ph + 0.5 * np.sin(2 * np.pi * 23 * t)) * 0.16 * (0.7 + 0.3 * np.sin(2 * np.pi * 4.3 * t))
        w = rng.standard_normal(len(t))
        rasp = (_lp(w, 14) - _lp(w, 90)) * 0.9 * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t) ** 2)
        return (m + g + rasp) * np.minimum(1, t / 0.12) * np.minimum(1, (d - t) / 0.06)

    def crujido(d, seed, n):              # el cable de acero tenso: crujidos metálicos sueltos
        t = _t(d)
        rng = np.random.default_rng(seed)
        y = np.zeros(len(t))
        for _ in range(n):
            a = rng.uniform(0.05, d - 0.3)
            fr = rng.uniform(1700, 4200)
            u = np.clip(t - a, 0, None)
            y += np.sin(2 * np.pi * fr * u + 0.6 * np.sin(2 * np.pi * 37 * u)) * np.exp(-u / rng.uniform(0.02, 0.07)) * (t >= a) * rng.uniform(0.3, 1)
        return y

    def clack(seed, f=420, dec=0.03):
        t = _t(0.14); w = ruido(seed, 0.14)
        return (w - _lp(w, 4)) * np.exp(-t / 0.01) + np.sin(2 * np.pi * f * t) * np.exp(-t / dec) * 0.8

    def tanido(f0, d, seed):              # el cable que vibra (tañido metálico que se apaga)
        t = _t(d); w = ruido(seed, d)
        y = sum(a * np.sin(2 * np.pi * f0 * k * t * (1 + 0.002 * k)) * np.exp(-t / (d * 0.35 / k ** 0.5)) for k, a in ((1, 1.0), (2, 0.55), (3, 0.35), (5, 0.2)))
        return y + (w - _lp(w, 3)) * np.exp(-t / 0.006) * 0.6

    def sordo(seed, f=70, d=0.35):        # golpe sordo de tela pesada (la manta)
        t = _t(d); w = ruido(seed, d)
        return np.sin(2 * np.pi * f * t * (1 - 0.3 * t)) * np.exp(-t / 0.07) + _lp(w, 20) * np.exp(-t / 0.05) * 3.0

    def chasquido(seed):                  # el cable de acero se rompe: restallido, tañido agudo y un golpe grave
        t = _t(0.7); w = ruido(seed, 0.7)
        crack = (w - _lp(w, 2)) * np.exp(-t / 0.004) * 2.2 + (w - _lp(w, 6)) * np.exp(-t / 0.03) * 0.6
        ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / dd) * a for f, dd, a in ((1230, 0.18, 0.5), (2710, 0.1, 0.4), (4150, 0.06, 0.3), (640, 0.25, 0.35)))
        thump = np.sin(2 * np.pi * 85 * t * (1 - 0.4 * t)) * np.exp(-t / 0.05)
        return crack + ring + thump

    def restallido(seed):                 # el latigazo: chasquido seco muy corto
        t = _t(0.25); w = ruido(seed, 0.25)
        return (w - _lp(w, 2)) * np.exp(-t / 0.003) * 2.5 + np.sin(2 * np.pi * 150 * t) * np.exp(-t / 0.02) * 0.5

    d = rompe + 0.02
    put(mono(clack(10)), 0.0, -30, 0.12, 0.001, 0.05)
    put(mono(motor_cab(d, 20)), 0.0, -29, d, 0.001, 0.06)
    put(mono(crujido(d, 40, int(d * 2.5))), 0.1, -34, d, 0.01, 0.06)

    # ---- 1 · ¿POR QUÉ ESTA MANTA? (el «?»), CABLE, CABRESTANTE
    pop(0.03, 0.95, -25)
    pop(c["cable1"] - 0.08, 1.05); tk(c["cable1"] - 0.06)
    pop(c["cabrestante"] - 0.08, 1.12); tk(c["cabrestante"] - 0.06)

    # ---- 2 · la manta sube y cae sobre el cable: ALGO CON PESO · SOBRE EL CABLE · UNA MANTA
    pop(c["siempre"] - 0.12, 0.98, -27)
    put(_pitch(wh, 0.75), sube0, -33, 0.5, 0.02, 0.15)                    # la manta sube
    pop(c["algo"] - 0.1, 1.05, -26)
    put(_pitch(w2, 0.6), cae1 - 0.36, -34, 0.4, 0.02, 0.1)                # cae (el aire en la tela)
    put(mono(sordo(50)), cae1, -24, 0.35, 0.001, 0.12)                     # golpe sordo sobre el cable
    put(mono(tanido(165, 0.9, 51)), cae1, -31, 0.9, 0.001, 0.3)            # el cable se hunde y vibra
    pop(c["sobre"] - 0.08, 1.12, -27)
    pop(c["una2"] - 0.1, 1.0, -26); tk(c["una2"] - 0.08)

    # ---- 3 · SI SE ROMPE (chasquido; el motor se para) · CAE AL SUELO · SIN MANTA (latigazo) · CON MANTA ✓ · EFECTO LÁTIGO tachado
    pop(c["si3"] - 0.12, 0.9, -28)
    put(mono(chasquido(60)), rompe - 0.01, -21, 0.7, 0.0005, 0.25)
    put(mono(clack(61, 300, 0.05)), rompe + 0.05, -29, 0.14, 0.001, 0.05)
    put(_pitch(golpe, 0.7), rompe, -30, 0.4, 0.002, 0.2)
    put(_pitch(w2, 0.9), rompe + 0.02, -34, 0.4, 0.01, 0.1)                # el cable cae con la manta
    put(mono(sordo(62, 60, 0.4)), suelo, -23, 0.4, 0.001, 0.15)            # al asfalto
    for i, dt in enumerate((0.0, 0.07, 0.15, 0.26)):
        put(mono(clack(63 + i, 900 + 230 * i, 0.02)), suelo + dt, -31 - 2 * i, 0.12, 0.001, 0.05)
    pop(c["cae"] - 0.08, 1.05, -27)
    put(_pitch(wh, 1.35), lat0 - 0.02, -29, 0.6, 0.01, 0.15)               # el fantasma: silbido del latigazo
    put(mono(restallido(70)), lat0 + 0.5, -24, 0.25, 0.0005, 0.1)          # y restalla arriba
    tk(c["cae"] + 0.04)                                                     # CON MANTA ✓ (antes)
    pop(lat0, 0.85, -27)                                                    # SIN MANTA (después)
    pop(c["y3"] - 0.05, 1.15, -28)
    pop(c["efecto"] - 0.08, 0.9, -26)
    put(_pitch(golpe, 0.9), c["efecto"] + 0.12, -27, 0.4, 0.002, 0.2)       # ✕ y tachado
    put(mono(tick(False)), c["efecto"] + 0.15, -29, 0.05, 0.001, 0.02)

    # ---- 4 · ¿LO SABÍAS? · SÍ / NO
    pop(c["lo"] - 0.08, 0.95, -25)
    put(_pitch(toque, 1.1), c["lo"] - 0.06, -30, 0.4)
    pop(c["comenta"] - 0.1, 1.0, -27)
    pop(c["si4"] - 0.06, 1.15, -25); tk(c["si4"] - 0.04)
    pop(c["no4"] - 0.06, 0.95, -25); tk(c["no4"] - 0.04)

    # ---- 5–7 · el tocho de apuntes crece (folios) → la ficha del temario → ÉLITE BOMBEROS → 75 €/mes
    put(_pitch(wh, 0.7), c["todavia"] - 0.15, -33, 0.4, 0.01, 0.15)
    dt = max(0.6, c["nunca"] + 0.4 - c["todavia"])
    put("papeles", c["todavia"] - 0.1, -31, dt, 0.05, 0.3)
    pop(c["apuntes"] - 0.1, 0.9, -26)
    put(_pitch(golpe, 0.8), c["nunca"] - 0.04, -30, 0.4, 0.002, 0.2)
    put(_pitch(w2, 1.3), c["temario"] - 0.15, -31, 0.4, 0.01, 0.15)
    put("papeles", c["temario"] - 0.1, -30, 0.5, 0.01, 0.15)
    put("destello", c["marca"] - 0.12, -25, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.002, 0.25)
    for i, k in enumerate(("resumido", "organizado", "actualizado")):
        pop(c[k] - 0.06, 1.05 + 0.08 * i, -26); tk(c[k] - 0.04, -32)
    t = _t(0.9)
    ding = (np.sin(2 * np.pi * 1318.5 * t) + 0.4 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t / 0.25) * 0.5
    put(mono(ding), c["prueba"] - 0.06, -25, 0.9, 0.001, 0.3)
    pop(c["prueba"] - 0.06, 1.1, -24)
    put(_pitch(toque, 1.2), c["todo"] - 0.12, -28, 0.4)
    pop(c["minuto"] - 0.08, 1.15, -26)
    pop(c["pdf"] - 0.1, 1.25, -25); tk(c["pdf"] - 0.08, -31)

    # ---- el AMBIENTE: viento a rachas, algún pájaro lejos y la autobomba al ralentí (baja en la venta)
    w = np.random.default_rng(3).standard_normal(int(L * SR))
    tw = np.arange(len(w)) / SR
    racha = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tw + 1.3) * np.sin(2 * np.pi * 0.047 * tw + 0.4)
    viento = caja(w, 160) * 6.0 * racha + (w - caja(w, 9)) * 0.05 * racha ** 2
    kv = 1 - 0.5 * sm(c["todavia"] - 0.2, c["todavia"] + 0.6, tt)
    _put(amb, _env(_to(mono(viento), -36), list(zip(tt, kv))), 0.0)
    rngp = np.random.default_rng(8)
    for tp in (1.3, 4.1, 8.6, 13.0, 17.6, 20.2, 25.5):
        t = _t(0.5)
        y = np.zeros(len(t))
        for j in range(int(rngp.integers(2, 5))):
            a = j * rngp.uniform(0.07, 0.11)
            u = np.clip(t - a, 0, None)
            f0 = rngp.uniform(3000, 4600)
            y += np.sin(2 * np.pi * (f0 * u + 9000 * u * u)) * np.exp(-u / 0.025) * (t >= a)
        put(mono(y), tp, -42, 0.5, 0.002, 0.1, track=amb)
    _put(amb, _env(_to(_loop(_load("motor"), L), -41), list(zip(tt, 0.8 * kv))), 0.0)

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
