# Efectos de «DÍA 2/7 · Profe IA». Lo ejecuta compose.py (sfx_any) con sus funciones: _load, _to, _put, _tramo, _onset,
# _pitch, _loop, at, Q, END, WORDS, sfx, np. Tiempos como en web/profeia2.js (contador, congelado, ORB_LAND, estantería…).


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = lambda n: _onset(_load(n))   # noqa: E731
    rng = np.random.default_rng(7)

    def put(x, t0, db, dur, fi=0.005, fo=0.1, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    golpe, pap, wh, wh2, dest, bub, toque, flip, mon = L("golpe"), L("papeles"), L("whoosh"), L("whoosh2"), L("destello"), L("burbuja"), L("toque"), L("flip"), L("moneda")
    F = c["preguntale"]
    # ---- el gancho: la montaña de manuales que se derrumba y el contador que corre; con «¡Pregúntale!» todo se congela
    put("reloj_rapido", 0.0, -27, F + 0.05, 0.002, 0.04)
    for k in range(11):
        t = 0.04 + k * 0.16 + rng.uniform(-0.04, 0.04)
        if t > F - 0.12: break
        put(_pitch(golpe, rng.uniform(0.55, 0.95)), t, -25 + rng.uniform(-3, 2), 0.35, 0.002, 0.15)
        if k % 2 == 0: put(_pitch(pap, rng.uniform(0.9, 1.3)), t + 0.03, -30, 0.4, 0.01, 0.12)
    put(_pitch(wh, 0.8), 0.05, -24, 0.9)
    put(_pitch(wh2, 0.9), 0.75, -27, 0.7)
    put(_onset(_to(L("whoosh")[::-1], -24)), F - 0.55, -24, 0.62, 0.02, 0.03)   # se lo traga todo (al revés) y…
    put(_pitch(golpe, 0.45), F + 0.03, -20, 0.6, 0.002, 0.3)
    put(dest, F + 0.02, -22, 1.0, 0.002, 0.4)
    for k in range(5): put(_pitch(bub, 1.0 + 0.12 * k), F + 0.1 + 0.06 * k, -30, 0.12, 0.001, 0.04)
    put(_pitch(L("nota"), 1.15), F + 0.1, -26, 0.8)
    # ---- se envía la pregunta, piensa (acelerado) y responde
    put(_pitch(toque, 1.0), c["en2"] - 0.3, -22, 0.4)
    put(_pitch(wh2, 1.3), c["en2"] - 0.15, -27, 0.5)
    for k in range(6): put(_pitch(bub, 1.3 + 0.05 * (k % 3)), c["en2"] + 0.25 + 0.14 * k, -33, 0.1, 0.001, 0.04)
    put(_pitch(L("glitch"), 1.4), c["en2"] + 0.2, -30, 0.15)
    put("acierto", c["respuesta"] - 0.02, -23, 0.7, 0.005, 0.25)
    put(_pitch(flip, 1.1), c["explicacion"] - 0.04, -26, 0.4)
    put(_pitch(toque, 1.2), c["pagina"] - 0.06, -24, 0.4)
    put(_pitch(dest, 1.3), c["pagina"] + 0.12, -29, 0.6)
    # la página sale volando del montón, el rotulador y la lupa
    put(_pitch(pap, 1.0), c["exacta"] - 0.05, -24, 0.7, 0.01, 0.2)
    put(_pitch(wh2, 1.05), c["exacta"] - 0.08, -26, 0.6)
    put(_pitch(pap, 1.6), c["exacta"] + 0.45, -29, 0.4, 0.01, 0.1)
    put(_pitch(dest, 1.1), c["exacta"] + 0.8, -27, 0.6)
    # sin perder tiempo buscando: el contador vuelve, se tacha y «EN SEGUNDOS»
    put(_pitch(L("reloj_rapido"), 1.0), c["sin"] - 0.05, -30, 0.45, 0.01, 0.1)
    put("fallo", c["sin"] + 0.35, -26, 0.6, 0.005, 0.2)
    put("logro", c["buscando"] - 0.05, -23, 1.0, 0.005, 0.3)
    # ---- cambios de estación
    for k in ("estudias", "tambien", "resuelve"):
        put(_pitch(wh, 1.1), c[k] - 0.3, -24, 0.6)
    # ---- los tres manuales caen y el orbe salta de uno a otro
    for i, k in enumerate(("ivaspe", "ceis", "cualquier")):
        put(_pitch(wh2, 1.2 + 0.05 * i), c[k] - 0.15, -29, 0.4)
        put(_pitch(golpe, 0.8 + 0.08 * i), c[k] + 0.12, -23, 0.4, 0.002, 0.15)
    put(_pitch(toque, 0.95), c["estudias"] + 0.33, -26, 0.4)
    for k in range(4): put(_pitch(bub, 0.9 + 0.1 * k), c["profe1"] + 0.05 * k, -30, 0.12, 0.001, 0.04)
    land = [c["adapta"] - 0.05, c["adapta"] + 0.62, c["material"] - 0.05]
    for i, t in enumerate(land):
        if i: put(_pitch(wh2, 1.5), t - 0.42, -32, 0.4)
        put(_pitch(mon, 1.0 + 0.12 * i), t - 0.02, -24, 0.45, 0.002, 0.15)
    put(_pitch(L("logro"), 1.1), c["material"] - 0.03, -25, 0.8, 0.005, 0.25)
    # ---- BOE y Estatuto: llegan, se comparan y se marcan las diferencias
    put(_pitch(pap, 0.9), c["consultar"] - 0.15, -25, 0.7, 0.01, 0.2)
    put(_pitch(wh2, 0.95), c["consultar"] - 0.2, -27, 0.6)
    put(dest, c["comparar"] - 0.02, -25, 0.8)
    put(_pitch(L("nota"), 1.0), c["comparar"], -28, 0.7)
    put(_pitch(flip, 1.0), c["normativas"] - 0.06, -25, 0.4)
    put(_pitch(flip, 1.15), c["legislacion"] - 0.06, -25, 0.4)
    put(_pitch(toque, 1.1), c["boe"] + 0.05, -25, 0.4)
    put(_pitch(toque, 1.25), c["estatuto"] + 0.1, -25, 0.4)
    # ---- los manuales vuelan a la estantería, en orden (golpecito al encajar, uno de cada tres)
    R0 = c["resuelve"]
    put(_pitch(wh, 0.9), R0 + 0.05, -25, 1.2)
    for i in range(36):
        t1 = R0 + 0.05 + i / 35 * 2.6 + 0.72
        if i % 3 == 0: put(_pitch(golpe, 1.5 + 0.02 * (i % 6)), t1, -31, 0.18, 0.002, 0.08)
        if i % 6 == 0: put(_pitch(wh2, 1.4), t1 - 0.5, -33, 0.4)
    put("acierto", c["dudas"] - 0.03, -26, 0.6, 0.005, 0.2)
    put(_pitch(L("acierto"), 1.12), c["temario2"] - 0.03, -26, 0.6, 0.005, 0.2)
    for k in range(4): put(_pitch(L("glitch"), 0.7), c["sigue"] + 0.15 + 0.17 * k, -33, 0.12)    # el bloqueo «ATASCADO»
    put(_pitch(golpe, 1.2), c["sin2"], -22, 0.4, 0.002, 0.15)
    put("caida", c["sin2"] + 0.05, -27, 0.6)
    put(_pitch(L("logro"), 1.0), c["sin2"] + 0.6, -26, 0.8, 0.005, 0.3)
    # ---- nadie más: tres ✗; PROFE IA; el sello «SOLO EN BOMBERADOS»; la placa
    for k in range(3): put(_pitch(L("fallo"), 1.0 + 0.1 * k), c["nadie"] + 0.1 + 0.12 * k, -28, 0.3, 0.005, 0.1)
    put(_pitch(wh, 0.85), c["profe2"] - 0.3, -25, 0.7)
    put(dest, c["profe2"] - 0.02, -24, 0.9)
    put(_pitch(golpe, 0.7), c["solo"] + 0.17, -19, 0.6, 0.002, 0.3)
    put(_pitch(wh, 0.75), c["marca"] - 0.3, -26, 0.8)
    put("marca", c["marca"] - 0.03, -24, 1.2, 0.002, 0.3)
    for k in range(6): put(_pitch(bub, 1.0 + 0.08 * k), c["marca"] + k * 0.08, -31, 0.12, 0.001, 0.04)
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
