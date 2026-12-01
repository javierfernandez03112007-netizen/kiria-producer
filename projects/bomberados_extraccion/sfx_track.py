# Efectos de «¿Por qué tardan 20 minutos… o solo uno?» (los planes de extracción). Lo ejecuta compose.py (sfx_any) con sus
# funciones: _load, _to, _put, _tramo, _onset, _pitch, _loop, _env, hiss, tick, boom, blip, monitor_beep, stamp_hit, at, Q, END,
# WORDS, sfx, np. Tiempos como en web/extraccion.js (setupTimes).


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    fin = c["compartir"] - 0.25
    tic, bub, nota, toque, golpe = _onset(_load("tic")), _onset(_load("burbuja")), _onset(_load("nota")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # los tramos (como en extraccion.js)
    s1, s2, s3, s4, s5, s6, s7 = c["si3"] - 0.15, c["si4"] - 0.25, c["si5"] - 0.2, c["y6"] - 0.15, c["cuanto"] - 0.1, c["duele"] - 0.3, c["compartir"] - 0.1
    E = dict(c0=c["quince"] - 0.25, c1=c["quitan"] - 0.1, f0=c["techo"] - 0.12, f1=c["techo"] + 0.68, b0=c["sacan"] - 0.08, b1=c["recto"] + 0.08,
             r0=c["recto"], o0=c["tabla"] - 0.1, o1=c["cuidarle"] + 0.35)
    k0, k1 = c["empeora"] + 0.05, s4 - 0.3
    kk = (k1 - k0) / (E["o1"] - E["c0"])
    C = {key: k0 + (v - E["c0"]) * kk for key, v in E.items()}
    M = dict(d0=c["puerta"] - 0.4, p0=c["puerta"] - 0.1, g0=c["sin"] + 0.02, g1=c["sin"] + 0.42, cpr=c["primero"] - 0.05)
    # fondo: carretera al aire libre, la autobomba al ralentí, la radio, una sirena lejos y el vapor del radiador
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -38, fin, 0.3, 0.6, track=amb)
    put(_loop(_load("motor"), END + 0.5), 0.0, -41, fin, 0.4, 0.6, track=amb)
    put(_loop(_load("vapor"), END + 0.5), 0.0, -40, s5, 0.3, 0.6, track=amb)
    put("sirena", 0.3, -39, 3.0, 0.5, 0.8, track=amb)
    put("radio", 5.8, -35, 1.6, 0.05, 0.3, track=amb)
    put("radio", 26.9, -36, 1.4, 0.05, 0.3, track=amb)
    # los intermitentes de emergencia del coche (tic-tac suave, 1,6 por segundo) mientras se trabaja en él
    k = 0.2
    while k < s5:
        put(_pitch(tic, 0.8), k, -37, 0.06, 0.001, 0.02, track=amb)
        k += 0.625
    # el gancho: el cronómetro (20:00) y el salto a 01:00
    put(_pitch(golpe, 0.55), c["veinte"] - 0.02, -20, 0.6, 0.002, 0.3)
    put(mono(boom(0.9, 55)), c["veinte"] - 0.01, -20, 0.9, 0.002, 0.4)
    put(_pitch(_load("destello"), 1.1), c["veinte"], -25, 0.6, 0.002, 0.2)
    put(_loop(_load("reloj"), 5.0), c["veinte"] + 0.1, -31, c["uno1"] - c["veinte"] - 0.1, 0.05, 0.1)
    put(_pitch(wh, 1.2), c["uno1"] - 0.3, -26, 0.5)
    put(_pitch(_load("flip"), 1.1), c["uno1"] - 0.05, -23, 0.4)
    put(_pitch(_load("alarma"), 1.0), c["uno1"] + 0.02, -31, 0.6, 0.01, 0.3)
    # ¿cómo está? el chequeo por la ventanilla
    for i in range(3):
        put(_pitch(bub, 1.0 + 0.15 * i), c["depende"] - 0.07 + 0.4 * i, -25, 0.14, 0.001, 0.05)
    put(_pitch(toque, 0.9), c["el"] + 0.1, -29, 0.4)
    # autoextracción: el plan, la puerta, los pasos
    put(_pitch(_load("logro"), 1.5), s1 + 0.08, -27, 0.6, 0.005, 0.25)
    put(_pitch(golpe, 1.5), c["salir"] - 0.15, -29, 0.25, 0.002, 0.1)
    put(_pitch(w2, 1.3), c["salir"] - 0.05, -30, 0.5)
    put("pasos", c["sale"] - 0.1, -30, s2 - c["sale"], 0.05, 0.2)
    # los rebobinados entre plan y plan (y antes de la pregunta)
    for t0 in (s2, s3, s4, s6):
        put(wh[::-1].copy(), t0 - 0.42, -25, 0.5, 0.02, 0.05)
        put(_pitch(_load("glitch"), 0.8), t0 - 0.03, -28, 0.16, 0.001, 0.05)

    def plan(P, w0, w1, rapido):        # estable (o crítico, comprimido): cronómetro acelerado, la cizalla, el techo, la tabla
        put(_pitch(_load("logro"), 1.3 if not rapido else 1.45), w0 - 0.05, -27, 0.6, 0.005, 0.25)
        put(_pitch(_loop(_load("reloj_rapido"), 12), 1.0 if not rapido else 1.35), w0 + 0.1, -32, w1 - w0, 0.05, 0.2)
        put(_pitch(_loop(_load("motor"), 8), 1.9), P["c0"], -31, P["c1"] - P["c0"] + 0.2, 0.08, 0.2)          # la bomba de la cizalla
        cm = (P["c0"] + P["c1"]) / 2
        for tc in (P["c0"] + (cm - P["c0"]) * 0.6, cm + (P["c1"] - cm) * 0.6):
            put(_pitch(golpe, 0.75), tc, -24, 0.35, 0.002, 0.2)
            put(mono(stamp_hit()), tc + 0.02, -27, 0.25, 0.001, 0.1)
        put(_pitch(w2, 0.9 if not rapido else 1.2), P["f0"], -27, 0.7)
        put(_pitch(golpe, 0.6), P["f1"] - 0.06, -22, 0.5, 0.002, 0.3)                                        # el techo cae sobre el capó
        put(_pitch(_load("flip"), 0.8), P["b0"], -28, 0.35)
        put(mono(hiss(P["o1"] - P["o0"] + 0.2, 7)), P["o0"], -34, P["o1"] - P["o0"], 0.05, 0.15)              # la tabla que se desliza
        put(_pitch(toque, 1.1), P["o1"] - 0.05, -28, 0.4)

    plan(E, c["si4"], c["columna"] + 0.45, False)
    put(_pitch(nota, 1.25), c["columna"] - 0.03, -25, 0.6)
    plan(C, c["si5"], k1 + 0.1, True)
    # emergencia: el monitor (pitidos que se paran), la puerta, al suelo, la reanimación
    put(_pitch(_load("logro"), 1.1), s4 + 0.05, -26, 0.6, 0.005, 0.25)
    put(_pitch(_loop(_load("reloj_rapido"), 8), 0.9), c["y6"] + 0.1, -33, c["viva"] + 0.35 - c["y6"], 0.05, 0.2)
    k = c["y6"] + 0.2
    while k < c["tres"] - 0.2:
        put(mono(monitor_beep()), k, -27, 0.14, 0.001, 0.04)
        k += 0.7
    tt = np.arange(int(1.6 * sfx.SR)) / sfx.SR
    flat = np.sin(2 * np.pi * 1320 * tt) * 0.3
    put(mono(flat), c["tres"], -29, 1.6, 0.01, 0.5)
    put(_pitch(golpe, 1.2), M["d0"], -24, 0.35, 0.002, 0.15)
    put(_pitch(w2, 1.1), M["d0"] + 0.05, -27, 0.5)
    put(_pitch(wh, 0.9), M["p0"], -26, 0.6)
    put(_pitch(golpe, 0.5), M["g1"] - 0.12, -23, 0.5, 0.002, 0.3)
    put(mono(stamp_hit()), c["primero"] - 0.02, -21, 0.25, 0.001, 0.1)
    put(_pitch(_load("destello"), 0.9), c["primero"], -26, 0.6, 0.002, 0.2)
    k = M["cpr"] + 0.1
    while k < s5 + 0.3:
        put(_pitch(golpe, 0.35), k, -33, 0.15, 0.002, 0.08)
        k += 1 / 1.8
    # el resumen: cuanto peor está… más rápido lo sacan
    put(_pitch(wh, 0.8), c["cuanto"] - 0.35, -27, 0.7)
    for i in range(4):
        put(_pitch(bub, 0.9 + 0.12 * i), c["cuanto"] + 0.15 * i, -26, 0.14, 0.001, 0.05)
    put(_pitch(nota, 1.1), c["peor"] - 0.03, -27, 0.5)
    put(_pitch(_load("destello"), 1.25), c["rapido"] - 0.02, -23, 0.6, 0.002, 0.2)
    # la pregunta: le duele el cuello, pero respira bien y habla
    for kk2, p in (("cuello", 0.85), ("respira", 1.15), ("habla", 1.3)):
        put(_pitch(bub, p), c[kk2] - 0.07, -25, 0.14, 0.001, 0.05)
    for kk2, p in (("uno3", 1.0), ("diez2", 1.15), ("veinte3", 1.3)):
        put(_pitch(bub, p), c[kk2] - 0.12, -23, 0.14, 0.001, 0.05)
        put(_pitch(tic, 1.6), c[kk2] - 0.1, -27, 0.08)
    put(_pitch(nota, 1.0), c["comenta"] - 0.03, -26, 0.6)
    # compartir y la venta (Bomberados)
    put(_pitch(wh, 0.7), s7 - 0.2, -27, 0.9)
    for kk2 in ("compartir", "marca", "prueba"):
        put("destello", c[kk2] - 0.04, -24, 0.6, 0.002, 0.2)
    put("whoosh2", fin - 0.1, -28, 0.6)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
    put(_loop(_load("ciudad"), END + 0.5), fin, -39, END - fin, 0.4, 0.3, track=amb)
    sp = np.zeros(N2 // 480 + 1)
    for w in WORDS:
        sp[int((w["start"] - 0.06) * 100):int((w["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / sfx.SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
