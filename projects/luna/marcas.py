"""Escribe en web/historia.js los tiempos REALES de la voz (tiempos.json): el inicio y el fin de cada plano y sus marcas (el segundo en el que
empieza cada palabra que cambia la imagen), y FIN. Un plano por frase; cada plano empieza 0,15 s antes de la primera palabra de su frase
(en la pausa), como en «La central del Niágara». No toca nada más del archivo (comentarios, `o`, planoEn).
La frase 10 («Mándaselo…») NO está en la voz (ElevenLabs la cortó; Javi, 6-12: «trabaja sobre lo que hay»): si tiempos.json trae una frase
menos que MARCAS, el último plano empieza 0,25 s después de la última palabra, dura CTA_DUR y sus marcas son los instantes en los que entra
cada palabra del texto escrito en pantalla (compose_luna.py lo pinta con los mismos CTA, CTA_T0 y CTA_PASO).
    python3 marcas.py          (después de ajustar_voz.py; compose_luna.py lee las mismas palabras en times())"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.subs import norm  # noqa: E402

# frase → {marca: palabra} (la primera vez que sale la palabra en esa frase)
MARCAS = {
    1: dict(programa="programa", luna="Luna", tejio="tejió", mano="mano"),
    2: dict(anio="1961", kennedy="Kennedy", luna="Luna", decada="década"),
    3: dict(equipo="equipo", hamilton="Hamilton", instrucciones="instrucciones", nave="nave"),
    4: dict(guardarlas="guardarlas", tejieron="tejieron", mujeres="mujeres", hilo="hilo", cobre="cobre", miles="miles", anillos="anillos"),
    5: dict(cruzaba="cruzaba", uno="uno", rodeaba="rodeaba", cero="cero", nada="nada", borrarlas="borrarlas"),
    6: dict(veinte="20", anio="1969", minutos="minutos", posarse="posarse", luna="Luna", alarma="alarma", codigo="1202"),
    7: dict(ordenador="ordenador", sobrecargado="sobrecargado", programa="programa", solto="soltó", importante="importante",
            justo="justo", posarse="posarse"),
    8: dict(siete="Siete", houston="Houston", base="Base", aguila="Águila", aterrizado="aterrizado"),
    9: dict(programa="programa", menos="menos", foto="foto", movil="móvil"),
    10: dict(mandaselo="Mándaselo", luna="Luna", mentira="mentira"),
}
COLA = 1.2          # segundos de imagen después de la última palabra (igual que compose_luna.py)
CTA = "Mándaselo a quien dice que lo de la Luna fue mentira."      # la frase 10, escrita en pantalla (sin voz)
CTA_T0, CTA_PASO, CTA_DUR = 0.15, 0.04, 3.36   # entra 0,15 s después de empezar el plano final, una palabra cada 0,04 s; el plano dura 3,36 s


def main():
    L = json.load(open(os.path.join(ROOT, "tiempos.json")))
    sin_voz = len(L) == len(MARCAS) - 1
    assert sin_voz or len(L) == len(MARCAS), f"tiempos.json tiene {len(L)} frases y MARCAS {len(MARCAS)}"
    a = [0.0] + [round(l["words"][0]["start"] - 0.15, 2) for l in L[1:]]
    if sin_voz:
        a.append(round(L[-1]["end"] + 0.25, 2))
        fin = round(a[-1] + CTA_DUR, 2)
    else:
        fin = round(L[-1]["end"] + COLA, 2)
    path = os.path.join(ROOT, "web", "historia.js")
    src = open(path, encoding="utf-8").read()
    pat = re.compile(r"\{ a: [\d.]+, b: (?:[\d.]+|FIN), (pieza: '\w+', nombre: '\w+'), m: \{[^}]*\}")
    found = list(pat.finditer(src))
    assert len(found) == len(MARCAS), f"historia.js tiene {len(found)} planos y MARCAS {len(MARCAS)}"
    cta = [norm(w) for w in CTA.split()]
    out, pos = [], 0
    for i, mt in enumerate(found):
        m = {}
        if i < len(L):
            ws = {norm(w["w"]): w["start"] for w in reversed(L[i]["words"])}      # (reversed: se queda la primera vez que sale)
            for k, w in MARCAS[i + 1].items():
                if norm(w) not in ws:
                    sys.exit(f"frase {i + 1}: no está la palabra «{w}» (marca {k})")
                m[k] = round(ws[norm(w)], 2)
        else:                                                                      # el plano final sin voz: el texto escrito
            for k, w in MARCAS[i + 1].items():
                m[k] = round(a[i] + CTA_T0 + cta.index(norm(w)) * CTA_PASO, 2)
        b = "FIN" if i == len(found) - 1 else f"{a[i + 1]:.2f}"
        txt = f"{{ a: {a[i]:.2f}, b: {b}, {mt.group(1)}, m: {{ " + ", ".join(f"{k}: {v:.2f}" for k, v in m.items()) + " }"
        out += [src[pos:mt.start()], txt]
        pos = mt.end()
        dur = (fin if i == len(found) - 1 else a[i + 1]) - a[i]
        bad = [k for k, v in m.items() if not a[i] <= v < a[i] + dur]
        print(f"{i + 1:2d} {mt.group(1):40s} {a[i]:6.2f}–{a[i] + dur:6.2f} ({dur:4.2f} s)" + (f"  ¡marcas fuera del plano: {bad}!" if bad else ""))
    out.append(src[pos:])
    coma = lambda v, d: f"{v:.{d}f}".replace(".", ",")
    if sin_voz:
        linea = (f"export const FIN = {fin:.2f};   // la voz acaba en {coma(L[-1]['end'], 2)} s; el plano final (sin voz: «Mándaselo…» escrito) "
                 f"dura {coma(CTA_DUR, 2)} s (igual que el montaje: compose_luna.py)")
    else:
        linea = (f"export const FIN = {fin:.2f};   // la voz acaba en {coma(L[-1]['end'], 2)} s; ≈ {coma(COLA, 1)} s de cola "
                 f"(igual que el montaje: compose_luna.py)")
    new = re.sub(r"export const FIN = [\d.]+;[^\n]*", lambda _: linea, "".join(out), count=1)
    open(path, "w", encoding="utf-8").write(new)
    print(f"FIN = {fin:.2f} → {int(round(fin * 60))} fotogramas a 60 fps; historia.js escrito")


if __name__ == "__main__":
    main()
