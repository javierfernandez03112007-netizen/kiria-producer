"""Comprueba que cada cue de video.json encuentra su palabra en tiempos.json y enseña cuándo cae (antes de renderizar).
Uso: python3 bomberados/plantillas/pregunta/revisar_cues.py projects/<p>   → sale con 1 si falta alguna"""
import json
import os
import re
import sys
import unicodedata

P = sys.argv[1]
Q = json.load(open(os.path.join(P, "video.json"), encoding="utf-8"))
T = json.load(open(os.path.join(P, "tiempos.json"), encoding="utf-8"))
W = [dict(w, line=i + 1) for i, l in enumerate(T) for w in l["words"]]


def llano(w):
    w = "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


mal, sal = [], []
for k, s in Q["cues"].items():
    if not (isinstance(s, list) and len(s) == 3):
        continue
    v = [w for w in W if w["line"] == s[2] and llano(w["w"]) == llano(s[0])]
    if len(v) >= s[1]:
        sal.append((v[s[1] - 1]["start"], k))
    else:
        mal.append(k)
print("  ".join(f"{k} {t:.2f}" for t, k in sorted(sal)))
print(f"{len(sal)} cues bien, {len(mal)} sin palabra{': ' + ', '.join(mal) if mal else ''}")
sys.exit(1 if mal else 0)
