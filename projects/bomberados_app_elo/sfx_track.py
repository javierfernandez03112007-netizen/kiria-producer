# Efectos de «DÍA 5/7 · Ranking ELO» (la mesa de los retos con el marcador de tablillas: web/elo_real.js). Lo ejecuta compose.py
# (sfx_any) con sus funciones: _load, _to, _put, _tramo, _onset, _pitch, _loop, at, Q, END, WORDS, sfx, np. Las cuentas de
# tiempos son LAS MISMAS que en elo_real.js (setupFlaps, setupTimes, setupShots): si se cambia una allí, cambiarla aquí.
# Regla de Javi: cada sonido empieza cuando empieza en pantalla lo que lo produce y acaba cuando acaba; todo sutil.
# Comprobado contra la escena (window.__T(): cada giro de cada tablilla) con flips(): mismos instantes.

STEP = FLIP = 0.065                                                  # una tablilla cada 65 ms (como en elo_real.js)
DIGD = [' '] + list('0123456789') + ['?']                            # tambor de los números
TOPD = [' '] + list('ABCDEFGHIJKLMNOPQRSTUVWXYZ')                    # tambor de las letras
P1, P2, P3, PF = 1200, 1226, 1203, 1236                              # Elo K = 32 (FUENTES.md)
NHILOS = 9                                                           # hilos de «ya no estudias solo» (window.__T().threads)


def flips(T):
    """Los giros de cada tablilla (instante en que empieza a caer), en el orden de la escena: 3 letras y 4 números."""
    def mod(drum, init):
        return {"D": len(drum), "cur": init, "tc": -99.0, "ev": []}

    def change(m, t_start, target, revs=0):
        t0 = max(t_start, m["tc"]); n = (target - m["cur"]) % m["D"] + revs * m["D"]
        m["ev"] += [t0 + k * STEP for k in range(n)]
        m["cur"] = target; m["tc"] = t0 + n * STEP

    def land_at(m, t_land, target, revs=0):
        n = (target - m["cur"]) % m["D"] + revs * m["D"]
        change(m, t_land - n * STEP, target, revs)

    top = [mod(TOPD, c) for c in (5, 18, 9)]
    dig = [mod(DIGD, c) for c in (8, 3, 6, 1)]
    for i, m in enumerate(top):                                       # antes del primer fotograma ya estaban girando
        land_at(m, 0.30 + 0.06 * i, 0, 1)
    for j, m in enumerate(dig):
        land_at(m, 0.12 + 0.07 * j, 11, 1)
    for j, m in enumerate(dig):                                       # «hay un número»: una vuelta entera
        land_at(m, T["hay"] + 0.05 + 12 * STEP + 0.06 * j, 11, 1)
    for i, ch in enumerate("ELO"):                                    # «Se llama ranking ELO»
        land_at(top[i], T["elo"] + 0.07 * i, TOPD.index(ch))
    for j, d in enumerate(str(P1)):
        land_at(dig[j], T["elo"] + 0.2 + 0.07 * j, DIGD.index(d))

    def show(n, t0):
        for j, d in enumerate(str(n)):
            change(dig[j], t0, DIGD.index(d))
    show(P2, T["sumas"] + 0.05)                                       # +26
    show(P3, T["perderlos"] + 0.08)                                   # −23 (da la vuelta entera)
    show(1219, T["asi"] + 0.05); show(1211, T["partida"] - 0.05); show(PF, T["cuenta"] + 0.02)   # cada partida cuenta
    return [m["ev"] for m in top + dig]


