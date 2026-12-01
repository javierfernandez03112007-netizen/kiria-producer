# Efectos de «¿Sabrías cuál es cuál?» (seis camillas). compose.py ejecuta este archivo con sus funciones (_load, _to, _put,
# _tramo, _onset, _pitch, _loop, _env, hiss, tick, boom, blip, at, Q, END, WORDS…) y llama a sfx_track(path).
# Tiempos como en web/camillas.js: tramos s1…s8 a partir de los cues; cada sonido acaba cuando acaba su imagen.
def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    tic, bub, nota, toque, golpe = _onset(_load("tic")), _onset(_load("burbuja")), _onset(_load("nota")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    s = {1: c["nido"] - 0.2, 2: c["nest"] - 0.2, 3: c["neil"] - 0.2, 4: c["jota"] - 0.2, 5: c["palas"] - 0.2, 6: c["tablero"] - 0.2,
         7: c["herido"] - 0.25, 8: c["compartir"] - 0.1}
    fin = c["compartir"] - 0.25
    L = END + 0.5

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # ambiente: en el barranco, viento y el río; en la carretera (jota, palas, tablero), la autobomba al ralentí, la radio y la calle
    bar = [(0, 1), (s[4] - 0.3, 1), (s[4] + 0.4, 0), (s[7] - 0.4, 0), (s[7] + 0.3, 1), (L, 1)]
    car = [(0, 0.35), (s[4] - 0.4, 0.35), (s[4] + 0.3, 1), (s[7] - 0.3, 1), (s[7] + 0.4, 0.35), (L, 0.35)]
    _put(amb, _env(_to(_loop(_load("agua"), L), -33), bar), 0.0)
    _put(amb, _env(_to(_loop(_load("aire"), L), -35), bar), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -37), car), 0.0)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -37), car), 0.0)
    put("radio", s[4] + 0.6, -33, 1.5, 0.05, 0.3, track=amb)
    put("sirena", s[6] + 0.3, -40, 2.4, 0.6, 0.8, track=amb)
    # el gancho: la cuerda que tira de la nido (el carraqueo del torno) mientras sube, hasta que acaba su tramo
    put(_loop(_load("reloj_rapido"), s[2] + 1), 0.0, -31, s[2], 0.05, 0.2)
    # los seis iconos con «?» y cada nombre al decirlo
    for i in range(6):
        put(_pitch(bub, 0.9 + 0.08 * i), c["camillas"] + 0.07 * i, -27, 0.14, 0.001, 0.05)
    for i, k in enumerate(("nido", "nest", "neil", "jota", "palas", "tablero")):
        put(_pitch(nota, 0.9 + 0.06 * i), c[k] - 0.03, -26, 0.6)
    # transiciones del dron (un barrido al cambiar de rescate)
    for k in (2, 3, 4, 5, 6, 7, 8):
        put(w2 if k % 2 else wh, s[k] - 0.15, -29, 0.8, 0.02, 0.3)
    # NIDO: 200 kg, vertical/horizontal (se tumba), los flotadores
    put(_pitch(golpe, 0.7), c["kilos"] - 0.02, -27, 0.5, 0.002, 0.3)
    put(_pitch(toque, 1.2), c["vertical1"] - 0.04, -28, 0.4)
    put(_pitch(_load("flip"), 0.9), c["horizontal"] - 0.1, -27, 0.5)
    put(_pitch(golpe, 1.3), c["flotadores"] + 0.05, -26, 0.4, 0.002, 0.2)
    put(_pitch(golpe, 1.5), c["flotadores"] + 0.12, -28, 0.4, 0.002, 0.2)
    # NEST: el grillete que corre (clic), se inclina, y baja al pozo con el torno
    put("llave", c["equilibra"] - 0.05, -27, 0.5, 0.003, 0.2)
    put(_pitch(toque, 1.0), c["inclinada"] - 0.04, -28, 0.4)
    put(_loop(_load("reloj_rapido"), 2.0), c["confinados"] - 0.15, -29, min(1.4, s[3] - c["confinados"] + 0.1), 0.02, 0.15)
    # NEIL: piedrecitas en la ladera y el golpe de «difícil acceso»
    for k in range(4):
        put(mono(tick(k % 2 == 0)), c["neil"] + 0.3 + 0.13 * k, -33, 0.05, 0.001, 0.02)
    put(_pitch(golpe, 0.6), c["dificil"] - 0.02, -24, 0.6, 0.002, 0.3)
    # JOTA: la tabla entra por la puerta
    put(_pitch(_load("pasos"), 1.0), c["atrapado"] - 0.1, -31, 0.9, 0.02, 0.2)
    put(_pitch(wh, 1.4), c["atrapado"] - 0.1, -30, 1.0, 0.05, 0.3)
    put(_pitch(golpe, 1.2), c["coche"] - 0.05, -28, 0.3, 0.002, 0.15)
    # PALAS: las dos mitades se cierran (clac) y «nunca en vertical» (la tachadura)
    put(_pitch(_load("rele"), 1.4), c["moverlo"] - 0.12, -25, 0.3, 0.001, 0.1)
    put(mono(tick(True)), c["moverlo"] - 0.1, -27, 0.05, 0.001, 0.02)
    put(_pitch(golpe, 0.55), c["nunca"] - 0.03, -23, 0.6, 0.002, 0.3)
    put(_pitch(_load("flip"), 0.7), c["vertical2"] - 0.1, -26, 0.4)
    # TABLERO: rígido (golpe seco) y la columna que se ilumina
    put(_pitch(golpe, 1.0), c["rigido"] - 0.03, -26, 0.4, 0.002, 0.2)
    put(_pitch(_load("destello"), 1.2), c["columna"] - 0.1, -26, 0.7, 0.002, 0.3)
    # la pregunta: el herido, la flecha que sube y las tres tarjetas
    put(_pitch(toque, 0.8), c["herido"] - 0.04, -27, 0.4)
    put(mono(blip(240, 760, 0.45)), c["vertical3"] - 0.05, -27, 0.45, 0.002, 0.15)
    for kk, pp in (("A", 1.0), ("B", 1.15), ("C", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(_pitch(tic, 1.6), c[kk] - 0.1, -27, 0.08)
    put(_pitch(nota, 1.1), c["comenta"] - 0.03, -26, 0.6)
    # la venta
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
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
