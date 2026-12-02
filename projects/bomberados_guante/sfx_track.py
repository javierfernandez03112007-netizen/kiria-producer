"""Efectos de «¿Por qué el bombero infla un guante?» (los ejecuta compose.py con sus funciones: _load, _to, _put, _tramo,
_onset, _pitch, _loop, _env, hiss, tick, boom, blip, at, Q, END, WORDS…). Tiempos como en web/guante.js: la calle con la
autobomba al ralentí, la radio y los intermitentes del coche; el aire que entra en el guante al enrollar el puño (y otra vez
antes de usarlo); el siseo del agujerito (se apaga cuando deja de desinflarse); el zumbido de alta tensión en los cables
naranjas; las tarjetas A/B/C, «comenta», la norma, el avión de papel y la placa de Élite Bomberos."""


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    tic, bub, nota, toque, golpe = _onset(_load("tic")), _onset(_load("burbuja")), _onset(_load("nota")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # la calle: tráfico parado, la autobomba al ralentí, una sirena lejos, la radio y los intermitentes del coche
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -34, END, 0.3, 0.6, track=amb)
    put(_loop(_load("motor"), END + 0.5), 0.0, -38, END, 0.3, 0.6, track=amb)
    put("sirena", 0.3, -40, 3.5, 0.6, 1.0, track=amb)
    put("radio", 4.2, -36, 1.5, 0.05, 0.3, track=amb)
    put("radio", c["antes"] - 1.2, -37, 1.2, 0.05, 0.3, track=amb)
    for k in range(int(END / 0.625)):
        put(_pitch(_load("rele"), 1.8), 0.05 + 0.625 * k, -42, 0.08, 0.001, 0.03, track=amb)
    # el guante se hincha (aire que entra mientras enrolla el puño), con un roce de goma al final
    put(_pitch(_load("aire"), 1.25), 0.0, -26, c["inflar"] + 0.5, 0.05, 0.25)
    put(_pitch(toque, 0.7), c["inflar"] + 0.05, -27, 0.4)
    put(_pitch(nota, 1.2), c["porque"] - 0.03, -27, 0.6)
    # la etiqueta (1.000 V) y el agujerito: un siseo fino que se apaga cuando deja de desinflarse
    put(_pitch(golpe, 1.2), c["mil"] - 0.02, -28, 0.3, 0.002, 0.12)
    put(_pitch(_load("destello"), 1.2), c["mil"] - 0.05, -28, 0.5, 0.002, 0.2)
    leak0, leak1 = c["agujerito"] + 0.1, c["agujerito"] + 0.1 + max(0.6, c["nada"] - c["agujerito"] + 0.4)
    put(mono(hiss(leak1 - leak0 + 0.3, 11)), leak0, -33, leak1 - leak0, 0.1, 0.25)
    put(_pitch(golpe, 0.6), c["nada"] - 0.02, -25, 0.5, 0.002, 0.3)
    # el viaje al coche y los cables naranjas: el zumbido de la alta tensión
    put(_pitch(w2, 0.9), c["nada"] + 0.1, -27, 0.9, 0.02, 0.3)
    hum0, hum1 = c["cables"] - 0.1, c["poreso"] - 0.1
    put(mono(blip(100, 100, hum1 - hum0)), hum0, -33, hum1 - hum0, 0.2, 0.3)
    put(mono(blip(150, 150, hum1 - hum0)), hum0, -38, hum1 - hum0, 0.2, 0.3)
    put(_pitch(_load("rele"), 1.0), c["ochocientos"] - 0.05, -25, 0.3, 0.001, 0.1)
    put(_pitch(golpe, 0.8), c["ochocientos"] + 0.02, -27, 0.4, 0.002, 0.2)
    # vuelta al bombero: infla el otro guante y lo acerca a la cara
    put(_pitch(w2, 1.0), c["poreso"] + 0.1, -28, 0.8, 0.02, 0.3)
    put(_pitch(_load("aire"), 1.3), c["antes"] - 0.3, -27, c["infla"] - c["antes"] + 0.5, 0.05, 0.25)
    put(_pitch(nota, 1.1), c["infla"] - 0.03, -26, 0.6)
    # la pregunta: el guante que pierde un poquito de aire; las tres tarjetas y «comenta»
    put(mono(hiss(c["comenta"] - c["pierde"] + 0.8, 13)), c["pierde"], -37, c["comenta"] - c["pierde"] + 0.5, 0.2, 0.3)
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -24, 0.14, 0.001, 0.05)
        put(_pitch(tic, 1.6), c[kk] - 0.1, -28, 0.08)
    put(_pitch(toque, 1.2), c["comenta"] - 0.03, -26, 0.4)
    # la norma (la etiqueta otra vez) y «cae en el examen»
    put(_pitch(_load("flip"), 1.0), c["une"] - 0.15, -27, 0.4)
    put(_pitch(nota, 1.3), c["une"] - 0.03, -26, 0.6)
    put(_pitch(golpe, 1.0), c["examen"] - 0.03, -26, 0.4, 0.002, 0.2)
    # ¡mándaselo! (el avión de papel) y la placa de Élite Bomberos
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    av = _onset(_load("avion"))
    put(av, c["compartir"] + 0.1, -28, 0.9, 0.02, 0.15)
    put("whoosh2", c["marca"] - 0.4, -28, 0.6)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
    # la voz por encima: el ambiente baja mientras se habla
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
