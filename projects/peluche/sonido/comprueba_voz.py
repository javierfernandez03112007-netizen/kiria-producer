"""Cuánto sobresale la voz del resto (300–5000 Hz) en cada tramo de 2 s. Objetivo: 5 dB o más, salvo en los golpes.  /opt/vis/bin/python comprueba_voz.py"""
import os, wave, numpy as np; from scipy.signal import butter, sosfilt
P_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../out/pistas/'); SR = 48000
def lee(f): w = wave.open(P_ + f + '.wav'); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(float) / 32768
P = {k: lee(k) for k in ('voz_n', 'voz_p', 'musica', 'peluche', 'ambiente', 'golpes', 'objetos')}; so = butter(2, [300, 5000], 'band', fs=SR, output='sos'); n = int(.1 * SR); m = len(P['voz_n']) // n
e = lambda x: np.sqrt((sosfilt(so, x, axis=0)[:m * n].reshape(m, n, 2) ** 2).mean((1, 2))) + 1e-9; E = {k: e(x) for k, x in P.items()}; v = np.hypot(E['voz_n'], E['voz_p']); r = np.sqrt(sum(E[k] ** 2 for k in E if not k.startswith('voz'))); hay = v > 10 ** (-34 / 20); d = 20 * np.log10(v / r)
for a in range(0, 58, 2):
    q = slice(a * 10, a * 10 + 20); h = hay[q]
    if h.sum() > 3: x = float(np.median(d[q][h])); print(a, round(x, 1), '' if x >= 5 else '← ' + ' '.join(f"{k}:{20 * np.log10(np.median(E[k][q][h])):.0f}" for k in E if not k.startswith('voz')), end=' | ')
print()
