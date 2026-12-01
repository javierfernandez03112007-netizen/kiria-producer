"""Efectos de «10 normas que caen en el examen» (los ejecuta compose.py con sus funciones: _load, _to, _put, _tramo, _onset,
_pitch, _loop, _env, hiss, tick, boom, blip, at, Q, END, WORDS…). Tiempos como en web/normas.js:
fuera, el parque de bomberos de día (la calle, la autoescala al ralentí, la radio de la nave); la bota y su etiqueta; cada
norma «se enciende» con una nota que sube de tono (1 → 10) y el golpe del rótulo; la escalera: el hidráulico que gira y sube
a la vez (14043) y luego por pasos, tres arranques (14044); la tapa del hidrante, el racor que encaja, el agua del depósito;
la lista de las diez, el «guárdalo» y la placa de Élite Bomberos."""


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    tic, bub, nota, toque, golpe = _onset(_load("tic")), _onset(_load("burbuja")), _onset(_load("nota")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    fin = c["cuantas"]

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # fuera, todo el vídeo: la calle, la autoescala al ralentí y la radio de la nave
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -34, END, 0.3, 0.6, track=amb)
    put(_loop(_load("motor"), END + 0.5), c["unica"] - 0.2, -39, fin - c["unica"] + 0.2, 0.5, 0.6, track=amb)
    put("radio", 2.2, -36, 1.6, 0.05, 0.3, track=amb)
    put("radio", c["n7"] - 0.3, -37, 1.4, 0.05, 0.3, track=amb)
    # el gancho: la bota y la lupa que enseña su número
    put(_pitch(_load("destello"), 1.1), c["numero"] - 0.2, -24, 0.7, 0.002, 0.25)
    put(_pitch(nota, 1.0), c["numero"] - 0.05, -27, 0.6)
    put(_pitch(golpe, 0.7), c["examen"] - 0.03, -25, 0.5, 0.002, 0.3)
    # «y no es la única»: se abre el plano (y «10 NORMAS»)
    put(w2, c["unica"] - 0.15, -25, 0.9, 0.02, 0.3)
    put(_pitch(toque, 0.9), c["unica"] + 0.05, -27, 0.5)
    put(_pitch(_load("flip"), 1.0), c["diez"] - 0.1, -27, 0.4)
    # cada norma: el rótulo que entra (golpe + nota que sube de tono) y el «ping» del objeto
    for i in range(1, 11):
        t0 = c["n%d" % i]
        put(_pitch(wh, 1.3), t0 - 0.2, -31, 0.35, 0.01, 0.1)
        put(_pitch(nota, 1.0 * 1.06 ** (i - 1)), t0 - 0.03, -27, 0.55)
        put(_pitch(golpe, 1.2), t0 - 0.02, -29, 0.25, 0.002, 0.12)
        put(_pitch(bub, 1.0 + 0.05 * i), t0 + 0.15, -29, 0.14, 0.001, 0.05)
        put(_pitch(tic, 1.5), t0 + 0.12, -31, 0.08)
    # la escalera: el hidráulico (motor agudo + siseo); 14043, un solo movimiento largo; 14044, tres arranques
    L = END + 0.5
    nL = int(L * sfx.SR)
    hyd = _to(_pitch(_loop(_load("motor"), L * 1.6), 1.6)[:nL], -29)
    hs = _to(mono(hiss(L, 7)), -38)[:nL]
    m = min(len(hyd), len(hs)); hyd = hyd[:m] + hs[:m]
    a0, a1 = c["n1"] + 0.1, c["n1"] + 0.1 + max(0.8, c["n2"] - c["n1"] - 0.35)
    d = max(1.2, c["n3"] - c["n2"] - 0.25); q = d / 3
    env = [(0, 0), (a0, 0), (a0 + 0.15, 1), (a1 - 0.15, 1), (a1, 0)]
    for k in range(3):
        b0 = c["n2"] + k * q
        env += [(b0, 0), (b0 + 0.08, 1), (b0 + 0.8 * q - 0.08, 1), (b0 + 0.8 * q, 0)]
    env += [(L, 0)]
    _put(out, _env(hyd, env), 0.0)
    for k in range(3):
        put(_pitch(_load("rele"), 1.4), c["n2"] + k * q - 0.02, -27, 0.2, 0.001, 0.08)
        put(_pitch(golpe, 1.5), c["n2"] + k * q + 0.8 * q - 0.02, -31, 0.2, 0.002, 0.1)
    # el hidrante bajo tierra (la tapa de hierro) y el de columna (un golpe metálico)
    put(_pitch(golpe, 0.55), c["n3"] + 0.05, -26, 0.5, 0.002, 0.3)
    put(_pitch(_load("llave"), 0.8), c["n4"] + 0.1, -28, 0.5, 0.003, 0.2)
    # la máscara (la goma) y las botas (dos pasos)
    put(_pitch(toque, 0.75), c["n5"] + 0.1, -29, 0.4)
    put("pasos", c["n6"] + 0.05, -30, 0.6, 0.01, 0.2)
    # el racor que encaja y el agua del depósito con su bomba
    put("llave", c["n7"] + 0.08, -24, 0.6, 0.003, 0.2)
    put(_loop(_load("agua"), 3.0), c["n8"] - 0.1, -31, c["n9"] - c["n8"], 0.2, 0.4)
    put(_pitch(_load("motor"), 0.8), c["n8"] - 0.1, -35, c["n9"] - c["n8"], 0.3, 0.4)
    # los guantes aislantes junto al cuadro (un zumbido eléctrico) y la lanza (la maneta)
    put(mono(blip(100, 100, max(0.5, c["n10"] - c["n9"] - 0.2))), c["n9"], -37, c["n10"] - c["n9"] - 0.2, 0.2, 0.3)
    put(_pitch(_load("llave"), 1.3), c["n10"] + 0.15, -26, 0.4, 0.003, 0.15)
    # ¿cuántas te sabías? las diez en lista, y «comenta»
    put(_pitch(wh, 0.7), fin - 0.3, -26, 0.9)
    put(_pitch(_load("destello"), 1.2), fin - 0.05, -26, 0.6, 0.002, 0.2)
    for k in range(10):
        put(_pitch(bub, 1.0 + 0.06 * k), fin + 0.05 * k, -31, 0.1, 0.001, 0.04)
    put(_pitch(toque, 1.2), c["comenta"] - 0.03, -26, 0.4)
    # ¡guárdalo! y la placa de Élite Bomberos
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    put("logro", c["compartir"] + 0.1, -24, 0.9, 0.005, 0.3)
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
