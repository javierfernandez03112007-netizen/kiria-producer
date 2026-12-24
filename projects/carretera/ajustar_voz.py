"""«La carretera que carga los eléctricos» (copia de projects/molino/ajustar_voz.py). Ajusta la voz con los tiempos REALES de cada palabra (reconocimiento de voz, asr_original.json):
acorta pausas entre frases y silencios internos, acelera un poco (atempo) y escribe tiempos.json.
Uso: python3 ajustar_voz.py   (assets/voz_original.mp3 + asr_original.json + script.txt → assets/voz.mp3 + tiempos.json)
asr_original.json: [{w, start, end}] de Parakeet TDT v3 (sherpa-onnx), ver FUENTES.md."""
import difflib
import json
import os
import re
import subprocess
import sys
import unicodedata

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.audio import silences  # noqa: E402

SR = 44100
TEMPO = 1.0           # Javi (11-11-2026): la voz a su velocidad natural, sin acelerarla; solo se recortan o se alargan los silencios
# Javi (10-12-2026, regla 5): «explicarlo lentamente» → la voz grabada va a ≈ 3 palabras/s; lo lento lo ponen las pausas detrás de cada
# idea, con la imagen enseñándola sin voz (volante, 17-12): tras el gancho, la barra que se borra; tras «¿Y si falla?», la señal que
# parpadea y las ruedas que tiemblan; tras «mueve las ruedas», los engranajes; tras «ya no existe», el polvo de acero que se va; tras
# «lo giras», el número del sensor; tras «las gira», el motor y las ruedas; tras «media vuelta», la cota de 170°; tras «sigue», el cable
# cortado y el otro que sigue; tras «por separado», el coche que gira sin dirección (el clímax)
# Javi (17-12, tras ver el vídeo): «hay varios parones» → los huecos de 1,0–1,7 s se notaban como paradas (la lección 9 de MEMORIA:
# entre frases ≤ 0,9 s). Ahora 0,45–0,8 s; la escena va en su reloj de antes (web/tiempos_escena.json) y main.js la pasa al de la voz
# con web/reloj.json (reloj.py): en cada hueco la imagen va más deprisa, en lo que se dice a su velocidad
# carretera (24-12): Javi pidió «que no pase todo rápido, que vaya contándose bien» → algo más de pausa tras cada idea clave (bobinas,
# campo, batería, «se apaga», 300 kW, más barato), sin pasar de 0,8 s (los «parones» del volante)
PAUSE = {1: 0.45, 2: 0.55, 3: 0.6, 4: 0.7, 5: 0.55, 6: 0.7, 7: 0.75, 8: 0.6, 9: 0.75, 10: 0.7, 11: 0.6, 12: 0.7, 13: 0.55}
PAUSE_DEF = 0.6
INNER_MAX = 0.2      # silencios internos (comas) como máximo
INNER_LONG = 0.45     # silencio tras «…» dentro de la frase: pausa dramática (el «12,7 KG», el V16 que cae, la luz que corre)
INNER_COLON = 0.4     # silencio tras «:» («cerca del eje:», «desde el pomo:», «en un coche:»): la imagen cambia ahí (lata → puerta,
# la puerta se abre, el coche se dibuja)
INNER_DOT = 0.35      # silencio tras un punto dentro de la frase
MIN_PAUSE = dict(PAUSE)   # si el silencio natural es más corto, se mete el que falta en el punto más callado
SIN_VOZ = int(os.environ.get("SIN_VOZ", 0))   # 0: la voz trae todas las frases (17-12: 118 palabras; Javi grabó sin «Al final te lo digo»)


def nrm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def syl(w):
    return max(1, len(re.findall(r"[aeiouáéíóúü]+", w.lower())) + len(re.findall(r"\d", w)))


