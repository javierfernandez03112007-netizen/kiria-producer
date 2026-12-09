"""Escribe web/historia.js con los tiempos REALES de la voz de Javi (tiempos.json, de ajustar_voz.py).
En este vídeo no hay planos: es UNA sola cámara continua en un solo estudio blanco (formato que pidió Javi el 8-12). Por eso historia.js
no lleva una lista de planos sino:
  M      → las MARCAS: el segundo (absoluto) en que empieza cada palabra que cambia la imagen (main.js y las piezas cuelgan todo de aquí)
  F      → el inicio y el fin de cada frase (a, b)
  TRAMOS → los tramos del vídeo (nombre, a, b) para orientarse (laboratorio, informes); no son cortes de cámara
  RUGIDO → el hueco sin voz antes del cierre (el coche ruge y arranca)
  FIN    → el último segundo de imagen (la voz acaba + COLA)
    python3 marcas.py          (después de ajustar_voz.py; compose_tourbillon.py lee los mismos tiempos)"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.subs import norm  # noqa: E402

COLA = 1.2          # segundos de imagen después de la última palabra (igual que compose_tourbillon.py)

# marca → (frase, palabra) o (frase, palabra, n.ª vez que sale en la frase)
MARCAS = {
    # 1 «El nuevo Bugatti tiene dieciséis cilindros y necesita tres motores eléctricos.»
    "nuevo": (1, "nuevo"), "bugatti": (1, "Bugatti"), "dieciseis": (1, "dieciséis"), "cilindros": (1, "cilindros"),
    "necesita": (1, "necesita"), "tres": (1, "tres"), "motores": (1, "motores"), "electricos": (1, "eléctricos"),
    # 2 «Sus relojes los montan relojeros suizos: más de seiscientas piezas, con zafiros y rubíes.»
    "sus": (2, "Sus"), "relojes": (2, "relojes"), "montan": (2, "montan"), "relojeros": (2, "relojeros"), "suizos": (2, "suizos"),
    "mas": (2, "más"), "seiscientas": (2, "seiscientas"), "piezas": (2, "piezas"), "zafiros": (2, "zafiros"), "rubies": (2, "rubíes"),
    # 3 «Detrás de ti va el motor. Vamos a sacarlo.»
    "detras": (3, "Detrás"), "ti": (3, "ti"), "motor3": (3, "motor"), "vamos": (3, "Vamos"), "sacarlo": (3, "sacarlo"),
    # 4 «En cada cilindro, una chispa hace explotar aire y gasolina… y la explosión empuja el pistón, que hace girar el cigüeñal.»
    "en4": (4, "En"), "cilindro": (4, "cilindro"), "chispa": (4, "chispa"), "explotar": (4, "explotar"), "aire": (4, "aire"),
    "gasolina": (4, "gasolina"), "explosion": (4, "explosión"), "empuja": (4, "empuja"), "piston": (4, "pistón"),
    "girar": (4, "girar"), "ciguenal": (4, "cigüeñal"),
    # 5 «A nueve mil vueltas, el motor hace mil doscientas explosiones por segundo.»
    "nueve": (5, "nueve"), "vueltas": (5, "vueltas"), "motor5": (5, "motor"), "mil5": (5, "mil", 2), "doscientas": (5, "doscientas"),
    "explosiones": (5, "explosiones"), "segundo": (5, "segundo"),
    # 6 «Su antecesor llevaba cuatro turbos: meten aire a presión… más aire, más explosión.»
    "antecesor": (6, "antecesor"), "cuatro": (6, "cuatro"), "turbos": (6, "turbos"), "meten": (6, "meten"), "aire6": (6, "aire"),
    "presion": (6, "presión"), "masaire": (6, "más"), "aire6b": (6, "aire", 2), "masexplosion": (6, "más", 2),
    "explosion6": (6, "explosión"),
    # 7 «Pero un turbo tarda en soplar: necesita que el motor ya vaya rápido.»
    "pero7": (7, "Pero"), "turbo7": (7, "turbo"), "tarda": (7, "tarda"), "soplar": (7, "soplar"), "necesita7": (7, "necesita"),
    "motor7": (7, "motor"), "rapido": (7, "rápido"),
    # 8 «Este no lleva ni uno: pesa ciento cincuenta kilos menos… pero le falta ese empujón.»
    "este": (8, "Este"), "uno": (8, "uno"), "pesa": (8, "pesa"), "ciento": (8, "ciento"), "kilos": (8, "kilos"), "menos": (8, "menos"),
    "pero8": (8, "pero"), "falta": (8, "falta"), "empujon": (8, "empujón"),
    # 9 «Por eso lleva los eléctricos: hacen lo que hacían los turbos… pero desde parado.»
    "eso": (9, "eso"), "electricos9": (9, "eléctricos"), "hacen": (9, "hacen"), "turbos9": (9, "turbos"), "pero9": (9, "pero"),
    "desde": (9, "desde"), "parado": (9, "parado"),
    # 10 «Mil de gasolina, ochocientos eléctricos: mil ochocientos caballos.»
    "mil10": (10, "Mil"), "gasolina10": (10, "gasolina"), "ochocientos10": (10, "ochocientos"), "electricos10": (10, "eléctricos"),
    "mil10b": (10, "mil", 2), "ochocientos10b": (10, "ochocientos", 2), "caballos": (10, "caballos"),
    # 11 «Mándaselo a quien dice que la gasolina está muerta.»
    "mandaselo": (11, "Mándaselo"), "dice": (11, "dice"), "gasolina11": (11, "gasolina"), "muerta": (11, "muerta"),
}

# tramos (para orientarse; la cámara NO corta entre ellos): nombre, empieza en (frase, desfase) o 0
TRAMOS = [
    ("dron", 0),                 # 1: el coche rugiendo en marcha, visto por el dron; 16 destellos; los 3 eléctricos
    ("picado", (1, "fin", 0.0)),  # pausa tras el gancho: el dron se lanza en picado y entra en la cabina por el techo
    ("relojes", (2, 0.0)),        # 2: el cuadro de relojería con buje fijo, despiece, zafiro y rubí
    ("sacar", (3, -0.15)),        # 3: la cámara mira atrás; el motor sube y sale del coche; el coche se va
    ("cilindro", (4, -0.3)),      # 4: un cilindro en corte, a cámara lenta: chispa, explosión, pistón, cigüeñal
    ("v16", (5, -0.15)),          # 5: el V16 entero acelerando: 9.000 vueltas, 1.200 explosiones por segundo
    ("turbos", (6, -0.15)),       # 6: los cuatro turbos fantasma del antecesor
    ("retraso", (7, -0.15)),      # 7: el turbo tarda en soplar
    ("sinturbos", (8, -0.15)),    # 8: se van los turbos: −150 kg, pero falta empujón
    ("electricos", (9, -0.15)),   # 9: llegan los tres eléctricos y la batería; empujan desde parado
    ("montaje", (10, -0.15)),     # 10: todo vuelve a entrar en el coche; 1.000 + 800 = 1.800 CV
    ("rugido", (10, "fin", 0.0)),  # hueco sin voz: el coche ruge y arranca (0–100 en 2,0 s)
    ("cierre", (11, -0.15)),      # 11: el dron sigue al coche hasta el encuadre del primer fotograma (bucle)
]


def main():
    L = json.load(open(os.path.join(ROOT, "tiempos.json")))
    assert len(L) == 11, f"tiempos.json tiene {len(L)} frases (lo grabado tiene 11)"

    def palabra(k, w, n=1):
        hits = [x["start"] for x in L[k - 1]["words"] if norm(x["w"]) == norm(w)]
        if len(hits) < n:
            sys.exit(f"frase {k}: no está la palabra «{w}» ({n}.ª vez)")
        return hits[n - 1]

    M = {k: round(palabra(*v), 2) for k, v in MARCAS.items()}
    F = [(round(l["start"], 2), round(l["end"], 2)) for l in L]
    fin = round(L[-1]["end"] + COLA, 2)
    rugido = (F[9][1], F[10][0])

    ini = []
    for _, s in TRAMOS:
        if s == 0:
            ini.append(0.0)
        elif s[1] == "fin":
            ini.append(round(F[s[0] - 1][1] + s[2], 2))
        else:
            ini.append(round(F[s[0] - 1][0] + s[1], 2))
    tramos = [(n, ini[i], ini[i + 1] if i + 1 < len(ini) else fin) for i, (n, _) in enumerate(TRAMOS)]
    for n, a, b in tramos:
        print(f"{n:11s} {a:6.2f}–{b:6.2f} ({b - a:4.2f} s)")

    coma = lambda v: f"{v:.2f}".replace(".", ",")
    js = (
        "// «El Bugatti Tourbillon por dentro»: LOS TIEMPOS de la voz de Javi (ElevenLabs, 9-12; tiempos.json: cada palabra con su segundo).\n"
        "// ESCRITO POR marcas.py (no editar a mano: cambiar marcas.py y volver a ejecutarlo).\n"
        "// Una sola cámara continua: no hay planos. M = segundo (absoluto) en que empieza cada palabra que cambia la imagen; F = inicio y fin\n"
        "// de cada frase; TRAMOS = partes del vídeo para orientarse (no son cortes); RUGIDO = hueco sin voz antes del cierre.\n"
        f"export const FIN = {fin:.2f};   // la voz acaba en {coma(L[-1]['end'])} s; {coma(COLA)} s de cola (igual que el montaje)\n"
        f"export const RUGIDO = [{rugido[0]:.2f}, {rugido[1]:.2f}];\n"
        "export const F = [\n" + "\n".join(f"  [{a:.2f}, {b:.2f}],   // {i + 1} {L[i]['text']}" for i, (a, b) in enumerate(F)) + "\n];\n"
        "export const M = {\n" + "\n".join(
            "  " + ", ".join(f"{k}: {M[k]:.2f}" for k in MARCAS if MARCAS[k][0] == f) + ","
            for f in range(1, 12)) + "\n};\n"
        "export const TRAMOS = [\n" + "\n".join(f"  ['{n}', {a:.2f}, {b:.2f}]," for n, a, b in tramos) + "\n];\n"
        "export const tramoEn = t => TRAMOS.find(x => t >= x[1] && t < x[2]) || TRAMOS[TRAMOS.length - 1];\n")
    open(os.path.join(ROOT, "web", "historia.js"), "w", encoding="utf-8").write(js)
    print(f"FIN = {fin:.2f} → {int(round(fin * 60))} fotogramas a 60 fps; rugido {rugido[0]:.2f}–{rugido[1]:.2f}; historia.js escrito")


if __name__ == "__main__":
    main()