def sfx_track(path):
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    T = {k: at(v) for k, v in Q["cues"].items()}
    L = lambda n: _onset(_load(n))   # noqa: E731
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    rs = np.random.RandomState(5)
    mx = lambda a, b, k: a + (b - a) * k  # noqa: E731

    def put(x, t0, db, dur=None, fi=0.005, fo=0.1, track=None):    # dur None: el efecto entero (sin repetirlo)
        x = L(x) if isinstance(x, str) else x
        d = len(x) / SR if dur is None else min(dur, len(x) / SR)
        _put(out if track is None else track, _tramo(_to(x, db), max(0.03, d), fi, fo), max(0.0, t0))

    def banda(n, lo, hi, seed):                                      # ruido blanco filtrado (FFT) entre lo y hi Hz
        r = np.random.RandomState(seed); X = np.fft.rfft(r.randn(n)); f = np.fft.rfftfreq(n, 1 / SR)
        X[(f < lo) | (f > hi)] = 0
        y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)

    def tac(seed):                                                   # la tablilla golpea el tope: clic seco de plástico
        n = int(0.045 * SR); t = np.arange(n) / SR; r = np.random.RandomState(seed + 100)
        y = banda(n, 1800, 7500, seed) * np.exp(-t / 0.004) + 0.45 * np.sin(2 * np.pi * (380 + 90 * r.rand()) * t) * np.exp(-t / 0.008)
        return mono(y * np.minimum(1, t / 0.0004))

    def pulso(f, d=0.32):                                            # un hilo que llega a otra chincheta: «tin» suave
        n = int(d * SR); t = np.arange(n) / SR
        y = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / (d * 0.3))
        return mono(y * np.minimum(1, t / 0.003))

    # ---- tiempos de la escena (iguales que en elo_real.js)
    tapJugar = T["cada3"] + 0.2; duel1 = tapJugar + 0.22
    found1 = max(duel1 + 0.35, T["otro"] if "otro" in T else T["enfrentas"] + 0.05)
    q1 = [mx(found1 + 0.3, T["ganas"] - 0.3, i / 4) for i in range(5)]
    res1, mas = T["ganas"] + 0.08, T["mas4"] - 0.05
    duel2 = T["pierdes"] - 0.75
    q2 = [mx(duel2 + 0.4, T["pierdes"] + 0.25, i / 4) for i in range(5)]
    res2 = T["pierdes"] + 0.4
    natTap, retar = T["nacional"] - 0.08, T["reta"] + 0.12
    hilos = [T["ya"] + 0.05 + k * 0.06 for k in range(NHILOS)]
    shots = [T["nivel"] - 0.35, T["toda"] - 0.3, T["ranking"] - 0.45, T["bomberados2"] - 0.4, T["sumas"] - 0.4, T["pierdes"] - 0.3,
             T["perderlos"] - 0.15, T["mira"] - 0.4, T["ya"] - 0.35, T["seras"] - 0.3]

    # ---- fondo: una habitación tranquila (baja cuando habla la voz)
    put(_loop(_load("aire"), END + 0.5), 0.0, -44, END, 0.4, 0.8, track=amb)
    wh, w2, toque, tic, nota = L("whoosh"), L("whoosh2"), L("toque"), L("tic"), L("nota")
    for t0 in shots:                                                  # la cámara pasa de una cosa a otra: un aire muy suave
        put(_pitch(wh, 1.15), t0, -36, 0.6, 0.05, 0.25)

    # ---- el marcador de tablillas: un clic por cada tablilla que cae (cuando llega abajo), más flojos si caen muchas a la vez
    ev = sorted(e + FLIP for m in flips(T) for e in m)
    ev = [e for e in ev if 0 <= e < END]
    taks = [tac(s) for s in range(8)]
    for e in ev:
        n = sum(1 for o in ev if abs(o - e) < STEP / 2)                # cuántas caen a la vez
        db = -33 - 4.5 * np.log2(max(1, n)) + 1.5 * rs.randn()
        if e < 0.5:
            db -= 2                                                  # el primer plano es muy cercano: sin pasarse
        _put(out, _to(_pitch(taks[rs.randint(8)], 0.94 + 0.12 * rs.rand()), db), e - 0.002)
    put(_pitch(toque, 0.8), T["elo"] + 0.2 + 3 * 0.07 + FLIP, -33, 0.25, 0.001, 0.1)   # 1.200 se asienta

    # ---- el mapa: tu chincheta (TÚ) y la onda que recorre toda España
    put(_pitch(nota, 1.25), T["nivel"] + 0.18, -31, 0.7, 0.003, 0.3)
    put("destello", T["toda"] + 0.05, -33, 0.95, 0.01, 0.35)
    for i in range(10):
        put(_pitch(tic, 1.5 + 0.08 * i), T["toda"] + 0.05 + 0.75 * (i / 9) ** 0.8, -40 + 0.4 * i, 0.06, 0.001, 0.03)

    # ---- el móvil: Jugar → buscando rival → VS → las 5 preguntas → ¡GANAS! +26 → el rival tenía más puntos
    put(_pitch(toque, 1.5), tapJugar - 0.02, -27, 0.2, 0.001, 0.08)
    put(_pitch(w2, 1.6), duel1, -34, 0.35, 0.01, 0.15)
    k, tb = 0, duel1 + 0.2
    while tb < found1 - 0.1 and k < 4:                                # «Buscando…»: un pitido muy suave de radar
        put(_pitch(tic, 1.1), tb, -38, 0.08, 0.001, 0.04); tb += 0.25; k += 1
    put(_pitch(L("burbuja"), 0.9), found1, -28, 0.3, 0.002, 0.12)    # aparece el rival
    put(_pitch(L("golpe"), 1.6), found1 + 0.05, -33, 0.3, 0.002, 0.15)  # «VS»
    for i, tq in enumerate(q1):
        put(_pitch(tic, 1.3 + 0.06 * i), tq, -35, 0.06, 0.001, 0.03)
    put(L("acierto"), res1, -28, 0.55, 0.005, 0.2)
    put(_pitch(L("moneda"), 1.0), res1 + 0.2, -31, 0.5, 0.003, 0.2)   # 1.200 → 1.226
    put(_pitch(nota, 1.5), mas, -34, 0.6, 0.003, 0.25)                # el rival con más puntos (▲)

    # ---- el marcador: lo que suma o resta cada partida (la etiqueta aparece encima)
    for t0, up in ((T["sumas"] + 0.05, True), (T["perderlos"] + 0.35, False), (T["asi"] + 0.05, True),
                   (T["partida"] - 0.05, False), (T["cuenta"] + 0.02, True)):
        put(_pitch(toque, 1.3 if up else 0.85), t0, -34, 0.2, 0.001, 0.08)

    # ---- la otra partida: PIERDES −23
    for i, tq in enumerate(q2):
        put(_pitch(tic, 1.3 + 0.06 * i), tq, -37, 0.06, 0.001, 0.03)
    put(L("fallo"), res2, -28, 0.6, 0.005, 0.25)
    put(_pitch(L("golpe"), 0.7), res2, -32, 0.5, 0.002, 0.25)

    # ---- el ranking: tu fila, «Nacional» (la lista baja hasta tu puesto), RETAR → RETADO
    put(_pitch(nota, 1.4), T["provincia6"] - 0.05, -35, 0.6, 0.003, 0.25)
    put(_pitch(toque, 1.5), natTap - 0.02, -27, 0.2, 0.001, 0.08)
    put(_pitch(w2, 1.3), natTap + 0.12, -33, 0.75, 0.05, 0.3)
    put(_pitch(nota, 1.4), natTap + 0.9, -35, 0.6, 0.003, 0.25)
    put(_pitch(toque, 1.5), retar - 0.02, -27, 0.2, 0.001, 0.08)
    put(_pitch(L("acierto"), 1.15), retar + 0.08, -30, 0.5, 0.005, 0.2)

    # ---- «ya no estudias solo»: los hilos salen de tu chincheta y llegan, uno detrás de otro, a otras
    put(_pitch(w2, 1.2), hilos[0], -36, 0.7, 0.03, 0.3)
    escala = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5, 1174.7, 1318.5, 1568.0, 1760.0, 2093.0, 2349.3]
    for k, t0 in enumerate(hilos):
        _put(out, _to(pulso(escala[k % len(escala)]), -37), t0 + 0.33)

    # ---- el podio de tu provincia: la etiqueta, el «?» del primero
    put(_pitch(toque, 1.2), T["seras"] + 0.35, -34, 0.2, 0.001, 0.08)
    put("destello", T["uno"] - 0.08, -30, 0.8, 0.005, 0.3)
    put(nota, T["uno"] - 0.05, -31, 0.8, 0.003, 0.3)

    # ---- «Comenta la tuya»: la caja de comentarios se escribe sola y se envía
    put(_pitch(w2, 1.4), T["comenta"] - 0.2, -35, 0.35, 0.01, 0.15)
    for k in range(8):
        put(_pitch(tic, 2.0 + 0.25 * rs.rand()), T["comenta"] + 0.15 + (k + 0.5) / 8 * 0.55, -36, 0.05, 0.001, 0.02)
    put(_pitch(toque, 1.8), T["comenta"] + 0.75, -30, 0.2, 0.001, 0.08)

    # ---- la placa y «Pruébala gratis 5 días»
    put(_pitch(wh, 0.75), T["marca"] - 0.3, -29, 0.8)
    put("marca", T["marca"] - 0.03, -23, 1.2, 0.002, 0.3)
    if "prueba" in T:
        _put(out, _to(mono(sfx.ding(1568.0, 0.8)), -30), T["prueba"] + 0.02)
        _put(out, _to(mono(sfx.ding(2093.0, 1.0)), -33), T["prueba"] + 0.45)

    # el fondo baja cuando habla la voz
    sp = np.zeros(N2)
    try:
        for w in WORDS: sp[int(w["start"] * SR):int(w["end"] * SR)] = 1
    except Exception:
        pass
    kk = int(0.15 * SR); sp = np.convolve(sp, np.ones(kk) / kk, "same")
    out += amb * (1 - 0.45 * sp)[:, None]
    fo = int(0.3 * SR); e = int(END * SR)
    out[e - fo:e] *= np.linspace(1, 0, fo)[:, None]; out[e:] = 0    # se apaga con el fundido a negro
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
