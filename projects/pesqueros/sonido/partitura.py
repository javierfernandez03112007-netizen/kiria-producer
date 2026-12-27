"""Escribir música para un episodio: filas de notas a paso fijo, batería, redobles, y los instantes de la imagen (web/ep<002>_golpes.mjs)."""
import json, os, subprocess, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orquesta import *
INST.update(celesta=8, cajita=10, campanas=14, bajo=32, clarinete=71, fagot=70, sordina=59, bidon=114, slap=36, rock=30, taiko=116)
NIV = dict(marimba=.95, glock=.40, pizz=.62, tremolo=.46, acordeon=.50, metal=.62, trompeta=.44, trompa=.66, tuba=.70, cuerda=.62, timbal=.90, bateria=.66, arpa=.62, vibra=.55, flauta=.42, celesta=.55, bidon=.85, ukelele=.62, bajo=.72, trombon=.66, coro=.52, clarinete=.55, contrabajo=.62, silbido=.55, xilo=.52, fagot=.62, cajita=.62, sordina=.50, campanas=.45, taiko=.80, flautin=.36)
V = {}


def instantes(ep):
    return json.loads(subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', f'ep{ep}_golpes.mjs')], capture_output=True, check=True, text=True).stdout)


def n(k, ins, *N):
    V.setdefault(k, (ins, []))[1].extend((t, q.split('+') if isinstance(q, str) else q, max(.05, l), min(1., f)) for t, q, l, f in N)


def s(k, ins, t, paso, txt, f=.7, lar=.95, f2=None):
    """fila de notas a paso fijo: «-» silencio, «_» alarga la anterior, «+» acorde"""
    T = txt.split(); i = 0
    while i < len(T):
        j = i + 1
        if T[i] not in '-_':
            while j < len(T) and T[j] == '_': j += 1
            n(k, ins, (t + i * paso, T[i], (j - i) * paso * lar, f + ((f2 - f) * i / max(1, len(T) - 1) if f2 is not None else 0)))
        i = j


def bat(*N):
    V.setdefault('bateria', ('bateria', []))[1].extend((t, m, .12 if m not in (49, 57, 55, 81, 46) else 1.6, min(1., f)) for t, m, f in N)


def redoble(t0, t1, paso, f0, f1, nota_=None):
    m = max(1, int((t1 - t0) / paso))
    for i in range(m):
        f = f0 + (f1 - f0) * (i / max(1, m - 1)) ** 1.5
        n('timbal', 'timbal', (t0 + i * paso, nota_, paso, f)) if nota_ else bat((t0 + i * paso, 38, f))


def corre(k, ins, t, paso, txt, f=.6, f2=None, lar=.6):
    """carrerilla (arpa, campanillas): notas seguidas que se quedan sonando"""
    T = txt.split(); n(k, ins, *[(t + i * paso, q, lar, f + ((f2 if f2 is not None else f) - f) * i / max(1, len(T) - 1)) for i, q in enumerate(T)])


def tutti(t, ac='C4+E4+G4+C5+E5', bajo='C2', l=.42, f=.95, plato=49):
    """golpe de toda la orquesta"""
    n('metal', 'metal', (t, ac, l, f)); n('trompa', 'trompa', (t, '+'.join(ac.split('+')[:3]), l * 1.1, f * .88)); n('tuba', 'tuba', (t, bajo, l, f * .95)); n('timbal', 'timbal', (t, bajo, l * 1.3, f)); bat((t, 36, f), *([(t, plato, f * .85)] if plato else []))


def mezcla(fin):
    x = np.zeros((int(fin * SR), 2))
    for k, a in toca(V, fin).items():
        m = np.abs(a).max(1) > 1e-3; p_ = np.sqrt((a[m] ** 2).mean()) if m.any() else 1; x += a / p_ * .085 * NIV[k]
    return filtra(sala(x, 1.5, .19), 'high', 34)
