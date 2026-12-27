"""Pesqueros al poder: quita los parones de la voz de Javi (sin tocar la velocidad) y deja el tiempo exacto de cada palabra.
Uso: python3 voz/ajustar.py 001   →  lee voz/ep001_original.mp3, voz/ep001_asr.json (Parakeet) y voz/ep001.txt; escribe voz/ep001.mp3 y voz/ep001_tiempos.json"""
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '..', '..', '..'))
from engine.audio import silences  # noqa: E402
EP, SR = sys.argv[1], 44100
# silencio (s) que queda DETRÁS de una palabra: «palabra» o «palabra#2» (segunda vez que sale). Lo demás, 0,20 dentro de la frase y 0,24 entre frases
PAUSA = {'001': {'existía': .26, 'gota': .24, 'mares': .26, 'puertos': .30, 'hielo': .38, 'mango': .26, 'tormentas': .28, 'duerme': .26, 'igual': .30, 'poder': .26, 'faltan': .26, 'pesqueros#2': .44, 'yo': .20, 'tú': .28, 'barco': .22, 'tripulación': .28, 'más': .26,
                 'tiktok': .20, 'dos#2': .40, 'adonde': .44, 'mar': .16, 'mismo': .26, 'cero': .40, 'personas': .22, 'subes': .36, 'oceano#2': .16, 'nombre': .24, 'uno#7': .24},
         '002': {'vacío': .30, 'llegado': .30, 'siete': .22, 'cinco#1': .28, 'habitantes': .34, 'barco#1': .26, 'cinco#2': .38, 'veinticuatro': .16, 'likes#1': .32, 'más#1': .30, 'siete#2': .38, 'thor': .24, 'trueno': .50, 'sunny': .24, 'aventuras': .36, 'salada': .22, 'paraíso': .32,
                 'superficie': .20, 'mares': .24, 'grafitis': .46, 'cuidado': .36, 'tiburón': .55, 'enorme': .46, 'titanic': .42, 'mareastrum': .28, 'cabin': .28, 'valiente': .42, 'atención': .24, 'tiktok#2': .20, 'barcos#3': .42, 'más#2': .42, 'más#3': .20, 'otro': .44, 'favorito': .40, 'coméntalo': .26, 'síguenos': .24}}[EP]
nrm = lambda w: re.sub(r'[^a-z0-9ñ]', '', ''.join(c for c in unicodedata.normalize('NFD', w.lower().replace('ñ', '\0')) if unicodedata.category(c) != 'Mn').replace('\0', 'ñ'))
PAUSA = {'#'.join([nrm(k.split('#')[0]), *k.split('#')[1:]]): v for k, v in PAUSA.items()}
frases = [l.strip() for l in open(f'{AQUI}/ep{EP}.txt', encoding='utf-8') if l.strip()]; W = [(i, w) for i, l in enumerate(frases) for w in re.sub(r'\[[^\]]*\]\s*', '', l).split()]
A = json.load(open(f'{AQUI}/ep{EP}_asr.json')); j = 0
for i in range(len(A) - 1, 0, -1):
    if nrm(A[i]['w']) == 'donde' and A[i - 1]['w'] == 'a': A[i - 1]['w'] = 'adónde'; del A[i]
# lo que oye el reconocedor puede venir con cifras («47») o con nombres mal escritos: las cifras se abren en palabras y lo que no casa se reparte por letras entre lo que sí casa
UNI = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'.split()
DEC, CEN = 'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(), 'ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split()
def cifra(n): return [UNI[n]] if n < 30 else [DEC[n // 10 - 3]] + (['y', UNI[n % 10]] if n % 10 else []) if n < 100 else ['cien'] if n == 100 else [CEN[n // 100 - 1]] + (cifra(n % 100) if n % 100 else [])
def reparte(ps, t0, t1):
    L = [len(p) + 1.5 for p in ps]; return [t0 + (t1 - t0) * sum(L[:i]) / sum(L) for i in range(len(ps))]
B = []
for a in A:
    k = nrm(a['w'])
    if k.isdigit() and int(k) < 1000: ps = cifra(int(k)); B += [(p, t) for p, t in zip(ps, reparte(ps, a['start'], a.get('end', a['start'] + .09 * sum(map(len, ps)))))]
    elif k: B.append((k, a['start']))
G_ = [nrm(w) for _, w in W]; st = [None] * len(W); fin_a = A[-1].get('end', A[-1]['start'] + .4)
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [b[0] for b in B], G_, autojunk=False).get_opcodes():
    if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1): st[j1:j2] = [B[i][1] for i in range(i1, i2)]
    elif j2 > j1: st[j1:j2] = reparte(G_[j1:j2], B[i1][1] if i2 > i1 else (B[i1 - 1][1] + .06 * len(B[i1 - 1][0]) if i1 else 0.), B[i2][1] if i2 < len(B) else fin_a)
    if tag != 'equal': print(f'OJO: el guion dice «{" ".join(w for _, w in W[j1:j2])}» y se oye «{" ".join(b[0] for b in B[i1:i2])}» (segundo {B[min(i1, len(B) - 1)][1]:.2f})')
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f'{AQUI}/ep{EP}_original.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); G, s0, s1 = silences(x, SR)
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
