"""Pesqueros al poder: tiempos provisionales de un episodio, para montar las escenas antes de que llegue la voz.
Uso: python3 voz/estima.py 002  →  voz/ep002_tiempos.json (con "provisional": true). Al llegar el MP3 lo sustituye voz/ajustar.py.
El ritmo es el de Danny en el episodio 001: 0,173 s por sílaba, 0,18 s tras una coma y 0,30 tras un punto."""
import json, os, re, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = sys.argv[1]
def silabas(w):
    w = w.lower(); return max(1, len(re.findall(r'[aeiouáéíóúüy]+', re.sub(r'y$', '', w) or w)) + len(re.findall(r'[íú][aeo]|[aeo][íú]|[aeoáéó][aeoáéó]', w)))
frases = [l.strip() for l in open(f'{AQUI}/ep{EP}.txt', encoding='utf-8') if l.strip()]; t = .05; P, F = [], []
for i, l in enumerate(frases):
    a0 = t
    for w in re.sub(r'\[[^\]]*\]\s*', '', l).split():
        b = t + .173 * silabas(w); P.append(dict(f=i, w=w, a=round(t, 3), b=round(b, 3))); t = b + (.34 if '...' in w or '…' in w else .26 if w[-1] in '.?!' else .18 if w[-1] in ',:' else 0)
    F.append(dict(t=l, a=round(a0, 3), b=P[-1]['b']))
json.dump(dict(provisional=True, dur=round(P[-1]['b'] + .12, 3), palabras=P, frases=F), open(f'{AQUI}/ep{EP}_tiempos.json', 'w'), ensure_ascii=False, indent=0)
for i, f in enumerate(F): print(i, f['a'], f['b'], ' '.join(f"{p['w']}@{p['a'] - f['a']:.2f}" for p in P if p['f'] == i))
print('total', round(P[-1]['b'], 2))
