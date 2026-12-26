"""«Asiento trasero»: ajusta la voz de un capítulo con los tiempos REALES de cada palabra (asr_capN.json, Parakeet) y escribe tiempos_capN.json.
Uso: CAP=1 python3 ajustar_voz.py   (assets/voz_original_capN.mp3 + asr_capN.json + voz/capN_lineas.txt → assets/voz_capN.mp3)"""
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
CAP = os.environ.get("CAP", "1"); CAP = int(CAP) if CAP.isdigit() else CAP          # «2A»: el capítulo 2 con la respuesta A
TEMPO = 1.0           # Javi (11-11-2026): la voz a su velocidad natural, sin acelerarla; solo se recortan o se alargan los silencios
# Segundos de silencio DETRÁS de cada línea de voz/capN_lineas.txt. La voz viene casi sin pausas (≈ 0,15 s): en una serie de miedo el silencio
# es el que asusta, pero cada hueco largo lleva algo que pasa en la imagen (regla de los «parones»: nada de huecos vacíos de más de 0,8 s)
PAUSAS = {1: {1: 0.35, 2: 0.45, 3: 0.28, 4: 0.50, 5: 0.38, 6: 0.50, 7: 0.65, 8: 0.32, 9: 0.35, 10: 0.45, 11: 0.28,
              12: 0.70,       # la barra de la radio sube
              13: 0.42, 14: 0.95,   # la barra del aviso crece sola por encima
              15: 0.60, 16: 1.15,   # el asiento se hunde (cruje) ANTES de que lo diga
              17: 0.50, 18: 0.65, 19: 0.65,   # la cabeza empieza a girar y vuelve
              20: 0.30, 21: 0.60, 22: 0.75,   # silencio: solo limpias y lluvia
              23: 0.50, 24: 0.42, 25: 0.65, 26: 0.50, 27: 0.50,   # la cinta cruza
              28: 1.50},      # …CLIC… y nada
          # capítulo 2: todo seguido; los huecos largos llevan acción (abres la puerta, la mano se hunde en el cuero, el portazo, los dos dibujos)
          2: {1: .40, 2: .42, 3: .42, 4: .40, 5: .66, 6: .52, 7: .55, 8: .34, 9: .55, 10: .42, 11: .52, 12: .30, 13: .52, 14: .45, 15: .62, 16: .40, 17: .26, 18: .52, 19: .40, 20: .62, 21: .46, 22: .52, 23: .50, 24: .34, 25: .80},
          # capítulo 2 con la A, «El túnel»: los huecos largos son las lámparas que pasan, las gotas, las huellas y el dibujo que gira
          '2A': {1: .36, 2: .42, 3: .40, 4: .46, 5: .34, 6: .52, 7: .72, 8: .36, 9: .44, 10: .46, 11: .44, 12: .50, 13: .36, 14: .34, 15: .46, 16: .34, 17: .78, 18: .28, 19: .36, 20: .24, 21: .46, 22: .34, 23: .30, 24: .30, 25: .60, 26: .34, 27: .46, 28: .30, 29: .55, 30: .50, 31: .52, 32: .62}}
PAUSE = PAUSAS[CAP]
PAUSE_DEF = 0.35
INNER_MAX = 0.25; INNER_LONG = 0.45; INNER_COLON = 0.4; INNER_DOT = 0.35      # silencios dentro de una línea, como máximo
MIN_PAUSE = dict(PAUSE)   # si el silencio natural es más corto, se mete el que falta en el punto más callado
SIN_VOZ = 0


def nrm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def syl(w):
    return max(1, len(re.findall(r"[aeiouáéíóúü]+", w.lower())) + len(re.findall(r"\d", w)))


def main():
    lines = [l.strip() for l in open(os.path.join(ROOT, "voz", f"cap{CAP}_lineas.txt"), encoding="utf-8") if l.strip()]
    lines = lines[:len(lines) - SIN_VOZ]
    asr = json.load(open(os.path.join(ROOT, f"asr_cap{CAP}.json")))
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", os.path.join(ROOT, "assets", f"voz_original_cap{CAP}.mp3"), "-ac", "1",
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
    for L in range(len(lines) - 1):   # la frase acaba donde empieza el silencio más largo entre su última palabra y la frase siguiente (si no, ese silencio se tomaba por uno de dentro y se recortaba de más)
        w0 = st[last[L]]
        d = max(((g1 - g0, g0) for g0, g1 in gaps if w0 + 0.02 <= (g0 + g1) / 2 <= lstart[L + 1] + 0.07), default=None)
        if d:
            lend[L] = min(max(d[1], w0 + 0.08), lstart[L + 1])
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
    umbral = float((x[:len(x) // fr * fr].reshape(-1, fr) ** 2).mean(1).max()) * 10 ** -3.8     # el mismo de silences(): 38 dB por debajo de lo más fuerte
    inserts = []
    for L, want in MIN_PAUSE.items():
        a, b = st[last[L - 1]] + 0.12, lstart[L] + 0.02
        have = max([g1 - g0 for g0, g1 in gaps if a - 0.1 <= (g0 + g1) / 2 <= b + 0.05] or [0.0])
        if have >= want:
            continue
        i0, i1 = int(a * SR), int(b * SR)
        en = [float(np.mean(x[k:k + fr] ** 2)) for k in range(i0, i1 - fr, fr)]
        j = k = int(np.argmin(en))
        m = (i0 + j * fr + fr // 2) / SR
        if have == 0:                 # la pausa natural era de menos de 0,12 s: cuenta como parte de la pedida, y la frase ACABA ahí (si no, su final se apuntaba donde empieza la siguiente)
            if en[j] < umbral:
                while j > 0 and en[j - 1] < umbral:
                    j -= 1
                while k + 1 < len(en) and en[k + 1] < umbral:
                    k += 1
                have = (k - j + 1) * fr / SR
            lend[L - 1] = min(lend[L - 1], (i0 + j * fr) / SR)
        if have >= want:
            continue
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
    json.dump(out, open(os.path.join(ROOT, f"tiempos_cap{CAP}.json"), "w"), ensure_ascii=False, indent=1)
    print(f"voz original {sp1 - lstart[0]:.2f}s → sin pausas largas {len(y) / SR:.2f}s → atempo {TEMPO} → {len(y) / SR / TEMPO:.2f}s")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-af", f"rubberband=tempo={TEMPO:.4f}:formant=preserved", "-c:a", "libmp3lame", "-b:a", "192k",
                    os.path.join(ROOT, "assets", f"voz_cap{CAP}.mp3")], input=y.tobytes(), check=True)


if __name__ == "__main__":
    main()
