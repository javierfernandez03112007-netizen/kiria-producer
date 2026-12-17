"""El RELOJ de «El volante sin barra» (versión 2; Javi, 17-12: «hay varios parones en el vídeo»).

La escena (web/planos.js) sigue contada con los tiempos de la primera voz (web/tiempos_escena.json, fin de la escena 46,55 s). La voz nueva
(ajustar_voz.py → tiempos.json) es la misma lectura con las pausas entre frases más cortas (0,45–0,8 s en vez de 0,5–1,7 s). Este script
escribe web/reloj.json con los tramos [n0, n1, o0, o1] que pasan el segundo del vídeo (n) al de la escena (o):
  - mientras se habla, velocidad 1: o = n + desfase (cada palabra cae en su suceso, como en la primera versión)
  - en cada pausa entre frases, la escena va más deprisa para no quedarse parada: o = o0 + (n1 − n0) · H(x), x = (n − n0) / (n1 − n0),
    H(x) = (2 − 2r) x³ + (3r − 3) x² + x con r = (o1 − o0) / (n1 − n0): H(0) = 0, H(1) = r y velocidad 1 en los dos bordes (sin tirones)
  - la cola (después de la última palabra, hasta el fin de la escena) igual: el último fotograma sigue enlazando con el 0 (bucle)
web/main.js lo lee y pinta cada fotograma en o = S(n); compose_volante.py pone los efectos en n = S⁻¹(o) y render_final.sh saca de aquí
cuántos fotogramas hay.

    python3 reloj.py            (después de cada ajustar_voz.py)
"""
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
ESCENA = json.load(open(os.path.join(ROOT, "web", "tiempos_escena.json")))
VOZ = json.load(open(os.path.join(ROOT, "tiempos.json")))
FIN_ESCENA = 46.55            # export const FIN de web/historia.js
COLA = 0.95                   # s de vídeo desde la última palabra hasta el final (en la escena son 1,1 s)
FPS = 60


def tramos():
    T = []
    for i, (e, v) in enumerate(zip(ESCENA, VOZ)):
        n0, n1, o0, o1 = v["start"], v["end"], e["start"], e["end"]
        if T and n0 > T[-1][1] + 1e-6:                               # la pausa antes de esta frase
            T.append([T[-1][1], n0, T[-1][3], o0])
        elif not T and n0 > 1e-6:
            T.append([0.0, n0, 0.0, o0])
        T.append([n0, n1, o0, o1])
    fin = round(round((T[-1][1] + COLA) * FPS) / FPS, 4)
    T.append([T[-1][1], fin, T[-1][3], FIN_ESCENA])
    return [[round(x, 4) for x in t] for t in T], fin


def S(n, T):
    """segundo del vídeo → segundo de la escena (la misma cuenta que web/main.js)"""
    if n <= T[0][0]: return n - T[0][0] + T[0][2]
    for n0, n1, o0, o1 in T:
        if n <= n1:
            x, r = (n - n0) / (n1 - n0), (o1 - o0) / (n1 - n0)
            return o0 + (n1 - n0) * ((2 - 2 * r) * x ** 3 + (3 * r - 3) * x ** 2 + x)
    return T[-1][3] + (n - T[-1][1])


def Sinv(o, T):
    """segundo de la escena → segundo del vídeo (S es creciente: bisección)"""
    if o <= T[0][2]: return o - T[0][2] + T[0][0]
    if o >= T[-1][3]: return T[-1][1] + (o - T[-1][3])
    a, b = T[0][0], T[-1][1]
    for _ in range(60):
        m = (a + b) / 2
        if S(m, T) < o: a = m
        else: b = m
    return (a + b) / 2


if __name__ == "__main__":
    T, fin = tramos()
    for n0, n1, o0, o1 in T:
        r = (o1 - o0) / (n1 - n0)
        print(f"vídeo {n0:6.2f}–{n1:6.2f}  escena {o0:6.2f}–{o1:6.2f}  velocidad {r:4.2f}" + (f" (máx. {1 + 1.5 * (r - 1):.2f})" if r > 1.001 else ""))
    json.dump({"fin_video": fin, "fin_escena": FIN_ESCENA, "fps": FPS, "tramos": T}, open(os.path.join(ROOT, "web", "reloj.json"), "w"), indent=1)
    print(f"fin del vídeo {fin} s ({int(round(fin * FPS))} fotogramas; antes {FIN_ESCENA} s) → web/reloj.json")
