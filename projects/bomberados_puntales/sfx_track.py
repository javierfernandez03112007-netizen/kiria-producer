# Efectos de los puntales («Si opositas a bombero: este tubo sujeta un edificio… y tiene trampa»). compose.py ejecuta este archivo con sus funciones
# (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, hiss, tick, boom, blip, at, Q, END, WORDS…) y llama a sfx_track(path).
# Cada sonido empieza y acaba con lo que lo produce en pantalla (tiempos como en web/puntales.js).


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

    # tramos (como setupTimes de puntales.js)
    # orden: gancho · largo/menos (s6) · compresión (s1) · sopanda (s2) · piezas (s3) · ángulo (s4) · A30 (s5) · pregunta (s7)
    s6, s1, s2, s3, s4 = c["cuanto"] - 0.25, c["puntales"] - 0.4, c["sopanda"] - 0.5, c["tubo"] - 0.2, c["inclinados"] - 0.2
    s5, s7 = c["a30"] - 0.3, c["dos"] - 0.25
    # la calle: ciudad, la autobomba al ralentí, la radio; el polvo que cae del muro (siseo seco, muy bajo, todo el rato)
    put(_loop(_load("ciudad"), END + 0.5), 0.0, -35, fin + 0.3, 0.3, 0.4, track=amb)
    put(_loop(_load("motor"), END + 0.5), 0.0, -39, fin + 0.3, 0.4, 0.4, track=amb)
    put("radio", 9.0, -36, 1.5, 0.05, 0.3, track=amb)
    put(_lp_mono(hiss(fin + 0.5, 3), mono), 0.0, -42, fin + 0.3, 0.3, 0.4, track=amb)
    # gancho: «si opositas a bombero» (toque), el muro cruje y suelta cascotes, «¿sujeta un edificio?», «tiene trampa»
    put("tension", 0.0, -29, s6, 0.05, 0.3)
    put(_pitch(nota, 1.2), c["opositas1"] - 0.05, -26, 0.5)
    put(mono(boom(1.2, 42)), 0.02, -22, 1.1, 0.002, 0.5)
    put("caida", 0.1, -26, 1.4, 0.005, 0.4)
    put(_pitch(golpe, 0.55), c["cae"] - 0.04, -23, 0.6, 0.002, 0.3)
    put(_pitch(_load("destello"), 1.1), c["cae"] - 0.03, -27, 0.5, 0.002, 0.2)
    for kk in range(3):
        put(_pitch(tic, 1.2 + 0.15 * kk), c["tubo0"] + 0.05 + 0.08 * kk, -27, 0.08)
    put(_pitch(golpe, 1.1), c["edificio"] - 0.02, -25, 0.4, 0.002, 0.2)
    put(_pitch(_load("fallo"), 0.9), c["trampa"] - 0.05, -26, 0.5)
    # compresión: el peso aprieta el puntal (latido metálico de las flechas)
    put(_pitch(toque, 1.0), c["puntales"] - 0.04, -26, 0.4)
    put(_pitch(_load("pesas"), 0.8), c["compresion"] - 0.05, -25, 0.7, 0.003, 0.3)
    for kk in range(int((s2 - c["compresion"]) / 0.9) + 1):
        put(mono(boom(0.35, 70)), c["compresion"] + 0.9 * kk, -30, 0.3, 0.002, 0.15)
    put(_pitch(golpe, 0.7), c["aprieta"] - 0.03, -26, 0.5, 0.002, 0.3)
    # sopanda (arriba) y durmiente (abajo): madera
    put(_pitch(toque, 0.75), c["sopanda"] - 0.04, -26, 0.4)
    put(_pitch(tic, 0.6), c["sopanda"] - 0.02, -26, 0.1)
    put(_pitch(toque, 0.6), c["durmiente"] - 0.04, -26, 0.4)
    put(_pitch(tic, 0.5), c["durmiente"] - 0.02, -26, 0.1)
    # primer plano del puntal (la cámara se acerca): el tubo interior sube; entra el prisionero (clic); la tuerca gira (carraca) y aprieta
    put(w2, c["tubo"] - 0.25, -27, 0.7)
    put(_pitch(_load("flip"), 1.1), c["tubo"] - 0.1, -27, 0.4)
    put(mono(blip(280, 520, c["prisionero"] - c["otro"] + 0.15)), c["otro"] - 0.3, -33, c["prisionero"] - c["otro"] + 0.15, 0.02, 0.05)
    put(_pitch(_load("rele"), 1.6), c["prisionero"] + 0.25, -24, 0.2, 0.001, 0.08)
    put(mono(tick(True)), c["prisionero"] + 0.38, -24, 0.05, 0.001, 0.02)
    n0, n1 = c["tuerca"] - 0.05, c["ajusta"] + 0.4
    kk = 0
    while n0 + 0.11 * kk < n1:
        put(mono(tick(kk % 2 == 0)), n0 + 0.11 * kk, -28, 0.05, 0.001, 0.02); kk += 1
    put(_pitch(golpe, 1.4), n1, -27, 0.3, 0.002, 0.15)
    put(_pitch(nota, 1.1), c["altura"] - 0.03, -29, 0.5)
    # el ángulo: el arco se dibuja, 30°, 60°, y los tachados
    put(_pitch(wh, 1.1), s4 - 0.1, -28, 0.6)
    put(mono(blip(300, 700, 0.5)), c["inclinados"] - 0.1, -31, 0.5, 0.01, 0.1)
    put(_pitch(nota, 1.0), c["treinta"] - 0.03, -25, 0.5)
    put(_pitch(nota, 1.33), c["sesenta"] - 0.03, -25, 0.5)
    put(_pitch(_load("fallo"), 1.2), c["grados"] - 0.05, -31, 0.4)
    # el A30: la cota de 3 m y el peso de 17 kN
    put(_pitch(toque, 1.1), c["a30"] - 0.04, -26, 0.4)
    put(mono(blip(400, 900, 0.5)), c["tres"] - 0.1, -31, 0.5, 0.01, 0.1)
    put(_pitch(_load("pesas"), 0.7), c["kn"] - 0.05, -23, 0.8, 0.003, 0.3)
    put(mono(boom(0.6, 55)), c["kn"] - 0.02, -24, 0.5, 0.002, 0.25)
    # cuanto más largo… menos aguanta: la cámara va a los dos puntales tumbados; uno se estira (el tubo desliza, sube el tono) y su barra baja
    put(_pitch(wh, 0.9), s6 - 0.15, -27, 0.7)
    put(_pitch(toque, 1.0), c["cuanto"] - 0.05, -27, 0.4)
    lg = c["menos"] + 0.2 - (c["largo"] - 0.25)
    put(mono(blip(220, 640, lg)), c["largo"] - 0.25, -30, lg, 0.02, 0.05)
    put("fallo", c["menos"] - 0.04, -24, 0.6)
    put(_pitch(golpe, 0.5), c["menos"] - 0.02, -24, 0.5, 0.002, 0.3)
    put(_pitch(_load("tension"), 1.0), c["menos"] + 0.1, -32, s1 - c["menos"] - 0.1, 0.1, 0.25)
    # la pregunta: los dos puntales, A, B, C y comenta
    put(_pitch(w2, 0.8), s7 - 0.1, -27, 0.7)
    put(_pitch(toque, 1.0), c["dosm"] - 0.04, -27, 0.4)
    put(_pitch(toque, 1.2), c["tresm"] - 0.04, -27, 0.4)
    put(_pitch(nota, 1.15), c["cual"] - 0.03, -27, 0.5)
    for kk, pp in ((0.15, 1.0), (0.35, 1.15), (0.55, 1.3)):          # las tarjetas A, B y C (salen tras «¿cuál…?»)
        put(_pitch(bub, pp), c["cual"] + kk - 0.05, -23, 0.14, 0.001, 0.05)
        put(_pitch(tic, 1.6), c["cual"] + kk - 0.03, -27, 0.08)
    put(_pitch(_load("destello"), 1.2), c["comenta"] - 0.05, -27, 0.5, 0.002, 0.2)
    # la venta (Bomberados)
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    put("whoosh2", fin - 0.1, -28, 0.6)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
    put(_loop(_load("ciudad"), END + 0.5), fin, -38, END - fin, 0.4, 0.3, track=amb)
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


def _lp_mono(y, mono):             # polvo: ruido claro filtrado (grave y suave)
    return mono(_lp(y, 6))
