# Efectos de «Las cuatro puertas abiertas… y sigue atrapado» (niveles de atrapamiento). Lo ejecuta compose.py (sfx_any) con sus
# funciones: _load, _to, _put, _tramo, _onset, _pitch, _loop, boom, stamp_hit, monitor_beep, at, Q, END, sfx, np.
# Tiempos como en web/atrapamiento.js (setupTimes: tramos s1…s7, rayos X, puertas, candados, salpicadero).


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    L = lambda n: _onset(_load(n))   # noqa: E731

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    s1, s2, s3, s4, s5, s6, s7 = (c["atrapado2"] - 0.15, c["mecanico"] - 0.15, c["fisico1"] - 0.15, c["fisico2"] - 0.15,
                                  c["poreso"] - 0.15, c["pie"] - 0.25, c["compartir"] - 0.1)
    golpe, wh, w2, flip, tic = L("golpe"), L("whoosh"), L("whoosh2"), L("flip"), L("tic")
    # fondo: carretera, la autobomba al ralentí, el vapor del radiador, una sirena lejos y la radio
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -38, s7, 0.3, 0.6, track=amb)
    put(_loop(_load("motor"), END + 0.5), 0.0, -41, s7, 0.4, 0.6, track=amb)
    put(_loop(_load("vapor"), END + 0.5), 0.0, -41, s5, 0.3, 0.6, track=amb)
    put("sirena", 0.3, -39, 3.2, 0.5, 0.8, track=amb)
    put("radio", 6.2, -36, 1.5, 0.05, 0.3, track=amb)
    k = 0.2
    while k < s7:                                                    # los intermitentes de emergencia
        put(_pitch(tic, 0.8), k, -37, 0.06, 0.001, 0.02, track=amb)
        k += 0.625
    # gancho: el golpe del accidente, cristales; ATRAPADO; ¿CÓMO?
    put(_pitch(golpe, 0.5), 0.02, -19, 0.8, 0.002, 0.4)
    put(mono(boom(1.0, 50)), 0.02, -20, 1.0, 0.002, 0.5)
    put("cristales", 0.08, -27, 1.2, 0.005, 0.4)
    put("alarma", c["atrapado"] - 0.02, -30, 0.6, 0.01, 0.25)
    put(mono(stamp_hit()), c["atrapado"], -22, 0.3, 0.001, 0.1)
    put(mono(stamp_hit()), c["como"] + 0.05, -20, 0.4, 0.001, 0.12)
    put(mono(boom(0.6, 70)), c["como"] + 0.05, -26, 0.6, 0.002, 0.3)
    # qué es: no puede salir solo; tres tipos (las tres tarjetas)
    put(_pitch(L("toque"), 0.9), c["salir"] - 0.08, -25, 0.4)
    for i in range(3): put(_pitch(flip, 1.0 + 0.12 * i), c["tres"] - 0.05 + 0.12 * i, -25, 0.35)
    # mecánico: portazos, los candados, el tirón que no abre, SIN SALIDA
    for i in range(4): put(_pitch(golpe, 1.1 + 0.08 * i), s2 + 0.33 + 0.04 * i, -21 - 2 * i, 0.35, 0.002, 0.15)
    put(_pitch(w2, 1.1), s2 + 0.05, -29, 0.4)
    for i in range(4): put(_pitch(L("llave"), 1.2 + 0.05 * i), c["bloqueadas"] - 0.2 + 0.08 * i, -26, 0.25, 0.002, 0.08)
    for k2 in range(5): put(_pitch(golpe, 1.8 + 0.1 * (k2 % 2)), c["bloqueadas"] - 0.3 + 0.15 * k2, -30, 0.12, 0.001, 0.05)
    put(mono(stamp_hit()), c["salida"], -20, 0.4, 0.001, 0.12)
    put(mono(boom(0.7, 60)), c["salida"], -24, 0.7, 0.002, 0.3)
    # rayos X: barrido al entrar y salir, latido mientras dura
    for t0 in (s3, s5, c["pie"] - 0.05, c["abren"] - 0.05):
        put(_pitch(wh, 1.3), t0 - 0.15, -27, 0.45)
        put(_pitch(L("glitch"), 1.0), t0 + 0.05, -29, 0.16, 0.001, 0.05)
        put(_pitch(L("destello"), 1.2), t0 + 0.08, -30, 0.5)
    put(_loop(_load("latido"), 12.0), s3 + 0.2, -31, s5 - s3 - 0.3, 0.2, 0.3)
    put(_loop(_load("latido"), 4.0), c["pie"] + 0.1, -31, c["abren"] - c["pie"] - 0.2, 0.2, 0.2)
    put(mono(monitor_beep()), c["lesiones"] - 0.02, -27, 0.4, 0.002, 0.1)
    put("fallo", c["lesiones"] + 0.1, -28, 0.6, 0.005, 0.2)
    # físico 2: el salpicadero se hunde sobre las piernas; y el peatón por fuera
    put(_pitch(golpe, 0.65), c["atrapa"] - 0.2, -21, 0.7, 0.002, 0.3)
    put(_pitch(L("cristales"), 0.8), c["atrapa"] - 0.15, -30, 0.6, 0.005, 0.2)
    put(mono(monitor_beep()), c["piernas"] - 0.02, -27, 0.4, 0.002, 0.1)
    put(_pitch(w2, 0.9), c["pilla"] - 0.5, -27, 0.6)
    put("fallo", c["pilla"] + 0.05, -28, 0.6, 0.005, 0.2)
    # por eso: Y SIGUE ATRAPADO
    put(_pitch(wh, 0.9), s5 + 0.05, -26, 0.7)
    put(mono(stamp_hit()), c["seguir"], -20, 0.4, 0.001, 0.12)
    put(mono(boom(0.8, 55)), c["seguir"], -23, 0.8, 0.002, 0.35)
    # la pregunta: el pedal, la puerta que se abre, A · B · C, ¡comenta!
    put(_pitch(golpe, 1.4), c["pedal"] - 0.05, -27, 0.3, 0.002, 0.1)
    put(_pitch(L("llave"), 0.9), c["abren"] - 0.15, -26, 0.3, 0.002, 0.1)
    put(_pitch(w2, 1.0), c["abren"] - 0.05, -28, 0.6)
    for i, k3 in enumerate(("qmec", "qf1", "qf2")): put(_pitch(flip, 1.0 + 0.1 * i), c[k3] - 0.08, -24, 0.4)
    put(_pitch(L("nota"), 1.1), c["comenta"] - 0.03, -26, 0.7)
    # compartir y la venta
    put(_pitch(w2, 1.2), c["compartir"] - 0.05, -27, 0.8)
    put("marca", c["marca"] - 0.03, -23, 1.2, 0.002, 0.3)
    put(_pitch(L("logro"), 1.1), c["prueba"] - 0.03, -25, 0.9, 0.005, 0.3)
    sp = np.zeros(N2)
    try:                                                             # el fondo baja cuando habla
        for w in WORDS: sp[int(w["start"] * sfx.SR):int(w["end"] * sfx.SR)] = 1
    except Exception:
        pass
    k = int(0.15 * sfx.SR); sp = np.convolve(sp, np.ones(k) / k, "same")
    out += amb * (1 - 0.45 * sp)[:, None]
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
