"""Reparte las palabras reconocidas (asr_original.json, de asr_parakeet.py) en las frases de script.txt → tiempos.json
[{text, start, end, words:[{w,start,end}]}]. La voz de Javi (ElevenLabs, Danny v4, 18-12) ya viene con pausas cortas: no se ajusta.
    python3 tiempos.py"""
import json, os, re
ROOT = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(ROOT, "asr_original.json")))
LINES = [l.strip() for l in open(os.path.join(ROOT, "script.txt"), encoding="utf-8") if l.strip()]
norm = lambda s: re.sub(r"[^\wáéíóúüñ]", "", s.lower())
out, k = [], 0
for line in LINES:
    toks = [t for t in re.split(r"\s+", line.replace("…", " ")) if norm(t)]
    ws = []
    for t in toks:
        w = W[k]; k += 1
        assert norm(w["w"]) == norm(t), (w, t)
        ws.append({"w": t.strip(",.:;…"), "start": w["start"], "end": w["end"]})
    out.append({"text": line.replace("…", "… ").replace("  ", " ").strip(" …").replace("… ", "… "), "start": ws[0]["start"], "end": ws[-1]["end"], "words": ws})
assert k == len(W), (k, len(W))
json.dump(out, open(os.path.join(ROOT, "tiempos.json"), "w"), ensure_ascii=False, indent=1)
for o in out: print(f"{o['start']:6.2f}–{o['end']:6.2f}  {o['text']}")
