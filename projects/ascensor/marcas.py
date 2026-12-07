"""Escribe web/historia.js con los tiempos REALES de la voz (tiempos.json, de ajustar_voz.py): el inicio y el fin de cada plano y sus marcas
(el segundo en el que empieza cada palabra que cambia la imagen), y FIN.
A diferencia de la Luna, aquí no hay un plano por frase: el inicio (frases 1 y 2) es un solo plano con el congelado, el rebobinado es su
propio plano y el bucle final vuelve al palacio a mitad de la última frase. Cada plano dice dónde empieza:
  ('cero',)                    → en 0
  ('frase', k, d)              → d segundos desde la primera palabra de la frase k (d = −0,15: en la pausa, como en el Niágara)
  ('palabra', k, 'pal', d)     → d segundos desde la palabra «pal» de la frase k
y sus marcas: {frase: {marca: palabra}} o {frase: {marca: (palabra, n)}} para la n-ésima vez que sale la palabra en la frase.
    python3 marcas.py          (después de ajustar_voz.py; compose_ascensor.py lee los mismos tiempos)"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.subs import norm  # noqa: E402

COLA = 1.2          # segundos de imagen después de la última palabra (igual que compose_ascensor.py)

PLANOS = [
    ("palacio", "gancho", ("cero",),
     {1: dict(hombre="hombre", pedido="pedido", corten="corten", cuerda="cuerda"),
      2: dict(sale="sale", mal="mal", mata="mata", delante="delante", todos="todos")},
     "1–2 «Este hombre ha pedido que le corten la cuerda.» + «Si sale mal, se mata delante de todos.» — CLAVE (el INICIO NUEVO: el clímax\n"
     "  // primero). Primer fotograma ya en marcha: Otis de pie en la plataforma a ≈ 9 m dentro del palacio de hierro y cristal, el ayudante con\n"
     "  // el hacha levantada junto a la cuerda, la multitud abajo. «corten»: el hacha coge impulso. Frase 2: efecto vértigo hacia el suelo.\n"
     "  // «todos»: el hacha toca la cuerda, saltan las fibras… y TODO SE CONGELA (la cámara sigue moviéndose despacio dentro del instante)"),
    ("palacio", "rebobina", ("frase", 3, -0.15),
     {3: dict(dos="Dos", anos="años", antes="antes")},
     "3a «Dos años antes,» — RELLENO: REBOBINADO (todo hacia atrás muy deprisa y un contador en el aire 1854 → 1853 → 1852) y fundido\n"
     "  // a la fábrica"),
    ("fabrica", "fabrica", ("palabra", 3, "fábrica", -0.05),
     {3: dict(fabrica="fábrica", camas="camas", elisha="Elisha", otis="Otis", subir="subir", maquinas="máquinas", colgadas="colgadas",
              cuerda="cuerda")},
     "3b «…en una fábrica de camas, Elisha Otis tenía que subir máquinas colgadas de una cuerda.» — RELLENO: 3 planos (la nave con\n"
     "  // cabeceros de hierro apilados; Otis mirando arriba por el hueco, «• ELISHA OTIS»; la plataforma con una máquina que sube colgada)"),
    ("fabrica", "cae", ("frase", 4, -0.15),
     {4: dict(cuerda="cuerda", rompia="rompía", todo="todo", caia="caía")},
     "4 «Y si la cuerda se rompía, todo caía.» — CLAVE corta (el problema): la cuerda se deshilacha y se parte; la plataforma cae y se estrella"),
    ("freno", "muelle", ("frase", 5, -0.15),
     {5: dict(invento="inventó", freno="freno", mientras="mientras", cuerda="cuerda", tira="tira", muelle="muelle", curva="curva",
              esconde="esconde", garras="garras")},
     "5 «Así que inventó un freno: mientras la cuerda tira, un muelle se curva… y esconde dos garras.» — CLAVE (el mecanismo, paso a paso,\n"
     "  // en estudio blanco): la plataforma se monta sola entre las guías dentadas; la cuerda tira del centro del muelle de carro, el muelle se\n"
     "  // arquea y sus puntas recogen las dos garras, lejos de los dientes"),
    ("freno", "garras", ("frase", 6, -0.15),
     {6: dict(cuerda="cuerda", rompe="rompe", muelle="muelle", estira="estira", golpe="golpe", garras="garras", clavan="clavan",
              dientes="dientes", guias="guías")},
     "6 «Si la cuerda se rompe, el muelle se estira de golpe… y las garras se clavan en los dientes de las guías.» — CLAVE (el momento): la\n"
     "  // cuerda se parte, el muelle se aplana de golpe y empuja las garras hacia fuera; muy cerca, la garra entra en un diente y la plataforma para"),
    ("palacio", "desenlace", ("frase", 7, -0.15),
     {7: dict(anio="1854", ahora="Ahora", cortan="cortan", cuerda="cuerda", plataforma="plataforma", cae="cae", centimetros="centímetros",
              para="para")},
     "7 «1854. Ahora sí: cortan la cuerda… la plataforma cae unos centímetros… y se para.» — CLAVE (vuelta al primer fotograma: el desenlace):\n"
     "  // «NUEVA YORK · 1854»; esta vez el hacha corta; cámara lenta: la plataforma baja un palmo, las garras saltan y se para de golpe"),
    ("palacio", "salvo", ("frase", 8, -0.15),
     {8: dict(todo="Todo", salvo="salvo", caballeros="caballeros", todo2=("Todo", 2), salvo2=("salvo", 2))},
     "8 «“Todo a salvo, caballeros. Todo a salvo”.» — CLAVE (emoción): Otis se quita el sombrero; la frase escrita en el aire palabra a\n"
     "  // palabra con letra de la época (SIN subtítulo abajo); la gente aplaude y lanza sombreros"),
    ("ascensor", "cables", ("frase", 9, -0.15),
     {9: dict(hoy="Hoy", ascensor="ascensor", cuelga="cuelga", varios="varios", cables="cables", cada="cada", solo="solo")},
     "9 «Hoy tu ascensor cuelga de varios cables, y cada uno podría sostenerlo él solo.» — CLAVE (el «tú»): el hueco de un ascensor de hoy\n"
     "  // en corte; la cabina cuelga de seis cables; cinco se desvanecen y sigue colgada de uno"),
    ("ascensor", "paracaidas", ("frase", 10, -0.15),
     {10: dict(rompieran="rompieran", todos="todos", lleva="lleva", idea="idea", otis="Otis", cunas="cuñas", muerden="muerden",
               guias="guías", llama="llama", paracaidas="paracaídas")},
     "10 «Y si se rompieran todos… lleva la idea de Otis: unas cuñas que muerden las guías. Se llama paracaídas.» — CLAVE: se rompen los seis,\n"
     "  // la cabina cae, el limitador de velocidad se bloquea y tira de la palanca; las cuñas aprietan la guía y la cabina se para; «• PARACAÍDAS»"),
    ("ascensor", "cierre", ("frase", 11, -0.15),
     {11: dict(mandaselo="Mándaselo", sube="sube", andando="andando")},
     "11a «Mándaselo a quien sube andando…» — RELLENO: la cabina, ya a salvo, vuelve a subir y la cámara sube con ella hasta la oscuridad"),
    ("palacio", "final", ("palabra", 11, "miedo", -0.1),
     {11: dict(miedo="miedo", ascensor="ascensor")},
     "11b «…por miedo al ascensor.» — RELLENO (bucle): corte en la oscuridad al palacio; la cámara llega al encuadre del primer fotograma,\n"
     "  // con el hacha levantada: el último fotograma es el primero"),
]


def main():
    L = json.load(open(os.path.join(ROOT, "tiempos.json")))
    assert len(L) == 11, f"tiempos.json tiene {len(L)} frases (el guion tiene 11)"

    def palabra(k, w, n=1):
        hits = [x["start"] for x in L[k - 1]["words"] if norm(x["w"]) == norm(w)]
        if len(hits) < n:
            sys.exit(f"frase {k}: no está la palabra «{w}» ({n}.ª vez)")
        return hits[n - 1]

    starts = []
    for _, _, ini, _, _ in PLANOS:
        if ini[0] == "cero":
            starts.append(0.0)
        elif ini[0] == "frase":
            starts.append(round(L[ini[1] - 1]["words"][0]["start"] + ini[2], 2))
        else:
            starts.append(round(palabra(ini[1], ini[2]) + ini[3], 2))
    fin = round(L[-1]["end"] + COLA, 2)
    filas = []
    for i, (pieza, nombre, _, marcas, com) in enumerate(PLANOS):
        a = starts[i]
        b = fin if i == len(PLANOS) - 1 else starts[i + 1]
        m = {}
        for k, d in marcas.items():
            for key, w in d.items():
                m[key] = round(palabra(k, *w) if isinstance(w, tuple) else palabra(k, w), 2)
        bad = [k for k, v in m.items() if not a <= v < b]
        print(f"{i + 1:2d} {pieza + '/' + nombre:22s} {a:6.2f}–{b:6.2f} ({b - a:4.2f} s)" + (f"  ¡marcas fuera del plano: {bad}!" if bad else ""))
        bs = "FIN" if i == len(PLANOS) - 1 else f"{b:.2f}"
        filas.append(f"  // {com}\n  {{ a: {a:.2f}, b: {bs}, pieza: '{pieza}', nombre: '{nombre}', m: {{ "
                     + ", ".join(f"{k}: {v:.2f}" for k, v in m.items()) + " } },")
    coma = lambda v: f"{v:.2f}".replace(".", ",")
    js = (
        "// «El ascensor de Otis»: LA HISTORIA. Lista de planos sobre la voz de Javi (ElevenLabs, 7-12; tiempos.json: cada palabra con su segundo).\n"
        "// ESCRITO POR marcas.py (no editar a mano los tiempos: cambiar marcas.py y volver a ejecutarlo).\n"
        "// Cada plano: [a, b) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro de la pieza y las marcas: los segundos\n"
        "// (absolutos) de las palabras en las que la imagen tiene que cambiar. Regla 4 (REGLAS.md): RELLENO = planos cortos (≈ 1 s); CLAVE = el tiempo.\n"
        "// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.\n"
        f"export const FIN = {fin:.2f};   // la voz acaba en {coma(L[-1]['end'])} s; {coma(COLA)} s de cola (igual que el montaje: compose_ascensor.py)\n\n"
        "export const PLANOS = [\n" + "\n".join(filas) + "\n];\n\n"
        "export function planoEn(t) {\n"
        "  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];\n"
        "  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;\n"
        "  return { ...p, o: { ...(p.o || {}), m } };\n"
        "}\n")
    open(os.path.join(ROOT, "web", "historia.js"), "w", encoding="utf-8").write(js)
    print(f"FIN = {fin:.2f} → {int(round(fin * 60))} fotogramas a 60 fps; historia.js escrito")


if __name__ == "__main__":
    main()
