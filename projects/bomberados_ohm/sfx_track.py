# Efectos de «¿La Reina de Inglaterra?» (ley de Ohm: cable de una farola caída en un charco). compose.py ejecuta este archivo
# con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, blip, stamp_hit, hiss, at, Q, END,
# WORDS…) y llama a sfx_track(path). Tiempos como en web/ohm_real.js: cada sonido empieza cuando empieza en pantalla lo que
# lo produce y acaba cuando acaba. Sintetizados aquí: el zumbido del cable, los chasquidos y el arco de cada ráfaga de chispas,
# los pasos del vecino, el chapoteo y la corriente que recorre la pierna. Efectos de ElevenLabs ya generados para otros
# vídeos (copiados en assets/sfx): la calle, el motor de la autobomba, los golpes de aire de los cortes y los de los rótulos.

# Las ráfagas de chispas de la escena (BURSTS en ohm_real.js: inicio, duración del destello, nº de chispas)
BURSTS = [[-0.18, 0.34, 50], [0.69, 0.145, 40], [1.373, 0.146, 31], [1.947, 0.132, 38], [2.436, 0.167, 42], [2.816, 0.104, 37],
          [3.378, 0.08, 40], [3.866, 0.195, 44], [4.309, 0.16, 34], [6.517, 0.216, 17], [8.73, 0.116, 21], [11.136, 0.083, 27],
          [12.667, 0.064, 13], [14.412, 0.144, 16], [16.607, 0.074, 23], [18.252, 0.162, 29], [19.937, 0.116, 12],
          [21.534, 0.182, 17], [22.995, 0.195, 14], [24.992, 0.16, 14], [26.51, 0.21, 27], [28.091, 0.207, 22],
          [29.476, 0.142, 12], [30.849, 0.125, 14]]
# distancia (m) de la cámara a la punta del cable, cada 0,25 s (de la escena): cuanto más cerca, más se oye el cable
DIST = [1.6, 1.6, 1.6, 1.7, 1.7, 1.8, 1.8, 1.9, 2.1, 2.2, 2.4, 2.5, 2.5, 2.6, 2.7, 2.7, 2.7, 10.6, 10.4, 10.3, 10.1, 9.9, 9.8,
        9.6, 9.4, 9.3, 9.1, 8.9, 8.8, 8.6, 8.5, 8.3, 8.2, 6.0, 5.9, 5.9, 5.8, 5.8, 5.7, 5.6, 5.6, 5.6, 5.5, 5.5, 5.5, 5.5, 5.5,
        5.4, 5.4, 5.3, 5.3, 5.2, 7.3, 7.3, 7.3, 7.3, 7.4, 7.4, 7.4, 7.5, 7.5, 7.6, 7.6, 7.7, 7.7, 7.8, 7.8, 7.9, 7.9, 8.0, 8.0,
        8.0, 8.0, 8.1, 8.1, 8.0, 6.8, 6.4, 6.4, 6.4, 6.4, 6.4, 6.5, 6.5, 6.5, 6.6, 6.7, 6.8, 6.9, 7.0, 7.2, 7.3, 7.5, 7.8, 8.0,
        8.3, 8.7, 9.1, 9.5, 10, 10.5, 10.9, 11.3, 11.7, 12.0, 12.3, 12.6, 12.8, 13.0, 13.2, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9,
        13.9, 13.9, 14.0, 14.0, 14, 14, 14.0, 14.0]
# los pies del vecino tocan el suelo (de la escena): derecho e izquierdo hasta el charco; al salir, dos pasos atrás
PASOS = [0.72, 1.53, 2.38, 3.2, 4.03, 4.87, 5.7, 6.52, 7.37, 8.18, 9.02, 9.85]
PASOS_FUERA = [19.38, 19.97]


