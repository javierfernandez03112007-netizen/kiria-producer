"""Pesqueros al poder: quita los parones de la voz de Javi (sin tocar la velocidad) y deja el tiempo exacto de cada palabra.
Uso: python3 voz/ajustar.py 001   →  lee voz/ep001_original.mp3, voz/ep001_asr.json (Parakeet) y voz/ep001.txt; escribe voz/ep001.mp3 y voz/ep001_tiempos.json"""
import json, os, re, subprocess, sys, unicodedata
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '..', '..', '..'))
from engine.audio import silences  # noqa: E402
EP, SR = sys.argv[1], 44100
# silencio (s) que queda DETRÁS de una palabra: «palabra» o «palabra#2» (segunda vez que sale). Lo demás, 0,20 dentro de la frase y 0,24 entre frases
PAUSA = {'001': {'existía': .26, 'gota': .24, 'mares': .26, 'puertos': .30, 'hielo': .38, 'mango': .26, 'tormentas': .28, 'duerme': .26, 'igual': .30, 'poder': .26, 'faltan': .26, 'pesqueros#2': .44, 'yo': .20, 'tú': .28, 'barco': .22, 'tripulación': .28, 'más': .26,
                 'tiktok': .20, 'dos#2': .40, 'adonde': .44, 'mar': .16, 'mismo': .26, 'cero': .40, 'personas': .22, 'subes': .36, 'oceano#2': .16, 'nombre': .24, 'uno#7': .24}}[EP]
nrm = lambda w: re.sub(r'[^a-z0-9ñ]', '', ''.join(c for c in unicodedata.normalize('NFD', w.lower().replace('ñ', '\0')) if unicodedata.category(c) != 'Mn').replace('\0', 'ñ'))
PAUSA = {'#'.join([nrm(k.split('#')[0]), *k.split('#')[1:]]): v for k, v in PAUSA.items()}
frases = [l.strip() for l in open(f'{AQUI}/ep{EP}.txt', encoding='utf-8') if l.strip()]; W = [(i, w) for i, l in enumerate(frases) for w in re.sub(r'\[[^\]]*\]\s*', '', l).split()]
A = json.load(open(f'{AQUI}/ep{EP}_asr.json')); j = 0
for i in range(len(A) - 1, 0, -1):
    if nrm(A[i]['w']) == 'donde' and A[i - 1]['w'] == 'a': A[i - 1]['w'] = 'adónde'; del A[i]
assert len(A) == len(W), (len(A), len(W))
for (i, w), a in zip(W, A):
    n = {'10': 'diez', '100': 'cien'}.get(nrm(a['w']), nrm(a['w'])); assert n == nrm(w), (w, a['w'])
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f'{AQUI}/ep{EP}_original.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); G, s0, s1 = silences(x, SR)
st = [a['start'] for a in A]
for i, t in enumerate(st):                                       # el reconocedor va de 80 en 80 ms: si una palabra «empieza» en silencio, empieza cuando vuelve la voz
    g = next((b for a, b in G if a - .04 <= t < b), None); st[i] = max(t, s0) if g is None else g
veces, clave = {}, []
for _, w in W: k = nrm(w); veces[k] = veces.get(k, 0) + 1; clave.append((k, f'{k}#{veces[k]}'))
trozos, pos, K = [], int(max(0, s0 - .05) * SR), []; n = 0; K.append((pos / SR, 0.)); fin = {}
for a, b in G:
    i = max((q for q in range(len(st)) if st[q] < a), default=None)
    if i is None or b >= s1 - .01: continue
    fin[i] = a; q = PAUSA.get(clave[i][1], PAUSA.get(clave[i][0])); q = q if q is not None else (.24 if W[i][1][-1] in '.?…:' else .18); q = min(q, b - a); e = int((a + q / 2) * SR); trozos.append(x[pos:e]); n += e - pos; K.append((e / SR, n / SR)); pos = int((b - q / 2) * SR); K.append((pos / SR, n / SR))
e = min(len(x), int((s1 + .12) * SR)); trozos.append(x[pos:e]); n += e - pos; K.append((e / SR, n / SR)); y = np.concatenate(trozos); r = int(.006 * SR); y = y.copy(); y[:r] *= np.linspace(0, 1, r); y[-r * 6:] *= np.linspace(1, 0, r * 6)
a0, a1 = np.array(K).T; T = lambda t: round(float(np.interp(t, a0, a1)), 3)
sal = [dict(f=W[i][0], w=W[i][1], a=T(st[i]), b=T(fin.get(i, st[i + 1] if i + 1 < len(st) else s1))) for i in range(len(W))]
json.dump(dict(dur=round(len(y) / SR, 3), palabras=sal, frases=[dict(t=f, a=min(q['a'] for q in sal if q['f'] == i), b=max(q['b'] for q in sal if q['f'] == i)) for i, f in enumerate(frases)]), open(f'{AQUI}/ep{EP}_tiempos.json', 'w'), ensure_ascii=False, indent=0)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', f'{AQUI}/ep{EP}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
print(f'{len(x) / SR:.2f} s → {len(y) / SR:.2f} s'); print(' '.join(f"{q['a']:.2f}|{q['w']}" for q in sal))
