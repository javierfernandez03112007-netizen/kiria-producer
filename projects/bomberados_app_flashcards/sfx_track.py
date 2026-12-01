# Efectos de «DÍA 3/7 · Flashcards» (gancho de Javi del 1 dic). Lo ejecuta compose.py (sfx_any) con sus funciones: _load, _to,
# _put, _tramo, _onset, _pitch, _loop, at, Q, END, sfx, np. Tiempos como en web/flashcards.js (planos, revT, mazo).
import math


def sfx_track(path):
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = lambda n: _onset(_load(n))   # noqa: E731

    def put(x, t0, db, dur, fi=0.005, fo=0.1, g=1.0):
        x = L(x) if isinstance(x, str) else x
        _put(out, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    wh, w2, flip, toque, bub, tic = L("whoosh"), L("whoosh2"), L("flip"), L("toque"), L("burbuja"), L("tic")
    # los repasos, igual que revT() en la escena: la línea verde llega a los días 1, 3 y 7
    S_FREE = 1 / math.log(2.5); REV = [1, 3, 7]; SS = [S_FREE, S_FREE * 2.5, S_FREE * 6.25, S_FREE * 15.6]
    def rrev(d):
        t0, k = 0, 0
        while k < 3 and d >= REV[k]: t0 = REV[k]; k += 1
        return math.exp(-(d - t0) / SS[k])
    CX0, CDX, CY0, CHY = -0.2, 0.26, 0.55, 1.15
    pts = []
    for i in range(241):
        d = 7.6 * i / 240; pts.append((CX0 + d * CDX, CY0 + rrev(d) * CHY))
        for r in REV:
            if d < r <= 7.6 * (i + 1) / 240: pts.append((CX0 + r * CDX, CY0 + rrev(r - 1e-4) * CHY)); pts.append((CX0 + r * CDX, CY0 + CHY))
    cum = [0.0]
    for i in range(1, len(pts)): cum.append(cum[-1] + math.dist(pts[i], pts[i - 1]))
    a, b = c["repasas"] + 0.15, c["despacio"] + 0.85
    revt = [a + cum[next(i for i, p in enumerate(pts) if p[0] >= CX0 + r * CDX - 1e-6)] / cum[-1] * (b - a) for r in REV]
    # fondo: un zumbido tenso al principio que se resuelve al final; la arena que cae
    put(_loop(_load("tension"), 12.0), 0.0, -34, c["curva"] + 0.3, 0.05, 0.8)
    put(_loop(_load("aire"), 12.0), 0.1, -38, c["curva"] - 0.1, 0.3, 0.6)
    # el gancho: cristal, el temario que se escapa, los cortes
    put(_pitch(L("destello"), 0.8), 0.0, -24, 1.0, 0.002, 0.4)
    for k in range(8): put(_pitch(bub, 1.4 + 0.1 * (k % 4)), 0.3 + 0.55 * k, -33, 0.1, 0.001, 0.04)
    for t0 in (c["cabeza"] - 0.05, c["esto"] - 0.08, c["olvidar"] - 0.1, c["mitad"] - 0.1, c["curva"] - 0.15, c["truco"] - 0.1, c["clave"] - 0.15,
               c["flash1"] - 0.15, c["avisan"] - 0.1, c["aguante"] - 0.1, c["crea"] - 0.15, c["importa"] - 0.1, c["limite"] - 0.1, c["verdad"] - 0.15, c["cuanto"] - 0.08):
        put(_pitch(wh, 1.25), t0 - 0.18, -29, 0.35)
    put(_pitch(L("golpe"), 0.7), c["cabeza"] - 0.02, -24, 0.5, 0.002, 0.25)
    # OLVIDAR: golpe con fallo electrónico; el reloj corre hasta 24 h; NI LA MITAD
    put(_pitch(L("golpe"), 0.55), c["olvidar"] - 0.03, -19, 0.8, 0.002, 0.4)
    put(_pitch(L("glitch"), 0.9), c["olvidar"], -24, 0.2, 0.001, 0.06)
    put("reloj_rapido", c["olvidar"] + 0.1, -29, c["hoy"] - c["olvidar"], 0.02, 0.1)
    put("fallo", c["mitad"] - 0.02, -25, 0.7, 0.005, 0.25)
    # la curva del olvido (pausa dramática) y SE PUEDE HACKEAR
    put(_pitch(L("caida"), 0.9), c["curva"] - 0.1, -27, 0.9)
    put(_pitch(L("glitch"), 1.2), c["truco"] - 0.02, -25, 0.18, 0.001, 0.05)
    put(_pitch(L("nota"), 1.2), c["truco"] + 0.05, -26, 0.7)
    # ESTUDIAR MÁS (tachado) → REPASAR JUSTO ANTES; cada repaso, una tarjeta que se gira y la línea que sube
    put(_pitch(L("fallo"), 1.1), c["estudiar"] + 0.35, -27, 0.5, 0.005, 0.2)
    put("acierto", c["repasas"] - 0.03, -26, 0.6, 0.005, 0.2)
    for k, t0 in enumerate(revt):
        put(_pitch(flip, 1.0 + 0.1 * k), t0 - 0.12, -23, 0.35)
        put(_pitch(L("logro"), 1.2 + 0.1 * k), t0 - 0.02, -28, 0.5, 0.005, 0.2)
    # el calendario: las tarjetas caen en su día; LA MEMORIA AGUANTA MÁS
    for i in range(4):
        tin = c["avisan"] - 0.35 + i * ((c["tarjeta"] - c["avisan"] + 0.2) / 3)
        put(_pitch(w2, 1.3 + 0.05 * i), tin, -30, 0.45)
        put(_pitch(toque, 1.0 + 0.08 * i), tin + 0.5, -26, 0.3)
    put(_pitch(L("logro"), 1.0), c["aguante"] - 0.03, -26, 0.8, 0.005, 0.3)
    # el mazo: se escribe una tarjeta, llega el archivo y estalla en abanico; SIN LÍMITE · TODO EN UN SITIO
    for k in range(14): put(_pitch(tic, 1.5 + 0.2 * ((k * 7) % 3)), c["crea"] + 0.07 * k, -31, 0.04, 0.001, 0.02)
    put(_pitch(w2, 1.0), c["importa"] - 0.5, -26, 0.7)
    put(_pitch(L("golpe"), 1.1), c["importa"] + 0.6, -24, 0.4, 0.002, 0.15)
    for i in range(0, 48, 3): put(_pitch(flip, 1.2 + 0.02 * (i % 9)), c["importa"] + 0.6 + 0.035 * i, -32, 0.2, 0.002, 0.06)
    put(_pitch(L("destello"), 1.1), c["limite"] - 0.05, -25, 0.8)
    put(_pitch(toque, 1.2), c["sitio"] - 0.03, -26, 0.4)
    # la pregunta: latido; ¿ %?
    put(_loop(_load("latido"), 4.0), c["verdad"], -31, c["marca"] - c["verdad"] - 0.2, 0.2, 0.3)
    put(_pitch(L("nota"), 1.0), c["ayer"] - 0.1, -26, 0.7)
    # BOMBERADOS
    put(_pitch(wh, 0.75), c["marca"] - 0.3, -26, 0.8)
    put("marca", c["marca"] - 0.03, -23, 1.2, 0.002, 0.3)
    for k in range(6): put(_pitch(bub, 1.0 + 0.08 * k), c["marca"] + k * 0.08, -31, 0.12, 0.001, 0.04)
    y = np.tanh(out) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