def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    rng0 = np.random.default_rng(5)

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    # tiempos de la escena (setupTimes en ohm_real.js)
    splash = c["humedo"] + 0.05
    senala, atras = c["y4"] + 0.5, c["compartir"] + 0.1
    cortes = [c["viva"] - 0.25, c["los3"] - 0.25]

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def cerca(t):                         # ganancia por cercanía al cable (1 a 2 m; más bajo de lejos)
        dd = np.interp(t, np.arange(len(DIST)) * 0.25, DIST)
        return float(cl((2.0 / dd) ** 0.85, 0.16, 1.15))
    tt = np.arange(0, L, 0.05)
    gc = np.array([cerca(t) for t in tt])

    # ---- el CABLE vivo: un zumbido de red (100 Hz saturado: se oye también en el móvil) que no para en todo el vídeo
    def zumbido(d, seed=2):
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        b = np.tanh(2.6 * np.sin(2 * np.pi * 100 * t + 0.3 * np.sin(2 * np.pi * 0.7 * t)))
        return (b * (0.8 + 0.2 * _lp(w, 2400) * 30) + 0.25 * np.sin(2 * np.pi * 50 * t)) * 0.4
    _put(amb, _env(_to(mono(zumbido(L)), -36), list(zip(tt, gc))), 0.0)

    # ---- cada RÁFAGA: chasquido seco, crepitar de chispas (lo que duran en el aire) y el arco que zumba mientras destella
    def chispas(d, seed, dens):
        t = _t(d)
        rng = np.random.default_rng(seed)
        y = np.zeros(len(t))
        for _ in range(int(dens * d)):
            i = int(rng.uniform(0, 1) ** 1.8 * (len(t) - 500))
            n = int(rng.uniform(40, 220))
            y[i:i + n] += rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 5)) * rng.uniform(0.25, 1)
        return (y - _lp(y, 3)) * np.exp(-t / (d * 0.45))

    def arco(d, seed):
        t = _t(d)
        rng = np.random.default_rng(seed)
        saw = 2 * ((100 * t + 0.03 * np.sin(2 * np.pi * 9 * t)) % 1) - 1
        w = rng.standard_normal(len(t))
        fl = np.repeat(rng.uniform(0.15, 1, int(d * 60) + 2) > 0.35, int(sfx.SR / 60) + 1)[:len(t)] * 0.75 + 0.25
        return (np.tanh(3 * saw) * 0.55 + (w - _lp(w, 2)) * 0.5) * fl * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.02)

    def chasquido(seed):
        t = _t(0.09)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return ((w - _lp(w, 3)) * np.exp(-t / 0.009) + _lp(w, 18) * 2.2 * np.exp(-t / 0.02))
    for i, (t0, d, n) in enumerate(BURSTS):
        if t0 > END:
            break
        g = cerca(max(0.0, t0))
        db = 20 * np.log10(g)
        big = i == 0
        put(mono(chasquido(30 + i)), t0, (-19 if big else -22) + db, 0.09, 0.001, 0.04, track=out)
        put(mono(arco(d + 0.02, 60 + i)), t0, (-25 if big else -27) + db, d + 0.02, 0.002, 0.02, track=out)
        dur = d + 0.55
        put(mono(chispas(dur, 90 + i, 18 + 1.4 * n)), t0 + 0.01, (-23 if big else -26) + db, dur, 0.001, 0.2, track=amb)

    # ---- los PASOS del vecino (zapatillas en el asfalto mojado): suaves de lejos, más claros detrás de él
    def paso(seed, moj=0.0):
        t = _t(0.16)
        w = np.random.default_rng(seed).standard_normal(len(t))
        y = _lp(w, 40) * 3.2 * np.exp(-t / 0.025) + (w - _lp(w, 3)) * 0.25 * np.exp(-t / 0.008)
        if moj:
            y += (_lp(w, 4) - _lp(w, 30)) * moj * np.exp(-t / 0.05) * 1.2
        return y
    for i, tp in enumerate(PASOS):
        db = -40 if tp < cortes[0] else -34
        put(mono(paso(200 + i, 0.35)), tp - 0.01, db, 0.16, 0.001, 0.05)
    for i, tp in enumerate(PASOS_FUERA):
        put(mono(paso(240 + i, 0.8)), tp - 0.01, -34, 0.16, 0.001, 0.05)
    # el bombero se adelanta un paso hacia la cinta (botas)
    for i, tp in enumerate((splash + 0.38, splash + 0.62)):
        put(mono(paso(260 + i) * 0.8), tp, -37, 0.16, 0.001, 0.05)

    # ---- el CHAPOTEO: el pie entra en el agua (cuerpo de agua, «plop» grave y gotas); al salir, otro más pequeño
    def chapoteo(seed, f=1.0):
        t = _t(0.7)
        rng = np.random.default_rng(seed)
        w = rng.standard_normal(len(t))
        y = (_lp(w, 3) - _lp(w, 26)) * np.exp(-t / (0.06 * f + 0.02)) * 1.3
        y += np.sin(2 * np.pi * np.cumsum(170 * np.exp(-t * 14) + 85) / sfx.SR) * np.exp(-t / 0.05) * 0.7
        for _ in range(int(16 * f)):
            a = rng.uniform(0.03, 0.5)
            fr = rng.uniform(1100, 3400)
            u = np.clip(t - a, 0, None)
            y += np.sin(2 * np.pi * fr * u * (1 + 2.5 * u)) * np.exp(-u / 0.012) * (t >= a) * rng.uniform(0.08, 0.3)
        return y
    put(mono(chapoteo(7, 1.0)), splash - 0.02, -21, 0.7, 0.001, 0.25)
    put(_pitch(golpe, 0.75), splash - 0.01, -30, 0.5, 0.002, 0.25)                     # el peso del pie (grave)
    put(mono(chapoteo(9, 0.55)), atras + 0.18, -27, 0.6, 0.001, 0.25)                 # sale del agua: escurre

    # ---- la REGLA: la frase, las tres letras de colores y la fórmula
    put(_pitch(toque, 1.0), c["viva"] - 0.17, -28, 0.4)
    for kk, pp in (("viva", 1.0), ("reina2", 1.12), ("inglaterra2", 1.25)):
        put(_pitch(bub, pp), c[kk] - 0.04, -28, 0.14, 0.001, 0.05)
    put(_pitch(w2, 1.4), c["v2"] - 0.24, -31, 0.4, 0.01, 0.15)
    for kk, pp in (("v2", 1.0), ("r2", 1.15), ("i2", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.05, -24, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.04, -30, 0.05, 0.001, 0.02)
    put(_pitch(wh, 1.6), c["los3"] - 0.22, -34, 0.3, 0.01, 0.12)                        # la fórmula sube a la ficha
    # los rótulos: 230 V aparece; «NO CAMBIA»; la R baja de 1.600 a 800 (cuenta) y el «÷2»
    put(mono(tick(False)), 0.9, -31, 0.05, 0.001, 0.02)
    put(toque, c["cambian"] - 0.3, -27, 0.4)
    t0, t1 = c["resiste"] - 0.1, c["mitad3"]
    for i, tk in enumerate(np.arange(t0, t1, 0.075)):
        put(mono(tick(i % 2 == 0)), tk, -34 - 0.15 * i, 0.04, 0.001, 0.02)
    put(_pitch(bub, 1.35), c["mitad3"] - 0.1, -23, 0.14, 0.001, 0.05)
    put("destello", c["mitad3"] - 0.08, -30, 0.5, 0.002, 0.2)

    # ---- la PREGUNTA: la corriente recorre el pie, la pierna y la cadera (zumbido que sube mientras se dibuja), A, B y C
    t_z = _t(0.85)
    f_z = 140 + 420 * (t_z / t_z[-1]) ** 1.5
    zz = np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f_z) / sfx.SR)) * (0.35 + 0.65 * t_z / t_z[-1]) * 0.35
    put(mono(zz), c["y4"] - 0.05, -30, 0.85, 0.02, 0.12)
    put(mono(tick(True)), c["y4"] + 0.75, -29, 0.05, 0.001, 0.02)
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.1, -29, 0.05, 0.001, 0.02)
    # el bombero señala el cable: nada (la voz pregunta); cortes de plano: un golpe de aire corto
    for i, tc in enumerate(cortes):
        put(_pitch(w2 if i % 2 else wh, 1.3), tc - 0.12, -32, 0.4, 0.02, 0.15)

    # ---- la calle: ciudad y la autobomba al ralentí (baja en la venta, cuando el dron se va)
    kv = 1 - 0.55 * sm(c["descripcion"] - 0.2, c["descripcion"] + 0.6, tt)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -37), list(zip(tt, kv))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -43), list(zip(tt, kv))), 0.0)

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
