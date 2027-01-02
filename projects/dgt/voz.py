"""Voz de Javi con las pausas recortadas (sin tocar ni una palabra): assets/voz.mp3 → out/voz/voz.wav (48 kHz) y out/voz/palabras.json con el instante de cada palabra en el vídeo.
    /opt/vis/bin/python voz.py
Cada pausa larga se acorta por el centro con un fundido de 12 ms; las pausas con intención («Su error…», «Con todo eso delante…») se dejan algo más largas."""
import json, os, subprocess, numpy as np, wave
R = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(R, 'out/voz'); SR = 48000
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(R, 'assets/voz.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', os.path.join(O, 'v.raw')], check=True)
x = np.fromfile(os.path.join(O, 'v.raw'), np.float32)
# (empieza el silencio, acaba, cuánto debe durar)
P = [(1.063, 1.540, .28), (4.041, 4.586, .34), (5.114, 5.487, .26), (6.303, 6.814, .36), (7.377, 7.947, .42), (9.235, 9.887, .36), (10.623, 10.850, .17), (12.093, 12.730, .36), (13.024, 13.481, .28), (16.849, 17.330, .32), (17.761, 18.126, .24),
     (20.036, 20.606, .34), (20.967, 21.341, .24), (22.487, 22.697, .19), (24.287, 24.519, .20), (25.950, 26.436, .32), (27.719, 27.983, .20), (31.224, 31.801, .34), (32.158, 32.591, .26), (33.565, 34.017, .26), (35.540, 36.125, .34), (36.575, 36.991, .26),
     (39.191, 39.630, .30), (41.729, 42.150, .32), (43.797, 44.246, .28), (45.263, 45.572, .24), (46.337, 46.912, .36), (47.464, 47.946, .30), (49.104, 49.494, .32), (50.812, 51.234, .32), (52.561, 52.983, .28), (54.517, 54.938, .28), (56.382, 56.931, .36), (57.234, 57.635, .26), (61.130, 61.558, .30)]
T, F = [], []; out = []; a = 0; q = 0.; f = int(.012 * SR); w = np.sin(np.linspace(0, np.pi / 2, f)) ** 2
for s, e, d in P:                                                                                # se conserva el principio (cola de la palabra) y el final (ataque de la siguiente)
    m = (e - s) - d; c0 = s + d * .62; c1 = c0 + m; i, j = int(c0 * SR), int(c1 * SR); out.append((a, i)); a = j; T.append((c0, c1))
out.append((a, len(x))); y = x[out[0][0]:out[0][1]].copy()
for i, j in out[1:]: z = x[i:j].copy(); k = y[-f:] * (1 - w) + z[:f] * w; y = np.concatenate([y[:-f], k, z[f:]])
def nuevo(t): return t - sum((min(t, b) - a) + f / SR * (t >= b) for a, b in T if t > a)
W = json.load(open(os.path.join(R, 'assets/asr.json'))); L = [dict(w=q['w'], a=round(nuevo(q['start']), 3), b=round(nuevo(q['end']), 3), o=q['start']) for q in W]
json.dump(L, open(os.path.join(O, 'palabras.json'), 'w'), ensure_ascii=False); pk = np.abs(y).max(); y = y / pk * .89; h = wave.open(os.path.join(O, 'voz.wav'), 'wb'); h.setnchannels(1); h.setsampwidth(2); h.setframerate(SR); h.writeframes((y * 32767).astype(np.int16).tobytes()); h.close()
TR = [0.08] + [e for s, e, d in P]; FI = [s for s, e, d in P] + [62.69]; print('dura', round(len(y) / SR, 2)); print(' | '.join(f'{nuevo(a + .001):.2f}–{nuevo(b):.2f}' for a, b in zip(TR, FI))); print(' '.join(f"{q['w']}@{q['a']:.2f}" for q in L))
