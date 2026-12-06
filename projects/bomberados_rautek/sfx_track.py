# Efectos de «¿Y este lo saca solo?» (maniobra de Rautek, versión realista). compose.py ejecuta este archivo con sus
# funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, tick, blip, at, Q, END, WORDS…) y llama a sfx_track(path).
# Tiempos como en web/rautek_real.js (setupTimes): cada plano empieza 0,3 s antes de su palabra; entre sitios lejanos, corte
# seco. Cada sonido empieza cuando empieza en pantalla lo que lo produce y acaba cuando acaba.
def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    # planos (como en rautek_real.js)
    # (la toma empieza en «La maniobra de Rautek»: el gancho es la imagen, con «1 SOLO BOMBERO» y «¿DE LA MANDÍBULA?» en pantalla)
    s = {"gancho3": c["rautek"] + 0.05, "dron": c["solo2"] - 0.3, "arde": c["coche3"] - 0.3,
         "caer": c["va3"] - 0.3, "corazon": c["o3"] - 0.3, "uno": c["uno"] - 0.3, "fuera": c["fuera"] + 0.1, "rapida": c["no8"] - 0.3,
         "pregunta": c["cuando"] - 0.3, "motor": c["c"] - 0.3, "cierre": c["compartir"] - 0.3}
    # cortes entre sitios (dentro del coche, los pasos ya llevan su toque)
    cortes = [s["dron"], s["arde"], s["caer"], s["corazon"], s["uno"], s["rapida"], s["pregunta"], s["motor"], s["cierre"]]
    tfuera = c["fuera"] - 0.35          # el tirón (m 4 → 5) empieza aquí

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    # el FUEGO del motor, todo el vídeo: más fuerte cuanto más cerca está la cámara del capó
    def nivel(pts):
        q = []
        for t, gdb in pts:
            q += [(max(0.0, t - 0.04), None), (t + 0.04, 10 ** (gdb / 20))]
        out_pts, last = [], 10 ** (pts[0][1] / 20)
        for t, gg in q:
            out_pts.append((t, last if gg is None else gg))
            if gg is not None:
                last = gg
        return out_pts + [(L, last)]
    fuego_env = nivel([(0, -2), (s["dron"], -7), (s["arde"], 3), (s["caer"], -3), (s["corazon"], -2), (s["uno"], -3),
                       (s["fuera"], -4), (s["rapida"], 0), (s["pregunta"], -5), (s["motor"], 3), (s["cierre"], -10)])
    _put(amb, _env(_to(_loop(_load("fuego"), L), -31), fuego_env), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -36), fuego_env), 0.0)
    put("whoosh2", s["arde"] + 0.05, -28, 0.8, 0.02, 0.3)                     # la llamarada del capó, de cerca
    put("whoosh2", s["motor"] + 0.05, -29, 0.8, 0.02, 0.3)                    # … y otra vez en «C: el motor arde»
    # el aire: arriba (dron, el vacío del barranco y el cierre)
    aire_env = nivel([(0, -40), (s["dron"], 0), (s["arde"], -40), (s["caer"], 2), (s["corazon"], -40), (s["cierre"], 0)])
    _put(amb, _env(_to(_loop(_load("aire"), L), -35), aire_env), 0.0)
    # la autobomba que llega, lejos: sirena y motor, más presentes en los planos abiertos
    put("sirena", 0.2, -43, s["arde"] - 0.2, 0.8, 0.4, track=amb)
    put("sirena", s["rapida"], -41, END - s["rapida"], 0.6, 0.8, track=amb)
    put(_loop(_load("motor"), L), s["pregunta"], -42, END - s["pregunta"], 0.5, 0.8, track=amb)
    # el gancho: el arrastre por el asfalto (la ropa y las botas) mientras dura en pantalla (hasta el corte a «arde»)
    put(_pitch(_load("papeles"), 0.55), 0.0, -31, s["arde"] - 0.05, 0.02, 0.15)
    put("pasos", 0.0, -33, s["arde"] - 0.05, 0.02, 0.15)
    put(golpe, 0.09, -28, 0.5, 0.002, 0.25)                                   # «1 SOLO BOMBERO» (sale a los 0,12 s)
    put(_pitch(toque, 0.9), s["gancho3"] + 0.05, -26, 0.4)                    # «¿DE LA MANDÍBULA?», con la mano de cerca
    # Rautek y sus tres casos: arde (la llamarada), va a caer (piedras que caen al barranco y la bionda que cruje), parada
    put(_pitch(golpe, 0.8), c["rautek"] - 0.04, -26, 0.6, 0.002, 0.3)
    put("tension", c["otra"] - 0.2, -38, s["uno"] - c["otra"] + 0.2, 0.3, 0.3, track=amb)
    put("caida", c["caer"] - 0.1, -31, 0.9, 0.01, 0.3)
    put(_pitch(_load("llave"), 0.5), c["va3"] + 0.1, -33, 0.6, 0.01, 0.25)
    # el corazón: late (pitido del monitor en cada latido) hasta «parado» y se queda en un pitido continuo
    tp = c["parado"]
    put("latido", s["corazon"] + 0.1, -31, max(0.2, tp - s["corazon"] - 0.1), 0.02, 0.1)
    k = 0
    while s["corazon"] + 0.25 + 0.8 * k < tp:
        put(mono(blip(1000, 1000, 0.09)), s["corazon"] + 0.25 + 0.8 * k, -30, 0.09, 0.002, 0.03); k += 1
    tt = np.arange(int((s["uno"] - tp) * sfx.SR)) / sfx.SR
    put(mono(np.sin(2 * np.pi * 1000 * tt) * 0.3), tp, -32, s["uno"] - tp, 0.01, 0.05)
    # los cuatro pasos: un toque por paso y lo que se ve (la ropa al mover las piernas, el agarre de los guantes)
    for i, kk in enumerate(("uno", "dos", "tres", "cuatro")):
        put(_pitch(toque, 1.0 + 0.08 * i), c[kk] - 0.06, -27, 0.35)
    put(_pitch(_load("papeles"), 0.7), c["uno"] + 0.05, -34, c["dos"] - c["uno"] - 0.4, 0.05, 0.2)
    put(_pitch(_load("papeles"), 0.8), c["dos"] - 0.1, -35, c["tres"] - c["dos"] - 0.3, 0.05, 0.2)
    put(_pitch(golpe, 1.5), c["antebrazo"] - 0.08, -33, 0.25, 0.002, 0.12)
    put(_pitch(golpe, 1.3), c["mandibula2"] - 0.08, -31, 0.3, 0.002, 0.15)
    # ¡y fuera!: el tirón (las nalgas por el umbral) y el arrastre hasta lejos del coche
    put(wh, tfuera - 0.05, -27, 0.55)
    put(_pitch(golpe, 0.7), tfuera + 0.55, -32, 0.4, 0.002, 0.2)               # los talones caen al asfalto
    put(_pitch(_load("papeles"), 0.55), tfuera + 0.2, -30, s["pregunta"] - tfuera - 0.2, 0.05, 0.3)
    put("pasos", tfuera + 0.2, -31, s["pregunta"] - tfuera - 0.2, 0.05, 0.3)
    put(_pitch(golpe, 0.9), c["rapida"] - 0.04, -26, 0.6, 0.002, 0.3)
    # cortes de sitio: un golpe de aire corto
    for i, tc in enumerate(cortes):
        put(_pitch(w2 if i % 2 else wh, 1.3), tc - 0.12, -31, 0.4, 0.02, 0.15)
    # la pregunta y la venta
    put(_pitch(toque, 0.8), c["cuando"] - 0.04, -27, 0.4)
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
