# Efectos de «DÍA 1/7 · Ruleta de preguntas». Lo ejecuta compose.py (sfx_any) con sus funciones: _load, _to, _put, _tramo,
# _onset, _pitch, _loop, at, Q, END, WORDS, sfx, np, tick, boom. Tiempos como en web/ruleta.js (setupSpin, HELM_T, BOOKS…).
import math


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = lambda n: _onset(_load(n))   # noqa: E731

    def put(x, t0, db, dur, fi=0.005, fo=0.1, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    tic, toque, golpe, wh, wh2, flip, bub, mon = L("tic"), L("toque"), L("golpe"), L("whoosh"), L("whoosh2"), L("flip"), L("burbuja"), L("moneda")
    # ---- el giro de la ruleta (igual que wheelAngle en ruleta.js): una carraca por casilla que pasa por la aguja
    W0, IPCI = 0.35, -math.pi / 8
    eO = lambda x: 1 - (1 - min(1, max(0, x))) ** 3   # noqa: E731
    pr = lambda t, t0, d: min(1, max(0, (t - t0) / d))   # noqa: E731
    SP = [(0.1, 1.9, math.pi * 2 * 1.4)]
    base = lambda t: W0 * t + sum(0 if t <= a else d * eO(pr(t, a, b - a)) for a, b, d in SP)   # noqa: E731
    t0, t1 = c["ruleta"] - 0.05, c["estudiar"] + 0.05
    a0 = base(t1); d = ((IPCI - a0) % (2 * math.pi) + 2 * math.pi) % (2 * math.pi) + math.pi * 2 * 3
    SP.append((t0, t1, d))
    SP.append((c["gira"] - 0.05, c["y6"] - 0.2, math.pi * 2 * 4.25))
    ts = np.arange(0, END, 0.001); ang = np.array([base(t) for t in ts])
    sec = np.floor(ang / (2 * math.pi / 8))
    for i in np.nonzero(np.diff(sec))[0]:
        t = ts[i]; spd = (ang[min(len(ang) - 1, i + 20)] - ang[max(0, i - 20)]) / 0.04
        if spd < 0.8 or t < 0.2: continue
        put(_pitch(tic, 1.2 + min(0.6, spd * 0.05)), t, -30 + min(8, spd * 0.6), 0.06, 0.001, 0.02)
    # ---- el gancho: la ruleta sale disparada del móvil entre chispas y confeti
    put(_pitch(golpe, 0.6), 0.1, -18, 0.6, 0.002, 0.3)
    put(_pitch(wh, 1.1), 0.05, -22, 0.8)
    put("destello", 0.12, -22, 0.7, 0.002, 0.25)
    for k in range(10): put(_pitch(bub, 0.9 + 0.08 * k), 0.2 + 0.06 * k + 0.03 * (k % 3), -30, 0.12, 0.001, 0.04)
    put("ruleta", 0.25, -27, 1.6, 0.02, 0.4)
    put(_pitch(L("nota"), 1.1), c["divertido"] - 0.05, -26, 0.6)
    # ---- el botón de la app → gira → IPCI
    put(_pitch(wh2, 1.2), c["con"] - 0.2, -27, 0.5)
    put(_pitch(toque, 1.0), c["ruleta"] - 0.02, -21, 0.4)
    put(_pitch(golpe, 1.4), c["ruleta"], -27, 0.25, 0.002, 0.1)
    put("ruleta", c["ruleta"], -25, c["estudiar"] - c["ruleta"] + 0.2, 0.02, 0.4)
    put("logro", c["estudiar"] - 0.03, -24, 0.9, 0.005, 0.3)
    put("destello", c["estudiar"], -27, 0.6)
    # ---- modos: SOLO · 1 VS 1 · EN DIRECTO, hasta 6 jugadores
    for kk, p in (("solo", 1.0), ("uno1", 1.1), ("directo", 1.2)):
        put(_pitch(flip, p), c[kk] - 0.1, -25, 0.4)
    for q in range(6): put(_pitch(bub, 1.0 + 0.07 * q), c["directo"] + q * 0.12, -31, 0.12, 0.001, 0.04)
    put(_pitch(L("logro"), 1.15), c["seis1"] - 0.05, -24, 0.7, 0.005, 0.25)
    # ---- los manuales: suben y se meten en la ruleta
    for i, key in enumerate(("ivaspe", "andalucia", "examenes", "legislacion")):
        put(_pitch(wh2, 1.1 + 0.05 * i), c[key] - 0.25, -27, 0.45)
        put(_pitch(L("papeles"), 1.0), c[key] - 0.15, -30, 0.35)
        put(_pitch(golpe, 0.9 + 0.1 * i), c[key] + 0.8, -26, 0.3, 0.002, 0.12)
        put("destello", c[key] + 0.82, -30, 0.4)
    # ---- los 6 cascos (una moneda por casco, cada vez más aguda) y el 6/6
    put("ruleta", c["gira"] - 0.05, -25, c["y6"] - c["gira"], 0.02, 0.4)
    for k in range(6):
        hk = c["gira"] + 0.25 + k * ((c["cascos"] + 0.05 - c["gira"] - 0.25) / 5)
        put(_pitch(mon, 1.0 + 0.09 * k), hk - 0.04, -24, 0.4, 0.002, 0.15)
    put("monedas", c["cascos"] + 0.02, -25, 0.9, 0.005, 0.3)
    put("logro", c["cascos"] + 0.02, -23, 0.9, 0.005, 0.3)
    # ---- la pregunta: piezas que vuelan, INCORRECTO, la buena, «Justificar», la página del manual
    for i in range(6): put(_pitch(wh2, 1.3 + 0.05 * i), c["y6"] + i * 0.1, -31, 0.35)
    put("fallo", c["justificadas"] - 0.08, -24, 0.7, 0.005, 0.25)
    put("acierto", c["justificadas"] + 0.5, -25, 0.7, 0.005, 0.25)
    put(_pitch(toque, 1.1), c["pagina"] - 0.02, -22, 0.4)
    put(_pitch(L("papeles"), 1.1), c["pagina"] + 0.15, -27, 0.5)
    put("destello", c["manual2"], -28, 0.5)
    put(_pitch(L("nota"), 1.2), c["aprendas"] - 0.05, -27, 0.6)
    # ---- el precio que cae y rebota
    put(_pitch(wh, 0.9), c["precio"] - 0.25, -24, 0.6)
    put(_pitch(golpe, 0.7), c["precio"] + 0.15, -20, 0.5, 0.002, 0.25)
    put("monedas", c["precio"] + 0.18, -24, 1.0, 0.005, 0.3)
    # ---- ¡BOMBERADOS!
    put(_pitch(wh, 0.75), c["marca"] - 0.3, -26, 0.8)
    put("marca", c["marca"] - 0.03, -24, 1.2, 0.002, 0.3)
    for k in range(6): put(_pitch(bub, 1.0 + 0.08 * k), c["marca"] + k * 0.08, -31, 0.12, 0.001, 0.04)
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
