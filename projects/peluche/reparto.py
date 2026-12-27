"""Reparte los fotogramas entre N máquinas para que todas acaben a la vez.  python3 reparto.py N [escena:segundos …]  → una línea por máquina: argumentos de maquina.sh"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender')); from plan import TOMAS, FPS
S = dict(gancho=41, cama=27.5, casita=26, costura=34.5, normas=28, mesa=30, tienda=28, calle=26, regalo=30, silla=29); S.update({k: float(v) for k, v in (a.split(':') for a in sys.argv[2:])}); n = int(sys.argv[1])
F = [(k, f) for k, (a, b) in TOMAS.items() for f in range(round(a * FPS), round(b * FPS))]; tot = sum(S[k] for k, _ in F); L, c, m = [[] for _ in range(n)], 0., 0
for k, f in F:
    m = min(n - 1, int(c / tot * n)); c += S[k]
    if L[m] and L[m][-1][0] == k: L[m][-1][2] = f + 1
    else: L[m].append([k, f, f + 1])
# un pico de menos de 12 fotogramas no merece montar otra escena: pasa al vecino que ya la tiene
for i in range(n):
    for j, lado in ((0, i - 1), (-1, i + 1)):
        if len(L[i]) > 1 and L[i][j][2] - L[i][j][1] < 12 and 0 <= lado < n:
            v = L[lado][-1 if lado < i else 0]
            if v[0] == L[i][j][0]:
                q = L[i].pop(j)
                if lado < i: v[2] = q[2]
                else: v[1] = q[1]
assert sum(b - a for x in L for _, a, b in x) == len(F)
for i, x in enumerate(L, 1): print(i, ' '.join(f'"{k} {a} {b}"' for k, a, b in x), '|', sum(b - a for _, a, b in x), 'fotogramas,', round(sum((b - a) * S[k] for k, a, b in x) / 60), 'min')
