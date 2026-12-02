# Efectos de «¿Y este lo saca solo?» (maniobra de Rautek). compose.py ejecuta este archivo con sus funciones (_load, _to, _put,
# _tramo, _onset, _pitch, _loop, at, Q, END, WORDS…) y llama a sfx_track(path). Instantes como en web/rautek.js (setupTimes).


def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    fin = c["compartir"] - 0.25
    s1, s2, s3, s4 = c["es2"] - 0.15, c["uno"] - 0.2, c["no8"] - 0.15, c["cuando"] - 0.2
    out0 = c["fuera"] - 0.15
    bub, toque = _onset(_load("burbuja")), _onset(_load("toque"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # la carretera: tráfico parado, el motor de la autobomba al fondo y una sirena lejos, todo el vídeo
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -36, END, 0.3, 0.5, track=amb)
    put(_loop(_load("motor"), END + 0.5), 0.0, -40, fin, 0.4, 0.5, track=amb)
    put("sirena", 0.3, -42, 6.0, 0.8, 1.5, track=amb)
    # el capó ardiendo: en el gancho, desde «arde» y en los pasos (no en la pregunta)
    fuego = _loop(_load("fuego"), END + 0.5)
    put(fuego, 0.0, -31, s1 + 0.05, 0.05, 0.15, track=amb)
    put("whoosh2", c["arde"] - 0.2, -27, 0.7)
    put(fuego, c["arde"] - 0.1, -30, s4 - c["arde"], 0.3, 0.3, track=amb)
    # el gancho: el arrastre por el asfalto y el rótulo
    put("pasos", 0.0, -32, s1 - 0.3, 0.05, 0.3)
    put("golpe", c["este"] - 0.05, -31, 0.4, 0.002, 0.2)
    put(toque, c["mandibula"] - 0.05, -27, 0.3)
    # Rautek y sus tres casos
    put("golpe", c["rautek"] - 0.05, -27, 0.6, 0.002, 0.2)
    put("tension", c["otra"] - 0.1, -38, s2 - c["otra"] + 0.1, 0.3, 0.4, track=amb)
    put("caida", c["caer"] - 0.05, -32, 0.7, 0.01, 0.25)
    put("latido", c["corazon"] - 0.4, -30, 0.9, 0.02, 0.4)
    # los cuatro pasos: un toque por paso y el roce de la ropa / el agarre
    for i, k in enumerate(("uno", "dos", "tres", "cuatro")):
        put(_pitch(toque, 1.0 + 0.08 * i), c[k] - 0.08, -27, 0.3)
    put("papeles", c["piernas"] - 0.2, -36, 0.5, 0.02, 0.2)
    put("papeles", c["axilas"] - 0.2, -35, 0.5, 0.02, 0.2)
    put("golpe", c["antebrazo"] - 0.05, -36, 0.3, 0.002, 0.15)
    put("golpe", c["mandibula2"] - 0.05, -34, 0.3, 0.002, 0.15)
    # ¡y fuera!: el tirón y el arrastre
    put("whoosh", out0 - 0.1, -28, 0.5)
    put("pasos", out0, -30, 1.7, 0.02, 0.3)
    put("golpe", c["rapida"] - 0.05, -27, 0.6, 0.002, 0.2)
    # la pregunta y la venta
    for k in ("a", "b", "c"):
        put(bub, c[k] - 0.05, -27, 0.14, 0.001, 0.05)
    for k in ("compartir", "marca"):
        put("destello", c[k] - 0.04, -24, 0.6, 0.002, 0.2)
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
