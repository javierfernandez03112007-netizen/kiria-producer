"""Saca de las escenas 3D los instantes que salen de sus sorteos (qué cajón se abre cuándo, cuándo se enciende cada agente…) para que el sonido caiga clavado.  /opt/bpy/bin/python horas.py → ../out/horas.json"""
import json, sys; from escenas import *; import numpy as np
L = lambda a: [round(float(x), 4) for x in np.ravel(a)]; H = {}
def saca(k):
    limpio(); O = escena(k)[0]()
    if k == 'ciudad': H['ciudad'] = dict(nace=L(O['tk']), sale=L(O['ts']), x=L(O['S'][:, 0]))
    if k == 'puertas': H['puertas'] = dict(llega=L(O['ta']))
    if k == 'chat': H['chat'] = dict(llega=L(O['ta']), entra=L(O['ts']))
    if k == 'archivo': Q = O['Q']; H['archivo'] = dict(abre=L(O['t']), lado=L(Q[O['k'], 0]), y=L(Q[O['k'], 2]), abre2=L(O['tx']), lado2=L(Q[O['ex'], 0]), y2=L(Q[O['ex'], 2]))
    if k == 'coches': H['coches'] = dict(copia=L(O['tc']), x=L(O['F'][:, 0]), agente=L(O['ta']), xa=L(O['A'][:, 0]))
for k in ('ciudad', 'puertas', 'chat', 'archivo', 'coches'):
    saca(k); print(k, {a: (len(b), min(b), max(b)) for a, b in H[k].items()}, flush=True)
json.dump(H, open('../out/horas.json', 'w'))