def main():
    lines = [l.strip() for l in open(os.path.join(ROOT, os.environ.get("GUION", "script.txt")), encoding="utf-8") if l.strip()]   # GUION=otro.txt: otro guion
    lines = lines[:len(lines) - SIN_VOZ]
    asr = json.load(open(os.path.join(ROOT, "asr_original.json")))
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", os.path.join(ROOT, "assets", "voz_original.mp3"), "-ac", "1",
                          "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    gaps, sp0, sp1 = silences(x, SR)
    # palabras del guion ↔ palabras reconocidas (las que no casan se reparten por sílabas entre sus vecinas)
    sw = [(li, w) for li, l in enumerate(lines) for w in l.split()]
    A, B = [nrm(w) for _, w in sw], [nrm(a["w"]) for a in asr]
    st = [None] * len(sw)
    stl = [None] * len(sw)    # inicio del ÚLTIMO trozo reconocido de cada palabra («1202.» ≈ «1, 2, 0, 2.»): para saber dónde acaba la frase
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                st[i1 + k] = asr[j1 + k]["start"]
        elif tag == "replace" and i2 - i1 >= 1:
            t0, t1 = asr[j1]["start"], (asr[j2]["start"] if j2 < len(asr) else asr[j2 - 1]["end"])
            ws = np.array([syl(sw[i][1]) for i in range(i1, i2)], float)
            c = np.concatenate([[0], np.cumsum(ws)]) / ws.sum()
            for k in range(i2 - i1):
                st[i1 + k] = t0 + c[k] * (t1 - t0) * 0.9
            if i2 - i1 == 1:
                stl[i1] = asr[j2 - 1]["start"]
            print("  repartidas:", " ".join(sw[i][1] for i in range(i1, i2)), "≈", " ".join(asr[j]["w"] for j in range(j1, j2)))
    for i in range(len(st)):          # huecos sueltos (palabras que el reconocedor no oyó): entre sus vecinas
        if st[i] is None:
            a = next(st[k] for k in range(i - 1, -1, -1) if st[k] is not None)
            b = next((st[k] for k in range(i + 1, len(st)) if st[k] is not None), a + 0.3)
            st[i] = a + 0.5 * (b - a)
            print("  sin oír:", sw[i][1])

    # el reconocedor da tiempos de 80 ms: si una palabra «empieza» dentro de un silencio, empieza al acabar ese silencio
    for i in range(len(st)):
        g = next(((a, b) for a, b in gaps if a - 0.02 <= st[i] < b), None)
        if g:
            st[i] = g[1]

    # palabras que han quedado pegadas (mismo silencio): se reparten por sílabas hasta la siguiente
    i = 0
    while i < len(st) - 1:
        j = i
        while j + 1 < len(st) and st[j + 1] - st[i] < 0.07 * (j + 1 - i):
            j += 1
        if j > i:
            nxt = st[j + 1] if j + 1 < len(st) else st[j] + 0.25 * (j - i + 1)
            ws = np.array([syl(sw[k][1]) for k in range(i, j + 1)], float)
            c = np.concatenate([[0], np.cumsum(ws)]) / ws.sum()
            for k in range(i, j + 1):
                st[k] = st[i] + c[k - i] * (nxt - st[i]) * 0.9
        i = j + 1

    def speech_end(t):                # dónde acaba de verdad la voz después de t (inicio del siguiente silencio)
        g = next((a for a, b in gaps if a > t + 0.08), sp1)
        return g
    first = [next(i for i, (li, _) in enumerate(sw) if li == L) for L in range(len(lines))]
    last = [max(i for i, (li, _) in enumerate(sw) if li == L) for L in range(len(lines))]
    lstart = [st[first[L]] for L in range(len(lines))]
    stl = [max(a, b) if a is not None else b for a, b in zip(stl, st)]
    lend = [min(speech_end(stl[last[L]]), lstart[L + 1] if L + 1 < len(lines) else sp1) for L in range(len(lines))]
    # cortes: silencios más largos de lo deseado
    cuts = []
    for a, b in gaps:
        m = (a + b) / 2
        L = next((L for L in range(len(lines) - 1) if lend[L] - 0.06 <= m <= lstart[L + 1] + 0.06), None)
        want = PAUSE.get(L + 1, PAUSE_DEF) if L is not None else INNER_MAX
        if L is None:
            k = max((i for i in range(len(st)) if st[i] < a), default=None)
            if k is not None and (sw[k][1].endswith("…")):
                want = INNER_LONG
            elif k is not None and sw[k][1].endswith(":"):
                want = INNER_COLON
            elif k is not None and sw[k][1].rstrip("»”\"").endswith((".", "?")) and k != last[sw[k][0]]:
                want = INNER_DOT
        if b - a > want:
            cuts.append((a, b, want))
    # silencio que falta entre frases pegadas: se mete en el punto más callado entre la última palabra y la siguiente frase
    fr = int(0.01 * SR)
    inserts = []
    for L, want in MIN_PAUSE.items():
        a, b = st[last[L - 1]] + 0.12, lstart[L] + 0.02
        have = max([g1 - g0 for g0, g1 in gaps if a - 0.1 <= (g0 + g1) / 2 <= b + 0.05] or [0.0])
        if have >= want:
            continue
        i0, i1 = int(a * SR), int(b * SR)
        en = [float(np.mean(x[k:k + fr] ** 2)) for k in range(i0, i1 - fr, fr)]
        m = (i0 + int(np.argmin(en)) * fr + fr // 2) / SR
        inserts.append((m, want - have))
        print(f"  pausa tras la frase {L}: {have:.2f}s → {want:.2f}s (en {m:.2f}s)")
    s0 = max(0, int(lstart[0] * SR) - int(0.06 * SR))
    s1 = int(sp1 * SR)
    parts, pos, kp = [], s0, [(s0 / SR, 0.0)]
    ev = sorted([((a + b) / 2, "cut", (a, b, want)) for a, b, want in cuts] + [(m, "ins", d) for m, d in inserts])
    for m, kind, arg in ev:
        if kind == "ins":
            e = int(m * SR)
            parts.append(x[pos:e])
            nt = sum(len(p) for p in parts) / SR
            kp += [(e / SR, nt)]
            parts.append(np.zeros(int(arg * SR), np.float32))
            kp += [(e / SR + 1e-6, nt + arg)]
            pos = e
            continue
        a, b, want = arg
        e = int((a + want / 2) * SR)                 # se queda «want» de silencio (la mitad a cada lado) y se quita el resto
        parts.append(x[pos:e])
        nt = sum(len(p) for p in parts) / SR
        kp += [(e / SR, nt)]
        pos = int((b - want / 2) * SR)
        kp += [(pos / SR, nt)]
    parts.append(x[pos:s1 + int(0.25 * SR)])
    y = np.concatenate(parts)
    kp += [((s1 + int(0.25 * SR)) / SR, len(y) / SR)]
    ko, kn = np.array(kp).T

    def remap(t):
        return float(np.interp(t, ko, kn)) / TEMPO

    out = []
    for L, l in enumerate(lines):
        idx = list(range(first[L], last[L] + 1))
        ws = []
        for n, i in enumerate(idx):
            e = st[idx[n + 1]] if n + 1 < len(idx) else lend[L]
            ws.append(dict(w=sw[i][1], start=round(remap(st[i]), 3), end=round(remap(e), 3)))
        out.append(dict(text=l, start=round(remap(lstart[L]), 3), end=round(remap(lend[L]), 3), words=ws))
    json.dump(out, open(os.path.join(ROOT, "tiempos.json"), "w"), ensure_ascii=False, indent=1)
    print(f"voz original {sp1 - lstart[0]:.2f}s → sin pausas largas {len(y) / SR:.2f}s → atempo {TEMPO} → {len(y) / SR / TEMPO:.2f}s")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-af", f"rubberband=tempo={TEMPO:.4f}:formant=preserved", "-c:a", "libmp3lame", "-b:a", "192k",
                    os.path.join(ROOT, "assets", "voz.mp3")], input=y.tobytes(), check=True)


if __name__ == "__main__":
    main()
