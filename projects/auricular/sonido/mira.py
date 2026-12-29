"""Dibujo de la mezcla para «ver» lo que no se puede oír: nivel de cada pista (pico de cada 20 ms, en dB) con las palabras encima.  /opt/vis/bin/python mira.py salida.png [desde hasta]"""
import json, os, sys, wave, numpy as np, cv2
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../blender')); from plan import palabra, DUR
P_ = os.path.join(R, '../out/pistas/'); K = dict(voz=(255, 255, 255), piezas=(80, 200, 255), notas=(230, 230, 60), aire=(200, 160, 90), ruido=(90, 90, 240), voces=(120, 220, 120), base=(180, 110, 180)); a, b = (float(x) for x in (sys.argv[2:4] or (0, DUR))); n = 960
lee = lambda f: (lambda w: np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768)(wave.open(P_ + f + '.wav')); E = {k: (lambda x: 20 * np.log10(np.abs(x[:len(x) // n * n]).max(1).reshape(-1, n).max(1) + 1e-5))(lee(k)) for k in K}
F = max(1, round((b - a) / 13.5)); W, H = 1900, 250; im = np.full((F * H, W, 3), 22, np.uint8); y_ = lambda d, f: int(f * H + 24 + (np.clip(-d, 0, 60) / 60) * (H - 30)); A = json.load(open(R + '/../assets/asr.json'))
for f in range(F):
    t0 = a + (b - a) / F * f; e = W / ((b - a) / F)
    for d in (-10, -20, -30, -40): cv2.line(im, (0, y_(d, f)), (W, y_(d, f)), (48, 48, 48), 1); cv2.putText(im, str(d), (2, y_(d, f) - 2), 0, .33, (110, 110, 110), 1)
    for k, c in K.items():
        q = E[k][int(t0 * 50):int((t0 + (b - a) / F) * 50) + 1]; p = np.array([[int(i / 50 * e), y_(v, f)] for i, v in enumerate(q)], np.int32); cv2.polylines(im, [p], False, c, 1 if k not in ('piezas',) else 2, cv2.LINE_AA)
    for s in range(int(np.ceil(t0)), int(t0 + (b - a) / F) + 1): x = int((s - t0) * e); cv2.line(im, (x, f * H + 18), (x, f * H + H), (40, 40, 40), 1); cv2.putText(im, str(s), (x + 2, f * H + H - 4), 0, .38, (150, 150, 150), 1)
    for q in A:
        t = palabra(q['start'], q['end'])[0]
        if t0 <= t < t0 + (b - a) / F: cv2.putText(im, q['w'], (int((t - t0) * e), f * H + 13), 0, .42, (90, 230, 250), 1, cv2.LINE_AA)
cv2.imwrite(sys.argv[1], im)
